# Notes: rendering-loading-perf

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Polish passes, bloom, textures, loading/lanes, freezes, crashes.
Append new notes for this system at the end of this file.

## MOBILE CRASH / SFX PASS — 2026-09-19 (local delivery, not deployed)
Reported: iPhone 13 reaches the menu but crashes entering HQ/a match; some SFX silent. `MOBILE_UPLOAD_README.md` records the exact upload paths, checks and remaining device validation.

`three-post.js` Low mode now returns after lighting setup BEFORE composer/bloom allocation; both render paths already fall back to direct rendering. `three-renderer.js` serializes unit/misc model loading in Low mode, caps embedded material textures at 512px, skips all character appearance preload when 3D units are disabled, and samples one in four tornado frames (same cycle duration). `sprites.js` no longer eagerly decodes the 99 tornado images. No board rules/collision/fog/host or guest state changes.

`audio.js` leaves music at preload none and plays file SFX through the existing gesture-resumed AudioContext (two decodes, 8 MiB LRU buffer cache, 16 pending URLs, 12 voices; 1.2s stale-event cutoff). The 37 Ogg cues now point to new `_mobile.mp3` files; the delivery includes converted originals, uploaded to R2 `Assets/SFX/`, retained under `mobile-audio/` in the repo. Upload assets BEFORE audio.js. Existing MP3 effects, mixer levels and cooldowns remain. Ogg music is not converted. Shared index token: `20260919-mobile-02-cors`.

Validation: all 204 JS syntax checks, data parity and 21 schema checks pass; targeted suite 65 pass / 3 optional dependency skips / 0 fail. Nine mobile regressions in `mobile-performance.test.js`; `character-creator.test.js` loader sandbox now loads the new helpers. Broader run exposed three pre-existing failures confirmed on original source (Astral obsolete token, DUMB dream-lab exit count, Astral sea column in water). No live playtest, upload or physical iPhone measurement; do not call this shipped or the crash device-confirmed.

## THE LOADING SCREEN + THE SURVEY — the freeze after the door, and the floor plans off the main thread (2026-09-19, local delivery)
The user: "when I click Play it does the door animation and then freezes — there needs to be a loading
screen there; textures / models load slowly." MEASURED (headless, `node`): a terrain room's floor plan
(data.js `hqTerrainCompile` — the automata, the reach BFS, the rescue ramps) takes **3–31 s** on a big
room (Downtown 31 s, the grid 23 s, the astral sea 18 s, the cavern 12 s; 206 s for all 77), and the finds
warm (`hqFindsWarm`, on idle after arrival) triggered it for every tape room in turn — that was the freeze;
and map.js `_hqEnter` showed the load card and BUILT THE ROOM IN THE SAME TASK, so the card was never
painted. Three rules now. **(1) THE PAINT**: map.js `_hqDeferBuild(fn)` runs the build a frame + a macrotask
after the card / the page switch (inline without rAF — scene-lifecycle.test.js's harness); on a walk the old
room HOLDS under the card through renderer `hq.hold(true)` (pause WITHOUT releasing the pointer lock — a
released lock reads as the eaten ESC). **(2) THE SURVEY**: the compile runs in a Web Worker — map.js
`_hqSurveyWorkerGet` builds a blob script = `_HQ_SURVEY_PRELUDE` (the browser stubs load-data.js's sandbox
uses) + `importScripts(<the page's own data.js URL>)` + data.js **`hqTerrainWorkerServe(self)`**; one job at
a time, the room being entered at the FRONT (`_hqSurvey(roomId, true)` — its build waits under the FULL
card: "surveying <room>… 12 s"), every other room in the background nearest-first (`_hqSurveyWarmAround`:
the rooms behind this room's doors through `hqDoorThrough`, then theirs, then the building; one hop on
EW_PERF_LOW). The record crosses as a PLAIN copy — data.js **`hqTerrainPlain(info)`** (no closures, no
`room` / `S` / `rules`, the typed arrays TRANSFERRED) — and is adopted by **`hqTerrainAdopt(roomId, plain)`**
(the room / shell / HQ_TERRAIN_RULES re-attached, `hFn` = the SAMPLED field — `hFnSampled: true`; nothing
outside the compiler reads the authored one —, the pads' doors re-pointed at the live rows by id + wall,
`_terrainInfo` defined); the worker compiles the ROOM OBJECT the page sends (`hqTerrainRoomPlain`), so a
variant compiles as the variant. `hqFindsWarm` SKIPS a terrain room whose record has not landed (the
adoption re-kicks the warm). No worker (file://, EW_HQ_NO_SURVEY, a dead import) = the sync compile under
the painted card. **(3) THE ARRIVAL WARM**: `window._hqWarmArrival()` (once per page load, from the main
menu's show and from Play) → renderer `hq.warmAvatar(spec)` (the walker's rig + the UAL libraries — the
card waits for exactly that model) + `hq.warmRoom(roomId)` (the arrival room's leaves, props, the door gun,
the shell's sheets through the same caches) + the survey worker set on the arrival's neighbours. The card's
note is live (`_hqLoadProgressStart`: the survey's clock, then `ThreeRenderer.assetsPending()` = GLB files
still in flight). RULE: never call `hqTerrainInfo` for a room the officer is not standing in from the main
thread — ask `_hqSurvey`. THE WEIGHT is the rest of the slowness and is the user's: the hall's furniture is
~100 MB of GLB (computer_chair_blue 16 MB, Wooden Door 11 MB, the door frame 8 MB, UAL1 + UAL2 16 MB) —
`gltf-transform optimize` with WebP textures at 1024 px would cut it ~5–10×. `npm test` runs
scene-lifecycle.test.js (the paint, the survey wait, the dead worker) + hq-terrain.test.js (THE SURVEY ×3).
UNSEEN LIVE (RULE #1c): the worker on iOS Safari (a blob worker importing a cross-origin classic script),
the card's clock, the hold on a walk.

## THE DESKTOP LOAD PASS — THE RIG LANE, THE SFX FAILURE MEMO, THE CDN CACHE (2026-09-20, local delivery)
The user: "loading textures really slowly after the iPhone session". MEASURED: the mobile pass (2026-09-18)
changed nothing for a PC in Auto / High — every renderer / post change is behind `EW_PERF_LOW` (a PC that
shows LOW in Settings → Performance gets one model at a time, 512 px model textures, sprite units and 30 fps:
click HIGH). What the same day DID add for everyone: THE POPULATION (2–12 extra rigged GLBs per room) and THE
ARRIVAL WARM (a whole room of props fired at once), both sharing the connection with the walker's own rig —
the file the HQ load card WAITS for. And the CDN: `curl -I` shows every object under `Assets/` and `music/`
(and any dashboard-uploaded js / css) is `cf-cache-status: DYNAMIC` with NO `cache-control` — R2 caches per
OBJECT, only the wrangler-uploaded files carry `max-age=31536000`; every player pulls textures and 16 MB
GLBs from origin, and the browser only guesses freshness (10 % of the file's age — a GLB uploaded yesterday
is re-validated within hours). **THE RIG LANE** (three-renderer.js, beside `_scheduleModelLoad`): a URL
marked by `_rigLaneMark` (the avatar's model + animation libraries — `hq.warmAvatar` and the player's
`_hqSpawnCharacter` mark them) starts at once; while any marked file is in flight every other model request
(`_loadUnitGLB`, `_loadMiscModel` — both hand their `url` to the scheduler now) is HELD and released
TOGETHER when the rig lands (a flush, never the phone's serial queue; a 12 s safety flush covers a stalled
file). Kill-switch `EW_NO_RIG_LANE`. **THE SFX FAILURE MEMO** (audio.js `_sfxFailed`): a cue that failed
twice in a row backs off 60 s instead of a fetch per play. **deploy.js** uploads with `--cache-control
'public, max-age=31536000, immutable'` (js / css are `?v=`-busted; a renamed asset is its own bust). THE
USER'S ACTION (the biggest win, no code): a Cloudflare Cache Rule on `cdn.entropywars.net` — Eligible for
cache, Edge TTL 1 year (ignore origin), Browser TTL 1 year — or `wrangler r2 object put --cache-control`
on the asset folders. mobile-performance.test.js has the lane + the memo (its "every replacement MP3" test
fails at HEAD because `mobile-audio/` was never committed — pre-existing). UNSEEN LIVE (RULE #1c): the
card's wait on a cold cache with the lane, the flush's burst of requests after the rig.

## THE BLACK BUILDING — THE RETRY, THE BACKGROUND LANE, THE MENU'S DOOR FIRST (2026-09-20, local delivery)
The user: "the door frame is always missing from the title screen, the rotunda stairs have no texture …
everything is just black". MEASURED (a scratch Playwright probe against the REAL CDN through the egress
proxy — `shots/.cdn-cache` keeps the files; the CDN is reachable and serves `access-control-allow-origin`
for the play origin `entropywars-prototype.onrender.com` with `vary: origin`, the edge keys on Origin, every
live script matches the repo byte for byte): (1) the menu's door leaf landed 70 s in, behind the 28 GLBs
THE ARRIVAL WARM fired at the same moment plus the VFX file's 20-weapon boot warm — the user never saw a
door; (2) the CDN is edge-cached for a YEAR now (the cache rule) and the browser keeps every copy as long —
a copy ever answered without its CORS header (a policy change; Safari's plain <img> of the same URL) or as
a 404 (a file asked for before its upload — the edge caches a 404 for the year too) is FROZEN, and a
texture / model that never lands is a black surface until the cache is cleared. Three rules now.
**THE RETRY** (three-renderer.js, beside `textureLoader`): every failed CDN load is fetched ONCE more under
`ewretry=<token>` (`_ewRetryUrl` — a new cache key on the edge AND in the browser) — the texture loader's
wrapper (onto the SAME Texture), `_loadUnitGLB` (before the character fallback), `_loadMiscModel`,
`_loadFoliageModel`, three-vfx-effects.js `_loadCachedTex` / `_wpnLoad`; every failure is one console line
(`_ewAssetFailed`) and a row on `window._ewAssetFailures` — READ THAT FIRST on any "black" report. Proven
by the probe with every first image / model request answered 403: the ground, the leaf and the car landed
on the second try. **THE BACKGROUND LANE** (`_scheduleModelLoad(start, url, bg)`): a warm — `hq.warmRoom`
(`_loadMiscModel(…, { bg: true })`), the roaming extras (`_hqSpawnRounds` under `_bgLoadDepth`), the weapon
boot warm (`_wpnLoad(key, { bg: true })` through `ThreeRenderer.bgModelLoad`) — runs at most `BG_MAX` 3
files at a time and only while no rig is streaming; a REAL request for a queued URL promotes it
(`_bgPromote` / `ThreeRenderer.bgPromote`). The rig lane is a SET (`_rigLaneLive`, never a counter).
**THE MENU'S DOOR FIRST**: map.js `_hqWarmArrivalSoon` — the main menu warms the building only after its
own leaf and car have landed (else 8 s in); Play still warms at once. mobile-performance.test.js pins the
lanes. UNSEEN LIVE (RULE #1c): the user's own browser — if a room is still black after this build, the
console names the URL and the Network tab shows the header (or the 404) the cache froze; a hard reload
(Ctrl+Shift+R) or clearing the site's cache is the reset, and a Cloudflare cache PURGE after an upload
that replaces a file that ever 404'd.

## THE LOADING PASS — NOTHING IS WARMED BEHIND THE TITLE (the 330 MB title screen) — 2026-09-20, local delivery
The user: "the page just loads forever — transferring data from cdn.entropywars.net… the title sprites never
finish". MEASURED with a headless browser against the REAL CDN (`playtest` scratch probe, request log by
phase): the TITLE SCREEN alone pulled **330 MB** in 355 requests before any click — the VFX file's boot warm of
all 29 weapon GLBs (5–13 MB each; the `first` burst at 3.5 s + a 700 ms drip), the renderer's projectile
(14 MB) and bone (27 MB) boot timers, the finisher rocks (both asteroids, 22 MB), AND the pre-match party
builder, which React-renders at boot INSIDE `.app.setup-mode` under the title overlay and whose `HeroViewer3D`
stage streamed the first slot's rig + UAL1 + UAL2 + MAL1 (26 MB); four of the weapon files were fetched TWICE
(the VFX cache and the renderer's misc cache share URLs). The menu added ~100 MB (the arrival warm's whole
room). The CDN itself is fast (a 18 MB file in 0.7 s from here) — the tab was simply queueing a third of a
gigabyte, and on a home line the 466 KB title sprite sheets sat behind it for minutes. THE RULE NOW: **no
model is ever warmed at boot, on the title or on the menu** — a weapon / a bone / a projectile loads on its
FIRST USE (every helper degrades gracefully while it streams), the battle's LOADING SCREEN warms only what
the two parties' basic attacks deliver (battle.js: `basicAttackDelivery` → `ThreeVFXEffects.warmWeapons
(['bullet' | 'arrow'])` + `ThreeRenderer.warmProjectileModels([dv.proj])`, both in the background lane,
fire-and-forget) and `finish()` starts **`ThreeVFXEffects.warmWeaponsDrip(4000, alive)`** — the rest of the
library one file every 4 s through the background lane while `gameState === GS.BATTLE`; `stopWeaponDrip`,
`EW_NO_WEAPON_WARM`. The menu's `_hqWarmArrivalSoon` warms the WALKER'S RIG only (`_hqWarmArrival({
avatarOnly: true })` — the one file the load card waits for); Play warms the room + the survey. **THE HIDDEN
STAGE**: `EWCharViewer.mount` parks a host that has no box OR whose centre is covered by an element outside
its own page / app root (`_cvHostHidden` — `host.closest('[id$="Page"], .app')`; a window of the SAME page
over it, the forge's locker, is not a cover) and polls it in (`_cvDeferMount`, 400 ms); `unmount` drops the
park. AFTER: the title is 22.7 MB (the scripts), the forge from the menu mounts its stage and streams its rig
on open. `npm test` runs `load-diet.test.js`. STILL THE USER'S (assets, not code): the menu scene's pyramid
wears a 28 MB `Pyramid/Textures/TextureBake.png`; the hall's chairs are 16 MB each; `railing_1m`'s file
`Meshy_AI_one_meter_of_railing_0903105339_texture.glb` is NOT in the bucket (a 404 + a retry in every room);
the Cloudflare cache rule caches a 404 for a year in the browser too — set the rule's Edge/Browser TTL for
status 200 only (404 → a minute) and PURGE after uploading a file that ever 404'd.

## THE LANES ARE OFF — everything loads at once again + THE CDN CORS PROBE (2026-09-20, local delivery)
The user, on the two-day-old rig lane + background lane: "everything used to load fast all at once — go back
to that; still black, everything loading slow." MEASURED on the live Render host (headless, the real CDN):
zero asset failures, every texture and GLB carries its CORS header, the hall renders textured after 90 s —
the black was assets not yet arrived, and the LANES were the delay (the walker's rig held every other model,
the room's props and the natives trickled three at a time). three-renderer.js `_scheduleModelLoad`: on a
desktop EVERY request starts the moment it is made; the rig lane and the background lane exist only under
`window.EW_MODEL_LANES = true` (the phone's serial queue under EW_PERF_LOW is untouched; the retry stays).
map.js `_hqWarmArrivalSoon` warms the WHOLE arrival room from the menu again (`avatarOnly` is still a valid
opt). index.html gains THE CDN CORS PROBE at boot: one small cors fetch of the CDN; when the page's origin
is not in the R2 bucket's CORS policy (only the Render host is today — entropywars.net / www get NO
`access-control-allow-origin`) a red banner names the origin and the fix and `window._ewCdnCorsBlocked` is
set — a blocked origin renders every texture and model black with nothing else in the console. The bucket's
policy is the user's (Cloudflare → R2 → bucket → Settings → CORS; `r2-cors-policy.json` in the delivery).
mobile-performance.test.js's lane test opts in; load-diet's menu test reads the full warm.

## THE FREEZE AFTER PLAY — the finds table compiled every area on the main thread (2026-09-20, local delivery)
MEASURED (a headless A/B against the real CDN, the Sept 18 build vs HEAD): Play → the foyer took 13.8 s on
the old build and 40 s on HEAD, with the main thread BLOCKED ~30 s under the "n models streaming…" card. The
CPU profile named it: three-renderer.js `_hqPlaceFinds` guarded on `D.finds` — data.js's LAZY GETTER
`_hqFindsAll`, which builds the finds of EVERY tape room, and since THE AREAS (2026-09-18) every one of the
twenty generated areas is a TERRAIN room with a tape, so the getter ran `hqTerrainCompile` on all of them
(3–31 s each) on the main thread, on every first room entry. The survey worker never saw it (the SURVEY
delivery fixed `hqFindsWarm` and missed this reader). RULES now: (1) NEVER read `DOOR_HQ.finds` / `D.finds`
in the game — a room's rows are `hqFindsInRoom(roomId)` / `hqFindsForRoom(roomId)`; (2) in a real page (a
`Worker` exists) the getter SKIPS a terrain room whose survey record has not landed and pins the table only
once complete; the Node sandbox / the tools still compile the lot (17 suites read the whole table);
`hqFindsBuildAll()` is the explicit full build for tooling. Not touched: the "models streaming" note on the
load card is the SURVEY delivery's live count of GLBs in flight (`ThreeRenderer.assetsPending`) — the card
waits only for the walker's own rig; the count is information, not the wait. The two Cloudflare cache
rules on cdn.entropywars.net are the user's to keep or drop; the CORS probe showed the edge keys on Origin
correctly and every asset carries its header. Still missing from R2: `Assets/door/models/
Meshy_AI_one_meter_of_railing_0903105339_texture.glb` (a 404 + one retry in every room).

## THE SHEETS FIRST — why a new place was BLACK, and the texture lane (2026-09-20, local delivery)
**SUPERSEDED the same day by THE LOAD GATE (the next section): the grey placeholder is GONE — the user: "I do not want stand-in textures, that is even worse." The high-priority image fetch, the one-fetch-per-file rule and the texture hold on the model queue stay.**
The user: "the floors and walls are always black when I go to a new place". TWO causes, both in
three-renderer.js. **(1) BLACK IS "NOT LANDED YET"**: a three.js material with a `map` whose image
has not arrived samples an UNBOUND GPU texture (r128 `setTexture2D` binds `__webglTexture` =
undefined at version 0) — the shader multiplies the diffuse by (0, 0, 0). Every floor / wall / ceiling
/ terrain / apron sheet in the building and on the board was black for exactly as long as its PNG was
in flight; a re-visit is instant because `_hqTexCache` / `_hzTexCache` keep the Texture. Now
**`_texShowPlaceholder(tex)`** (beside the loader wrapper) gives a tile sheet a 4 × 4 mid-grey canvas
as its image at once (`tex._ew_placeholder = true`; the real image replaces it on load) — `_hqTex`
and `_hzTex` call it; a room reads as a flat grey box that resolves, never a black one. RULE: a
reader that measures `tex.image` (an aspect ratio, a canvas copy) skips `tex._ew_placeholder`
(the two urban sign readers do); the placeholder is NOT applied to `getTexture` (the board's sprites
/ billboards read `.image` as "loaded"). **(2) THE PIPE**: a plain `<img>` is LOW priority in every
browser and the GLB fetches (XHR) are HIGH, so on one HTTP/2 connection a 20 KB sheet queued behind
the four streaming 5–16 MB models the queue keeps in flight. `textureLoader.load` is OUR OWN loader
now (no `THREE.ImageLoader`): an `<img>` with `crossOrigin` + **`fetchPriority = 'high'`** +
`decoding = 'async'`, the JPEG → RGB format rule kept, the retry through the same path
(`_texFetch`); **`_texInflight`** counts the sheets streaming and **`_mqTexHold`** makes `_mqPump`
hold every scene / warm model job (never the rig lane — the load card waits for that file) until
they land, `TEX_HOLD_MS` 2.5 s after the LAST sheet request at most (a hung PNG never wedges the
models). `_hqTex` also fetches ONE image per FILE (`_hqTexByUrl`; a second repeat pair is a
dependant Texture that takes the first's image — the same PNG used to be asked for once per repeat).
The CDN could not be reached from the sandbox this session (the egress proxy refused the CONNECT),
so nothing was measured live — the two mechanisms are read off the code and three r128. `npm test`
runs mobile-performance.test.js (THE SHEETS FIRST ×2). UNSEEN LIVE (RULE #1c): the grey-then-textured
pop on a cold cache, the props' arrival ~2 s later than before in a room with many sheets, the hold's
feel on a slow line (`TEX_HOLD_MS` is the edit).

## THE LOAD GATE — the loading screens serve their function, the placeholder is gone, the population halved (2026-09-20, local delivery)
The user: "I do not want stand-in textures, that is even worse. We need load screens that actually serve their
function and load assets and don't load a scene with assets missing or stand-in assets / textures, EVER. Cut the
characters in the areas in half." Measured cause (read off the code): every loading screen in the game waited on a
CLOCK or a SUBSET — the HQ card faded when the walker's rig attached (else 9 s), the battle card waited for the
unit rigs + a browser-cache warm of the terrain sheets while the BOARD ITSELF was built only after the VS splash
(the setting's door-kit / vehicle / foliage GLBs and the far roster streamed in behind the fade), and the menu
scene showed a procedural stand-in door until the 11 MB leaf landed. **THE ASSET LEDGER** (three-renderer.js,
the block after `_ewAssetFailed`): every request through the renderer's loaders — `textureLoader.load`
(`_hqTex` / `_hzTex` / `getTexture`), `_loadUnitGLB`, `_loadMiscModel`, `_loadFoliageModel`, `_ccLoadImage`, and
the VFX file's `_loadCachedTex` / `_wpnLoad` through **`ThreeRenderer.assetTrack(kind, url)`** — files a RECORD
(`_alTrack` → `rec.settle(ok, quiet)`) when it starts and settles it when the file lands or finally fails
(after THE RETRY and any fallback); a cache hit on a file still streaming JOINS the record (`_alJoin`, the
`_ew_alRec` / `_alRec` on the texture / entry). **A GATE SESSION** (`_alGateOpen(name, { adoptLive, minMs })`
→ `{ total, done, pending(), idle(), list(), failed(), close(), whenIdle(cb, capMs), progress() }`) records every
request made while open and is IDLE only once each has settled and nothing was asked for or landed within
`AL_SETTLE_MS` (300); a record that never settles is closed as failed after `AL_STALL_MS` (60 s) with a console
line naming the URL, so no card hangs for ever — a file that is not in the bucket is the ONE thing a card cannot
fix (`window._ewAssetFailures`, `window._ewAssetLedger.list()`). THE RULE: **a texture that has not landed is
BLACK, and nothing is SHOWN until every file it asked for has landed** — never add a placeholder image again.
**THE HQ**: `_hqEnter` opens `H.gate` before the build (the shell's sheets, the leaves, the props, the setting,
the natives', the population's and the walker's rigs all record); `_hqTickChars` sets `H.playerAttached`;
**`_hqGateTick`** (from `_hqFrame`) fires `onReady` — the card's fade — only when the walker attached (or has no
rig to wait for) AND the gate is idle, else at `HQ_GATE_CAP_MS` (75 s) naming what never landed; `_hqLeave`
closes the gate and **`_mqDropQueued(2)`** forgets the room's queued-but-unstarted BACKGROUND jobs (its
population, a warm — a job carries `drop` now: the cache entry is deleted, the record settles quietly, a later
request re-queues), so a left room never holds the next card. map.js `_hqLoadProgressStart` reads
**`ThreeRenderer.hq.gate()`** — `loading <room> · 12 / 48 files` + the bar (`#hqLoadFill`, index.html /
styles-base.css) — and a WALK's door-blink becomes the full card after `HQ_WALK_BLINK_MS` (700) when the next
room is cold. **THE MENU**: `_menuBuild` opens `M.gate`; the canvas stays at opacity 0 under the classic void
until the catalogue leaf is hot AND the gate is idle (`_menuGateTick` → `M.revealed`, `_menuShowCanvas` fades it
in over 0.9 s; `MENU_GATE_CAP_MS` 45 s reveals with the stand-in and a warning); `menu.revealed()`; map.js
`_hqWarmArrivalSoon` starts the walker's rig only after the reveal (the menu's own door first — the user: "how
can we load a floating pyramid but the door and frame load late"). **THE BATTLE**: `showBattleLoadingScreen`
opens `ThreeRenderer.assetGate('battle', { adoptLive: true, minMs: 1500 })` as a warmer and — 520 ms after the
card's fade-in, behind an OPAQUE card — runs **`_lsBoardBringUp()`** = the opening cinematic's own bring-up
(`renderBoard()` + `ThreeRenderer.activate()`), so every sheet, setting piece, roster model and rig the board
asks for is requested UNDER the card and counted in its bar (`prog.gate`); `finish()` closes the session;
`LS_MAX_WAIT_MS` stays the cap; the encounter / auto-sim / skip-visuals paths are untouched. **THE POPULATION
HALVED**: data.js `HQ_POPULATION_RULES` `perM2` 460 · `max` 4 · `facilityMax` 3 · `cityMax` 6 · `hqMax` 4 (every
extra is a 5–9 MB rig the card now waits for; the authored `npcSpots` are the room's design and stand). Dev:
`window._ewAssetLedger.gates()`. `npm test` runs mobile-performance.test.js (the ledger in a vm + the source
guards) and hq-population.test.js. NOT touched: the survey worker, the model queue's priorities, the retry.
UNSEEN LIVE (RULE #1c): the card's count on a cold cache (the hall is ~300 MB of GLB — the card will be HONEST
about it; `gltf-transform optimize` on the furniture is still the user's lever), the walk-blink turning into the
card, the menu's fade-in, the battle card's bar growing as the board asks.

## THE PREMIUM POLISH — THE LIGHT · AIR · PROP · CAMERA · POST PASSES over the building (2026-09-21, local delivery)
`PREMIUM_POLISH_PLAN.md` §9 has the full log; the sound pass (§4) is the user's. RULES that came with it: **(1) the
shared uniforms**: `_EW_HFOG` (the height fog) and `_HQ_AO` / `_HQ_AO2` (the room-box AO) are PLAIN OBJECTS shared by
reference into every material (three's cloneUniforms copies a plain object by reference, the vec4 setter reads .x .y
.z .w) — `_hqEnter` arms them (`_hqHeightFogArm` / `_hqAoArm`), `_hqLeave` and `_menuEnter` zero them, the battle never
sees them; the fog chunks are patched once at load (`_ewHeightFogPatch`, r128 names its depth `fogDepth`) and NO
ShaderMaterial in this repo may `#include` the fog chunks without declaring `uEwHFog` (the test checks the VFX file).
**(2) the shadow** is the room key's alone (`_hq.keyLight`, `_hqShadowArm` / `_hqShadowTick`): a new light branch in
`_hqEnter` names its key; a shell part that must never cast wears `_ew_hqPart` in `_HQ_NO_CAST_PART`; a mesh that lands
later is flagged by the 30-frame sweep. **(3) `_hqMat` / `_hqPropMatPick` wear `_hqAoHook`** — a material that must
not (a screen, a glow) passes `noAo: true`; the terrain field's `aAO` attribute must exist on EVERY geometry that
shares `_hqTerrainMat` (a missing attribute reads 0 = black). **(4) the tables are data.js**: `HQ_LIGHT_RULES`
(shadows · key · ao · heightFog · atmos — keys in step with the renderer's `HQ_LIGHT_DEFAULT`, premium-polish.test.js
diffs them), `HQ_ATMOS_SITES` + `hqRoomAtmos`, `hqRoomArrival`, `HQ_KICKABLE` + `hqPropKickable`, the catalogue's
`seat` / `sway` rows, `DOOR_HQ.lightShafts[room]` (+ the `light_shaft` proc), a look's `bloomThr` / `bloomRadius`,
`hqRoomFogHalfAt` (THE FAR END: a halls / ley / city plan's fog reaches 0.5 at ≤ 60 % of the diagonal — the test
insists). **(5) the walker modes**: `pl.sit` (E on a `seat`, any key stands — `_hqSit` / `_hqTickSit`, guarded in
`_hqTickWalker` for the skate vm) beside the ride / swim / climb; a kickable carries NO blocker (`_hqTickKicks`; its
disc follows flat). **(6) the post**: the building's bloom threshold is `HQ_BLOOM_THRESHOLD` (0.86) unless the look
says; THE AUTO EXPOSURE gain rides `_expLk` ONLY in the `hq` context (never the battle's day / night). Kill-switches:
`EW_HQ_NO_SHADOWS` · `EW_HQ_NO_AO` · `EW_HQ_NO_CONTACT` · `EW_HQ_NO_HEIGHT_FOG` · `EW_HQ_NO_SHAFTS` · `EW_HQ_NO_ATMOS`
· `EW_HQ_NO_SWAY` · `EW_HQ_NO_CAM_FEEL` · `EW_NO_AUTO_EXPOSURE`; readout `ThreeRenderer.hq.polish()`,
`ThreePost.getAutoExposure()`. `npm test` runs `premium-polish.test.js`. NOT built (the plan says why): 2.2 the hero
point-light shadow, 2.4 PBR (D2), 3.4 SSAO (D3), 5.2 read / toggle / open, 5.3 ripples, 5.4 reflectors, 5.5 decals,
6.4 motion blur, 7.1 LUTs (D8), 7.3 lens, 7.5 SMAA, the whole sound pass. UNSEEN LIVE (RULE #1c): the shadow's bias on
the cast rigs' faces, the frame rate in the cities with the map (`HQ_LIGHT_RULES.shadows.everyN` / the battle's Low tier
are the dials), the beam's strength (`HQ_SHAFT_GAIN` / `HQ_SHAFT_UW` are the edits; the battle's own god rays never drew their prism — the same uW arithmetic, a pool + motes), the height
fog's colour on the floor of a closed room (`shell.heightFog.amount`), the auto exposure's swing through a door
(`AE_MIN` / `AE_MAX` / `AE_EASE`), the arrival card over the real fonts, the sway on the real lantern GLBs.

## THE PREMIUM POLISH, THE SECOND PASS — the air thinned in the building, the wind, the ripples, the decals, the hero light, the transition, SMAA + the lens (2026-09-21, local delivery)
`PREMIUM_POLISH_PLAN.md` §9 has the full entry. RULES that came with it: **(1) THE TIERS** — `HQ_LIGHT_RULES.atmos` is
three densities (`facility` · `closed` · `open`), data.js `hqRoomAtmos` names the tier (`a.tier`: no site → facility, an
open wild shell → open, else closed) and the renderer reads it — a facility room breathes a few motes (≤ 40), the woods the
weather (≤ 720); tune the tier, never a room. **(2) THE WIND** — every HQ tree's leaf + bark material takes `_ewWindHook`
(the shared clock `_EW_WIND`, a plain object by reference like the height fog's; `_hqFrame` writes it) under `K.hq &&
!K._wdFog` only — never a battle rim tree (the world's fog / dissolve own their onBeforeCompile). **(3) THE RIPPLES** —
`_hqRippleEmit(x, sheetY, z, r)` is the ONE ring (a pooled quad on the sheet); `_hqTickRipples` reads the wader (the feet
under `_hqWetSheetAt` — a terrain fluid, a site / cave cell, never lava), the surface swimmer and the skiff; a plunge calls
`_hqRippleSplash`. **(4) THE DECALS** — data.js `HQ_DECAL_RULES.byKey` (a regex on a prop's key → kind + r), `.door` (the
WEAR patch inside every landing), `DOOR_HQ.decals[room]` hand rows (`{ kind | key: 'urban:<Name>', x, z, r, rot?, alpha? }`);
`_hqBuildDecals` runs after the atmosphere, refuses a slope, caps at `decals.max`; a new mark = a rule row or a hand row,
never a mesh in a builder. **(5) THE HERO LIGHT** — `_hqHeroShadow`: the first warm prop light (`shadows.hero.keys`) of a
room casts a cube map, ONE per room (`H.heroLit`); `shell.mood.hero: false` opts out. **(6) THE TRANSITION** — `_hqGoTo`
leaves the door you came through OPEN (`openT` 1 + `npcOpenUntil`) so it swings shut behind you. **(7) THE POST** —
`ThreePost.setAA('off' | 'fxaa' | 'smaa')` / `getAA()` is the ONE anti-aliasing switch (index.html loads SMAAShader +
SMAAPass; `setFXAA` maps onto it; localStorage `ew_aa`); a look's `lens: { chroma }` rides `uChromaRadial` under every frame
(`_lkLensChroma`). Kill-switches: `EW_HQ_NO_WIND` · `EW_HQ_NO_RIPPLES` · `EW_HQ_NO_DECALS` (+ the light pass's). NOT built:
2.4 PBR (no maps — the user), 3.4 SSAO (D3 waits on the real frame rate), 5.2 read / toggle / open, 5.4, 6.4, 7.1, §4.
`npm test` runs premium-polish.test.js (20). UNSEEN LIVE (RULE #1c): the plan's entry lists what to eyeball first.

## THE PREMIUM POLISH, THE THIRD PASS — THE POLISH SETTINGS · SSAO · MOTION BLUR · THE REFLECTORS (2026-09-21, local delivery)
`PREMIUM_POLISH_PLAN.md` §9 has the full entry. RULES that came with it: **(1) THE SETTINGS ARE THE CATALOGUE** — data.js
`HQ_POLISH_PREFS` (19 rows: key · label · hint · kind toggle | level | slider · def · scope hq | both · live · needs);
`hqPolishGet(key)` is the ONE read (the player's value, localStorage `ew_polish`, else the default), `hqPolishSet` the ONE
write; three-renderer.js reads a row BEFORE its EW_* kill-switch through **`_polishOff(key, flag)`** / **`_polishLevel(key)`**
(never a bare `W.EW_HQ_NO_*` at a polish site again), three-post.js through `_polishGet`; ADDING A POLISH = a row + a read at
its builder / tick (premium-polish-3.test.js fails on a row nothing reads). THE SHEET = ui.js `_buildPolishSettingsHTML`,
ONE collapsible group inside the shared `_buildVideoSettingsHTML` (the battle pause menu, the HQ pause menu's SETTINGS, the
main menu — never a second sheet); `window._setPolishPref` saves, then `ThreeRenderer.hq.polishApply()` (re-arms the
shadows / AO / height fog / reflectors in the room you stand in — `_hq.roomDef` — and shows or hides the shafts (`_ew_shaft`)
/ decals / atmosphere) + `ThreePost.polishApply()`. **(2) SSAO reads the composer's OWN depth**: `_ssaoAttachDepth` hangs a
DEPTH24_STENCIL8 `DepthTexture` on both composer targets and `_SsaoPass` (right after the RenderPass) reconstructs the scene
off it — never a second scene render, never an override material (skinned rigs would stand in their bind pose); the radius
is per context (`setSsaoScale('hq' | 'battle', units)`); `HQ_LIGHT_RULES.ssao`. **(3) THE BLUR** is the cinematic pass's
`uMotion` (every colour fetch through `fetchC`), fed only by the building (`_hqTickMotionBlur`: the deck past `fromV`, a fall
past `fallV`; the slider is the cap), zeroed by `_hqLeave`. **(4) A REFLECTOR is ONE plane per room** (`_hqBuildReflectors`:
the `puddle` decals' floor, the first `barber_mirror`'s glass; `HQ_LIGHT_RULES.reflect.max`): a small target drawn from the
camera reflected across the plane before the frame (`_hqTickReflectors` in `_hqFrame`), the surfaces hidden and
`renderer.clippingPlanes` set for the draw, the shadow pulse untouched, the target disposed in `_hqLeave`; the surface's
ShaderMaterial re-applies the room's exp² fog itself (no fog chunks — the height-fog patch owns those). `HQ_LIGHT_RULES` grew
`ssao` / `motionBlur` / `reflect` (the renderer's `HQ_LIGHT_DEFAULT` + its merge list in step). UNSEEN LIVE (RULE #1c): the
plan's entry lists what to eyeball first — the creases, the halo bias, the blur's onset, the puddles at night, the mirror's
handedness, the group's length in the pause frame.

## THE TEXTURE PASS + DISASTER CITY FILLED IN — the flicker, the banned sheets, THE INFILL, THE BOUNDARY WALLS, THE BACKDROP (2026-09-21, local delivery)
RULES that came with it. **(1) A SHEET IS RETIRED IN THE REGISTRY, NEVER BY HAND** (sprites.js TERRAIN_SPRITES + TERRAIN_BASE_TINT,
the marble / urban_street precedent): `metal_2` / `gunmetal_2` wear `gunmetal.png`, `metal_3` the aluminium sheet × `#8a949e`
(BLUED STEEL), `gold` / `gold_2` / `gold_3` the aluminium sheet × three warm tints (THE BRUSHED GILT — every board tile, monument,
trim, HQ shell and spell prop that names a gold key), `rock_wall_2` the cave rock. The keys stay (boards, rooms, the editor's
palette, the tests name them); the seven old PNGs stay in the bucket unreferenced. Never point a new row at metal_2.png /
metal_3.png / gunmetal_2.png / gold*.png / rock_wall_2.png again; rock_wall_1 (the glyph sheet) is for natural / ancient stone
only — never a man-made room. **(2) `_hzTex` resolves the D.O.O.R. HQ texture table** (`DOOR_HQ.textures` → `assets.textures`)
after TERRAIN_SPRITES and `urban:` — a terrain room's `cliff: 'concrete'` used to MISS and `_hqTerrainMat` fell back to
rock_wall_1 (THE GARAGE's every wall wore the glyphs); the fallback is the plain `cliff` sheet now. **(3) THE FLICKER**: a frame
strip stands PROUD of the plane it decorates (the door frames were coplanar with the jambs — `pd / 2 - 0.025`), a bridge deck
rides 2.5 cm over its data height at the mouths, and the key shadow's depth pass runs EVERY frame (`HQ_LIGHT_RULES.shadows.
everyN` 1 — an every-other-frame pass shimmers on every thin edge as the walker moves). **(4) THE INFILL** (data.js, the city
branch after THE OVERLAP SWEEP): the bare solid — block interiors, both sides of every alley / plaza / feature pocket, THE RIM —
is packed with axis-aligned lots on a lattice (`HQ_TERRAIN_GEN.city.infillPitch` 7.5, `infillRim` 14: a rim lot is tall, never
low), `infill: true` + `face: -1`, never a main front (a front on any edge onto open ground), ≥ 7.5 m from a door's pad;
`gen.infill: false` opts out. **(5) THE BOUNDARY WALLS**: the mask's whole boundary is traced (`_hqTTraceMaskWalls`) and every
run off a street face that is not a lot's face, a tier's cliff (seven samples along the run; a run climbing > 1 m is an edge
blend — a fence on it makes a wall top the walker can stand on = a trap) or a door's lane wears the district's fence
(`boundary: true` in `info.yardWalls`; readouts `info.gen.infill` / `.boundaryWalls`). **(6) THE BACKDROP**: three-renderer.js
`_hqBuildCityBackdrop` stands a skyline of map-builder prisms 4–6 m PAST an open city's shell on the outer ground (a gap round
every door; a tall block past each corner) — scenery only; `EW_HQ_NO_CITY_BACKDROP` / `terrain.backdrop: false`. Disaster City
is THE PRISM CITY (`texP` 0.22; the Grid / the Strip keep theirs). The Vatican's aisle is `carpet_4`. hq-city.test.js pins the
infill, the boundary walls and the rim. UNSEEN LIVE (RULE #1c): DOOR_HQ_BUILD_PLAN §9's entry lists what to eyeball first.

## THE RETRO-FUTURIST PASS — the curved shell, the kit, DOOR HQ · the Mall · the Spaceship (2026-09-21, local delivery)
The user's brief (five references: the TWA bridge, the orange conversation pit, the Palais Bulles, the Futuro, 2001's
console): "1960s era retro futuristic — rounded offices, windows, curved walls, groovy curved architecture, lava lamps;
DOOR HQ, the Mall, the Spaceship; make rooms bigger if need be". **THE CURVED SHELL**: a box room's `shell.round` (m)
FILLETS its four corners — three-renderer.js `_hqBuildFillets` (quarter-cylinder walls in the wall sheet, the dado and
the trims following the arc; every piece `_hqSweepStrip`, a profile swept along a path) — and the corner behind is
WALL by ONE exact rule, **`_hqInFillet`**, read by `_hqSurface` / `_hqAirOK` / `_hqCamBlocked` (never a blocker);
data.js **`hqShellInFillet(S, x, z, pad)`** is its twin (the finds refuse a corner) and **`hqShellDoorClearsFillet
(S, wall, at, half, margin)`** the door / wall-prop rule. `shell.cove` (the radius) = the wall meeting the ceiling in
a quarter-round along every wall and round every fillet (`_hqBuildCove`; `_hqInCove` keeps the boom out). Neither on
an open / cave / terrain / edge room. RULES: a door on a round room's wall ends ≥ 0.4 m before the fillet's tangent
point (the fillet radius is BOUNDED by the nearest door — reception 0.9, the bridge 2.3), a wall prop clears it, a
floor prop / spot / counter never stands inside one; `retro-futurism.test.js` fails naming the row. **THE KIT**
(`_hqProcBuilders` "THE RETRO-FUTURIST KIT — THE PROCS"; catalogue rows after `false_window`): `lava_lamp` /
`lava_lamp_floor` (the wax on a ticker; a light; `color` / `wax`), `sputnik_lamp` / `saucer_pendant` /
`disc_cluster` (ceiling lights), `mushroom_lamp`, `egg_chair` (the opening is +Z; a seat), `tulip_chair`,
`tulip_table` (`r`), `curved_sofa` (a 60° arc about a centre `r` IN FRONT — six rows make a ring, `face` toward
the centre), `porthole` / `pod_window` (`size`, `round`, `view`: sky · mountains · stars · space; the sky drifts —
`_hqPaneTex`), `retro_console` (2001's lamp bank on a ticker; the operator at +Z), `shag_rug`, `space_divider`,
`pod_bed`; doorhq's room-light regex counts the lamps. Looks `HQ_ROOM_LOOKS.retro` (the facility) / `.spaceship`;
the mall's retuned in place (an identity pin). THE ROOMS: the foyer, reception, Room 86 (15 × 12 — THE CONVERSATION
RING), the three wing lobbies (12 × 8 / 11 × 8), the penthouse (11 × 8), the corner office (a cove only), four floor
lava lamps in the hall; the spaceship's airlock / hold (17.5 × 14 — ten field cells, THE CRYO ROW) / bridge (16 × 12, THE CONSOLE BANK,
the nav counter at x 6.6); the mall's **THE FLIGHT TUBE** (`hqRingBridges` r 21 at y 4.63 — 3 cm proud of the
galleries, landing on their inner corners, open 215°–325° round the clock tower), THE LOUNGE rings, the pod windows
over the upper shopfronts (mount 8.6 / 9.2 — the shopfront band reaches ~8 m). A room variant's mood merges over a
sheet with NO mood (Room 86 keeps none — doorhq pins it). `npm test` runs `retro-futurism.test.js`. UNSEEN LIVE
(RULE #1c): DOOR_HQ_BUILD_PLAN §9's entry lists what to eyeball first.

## THE HDR BLOOM — the bloom is a property of light, never of albedo (2026-09-22, local delivery)
The user: "why does the bloom affect white things so badly? the sky in the city, the snow in Antarctica / the North
Pole — I have to turn the bloom all the way off just to see anything; I shouldn't see a glowing floor just because
the floor is white." ROOT CAUSE (three-post.js): the composer's target was 8-bit and every material tone-mapped
ITSELF (ACES + exposure in the fragment shader), so the frame the bloom read was clamped to [0, 1] — sunlit snow, a
white wall and a day sky sat at ~0.9, exactly where a lamp lens sits, and no threshold could tell them apart. NOW:
`_hdr` (half-float supported, no `EW_NO_HDR_BLOOM`) → the composer's target is `HalfFloatType`, the renderer's
`toneMapping` is `NoToneMapping` while the composer is up (`_recompileSceneMaterials` rebuilds anything compiled
before), the scene renders LINEAR light — a lit white can never exceed the light budget (sun 1.0 + hemi 0.45 +
ambient 0.38 ≈ 1.8 on a white albedo) while an emissive lens / an additive VFX stack / the sun's disc runs past it —
the bloom's own mip chain is retyped half-float (`_hdrBloomTargets`), every threshold site goes through
**`_bloomThrFor(ldrThr, base)`** = `_hdrEnc(BLOOM_HDR_LINEAR × min(1, ldrThr / base))` (`BLOOM_HDR_LINEAR` 2.0 —
THE ONE DIAL; a look's `bloomThr` / the LDR constants express a LOWER bar as a share of their default; the LDR
fallback keeps the old numbers), and **THE TONE MAP PASS** (`_toneMapPass`, right after the bloom, before DoF / AA /
cinematic / retro) does ACES (three r128's, verbatim) or linear × the same `toneMappingExposure` every site already
writes (`_tmSync` before both `_composer.render()`s), alpha through. The multiply decals' `toneMapped = false` now
does what it meant (the white multiplies the pre-grade floor). **`ThreePost.renderDirect(scene, cam, rect)`**: a
scene drawn straight to the canvas under the HDR chain is raw linear — the splitscreen panes (three-renderer.js
`showSplitscreen`'s pane loop) go through it (a canvas-sized half-float scratch target + the tone map quad in the
caller's viewport). RULES: never `renderer.render` to the screen from a battle / HQ scene while the composer is up —
`renderDirect`; a new post pass that reads LDR goes AFTER `_toneMapPass`; never write `_bloomPass.threshold =` bare.
The default strength is 0.3 under a fresh key (`ew_bloomStrength_v3` — the v2 values were workarounds for the bug),
the pause / settings slider steps by 0.01 (ui.js `step="1"`). THE DAY SKY's horizon band is a notch deeper
(`hor` 0.58,0.72,0.92 / `below` 0.48,0.56,0.68 — the pale near-white band read as a glowing strip once the fog
washed into it). `npm test` runs `hdr-bloom.test.js`; day-sky.test.js's horizon pin moved. UNSEEN LIVE (RULE #1c):
the whole look — a lamp lens vs the wall beside it, snow at noon with the slider at 1.0, an additive VFX stack's
roll-off under ACES (it lands brighter, then compresses), the panes' blit, iOS (half-float colour buffers).
`BLOOM_HDR_LINEAR` is the edit if a bright surface still glows (raise) or a lamp no longer does (lower).

## THE FRAME GUARD — the HQ loop survives a throw + the SMAA load order (2026-09-22, local delivery)
The user: "I cannot move at all inside DOOR HQ" after the seamless-field session. Headlessly (the repo scripts, stand-in
assets, the real path title → menu → intake → Play → the foyer, real key events; an encounter in the haunted hall and the
return) HEAD walked fine, and nothing in the three deliveries' diffs touches the walker — so the fault could not be named
from here. What WAS established: three r128's `renderer.setAnimationLoop` runs the callback BEFORE it requests the next
frame (WebGLAnimation.onAnimationFrame), so ONE exception anywhere in the HQ frame — a tick, a proc's ticker, a landed
model's hook, the post chain — ended the loop for good: the picture froze and every key was dead, exactly the report.
three-renderer.js **`_hqFrameGuarded`** (what setAnimationLoop takes now) runs `_hqFrame` under a try / catch: the error
is logged ONCE per message (`console.error('[HQ] the frame threw …')`, `window._ewHqFrameErrors`), map.js's
`onFrameError` toasts THE FRAME THREW · <message> · see the console, the scene is still drawn and the next frame comes.
**READ THAT FIRST on any "frozen building" report** — the console names the thrower; `_hqFrame` itself is untouched
(the source pins scan its body). Also fixed: index.html loaded `SMAAPass.js` BEFORE `EffectComposer.js` (which defines
`THREE.Pass`), so it threw "Class extends value undefined" on every page load and SMAA was never available — it loads
after the composer now. Token `20260922-hqframe-guard-01-cors`. Unseen live (RULE #1c): the user's own console.

## THE BUILDING IS 3D — the room that spawned nobody (`chars: 0`), the walker included (2026-09-22, local delivery)
The user: "I cannot move or look around inside DOOR HQ"; their console: `[HQ] entered foyer (box) — doors: 2 props: 31
chars: 0` and no `[HQ]` warning. ZERO characters = `_hqSpawnCharacter` returned null for the walker and everyone else,
and the ONE silent path to that is sprites.js `getRace3DModel` / `getCastModel` / `getRaceModelSkin` answering null
under **`window.EW_DISABLE_3D_UNITS`** (the board's "3D unit models" preference: Settings → Performance LOW, the
toggle, or Auto on a device that reads as mobile — index.html's boot block). The building has no sprite path, so
under that setting the room stood empty: no walker record → `_hqTickWalker` returns on its first line, the camera has
nothing to follow, the mouse is dead, nothing is logged. (The seamless-field rev 3 diff touches nothing on the spawn
path — the setting flipped on the user's machine, whatever flipped it.) RULES now (three-renderer.js): (1) the HQ
resolves its rigs with the flag LIFTED — `_hq3DOn()` / `_hq3DOff(was)` round `_hqSpawnCharacter`'s resolution, the
`_hqSpawnPopulation` call in `_hqEnter` (the roster / cast / skin reads inside), `warmAvatar` and `setAvatar`; the
board's own reads are untouched (a sprite board is still the player's choice); (2) a character that finds no rig is
NEVER silent — `[HQ] no rig resolves for <race> <gender> — <id> was not spawned` (a `[HQ]` warn); (3) the load
card waits for the walker's rig again (the gate's `EW_DISABLE_3D_UNITS` clause is gone). Read the flag first on any
"empty room" / "cannot move" report: `window.EW_DISABLE_3D_UNITS` in the console, `localStorage.ew_units3d` /
`ew_perfMode`.

## THE FLAT RINGS + THE CLEAN BOOT + THE BOOT DIAGNOSTIC (2026-09-23, local delivery)
**THE FLAT RINGS** (three-renderer.js `_fieldDrapeRing`): under a true-ground field the reticle and the
selected-tile marker are a FLAT PLANE again — lifted to the HIGHEST ground sampled under the ring's footprint
(capped half a tile off the unit's top) plus `RING_FIELD_LIFT × HL_FIELD_LIFT`; only the tile highlights
conform to the slope (the user's rule). The grid geometry stays (`RING_FIELD_SEGS` is one segment now).
**THE CLEAN BOOT** (battle.js `prepareBattleStateFromCurrentBuilds`, the block after `_finalizing = false` —
every launch path runs it): the loop's TRANSIENT latches are dropped on every boot — `_actionExecuting` +
its watchdog, `_blitzActiveUnitId` (a stale id parked the stall watchdog in its "active unit" branch, so a
match that never activated was never kicked), `_prevBlitzActivePlayer`, `aiThinking`, `pendingTarget`,
`uiDialog` (+ the overlay), the walk flag, the HUD's `_hrlgHoldUntil`, the arrival's timer + body classes,
the camera's seed hold, the AI safety / kick timers. The user's "second battle: no menu, no enemy, no
clicks" could NOT be reproduced headlessly (four endings, two launch paths — the two-fight probes in
PLAYTEST_NOTES "THE SECOND FIGHT"); this is the hardening. **THE BOOT DIAGNOSTIC** (`_afterVSSplash`): ten
seconds after the boot completes with no unit activated, ONE `[BOOT]` console line names every gate the
turn loop reads (`actionExecuting · roundAdvanceInProgress · pendingReplace · uiDialog · aiThinking ·
walkAnim · dying · cinematic · cameraBusy · bootPending · simul · spellLab · autoPlayers · controllers ·
order`) and kicks `maybeAdvanceTurn` once unless a dialog / a cinematic / a seat pick owns the frame — READ
THAT LINE FIRST on the next "the fight starts but nothing happens" report.

**THE BUILDING MERGE + THE INSTANCE PASS + THE WALK'S READOUT (OPEN_WORLD_PLAN.md Phase 0, 2026-09-26).**
Measured first (`measure_rooms.js`, repo root): Downtown drew 2,701 calls for 6,292 meshes, and the props
were NOT the bulk — the map-builder building prisms (`_nrSpriteBuilding`) drew a plane per storey per face
(~20 meshes a building). A face is now ONE mesh (a quad per storey, same vertices + UVs): 2,701 → 1,765.
THE INSTANCE PASS (three-renderer.js, before THE GATE; `HQ_STAGE_RULES.instanceMin` 2 / `instanceCell` 64)
batches, once the room is ready, the meshes that share a `_ew_shared` geometry and `_ew_shared` materials
(the misc cache + `_hqPropMatPick`) into one InstancedMesh per 64 m square; later files join as new batches
(2 s rescan). The originals stay (hidden, still raycast, still moved by their owners); `H.scene.onBeforeRender`
reads every copy back once a frame (hidden/detached ancestor → zeroed; changed material or an owner's
`visible = true` → handed back for good, `_ew_noInstance`), and a batch's matrix is scaled so the shared
geometry's bounding sphere covers the square (culling stays right for the camera AND the shadow map). Vertex
hooks other than `_hqAoHook` (which gained the `USE_INSTANCING` branch) keep a mesh out. `_hqLeave` drops the
batches (after `_hq = null`, before `_hqHandoverStash`) so the battle takes the originals as before.
Downtown with a stand-in GLB for every file: 2,299 → 1,931 calls. Kill-switch `window.EW_HQ_NO_INSTANCE`;
`ThreeRenderer.hq.dev.hqInst()`. THE READOUT: the FPS counter (Settings → Video) in the walk prints
`N CALLS · NK TRIS` summed over the frame's every render (`renderer.info.autoReset` off for the frame).
Test: hq-world-map.test.js (the pass on real three r128 in a vm; skipped without three).

**THE STAGE (OPEN_WORLD_PLAN.md Phase 1, 2026-09-26).** A staged room (a part of a zone in
`HQ_STAGE_RULES.zones`, today the city) builds its joined neighbours INTO THE SAME SCENE after it is ready:
the same builders, one step a frame, each into its own part record (`_hqPartFields`) under a root at the
neighbour's frame, `_hq` pointed at a stand-in while it builds (`_hqStageRun`). The record split is the rule
for every later edit: a key a builder writes that belongs to the ROOM stays out of `_HQ_ZONE_KEYS`; a key the
visit owns (the walker, the camera, the sky, the input, the light pass) goes in it, or the crossing will swap
it. A reader that asks about a point past the current box goes through `_hqStageSurface` / `_hqStageCam`
(the neighbour's own rules, in its metres). THE LAMP BUDGET keeps the count of lit point lights constant (a
change recompiles every material). The terrain field is 32 m tiles (`_hqTerrainTiles`; each tile its own
geometry — the battle's dig moves one mesh's vertices — with the whole field's normals). A neighbour attaches
only when its own gate is idle (the black-texture rule). Kill-switches: `window.EW_HQ_NO_STAGE`,
`window.EW_HQ_NO_TILES`. Measured headless (software GL ≈ 1 s a frame, stand-in textures): both Downtown
neighbours stood ~80 s after the card; the crossing itself is one frame. Test: hq-stage.test.js.

## THE SMOOTH ATTACH — the sliced build, the warm-up, the static batch, the bitmaps (2026-09-27, OPEN_WORLD_PLAN Phase 11, zip 14)
Full entry: OPEN_WORLD_PLAN.md §12 "PHASE 11 SHIPPED". What a later thread needs:
- **The slice**: `_hqBuildTerrain`, `_hqBuildOuterGround`, `_hqPlaceProps` are generators inside. Set `_hqSliceAsk = true`
  just before the call to get the iterator back; otherwise they drain themselves (the old synchronous behaviour).
  A new heavy loop inside them should add `if (_hqSliceDue()) yield;` (it is a no-op outside the stage's slice,
  `_hqSliceEnd` 0). A nested builder that is itself sliced is called with `yield*`. Budget: `HQ_STAGE_RULES.buildMs`.
  `hq.stage().parts[id].slice` shows frames, units, the longest unit and frame.
- **The warm-up** (`_hqWarmNew` / `_hqWarmRun`): a built part attaches only after its programs compiled under the
  lamp pick it will draw with (`_hqStagePick`). A new stage step that adds lights must go through `_hqStagePick`, or
  the warm-up compiles for the wrong light count and the attach stalls anyway. `HQ_STAGE_RULES.compileMs` (optional).
- **The static batch** (`_hqBatch*`, `hq.batch()`, `EW_HQ_NO_BATCH`): originals stay in the scene and hide only during
  `renderer.render`. To animate or recolour a shell mesh after attach, just do it: the watchdog breaks its batch
  within 500 ms. To opt a mesh out up front, give it one of the `_HQ_BATCH_FLAG_OFF` keys, a custom
  `onBeforeRender`, or `frustumCulled = false`.
- **The bitmaps** (`_texBmpOk` / `_texFetch` `o.bitmap`): Chromium only, walk sheets only; `EW_NO_BITMAPS` off.
- **THE SHEETS THE RIGHT WAY UP (2026-12-28)**: the classic renderer ignores `flipY` for a bitmap, the node renderer (WebGPU and its WebGL2
  backend) honours it, so in Chrome every bitmap sheet was turned twice and hung upside down (the car pack's tyres on its doors, wall sheets
  with a top). `_texBmpFrom` turns the picture at the decode only for the classic renderer. Exception: `/terrain/calm/` ground on WebGPU stays
  turned, to lie the same as its compressed twin; only those sheets wear a twin now (`_SHC_NO_TOP`; Firefox never wore one). A turned bitmap
  carries `_ewTurned`: code that copies a sheet to a canvas asks `_ewBmpTurned(img)`, never "is it an ImageBitmap". Firefox was always right.
- Test: `hq-attach.test.js`. A vm test that extracts `_hqStageRun` must also extract `_hqStageTZone` (and
  `_hqStageLamps` needs `_hqStagePick`).

## THE PORTALS + THE MEMORY BUDGET (2026-09-28, WORLD_GEOGRAPHY_PLAN G1 = OPEN_WORLD_PLAN Phase 12, zip WORLD_GEOGRAPHY_1)
- **The portals** (`_hqCull*` in three-renderer.js, beside the stage ring; ticked right after `_hqStageTick`). A
  neighbour joined ONLY by door spans (`_hqCullCand`) is hidden with `partRoot.visible = false` (kept built, attached,
  ticked) while every door toward it is shut (`_hqCullShut`: leaf landed under `rec.leafG`, `openT` 0, not see-through,
  walker beyond swing + 0.75 m) or its doorway box is off screen (`_hqCullSees`). `_hqCullWant` is the pure rule (the
  tests' truth table). Off unless the current part is a closed box with the eye inside, every other staged part is a
  closed box, and the room has no mirror. A part with a spot / sun / shadow-casting lamp is never hidden.
- **The light count.** Hiding a root drops its lamps from three's point-light count and would recompile every program.
  `_hqStagePick` counts a hidden root's lamps anyway and returns `pad`; `_hqStageLamps` lights that many dark pads
  (`hq_cull_pads` group in the scene, intensity 0, `_ew_cullPad`); `_hqWarmNew` drops pads from "now" and adds them to
  "next". Resets: `_hqStageSwap` (top), the `_hqStageAttach` detach branch, `_hqLeave`, the switch.
- **The memory budget** (`_mm*`, before `_miscModelInstance`). `_miscModelCache` entries carry `at` (Date.now: the vm
  tests have no `performance`) and `bytes` (`_mmBytes`). `_mmTick` every 4 s in the walk; over budget it gathers live
  geometry uuids (`_mmLive`: the walk scene, every stage part, the battle scene, the menu, the hand-over) and drops via
  `_mmPick` / `_mmEvict`. A file the spells took through `_oneFileGltf` is marked `_ewOneFile` and never dropped. A
  dropped file a stray clone still draws re-uploads from its arrays (three re-creates buffers), so a missed holder
  costs a hitch, not a black mesh. `_mmRead` = `hq.mem()` / `perf().mem`; `_mmLine` = the readout's MEM part.
- Switches: `window.EW_NO_PORTALS`, `window.EW_NO_MEM_BUDGET`, `window.EW_MEM_MB`. Tests: hq-joins, asset-store.

## THE RENDERER PLAN R1 — three.js r128 → r147 (2026-10-02, zip renderer/ENTROPY_WARS_R147.zip)
RENDERER_PLAN.md is the plan of record for the three.js upgrade (R1 r147, R2 current + the module shim, R3-R7 the
add-ons); its §9 is the log. R1: index.html's three.js + the ten `examples/js` add-ons move to 0.147.0 on jsdelivr
(the last release that ships `examples/js`; the UMD `three.min.js` is gone from npm at r160, so R2 is the module
shim). three-renderer.js `_ewHeightFogPatch` now reads the fog varying's name off `ShaderChunk.fog_vertex`
(`fogDepth` in r128, `vFogDepth` from r129) and warns when no anchor bites — the r128 string would have no-op'ed
silently and dropped the HQ height fog. The audit script (r128 vs r147, every `THREE.*` name + every shader string
our `onBeforeCompile` hooks replace) found nothing else; `getInverse` / `RGBFormat` / `getMaxAnisotropy` were already
guarded. The sandbox load check runs playtest_hq_offline.js with the mirror regexes pointed at `three@0.147.0`
(`npm i --no-save three@0.147.0`): REV 147, fog patch in both chunks, the post stack renders.

### R1b — the two r147 breaks the audit missed (2026-10-02, zip renderer/ENTROPY_WARS_R147B.zip)
mondo's first r147 playtest: rigged models missing, textures flickering, the city blown out. (1) The triplanar
terrain hook (`#include <map_fragment>` replacement) called `mapTexelToLinear()`, gone since r136 (the GPU decodes
sRGB textures now): the ground program failed to compile, the ground vanished (the sky + bloom washed the frame),
and the invalid program drew with whatever was bound before it (the flicker). Dropped the call. (2)
`SkinnedMesh.boneTransform(index, target)` reads the vertex FROM `target` since r129 (r151+: `applyBoneTransform`);
`_skinnedBBox` passed an unset target, the box collapsed and the fit scale went ~5000× (units 130 m up). Now
`v.fromBufferAttribute(pos, i)` first and `applyBoneTransform` when it exists. Sandbox repro: the offline harness
with CDN assets routed through the proxy (`route.fetch` + ACAO) and `VER=` picking the three.js tarball; battle
units on r128 measure world scale 0.77, on r147 5364 before the fix. Details + the lesson: RENDERER_PLAN.md §2.

## THE RENDERER PLAN R2 — three.js r147 → 0.186.1, the module shim (2026-10-02, zip renderer/ENTROPY_WARS_R186.zip)
One copy of the current three.js, loaded as ES modules: index.html's import map (`three`, `three/addons/`) now
points at 0.186.1 and an inline `<script type="module">` shim, where the r147 script tags were, imports three plus
the add-ons the game uses (composer, Pass + FullScreenQuad, Render/Shader/UnrealBloom/SMAA passes, the shaders,
CSS2D, OBJ/GLTF loaders, SkeletonUtils, MeshoptDecoder), copies the frozen namespace into a plain object, hangs the
add-ons on it under the examples/js names (`THREE.Pass.FullScreenQuad` too), sets `ColorManagement.enabled = false`
and assigns `window.THREE` / `window.MeshoptDecoder`. Every game `<script src>` carries `defer` (a module script is
deferred, so the game scripts must be too, to keep running after it in document order); the three inline blocks that
test a deferred script's globals (data.js fallback, sprites fallbacks, the first-launch profile hook) are modules now.
The menu sky shader shares that copy (it was a second, r160 one). Rules for the look, all in three-renderer.js:
`_ewTexSetSRGB` / `_ewTexIsSRGB` / `_ewTexCSKey` wrap `encoding` ↔ `colorSpace` (both spellings work, so the file
still runs on r147); the board renderer pins `outputColorSpace = LinearSRGBColorSpace` (r152's default is sRGB), the
creator viewer sRGB; `_ewLegacyLightPatch` (revision ≥ 155) puts r128's light maths back into `lights_pars_begin`
ONCE at load (× π on every light colour, the linear fall-off ramp, lightmap × π) and swaps `THREE.PointLight` /
`THREE.SpotLight` for subclasses whose decay defaults to 1 — no light construction changed. three-post.js: `_SsaoPass`
is a class extending `THREE.Pass`; the shadow type reads the chunk for `SHADOWMAP_TYPE_PCF_SOFT` and picks PCF when
it is gone (0.186.1 removed PCFSoft; its PCF samples a hardware shadow sampler = the soft look). Two breaks only the
load check found: the current three.js declares `vUv` only for anisotropy (maps read `vMapUv`), so the water hook on
MeshLambertMaterial carries its own `vEwUv` varying now; and `_skinnedBBox` gated on `typeof n.boneTransform` (gone
since r151) — rigs fell to the naive box and the fit scale went 94×; the gate accepts `applyBoneTransform`. The
creator viewer's deprecated `THREE.Clock` is a two-line delta timer. BatchedMesh for the static batch is R2b.
Sandbox check: probe_r186.js / probe_field_r186.js (the R1b probes with the mirror regex `three@0.186.1/(.+)` →
the npm tarball; modules need no special content type) — REV 186, the fog patch in both chunks, no failed program in
the rotunda, the city or a battle, rigs at the r147 scale. Details + the audit: RENDERER_PLAN.md §2 and §4.
Hotfix the same day (index.html only): the `modulepreload` links must come AFTER the import map — a module fetch that
starts first voids the map, and Firefox then refuses the bare `three` specifier (no window.THREE, every game script
dead at parse, the raw party builder DOM showing with no title). Chromium tolerated it; the sandbox check missed it.

**R2 follow-up (2026-10-02, after mondo's playtest):** bloom OFF by default — three-post.js `BLOOM_USER_STRENGTH = 0`, pref key
`ew_bloomStrength_v4` (the old key's 0.01 is ignored), and `_bloomUser()` returns 0 while the player has it off so neither a
scene look's `bloomStr` nor the HQ floor (0.42) can switch it back on; the slider still raises it. The grey vertical bar
on the main menu was Firefox's classic scrollbar on the overflowing `.mm-buttons` list (15 doors in a short window):
styles-base.css `scrollbar-width: none` + the webkit twin, and `.mm-label` is `white-space: nowrap` (PLAY VS CPU wrapped).

**R2 follow-up 2 (2026-10-02, "the grey horizontal bars"):** the menu scene's FogExp2 colour was the biome's pale haze
(`B.fog[0]`), the dome's fog band (`uFogTop` 0.04, pow 1.6) never reaches the horizon, so the 350 m ground sheet ended in a
pale strip across the dark sky, the ice ridges as lighter blocks inside it. `_menuHorizonColor(env, night)` = the dome's
`deepLo` at that night plus the nebula's mean lift; the ground and `scene.background` fog to it. Same on r147 (checked with
the reference probe), so a design seam, not an r186 regression.

**R3 KTX2 textures (2026-10-02, RENDERER_PLAN §9):** `npm run optimize -- <dir> --ktx2` (needs `npm i --no-save ktx2-encoder@0.6`
besides the usual gltf-transform deps) writes `.opt.glb` files whose textures are KHR_texture_basisu; `npm run manifest` marks
them `[bytes, sha, 1]`. three-renderer.js "THE KTX2 TEXTURES" (`_ktxLoader`, `_ktxDetect`, `_ktxWait`, `_ktxCpuRead`) loads a
flagged sibling only when the page's KTX2Loader is up and the GPU has a compressed format with an sRGB variant; else the
original .glb. Off switch: `window.EW_NO_KTX2`. Anything that draws a GLB texture into a canvas must call `_ktxNoCompress(url)`
before loading it (the creator hair does). F3 lens line "KTX2 textures".

**R3 second pass (2026-10-28, mondo: "compress the rest of the 3d models"):** 118 more GLBs baked the R3 way (`--ktx2 --check
--flat <mirror>/Assets/opt --root <mirror>`, 365 MB → 127 MB): every model the game loads that the 10-02 manifest missed (the
10-24..10-28 race looks, frankenstein, the 21 new props, space props, wings, unicorn horn, stairs packs, the animals / insects /
instruments / traps / jellyfish GLBs, retro trees). ASSET_MANIFEST.json is now COMMITTED in the repo (the live 431 + these 118,
549 `alt` rows; it was an empty stub), so it no longer counts as an R2-only file: rebuild it by merging, never from a partial
mirror (`npm run manifest -- <dir> --merge` drops every old row under the scanned prefix). Left out on purpose: the 170
per-character `_biped_Animation_<Clip>_withSkin.glb` exports (1.36 GB; loaded only when the animation library fails — no def
sets `noAnimLib`; the voidweaver spider's own clips are the exception and are baked), 8 tiny files the tool kept or refused
(camera_01 grew, PSX_lion, 3 PSX doors, ladybug lost its bones in the check, crow/rabbit point at a missing textures/atlas.png),
and every FBX / OBJ / DAE (the tool is GLB-only: the ocean pack, Spear.fbx, elephant, UFO_Low_Poly, eyeball, street lamp,
Christmas.dae, the car pack, the bats). Gotcha seen in the sandbox: three failed `.opt.glb` fetches set
`window.EW_NO_OPT_ASSETS` for the rest of the page (by design), so a flaky link makes later models load their originals.

**R5 pmndrs postprocessing (2026-10-02, RENDERER_PLAN §9):** three-post.js runs on pmndrs `postprocessing` when index.html's
module sets `window.EW_PP_LIB` (else, or with `EW_OLD_POST` / localStorage `ew_post = 'classic'`, the old three.js chain).
Two merged passes (A: AA + AO multiply + bloom + tone map; B: cinematic + retro) around the DoF. N8AO = Polish row
`ssaoMode` (data.js). F3 "Post" line. `ThreePost.getPostChain()` reports the chain.

**R6 GPU text, HQ plates (2026-10-03, RENDERER_PLAN §8/§9):** the HQ's door / way / portal / counter / trail plates are
troika-three-text rows in the scene when index.html's module sets `window.EW_TEXT_LIB` (else, or with `window.EW_NO_GPU_TEXT` /
localStorage `ew_text = 'css'`, the CSS2D plates). three-renderer.js "THE GPU PLATES": `_hqPlateMake(cls, parts, o)` is the one
builder (returns `{obj, el, chip, gpu}`); records carry `plateGpu` beside `plateEl`; `_hqGpuPlateSet` / `_hqGpuPlateChip` /
`_hqGpuPlateShow` / `_hqGpuPlateOp` / `_hqGpuPlateFace` are the GPU side of the DOM writes. Anything new that labels a place IN
the HQ should use `_hqPlateMake`. Unit nameplates and damage numbers stay DOM overlays on purpose (§8). F3 "Text (HQ plates)" line;
`ThreeRenderer.hq.dev.hqText()` for probes.

## THE RENDERER PLAN R7 — the batched particles (2026-10-03, zip renderer/ENTROPY_WARS_R7_PARTICLES.zip)
three-vfx.js "THE BATCHED PARTICLES": the sprite / world / quad pools draw as InstancedMesh groups (one per pool, blend, texture)
instead of one Sprite or Mesh (and one draw) per particle. Full write-up in RENDERER_PLAN.md §8 + §9. Off: `window.EW_NO_FX_BATCH`
or localStorage `ew_fxbatch = 'off'` (reload). Anything that reaches into a pool entry's `.sprite` / `.mesh` / `.material` must
guard: in batched mode the entries are bare `{ inUse }` slots.

## THE WEBGPU SWITCH — WEBGPU_PLAN W0 (2026-10-03, zip renderer/ENTROPY_WARS_W0_SWITCH.zip)

`?ew_gpu=webgpu | webgl2 | webgl` (sticks in localStorage `ew_gpu`; default webgl = nothing changes). On the
two node modes index.html document-writes a module that loads `three/webgpu` into `window.THREE_GPU`, and
three-renderer.js `_ewMakeBoardRenderer` builds a WebGPURenderer (`forceWebGL` for webgl2) for the board only.
`_ewGpuCompat` stubs capabilities/extensions, guards render/clear until `init()`, swaps ShaderMaterials for
plain stand-ins in the render-object hook, copies the shadow pulse onto per-light flags, registers the legacy
light classes. three-post.js: no post on the node renderer. F3 lens + `?ewdiag=1` name the backend. The picture
is plain on purpose: W0 measures the frame only. Full list of what changed from the plan: WEBGPU_PLAN.md §10.

### W0 fix 1 — the shared buffers (2026-10-03, zip renderer/ENTROPY_WARS_W0_FIX1.zip)
`webgpu` froze on Firefox: three 0.186.1's WebGPU backend destroys an interleaved attribute's shared InterleavedBuffer
on a geometry dispose and keeps the dead buffer on file ("Buffer with '' label has been destroyed"). `_ewGpuSafeBuffers`
leaves interleaved buffers to the GC and defers other destroys to the next frame's first render. F3's Renderer line
counts uncaptured GPU errors. Drop it when three fixes WebGPUAttributeUtils.destroyAttribute.

### W6 — the render bundles (2026-10-03, zip renderer/ENTROPY_WARS_W6_BUNDLES.zip)
Downtown on WebGPU cost 12.7 ms CPU vs 6.0 classic (three's per-draw cost). three-renderer.js `_ewBunTick` flags the
HQ's static groups as bundle groups in place (WebGPU backend only), re-records them from a per-frame signature, records
unculled, runs bundles after the backdrop (negative renderOrder) and before everything else (W6 fix 1: run first, the
camera-centred env ground painted over the hall's lower walls), re-records a group whose recording skipped a draw
because its pipeline was still compiling (W6 fix 2: the warm-up's compile is compileAsync on WebGPU), bumps an epoch on every freed GPU resource, and keeps three's bundle bookkeeping across a nested render (W6 fix 3: the shadow pass renders inside the first recording and cleared it, so the static batch's walls replayed with the first frame's camera). Full rules: WEBGPU_PLAN.md
§10 "W6 built". `ThreeRenderer.bundles()`; off with `?ew_bundles=0`.

### W2 — the shader programs (2026-10-03, zip renderer/ENTROPY_WARS_W2.zip)
Every hand-written GLSL program has a TSL twin the node renderer swaps in, keyed by its fragment source (three-renderer.js
"THE NODE PROGRAMS", `_ewProgs`); the twin reads the classic material's own uniforms, so the game still writes the
classic material. Other files register with `ThreeRenderer.nodeProgram(fs, key, fn)` (three-vfx.js ambient,
three-vfx-effects.js flame / energy / orb, three-lightning.js MeshLine). Sprite Points draw through an instanced quad
proxy (`_ewPointProxy`; WebGPU points are 1 px). A NEW ShaderMaterial needs a twin or it draws as a flat stand-in on
WebGPU. Console: `ThreeRenderer.nodePrograms()`. Details: WEBGPU_PLAN.md §10 "W2".

### THE WARMED TWIN (2026-11-12, the foyer's one `Material "ShaderMaterial" is not compatible` line)
The line came from the room warm-up, not from a missing object: `_hqWarmRun`'s renderer.compile is compileAsync on the node
renderer, and compileAsync calls `renderObject` straight, past the draw hook that swaps a ShaderMaterial for its twin. The
foyer's dust motes (`atmos:dust`, a Points ShaderMaterial) were warmed raw: three logged the line once and the twin the real
draw uses was never warmed (the motes always drew, through the hook). The `r.renderObject` wrap in `_ewGpuCompat` now gives an
unswapped classic shader material the same twin / point proxy. Any future "is not compatible" line: log the object in that wrap.

### W1 — the material layer (2026-10-03, zip renderer/ENTROPY_WARS_W1_MATERIALS.zip)
The node renderer draws the GLSL hooks' effects: the legacy light levels, the height fog, the room-box AO, the terrain
sheets, the fluid tops (waves, caustics, glints), the three sways, the creator's vertex-colour glow, the backdrop's horizon
band, the world dissolve and the batched particles' opacity. three-renderer.js `_ewNodeDress` dresses the node copy of
each hooked material (by hook identity or the factory's `_ewNode` tag; layer hooks carry `_ew_base` / `_ew_layer`).
A new GLSL hook needs a dress here too or it draws plain on WebGPU. `ThreeRenderer.nodeLayers()`. The grade is W3.

### W3 — the post stack (2026-10-04, zip renderer/ENTROPY_WARS_W3_POST.zip)
three-post.js "WEBGPU_PLAN W3 — THE NODE CHAIN": on the node renderer the post is one three `RenderPipeline` per shape
(`aa|ao|BDF`, cached): scene pass → AO (the classic SSAO ported, or GTAO for the "N8AO" row) → bloom (`BloomNode`, off
by default) → (no tone map: the classic post never tone-mapped, W3 fix 1) →
SMAA / FXAA → tilt-shift DoF → the Cinematic / Retro frame (one TSL `Fn`, model-only mask) → canvas. The rest of the
file drives stand-ins with the old shapes (`_bloomPass`, `_cinematicPass.material.uniforms`, ...), so every set* still
works. Auto exposure reads back async; `renderDirect` tone-blits per pane. Two traps found on the way: three's node
effects clear the render-object hook while they run (three-renderer.js re-arms it for the nested scene render, or no
shader twins / point proxies / shadow pulse inside the chain), and three 0.186.1 re-uploads only the FIRST attribute of
an interleaved geometry after a dispose (`_ewGpuInterleaveFix`; every Sprite shares one quad, so one disposed sprite hid
every light halo). No TRAA yet (W8 brings the velocity pass). `?ew_gpu=webgl` stays the reference look.
W3 fix 1 (main menu too pixelated + too dark): the retro grid now follows the canvas size once the chain has loaded;
the chain no longer tone-maps (classic WebGLRenderer r153+ tone-maps only straight to the canvas, so the classic post
look never had it; `_hdrSupported` was always false since `NoToneMapping` is 0); and a node dress must not read
`normalWorld` / `normalView` inside `setupDiffuseColor`: it builds three's once-only lit normal early and the direct
lights go dark on that material. Use `normalWorldGeometry` there (the `_hqAoHook` twin did this to every HQ wall and floor).

### W4 — the libraries and the edges (2026-10-04, zip renderer/ENTROPY_WARS_W4.zip)
On the node renderer the HQ plates are canvas-painted planes (`_hqCvPlate` / `_hqCvPaint`, same rows as the troika
plate, fonts from `document.fonts`); troika is WebGL-only. Clip planes: a material's `clippingPlanes` become discards
(`_ewNodeClip`), the reflector's mirrored draw uses a `ClippingGroup` (node three ignores `renderer.clippingPlanes` and
material planes). A lost WebGPU device rebuilds the board renderer in place (`_ewGpuRebuild`, `ThreePost.swapRenderer`,
max 3 a session; console `ThreeRenderer.gpuRebuild()`). The quarks row is hidden on the node renderer; the AO row
reads GTAO there. Sandbox trap: at ~2 fps with the proxy, a room's textures can take 30+ s, so its walls read black in
an early shot on BOTH branches; wait before comparing.

## THE NEAR ROOTS — the green props in the battle's room (2026-10-04, zip haunted-props/ENTROPY_WARS_HAUNTED_PROPS.zip)
mondo (Haunted House arena, WebGPU): the shrubs, rock pillar, sign post, trees and stump drew as flat green silhouettes, the
rim props too. Cause (both renderers): the battle's room (`_hqBuildRoomInBattle`) and the near setting (`_hzRunNearBuilder`)
sit in `_horizonGroup` and tagged their materials `_ew_hzNear` once, at build. GLBs that landed later (the room's Meshy props
and doors, the retro trees, `_hzMiscKit` snags/stumps) came with fresh untagged materials, and the next `_applyHorizonFog`
pass gave them the altitude fog meant for the far roster. Seen from the battle camera (looking down) its band is full, so
each drew as 95% of the retro fog colour (green preset 0x2f4d3f). Fix: both groups carry `_ew_hzNearRoot`; `_applyHorizonFog`
walks the tree and tags anything under such a root as near instead of fogging it. Same delivery: `garden_ring` (Room 1618 and
the haunted grounds) set its cobblestone UVs to ground metres (1.2 m a stone) — a RingGeometry's UVs span its diameter, so
the old 8 × 1 repeat stretched every stone. Latent, not fixed: the hzfog hook's closure has one toString for every base hook,
so on the node renderer two hzfog materials over different bases can share a build (three's cache key strings functions).
NO MESHY TREES (same day, mondo: "i dont even want to use that meshy tree anywhere in the game"): the catalogue rows dead_snag,
hollow_dead_tree, pine and hollow_tree are retro-pack files now (`base: 'rt'` = Assets/foilage/retrotreepack/GLB/, read by
_hqModelUrl and the held-prop loader); the near settings' snag / dead tree / hollow tree are `_nrTree` retro trees; the tree
WAYS (hollowtree / deadtree) keep their procedural trunk with the hole (no GLB over it); the four Meshy files are gone from _MISC_GLB.

## NO LIGHT BOX (2026-10-04, mondo: "lets get rid of this light box thing around the cube ... it looks like shit")
- The cube glow shell went in PR #92 (other thread); this note covers the shafts.
- `_buildLightRays`: the battle god-ray box shafts + floor pools + motes are no longer built (it clears any old group and returns).
- `_hqLightShaft` returns null: DOOR_HQ.lightShafts rows and the `light_shaft` catalogue prop draw nothing (same box beam).
- Don't bring any of these back.

## THE BUNDLE CONTENTS FIX (2026-10-05, arena floor over a dug unit)
mondo: "in the battle arena my unit is at lower elevation but the floor is still drawn above them". On WebGPU (ew_gpu=webgpu)
the field bundles (W5a round 5) replay the room's floor; a dig deforms that floor IN PLACE (_fieldDeformMesh writes new
positions + needsUpdate), so _ewBunGeo's structure hash (ids + lengths) held, the group stayed `static`, and three skips
geometries.updateForRender for a static bundle (three.webgpu.js NodeMaterialObserver.needsRefresh) — the new vertices were
never uploaded. Fix: every attribute/index `version` is now part of the VALUES hash (_ewBunGeo → g._ew_bunV, mixed into hv
by _ewBunObj): a static group re-records once, a group whose buffers keep moving is demoted to non-static (three's own check
uploads them). WebGL was never affected. Token 20261005-arenafloor-01-cors.

## NO LIGHT BOX, THE WHOLE GAME (2026-10-05, mondo: "get rid of all of those lights in the game, they look like absolute shit")
Every fake light volume (additive/see-through shafts, beams, cones, wedges, veils in openings, glow shells, floor light pools)
is gone from three-renderer.js; grep `NO LIGHT BOX (mondo 2026-10-05)` for each site. Real PointLight/SpotLight objects and
spell VFX stay. Sites: the battle intro crossing + main menu door (`_introBuildDoor`: veil, halo, wedge, pool, leaks);
battle door deployables (`_buildDoor3D` veil, `_captureDoorDress` glow/shim/floor, `_standingDoorDress` lit pane -> dark
tinted pane, god rays, hell lip, gust fan, floor), grave gate sheet -> dark, tesla corona, healing totem cone, crystal shells;
horizon/setting props (`_hzLoneDoor` veil+wedge+core, `_hzGateway`/`_hzGoldGate` veils, `_hzLightPillar` empty, saucer cones,
inner-sun shaft, holo pyramid/apron beams, tome cone, Luxor sky beam, cyberpunk/strip wet sheens, grin-skull pool, igloo door,
rose-window disc, crystal shard shells, grey tube shell, horizon lighthouse planes); HQ (`_hqSeaArm` god rays, submarine
cones, lighthouse cones, temple dome shell, gun-door pane+glow+lane cone (SpotLight kept), Threshold portal pane+mouth glow
(rim kept), dash-door pane, upwelling shaft, battle marker / heal zone columns, way openings (wardrobe, closet, train,
timemachine = dark backs; taxi, well, pool, gutter, tree hole, mirror, painting, screen = sheet/glow not added), void-island
floor glow, cine-void actor pools, HQ cube glow, heaven-stair gate glow, garage-ramp haze). Kept: sanctuary/nexus zone
walls (gameplay markers), action tile glow (attack/spell), derelict engine exhaust plumes, small bulb halos. Never bring back.

## NO STAND-INS (2026-10-05, mondo)
mondo: fallback models/geometry "look like absolute shit ... completely deleted from the game, never shown again. i would
rather the spells load without a model". Cause: spell props loaded only on first cast (the battle card warmed only
basic-attack props, the party builder warmed nothing), so `_wpnInstance` returned null and the procedural stand-in drew.
- three-vfx-effects.js: every load-time procedural prop (swords, guns, UFO, cannon, arrows, rocks, cars, moon, missiles,
  mushrooms, crowns, gates, clouds, jets...) is gone; a missing model draws nothing (empty Group). Kept: finisher
  choreography bodies (capsule victims), glows/particles/debris. `warmSpellLibrary(onProgress)` loads all `_WPN_MODELS`,
  the spell misc GLBs (`TR.warmMiscModels`, pinned), the sedan and terrain sheets once; textures capped at 512 (1024 for
  big props) via the new `texCap` on `TR.assetGltf` / `_capModelTextures` to keep M1 memory sane.
- battle.js: the loading card waits on warmSpellLibrary (label LOADING SPELLS), LS_MAX_WAIT_MS 90 s.
- party-builder.js: warms the library + every roster vessel on open; a clicked preview waits for it, hover skips.
  HeroViewer3D shows the 2D fallback only for vessels with no 3D model.
- three-renderer.js: units draw nothing (no sprite slab) while their GLB loads; a final load failure rebuilds with the
  2D sheet. HQ/board procedural stand-ins hide at once or were deleted (intro door panel, bone pile, grin skull, key,
  nr tree, canopy stand-in, vehicle proc). Modelled projectiles fly as an empty carrier until loaded.
Cultist summon (follow-up): the procedural robed figure is deleted; it wears the cult1 cast rig (posed on idle frame 0), warmed by warmSpellLibrary via TR.warmSummonModels.
Leftovers: PERF_LOW scenery kits, encounter fights have no loading card.

## THE SPELL FREEZES (2026-10-07, mondo: "frame rate and frozen screen issues for spells that change the whole screen. combos and entropy strikes too")
Root causes found and fixed (token 20261007-spellfreeze-01-cors):
- **CSS grades over the canvas.** battle.js `cineGrade` (sepia / desat / invert / hue / terminal) was a full-screen
  `backdrop-filter` element; cool / crimson / sepia / terminal tints were `mix-blend-mode` layers; the flashback, the trip and
  the freeze-frame tell wrote CSS `filter` onto the canvas every frame (three-vfx-effects.js). Firefox re-composites the whole
  canvas offscreen for each of those, every frame. Now THE SCREEN GRADE: three-post.js `screenGrade / screenGradeClear /
  screenGradeFreeze / canScreenGrade`, uniforms uCssA/uCssB/uCssT1/uCssT2/uCssM in the cinematic pass (GLSL + the node TSL
  twin, same maths, checked equal on one pixel). The DOM keeps only plain layers (dim, bone white, heat, whiteout, vignette,
  scope, speed lines). CSS filter path stays only as the Post FX off fallback.
- **The frame pass's first use.** A spell grade / drama dim / ripple switches the cinematic frame pass on: node chain = a new
  RenderPipeline (key ends in F) built + compiled mid-cast; pmndrs = pass B's shader + pass A's to-target variant compiled on
  first draw. THE FRAME TWIN: the first frame each set draws without the frame, its frame twin is drawn once first (both halves
  off, identical picture) so the pipelines exist before any spell.
- **Entropy Strike bloom.** `_ewsTweenBloom` tweened the PLAYER's bloom setting (localStorage write a frame): with bloom off
  (default) it switched bloom on and off per strike, each switch rebuilding the post chain. Now `ThreePost.bloomSwell` rides
  on top of the player's bloom like bloomPulse; bloom off stays off.
- **The void stage** (Entropy Strikes, void spells): `scene.fog = null` re-keyed every lit material (fog is in the shader);
  now the fog is thinned (density 0 / near-far pushed out) and restored. The 'toplight' key is `_voidKey`, a lamp in the scene
  from init at intensity 0 (a new PointLight changed the light count = WebGL recompiles all). Sky textures cached per palette,
  contact discs share one geometry + material.
- **Split screen** (combos, strikes): pane cameras are kept (`_ss.cams`; the node renderer keys render objects on the camera, so
  a new camera per show rebuilt every mesh's render object); panes draw into a target per pane size (`_paneTarget`; one shared
  target was resized twice a frame when panes differ by 1 px); on WebGL the panes no longer draw straight to the canvas (that
  compiled a canvas variant of every material in view on the first split screen), they draw into a target and blit with the
  colour-space encode.

## THE FOG SETTING + THE SKY RING (2026-10-07, mondo: "scene fog off ... still showing the fog"; "black hole in the sky or underneath the map")
- **Scene Fog off wins in the building.** Every room, zone part, crossing blend and world-clock hour writes its own fog, so the
  draw is made fog-free instead of chasing writers: `_hqFogHold(H)` (three-renderer.js) zeroes `scene.fog` density (FogExp2) /
  pushes near/far out (Fog), the height fog amount (`_EW_HFOG.z`) and the dome's horizon band (`_envUni.uFogAmount`, which the
  far scenery's injected fog shares) right before the frame's renders (mirrors included), and `_hqFogBack` restores them after,
  so blends keep their real numbers and turning the toggle on shows the fog at once. The fog object stays on the scene (density
  0): no recompiles. The Deep's underwater fog is the water's look and is kept. The field fight in a room
  (`_hqBuildRoomInBattle`) sets no fog / no height fog while the toggle is off; the battle's map-preset dome band
  (`_mapEnvFog`) and the far bodies' pale haze (`_hzHaze`) also obey it. The gate is `_ewSceneFogOn()` =
  `ThreePost.isRetroFogEnabled()`.
- **The black hole was a floating island.** `_hqBuildSky` hung the theme's far bodies (floating islands, monoliths, gateways,
  orbs) on the battle's ring (discR 6000 = 82 m) — inside any open room bigger than that (Downtown 453 × 357 m), among the
  buildings and under the streets; flown near (the cinematic camera) an island's dark underside filled the sky. The ring now
  starts past the room (`_hqSkyRingScale`: half diagonal + `HQ_SKY_CLEAR_M` 80 m, for the backdrop + outer ground) and every
  body is scaled by the same factor (breathing glows too). The menu scene keeps the old ring.
- **The far plane.** The building's camera had far = 20000 (274 m), less than Downtown's diagonal. `_hqFarTick` grows it (never
  shrinks within a visit) to cover the sky ring + room (`H.sky.farBase`) plus the eye's distance from the middle. The cinematic
  camera (three-camera.js `frame`) also grows the far plane by how far it has flown, in battle too, and restores it on exit.

## ONLINE PVP PASS (2026-10-07, mondo: voxel maps in friendly rooms, friend's frame rate, stuck VS on the 2nd match, his unit's tiles on my screen, pick the friendly map)
- **The opponent's tiles.** On the host, the REMOTE seat's activation (battle.js) mirrors the guest's unit as `selectedUnitId`
  but kept a leftover `actionMode`, so ui.js `_hlCache` / three-renderer `rebuildHighlights` drew move/attack tiles for the
  other player's unit. `_executeRemoteAction` also kept the guest's mode when the active unit changed. Both now clear
  actionMode / actionMenuView / selectedTool / pendingTarget / comboPartner; ui.js and `rebuildHighlights` refuse an online
  selection the viewer does not own.
- **The stuck VS (next room).** The result screen's Main Menu (online.js backToMainMenu wrapper) dropped the socket but kept
  `_autoStartFired` / `_waitingForOpponent` / `_lockState` / the arena waits, so in the next room the applyPartyBuild wrapper and
  `_tryAutoStartRanked` returned early and both seats sat in the ready room. `window._ewResetOnlineMatchFlags(leaving)` clears
  them on every way out (backToMainMenu, lobbyBackToPlayHub) and at every `room-full`.
- **The voxel maps (slow seat).** The big rooms take 25-40 s to survey on a fast machine (downtown 41 s, cyberpunk 26 s,
  stadium 18 s in node); the old flat 45 s launch wait ran out on a slower PC and the match started on the bare baked board.
  The host now surveys from the room's creation (`_friendlyEmitConfig`), the guest from the join, and the launch wait only
  gives up on a seat that stopped answering (`arena-check` every 4 s, guest answers `arena-busy`; 45 s silence or a 180 s cap).
  The host's manual Start (friendly without a squad) waits the same way (`_friendlyStartPending`).
- **The map pick.** The friendly room card has a MAP select: Random (default) plus the room's arenas (`_friendlyMapChoice`).
- **The lean sync.** `_leanTrim` drops top-level keys ≥ 1 KB whose JSON matches the last send (boardColumns / boardVoxels /
  loadouts … ~55 KB of a ~105 KB snapshot); a full snapshot every 3 s and on any match / phase / round / result change, and
  after match-generation / recovery (`NET._leanSent = null`). The guest merges, so a missing key keeps its value.
  `_ewSafeStringify` tries a plain JSON.stringify first. The guest repaints the HUD once per frame mid-fight (`_guestRenderSoon`).
- **Renderer.** `_computeUnitSerial` caches the appearance string (`_apSerial`, WeakMap). Unit lamps exist for dead units too
  (steady light count = no WebGL recompile on a kill) and re-resolve their unit by id when the guest's units array is replaced.
  THE FOG BATCH: settled fog boxes draw in one merged LineSegments per kind (`_fogBatch`), only boxes mid-fade keep their own.

## THE GUEST'S VIEW (2026-10-21, PvP audit #3 the rest; mondo: "start a new thread to work on the online sync")
The guest got every unit's real tile in each state-sync (and every enemy walk path in its relays), so a unit hidden in
the fog was one console line away. PR #394 already kept the host's unrevealed traps off the wire. online.js now:
- **Masks fogged enemies in the snapshot.** `_guestView()` (host only, fog ON, battle, no winner) works out the guest's
  sight: `computeVisibleTiles(guest)` with team vision forced on and the host's own `_fogRevealTiles` left out (they
  never sync), the renderer's z-exact eye line (`_gvLosSeen`, mirrors three-renderer `_unitLosSeen`) and the rules'
  `isInVision` (what attacks / spells check; a Blind / Jammed unit acting = `fogSoloUnit`, its own eyes). A living
  enemy that is concealed (`isUnitConcealedFrom`: Invisible, smoke, Cryptid, Shadow Realm) or neither seen nor
  aimable goes out masked (`_gvMaskUnit`): every stat, but `x = y = GV_HIDDEN_XY` (-999, off the board), `z = 0`, no
  remembered positions (`_dyingX/Y`, `_deathTile`, `_aiLastPos`, `_aiRecentTiles`, `_doorAttackOrigin`, any numeric
  `…X/Y/Z`, any object/array holding x,y) and `_netHidden: 1`. Off the board it never draws, blocks, gets targeted or
  framed, so no guest code path needed changing; the roster card shows "—" for its tile (ui.js). Dead units are not
  masked (the grave marks the spot). Fog OFF (Clash) or a decided match masks nothing. Cached on a vision key (units,
  statuses, zones, wards, doors, towers, terrain version, round, a 1 s tick).
- **Enemy decoys in the fog** are left out of `_deployedObjects` (a copy reads as a unit).
- **Checksum over the units as sent.** `_ewStateChecksum(st, units)`: the state-sync stamp, the recovery snapshot and
  recovery-confirmed hash the masked list, the guest hashes what it got, so the server's checks still agree.
- **Relays** (`window._ewGuestRelayFilter`, called by `_emit` on the host, after the recorder tap): the host sends what
  the guest's own `_ewApplyRelay` fog gates would show. Fully hidden walks / jumps / pushes / falls / shots / leaps /
  rider shots / sky throws / dashes / storm bolts / collision sparks / key fx / det-cine / vfx3d(-x) are dropped; a walk
  is trimmed to its seen stretch; a hit number in the fog keeps its value (the action shot's TOTAL DMG counts it) but
  its tile becomes -999; a hidden caster's `cx/cy` (spell-focus-cam, support-cine) and an offensive camera event's hidden
  side go to -999. When a shown beat involves a masked unit (a shot out of the fog at the guest's unit, a walk out of the
  fog) the relay carries `_at: [[id, x, y, z]]` and the guest puts the body there first (a walk's first SEEN tile, never
  the hidden one it left); `_netAt` makes the guest's checksum still hash it as sent until the next snapshot.
- **Not covered:** a decoy on screen is still flagged `isDecoy` in the guest's data; `cine-fx` payloads and the host's own
  view (the host runs the engine and holds everything). Browser check: two-tab host + guest match (scratchpad probe),
  85 steps over 7 rounds: the masks matched the guest's own fog every step (the only "visible tile but masked" hits were
  a Cryptid Bigfoot), 0 checksum mismatches, 0 page errors. Targeted: a guest socket drop + rejoin restores with the
  masks kept (the three recovery checksums agree); a fogged enemy decoy never reaches the guest, one in view does; a
  Blind guest unit acting = 4 tiles vs the team's 27; the filtered relays (walk out of the fog, shot from the fog,
  finisher on the guest's unit, spell cams, numbers in the fog) replay on the guest with no errors. Host cost: ~1 ms
  per vision change (cached otherwise), a whole masked snapshot ~1.3-2.5 ms on the sandbox CPU.

## THE WEBGPU HITCHES PASS (2026-10-12, mondo: "freeze or dip in FPS at heavy moments like combo spell animations ... transitioning from the explorable area to the battle and then from the end screen")
Full log: WEBGPU_PLAN.md §10 "THE HITCHES PASS". Node renderer only (`?ew_gpu=webgpu`); WebGL is still the default.
One shared light rig + one shared fog (scene swaps no longer rebuild every shader), InstancedMesh shaders shared across
meshes, bundle re-records only for the groups holding a freed resource, spell sheets uploaded one per frame ahead of
use. Switches: `EW_NO_LIGHT_RIG` / `?ew_lightrig=0`, `EW_NO_FOG_SHARE`, `EW_NO_INST_SHARE` / `?ew_instshare=0`, `EW_NO_SHEET_WARM`.
The sandbox runs real WebGPU (SwiftShader) when the page is served from localhost; compare counts, not ms.

## THE TERRAIN SPELL HITCH (2026-10-13, mondo: "for webgpu, there is still some performance and frame rate and freezing issues when a spell like rampart or meteor changes terrain")
Full log: WEBGPU_PLAN.md §10 "THE TERRAIN SPELL HITCH". Any terrain change rebuilt the whole zone outline (~100 new
meshes + materials + gradient canvases) and a field's strata faces one mesh each. Now the outline serial reads only the
zone tiles' tops, its materials / planes / canvases are shared and its meshes pooled (`_nxMat`, `_nxGeo`, `_nxGradTex`,
`_nxPiece`), and strata faces bake into one mesh per sheet (`_fieldStrataMergeFaces`, off `EW_NO_STRATA_MERGE`).
Rule: anything rebuilt on a terrain / height version must reuse shared materials, planes and canvases (`_ew_shared`) —
on WebGPU a new material or canvas per piece is a render object, bind groups and an upload each.


## THE FADE RULES (2026-10-14, mondo)
"the objects on the map are the objects on the map and shouldnt fade transparent". three-renderer.js
`_updateActionCamOcclusion` / `_occComputeBlockers`:
- In a cinematic shot (`camera._cineShotId` + `state.cinematicActionCam`, incl. the intro) anything between the camera and
  the caster/target still fades (terrain, props, walls, bystander units). Strike Mode's shoulder rig keeps that too.
- Outside a shot ONLY off-grid scenery fades (`_occRootOffGrid`): room shell walls (`_ew_occWall`), and roots whose world
  box centre is outside the board footprint and whose top rises above the subject's feet (aprons/moats never; pieces
  spanning >2× the board never). Terrain columns and edge walls are not raycast at all then. On-grid things stay solid and
  the unit behind them shows its hologram (the silhouette gate no longer hides it outside a shot).
- Subjects outside a shot: the active unit, the hand-pan focal, and wherever off-grid scenery exists (facility group, field
  set, or `_nearOccGroup` = a near builder that did not opt into `_ew_occNear`) a 4×4 board lattice + every unit the viewer
  can see, one ray each (hidden enemies never drive a fade).
- The roof/canopy cutaway is unchanged (mondo: "ignore roofs for this").

## THE OVERHEAD FADE + THE HIGHLIGHT GHOSTS (2026-10-16, token 20261016-overhead-02-cors)
mondo: "things ABOVE the units should still [fade], like there are these bridges on maps that go across a gap ... really big
trees whose leaves cover the map below ... or at least maybe tile highlights need to always be shown through stuff too like
the holograms". Both done, three-renderer.js only, WebGL + WebGPU.
- THE OVERHEAD FADE (`_occOverheadHit`, in `_occComputeBlockers`' hit loop): outside a shot an ON-GRID root still fades when
  the sight line to an `.ov` subject crosses it ABOVE the subject's head and either (1) a ray straight up from the subject's
  body meets the root (it stands under the deck / crown) or (2) the tile under the crossing is inside + `isTerrainPassable`
  and a ray up from its solid ground (`window._camSolidGroundPx`) meets the root's underside >= `OCC_OVER_CLEAR` (0.6) tiles
  up. Walls, rocks, trunks and buildings reach the ground (or stand on closed tiles) and stay solid + hologram (PR #200 rule).
- `.ov` subjects: the active unit, every unit the viewer can see (now on every map, one ray each; fog-gated as before,
  `_insideBuildingId` units excluded), the hand-pan focal tile, the hovered tile (`_lastHoverX/Y`). The 4x4 board lattice
  stays off-grid only. Terrain columns are still not raycast outside a shot (voxel decks keep the canopy cutaway).
  Room ceiling / sky holders never count. Switch: `window.EW_NO_OVERHEAD_FADE = true`.
- THE HIGHLIGHT GHOSTS (`_syncHlGhosts`, each frame after the overlay pulse): every highlightGroup mesh drawn with
  `_hlFragmentShader` (move/jump/attack/spell reach, AoE, cursor, selected tile) gets a child twin on the same geometry with a
  GreaterDepth copy of its material (polygonOffset -4 like the hologram, raycast off), uniforms shared except uOpacity =
  source x `HL_GHOST_K` (0.42). It paints only where something covers the tile. Note: the 2026-07-21 rule ("highlights
  depth-tested, no x-ray through roofs") is relaxed by mondo's ask; the ghost is the faint copy, the real highlight is still
  depth-tested. Switch: `window.EW_NO_HL_GHOST = true`.

## THE UNIT POP (2026-10-16, mondo: "make the units/characters pop a little more compared to the ground and objects ... more saturated or brighter ... and fade the ground a little bit")
- One colour grade on every LIT material's final colour, at the point the light sum becomes the fragment (after
  `opaque_fragment`, before tone mapping / colour space / fog): `mix(luma, c, x) * y`. World (every Lambert / Phong /
  Standard / Physical that is not a unit: the board, HQ rooms, props, trees, water) x 0.86 saturation, y 0.95 brightness;
  units (3D models in battle + exploration, sprite-slab units, the bar's party) x 1.22, y 1.10. Unlit MeshBasic (move
  tiles, previews, VFX) and ShaderMaterials (sky, holograms, team outlines) are untouched. No light added.
- WebGL: three-renderer.js `_ewPopPatch` patches ShaderLib lambert/phong/standard/physical once at load; uniforms
  `uEwPop` / `uEwPopU` hold the plain objects `_EW_POP_W` / `_EW_POP_U` (cloneUniforms keeps a plain object by
  reference, like the height fog), so the values are live. A unit material is marked by `_ewPopUnitMat` (define
  `EW_UNIT_POP` + string property `ewPop = 'unit'`, which also splits three's node cache key).
- WebGPU: `_ewNodePop` (called first in `_ewNodeDress`) grades setupOutput's input with node uniforms reading the same
  objects. Checked in a standalone probe: classic WebGL and the node renderer (WebGL2 backend) give identical pixels.
- Tune live: `EW_POP.world` / `EW_POP.unit` = { x: saturation, y: brightness, w: 1 on / 0 off }. Off at load: `?ew_pop=0`
  or `window.EW_NO_UNIT_POP = true`. A new unit material path must call `_ewPopUnitMat`, or that unit fades with the world.

## THE KEPT PROGRAMS ON WEBGL (2026-10-17, mondo: "still frame rate issues with spells like rampart")
- Cause: classic WebGLRenderer deletes a shader program when the last material using it is disposed, so every cast of a
  spell linked its programs again. Sandbox, Rampart cast 3x by the same unit (Fairy Forest arena): 10, 4, 8 links; a link
  stalls the frame it lands in (worst on Firefox). WebGPU already kept its builds (THE KEPT SHADERS, `_ewKeepSetup`).
- three-renderer.js `_glKeepSetup` (run on the WebGLRenderer the factory makes): after each render, every program in
  `renderer.info.programs` not yet held gets `usedTimes++` once (cap `_GL_KEEP_CAP` 640).
- ShaderMaterial keys also carry the id three's shader-text cache (WebGLShaderCache) gives the GLSL, and that id is dropped
  when the last material with that text is disposed, so the unit rings (`_makeTeamReticleMaterial`) and the spell energy
  sheets (three-vfx-effects.js `_SIG_ENERGY_FS`) still made 5 new keys a cast. `ShaderMaterial.prototype.dispose` is
  wrapped: the first drawn material of each vertex+fragment text that gets disposed stays undisposed as that text's anchor
  (`_glAnchor`, cap 160). After both: repeat casts link 0 programs (cast 1 still compiles what it first draws).
- Off: `window.EW_NO_SHADER_KEEP` or `?ew_keep=0` (same switch as WebGPU, reload).

## THE SETTINGS IN THE ROOMS (2026-10-18, mondo: "the tilt shift seems to only affect the voxel maps ... are there any other settings that are voxel only")
- **Tilt-Shift** (three-post.js): `render()` no longer turns the DoF off on a field-light board (room arenas, encounters);
  `renderScene(scene, cam, { focus })` runs the band when the caller hands a world point. The walk passes
  `_hqDofFocus(H)` (three-renderer.js: the walker's body centre, or the first-person look point); the menu and the team
  room pass none and stay crisp.
- **Brightness**: with Post FX on, the frame is drawn into a render target and three tone-maps only canvas draws, so
  `toneMappingExposure` never reached the screen (measured: exposure 1.55→1.94, luminance 0.262→0.264). The slider is now a
  gain in the cinematic pass (`uGain`, `_brightGain()` = the eased exposure, clamped 0.3-2; GLSL + TSL `_ngFrame`), and the pass
  switches on when the gain is off 1. Filmic Tone and the HQ Auto Exposure still only move `toneMappingExposure` (dead with
  post); left as they are, reported to mondo.
- **Shadows**: `setShadowQuality` re-arms the walk's key light (`ThreeRenderer.hq.polishApply()`), so Off/Low/High apply while
  exploring without re-entering the room.
- **Scene Fog**: `_fieldGroundDress` stores the room's own fog on the field light (`field.fog`); `_applySceneFog` restores
  THAT fog when the toggle comes back on mid-fight instead of the voxel mood preset's.
- **Retro → Models Only** in the walk: PR #316/#317 masked the walk's models (people, then every flagged model); mondo
  (same day): "i dont even think anything was wrong with it other than it not showing up on the closeups" — all of it is
  reverted: the walk pixelates the whole frame as before (renderScene hands no mask), the battle mask is as it was. A later
  try (pixel-pack trees unflagged, an occluder depth pass) was dropped unshipped.
- Voxel-board-only (no effect in rooms, kept; mondo decides): Fog Density, Fog Horizon, the mood preset fog colour, Night
  Mood, Batched Terrain (still used by the moving boards). Dead everywhere: Light Rays (`_buildLightRays` builds nothing since
  the light boxes went, 2026-10-04).

## THE ROOM SETTINGS (2026-10-20, mondo: "can we not just make those settings work with the current non voxel maps?? why do we have to get rid of them??")
The six settings the 10-18 audit found dead or voxel-only now change the picture on every map (voxel board, a fight on a room,
the walk), on the classic, pmndrs and node (TSL) chains. Nothing was removed. Defaults keep the picture players already saw.
- **Light Rays** (pause slider, `ew_lightRays`, default now 0): the box shafts stay gone (NO LIGHT BOX). The frame pass
  (`_CinematicShader` `lightRays` / `_ngFrame` twin, `uRays uRayPos uRayCol uRayThr`) marches 24 taps from each pixel toward the
  key light's screen point and adds the bright ones it passes. `three-post.js _raysAim`: the light's own point when it is in front
  of the eye, else a point past the screen edge along the light's on-screen direction (the battle camera has the sun behind it).
  The bar a pixel must pass is the frame's own mean luminance (the auto exposure's 16 × 16 read, `_aeMeasure`, which also runs
  while the rays are on), so a dark forest at night still throws moonbeams. Battle: `_sunLight`; walk: `_hqPostOpts` hands the
  room's `keyDir` / `keyLight`. The Polish sheet's Light Shafts row turns them off in the building.
- **Filmic Tone**: three never tone-maps a render into a target, so ACES never reached the screen with Post FX on. The frame pass
  draws decode · ACES (×1.3) · encode itself (`uFilmic`). Default OFF with the chain, ON in EW_PERF_LOW (no chain, the materials
  tone-map as before).
- **Auto Exposure** (Polish row, def now false): `_brightGain` multiplies `_ae.gain` in the building context (the walk and a
  fight on a room); the read is of the frame pass's input, so the loop is open and stable.
- **Fog Density / Fog Horizon** in a room: relative to their factory spots (`getRetroFogScale` = density / 0.00044,
  `getRetroFogLift` = horizon − 0.075). Walk: `_hqFogHold` now also SHAPES the fog while Scene Fog is on (scene.fog, height fog,
  dome band amount × scale; band top + lift, a room with no band gets one in its fog colour; the height fog's reach ×
  `_ewFogClimb(lift)`, ½ … 3.5×), restored after the frame; factory sliders = no hold. Many rooms paint their sky in the fog
  colour, so the band alone changed nothing there: the climbing ground mist is what Horizon shows in a room. Fight on a room:
  `_applySceneFog` scales the room's FogExp2 and `ThreeRenderer.setFieldFogScale` its height fog.
- **Night Mood** in a room: `_roomNight(night)` grades from the room's own night (walk: `H.sky.night`; fight: `field.night`
  from `_fieldCycle`). Factory 0.40 = as before; higher feeds `uNightGrade`, lower lifts the gain at night. Day = untouched.
- Probe (scratchpad, not in repo): SwiftShader frames take seconds, so a shot needs `frames` drawn after a setting change.

## THE ONLINE PLAYTEST FIXES (2026-10-23; the two-seat guest + host playtest reports, mondo: "do fixes for the guest and host findings")
- **The match end reaches the guest.** The end happens inside finalizeMatch (no broadcast) and the host's handoff
  heartbeat (online.js `_handoffHeartbeat`) stopped the moment `state.winner` was set, so the guest sat on the board
  (3½ min on the host thread's run) or got a sudden-death result without the last kill (4 v 4 vs 3 v 4). The heartbeat
  now keeps calling `_broadcastState` for 20 s after the end (`N._endSyncUntil`; the JSON dedup drops repeats), and the
  guest finalizes a draw too (`_winCondition === 'draw'`, winner 0 is falsy).
- **The guest's turn has a clock.** battle.js `_continueBlitzWithUnit_impl`'s REMOTE branch called `_stopShotClock()`
  and nothing restarted it (a guest turn sat open 33 min). It now `_startShotClock()`s: the clock syncs, the guest's
  own browser ends its turn, and the host backstop (`_shotClockExpired`, +8 s) has a running clock to fire on. The
  pill shows the remote turn's last 15 s on the host too. `_stopMatchClockInterval` now hides the pill (a "⏱ 4s"
  stayed over the result screen).
- **A drop on the loading screen.** Building the board holds a weak PC's main thread for tens of seconds; socket.io's
  20 s pingTimeout dropped the seat, and recovery gave the (still loading) host 20 s. server.js: `pingTimeout: 60000`
  and the recovery deadline 60 s; online.js `RECOVERY_WAIT_S = 60` for the host's poll and the overlay. **server.js
  changed** (the live matchmaker has to run the new copy).
- **The guest's log** (`_guestLogFilter`, called from `_guestViewFilter`, so state-sync and the recovery snapshot): the
  host judges each `logEntries` / `_fullLogEntries` / `logDialogue` entry ONCE as it first goes out, by the guest's own
  rule (battle.js `_logVisible`): another seat's line (`v`) dropped, a line naming a unit `_guestView` hides with none
  of the guest's own units named dropped, a line naming a tile in the guest's fog dropped. Kept beats get their `at`
  remapped onto the kept log. A decided match sends the whole log (like the units). Before, every line went out whole
  and only the guest's renderer judged it (fogged Bee Queen's Swarm Signal / War Cry, fogged Anubis "forms at E12",
  shot-clock lines were all in the guest's data). Refused-attack lines (camouflaged / blur / Shadow Realm / "Choose an
  enemy") are now the attacker's seat line (`addLog(msg, unit.player)`).
- **Per-viewer:** `lastCompletedMatch` + `matchHistory` are in `_serializeState`'s skip list (the host's copy landed
  between the guest's record and its result screen and greyed the guest's Export Last Match).
- **Smaller:** the friendly room opens on Arena's own round limit (20, was 15 until Arena was clicked); the canon year
  (`_lsRandomYear`, loading card + result stamp) is seeded from `NET.matchId` + match number online so both seats
  read the same year; the no-active-unit watchdog stands down while the opponent is away / the match is restoring
  (it forced a turn advance in the middle of a 7 s guest drop).
- Browser check: local server.js + two headless seats (scratchpad ctl.js), Arena 4v4: friendly room 20 rounds, a guest
  socket drop on the loading screen restored, guest turns ended on the clock (activation 1 → 2 on both seats), injected
  fog log lines filtered on the guest (hidden-unit and fogged-tile lines gone, own-unit / own-seat / plain lines kept),
  a sudden-death kill ended the match on both seats (VICTORY / DEFEAT, 3 v 4 on both, same year, guest Export enabled).

## THE LINELOOP (2026-10-23, WebGPU console spam)
- mondo on Firefox `?ew_gpu=webgpu`: "THREE.Renderer: Objects of type THREE.LineLoop are not supported" x999. The node
  renderer (three 0.186.1 `_projectObject`) logs that every frame for every visible LineLoop and draws nothing for it.
- The only LineLoop left was the terrain-paint ghost's tile rim (`showTerrainGhost` paint mode, shown while aiming a
  terrain or `leaveTerrain` spell). `_drapeRimGeo` now repeats its first point and the rim is a `THREE.Line`: same
  picture on WebGL, drawn on WebGPU. Never use `THREE.LineLoop` again; close the point list by hand (the zodiac rim does too).
- Checked on real WebGPU (SwiftShader) in a VS-CPU battle on Mount Shasta: old file 168 LineLoop errors in 8 s with the
  ghost up and no rim; new file 0 errors, 72 rim lines drawn, red rim visible on each tile.

## THE QUIET COUNT (2026-10-23, matchup playtests shared-bugs thread)
- The host's no-active-unit watchdog (battle.js `_noActiveUnitWatchdog`) skipped a whole round in Wipeout vs Wipeout
  (R9) and fired in Cube vs Cube (R12): 15 s of wall clock read a long blocked frame (a shader build on a slow PC)
  as 15 s of stall, in the middle of a live end of round, which then ran twice. A stall now also needs 7 answered
  ticks in a row (a tick that comes >4 s late starts the window over) and an unchanged signature (`_ewStallSignature`:
  round, log length, HP sum, `_blitzTurnGen`, round-advance flag).
- One live end of round at a time: `_eorChainGen` bumps when an end-of-round chain starts (and when the watchdog
  drops a stalled one); every beat of the chain checks it, so a slow old chain stops instead of running a second
  round end. The recovery/drop gate from PR #438 is unchanged.
- Checked in a rendered browser: a 16 s main-thread block no longer fires it; a truly dead round end still recovers ~17 s.

## THE ONE BRIGHTNESS (2026-10-24)
mondo: the battle pause menu said "Brightness · EXPLORING" in a VS CPU arena fight (arenas are cut from rooms, so the
fight runs in the building's exposure context 'hq'), and the battle and exploring kept two separate values
(ew_exposure / ew_exposure_hq, THE TWO BRIGHTNESSES 2026-09-20). Now three-post.js keeps ONE value (localStorage
ew_exposure) for battles and exploring alike; setExposureContext only switches the building's auto-exposure gain on/off.
The pause slider is labelled plain "Brightness" with the hint "the whole picture lighter or darker — one setting for
battles and exploring alike". Proven in a VS CPU arena: frame mean luma 40 at 0.55, 72 at 1.00, 90 at 1.25
(/mnt/project-files/brightness-slider/).

## THE SMOOTH PASS (2026-10-24, mondo: "optimize the game and save on frame rate, without drastically changing how the game looks ... There are light rays thats look like they come from every star in the sky")
- **THE RAY SOURCE** (three-post.js `_RaySrcShader`, `_raySrcRender`, node renderer `_ngRaySrc`): the Light Rays gathered every
  full-size pixel past the bar, and at night the bar is the dark frame's own (0.06), so every star threw a shaft. One small
  draw before the frame pass now shrinks the frame to 1/8 size (each cell = its 8 × 8 pixels as 16 bilinear taps, every tap
  past the bar counts); a cell keeps its light only when a quarter to half of it is lit (`smoothstep(0.25, 0.5, coverage)`).
  A moon, a brazier, a window, a glowing zone or a sunlit gap still throws shafts; a star or a glint does not. The frame
  pass's 24 taps read that little picture (`tRaySrc`) instead of the full frame. Drawn only while the rays are on (the node
  renderer's rtt flips `autoUpdate`). Checked: Göbekli Tepe night sky, rays 1, the rays' own contribution (rays 1 minus
  rays 0) before = streaks across the whole starry sky, after = only off the braziers and the zone glow; WebGPU rays draw.
- **THE SKY'S RAYS** (2026-11-14, mondo: "my unit rim light makes light rays but i think i just want the light rays to come
  from above like the sun or the moon"): the slider's Light Rays now come only from the SKY. The ray source (`_RaySrcShader`,
  `_ngRaySrc`) keeps a tap only where the scene drew nothing (depth still cleared = the dome: `uRaySky`, depth >= 0.999999);
  pmndrs reads `composer.inputBuffer.depthTexture`, the node chain `P.depthTex`, the classic chain a half-size mask made right
  after its RenderPass (`_skyMaskAfterScene`, its depth is gone by the frame pass). The 3D moon (`_skyMoon`) writes no depth
  so it counts as sky. The rays aim at the body the dome draws (`ThreeRenderer.getSkyLightDir(ctx)`: sun by day, moon by
  night, the world clock's pair in a clocked room, un-yawed), sun warm / moon cool; the battle used to aim at the key light.
  The rim light, the slider and 0 = off are untouched; a finisher `rayBeat` keeps every light (`uRaySky` 0). No sky on screen =
  no shafts. Old rays live: `window.EW_RAYS_ANY_LIGHT = true`. Checked on Shasta, day + night, rays 1: before = streaks off
  the lit tiles, the units and the board; after = shafts only falling out of the sky (pmndrs + the node chain on WebGL 2).
- **THE NO-STALL READ** (`_aeMeasure`): the 16 × 16 frame read that feeds the rays' bar and the building's auto exposure
  used `readRenderTargetPixels` every 220 ms, which makes the CPU wait for the GPU to finish the frame. WebGL 2 now uses
  `readRenderTargetPixelsAsync` (a pixel buffer + fence), as the node renderer already did. Sandbox (llvmpipe), Light Rays
  on: CPU per frame 800-950 ms → ~20-30 ms, walk and battle alike (the stall was the whole GPU frame).
- **THE PLATES' PASS** (three-renderer.js `_css2dRender`): CSS2DRenderer.render walked the whole scene's matrices a second
  time right after the draw did. A stamp on `scene.updateMatrixWorld` tells whether the draw walked it since the last plates
  pass; then the plates skip the walk (median 1.5 → 0.6 ms a frame in the sandbox). Panes drawn from another scene still walk.
- **THE MENU MEASURES**: battle.js `_menuFreeArea` queries only inside `.hrlg-rig` (was the whole ~10,000-node page, median
  5.0 → 2.5 ms a call); `_wmMenuRects` reads live `getElementsByClassName` lists instead of whole-page queries each frame.
- **THE EMPTY ROOTS** (`_occFieldRefresh`): a room root with no mesh (its light rig) was re-measured with a forced matrix
  walk on every blocker recompute (every frame in a shot); now at most every 250 ms.
- **PROPOSED, NOT BUILT** (a feel change, mondo decides): three-camera.js caps a frame's step at 0.05 s and the mixers at
  0.1 s, so below ~20 fps camera glides and animations run slower than real time.

## THE KEY LIGHT (2026-10-24, mondo: "can enclosed areas get like a key light or something? I just feel like the game is really dark overall, please fix")
Measured before (mean frame luminance 0-255, the walker's view): Merlin's Undercroft 4, The Cavern 8, the Catacombs 8, the haunted
cellar 9, the sewers 17, the office 30 (the main hall 77). Cause: a closed box room's light is `mood.ambient` × (hemi 0.5, key 0.22,
fill 0.14), CLAMPED at `ambientFloor` 0.55 — so every dim site room (caves, crypts, cellars, sewers: ambient 0.22-0.5) lit at
hemi 0.275 / key 0.12 plus one 9 m ceiling lamp at the room's centre; the walker's dark suit and the floor read black. A fight in the
same room was darker still: the field rig kept the pre-rig key 0.22 × mood while the walk's `_hqLightArm` sets 0.34.
- **THE KEY LIGHT** (three-renderer.js `_hqKeyLampArm` / `_hqKeyLampTick`): ONE PointLight (no shadow map, decay 1) that rides with the
  camera in an ENCLOSED room (`_hqEnclosed`: a box room without an open sky, a bay corridor), placed 35% of the way from the walker's
  head to the eye, 0.9 m up, 0.6 m to the camera's right; built once per visit (`keyLamp` is a zone key — the scene's light count never
  changes, so no material recompiles), eased to 0 in an open room / the hall. In a fight in an enclosed room (`_fieldGroundDress` →
  `_fieldKeyLampTick`, from `_fieldGroundTick`) it hangs 7 m over the floor point the camera looks at, reach 30 m, intensity 1.5.
- **THE LIFT** (`_hqMoodAmb`): a dim mood no longer clamps — ambient m lights at floor + (1 − floor) × m with `ambientFloor` 0.7
  (0.3 → 0.79, 0.55 → 0.87, ≥ 1 untouched), so the dark rooms read and every room keeps its order. Walk and fight share it.
- **THE FIGHT'S KEY** = the walk's (`HQ_LIGHT_RULES.key.box.intensity` / `shell.rig`) instead of 0.22 × mood.
- Numbers: data.js `HQ_LIGHT_RULES.keyLamp` (renderer default `HQ_LIGHT_DEFAULT.keyLamp`, keep in step). Setting: **Settings → Video →
  The Polish → Key Light** (HQ_POLISH_PREFS `keyLight`, slider, default 0.5 = the rule's intensity, 1 = double, 0 = off; scope both,
  live). Kill-switch `window.EW_NO_KEY_LIGHT`. Open rooms, the day / night clock, the looks, bloom and fog are untouched.
- After (same views): Undercroft 22, Cavern 20, Catacombs 24, cellar 26, sewers 32, office 54; D.U.M.B. arena fight 16 → 37, Lodge
  arena fight 22 → 40 (Key Light 0 in the Lodge: 28 — the slider proven on screen). Proof: /mnt/project-files/key-light/.

## THE NIGHT FILL (2026-10-24, mondo: "what about like the woods at night? That is really dark too, does that not get a soft fill?")
The Key Light above is enclosed-only, so outdoor nights got nothing. Measured: The Woods clearing 46 by day, 10-11 at night; the redwood
trail 52 / 12-13. Cause: an outdoor room's hemisphere colour at night was the night sky's tint (`#46544c` in the woods) + 22% white, so
the hemisphere lit at ~0.18 and under the canopy (the moon key shadowed by the trees) that is all the ground got; with the moon low
(just after dusk / before dawn) `_hqClockVals` gave no key at all (moonK ≈ 0).
- **`_hqSkyHemiC(skyC, night)`** (three-renderer.js, used by the walk's open branch, `_hqStageSkyValsRaw`, `_hqClockVals` and the fight's
  open rig): the old white mix, then `nightFill.amount` (0.5) × night of the way to a soft moonlight `nightFill.color` (`#a8bad8`).
- **The moon floor**: `_hqClockVals`'s moonK ≥ (1 − day) × (1 − sunK) × `nightFill.moonFloor` (0.75).
- **The Key Light outdoors**: `_hqKeyLampTick` lights an open box room at `nightFill.keyLight` (0.6) × the sky's night; a fight in an open
  room carries the lamp too, × the cycle's night (`_fieldCycleRigAt(...).t`) or the room's night. 0 by day: day frames unchanged.
- Numbers: data.js `HQ_LIGHT_RULES.nightFill` (renderer `HQ_LIGHT_DEFAULT.nightFill`). The Key Light slider scales the lamp part.
- After: clearing 18-21 at night (day 47), redwoods 20-22 (day 54); the Fairy Forest arena's night round 22 → 27. Proof:
  /mnt/project-files/key-light/ba_woods_*.jpg, ba_battle_woods_night.jpg (the night round was forced for that one screenshot only).

## THE BOOT GUARD + 3D ENGINE CHECK (2026-10-27, mondo's iPad opened on the party builder)
- Boot (online.js, after the relay wrappers) calls `resetGame()`, which switches to PARTY_BUILDER and renders, then
  `transitionTo(GS.TITLE)`. Any throw inside resetGame skipped the TITLE switch: the page opened on the party builder with
  the ENTER/title screen hidden and no input. Reproduced in Chromium's iPad emulation by blocking cdn.jsdelivr.net
  (window.THREE never set → `ThreeRenderer is not defined` in renderBoard). resetGame + the title render are now in
  try/catch; the error goes to the console and the ?ewdiag=1 JS ERRORS list.
- three.js r186 needs import maps AND class static blocks (Safari / iPadOS 16.4+). index.html's `_readyCheck` now shows the
  boot error box ("THE GAME CANNOT START") when `_gameReady` flips with no `window.THREE`, naming the reason: no import
  maps (old browser), jsdelivr files that failed to download, or "browser refused it".
- WebKit can't be downloaded in the cloud sandbox (cdn.playwright.dev is blocked); the proof ran in Chromium with the iPad
  Pro 11 device profile.

## THE KTX2 CAP (2026-10-27, mondo's iPhone 13 crashed at match start, "it has worked before")
- Measured on Chromium's "iPhone 13 landscape" profile (EW_PERF_LOW): the party builder mount at boot (resetGame renders under
  PARTY_BUILDER) and the battle card both call ThreeVFXEffects.warmSpellLibrary, which loads every spell prop + pack (117 models
  on 10-27, 46 on 10-18). JS memory at the title after the warm: 10-18 build 817 MB, 10-27 build 1,003 MB. Geometry was only
  29 MB; ~895 MB was transcoded KTX2 mip data (the .opt.glb props ship KTX2 sheets, 2048² + 11 mips ≈ 5.6 MB each, 4 per prop).
- three-renderer.js `_capModelTextures` skipped compressed textures ("small already"), so neither the phone's 512 cap
  (`_compactMobileModelTextures`) nor the spell props' `_WPN_TEX_CAP` touched them. `_capCompressedTexture` now drops the mip
  levels above the cap (the chain below is already there; dropped buffers are freed; the texture is disposed first so a GPU copy
  is re-made). Same build after: 180 MB at the title, 207 MB in a started VS CPU match. Capped props verified drawing (512²).

## THE HAUNTED LAWN BY DAY (2026-10-28, mondo: "why is the map so dark but the sky is bright and sunny? please fix")
Haunted House Arena, round 1 (the day half), Map Looks off, Haunted Green, Scene Fog off, in WebGL and WebGPU: the dome stood
bright overcast (dayLook fog 0x9aa4a0, clouds 0.7) over a board reading 33/255. The rig was the normal day rig (hemi 0.78, sun 0.6,
the same as the Bohemian Grove arena, which reads 54). Cause: the grounds' lawn and banks were still tinted for the night the room
was pinned to before 2026-10-17 (HQ_AREA_SPECS.prebuilt_haunted floorColor 0x3a4a34 / cliffColor 0x4a3e34, about a quarter of the
Grove's lawn in linear light), and the canonical day sun (27 deg) puts most of the 12x12 cut in the pines' shade, where only the
hemisphere reached the near-black lawn.
- floorColor 0x76906a / cliffColor 0x76665a (a greyer lawn than the Grove's).
- HQ_WORLD_CLOCK.dayLook rows take an optional `hemi`, a gain on the day hemisphere (three-renderer.js `_hqClockVals`, so the walk
  and the fight's day row both read it). site_prebuilt_haunted_grounds: hemi 1.5 (0.78 -> 1.17 by day). Night rows untouched.
- After: day 33 -> 48 (WebGL), 37 -> 49 (WebGPU); round 2 night 38. Sky, fog, looks, bloom, the clock's hours unchanged.
  Proof: /mnt/project-files/haunted-daylight/.
- ALL MAPS (same day, mondo: "make sure its not just the haunted house map"): all 22 outdoor clocked arenas measured the same way in
  round 1 (day). Every board read 50-130 except Göbekli Tepe, 40 under a 182 sky (the tell's floor dirt_3 is the darkest dirt,
  mean sRGB 47/40/31). Fix: the tell's floorColor/apronColor 0xc8a878 -> 0xecc89c and a dayLook row `site_prebuilt_gobekli_tell:
  { hemi: 2.0 }` (`hemi` is now read for a day room's row too; its other fields stay night-room-only). After: 57 (WebGL), 54 (WebGPU,
  was 39); night 34. Table + shots: /mnt/project-files/haunted-daylight/all-maps/.

## THE SHADER CACHE + THE ONE WRITE (2026-10-28, mondo: "Still lots of frame rate drops and jankiness ... in battle and exploration ... especially for spell animations")
Node renderer only (`?ew_gpu=webgpu` / `webgl2`); the classic WebGL default is untouched. Nothing on screen changes. Answer
doc (AAA techniques, numbers, proposals for mondo): https://claude.ai/artifact/EQxGVswEfpYPhVppuAyzbi
- Cause, measured (sandbox, cold 4v4 to round 4): 44 material builds (1.0 s), 63 shadow builds, 39 pipelines (35 s on
  llvmpipe), 23 frames over 1 s. Every spell look builds its shader + pipeline the first time it meets a fight in a page
  session; a reload forgets them all. Draw count is not the cause.
- **THE SHADER CACHE** (three-renderer.js `_ewSc*`, after THE KEPT SHADERS): when three builds a plain material
  (`N._createNodeBuilder`) inside the fight's or the walk's scene pass, `_ewScRecipe` writes a recipe (material type +
  changed props, texture sampling signatures, attribute layout, instancing, skinning, hooks `_hqAoHook` / vertex-colour
  emissive, defines). THE PROOF (`_ewScCheck`, 400 ms later): a stand-in made from the recipe must give the same
  material cache key AND byte-identical vertex + fragment code as the real build, else it is never kept. Recipes live in
  localStorage `ew_shaderCache_v1` (cap 400, newest kept, saved every 10 s + pagehide). THE WARM (`_ewScTick` in the frame
  loop): 600 ms into a fight / walk, one stand-in a frame is built with the frame's lights, target and MRT pinned
  (`_ewScPin`) and its pipeline made (compileAsync's steps), then dropped; the real object later finds the build and the
  pipeline cached. Refused (never kept): dressed materials (`_ewNode`, clipping), ShaderMaterials, morphs, unknown kinds.
  Off: `window.EW_NO_SHADER_CACHE` / `?ew_shadercache=0`. `ThreeRenderer.shaderCache()` = stats, `('clear')` empties.
  F3 line "Shader cache".
- A/B (same 16 spell looks fired with ThreeVFXEffects.fire('impact', …) after the warm, cold vs after a reload): plain builds
  5 (158 ms) -> 2 (49 ms), pipelines 5 (7.4 s llvmpipe) -> 2 (2.1 s), frames over 1 s 3 -> 1, p95 93 -> 61 ms. The warm cost
  40 stand-ins in 552 ms total, one a frame. The two left were fxBatch meshes whose layout was new in that run (kept next time).
- **THE ONE WRITE** (`_ewGpuOneWrite`, WebGPU backend): three wrote a uniform buffer as one queue.writeBuffer per run of
  changed values; now a buffer with 2+ runs is written once from the first changed value to the last (the values between
  are the CPU mirror's current ones, so the GPU holds the same bytes). Steady WebGPU battle: 807 -> 165 writeBuffer calls a
  frame (72 buffers coalesced). Off: `window.EW_NO_ONE_WRITE` (reload). `ThreeRenderer.oneWrite()`; F3 line "One write".
- Open for mondo (doc table): show-late on a miss, pre-build every look on the title screen, one shadow shader for fading
  trees, plate repaint rate, the 0.05 s camera step cap, the same cache for the classic WebGL renderer.

## THE LATE LOOK + THE SHADER CACHE ON WEBGL + THE TITLE WARM (2026-10-29, mondo: "can we start some threads to do some or most of these performance fixes? also keep in mind online PvP when doing these, just to be careful. experience has to be smooth online too for both players")
The shader cache doc's proposals 1, 2 and 6 (https://claude.ai/artifact/EQxGVswEfpYPhVppuAyzbi). three-renderer.js only;
no game state, nothing relayed, nothing drawn differently once a look stands.
- **Late look, classic WebGL (default renderer)** (`_glScSetup` wraps `renderBufferDirect`): in the fight's / walk's scene pass
  (main camera, the post chain's scene target, no override material), a material drawn for the first time whose look this
  session hasn't linked sits that frame out; next frame `renderer.compile(fakeScene, cam, liveScene)` hands it to
  KHR_parallel_shader_compile and it draws once its programs stand (4 s cap). First 600 ms of a fight/walk build as before.
  Without the extension nothing changes. A KNOWN material whose key changes (fading tree, shadow depth variant) still links
  at once; holding it would blink something already on screen (proposal 3 is the fix for trees).
  Transparent DoubleSide double pass: the side is read in `Material.prototype.onBeforeRender` (before three switches it).
- **Late look, node renderer** (`_ewLateSetup` replaces `_renderObjectDirect` with r186's body): new builds only while the frame
  spent < 4 ms on builds; new pipelines through `P.getForRender(ro, promises)` (createRenderPipelineAsync), `P.isReady` skips.
- **WebGL memory** (`_glSC`, localStorage `ew_shaderCacheGL_v1`, newest 400): recipe = the node cache's `_ewScRecipe` + the
  scene SHAPE (13 light counts, fog kind, env, shadow on/type, tone map, colour space, clipping). Proven in idle time: a
  stand-in in a rig built from the shape must get the same program cacheKey. Refused: ShaderMaterial/MeshLine ("material"),
  terrain/wind/fxBatch hooked materials ("dressed"): those still show late once a session.
- **Title warm**: title/menus/party builder compile one recipe a frame (none after a >50 ms frame) and hold the programs
  (THE KEPT PROGRAMS); node: the menu's pass warms too (tag 'm'). 600 ms into a fight with a new shape, re-warm there.
- Kill switches: `window.EW_NO_LATE_LOOK` / `?ew_late=0`, `window.EW_NO_TITLE_WARM` / `?ew_titlewarm=0`, memory
  `?ew_shadercache=0` / `?ew_keep=0`. `ThreeRenderer.shaderCache()` → `.gl`, `.late`; `shaderCache('late')` adds `.lateLog`;
  `shaderCache('clear')` forgets both caches. F3: "Late look", "Shader cache (WebGL)".
- Measured (sandbox harness, 16 fixed spell looks via `ThreeVFXEffects.fire('impact', …)`, Mount Shasta Arena, programs/builds
  counted inside `renderBufferDirect` / `_renderObjectDirect`, NOT FPS):
  - WebGL VS CPU fresh page: 34 programs linked inside a frame (28.9 s held) → 0 spell programs (1-2 shadow depth left).
  - WebGL online friendly room, both seats fresh: host 29 → 8 (58.5 s → 10.1 s), guest 19 → 4 (29.1 s → 5.5 s); the rest are
    tree / shadow re-keys.
  - WebGPU (SwiftShader) VS CPU: scene-pass pipelines made inside a frame 41 → 8 (render bundle re-records), frames 15 → 24 in
    the same minute. Node menu warm built 30 recipes in 2 min on the menu; its gain is under the run-to-run noise there.

## TREES, PLATES, CAMERA: proposals 3, 4, 5 of the shader-cache doc (2026-10-29, mondo: "can we start some threads to do some or most of these performance fixes? also keep in mind online PvP")
All three are each viewer's own (host and guest each draw, paint and step their own); nothing is relayed or synced.
- **ONE SHADOW FOR A FADING TREE** (three-renderer.js `_ewGpuCompat`, node renderer only): the occlusion fade's see-through
  clone (`_occCloneMat`) carries `_ew_occSrc` = the original; a wrapper on `r.renderObject` hands the ORIGINAL to the shadow
  pass, so no clone builds its own shadow shader + pipeline. The shadow never took the opacity, so it draws as before.
  Sandbox (Mount Shasta Arena, `?ew_gpu=webgl2`, round 1 + orbits): shadow builds while faded 12 of 45 -> 1 of 34 (the 1 is a
  tree faded before its original had drawn a shadow). The classic WebGL renderer already shares the program; untouched.
  Off: `window.EW_FADE_OWN_SHADOW = true` (live).
- **THE PLATE REPAINT RATE**: `PM_ANIM_MS` 40 -> 100 (a plate with a running CSS animation / transition repaints at ~10 fps,
  was ~25; a DOM change still repaints at once). The sandbox runs ~10 fps, where both rates paint every frame, so the A/B
  can't show there. Off: `window.EW_PLATE_ANIM_MS = 40` (live).
- **THE STEP CAP** (three-camera.js `STEP_CAP` / `_stepCap()`): every camera damp step capped at 0.1 s (was 0.05 s): the
  camera keeps real speed down to 10 fps. Sandbox at ~6-7 fps, one wheel zoom, 90% settled: 1.3-2.5 s -> 0.86-0.93 s.
  Mixers were already 0.1 s. battle.js / HQ walk / hud.js loops keep their 0.05 s (not camera). Off: `window.EW_CAM_STEP_CAP = 0.05`.
- Two-seat friendly (Area 51 Arena, `?ew_gpu=webgl2`, 2 rounds): host and guest counts equal, no page errors.

## THE LAB SWEEP (2026-10-30, mondo: "see why the balance lab and ai training is always freezing and crashing and takes a long time in between matches. I want to run it and leave it")
Measured in the sandbox (Chromium + llvmpipe, the board drawn like the in-browser lab, Balance Lab launched the way the menu does,
samples every 15 s: renderer/GPU process RSS, CDP heap, `renderer.info`, the memory-budget readout, a CPU profile).
- **The crash = memory that only grew.** The walk's memory budget (THE MEMORY BUDGET) never ran in a battle, and the unit models
  (`_unitGlbCache`) were never dropped at all. A lab plays a new arena and new races every match, so every arena's props and every
  race's model stayed parsed and on the GPU: by match 21 (10 min) props 218 files / 0.99 GB + unit models 171 / 1.2 GB, the tab's
  renderer 6.2 GB + GPU process 2.9 GB, climbing ~0.45 GB a match until it died.
- **The fix (three-renderer.js `_labSweep`, called from `_renderFrameBody` while `state.devAutoSim` and not in the walk):** every
  10 s the same budget (`_mmBudgetMB`, HQ_ENGINE_RULES.heapMB 700) is read in the battle; over it, props nothing draws and unit
  models no unit of this match wears (alive or dead), idle 30 s, are dropped oldest first to 85 % (24 a sweep). Never dropped: the
  animation libraries, loading/failed files, the roster's models (`_mmRosterUrls`), parked rigs (`_rigCarry`). `_mmRigEvict`
  disposes a unit model's geometry/materials/sheets; `_loadUnitGLB` stamps `at` on every use. The same sweep gives back the GPU
  copy of cached sheets no drawn material wears (`_labTexRelease`: `_hqTexCache` — one Texture per sheet AND repeat, the biggest
  grower — and the misc/foliage/horizon/rock sheet caches; `Texture.dispose` only, three uploads it again on the next draw).
  Off: `window.EW_NO_MEM_BUDGET` (the walk's switch).
- **The HUD:** `renderIfDirty` coalesced battle renders only for headless labs; every auto-sim with the animations hidden now
  coalesces too (250 ms with the board drawn, 500 ms headless). Was 11 % of the main thread + ~300 000 thrown-away DOM nodes.
- **The sprite scan** (ui.js `_finishSpriteOffsetScan`): read every new race's sheet back from a GPU canvas at full size (19 % of
  the main thread). Now a CPU canvas (`willReadFrequently`) at most 256 px tall; the gaps are percentages, native size kept.
- **The match history:** `state.matchHistory` (every unit + the whole combat log per match) keeps the last 40 while an auto-sim
  runs (unless `EW_BAL_AUTO_EXPORT`). The labs' own stats stores are untouched.
- **Result** (same harness, 30 min): 113 matches = 3.8 / min (before 1.5-2.0); builder → battle gap median 0.3 s, p90 4 s, every
  gap over 8 s in the first 4 minutes (first loads/compiles; before: p90 8-9 s, 24-31 s gaps mid-run); renderer RSS levels at
  3.2-3.7 GB and GPU 2.0-2.3 GB from match ~27 to 113 (before: 6.2 + 2.9 GB at match 21 and climbing). No watchdog fired in
  ~3 h of lab runs before or after: the freezes were long frames (GC, map builds, shader links) and the crash was memory.
- AI Training (same fixes, 9 min): 43 matches = 4.7 / min, renderer RSS flat at ~2.5 GB, no page errors.
- A background tab (simulated, Firefox-like: `document.hidden`, no rAF, timers clamped to 1 s; the sim clock's MessageChannel
  untouched) keeps the lab running — faster, nothing is drawn (AI Training: matches 9 → 41 in 2.25 min hidden). `beginBlitzRound`
  drives each match's first activation, so the boot's rAF is not on the lab's critical path.
- What is left in a lab's frame (sandbox): shader links when a new arena's light rig re-keys every look (THE LATE LOOK already
  links them on the driver's threads where KHR_parallel_shader_compile exists), the arena room build (`_hqBuildRoomInBattle`
  ~1.5 s a match here), the AI's own thinking.

## THE LAB GAP (2026-11-01, mondo: "the balance lab still loads really slow/freezes in between matches, on the party builder screen. Is it because its loading the map? Can we make it just cycle through like the same 5 random maps ... Or is something else from the party builder that is making it slow?")
- Measured (sandbox, llvmpipe, Balance Lab launched like the menu, CPU profile sliced to the between-match windows; harness in
  project files `lab-gap/`): the party builder itself costs nothing. The freezes were THE FLOOR PLAN COMPILE (data.js
  `hqTerrainCompile`, 14-17 s a big room here) run up to THREE times a match:
  1. `_simApplyModeAndMap` → `hqArenaUpgrade(compile)` for a room the lab had not played yet (once a room, sync, on the builder
     screen: the 17 s freeze mondo saw there);
  2. + 3. every battle start: `_hqBuildRoomInBattle` builds from a SHALLOW COPY of the room (`Object.assign`, which drops the
     non-enumerable `_terrainInfo`), and `_hqBuildOuterGround` / `_hqBuildDoors` / `_hqBuildCityEntrances` ask the copy for a
     door's sill (`hqTerrainDoorY`) → the copy found no record and no room id → a full compile on the main thread, under a null
     seed (another floor plan than the one drawn), thrown away with the copy. EVERY match, VS CPU arena fights and HQ
     encounters included.
- Fix: `hqTerrainDoorY` on a copy (same `terrain` + `shell` objects as a room row) reads that row's record (`hqTerrainInfo`, cached);
  map.js `_simWarmNextMap` hands the lab's NEXT map to the survey worker while this match plays (`_hqArenaWarm`, VS CPU's own
  off-thread path), so a new room is ready by the restart; three-renderer.js `_ewKeepScale`: a lab run (state.devAutoSim) holds 3×
  the kept programs (WebGL 640 → 1920, node keeps ×3) — the 71-board pool (36 rooms, ~25 programs a room's light rig) filled the
  640 two thirds of the way round, after which every later room linked its looks again on each visit.
- THE FIVE ARENAS: Settings → Map "Rotate 5 random arenas (faster between matches)" = Rotate over 5 arenas drawn from the PvP pool
  at launch (`_trainMapFew`, `_trainMapFewOf`; headless `_ewSimSetup(mode, 'rotate5')`). Default stays the full rotation.
- Before → after (14 min, same settings): 19 → 26 matches; longest frame 22.4 s → 14.2 s (what is left: in-frame program links
  for a room's first visit on the software GPU); no `hqTerrainCompile` left in any gap.

## THE BOARD FOG (2026-11-01, mondo: "i want the fog to get denser the further away from the board, not from the camera ... dont want to see that corner and edge ... i still want to see the sky in heavy fog settings, thats what i mean by horizontal ... this battle fix should be for online too")
- **What it was:** every fight (story field fight, PvP arena, voxel board) drew the room's / the preset's FogExp2 measured from the
  CAMERA, plus the room's height fog (also camera-distance). Zoomed out, the board sat deeper in fog than the far ground, and the room
  just ends: past it only the dome, whose band covered part of the view, so the ground's corner and edge showed (his Fairy Forest
  Arena shot). Exploration has the same camera fog + ground mist; it reads fine there (the camera rides close behind the walker).
- **Now (battle):** the patched fog chunks (`_ewHeightFogPatch`) and the node twin (`_ewNodeLayer` updateFog) carry a second term
  read from `_EW_BFOG` / `_EW_BFOG2` / `_EW_BFOG3` (shared plain objects like `_EW_HFOG`, node uniforms `bfog*` in `_ewNodeTick`): the
  fragment's flat distance from the board's rect (0 inside: the board, units and VFX are never fogged), FogExp2-shaped, full by
  `reach`, times a BANK term (full up to a top that rises `slope` per unit out, thinning over `soft` above it: a far hill or a castle
  tower stands out of it). `uEwBFog2.x` is the share (0 = the stock camera fog exactly). `_bfogTick` (battle frame, before
  `_skyOpenTick`, which thins it with the rest during a sky shot) writes it; `_bfogDome` makes the dome band full at / below the
  horizon and clear above `top`, in the scene fog's colour, so fogged ground meets the band with no seam and the sky stays visible.
- **The edge:** `_bfogEdge` = the nearest side of `_facilityNearGroup` (the fight's room) or `_nearOccGroup` (a voxel board's near
  setting) round the board, re-measured every 2 s for the first 12 s (late GLBs), else `BFOG.edgeFallbackTiles`. `reach` is never
  farther than it, so the ground's edge is fogged at any zoom. The bank's floor = the board's lowest square (`tileTopY`).
- **Settings:** Scene Fog off = no fog (no scene fog, share 0). Fog Density = how close to the board the fog closes in (`reach` =
  8 squares at the factory 55 %, ≈4 at 100 %, the map's edge at the low end: `BFOG.reachTiles / getRetroFogScale()`). Fog Horizon =
  the bank's climb (`_ewFogClimb`, ½ … 3.5×) and the dome band's top (= the slider's value, min 0.02). Defaults unchanged.
- **The change of scene:** `_bfogArm(fromWalk)` in activate(): a fight entered from the walk (`_fieldGroundArmed`) starts on the
  walk's camera fog and eases to the board fog over `BFOG.easeMs` (1.6 s); a fight from the menus starts on it. deactivate() →
  `_bfogLeave`: a field fight hands the board's rect + shape to the walk in the ROOM's frame (`st.bfogM`, the room → battle matrix
  stored by `_fieldGroundDress`); `_bfogWalkTick` (top of `_hqFogHold`) eases it out from the walk's first frame (same room only),
  dome band too (`_hqFogBack` restores the room's). `_menuEnter` / `_trEnter` clear it. Exploration keeps its camera fog: the camera
  sits at the walker, so distance from the eye IS distance from you, and a board rect means nothing on a walk.
- **Scene Fog off no longer takes the fog off the battle scene** (three-post.js `_applySceneFog`, three-renderer.js
  `_hqBuildRoomInBattle`): the FogExp2 stays at density 0. On WebGPU, toggling it off mid-fight (main as of 11-01) rebuilt every
  render object and the next submits used destroyed binding buffers ("used in submit while destroyed"): the picture froze and
  turning fog back on did nothing. Same rule as the walk's `_hqFogHold` and the void (THE VOID WITHOUT A RECOMPILE).
- Proof shots (WebGL + WebGPU, near / far, settings, the ease): /mnt/project-files/board-fog/.
- Online: drawn on each seat from the same board, nothing to relay. Probe: `ThreeRenderer.boardFog()`. Off: `window.EW_NO_BOARD_FOG`.

### THE FOG FADE (2026-11-01, PR after #760)
mondo: "the contrast between the board and the fog is pretty stark ... have it slowly get more dense from the board outward, not a
sharp cutoff around the board, that would be like the max setting on the slider". Before this, Fog Density moved where the board
fog was full (R), but nothing changed how sharply it climbed from the rim (always 1 - exp(-(2.6 d/R)^2): half fog at about 0.35 R).
- New setting **Fog Fade** (Settings > Video > Retro / Haunted, under Fog Horizon; three-post.js `_retro.fogFade`, 0..1, saved in
  ew_retro, factory 1). 100 % = that sharp curve, exactly as #760 shipped it. Lower blends in a straight ramp from the board's rim
  that is full only by L = R × (1 + 2 × (1 - fade)), never past the map's edge (so the edge stays hidden). 0 % = the ramp alone.
- Shader: `uEwBFog3.y` = 1 / L, `uEwBFog3.z` = the ramp's share (1 - fade), in the GLSL chunk and the node twin (`B3`). The way
  back to the walk converts 1 / L into the room frame like `den`. Probe: `ThreeRenderer.boardFog()` now has fadeLen + fadeSoft.
- On his shipped setup (Density 10 %) R is already at the map's edge (Fairy Forest Arena: about 19.6 squares), so the ramp is only
  softer, not longer. At Density 55 % the 0 % ramp is 2.4× longer. Shots: /mnt/project-files/board-fog/7-10.

## THE WHITE SHEETS (2026-11-03, mondo on the Heaven Arena: "something about these clouds is just really hard on the eyes, i cant see what im looking at. Bloom is off in the game but any map or area that has a lot of white still looks super bright")

**Cause (measured in the Heaven Arena on his shipped settings).** The scene draws into an 8-bit target with no tone map (three
only tone-maps a draw into the canvas, and three-post.js `_hdrSupported` reads `!THREE.NoToneMapping`, which is 0, so the HDR
chain never runs). A lit surface is texture × light. Daylight puts about 1.35× on a floor in an open room (hemi 0.78 of a
near-white sky + sun 0.6 + fill 0.14 + the brazier lamps) and about 1.5× on a battle's day rig. cloud_2.png has a mean sRGB of
0.92 and marble_light.png 0.88, so the whole sheet goes past 100% and is stored as one flat white. The marble's pattern, the
cloud shading and the sun-disc marks are gone before any later step runs.
- Filmic Tone (ewFilmic, on in his setup) then maps that white to about 0.91 and lifts light greys toward it.
- Filmic off shows the clip as pure white (35% of the board).
- Brightness, auto exposure and bloom act after the clip, so they cannot bring the pattern back.

**Options shown to him** (/mnt/project-files/white-glare/): A lower the light per map, B darken the white sheets, C auto-dim the
lights on white views. He picked B.

**THE WHITE SHEETS (sprites.js `TERRAIN_WHITE_SHEETS`, three-renderer.js `_ewWhiteGuard` in `textureLoader.load`).**
- What it changes: every terrain sheet whose mean brightness is 0.8 or more (measured off the R2 files) is darkened ONCE as it
  lands, to a mean of about 0.66. The pixels × the row's value go into a canvas; alpha is kept.
- The sheets: cloud, cloud_2, ice, ice_1, tilefloor, tilefloor_2, marble_light, enamel_2, wallpaper, floral_2.
- Keyed by FILE, so every key, map, room, wall, spell block and prop that wears the sheet gets it.
- The light is not changed.
- A Chromium bitmap (THE BITMAPS) was flipped at its decode, so its canvas copy is drawn back the file's way up and the
  texture's flipY handles it like an <img>.
- Not covered: textures inside GLB models (white statues, cloud prop models) keep their own pixels.

**THE WHITE DAYLIGHT (the same day, mondo: "can we just make light not 130% too? that seems so excessive ... A/C looks better
because i can actually see the middle thingy. so maybe do a c and b?" + "i dont want the game to change lighting based on the
white on the screen").** Nothing reads the screen. The light is lowered only where the ground is white, so grass, dirt and units
on other maps keep their light (he said in October the game was too dark). HQ_LIGHT_RULES.whiteDay = 0.75.
- ROOMS: an open room whose floor (terrain.floor, else shell.floor) is a white sheet wears its sky light × whiteDay.
  `_hqWhiteDay` / `_hqOpenLR(room)` in three-renderer.js scale the DAY hemisphere and sun key only. The night rig is left
  alone (follow-up the same day: Agartha Arena, a night room, came out too dark).
- Where the room rule applies (every `_hqLightRules().open` read): the walk (_hqEnter), the world clock (_hqClockVals,
  _hqStageSkyValsRaw) and the room fight's field light + the battle's day / night halves (_fieldGroundDress, _fieldCycleRig).
- TILE BOARDS: when half or more of the board's top tiles wear a white sheet, three-renderer.js `_boardWhiteDay` (each
  rebuildTerrain) calls ThreePost.setWhiteDay(0.75). That scales the battle rig's sun, hemisphere and ambient in _applyCurrent, by day
  only (`_whiteDayK` eases it back to 1 with the night factor).
  A room fight's field light is not scaled again.
- Fixed per map from what it is built of. Lamps, emissive glows and VFX are untouched.

**THE MARBLE MAPS CHECK (the same day, mondo: "can you also check other marble heavy maps").** Shot the Olympus, Antarctica,
North Pole, Agartha, Atlantis, Vatican and Looking-Glass arenas. Olympus, Antarctica and North Pole read fine under 0.75. Agartha
(a night room) was darkened by the first cut, fixed by the day-only rule above.
- THE GROUND TINT: Atlantis Arena (a closed box room) still clipped. Its floor wears shell.floorColor 0xb8c8c8, but the dais
  flight's mass and flanks (_hqBuildBuiltStairs sideMat, the stairs pack's side bucket in _spBuildFlights) were drawn in the
  cliff sheet with no floorColor, so the stair stood about 35% brighter than the floor and went flat white. Now the flanks in the
  room's cliff sheet wear floorColor, like the field's own cliff skirt and the editor boxes. A flight with its own `side` sheet
  keeps it untinted.
- THE WHITE ROOMS: Vatican City Arena (the basilica, a closed box room, floor `marble` = marble_light.png) clipped flat white in a
  pool round the point the camera looks at. That pool is THE KEY LIGHT (the point light riding over the look point, battle 1.5 ×
  the Key Light setting × 2 = 1.65, decay 1). Measured on the close view: Key Light 0 → 20% of the view at the grade's top
  drops to 0.6%; key light + hemisphere + key × 0.75 → 3%. `_hqWhiteIn(room)` = whiteDay for a CLOSED box room whose floor is
  a white sheet (else 1). It scales the hemisphere and the key (`_hqBoxLightVals`, `_hqIndoorLightVals`, `_hqLightArm`, the
  fight's `_fieldGroundDress`) and the Key Light (`_hqKeyLampTick` on the walk, `_fieldKeyLampTick` via st.keyWhite in a
  fight). The fill and the room's own lamps keep theirs. Rooms it hits: vatican_basilica, atlantis_temple and the DOOR HQ tiled
  rooms (kitchen, coldroom, laundry, bathroom, locker, natatorium, autopsy, tank).
- THE WHITE ROOM (2026-11-05, mondo on the Select Your Team room: "this room looks like it didnt get the fix that clouds and
  marble terrain got where they are too white and the light is making it too bright, it looks ugly af"). The Squad Desk's team
  room (three-renderer.js `_trBuild`, THE TEAM ROOM) has its own light rig outside HQ_LIGHT_RULES, so neither rule above reached
  it. Measured: the back wall took about 1.8× light (key 0.61 + fill 0.44 + hemisphere 0.52 + the ceiling lamp 0.24, all
  head-on), so the beige drywall (aged_beige_office_drywall.png, mean 0.69; under the 0.8 bar of TERRAIN_WHITE_SHEETS) stored as
  flat white. Now: the room's five lights × HQ_LIGHT_RULES.whiteDay (`_trWhiteK`, 0.75; the desk lamp keeps its own), and the
  room's drywall wears colour × `TR_ROOM.wallTone` (0.78), in this room only (the building's other drywall rooms keep theirs).
  The light alone (0.75) still left the back wall cream-white; the sheet tone is what brings the paint back. Proof:
  /mnt/project-files/white-glare/team_room_before_after*.jpg.
- THE DRESSED REVEAL (2026-11-05, mondo: "the mpfb bodies load naked before the clothes come on. Wtf is the point of the
  manifesting loading symbol if youre just gonna flash a god damn naked body before the clothes load?"). Every stage showed a
  creator body the moment its body GLB resolved, while the look's pieces (pack / Blender garment GLBs, hair, wings, the body
  sliders' shapes file, the look PNGs, fabric tiles, the eye pack, the own lashes) were still downloading. Now
  `_createAppearanceRig` counts every async load it starts: its own `_ccLoadWear / _ccLoadHair / _ccLoadWings / _ccLoadImage /
  _ccLoadFabric / _ccLoadEyeProxy / _ccOwnLashMap` shadow the shared ones (`_ccShared`) for that rig and wrap each callback
  (`dressHold`; the count drops AFTER the callback ran, so a load it starts in turn is counted first). The rig exposes
  `dressed()` and `whenDressed(cb)` (cb at once when dressed; after CC_DRESS_MAX_MS = 20 s at the latest). The stages:
  the creator stage (`_cvSetCharacter`) keeps `ew-cv-loading` (MANIFESTING, canvas at opacity 0) until dressed (`v.dressWait`
  stops the same-character path flipping it to ready early); the board / HQ walk (`_attachUnitModel`) hides the model and keeps
  the sprite stand-in until dressed (`_unitRevealDressed`; the rig-cache fast path leaves the stand-in to it); the team room's
  `show()` and the unit dock wait too. Later picks on a live body are not hidden (the old garment stays until the new one is in).
  Rev 2 (same day, mondo: "i still see the naked flash briefly"): the creator stage hid only its CANVAS (CSS opacity, a 0.5 s
  fade). On a body swap with the new body GLB already cached, the new body was added while the canvas was still fading out
  of the last character, so the bare body drew at up to full opacity for ~9 frames (caught by a per-render frame capture on
  Cowboy -> Demon). The stage now also hides the body itself (`wrap.visible = false` until whenDressed); the beat cancel's
  "never leave the hero gone" reset respects `v.dressWait`. Frame capture before / after: /mnt/project-files/dressed-reveal/flash-frames/.

## THE CACHED LANDING + THE MASK SEES NEW MODELS AT ONCE (2026-11-05, mondo on the Singularity Arena, WebGPU: "these crystals are not pixelating, or it looks like they are flickering on and off of being pixelated")
- Cause (measured in the cloud browser, WebGPU and the WebGPU renderer's WebGL2 backend): on a board with crystal tiles,
  `rebuildObjects` ran EVERY frame (7 rebuilds in 7 frames). `rebuildObjects` clears `_objectsDirty`, then calls
  `rebuildTerrainDecorations`; each crystal tile's cluster is `_gemCluster` → `_crystalModel` → `_miscModelInstance`, and a
  model already in `_miscModelCache` lands synchronously inside that call, whose callback set `_objectsDirty = true` again.
  So every board object and every crystal was a new mesh each frame. ThreePost's models-only pixelate mask only tags meshes
  (`_ew_pixelate` → camera layer 8) in a scan every PIX_SCAN_MS (400 ms), so at 30 fps the crystals were in the mask about
  one frame in twelve: the flicker, smooth most of the time.
- Fix 1 (three-renderer.js `_miscModelInstance`, THE CACHED LANDING): a landing inside the call only sets `_shadowsDirty`;
  a file that lands later still sets `_objectsDirty` as before. Board objects + decorations now rebuild only when something
  really changes (also a CPU win on every crystal board since PR #788/#792).
- Fix 2 (three-post.js THE MASK SEES NEW MODELS AT ONCE): `THREE.Object3D.prototype.add` bumps a counter (`_pixHookAdd`),
  and `_renderPixelMask` re-scans on the first frame after any add, so a rebuilt board, a new instance-pass batch or a
  spell prop clone is pixelated on the first frame it draws. The 400 ms timed scan stays for a flag set after the add.
- Online: looks only, both seats run their own renderer; nothing relayed.

## THE CORE ADAPTER (2026-11-05)
mondo's Firefox console (M1, ?ew_gpu=webgpu) warned: `User requested a WebGPU adapter with featureLevel: "compatibility", which is
not yet supported` (three.webgpu.js; bugzilla 1905951). three 0.186.1 WebGPUBackend.init() always asks for featureLevel
'compatibility' and requests the device with requiredLimits {}. three-renderer.js `_ewGpuCoreShim` (called in _ewMakeBoardRenderer,
mode webgpu only) wraps navigator.gpu.requestAdapter: on Firefox it drops featureLevel (core, the default; same adapter, no warning),
Chrome/Safari keep three's ask; on every browser the device asks for the adapter's maxVertexBuffers when above 8 (Dawn caps at 8, so
Chrome is unchanged). The adapter + device vertex limits print on the `board renderer:` console line and in gpuStatus()/?ewdiag=1.
Off: ?ew_gpucore=0. Meshes over 8 vertex buffers are still fixed at the mesh (cloth-collision attributes interleaved, team-select thread).

## THE CDN PROBE READS ITS ANSWER (2026-11-05)
index.html "THE CDN CORS PROBE" fetches `Assets/world/terrain/scorched.png` (moved there in R2 layout W4, PR #898 era; the old
`Assets/Sprites/terrain/` key is archived and answers 404). The probe used to throw on any non-OK status, so a moved probe
file showed a false "CDN BLOCKED" banner. Now any READABLE response (R2 sends Access-Control-Allow-Origin on its 404s too)
counts as "CORS fine": `_ewCdnCorsBlocked = false`, and a non-OK status only console.warns that the probe key needs updating.
The banner shows only when the fetch itself fails (the real CORS block, or no network). Checked in Chromium: localhost:3000
(allowed origin) no banner; probe rerouted to the archived 404 key, no banner + the warning; 127.0.0.1:3000 (not in the
bucket's CORS list) banner shows. Bucket CORS origins: entropywars.net, www.entropywars.net, entropywars-prototype.onrender.com,
localhost:3000.
## THE PER-FRAME AUDIT: THE STILL BATCHES + THE LANDING REBUILDS ONLY THE OBJECTS + THE STILL STAGE (2026-11-05, mondo after PR #939: "what other random items in the game are rebuilding every object on every frame ... fix any bullshit")
- Method (cloud browser, classic WebGL + swiftshader, no input): `instr.js`-style page hooks counted, per frame, every
  `Object3D.add/remove/clone`, `BufferGeometry.setAttribute/dispose`, `Material/Texture.dispose`, every `needsUpdate` on a
  texture / material / buffer attribute (= a GPU re-upload or a program re-check), new Object3D / geometry / material / texture
  ids (one probe instance of each before and after a window), `renderer.info.memory`, DOM mutations (MutationObserver) and
  `createElement`, each with its call site; plus a timing wrapper on every `rebuild*` (a served copy of three-renderer.js,
  never shipped). Scenes: Singularity Arena + Fairy Forest boards (VS CPU, HUD up), the HQ lobby, the Squad Desk team room
  with a random team, the creator stage, the post chain (N8AO + SMAA = 12 renders a frame, all from the settings).
- Clean once loaded (0 new objects / geometries / materials / textures a frame): both boards, the HQ, the team room, the
  creator stage. PR #939's crystal loop is gone (0 rebuilds in 45 frames on the Singularity Arena).
- THE STILL BATCHES (`_hqInstSync`): the instance pass's compare cache was a Float32Array, compared with double matrices, so it
  never matched (0.2290346920490265 vs 0.22903468738956553): every copy of every batch was rewritten and every batch's
  instanceMatrix re-uploaded EVERY frame with nothing moving. Measured 81 batch uploads a frame in the HQ lobby, 25 on the Fairy
  Forest board (the battle's room batches through the same code). Now a Float64Array: 0 uploads a frame when still.
- THE LANDING REBUILDS ONLY THE OBJECTS (`rebuildObjects(soft)`, `_objectsLanded`): every object rebuild also reset the unit
  serials (a full `rebuildUnits`: bodies, name plates' DOM + canvas repaint, unit lights) and rebuilt every terrain decoration,
  whatever triggered it, and most triggers are a file landing while a fight opens. Measured on the Fairy Forest load: ~45 unit
  rebuilds of 15-50 ms in 150 s, then decorations at 15-100 ms each. The 28 loader callbacks now set `_objectsLanded`; the frame
  runs `rebuildObjects(true)`: objects rebuilt (the landed model swaps in), decorations kept, units kept unless the battle room's
  ground read moved (`_fieldGroundCache.key`, e.g. a drawn roof landed). Every other trigger (`_objectsDirty`: the object
  serial, rebuildTerrain, resets, the memory budget; any external `ThreeRenderer.rebuildObjects()`) is the full rebuild as before.
  After: 1 unit rebuild in the same 150 s.
- THE STILL STAGE (battle.js): the camera wrote the same `#boardStage` transform string every frame (an inline-style change =
  a style recalc of the stage each frame) and `_renderDialogueBox` re-added/removed the subtitle bar's `visible` class every
  frame; both now write only on a change (the stage reads its style back, so the 2D pan's own writes are still caught).
- THE WARM-UP ON THE NODE RENDERER (`_hqWarmBegin` / `_hqWarmRun`): on ?ew_gpu=webgpu / webgl2 `renderer.compile` is
  compileAsync, which calls the scene's `onBeforeRender` and walks `children` / `layers`; the warm-up's stand-in scene had
  none of them, so every warmed object threw asynchronously (the try/catch never saw it): 600+ uncaught "sceneRef.onBeforeRender
  is not a function" errors each time an HQ room / part built, and nothing warmed. The stand-in now has no-op hooks, every
  layer, and `children` = the object + the warm's lamps; the promise is caught. Measured on the WebGL2 backend: 0 errors.
- Left as is (by design, not waste): three's own two-pass draw of double-sided transparent materials (2 `material.needsUpdate`
  per such mesh per frame inside WebGLRenderer), bone textures of skinned units, CSS2DRenderer's per-frame transform on the
  two CSS2D plates, video / skeleton textures.

## THE TWIN MORPHS (2026-11-05)
Classic WebGL threw `Cannot read properties of undefined (reading 'length')` from three's morph update every frame once a creator
body's eyes got their face shapes (blink/glance): the x-ray + team-outline twins (`_attachUnitModel`) are built on the parent
mesh's own geometry BEFORE rebuildGeometry writes morphAttributes onto it, so the twin had no morphTargetInfluences. 4 creator
units = the board stopped drawing. Fix (three-renderer.js): every twin's `onBeforeRender = _twinFollowParent` takes the parent's
influences + dictionary each draw (and follows a swapped parent geometry); `_cloneUnitModel` gives every skinned mesh of a clone
(hologram, finisher double, race actor, team room) `_morphListGuard`, which rebuilds a missing / wrong-length list before the draw
(Object3D.copy drops onBeforeRender). The node renderer never threw. Probe: /mnt/project-files/twin-morphs/ (classic WebGL,
EW_RACE_LOOKS_ARE_DEFAULT=true, cowboy/santa/demon/catgirl x2 on a TDM board): before = hundreds of errors and a blank board, after = 0.

## THE WHOLE BODY (2026-11-06, playtest A1: created looks missing at battle spawn)
Playtest 11-05 (PLAYTEST_BUGS_20261105.md A1/C4): the saved Cowboy/Catgirl looks showed a name plate and no body on their
Camelot spawn squares, Santa only his red suit. Not the spawn prism and not far culling. Cause: THE LATE LOOK (node renderer
`_ewLateSetup`, WebGL `_glScSetup`) holds every NEW look out of the frame till its own build stands, a few a frame; a created
character is dozens of looks (skin, eyes, lashes, hair, each garment, outline/x-ray twins), so a body first drawn after a
pass's first 600 ms came in piece by piece. The harness draws only 3 frames a screenshot, so there it stayed in pieces for
minutes; a real browser drawing every frame mostly builds them under the loading card, but a late dress / slow download /
the walk showed the pieces arrive. Fix (three-renderer.js): `_createAppearanceRig` marks its root `_ew_whole`; in the scene
pass a not-yet-shown body draws none of its pieces while any is still building (`_lwGate`, the builds go on), and shows
whole from the first frame all stand (`_lwTick`). First showing only (a drawn body never blinks for a new piece); a body
drawn in the pass's first 600 ms counts as shown (`_lwSync`); cap 4 s AND 240 drawn frames. Counts:
`ThreeRenderer.shaderCache().late.wholeBodies / .wholeHeld`. Browser-checked on Camelot (VS CPU, saved Cowboy/Catgirl/Santa
looks + DOOR Agent), frame by frame: WebGL2 backend before = red suit + specks for ~400 drawn frames, after = nothing then
all three whole at once; classic WebGL after = whole. Proof /mnt/project-files/whole-body/.

## THE GUEST'S RESULT EVERY MATCH + THE REMATCH VOTE (2026-11-07, timing/counters playtest H7 + H8; mondo: "Go ahead and start those fixes")
- H7 (guest stayed on the board after a sudden-death win, host on VICTORY): not the sudden death. online.js `_applyRemoteState`
  ran the guest's finalizeMatch once per `st._guestResultShown`, a bare `true` that only a rematch cleared. A second online match
  in the same page (Main Menu, new room) never showed its result. The latch holds the match's `NET.matchId` now, and
  `_ewResetOnlineMatchFlags` (every room in / out) clears it plus `_guestBoardBuilt`. (The 10-23 "THE LAST WORD" heartbeat was
  the same symptom.)
- H8 (REQUEST REMATCH started a host-only match against an unpicked team): ui.js binds the static `#nextMatchBtn` at load, before
  online.js wraps `continueToNextMatch`, so online the button ran the OFFLINE next match on the host (the server then dropped the
  host's snapshots, no votes). online.js rebinds the button to the wrapper right after wrapping; the wrapper is a vote only after
  a decided match; both votes -> `_startOnlineRematch` (both seats to team pick, the lock again).
- Proof (two real browsers, local server, live R2 code vs LOCAL_ASSETS=online.js, sudden-death kill ends each match):
  /mnt/project-files/online-result-rematch-20261107/. Live code: match 2 guest on the board (`M2_guest_before_fix`), host
  rematch = host in match 3 alone (`H8_host_before_fix`). Fixed: match 2 guest DEFEAT / host VICTORY, request -> guest
  "Accept Rematch" -> both party builder (still there 20 s later, no picks) -> lock + start -> match 3 -> both results.

## THE BLACK PYRAMID (2026-11-07, zones/traps playtest D5)
Pyramid Protocol's ziggurat blocks stood solid black (cyan glyph band only). Cause: a spell-made monument (`state.monuments`,
three-renderer.js `_buildMonumentObj` → `_hzZigguratBlock` / `_hzCastleWallSeg`) is built mid-battle when the spell lands, and its
builder asks `_hzTex` for its sheet (desert sand / castle bricks) only then. A board that never drew that sheet had never loaded it,
and a three.js texture with no pixels draws BLACK until it lands (seconds behind a busy model queue). Reproduced in Chromium with
real R2 sheets by slowing sand.png: blocks black with the sheet in flight. Fix: `ThreeRenderer.warmSpellMonuments()` builds every
`monument.kind` found in SPELL_BY_ID / RACE_ABILITY_BY_ID once, off-scene (warm copy's grade mats spliced off `_horizonMats`, then
disposed; sheets stay in `_hzTexCache`), called from `ThreeVFXEffects.warmSpellLibrary` and from the battle loading card (battle.js,
inside the asset gate, so a beach board's own desert sheet is warmed too: keyed kind + `_ewSandPart('desert')`). Proof shots:
/mnt/project-files/playtest-mechanics-20261107/pyramid-black-fix/. Any NEW spell monument kind is covered automatically.

## THE LATE SHEETS (2026-11-09, mondo on the Heaven Arena: "what are these black squares on heaven?")
WebGPU (`?ew_gpu=webgpu`, and the node renderer on WebGL 2) drew Heaven Arena's cloud-path squares solid black with soft edges
(the path blend). Classic WebGL was fine. Cause: a terrain room's field is one triplanar material whose cliff / path / painted
sheets live in its NODE GRAPH (`_ewNodeTag` D → `_ewNodeTerrain`), not in a material slot. three r186 re-reads a render
object's bindings only when its material observer sees a change, and the observer watches the slots (map, emissiveMap…), so a
sheet still loading at the field's first draw was bound as three's empty placeholder texture and never re-bound when it landed.
A sheet some other mesh wears as `map` got uploaded through that mesh; heaven's path (`cloud_2.png`, 1024², drawn by nothing
else) never did. Probe: `r._textures.get(D.path)` → `isDefaultTexture: true`, `version 0` while the texture was at version 1.
Same scan (9 arenas, node renderer on WebGL 2, before): Giza's path (`dirt_2`) and Camelot's path (`cobblestone`) were black
too; Shasta, Stonehenge, Hell, Babel, Olympus, Derelict clean (their sheets landed first or are worn elsewhere).
Fix (three-renderer.js `_ewNodeLayer`): `r._nodes.needsRefresh` is wrapped — a render object whose material carries `_ewNode`
gets one FULL refresh whenever the id/version signature of its node sheets (`_ewNodeSheets(D)`: every texture in D, arrays too)
changed since its last refresh, so the landed sheet is uploaded and bound. The WebGPU render bundles (`_ewBunMat`) now hash the
same node sheets, so a static bundle re-records (and refreshes) when one lands. Covers every hooked material with its own
sheets (terrain, fluid wave sheets, painted grids), every board, room and walk. Classic WebGL never runs this code.
Proof: /mnt/project-files/heaven-black-squares/ (before/after, node renderer on WebGL 2; headless WebGPU frames are black).

## THE BOUNCE + THE CEILING LAMPS FIRST (2026-11-09, mondo in Disaster City's mall: "the inside of the mall is all black")
His shot (Firefox, `?ew_gpu=webgpu`): the mall's floor lit, the ceiling, the gallery undersides and the top of the 12 m walls
near-black, only the lava lamps and the saucer glow sprites showing. Two causes, neither in the mall's data (unchanged since 09-30):
1. **The hemisphere ground colour.** A closed box room's HemisphereLight ground half was a fixed near-black `0x1c1a1e`, so every
   face that looks down took only the lamps near it. A 3.4 m office is lit by its fluorescent; the mall's 96 × 64 × 12 m hall
   is not. Probe: setting the ground colour white took the ceiling from ~20 to ~85 (8-bit) on screen; doubling the hemisphere
   intensity changed nothing there. Fix: `_hqBoxHemiG(room)` = `0x1c1a1e` lerped `HQ_LIGHT_RULES.bounce.amount` (0.6) toward
   the room's `shell.floorColor` (else `bounce.color` 0x8a847a; 112 of 122 closed rooms have a floorColor). Read by `_hqEnter`'s
   box branch, `_hqIndoorLightVals` (a door join's blend) and the field rig (a fight in the room). A dark floor throws back
   little, so caves and crypts stay dark. Open rooms, bays and the round hall keep their own rigs.
2. **The prop light budget.** `HQ_PROP_LIGHT_MAX` (10) went to the first rows that asked: the mall's 2 table lava lamps,
   2 floor lava lamps and 6 slot machines took all ten, so its 6 saucer pendants and 3 sputnik lamps (the room's overhead
   light) hung unlit. `_hqPlaceProps` now ranks the light rows when a room asks for more than it has left: ceiling lamps
   (`cat.ceil` / `p.ceil`) first, then row order. Only the mall lost ceiling lamps (scan of every room); Agartha's crystal city
   and the inner sun ask for >10 but have no ceiling lamps, so they keep exactly the lights they had.
Checked: every mall area, H-Wing's floor and a DOOR HQ room (the cafeteria) on the node renderer on WebGL 2 (headless WebGPU is
black). Harness note: in headless swiftshader a freshly entered big room draws floors / the walker black for minutes while
its shaders compile (they are skipped until ready); shoot each view twice and keep the second. Proof:
/mnt/project-files/mall-black-interior/.

## THE FRAME RATE PLAN 1 (2026-11-10, mondo: "proceed with plan 1")
The options doc (11 options, 3 plans; https://claude.ai/artifact/EZN4WmV1dJCm6uFB3sn3GA) named four fixes that change
nothing on screen. Three shipped, one was built, measured and taken out. Every one is the viewer's own drawing: nothing
is relayed, online is untouched. Measured on the node renderer with `?ew_gpu=webgl2`, 1280x720, software raster (counts
are true, milliseconds are the sandbox's).

- **THE ZERO STRENGTH** (three-post.js `_ngSig`). Both AO looks of the node chain are an exact identity at strength 0
  (the shipped `ew_polish.ssaoStrength`), yet the half-size AO pass and its full-size mix drew every frame. At 0 the
  chain is now the set without AO: key `smaa|off|-DF`, 8 passes in place of 9. The slider brings the passes back the
  frame it moves. Node chain only (WebGPU / webgl2): the classic chain's N8AO floors its intensity at 0.5, so 0 is NOT
  an identity there and it is left alone. Off: `window.EW_AO_AT_ZERO = true`.
- **THE STILL TORCH** (three-renderer.js `_hqHeroGate`, the hero light's six-sided map). The map is HELD while no shown
  caster inside the light's reach has changed: which pieces cast is hashed exactly (any change redraws, then 1.5 s of
  redraws), where each stands (a rigid piece's world matrix, a body's every bone) is compared with where it stood when
  the map was last drawn, and the map redraws once a piece has moved further than a QUARTER of one texel of the map at
  its distance. A shader-moved piece (wind, grass, fluid) always redraws. It redraws every second regardless. The read
  runs at the end of the frame's own matrix walk (`_hqWalkHook`, the draw that carries the shadow pulse; a mirror's
  render is skipped), so a piece that moved this frame is read where it now stands. The node bridge (`ewDraw`) and the
  classic renderer (`shadow.autoUpdate`) both honour `light._ew_heroHold`. The fight never holds.
  Off: `window.EW_HERO_SHADOW_EVERY_FRAME = true`. Counts: `ThreeRenderer.hq.dev.heroShadow()`.
  WHAT IT REALLY GAINS (smaller than the doc said): held, the Main Hall drops from 1,000 draws / 2.49 M triangles to
  878 / 1.62 M. But it only rests when nothing in the light's reach (7 to 8 m) moves a quarter texel:
    - nobody in reach: rests all but the once-a-second refresh;
    - a standing body breathes at 6 to 14 cm/s (hands), an orb bobs at 27 cm/s: the dungeon with the player 6 m, an
      agent 6.6 m and an orb 7.5 m from the torch rested 21 % of frames at a 60 fps step;
    - the MAIN HALL never rests: its hero light is a floor lava lamp (the key list has `lava`), whose four wax blobs are
      opaque casters moving 3 to 26 units from the bulb, and Locke stands 1.2 m from it.
  The real saving for a lived-in room is the static / moving split of the map (the doc's option 5, for the sun and the
  torch alike): draw the still casters once, redraw only the movers each frame.
- **THE RESTING HUD** (hud.js `_hudResting`, three-renderer.js `_wmMenuRects`). The quick cone's loop (sub menu dodge,
  list room, BACK chip, pinned room) and the world-text fade's menu boxes measured the page every frame. They now run
  every frame only while something may move: 700 ms after any pointer / key / wheel / touch / resize / scroll, a CSS
  transition or animation starting or ending, a DOM change (children, text, class, style, hidden), with a gamepad, the
  UI Maker, the zoom cone or an enemy action showing. Otherwise every 150 ms. Ignored as wakes (they tick on their own
  clock and move no box): the 3D plates' layer, the perf lens, the dial's second hand `.hrlg-sec`, the match timer.
  Proof: 178 boxes of the action menu and 290 of the Abilities list land in the same place resting or not (one 0.1 px
  difference on an arrow that bobs). An idle turn fires no wake at all. Gain: about 0.85 ms of layout reads a frame on
  the sandbox CPU, less on his. Off: `window.EW_HUD_NO_REST = true`. Counts: `window._ewHudRest()`.
- **THE STILL MATRICES: NOT SHIPPED.** A scene walk that kept an object's matrices while its position / quaternion /
  scale / matrix / world matrix read as they did when last made was exact (458,557 comparisons against three's own
  walk in a fight and in the Main Hall, 0 differences) and gained nothing: comparing the 37 numbers costs what three
  spends composing and multiplying (0.60 to 0.70 ms a walk against 0.62 to 0.67 ms, 3,542 objects). The time is the
  walk over the objects, not the arithmetic. A real gain needs still props to leave the walk altogether
  (`matrixAutoUpdate = false` at build, with every mover named: doors, kicks, sways, the editor), which is its own job.
  Also learned: the walk's scene is matrix-walked about 5 times a frame (each shadow and mirror render walks it again).
- battle.js `_menuFreeArea` already ran at most 8 times a second: left alone.

## THE RENDER SCALE (2026-11-10, the frame rate plan 2; mondo picked "Plan 2: Render Scale setting")
Video settings gains a **Render Scale** row: 50 % / 67 % / 75 % / 85 % / 100 % of the screen's own resolution
(min(devicePixelRatio, 2), what "Native" always meant). The 3D picture is drawn at that share and the browser stretches
it to the window; the HUD, menus and all text are DOM and keep full sharpness. Pixels drawn: 85 % = 72 %, 75 % = 56 %,
67 % = 45 %, 50 % = 25 %. Every screen pass of the post chain and every lit pixel pays per pixel, so on a Retina screen
this is the largest single GPU lever in the game.
- three-post.js `setRenderScale(share)` / `getRenderScale()` ({ratio, native, share, steps, w, h}); both go through the
  existing `setPixelRatio`, so ONE stored value (`ew_pixelRatio`, the absolute ratio) and one live path (renderer +
  post chain resize). The default is unchanged (Native, or 1 on the low preset): nothing looks different until he picks.
- ui.js: the **Pixel Ratio** row stays (Fast = ratio 1, Native = 100 %); a share in between lights neither of its
  buttons and the Render Scale row shows which share is on. Its hint reads the size being drawn ("drawing 1536 × 864").
- Applies to the game's main renderer: battle, exploration, the editor. The small preview canvases (look preview, float
  preview, the creator viewer) keep their own ratio. Viewer-local: nothing relayed.
- Proof (node renderer, `?ew_gpu=webgl2`, emulated Retina 1024 × 576 @2x, software raster, where the frame time follows
  the pixel count as a fill-bound GPU's does): 100 % 2048 × 1152 801 ms a frame, 75 % 1536 × 864 534 ms, 67 %
  1372 × 771 467 ms, 50 % 1024 × 576 336 ms. Every step clicked in the pause menu's Video tab; the walk redraws at the
  new size too. Screens: /mnt/project-files/perf-webgpu-20261109/render-scale/.
- The F3 lens's Resolution row is still the session-only preview (it can also go ABOVE the cap, uncapped Native).

## THE WEIGHTED SHEETS + THE LIGHT'S REACH (2026-11-10, the PvP demo's frame rate: mondo's friend on a weak Chrome PC)
The friend's Chrome runs the DEFAULT renderer (the classic WebGLRenderer, `ew_gpu` unset), not the node renderer mondo
plays on, so THE FRAME RATE PLAN 1's AO skip (node chain only) does nothing there. Measured first, on the Mount Shasta
Arena 12x12, 4v4, classic renderer, 1280x720, software raster (llvmpipe; shares are true, milliseconds are the sandbox's):
172 draws, 425K triangles, 15 renders a frame (scene 1, N8AO 7, SMAA 3, tilt-shift 2, ray source 1, frame 1).
Hiding one thing at a time: the screen passes are about 20 % of the frame (N8AO alone about 13 %), the GROUND about 30 %,
though it is 10 draws and 89K triangles: it fills the screen and its shader is the most expensive one in a fight.
Both fixes change what a pixel COMPUTES, not what it shows; nothing is relayed, online is untouched.
- **THE WEIGHTED SHEETS** (three-renderer.js `_hqTerrainMat`, the node look `_ewNodeTerrain`). The field read floor, cliff
  and path on three world axes plus every painted sheet for every pixel: 9 to 17 reads at 8x anisotropic. A read whose
  weight is under 0.0005 is skipped (flat ground: 1 read). The reads sit in branches, so they use textureGrad / `.grad()`
  with derivatives taken outside the branch (same mip level; on WebGPU a plain sample inside a branch is not even legal).
  Proof, ground alone, switch flipped live, frames otherwise bit-identical: classic 3,626 of 921,600 pixels differ, node
  (webgl2 backend) 2,340, every one by ONE step of 255. Ground-only frame: 200 ms -> 165 ms (classic). The program key
  is `hqTerrainTri2`. Off, live: `window.EW_TERRAIN_ALL_SAMPLES = true` (note: the off path keeps textureGrad, which
  llvmpipe runs SLOWER than the old plain reads, 250 ms: compare against the numbers here, not against the switch).
- **THE LIGHT'S REACH** (three-renderer.js `_ewLightReachPatch`, classic renderer only: a ShaderChunk patch of
  `lights_fragment_begin`). A fight has 13 point lights: 5 dark spares at intensity 0 (`ew void key` + 3 unnamed at
  y -99999, `ew key light`) and 8 unit lights reaching 320 units (2.5 squares). Every lit pixel of every Lambert / Phong
  / Standard material ran fall-off + BRDF for all 13. A point light is now skipped when its colour is black or the pixel
  is past its `distance` (decay > 0: exactly where the legacy fall-off returns 0); a spot light when three's own
  `directLight.visible` is false. Proof: 6 of 921,600 pixels differ by one step. Ground-only draw: 148 ms -> 115 ms
  (all point lights hidden: 108 ms). Off: localStorage `ew_lightsEveryPixel = '1'` (or `window.EW_LIGHTS_EVERY_PIXEL =
  true` before the scripts) and reload: a chunk patch is read once.
- Both together, the whole fight frame (draw to a forced 1-pixel readback, 20 frames x 3 runs): 395 ms -> 350 ms, 11 %.
  A real GPU will not give the same share: nobody has timed one. Screens: /mnt/project-files/perf-pvp-demo-20261110/.
- HOW TO A/B A CHUNK PATCH LIVE (harness only): three's program key for a built-in material does not hash the chunk
  text, so after swapping `THREE.ShaderChunk.x` every lit material needs a new `customProgramCacheKey` AND
  `needsUpdate`, or the old program is reused and the comparison measures nothing (it did, once).
- HOW TO TIME A FRAME HERE: rAF intervals quantise to 16.7 ms and half the rAFs draw nothing; `gl.finish()` returns at
  once in Chrome. Time from the frame's first `renderer.render` to a 1-pixel `readPixels` of the screen instead (+-5 %).
- **THE ZERO STRENGTH ON THE CLASSIC CHAIN** (2026-11-11, mondo tapped "Turn it off at 0"; three-post.js `_ppAoLive`).
  The pmndrs chain drew N8AO at intensity 0.5 even at AO strength 0 (`Math.max(0.5, strength * 2.5)`). At strength 0
  its AO passes (N8AO, or the classic AO + multiply) now rest, as the node chain's do: 15 renders a frame -> 8, the fight
  frame 376 ms -> 330 ms (12 %, software raster, switch flipped live). The picture loses a faint contact shading. N8AO is
  not even downloaded until the slider goes above 0. Off, live: `window.EW_AO_AT_ZERO = true` (the node chain's switch).
  Screens: /mnt/project-files/perf-pvp-demo-20261110/ao_off_at_zero_{old,new}.jpg.

## THE BLACK BLOOD (2026-11-11, mondo on WebGPU: "black ink blot looking things that appear with the blood") — three-renderer.js
- What they were: the blood's own floor marks (the stain each drop leaves, the kill spatter) and a few drops, drawn BLACK
  on the node renderer only (WebGPU, and `?ew_gpu=webgl2`). Classic WebGL draws them red. Nothing was removed.
- Cause: THE SHARED INSTANCING (`_ewInstShareSetup` / `_ewInstAttr`) gives a mesh on another mesh's build its own matrix and
  colour buffers. three 0.186 keeps the instance colours in a PLAIN `InstancedBufferAttribute` (a copy of the first mesh's
  `instanceColor`), not an interleaved stride-3 buffer, so the colour branch never matched: every three-vfx.js particle
  batch and the four blood-glob meshes drew with the FIRST batch's colours (black past that batch's count, wrong tints
  below it). So this was every batched particle's tint on WebGPU, not only blood.
- Fix: `_ewInstAttr` hands a sharer its own plain colour attribute (`o._ew_icp`), `getAttributes` swaps it in,
  `_ewInstSync` copies the version + update ranges each draw. Off as before: `window.EW_NO_INST_SHARE` / `?ew_instshare=0`.
- Proof (node renderer on WebGL 2, Spell Lab, real fireBlood kill): /mnt/project-files/ink-blots-20261111/
  black_blots_before_after.jpg; tools/blots.js (GPU=webgl2), marks.js (floor marks only), live.js (a kept-open lab that
  runs cmd files). Not seen on real WebGPU (headless frames are black).
## WEBGPU BY DEFAULT (2026-11-11)
mondo: "make the default game webgpu ... I dont wanna have to type ?ew_gpu=webgpu anymore or tell friends to type that".
index.html THE WEBGPU SWITCH: `window.EW_GPU_PICK` = auto (default) | webgpu | webgl2 | webgl, from `?ew_gpu=` (remembered in
localStorage `ew_gpu`) or Settings > Video > Renderer (Auto / WebGPU / WebGL, `_ewSetGpuPick`, applies on reload; `_ewGpuReload`
drops a `?ew_gpu=` left in the address and keeps the rest, e.g. `?join=CODE`). `EW_GPU_MODE` stays the mode that runs,
`EW_GPU_WHY` the reason in words (F3 backend line, ?ewdiag=1, the row's hint).
AUTO: no `navigator.gpu` -> classic at once. Else the node renderer loads and a probe asks for an adapter + a device: no
adapter, a software adapter (`isFallbackAdapter`) or a refused device writes localStorage `ew_gpu_probe` = `no:<why>` and
flips the mode to classic if the board renderer is not made yet (`window.EW_GPU_MADE`); the probe runs every load, so a
browser update turns WebGPU on one load later. The node renderer failing after a passed probe (init() rejects -> one reload;
three fell back to its own WebGL 2 backend; the device lost 3 times) writes `bad:<time>:<why>` through `window._ewGpuFailed`,
kept a week, cleared by picking Auto in the row or by `?ew_gpu=auto`. A picked WebGPU / WebGL is never second-guessed.
Proof (headless Chromium, WebGL only): six detection cases, a fight on the classic fallback, a fight where the device is
refused after the probe (node renderer on WebGL 2 that load, classic the next), Render Scale 50 % / 100 % on both renderers,
the row + Reload now with `?join=`. NOT seen: a real WebGPU frame (headless WebGPU is a software adapter, which Auto refuses).


## THE LOST RIG (2026-11-11, mondo in Occam's Barbershop on the default WebGPU renderer: "pitch black") — three-renderer.js
Root cause: THE ONE RIG (`_ewRigTick`, node renderer only) takes every room light off three's light list (layer mask 0) and
draws them through one session-wide lamp group that moves into whichever scene renders. It decided "am I in this scene" from
`group.parent` alone. A room with a reflector (the barbershop mirror, any `puddle` decal: sewers, tunnels, the Haunted cellar,
every room with a drain / manhole / culvert / sea vent) draws the scene FIRST each frame with `scene.children` lent to a
ClippingGroup (`_hqTickReflectors`, W4). The rig arriving from the last scene was pushed onto that one-render list, dropped
when the real list came back, and never re-added (parent still the scene): the room's lights masked, no lamp drawing them.
Everything lit went black; only unlit plates, glows and the spot rim showed. Classic WebGL has no rig, so it was fine; it
surfaced for everyone when WebGPU became the default (PR #1124).
Fix: the rig must be IN the scene's list (`scene._ew_lentKids` while lent, else `children`), not only parented; the
reflector hands whatever joined during the mirrored draw back to the real list. Proof (headless, node renderer on WebGL 2):
`/mnt/project-files/dark-rooms-20261111/` barbershop + Haunted cellar before / after. Harness gotcha: Chromium here DOES
reach the CDN through the agent proxy, so `--host-resolver-rules` stand-ins are bypassed; serve the repo's scripts with a
`context.route` on `cdn.entropywars.net/<file>.js` only.

## THE BORROWED COUNT (2026-11-12, mondo's Camelot fight on WebGPU, Firefox)
Console: `Buffer 'bindingBuffer2312…' has been destroyed` in a bundle, then `a draw failed and was skipped (hq:gaps:floor /
MeshBasicMaterial: GPUQueue.writeBuffer: Argument 1 is not an object)` every frame. Cause (three 0.186.1 + THE LATE LOOK):
a look's SHARED bind group (the `render` group: the camera's uniform buffer, one per node build, lent to every render object
of that build) is use-counted in `Bindings._createBindings` / `_destroyBindings`, but `deleteForRender` counts DOWN for a
render object whose bindings were never made. The late look's hold (`_ewLateSetup`: `O.get(...)` then `return` when the
frame has built enough) leaves exactly such render objects; one disposed before it ever drew (spell quad, the rain that
starts and stops, a culled prop) took the count of a group other meshes still drew with to 0, and three destroyed the buffer.
Fix: three-renderer.js `_ewGpuSafeBindings` — (1) `deleteForRender` of a render object with `initialized !== true` only
forgets it; (2) WebGPU `destroyUniformBuffer` is forgotten at once and destroyed at the next frame's first render
(`_ew_freeLater`, like the vertex buffers). Proof: a 2-mesh page on the real three 0.186.1, headless Chromium WebGPU
(SwiftShader): as shipped `render used 1` → `undefined, buffer GONE` + the same writeBuffer throw; with the fix `used 1,
buffer alive`, no GPU error. NOT seen: the Camelot fight itself on real WebGPU / Firefox.
Same PR: the key pickup's model URL (`_keyFxUrl`) used the DOOR folder + an encoded slash for the PSX pack key (404 since
11-08) → `_hqModelUrl(cat)`; the mermaid's `Swim_Idle_Loop` pointed at lib 1 (UAL2, no swim clips) → lib 0.

## THE ENTROPY STYLE (2026-11-12)
mondo: "some sort of shader(s) we can put over the whole game to help give it a unique and consistent style ... blend all of
these different assets and characters and maps into one consistent Entropy Wars visual style". Seven looks were shown on four
scenes (/mnt/project-files/shader-style-20261112/); he picked 1 (the grade) + 2 (ink + cel), "the lines look a little thick".
- three-post.js "THE ENTROPY STYLE": one screen pass UNDER the cinematic (CRT) / retro passes. THE GRADE = one palette pull
  (indigo shadows, warm lights, evened saturation, soft shoulder). THE INK = five soft light bands + a thin dark line where the
  DEPTH breaks, near side only, about one screen pixel (`_styleInkPx`), and only where the colour breaks too (a shape lost in
  the fog takes no line). Depth, not colour: speckled floors and grass sheets take no lines.
- A bright saturated pixel (spell, team outline, zone wash) keeps its colour and takes no ink (`sKeep` / `keep`).
- Three chains: node renderer `_ngStyle` (TSL; a part of the pipeline set, key letter S, so Off costs no pass), pmndrs
  `_ppStylePass` (draws to its own target when its turn is the buffer that owns the scene depth: no feedback loop), the legacy
  composer (a ShaderPass right after the AO, where the read buffer's depth is still the scene's). One GLSL (`_StyleShader`).
- Settings > Video: Entropy Style (Off / Grade / Grade + Ink, default Grade + Ink) and Ink Lines (Thin / Medium / Bold).
  `ThreePost.setStyle / setStyleParam / getStyle`, stored `ew_style`. Off live: `window.EW_NO_ENTROPY_STYLE = true`.
  Viewer-local (nothing relayed online). renderDirect panes are not styled.
- Seen on screen: battle + DOOR HQ main hall on the node renderer's WebGL 2 backend, a battle on the classic WebGL chain,
  the two rows. NOT seen: real WebGPU, a spell cast, the legacy composer, online guest, frame cost on a real GPU.
- 11-12 follow-up (mondo: "i like it with the lines on medium. Can we also go ahead and turn the pixelate off by default now"): Ink Lines default Medium (inkWidth 1.6); Pixelate default OFF (index.html SHIPPED-KEYS ew_retro pixelSize 1 + the code default). A browser that still holds the old shipped ew_retro follows the bake; one that moved the Pixelate slider itself keeps its value.
- THE BOLD UNIT LINE (11-12, mondo: "maybe just bolder lines on units, same thinness everywhere else"; he picked "Ship it on Bold"): a unit's
  body takes an ink line `unitBold` (1.9) times the map's width; scenery, props and terrain keep the Ink Lines width. A unit = the model
  mask the Pixelate "models" scope always drew (`_renderPixelMask`; bodies flagged `_ew_modelSkin`, held GLBs `_ew_pixelate`), half
  size, one extra draw of the bodies a frame while Grade + Ink is on. `_styleMaskFor` asks for it in both render paths (the board
  and the walk: `_scanPixelMaskTargets(sc)` now tags the walk's own scene); the retro pass's mask is reused when it drew one.
  Settings > Video > Unit Lines: Same / Bold / Bolder. Off live: `window.EW_NO_UNIT_INK = true`. A line-weight-by-distance try was
  built and dropped (barely visible on a board). Seen: node WebGL 2 (battle, DOOR HQ), classic WebGL (battle), the row.
  NOT seen: real WebGPU, split-screen panes, a unit behind a wall (the mask has no occluders: the wall's edge there goes bold).
- THE GRASS TAKES NO INK (11-12, mondo: "adding the ink shader makes the grass look kinda weird to me, like it ends up being a shadowy
  blob. Can we exclude grass from the shader or tweak whatever is causing that"): two causes. The five light bands cut every clump
  of THE GRASS FIELD into a lit tip and a near-black foot, and the ink line drew the squares' seams across the field (a tuft writes
  no depth, so the pass saw the ground under it). Now the style's mask (`_renderPixelMask`) draws the grass mesh once more, alone,
  with `_ggMaskU.value.x = 1` (three-renderer.js `_ggMat` / node twin `_ewNodeGGrass`): each tuft writes its view depth as
  log2(1 + z) / 20 in green + blue (16 bits; red stays the units). The style pass (`sGm` / `gmf`, 5 taps: the mask is half size)
  calls a pixel grass when the scene lies at or behind its tuft, and there it applies the grade only: no bands, no line. A tree, a
  wall or a body in front of the grass is nearer than the tuft and keeps both. Costs one more draw of the field at half size while
  Grade + Ink is on. Old look back, live: `window.EW_INK_ON_GRASS = true`. Do NOT encode the depth with the camera's near / far:
  the mask's and the scene's did not agree.
  THE MASK WAS FROZEN (same PR): `_styleMaskFor` took "the retro pass drew it this frame" from `_styleMaskAt === _styleFrame - 1`,
  which its own draw of the last frame also set, so the mask was drawn once and held: the bold unit line sat on the first frame's
  silhouettes. Now a flag (`_styleMaskRetro`) the retro pass sets. Seen: Training Room on the pmndrs chain and the node renderer's
  WebGL 2 backend, Fairy Forest on node WebGL 2 (proof /mnt/project-files/grass-ink-20261112/). NOT seen: real WebGPU / his Mac,
  the legacy composer, split-screen panes, rigged units standing in the grass (headless drew sprites).
- THE LIQUIDS TAKE NO INK (12-06, mondo on the Threshold board, Firefox WebGPU: "the ink pass makes liquids look really weird like all
  smudged"): the five light bands cut a liquid's fine moving ripples (two scrolling sheets, the caustic web, the glints) into flat
  blotches that crawl with the waves. Same cure as the grass: the style mask (`_renderPixelMask`) draws every liquid mesh once more with
  one look of its own (`_liqMaskMat`: view depth as log2(1 + 0.97 z) / 20 in green + blue, the grass's code, a hair nearer for the
  swell), and the style pass (`sGm` / `gmf`, unchanged) gives a pixel whose scene lies at or behind the liquid the grade alone: no
  bands, no line. A body, rock or wall in front keeps both; a see-through sheet (spell water, runoff) frees the ground seen through it.
  A liquid = a mesh wearing a material tagged `_ew_fluidTop` (three-renderer.js `_buildFluidTopMat`: tiles, moats, seas, pools, room
  water, spell sheets) or `_ew_liquid` (tag any other liquid look with it). The mask's own scan writes them down as they arrive
  (`_pixNode` -> `_pixLiqL`, layer 11; no scene walk on the node renderer: the kept list rides `_ew_maskList`); `_liqScan` drops the ones
  that left or dried each frame. A water tile's box is masked whole (its sides too). Old look back, live: `window.EW_INK_ON_LIQUID = true`.
  Seen: Mount Shasta's pond on real WebGPU (Chromium, SwiftShader) and on the classic WebGL chain, old / new / grade only side by side
  (project files `ink-liquids/`). NOT seen: his Mac, the Threshold with spell water (the cloud builds its sheets too slowly to judge),
  the world disc's sea (`_wdLiquidMat`, a plain sheet: not tagged), waterfalls, the legacy composer.
  WATERFALLS, ICE, THE OPEN SEA (same day, mondo: "fix the waterfalls and ice and open sea too"; PR after #2977): tagged `_ew_liquid` now: the
  world disc's sea / moat (`_wdLiquidMat`), a board's waterfall columns (`_mkFallMat`), a room fall's streaks + foam, every ice look
  (`buildBoxMaterials` with an `ice*` top: all six faces; `_fieldPatchSheetMat('ice*')` and its faded rim `_fieldPatchFadeMat`, which
  now carries the tag over three's copy), the pack ice's floes (the mesh; the bergs keep their line), and the ground of a room FLOORED
  in ice (`_hqTerrainMat`, `info.floor` = `ice*`: its whole ground, cliffs and paths too, takes the grade alone). A mesh's own tag
  counts too (`_pixLiqMesh`: `_ew_liquid`, `_ew_liquidFlow` = a board's runoff slabs + fall columns, `_ew_hqWater` = a room's water,
  falls, culverts). A piece with several looks (a tile's box over its bed, the board's merged ground) is drawn in the mask with only
  its liquid looks (the others hidden for that draw, `_maskMatNone`), so the ground beside a pond or an ice block keeps its ink.
  NOT tagged: a liquid block's own side faces (`buildFluidBoxMaterials`: tagging them marked all 144 columns of a board, cause not
  found), ice PAINTED on a room whose floor is something else (one ground material, per-pixel sheets), snow. Seen: ice blocks on Mount
  Shasta, real WebGPU, old / new (`ink-liquids/ice_before_after_webgpu.jpg`). NOT seen: the sea disc, a waterfall, pack ice, an
  ice-floored room (the cloud probe loaded Mount Shasta whatever map was picked), his Mac.
  THE REST OF IT (same day, mondo: "why ... are you being lazy", the gaps above closed): (1) THE FROZEN GROUND: `_hqTerrainMat` tags a
  ground whose floor OR any painted sheet is ice / snow (`/^(calm_)?(ice|snow)/`) with `_ew_liqPaint = { f, w[8] }`; the mask draws
  that ground with `_liqPaintMat` (three-post.js), which reads the ground's own `aPaintA/B/C` weights and writes only the pixels the
  frozen sheets hold more than half of (an unpainted mesh = the floor sheet's answer), so painted ice in any room is covered and the
  grass / rock beside it keeps its ink. Snow tiles + snow spell sheets tagged like ice. (2) a raised block of liquid: its sides are
  tagged (`buildFluidBoxMaterials`, not lava: the lava base under every column was the 144). Seen on real WebGPU: a walked Mount
  Shasta board flooded by five springs, its field liquid sheet + `field_liquid_fall` + `hq:water` listed, old / new
  (`ink-liquids/flood_waterfall_before_after_webgpu.jpg`: the blotches are gone); the ice-floored room `site_ow_l6` walked, old /
  new, no shader error (`ice_ground_room_before_after_webgpu.jpg`). STILL NOT SEEN: the tile boards' world disc sea (no `world:liquid`
  mesh stood in any fight the cloud loaded; a room's sea is `hq:water`, covered), pack ice, his Mac. Antarctica's PvP board wears
  `marble_light`, not a snow sheet: not frozen by this rule.
  PROBE FACTS: the cloud VS CPU start loads Mount Shasta for Atlantis / Bermuda; it comes up as a tile board or as the walked room
  from run to run; `node playtest_city.js <room> '<views>' --gpu=webgpu --post [--flags=EW_INK_ON_LIQUID]` under `EW_PROBE_GL=webgpu`
  walks a room with the style on in ~2 min (old look by the flag).
  ONE RULE FOR EVERY WATER, LIQUID AND ICE (12-06, mondo: "can you just fix all of the water and liquid and ice in the game ... i just want a consistent look ... i dont want some ice to look different than others"): the per-builder tags above are no longer the rule. three-renderer.js `_ewLiqName` / `_ewLiqKey` call a SHEET liquid by its own name (terrain key or file name: water, lava, the liquid sheets, ice, igloo, snow, frost, the wave sheet; a calm sheet counts through `_calmKeyOf`), `textureLoader.load` tags every texture of such a file (`_ew_liquid`, on its shared `source` too), and three-post.js `_pixLiq1` calls ANY look wearing a tagged sheet liquid, whoever built the piece: tiles, room ground, cliffs, sheets, falls, floes AND bergs, igloos, horizon pieces, spell ice (`_finLit('ice')`). Lava is in (its block sides too). A model file named so (`ice_block`, `icicles`, `snow_heap`, `ice_fishing_hole`) is tagged whole in `_miscModelInstance`; spell water (`_wvGlossMat`, `_wvSheetMat`) carries the tag. Skinned meshes never join the list. NEVER add a per-surface exception: a new water / ice thing wears a liquid sheet or sets `material._ew_liquid = true`, nothing else. Seen on cloud WebGPU: a board with water, ice, lava and poison; Antarctica's ice ground, cliffs, peaks and sea. Token 20261206-liqink-04-cors.
- THE WHOLE STEP (11-12, mondo: "there are these black screen tears now" in the Main Hall; two shots, dashed black bars across the far
  floor, on the same screen rows in both): the ink's depth reads sat a FRACTION of a texel out (Thin on a Retina screen = 1.5 texels =
  the seam between two texels). Depth is read nearest, so on some rows the up read snapped a texel farther than the down read, a flat
  floor no longer cancelled, and the row took the ink wherever the speckle passed the colour gate. Seen here on real WebGPU (SwiftShader,
  2x) with Ink Lines Thin; Medium (2.4 texels) was clean here but leaves only 0.1 texel of slack, which his GPU may not give. Now every
  depth read is on a texel centre, a whole number of texels out, and a width between two whole steps blends the two tests (GLSL `sEdge`,
  TSL `edgeAt`; 9 depth reads, was 5). Colour reads unchanged. Proof /mnt/project-files/hall-ink-tears/. NOT seen: his Mac.
- THE PALETTES (11-22, mondo, on six palette mock-ups in /mnt/project-files/shader-polish-20261122/: "let's just add the vhs tape as an
  option"): the grade's shadow lean + light lean are a pick, `_STYLE_PALETTES` / `_style.palette` (0 Entropy = the default, 1 VHS Tape =
  violet shadows, cool cyan lights). Settings > Video > Palette; `ThreePost.setStyleParam('palette', n)`. Uniforms `uPalSh` / `uPalHi`
  (GLSL, written by `_stylePalSync` in `_styleSync` + `styleDraw`) and `P.st.palSh` / `palHi` (TSL). A new palette = one row in the table +
  one button in ui.js. Seen: Came A Lot on the pmndrs chain, the foyer on the node renderer's WebGL 2 backend. NOT seen: real WebGPU / his
  Mac, the Settings row itself, the party builder stage. The same sheet's other ideas (ink polish, crease lines, Texture Calm, Palette
  Lock, hatching, five more palettes) were NOT picked and not built.
- THE STYLE ON A STAGE (11-12, mondo: "make sure the 2 new shaders (ink and the color grade) are on in the party builder as well.
  The 3d models dont have it"): the party builder / creator / intake / codex stage (three-renderer.js EWCharViewer) is a WebGL
  renderer of its OWN on a see-through canvas, so the board's chain never reached it. `ThreePost.styleDraw(r, scene, cam)` draws its
  frame through the same `_StyleShader`, same settings (the whole stage is a unit: its line takes the Unit Lines width): the scene
  into a 4x MSAA target + depth texture flagged `isXRRenderTarget` (three reads that flag only to tone map + encode in the materials
  as on the canvas), then one quad that styles the un-premultiplied colour and writes it back premultiplied (empty pixels stay empty).
  `_cvFrame` calls it and falls back to the plain draw when it returns false (style Off, or a failure). Off live:
  `window.EW_NO_STAGE_STYLE = true`. Already styled (ThreePost.renderScene): DOOR HQ, the menu room, the team room. Left plain: the
  ID-card photo (`snapshot`), the editor's 96 px prop thumbnails (cached pictures), the UI Maker dock's tile / float-text previews.
  Seen: party builder, classic WebGL (headless). NOT seen: his Mac, the creator's face close-up, a spell preview on the stage.
- THE CARD WAITS (11-12, mondo: "it always loads slow, what is the point of the loading screen before hand if it always loads slow,
  it needs to wait until the game is loaded"): the HQ load card (THE LOAD GATE) dropped early three ways, measured in a browser on
  the foyer. (1) A CLOCK: `HQ_GATE_CAP_MS` was 75 s from the entry, whatever was still arriving. (2) THE STALL ran from the moment
  a file was ASKED for (`AL_STALL_MS` 60 s), so a model waiting its turn in the model queue was written off as dead and the gate
  stopped waiting for it (18 hall models in the run). (3) Even on time, the card dropped the moment the last file landed, so all
  the work AFTER a file lands happened in the open room: the hall beside the foyer built and warmed (568 materials, 134 sheets),
  the instance pass and the static batch rebuilt the props (353 -> 1,439 meshes), the late looks drew piece by piece.
  Now (three-renderer.js `_hqGateTick`): NO CLOCK WHILE IT MOVES (`_hqGateProgress`: the cap counts from the last progress — a
  file landed, a part built a slice, a warm-up moved; `HQ_GATE_HARD_MS` 10 min is the one absolute limit; `_hqStageReady` the
  same for a part, and it no longer warns "gave up" in the middle of a finished part's warm-up); the stall re-arms while
  anything started or landed in the last 60 s (`AL_STALL_MAX_MS` 5 min); LANDED, THEN SETTLED: `H.landed` (every file in, the
  round hall beside the foyer) lets `_hqInstTick` / `_hqLodTick` / `_hqBatchTick` run under the card (the batch's two waits are
  `HQ_BATCH.cardWaitMs` 200 there; the warm-up and the batch take `HQ_CARD_SLICE_MS` 24 a frame while `!H.ready`), and
  `_hqSettled` holds `H.ready` (the card's fade) until: `_alPending() === 0` (the population's rigs too), the instance pass
  tried, the batches live once (`B.lived`; skipped on a door walk, `opts.walk` from map.js), THE WHOLE-SCENE WARM-UP done
  (`_hqWarmWholeNew`: every material in the scene compiled against the frame's lights and every sheet uploaded, the part
  warm-up's own steps through the shared `_hqWarmFake`), no shader building (`_hqShadersBusy`: a WebGL program not linked, a
  node pipeline in flight, the warm's own compile promises), and `HQ_SETTLE_FRAMES` (8) drawn frames + `HQ_SETTLE_MS` in which
  `_hqSettleSig` (geometries, sheets, programs on the card, the late look's held counts) did not change (a walk: 4 frames).
  A room that never rests drops its card after `HQ_SETTLE_CAP_MS` 30 s and 300 frames, with a console line. Every room logs
  `[HQ] <room> landed in N ms and settled in M ms more (...; the steps)`. The card's count (`hq.gate()`) now adds the room
  beside it (THE ROUND JOIN) and reports `landed` / `settle`; map.js's note ends "· setting the room…" while it settles. The
  way back from a fight (no card, `opts.arrive`) settles nothing. Off live: `window.EW_HQ_NO_SETTLE = true`.
  Seen (cloud browser, classic WebGL on llvmpipe, about 1 frame a second, so the seconds are not his): before, the card
  dropped 77 s after the entry, the hall stood 61 s later and the counters kept moving for about 10 s more; after, the card
  dropped once the hall stood and the room had rested, and geometries / sheets / programs / meshes did not move again. A load
  through a door (`_hqGoRoom`) lands and settles too. NOT seen: his Mac / real WebGPU (how many seconds the settle adds there),
  a cold cache on a slow line, the editor's viewport, a terrain zone. Proof /mnt/project-files/loading-wait/.

## THE WHOLE HALL LIT (2026-11-12, mondo in the Main Hall: "the walls further away are not lit until i walk closer") — three-renderer.js `_hqStagePick`
- Cause: THE LAMPS budget (stage §5.2) lit the N point lights nearest the EYE over every room on the stage alike, N = max(lampsLive 12,
  the current room's own). The hall has 13 lamps (centre, 4 desk, 4 floor ring, 4 gallery), the foyer 6: at the hall's entrance the
  foyer's lamps behind you took six places, so the hall's far wall lamps were dark until you walked toward them (from the foyer's
  doorway 5 of the hall's 13 were dark). Not the rig, not the hemisphere, not falloff.
- Fix: (1) the room you stand in lights ALL its own lamps first; (2) the rooms beside it share the rest, nearest first, never fewer
  than `HQ_STAGE_RULES.lampsNb` (4); (3) THE ROUND JOIN (hall + foyer) lights every lamp of both, up to `lampsRound` (32). Every
  stage zone gets (1) + (2). Count: the hall + foyer draw 19 point lights (was 13 / 12); other zones at most own + 4.
- Seen: cloud browser (node renderer on WebGL 2), standing in the foyer's doorway and at the hall's centre. NOT seen: his Mac / real
  WebGPU, the frame cost of the six extra lamps there. Proof /mnt/project-files/main-hall-far-walls/.

## THE STALE LIGHT LIST (2026-11-12, mondo: CONTINUE into the Main Hall, "after the load screen loads its just a black screen") — three-renderer.js
- His console: `a draw failed and was skipped (Render Pipeline / RenderPipeline: can't access property "map", lightData is undefined)`,
  stack NodeMaterialObserver.equals < needsRefresh < _renderBundle. Real WebGPU only (the render bundles are WebGPU-only).
- **Cause**: three's observer keeps, per render object, one record per light that casts a shadow (or a spot with a sheet), taken at
  the object's first draw; `equals` walks the frame's CURRENT list over it with no length check. A bundle REPLAY never asks
  three for the render objects again, so a shadow light that joined the list after a non-static group was recorded read past the
  record and threw. The throw skipped the WHOLE frame; `r._ew_lights` (what `_ewBunTick`'s lamp signature reads) is noted at the
  frame's first real draw, which never came, so the tick never saw the lamps move and never re-recorded: black for good.
  Not the save (PR #1219) itself; any arrival where the light list grows after the first recording could hit it.
- **Fix**: (1) the `needsRefresh` wrapper (THE LATE SHEETS) catches the throw, takes the record again from the frame's lights,
  returns FULL and flags the object's group (`_ew_bunFree`) to re-record next tick; count in `_ewBun.staleLights`.
  (2) `_ewRigTick`: a rig that grew bumps `_ewBun.epoch`, so every group re-records in that same frame.
- A throw anywhere in a frame's bundle replay blacks the frame: keep new replay-time hooks inside a try.

## THE MATERIAL RUNS + THE SKINNED PICK (2026-11-13, mondo's Atlantis fight at 4.7 fps on the Mac)
- **Report**: F3 readout, WebGPU: 3750 draws, "3415 room hq_piece (outside its bundle)", "Pick (raycasts) 164/s · 819 ms/s", CPU 209 ms.
  It was the new Atlantis board (PR #1246), not the Training Room: its sea life is the trigger, any room with ocean pack swimmers had it.
- **Cause 1 (draws)**: the ocean pack FBX files hand meshes whose triangles switch material back and forth (clownfish: 890 triangles,
  185 runs, 3 materials). three draws each run as one draw. The bundles replay them (not counted), but the unit ink / pixel mask pass
  (three-post.js, a side render: bundles off, room props wear `_ew_pixelate`) drew every run again classic: 2323 + 1179 draws a frame.
  Fix: `_ewGroupRuns(root)` at load (`_loadMiscModel` incl. the `_ewRig.src` moving copy, `_loadUnitGLB`): index rewritten once so each
  material is ONE run. Same triangles and materials. Off: `window.EW_NO_GROUP_RUNS` before the file loads.
- **Cause 2 (picks)**: three's `SkinnedMesh.raycast` keeps the sphere of the first pose (a shark's: 57 m) and skins every triangle
  corner per ray: 27-56 ms for one ray through a unit, 1-4 ms per fish. The hover pick (`screenToUnit`) asks every unit per mouse
  move, the wall-fade rays every swimmer near their line. Fix in `_bvhInstall`: THE SKINNED PICK, (1) a box round each bone's
  bind-pose vertex sphere as the bones stand now rejects a ray, (2) else the triangles are tested against skinned points computed in
  one typed-array pass, kept while no bone moves. Same hits as three (198 rays over units + swimmers: 0 mismatches in distance, face,
  point, uv, normal). Off: `window.EW_NO_SKIN_PICK`. Lens Pick line now shows "skinned N/s past their pose box, M/s tested".
- **Measured** (sandbox, SwiftShader WebGPU, Atlantis 4v4): draws 3657 -> 316, outside-bundle 3499 -> 166; 198 skinned rays
  1163 ms -> 22 ms; hover pick 8.2 -> 1.2 ms per mouse move. Proof: /mnt/project-files/perf-atlantis-20261113/.
- Not done: the mask pass still walks the room classic (166 draws); 20 point lights untouched; real Mac FPS not measured here.

## THE CHUNKS + THE ONE MATRIX WALK (2026-11-13, mondo in the 144-plot Disaster City on the Mac, WebGPU: 12 fps, "3.29M" triangles in 13 terrain draws; "we have the plots already, why not just make those the chunks or like a group of them")
three-renderer.js + data.js HQ_ENGINE_RULES (`chunkM: 42, chunkMinSpanM: 200, chunkPadM: 15, fenceFarM: 120, instFarM: 260, instSmallM: 1.7, instSmallFarM: 100`).
- **What the readout meant**: the six heaviest "hq_part terrain" draws (913K, 751K ...) were the STAIRS PACK fences. `_spBuildRailings`
  made ONE mesh per fence kind and role for the whole room: twelve meshes, 4.27M triangles (non-indexed), in the shell's render bundle
  (replayed unculled) and, wearing `_ew_pixelate`, drawn again by the model mask (the lens's "extra" pass). The instance pass cut its
  copies per 64 m cell (989 batches, 4.4M triangles: a 5,201-triangle Meshy prop x 315, the lamps x 288 ...) but all of it sat in ONE
  bundle, so no cell was ever culled. Measured headless: 10.6M triangles a frame from the spawn, 20,700 objects in the scene.
- **THE CHUNKS** (`_hqChunkBig`: the live walk's own room, at least chunkMinSpanM across; never the battle's room, a scratch build, a
  stage neighbour): a fence run goes to its PLOT's mesh (`_spFlush(..., grpOf)`), each plot a group under `H.chunks.root` (`hq_chunks`,
  beside the shell group in the part's root); the instance pass's cells are groups (`I.cells`, `hq_inst_cell`), and a placed prop
  whose whole sphere is under instSmallM (`_hqChunkSmall`: measured per placement, so a lamp's small parts stay with its pole) sits
  in a cell of its own kind (`|s`). Every such group is its own bundle target (`_ewBunTargets`) and is listed in `H.ckList`.
  `_hqChunkTick` (each frame, after the camera, before the draw; every renderer): a group whose sphere + chunkPadM is off the camera,
  or further than its far (fences fenceFarM, cells instFarM, small cells instSmallFarM), reads `visible = false`: not in the picture,
  the shadow map or the mask. `_ewBunTick` skips a group that is out (`_ew_ckOut`) without releasing it: its recording waits, no
  re-record when it comes back. `_ewBunWalk` no longer hashes a piece THE STATIC BATCH holds (only that it is held).
- **Nothing is removed**: `_hqChunkHome` (the hand-over to a fight, the crossing, the leave) puts every fence back in the shell group
  and shows every group; the instance pass is dropped as before. Off live: `window.EW_HQ_NO_CHUNK_CULL = true` (all drawn).
- **THE ONE MATRIX WALK**: the walk frame runs `scene.updateMatrixWorld()` once and holds `matrixWorldAutoUpdate` false for its
  renders (mirrors, the mask's two, the shadow map, the picture: four walks of 20,700 objects a frame before). Off:
  `window.EW_HQ_MW_EVERY_RENDER = true`.
- **Lens**: new line `Chunks: fence plots a/b drawn · prop cells c/d drawn`.
- **Not done**: the ground (256 tiles, 670K triangles) and the buildings stay in the shell bundle, drawn whole; the dense Meshy props
  have no LOD files (`optimize-assets --lod` would give the LOD tick levels to draw); the fence pack pieces are ~500 triangles a metre.

## THE FINDS FREEZE (2026-11-13, mondo: "story mode isnt loading anymore ... the loading screen just stayed forever and the browser slowed down")
- **Cause.** Not the loading itself. The background finds warm (map.js `_hqScheduleFindsWarm` -> data.js `hqFindsWarm`) builds
  every tape room's finds once the survey worker lands its floor plan. `hqFindSpot` walked the room in half-metre steps and each
  step read every prop / wall / tree of the room, with the walker's reach flood on top, all on the page. On the new 504 m
  Disaster City (PR #1258: a million steps, ~1600 props, ~1100 features) that was one task of 4.5 MINUTES in the cloud browser
  (measured: one 269 800 ms frame gap in the foyer; the build before #1258 had gaps of 5-9 s from the older big rooms).
  It hit a brand-new profile in the foyer too, because the survey warms every room in the background.
- **Fix (data.js + map.js).** (1) THE FINDS OFF THE PAGE: `hqTerrainWorkerServe` places the room's finds on the record it just
  compiled and posts them with it; the page takes them with `hqFindsAdopt(roomId, rows, gen)` (`hqFindsGen()` guards a
  `hqFindsDrop()` in between). The finds warm then finds the room already built. (2) THE FIND GRID (`hqFindGrid`): rooms with
  more than 48 blockers file them in 4 m cells, a step reads its own cell. (3) THE FAR POINTS FIRST (`hqFindOrder`): points
  are read farthest-first in quarter-metre rings and the walk stops 1.25 m inside the first free one.
- **Same results.** `hqBuildFinds` output for the 90 other find rooms is byte-identical before / after; the worker path gives
  the same rows as the direct path. City finds in Node: over 10 min -> 6.9 s (what is left is the reach flood, now in the worker).
- **Rule for big rooms.** Anything that walks a whole terrain room per point (finds, reach, nav) must run in the survey worker
  or be budgeted across frames. No worker (EW_HQ_NO_SURVEY, file://) = the finds still build on the page after the room's own entry.

## THE PROP CHUNKS + THE MASK'S OWN BUNDLES + THE STILL CHUNKS + THE LOD LEVELS (2026-11-14, Disaster City perf)
mondo's Mac lens in `site_prebuilt_downtown_streets`: 6.8 FPS, CPU 140.8 ms (submit 100.8), 3748 draws, "2996 site props
(outside its bundle)", extra pass 1958 draws / 4.05M tris, props 3165 calls / 4.55M tris, check 13.2 ms.
- **THE PROP CHUNKS (three-renderer.js, after `_hqChunkStats`).** In a chunked room (`_hqChunkBig`) every prop placement under
  `H.propGroup` moves into a chunk group (`_hqPropChunkSweep`, every 1.5 s or on a child-count change): props inside a closed
  hollow building (`H.terrain.texb` hollow, inset `roomInsetM`) go in that building's room group (`'b|<bld>'`, drawn within
  `roomFarM` 40 m, glass is opaque so they only show through open doorways); the rest go in the 42 m plot chunks
  (`ci,cj`, `|s` for small ones = `instSmallFarM`, else `propFarM` 260). The chunk walk culls them like the shell fences.
  Placements holding a light stay put. Instance cells key the same way (`b|` cells). `_hqPropChunkHome` puts everything back
  (hand-over, leave). Static batch: merged meshes are hosted IN their chunk (`_hqBatchHost`), chunk visibility is not a "change".
  Render bundles: one bundle per chunk group (`_ewBunTargets`). Off: `window.EW_HQ_NO_PROP_CHUNKS` (then re-enter).
  Rules: data.js HQ_ENGINE_RULES `propFarM`, `roomFarM`, `roomInsetM`.
- **THE MASK'S OWN BUNDLES (three-post.js static mask + three-renderer.js `_ewBunSetup`).** The model pixel mask (layer 8,
  half res) drew every static prop classic, one by one (the lens "extra" pass). It now renders with its own camera clone
  (`_maskCamS`) and `_renderer._ew_maskBun`, so chunk groups record their own mask bundles. Off: `window.EW_MASK_NO_BUNDLES`.
- **THE STILL CHUNKS.** An out chunk (off camera / past its far) also gets `matrixWorldAutoUpdate = false`, so three's per-frame
  matrix walk skips it (~35K objects in the city). Its matrices are refreshed as it leaves and on any frame something was added
  to the scene (`_ewAddCount`, a counter on Object3D.add). Collision snaps compose local matrices (`_mcSnap`), so unaffected.
  Off: `window.EW_HQ_CHUNK_MW_ALWAYS`.
- **THE LOD LEVELS shipped.** The LOD path (`_lodUrls`, `_hqLodTick`) had never run: no `.lodN.glb` was in ASSET_MANIFEST.json.
  Baked (meshopt simplify, same mesh names/order) and uploaded lod1/lod2 for the heaviest city repeats: city bench, traffic
  cone, police barricade, folding chair, hydrant, utility box, potted plant, palm, cup, cardboard boxes, sandbags, popcorn cart,
  ambulance, candle, piano, football, missile, conveyor (30 files, new-folder paths). Off: `window.EW_NO_LOD`.
- **Sandbox numbers (spawn camera, same view).** Mask static 852 draws / 3.14M tris -> 50-169 / ~0.2M; extra pass 854 / 3.18M
  -> 171 / 233K; props outside bundle 2475 -> 54; prop plots 32/240 drawn, rooms 0/88 drawn. The cloud shell draws classic
  (sandbox artefact), so compare counts, not FPS. Left: the bundle check cost (the shell walks ~10K children a frame), pixel
  ratio 2 on his Mac (Settings Render Scale exists; default untouched), one WebGPU "Texture with '' label" submit error.
## THE SEAT GRID (2026-11-14, Disaster City: card held 5+ min, then ~1 FPS)
- **Cause.** `_hqSeatTabletops` (THE TABLETOP SEAT) cast one ray per tabletop prop against the WHOLE prop group + shell
  (`intersectObject(root, true)`, ~35,000 meshes in the city, ~9-25 ms a ray) and `_hqSeatLater` re-runs it after every model
  that lands. One city load in the cloud browser: 17,332 seat rays, 193 s of main thread. The interiors passes added the tabletops.
  The lens "Pick (raycasts) ~105/s · ~950 ms/s · 25K plain" on his Mac was this.
- **Fix (three-renderer.js `_hqSeatGrid`).** Once per pass every mesh the whole walk would test (same roots, same layer test) is
  filed in 4 m cells by its world sphere (spheres over 24 m go in a short always-tested list); each tabletop ray tests its own
  cell + that list. Checked in the city: 900 rays, 0 differing hits, 22,986 ms -> 640 ms (+87 ms to build the grid).
  Off: `window.EW_HQ_SEAT_WHOLE = true`.
- The loading card's own big draw count (16,700 calls behind the card) is the settle warm-up drawing everything once on purpose.
- PR #1377 (prop chunks, mask bundles, still chunks, LOD rows) was rolled back in PR #1379 while this was found; it comes back
  after a clean city load.
- 11-14 10:10: mondo's F3 after #1381 loaded fine (5.5 FPS, picks 0/s); the #1377 pass is back (re-land of the rollback).

## THE LAMP'S REACH (2026-11-14, Disaster City shadows)
- After PR #1382 his Mac lens showed shadow 824 of 894 draws. The cloud browser (city, spawn): one drawn frame = the scene,
  two mask passes, the sun's map and the nearest lamp's six sides (the hero lamp, `_hqHeroGate`: a `lava_lamp` prop's point
  light, reach 3.5 m). Each side walked the WHOLE scene (~120,000 `_projectObject` visits a frame) and drew the unculled
  pieces past its far plane.
- **Fix (`_ewBunSetup`, three-renderer.js).** A render wrapper flags a shadow pass through a perspective camera (`_ew_reach`:
  camera position + far). Inside it a chunk (`_ew_ckSph`) past the reach is skipped whole, and a room's shell (`_ew_bunName`
  "... shell", >256 children) walks only children filed in 8 m cells the reach touches (`_ew_reachIdx`, built once, rebuilt
  when the child count changes; pieces over 32 m always walked). Measured: lamp-side visits 120K -> 18K a frame, lamp draws
  -24% (only pieces past the far plane), screenshots on/off differ less than two frames of the same setting.
  Off: `window.EW_SHADOW_REACH_OFF = true`.
- Sandbox share of the draw step before this: sun map ~40%, lamp sides ~17%, masks ~6%. The sun map is next.
- 11-14 ~11:00: #1383 turned the city black (every frame threw `can't access property "test" of undefined` in three's
  `_projectObject`): the new render wrapper was `var ro = r.render` inside `_ewBunSetup`, which already had `var ro =
  r._renderObjects` for the opaque-list hook; one var slot, so the hook called render(list). Rolled back (#1384), renamed
  `rReach`, re-landed after a clean load + drawn frame in the cloud browser (no frame errors). RULE: a new hook inside
  `_ewBunSetup` gets a name grep-checked against the whole function.

## THE BARE STACK + THE GROUND MERGES (2026-11-16, the walk's mesh count: the squares)

Where the walk stood (mondo's F3s 11-16 04:36-04:38, Firefox / M1 / WebGPU): 40-43 FPS at 1,900-2,100 replayed meshes;
squares ~1,220-1,330 of them: alone see-through / cut-out ~280, alone no sheet lit ~247, alone node terrain ~200-240, stacked
~180, one paint ~120, alone many looks ~85. (The fight: 66-71 FPS.) mondo: "do 2 first" (the mesh count before the joined rooms).
- THE BARE STACK (`_hqStackBareOk`, `_hqStkBare`, `_hqStackOf`'s fallback; `_ewNodeStack` with `D.bare`): a plain opaque Phong
  / Lambert part with NO map of any kind joins a stack with no layers: its colour rides in the points (the one paint's way),
  its glow x strength in `ewSk` (the sheet stack's way), and the merged mesh wears the look with no glow of its own; the dress
  sets `emissiveNode = ewSk.rgb` and reads no texture. So parts that differed only by colour or glow (lamp glass, lit
  windows, neon, trims) are one look per square. WebGPU only (`_hqStackOff`). Also serves the fight's merge. Off:
  `window.EW_HQ_NO_BARE_STACK` before the room. Lens: "stacked (no sheet) N".
- THE GROUND MERGES (`_hqBatchPieceOk(o, ter)`, `c.ter`): in a big room's shell a ground tile (`_ew_hqTerrain`, one look for
  all 320) is a normal merge candidate: the tiles of a 96 m square become one mesh on the ground's OWN look (key
  'ground|...', never the paint or a stack: `_hqBatchVcOk` now refuses any `_ewNode` look, whose copy would lose its dress).
  The ground's look reads each point's WORLD place and world normal and the tile's painted weights, which the merge carries.
  Off: `window.EW_HQ_NO_GROUND_MERGE` before the room. Lens: "ground, merged N".
- PROOF, the ground (WebGL on llvmpipe, `playtest_city.js`, the street at the spawn, merge on vs `--flags=EW_HQ_NO_GROUND_MERGE`,
  two sessions): 320 tiles -> 63 merged meshes, 0 singles, 0 errors; the road region differs in 9 of 46,000 pixels (over
  8/255), the pavement where no shadow or car crosses the same; the rest of the picture's difference is a passing van, the
  sun's shadows and the walker's pose. (A view over the bay is useless for this: the water moves.)
- PROOF, WebGPU (cloud, SwiftShader, counts only; HEAD on ca62f59 + this change; the merge still building when read:
  "build 3572->485", it was 8,376->1,569 at that stage on 11-15): in view "ground, merged 38 · stacked (no sheet) 29 ·
  alone: no sheet 3" (no "alone: no sheet, lit" line left), 0 frame errors, no pipeline or shader error in the log. The
  bare stack's PICTURE is not proven in the cloud (WebGPU renders black there): it is the part's own Phong / Lambert
  shading with the colour and the glow read from the points, both ways already proven (THE ONE PAINT, THE SHEET STACK).
  mondo's eyes on lit windows / lamps / neon are the check; `EW_HQ_NO_BARE_STACK` isolates it.
- WHAT IS LEFT in the squares after this: see-through / cut-out ~280 (signs with a clear ground: one canvas each; panes),
  many looks ~85-150 (several looks on one mesh: split by look, then merge), stacked ~180, one paint. Then instance cells
  (~250-360), shell rest (294), prop plots (~90).

## THE PARKED ROOM (2026-11-16, a fight no longer ends the walk: nothing is rebuilt either way)

mondo: "why does a fight rebuild everything? its supposed to be a seamless transition ... make it seamless. stop the pointless
rebuilds." His last F3 just back from a fight: 3.8 FPS, the room drawn while "build 3495->756".
What it was: `_hqLeave({handover})` handed every merged piece back and gave the room's groups to the fight, which kept what
stood near the board and DISPOSED the rest (~2,100 of ~16,600 pieces); the way back was a plain `_hqEnter`: every builder,
then the whole merge.
What it is now (three-renderer.js, big rooms = `_hqChunkBig`, the room READY, no stage; every other room keeps the old path):
- LEAVE: `_hqParkOk` -> `_hqLeave` skips the chunk home, the batch drop, the LOD / instance / portal resets, the mirrors'
  dispose and the scene's disposal, and `_hqParkStash` keeps the record: `_hqParked = { H, roomId, hfog, ao, mats }`. The
  walk's scene, merged squares, chunks, instance pass, doors: all as they stand, undrawn. Log: "[HQ] left (the room PARKED ...".
- THE FIGHT: `_hqBuildRoomInBattle` finds no stash and a parked room of its id: `_hqParkHand` gives it three empty groups (+
  copies of the sky / landmarks), `_hqParkFill(hand, farOf)` fills them with COPIES (`_hqParkClone`) of the pieces inside the
  fight's radius, read where the walk keeps them (`_hqParkPieces`: shell children + fence plots' children, doors, placements
  in their prop chunks). A copy shares geometry and looks, carries the piece's own `_ew_` flags and none of the walk's
  bookkeeping (`_HQ_PARK_SKIP`), shows a piece the merge or the instance pass hides, takes a rig-held lamp's own layers, never
  a LOD level; it is marked `_ew_parkClone` and `_disposeR` / the hand-over's dispose free nothing it wears. `take()` then
  runs as on a hand-over. A floor the fight digs is cloned first (`_fieldDeformMesh`, `_ew_parkOwnGeo`). The looks the fight
  changes (fog off on glows, `_ew_hzNear`) are listed (`P.mats`) and put back at the resume. Log: "... radius 28/48 m ·
  parked (N copies, M left in the walk)".
- THE WAY BACK: `_hqEnter` with `from: 'return'` into the parked room -> `_hqResume`: the record is `_hq` again, its per-entry
  state reset (opts, keys, camera boom as an entry lays it, arrive, a fresh gate, `ready` false until the people's files
  are in; `_resumed` skips the settle), the air and the look restored, the canvas laid in the host, the PEOPLE placed again
  (the fight carried their bodies: every char cleared as a stage part clears its own, residents' bodies forgotten, then
  `_hqSpawnPopulation`, `_hqRideArm`, `_hqRefreshLamps`), input bound, the loop set. No builder, no merge. Log: "[HQ]
  resumed <room> (parked N s; the fight had M copies) — nothing built, nothing merged".
- NOBODY CAME BACK: `_hqEnter` into another room / not a return / the switch on -> `_hqParkDrop` tears the parked room down
  as a left room. A resume that throws falls back to the full build. (deactivate does NOT drop it: map.js puts the board
  away just before the way back's enter.) Known: a player who leaves a fight for the menu keeps the parked room in memory
  until the next room entry.
- Off: `window.EW_HQ_NO_PARK = true` (the old hand-over, the old way back).
- EVERY ROOM (same day, mondo: "why not small rooms too? the fix needs to be game wide"): `_hqParkOk` no longer asks for a big
  room. A copy of a mirror's target wears the target's own look (`_ew_reflectOld`); a fading ceiling's looks are the copy's
  own (`_fieldCeilRegister` clones them; `_ew_parkOwnMat`, disposed with the copy); the resume files the door gun and the pair
  from the entry's opts (capture choices, strike gate, wedges; standing doors stay). Proof, same probe on a small indoor room
  (`node playtest_handover.js site_prebuilt_lodge_halls`): the fight drawn from 240 copies, back in 3.1 s, 786 -> 787 meshes,
  25 merged meshes before and after, the hall's walls and floor as before, 0 errors.
  THE ONE EXCEPTION: a room with joined neighbours (`H.stage`: the HQ wings, the plot dungeons) keeps the old hand-over.
  Their copies are written (`_hqParkPieces` reads each attached part through its part root, as `_hqStageFlatten` laid them;
  `_hqStageLeave` is skipped on a park) but NOT proven: no probe can start a fight there (`_hqEncounterRoomOkNow` refuses the
  HQ's own rooms; the Training Room's strike never fired). `window.EW_HQ_PARK_STAGE = true` tries it. NEXT: prove it on a
  plot dungeon fight or the first quest's Training Room fight, then drop the exception.
- mondo 11-16 04:07, first word on his Mac (WebGPU): "the transition into battle and out of battle is a lot smoother", but
  "overall its less fps": his F3 after a fight read 26.2 FPS with "tick: doors + residents + scene 15.6" ms (it is 1.3).
  Cause: `_hqResume` cleared `H.nav` with the people (copied from the stage's re-peopling), so `_hqTickResidents` ->
  `_hqNavBuild(HQ_NAV_BUDGET_MS)` built the city's whole walk map again after every fight, a budget of ms every frame until
  done. The walk map is the room's: it stays now. RULE for a resume: reset what holds a PERSON (chars, rounds, residents'
  bodies), never what is the ROOM's (nav, colliders, terrain, finds).
  His quick way to test a return: stand on a hidden square and ESCAPE (one unit in the party makes it easy).
  Same PR: `_hqResStart` on a resumed room keeps each resident's laid-out day (`tl`) when the day is the same (it laid every
  timeline again). Probe after the fix (city, parked path, `playtest_handover.js` now prints skinned + chars): 70 skinned
  meshes / 10 chars before the fight, 70 / 10 after: no body is left behind or doubled; 4,397 -> 4,384 merged meshes, 0 errors.
  A probe run whose room is not READY at the strike takes the OLD path on purpose (`_hqParkOk` wants `H.ready`).
- mondo 11-16 04:36-04:38, five F3s through one fight: walk 40.4 FPS -> THE FIGHT 66.3 and 71.3 FPS (it was 23.4 on 11-15;
  1,350 meshes, "the fight's room live 603->36") -> just back 25.2 FPS, "tick: doors + residents + scene 16.8" again -> a
  little later 43.5 FPS, that row 1.5. So keeping `H.nav` in `_hqResume` (#1739) was NOT the whole fix: the rounds' start-up
  (called by `_hqSpawnPopulation`, the line after `_hqResStart`) calls `_hqNavStart()` unconditionally and made a new, empty
  lattice. It now keeps the one a resumed room has. Cloud profile of the first 20 s back (`playtest_handover.js --profile`):
  `_hqResume` 0.27 s where the old path's `_hqEnter` is 20 s (`_hqBuildTerrain` 17.8 s of it); the cloud cannot show the nav
  row gone (its city never finishes the lattice before the fight), so his next F3 just after a fight is the proof.
  Probe: give a big room `--wait=480000`, else it strikes before READY and takes the old path.
PROOF (cloud browser, WebGL on llvmpipe through probe-fast.js, the new repo tool `node playtest_handover.js`; HEAD on 84580c2 +
this change): Disaster City, a strike 3.5 m from the spawn, the fight drawn (the street, palms, cars from copies: 2,513),
the enemy's hp set to 0 + `checkWin()`, BACK TO THE ROOM pressed. Before the fight: 43,095 meshes, 4,099 merged meshes, 49
squares. After the way back: 43,117 / 4,099 / 49: the SAME merge, never rebuilt; the picture is the lit city with the walker
in it; 0 page errors, 0 frame errors. From the button to the room ready: **9.4 s parked vs 66.2 s on the old path**
(`--flags=EW_HQ_NO_PARK`, same probe; software rendering, so his Mac will be far quicker on both).
A probe trap: a strike placed 3 m EAST of the spawn lands the walker in a doorway and the camera inside the wall (a black
picture on BOTH paths): strike 3.5 m in +z.
NOT PROVEN YET on his machine: WebGPU (the bundles re-record once on the first frame back), a second fight right after the
first, the residents' bodies after a resume, a fight whose props were still loading. STILL OPEN from below: the fight's
may-fade props, the 320 ground tiles, the 2,300 recorded holders ("bundle check 7.3").

## THE HAND-OVER'S THREE FREEZES (2026-11-16: the last picture, the field survey, the way back merges first)

mondo after #1547: the fight 23.4 -> 34.0 FPS (2,608 -> 1,158 meshes, "the fight's room live 450->24"), but "going into
and coming out of a fight is still really bad, frame rate drops to zero. Please fix the handover". His F3 a moment after
coming back: **1.5 FPS, 56,355 draw calls, 30,624 meshes, no Static batch line, no instance pass, no squares.**
Still open in the fight's own frame: "bundle check 7.3" (2,300 recorded groups), "mask: projection walk 4.4" (15K visits),
"rest of the frame 7.9", picks 309/s = 193 ms/s (840 plain meshes raycast), may-fade props 519 meshes in 1,378 groups.
What froze, and the fix (three-renderer.js):
1. GOING IN, the last picture (cloud profile of a strike: `_hqLeave -> _hqDissolveStart -> _hqRenderOnce` the longest step):
   the dissolve draws the room once more for its picture, AFTER `_hqChunkHome` + `_hqBatchDropAll`, so that draw was the whole
   city piece by piece (one ~600 ms frame on his Mac). `_hqLeave` now takes the picture first (same camera, the room still
   merged), then hands the pieces back.
2. GOING IN, the field survey: `hqFieldFrame -> hqFieldLattice -> hqFieldTerrainInfo` reads the room's whole lattice at the
   first strike of a session (cloud: 3.8 s; kept on the room after). `_hqGateTick` makes it behind the card for a terrain
   room, just before READY. Off: `window.EW_HQ_NO_FIELD_WARM`. (Costs that time once under the first loading card.)
3. COMING BACK: the way back draws the room from its first frame with no card, but the instance pass, prop chunks, LOD and
   the merge waited for `H.landed` (every file in). On an entry with `onFirstFrame` (the way back only) they now run from
   the first tick (`_hqPassOk`), and in a big room nothing is drawn and the debrief's picture is not faded until the first
   merge is live (`_hqBackHold`, at most HQ_BACK_HOLD_MS 5 s; the merge takes `HQ_BATCH.holdSliceMs` 220 ms a tick while
   nothing is drawn). This CHANGES his 10-25 "NO HELD FRAME": the debrief's picture stays ~2 s longer, in place of 10+ s at
   1-12 FPS; told him. Off: `window.EW_HQ_BACK_NO_HOLD` (draw from the first frame), `window.EW_HQ_BACK_OLD` (all as before).
Cloud (WebGPU on SwiftShader, a strike at the city's spawn, CPU profile; HEAD on 36cd5fd + this change): `_hqLeave` 34.5 s ->
0.32 s, the dissolve's draw 34.4 s -> 0.23 s, the field survey (3.8 s) gone from the strike (`room._fieldTerrainBy` made
under the card), the fight starts ("kept 2116 · culled 14443"), 0 page errors. THE WAY BACK WAS NOT PROVEN: the fight was
ended from the probe (`u.hp = 0; checkWin()`, then `#encReturnBtn`.click()) and the cloud browser was killed for memory while
the city was built again (the container's limit; it says nothing about the change). His Mac is the first real run of 3.
Other rows of the strike's profile, not touched: `_hqSeatTabletops` 1 s, the fight's first frames (2,300 new recordings).
11-16 02:57, his F3 just back with #1563: 3.8 FPS, the room DRAWN with "build 3495->756" and "tick: static batch 24.0": the
hold never held. The way back is READY at once (its gate does not wait for the merge) and `_hqBackHold` returned false on
`H.ready`; its 5 s were also counted from `H.t0`, before the builders ran. Fixed: the hold no longer reads `H.ready`, counts
6 s from its own first tick (`H._holdT0`). mondo, same message: "make it seamless. stop the pointless rebuilds".
STILL THE REAL FIX: THE PARKED CITY (see below, item 1): the fight should take the walk's groups whole (merged, chunked)
under one holder and give them back, so neither direction builds or merges anything.

## THE FIELD MERGE + THE FIRST MERGE IS FAST + THE FIGHT'S ONE MATRIX WALK (2026-11-16, fights in the city)

mondo: "going into a fight and the return from a fight are both terrible. I don't understand bc it's the same room. does all
of the optimization we have done just randomly turn off from fights?? fix all of it" and "why does a fight rebuild
everything? its supposed to be a seamless transition."
**The honest answer, for whoever reads this next: yes.** A fight is a different scene. `_hqLeave({handover})` hands every
merged piece back (`_hqChunkHome`, `_hqBatchDropAll`), `_hqBuildRoomInBattle` takes only what stands within keepM 28 m /
keepFarM 48 m of the board, hangs each kept piece in a holder of its own (`hq_piece`, one recording each: his "2262 groups")
and DISPOSES the rest (city: kept ~2,100, culled ~14,500). The way back is a plain `_hqEnter`: every builder runs again and
the room merges again. Nothing of the walk's merging reached the fight, and nothing survives it.
What this PR does (three-renderer.js):
- THE FIELD MERGE (`_fieldBatchTick`, `_fieldBatchDrop`, called beside `_fieldInstTick`): the static batch runs on the
  fight's room (the record of the fight's instance pass, `R.field`), with the one paint and the sheet stacks (`B.vc` and
  `_hqStackPrep` take `R.field`), on every piece that can never fade: the fade's own list (`_occFieldBuild`) marks each
  root it may ghost, each wall side, the ceiling and the sky holder `_ew_noBatch` (a new off flag). Merged meshes hang in one
  group `hq_field_batch` (`_hqBatchHost`: `root._ew_fbHost`), one recording. Dropped with the fight's instance pass.
  Off: `window.EW_FIELD_NO_BATCH`. Lens in a fight: "Static batch: the fight's room ...", kinds "fight: merged / may fade
  (own piece) / never fades, not merged / instances".
  Cloud fight at the city's spawn (`_hqEncounterFire`, counts): "the fight's room live 346 -> 31", 0 frame errors, 0 batch
  warnings. What the fight still draws one by one there (1,367 visible meshes): may-fade props 550, the ground's tiles 320
  (`_ew_hqTerrain`: ALL of the city's ground stands in a fight, farOf() never drops it), outer 58, alone 59.
- THE FIRST MERGE IS FAST (`_hqBatchTick`, `firstRun`): until a room's first shell + prop merge has gone live, the merge
  takes `HQ_BATCH.firstSliceMs` 28 ms a frame and waits as behind the card (200 ms). The way back has no card, so its merge
  ran at 3 ms a frame after two 1.5 s waits: his "12.4 FPS for 30 s". Off: `window.EW_HQ_BATCH_FIRST_SLOW`.
- THE FIGHT'S ONE MATRIX WALK (`_renderFrameBody`): one `_hqStillSceneWalk(scene)` then `matrixWorldAutoUpdate` false for
  the battle frame's renders, as the walk's frame since 11-13 (his fight F3: "mask: setup + lights + sort 8.0 · scene:
  setup 3.5" = two walks of the scene; the cloud profile's top JS rows in a fight are updateMatrix / updateMatrixWorld).
  Not for the split-screen panes. Off: `window.EW_BATTLE_MW_EVERY_RENDER`.
NOT DONE, in order (this is the real "seamless"):
1. THE PARKED CITY: do not dispose what the fight leaves; park it, and on the way back hand everything to the walk instead
   of building (the walk's record H must survive the fight: doors, counters, colliders, terrain, tickers; plates are
   stripped from kept pieces at the hand-over and must come back). Until then the way back still runs every builder.
2. The fight's may-fade props (most of what is left): merge them too and hand a root back the moment the fade's candidate
   list (`_occFieldCandidates`) names it.
3. The ground in a fight: 320 tiles stand; drop the ones past keepFarM or merge them per square.
4. Empty holders are still recorded groups (2,000+): leave a holder whose pieces are all held out of `_ewBunFieldTargets`.
5. The switch itself (profile of a cloud strike: `_hqTExactTop` 1.8 s, raycasts ~4 s of three's plain intersect, texture
   writes): not measured on his Mac yet.

## THE SHELL KEEPS ITS RECORDING (2026-11-15, the shell's rests answered)

mondo's three F3s of one session (23:48-23:50 UTC), after the lens could say why:
1. A FIGHT in the city: 23.4 FPS, frame 42.8 ms, CPU 31.4. "bundles 2262 groups, 2608 meshes", "mask: setup + lights + sort
   8.0", "scene: setup + lights + sort 3.5", "mask: projection walk 3.3" (15K visits), "rest of the frame 9.2", picks 234/s
   (42.9 ms/s), shader builds 3.8/s. NOT WORKED ON YET: the fight needs its own pass (2,262 recorded groups for 2,608 meshes;
   what the mask's first render pays; the 9.2 ms outside every span).
2. The walk right after the fight: 12.4 FPS for ~30 s. "Static batch ... build 6252->1265", "1086 terrain: alone in its look
   / not yet merged", shell released, 2,126 draw calls. This is the known "the way back rebuilds the whole city" (the
   hand-back disposes and re-merges everything). NOT WORKED ON YET: a hand-back that parks what the fight left.
3. Thirty seconds later, steady: 37.8 FPS, 26.3 ms at 2,799 meshes (price line: 25.9).
- The shell's tree changes by cause, steady: "tree 17 [merge 0, movers 10, shown/hidden 5, other 2], rests 2". So the rests
  come from MOVERS (a still-walk piece starts or stops: `_ew_bunOutA` on / off = a tree change each way; "21 moving" of
  12,874) and pieces shown / hidden, not from the merge. (The lens counted a merge-held piece as "hidden" because the
  bundle tick runs inside the draw, where a held piece reads hidden; fixed here: held pieces count as "merge".)
- Fix (`_ewBunTick`): a walk room's still group with over 1,000 children (the big room's shell) is released only at 24 tree
  re-records in 2 s (about every third frame), not 5. Below that it re-records each time: one walk of its children per
  change in place of that walk in every pass of every frame for 5 s. Other groups keep 5. Off: `window.EW_BUN_REST_AT_5`.
  Not run in a browser (a threshold; `node --check`).
- NEXT for the drops: THE SHELL'S SHORT WALK (three still visits the shell's ~10,000 hidden children on every record frame
  and in the lamp / mask passes: hand it only the children the merge does not hold, e.g. by lending `children` for the
  call, list re-made on a batch install / break); the rooms chunks that flip ("rooms b|dc:P03-06-B1 tree 36 [other 36],
  rests 7": same count hidden and shown = an LOD or a prop pair swapping at a threshold); then 1 and 2 above.

## THE SHELL'S RESTS (2026-11-15, OPEN: why the shell falls back to piece-by-piece; the lens only so far)

mondo's F3 after THE DOOR CHUNKS (23:37 UTC): 25.9 FPS, frame 38.8 ms, CPU 29.1 ms at 2,930 meshes (price line: 26.6).
"scene: projection walk 5.4 · sun shadow: projection walk 4.4", "Walk visits: scene 21K · sun shadow 20K" (were 1.8K),
"downtown_streets shell (values 0, tree 42, rests 3, classic now)", no "shell rest" kind, "Shader builds 1.0/s", "terrain:
Sprite 74" own draws, doors 66 meshes in 46 groups (the door chunks work: 223 -> 66).
- Reading: the readout was taken while the SHELL group was released (`_ewBunTick`: 5 tree re-records within 2 s = "the tree
  itself churns: classic for a while", `st.until = now + 5000`, counted as "rests"). For those 5 s three walks the shell's
  ~10,000 children in the scene pass and the sun pass (~10 ms) and draws its loose pieces one by one. Every F3 of the day
  shows rests (2 to 15 a session), so this is not new with the door chunks, but it is the "lag and frame drops" he feels,
  and nothing proved yet what churns the tree. Suspects: the static batch installing / handing back pieces over several
  frames (a re-scan every 4 s while files land: each slice hides pieces = a tree change a frame), movers going out and
  coming back, pieces shown / hidden.
- The lens now says it: "SLOW RIGHT NOW: <group> (N pieces) is drawn piece by piece for X s more ..." under the mesh kinds,
  and "Re-recorded most" gives the tree changes by cause: "tree 42 [merge a, movers b, shown/hidden c, added/removed d,
  other e]" (`st.why.tB/tO/tH/tN/tX`, set in `_ewBunTick` from `_ewBunWalkTop`'s counts of held / out / hidden children).
- NEXT: read that bracket on his next F3. If "merge" leads: commit a build's installs in one frame (prepare the merged
  geometry over frames, hide + add all at once = one tree change). If "movers": hold a mover out longer before it comes
  back. Never replay a stale recording (a held piece would draw twice: wrong for see-through pieces).

## THE DOOR CHUNKS (2026-11-15, each door of a big room is its own chunk and recording)

mondo's F3 after THE LOOSE PIECES (23:15 UTC): 43.2 FPS, frame 23.1 ms at 2,188 meshes (price line: 23.0, exact again),
"shell rest 278" (was 851), "573 loose pieces stood in", 7 stacks. By kind: squares 1,138 (20 groups) · instance cells 311 ·
shell rest 278 · doors 223 (1 group) · prop plots 148 · fences 53 · rooms 37. Squares: see-through / cut-out 295, no sheet
lit 203, stacked 166, node terrain 146 (the ground's stand-ins), one paint 128, many looks 81, sign canvas 28.
One GPU error that session ("In a execute_bundle command, Texture with 'PointSha...": a recording that still names a point
shadow map that was freed; the same class as the older "Texture with '' label"). Not chased yet.
- THE DOOR CHUNKS (three-renderer.js `_hqDoorChunks`, called from `_hqChunkTick`): in a big room every direct child group
  of the door group (`hq_city_door` and the room doors: frame, leaves, plate) is registered as a chunk where it hangs
  (`_ew_dChunk`, `_hqChunkReg(H, g, 1e12)` = frustum only, no far limit) and is a bundle target of its own
  (`_ewBunTargets`; the door group itself is a target only when it has no door chunk). Nothing is reparented, so the door
  group's still walk and THE DOORS REST work as before. The sun's render shows an off-camera door inside its box (as it does
  a shell square). A door-gun door (`_ew_noDChunk`) is never one: it shows and hides itself. `_hqChunkHome` makes them plain
  doors again. Off: `window.EW_HQ_NO_DOOR_CHUNKS` before the room. Lens: "Chunks: ... · doors a/b".
- Cloud (WebGPU on SwiftShader, HEAD on 75ffb21 + this change): 132 door chunks, 45 off camera at the spawn, 125 recorded,
  none left unchunked; walker teleported to a city door: its two leaves swing (pivot turn 0 -> +-0.026 and rising at the
  cloud's 0.2 fps), the group stays drawn; 0 frame errors. A door whose model has not landed has no sphere yet and is
  simply drawn (measured again every 2 s).
- NEXT: the squares (1,138): lit no-sheet pieces 203 (glow into the point data), cut-outs 295 (mostly sign canvases with a
  clear ground: 290 looks, one canvas each), the ground's 146 tiles (one look: could merge per square if the terrain look
  reads no object-space position; needs a pixel proof); then instance cells 311 and what is left of shell rest 278.

## THE LOOSE PIECES (2026-11-15, the shell pieces the merge refuses get a stand-in in their square)

mondo's F3 (22:35 UTC, 41.1 FPS, 24.5 ms, 3,022 meshes) with the new lines: "squares 1166 (24 groups) · shell rest 851
(1 groups) · instance cells 518 (49) · doors 223 (1 groups) · prop plots 152 · fences 84 · rooms 28". So 1,074 meshes (the
shell's own group + every door of the city) are replayed wherever the camera looks, and again for the sun.
Squares: stacked 277, alone no sheet lit 256, alone see-through / cut-out 251, one paint 147, alone sign canvas 104, alone
1024 px sheet 53, alone 128 px 30.
- THE LOOSE PIECES (three-renderer.js `_hqBatchLooseOk`, `_hqBatchSnapOf`, `c.loose` in `_hqBatchScan` / `_hqBatchBuild`): in
  a big room's shell, a piece the merge refuses (several looks on one mesh, a geometry the merge cannot join, the ground's
  `_ew_hqTerrain` look, a see-through sheet, a patched shader) is scanned as a LOOSE candidate with a key of its own, so it
  takes the stand-in path of THE SHELL CELLS: a mesh on its own geometry and own look(s) in its 96 m square. Never: moving /
  changing pieces (the watch breaks them back), children, own draw hooks, shader materials, every other off flag (cars,
  signals, sea, mirrors, decals, LODs, text), a piece wider than 3/4 of a square (it would hold the square on camera).
  Off: `window.EW_HQ_NO_LOOSE` before the room. Lens: "(N loose pieces stood in)" on the Static batch line.
- Cloud (WebGPU on SwiftShader, counts; HEAD on 5b48248 + this change): 523 loose stand-ins (320 ground, 177 many looks, 26
  see-through), every one checked against its piece: same geometry, look, shadow flags, layers, order, world matrix
  difference 0; 0 frame errors. Expect his "shell rest" 851 -> ~330 and the ground culled per square.
- NEXT by his numbers: doors 223 in one group (a group per plot, culled like props); instance cells 518; the squares' lit
  no-sheet pieces 256 (glow in the point data like THE SHEET STACK's `ewSk`, they merge with one paint) and cut-outs 251.
- THE HERO LAMP, where it is: the light is claimed by the FIRST prop whose key matches `shadows.hero.keys` and whose model
  lands, so it differs per session and some sessions have none (his last three F3s: "Shadow casters 1: dir"). The city's
  candidates: `lava_lamp` at room (175, -0.6) = a Bayside shop by the Mall door, ~60 m from the spawn (113.75, 22.75);
  four `brazier` by the Tower lobby (-37..-25, 4..37); two `candelabra` at the Chapel (-237, 100). In the cloud browser the
  lamp never claimed (teleport beside the lava lamp: `heroShadow().light` false). Do not send him to look for it: ask for a
  Shift+F3 wherever he sees the FPS fall.

## SHIFT+F3 + WHERE THE LAMP STANDS (2026-11-15, the lens only; mondo: "where is the point lamp ... I can only copy the f3 data when I am paused")

- **Shift+F3 copies the readout from the keyboard** (the lens's key handler; opens the lens first if it is closed). No pause,
  no mouse. Never ask him again to "copy the F3" without naming this key.
- Paused readings: a pause stops the walker, traffic, signals and doors (`H.paused`) but the room is drawn as before, so the
  mesh count and the frame are valid; the tick rows read a little low. Prefer an unpaused Shift+F3.
- The "Hero lamp" line ends with where it stands from the camera: "it stands 34 m ahead to the left" (`_lensLampWhere`).
  A room has ONE hero lamp (`_hqHeroShadow`: the first prop whose key matches HQ light rules `shadows.hero.keys`), so that
  line leads him to the 22.8 FPS spot. Never ask him to find a thing the lens can point at.

## THE FRAME IS THE CARD'S AGAIN + THE REPLAYED MESHES BY KIND (2026-11-15, the lens only)

mondo's F3 after THE KEPT LIGHT LIST (22:12 UTC): "render: node + rig ticks" 3.0 -> 0.4 ms, CPU 20.6 -> 17.8 ms, but the
frame only 27.2 -> 26.6 ms (37.5 FPS) at 3,230 meshes. **Lesson, measured: with the lamp off camera, cutting our JS does not
move the frame.** 2.8 ms of JS bought 0.6 ms. The price line still holds (12.5 + 4.8 us x 3,230 = 28.0): the frame follows
the count of replayed meshes (Firefox's GPU process), as THE SHELL CELLS said. Do not spend more turns on JS rows of 1-3 ms;
cut meshes. (The JS rows matter only where JS exceeds the card's time: the hero lamp on camera.)
- The lens now says what the replayed meshes are (three-renderer.js `_lensText`, read live from `_ewBun.marked`):
  "Replayed meshes by kind: squares N (groups) · instance cells · fences · prop plots · rooms · doors · shell rest ...",
  "squares, what each mesh is: stacked · one paint · merged · alone: no sheet / no sheet, lit / see-through / node wind /
  sign canvas / sheet 128px ..." (a stand-in carries `mesh._ew_bSingle`), "biggest groups: ...".
- NEXT: read those three lines on his next F3 and cut the biggest kind. Candidates already known: "alone" stand-ins with no
  sheet (3,534 shell pieces wear no sheet; they merge by colour but glow and shine still split them), far squares as one
  fused mesh, instance cells.
- mondo 22:12: "the mountain walls ... look bad bc of repeated pattern". Not answered yet whether that is new today (the
  stack) or the cliff sheet's tiling as built; asked him to compare with `EW_HQ_NO_STACK = true`. The Mountains rooms are
  another thread's (claims.md).

## THE KEPT LIGHT LIST (2026-11-15, the rig's walk of the whole scene every frame)

mondo's F3 after THE SPLIT STACK (21:54 UTC): 36.9 FPS, frame 27.2 ms, CPU 20.6 ms, 3,264 meshes (price line: 28.2), shell
9,024 -> 1,701 draws (was 1,961), "sheet stacks 5 (150 sheets)". The split stack is confirmed on his Mac. His word on the walls
is still not given in words.
What the frame is now (lamp off camera): our JS is 20.6 of 27.2 ms in rows of 1-3 ms: scene bundle replays 3.1, node + rig
ticks 3.0, matrix walk 2.3, mask setup 2.0 (= `_hqInstSync`, the frame's first render pays it), bundle check 2.0, scene
classic draws 1.5, mask walk 1.4 (5.5K visits). 60 FPS = all of them down, there is no single big row left.
- "render: node + rig ticks 3.0": `_ewRigTick` called `_ewRigWalk(scene)` every frame = every visible object of the scene
  (~40,000 in the city) to find ~30 lights. Now `_ewRigRead`: the scene's lights are listed once (`scene._ew_rigList`, every
  light, shown or not, walk order) and again when `_ewAddCount()` moved (nothing in the game adds a child but through
  `Object3D.add`: grep-checked), the scene's child list changed, or 1 s passed. Each frame: a listed light counts when it and
  every parent up to the scene are shown (what the walk reached); same treatment, same order, same caps. Every scene (walks
  and battles). Off: `window.EW_RIG_WALK_EVERY = true`.
- Checked by `node --check` and reading only (no browser run was asked for this one). If the city is dark or a lamp is
  missing after this PR, that switch tells at once.
- NEXT rows, by size: scene bundle replays 3.1 (284 groups; 863 of 5,533 objects refreshed a frame), matrix walk 2.3,
  `_hqInstSync` 2.0, bundle check 2.0. And the hero lamp on camera (11.5 ms, needs his F3 at that spot: the "Hero lamp" line).

## THE SPLIT STACK (2026-11-15, why the 1024 px sheets never stacked on mondo's Mac)

mondo's second F3 (20:50 UTC, lamp off the camera): 34.9 FPS, frame 28.6 ms, CPU 21.7 ms at 3,597 meshes (the price line says
29.8), "Shadow split: sun 1 renders, 33 calls, 25K tris · lamp 0", "Walk visits: scene 1.8K · sun shadow 1.8K · mask 4.7K",
"Hero lamp: off the camera". So the first F3's 11.5 ms of shadow rows (walk 8.3 + draws 3.2, 829K tris) is the hero lamp's cube
sides when the lamp is on camera; the sun's map is 1.4 ms. STILL OPEN: his F3 standing where the lamp is in view (the "Hero
lamp" line says why it redraws).

- Cause (cloud browser census of the shell's looks): the city wears 25 sheets of 1024 x 1024 with one sampling (the calm pack:
  hedge, concrete, tiles ...; it was 18 when THE SHEET STACK was sized). 25 x 4 MB = 105 MB, over `_hqStackPrep`'s 96 MB bucket
  limit, so the WHOLE bucket was left out (`skipped.tooBig`): 427 looks / 2,300 pieces kept a look per sheet. Not KTX2 (they
  are PNG images on every machine).
- Fix (`_hqStackPrep`): a bucket over the limit is cut into the fewest stacks that each fit, the most worn sheets together in
  the first (`uses`); each stack is filled the same way as before (the sheet's own picture, on the card), so nothing about a
  texel changes. All stacks together stay under 320 MB (`_hqStk.bytes`). Off (the bucket left out, as before):
  `window.EW_HQ_STACK_NO_SPLIT` before the room. `EW_HQ_NO_STACK` still turns every stack off.
- Cloud (counts only): stacks "128x128 x111 · 1024x1024 x13 · 1024x1024 x12 · 64x128 x8", 144 sheets, no refusal, 0 frame errors.
  The shell merge, still building when read: 8,376 pieces -> 1,569 draws (his Mac before: 9,024 -> 1,961). Expect ~1,600 on his Mac.
  Harness of this run: session scratchpad ph/ph.js (jsdelivr modules must be fulfilled, not redirected: a redirect breaks their relative imports).
- THE SIGN CANVASES ARE NOT WORTH A CUT (same census): 424 canvases on 555 pieces in 200 size / look kinds; 315 of the pieces
  are see-through or cut-out (never stackable), 87 share one 256 px canvas already. About 130 opaque pieces = 0.6 ms. Dropped
  from the list.
- Other things the census showed: 3,534 shell pieces wear no sheet at all (325 looks: lit parts, glass, decals; they merge by
  colour only), 2,580 wear a wind / terrain node look (trees, hedges: never in the stack).

## THE SHADOW SPLIT (2026-11-15, the lens only; from mondo's F3 after THE SHEET STACK)

mondo's F3 after #1478 (20:39 UTC, walk, his eyes on the walls not yet answered in words): 22.8 FPS, frame 43.3 ms, CPU 38.7 ms
(submit 30.1), bundles 444 groups / 3,624 meshes, shell 9,024 -> 1,961 draws, "sheet stacks 3 (125 sheets)". Two readings:
- **The frame at that spot is our JS, not the card**: the price line (12.5 ms + 4.8 us x meshes) gives 29.9 ms for 3,624 meshes; he
  measured 43.3 with 38.7 of it in the Frame JS rows. Top rows: "shadow: projection walk 8.3", matrix walk 4.8, scene bundle
  replays 4.6, node + rig ticks 3.7, "shadow: classic draws 3.2" (167 calls, 829K tris), scene classic 2.5, bundle check 2.3.
  The scene's own walk is 0.7 ms, so the shadow's 8.3 is not the plain walk. "Shadow casters 2: point 256x6, dir 1024": a hero
  lamp was lit, and 829K shadow triangles is the same figure as the room F3 behind THE MOVING SIDES (834K). Lead, NOT proven: a
  lamp's cube sides (they draw every bundle group the classic way) redrawn every frame. The cloud browser run to prove it was
  refused by the session's safety layer, so the lens now says it.
- **The 1024 px sheets did not stack on his Mac** (3 stacks = the 128 px tiles). Lead: his build loads KTX2 (ASTC) sheets and
  `_hqStackTex` leaves compressed textures out. That is ~485 draws THE SHEET STACK counted on. Open.
- The lens (three-renderer.js, lens open only): the Frame JS shadow rows are now "sun shadow: ..." and "lamp shadow: ..."
  (`_lensSpanHook`, by the shadow camera); new lines "Shadow split (a frame): sun N renders, calls, tris · lamp N side renders,
  calls, tris", "Walk visits (objects a frame): scene · sun shadow · lamp shadow · mask" (every `_projectObject` visit), and
  "Hero lamp: <why> · frames held / drawn · in reach · moving · sides drawn / skipped" (`_heroStat`).
- NEXT: read those lines on his next F3 at the same spot, cut the row they name (the lamp's sides, or the sun's walk), then the
  1024 px sheets, then the sign canvases (128 px tall, width by the board's shape 32-2048: exact-size stacks group few; needs a
  count of sizes first).

## THE SHEET STACK (2026-11-15, looks that differ only by their sheet merge: one array texture per sheet size)

mondo's F3 after THE ONE PAINT: 31.9 FPS, 32.5 ms at 4,247 meshes (the price line predicted 32.9 ms). What still split the
shell's 3,223 draws: the sheet (125 of its pictures are the Urban pack's 128 x 128 tiles = 1,515 draws, 18 are 1024 x 1024 =
485 draws, ~400 are sign canvases, one draw each) and a lit part's glow colour.

three-renderer.js `_hqStk`, `_hqStackPrep` (called when a shell batch leaves 'watch'), `_hqStackTex / _hqStackOf`,
`_hqStackFill`, `_hqStackWatch`, `_hqStackMat`, `_ewNodeStack` (the dress, `_ewNode.k === 'stack'`):
- Same-size sheets with the same sampling (wrap, filters, anisotropy, colour space, flip) are the layers of ONE
  `DataArrayTexture`. A layer is filled ON THE CARD from the sheet's own picture with the call three uploads that sheet with
  (`copyExternalImageToTexture`, same flip and alpha), mips by three's own generator. Nothing is decoded twice, resized or
  repainted. (A first try read the PNG bytes itself: wrong on Firefox / default Chromium decodes, which apply the files'
  gAMA + cHRM chunks, up to 9/255 off. Dropped.)
- In a big room's shell, the sheet, the colour and the glow leave the look key (`_hqBatchMatKey(m, vc, sk)`): each point
  carries `ewSk` = glow rgb x intensity, layer x 2 + (glow reads the sheet), its colour, and its uv with the sheet's own
  repeat / offset / turn applied. The merged mesh wears a copy of the look with no sheet (`_ew_stacked`).
- Only plain opaque Phong / Lambert parts with one sheet (emissiveMap may be the same one), no hook, WebGPU backend only.
  A lost device's stack is refilled (`_hqStackWatch`, once a frame from `_hqBatchTick`). Stacks live for the session
  (128 px x 115 layers = 8 MB; a bucket over 96 MB is left out). A stack whose fill throws is dropped, its sheets stay.
- Off: `window.EW_HQ_NO_STACK` before the room. Lens: "Static batch ... · sheet stacks N (M sheets)". Dev:
  `ThreeRenderer.hq.dev.stack()`.

Proof of the picture (standalone page, three r186 WebGPU on SwiftShader, session scratchpad st/t.html): four classic Phong
quads (own sheet, repeat, offset, colour, two with a glow that reads the sheet) against ONE merged mesh on a 4-layer stack:
7 of 262,144 bytes differ, by 1/255; the far view (mips) is identical.
Cloud city (counts only, HEAD on f21eb50): shell 9,002 pieces -> 1,713 draws (was 3,223), 359 stacked meshes over 106 layers,
replayed meshes at the start corner 4,190 -> 2,907, 0 frame errors, the WGSL reads the layer from the point.
Not stacked there: the 1024 px sheets (the sandbox shrinks them; on a real machine they are one more stack, 75 MB).

What is left in the shell after this: parts alone in their look and square (signs: one canvas each), see-through / cut-out
parts, the parts the batch never takes (terrain flag 320, multi-material 171, tangent 36). NEXT by yield: the sign canvases
on shared sheets (they clamp, so an atlas with a gutter), the instance cells and prop chunks (635 meshes in view), the sun
shadow held between frames.

## THE ONE PAINT (2026-11-15, the price of a mesh on mondo's Mac + colour out of the look)

mondo's two walk F3s after THE SHELL CELLS price a replayed mesh on his Mac (Firefox, WebGPU): 6,712 meshes = 44.7 ms,
5,601 = 39.4 ms, his 139-mesh lobby = 12.5 ms. So frame ~ 12.5 ms + 4.8 µs x meshes (the lens's "bundles ... meshes" count;
each is replayed in the scene pass and, when it casts in the sun's box, again in the shadow pass). **60 FPS wants under ~900
meshes in view.** Use this line to size any later cut.

What the shell's 5,259 draws were (cloud census of the merged meshes, by which part of the look splits them): 4,075 pieces
alone in their look and square; colour 650+ distinct values over ~300 textures (640 once every square is built). Texture
transform, sampler and specular split nothing. `_ew_bunHs / _ew_bunHv / _ew_bunF` (the bundle recorder's notes on a material)
were part of the look key and split a re-scan's batches: now left out of the key.

THE ONE PAINT (three-renderer.js `_hqBatchVcOk`, `_hqBatchVcMat`, `_hqBatchMerge(cs, vc)`): in a big room's shell (`B.vc`,
same rule as the shell cells) the colour is not part of a look. Pieces that differ only by colour merge; each point carries
its piece's colour (times its own painted colour when the look reads one); the merged mesh wears a copy of the look with a
white colour and `vertexColors` on (one copy per look per room, `B.vcMats`, freed in `_hqBatchDrop`). A lone piece keeps
its own material and geometry (the stand-in). Off: `window.EW_HQ_NO_ONE_PAINT` before the room is entered.

Cloud (SwiftShader, counts only, HEAD on e022511): shell 8,864 pieces -> 3,213 draws (was 5,259), 1,080 of them one-paint
meshes holding 6,731 pieces, colours equal to 6e-8, replayed meshes at the start corner 5,594 -> 4,190, 0 frame errors.

What still splits the shell (3,203 looks): the texture (636 pictures; with them unified 501 would be left), then emissive
(lit windows, 2,524 without it). In view at the start corner: shell squares 2,612 meshes, instance cells 353, prop chunks 282.
NEXT, in order of yield: one texture array per sheet size so looks differing only by picture merge (the big one); the sun
map held between frames (shadow replays ~27% of replay time; a hero shadow at half rate shows, so needs a static/moving
split); far squares as one fused mesh. Piece sizes (radius): 10% under 0.5 m, 25% under 1.2 m, half over 5 m, so a far
limit for small pieces buys little.

## THE SHELL CELLS (2026-11-15, the city walk is the graphics card's: the count of pieces)

mondo's tests after #1432: walk 20 FPS with CPU 20.8 ms (was 30); Render Scale at a quarter of the pixels = the SAME 21 FPS; his
lobby (139 replayed meshes) = 80 FPS. So the walk's frame is not our JS and not pixels: it is what the GPU process is fed, ~7,000
meshes replayed in the scene pass and again for the sun ("refreshed N of 12,591"). Every walk F3 of the day sat at 20-22 FPS
whatever the CPU did, for that reason. LESSON: when frame minus CPU does not move with the CPU or the pixels, count the replayed
meshes (the lens "bundles N groups, M meshes"), not the draw calls line (it leaves the bundles out).

- The city's ground, roads and buildings merge into ~1,100 batches per 96 m square and look, and all of them hung in the shell
  group: one recording for the whole 504 m city, never culled, drawn whole again for the sun.
- `_hqShellCell` (three-renderer.js, by `_hqBatchHost`): in a big room (`_hqChunkBig`) a shell batch hangs in its square's group
  `hq_shell_cell` under `H.chunks.root` (`_ew_chunk = 'shell:i,j'`, `_ew_sCell`, far 1e12 = frustum only, so a skyline stays).
  `_hqChunkTick` culls it like a fence plot; `_hqChunkHome` puts its meshes back before the hand-over's `_hqBatchDropAll`.
- A LONE piece (alone in its look + square: thousands in the city) gets a STAND-IN: a mesh on the piece's OWN geometry and
  material, the piece's shell-relative matrix decomposed onto it, hung in the square; the piece hides behind the batch's
  `visible` getter like any merged piece (`rec.single`: the break never disposes the shared geometry). minN is 1 for the shell of
  a big room only.
- THE SUN'S OWN CHUNKS also SHOWS a shell square that is off camera but inside the sun's box for the sun's render, so a tower
  behind the camera still shades the street.
- Lens: "ground + building squares a/b". Off (before entering the room): `window.EW_HQ_NO_SHELL_CELLS`, stand-ins only:
  `window.EW_HQ_NO_SHELL_SINGLES`.
- Cloud check (SwiftShader, the start corner, the batch stuck at 'scan' there as always): 38 squares, 26 drawn, bundles 8,306 ->
  5,594 meshes, 4,075 stand-ins all exactly on their pieces (worst matrix difference 1e-16), a strike still hands over (0 squares
  left in the fight), 0 frame errors. The log's 5 "Async render pipeline creation failed" lines (a missing sampler binding, one
  on an unlit SpriteMaterial) are the cloud browser's shrunk textures, not this.
- NEXT if his F3 is still short of 60: squares at 48 m, small far pieces of a square on a distance limit, the sun's map held
  between frames, Chrome's readout (Dawn replays bundles far cheaper than Firefox's wgpu).

## THE FIGHT'S OWN LAMPS + THE KEPT KEEP THEIR OWN + THE SUN'S OWN CHUNKS (2026-11-15, the walk to battle switch in Disaster City)

mondo after #1416 (fight 4.8 -> 50 FPS): "the transition from explore to battle was still terrible, takes forever and drops to 0 fps".
His two F3s: walk "rig 12/17", fight "Lights point 72 · rig 63/69", session builds 583/360 -> 875/522.

- Reproduced in the cloud browser with a STRIKE (`window._hqEncounterFire({ target: { kind: 'npc', id, race, x, z, y }, x, z, y, gesture: 'attack' })`;
  `_hqMarkerFight('tdm')` is NOT his path: it fights the old streets board, rebuilt). Census of the fight's scene: 67 lit point
  lights under `hq_field_lights`, distance 5 m: `_fieldGroundDress` hung one on EVERY desk_lamp / table_lamp prop of the room, and
  the city is one room. The rig grew 12 -> 64 at the switch, so every material of the fight was built again with 64 lamps.
- THE FIGHT'S OWN LAMPS: a desk / table lamp gets its light only inside THE BATTLE RADIUS (keepM from the board's rim), the nearest
  first (on the board first, the middle before the rim), HQ_PROP_LIGHT_MAX at most. Off: `window.EW_FIELD_LAMPS_ALL`.
- THE KEPT KEEP THEIR OWN (`_hqBuildRoomInBattle` take): the hand-over keeps 1,942 pieces and leaves 13,457; a piece left behind was
  disposed on the spot (geometry + material) and the city's copies share both, so the kept pieces made their buffers, pipelines
  and bindings again. Now only what no kept piece uses is disposed. Off: `window.EW_FIELD_DISPOSE_ALL`.
- THE SUN'S OWN CHUNKS (the walk, his F3 "shadow: bundle replays 8.7" ms): in the sun's shadow render a chunk whose sphere is
  outside the shadow camera's box is hidden for that render. Lens: "N left out of the sun shadow". Off: `window.EW_SHADOW_CHUNK_ALL`.
- NOT done: the way back still rebuilds the whole city (the hand-over disposes what it leaves); a hand-back that parks the left
  pieces would make the return instant.

## THE LAMP'S REACH ON THE NODE RENDERER (2026-11-15, the fight on Disaster City: 4.8 FPS)

mondo's battle F3 (Firefox, M1, WebGPU, 3456x1812): frame 210 ms, CPU 23.7 ms, "Lights point 72 · rig 63/70". The frame was the GPU's:
the node renderer ran the whole light maths for all 64 rig point lamps on every pixel (the walk lights 12 to 14). THE LIGHT'S REACH
(2026-11-10) skipped out-of-range lamps on the classic renderer only.

- three-renderer.js `_ewNodeLights`, `EwPointLightNode.setup`: for a rig point lamp (no shadow) on a Lambert / Phong / Standard /
  Physical material, the direct term is built inside `If(dot(lightColor, lightColor) > 0)`. lightColor = colour x the legacy ramp,
  exactly 0 past `distance` and for a dark spare, so the skipped work added 0: same picture.
- Only rig lamps: three sorts lights by id, the rig's sun lamps come first and build the shared terms (normalView, view direction)
  outside any branch. Toon / gradientMap materials are left alone (their direct term samples a texture; WGSL refuses that in a branch).
  `builder.material` is the game's CLASSIC material (type MeshPhongMaterial), not the node one: test the classic flags.
- Switch (read at shader build, reload): localStorage `ew_lightsEveryPixel = '1'` or `window.EW_LIGHTS_EVERY_PIXEL = true` (the classic switch).
- Cloud check (SwiftShader WebGPU, Main Hall): Phong, Lambert, Standard and Physical (clearcoat + sheen) compile with the branch, one
  `if` per rig lamp in the WGSL, 0 frame errors. FPS is his Mac's to measure.
- The rig is one per session and never shrinks, so after one 64-lamp fight every later scene carried 64 lamps a pixel too. With the
  branch a dark spare costs one compare.
- Still open in fights: shader builds 2.5/s mid-fight, 9 post passes at 6.3 M pixels, the props' 670K triangles.

## THE ROLLING WATCH + THE UNIT MASK + THE MOVING SIDES (2026-11-15, the 60 FPS thread; mondo: "22 fps with lag and frame drops is a joke")
His Mac (Firefox, WebGPU, 3456x1812): 21.9 FPS, frame 45.5 ms, CPU 31 ms; a second spot 20.8 FPS with "shadow 405 calls, 834K tris".
- WHERE THE FRAME GOES: frame minus CPU is ~14 ms that no JS row owns. Firefox on macOS presents a WebGPU canvas by CPU READBACK
  (Mozilla bug 1708023, open): 25 MB a frame at his canvas size. Asked him for three F3s (Chrome; Render Scale 67%; `?ew_gpu=webgl`).
  His post chain reads "20 passes · A[smaa|off|BDSF]": B = bloom ON in his profile (11 of the 20; the shipped default is 0).
- THE ROLLING WATCH (`_hqBatchCheck(R, B, rollMs)`, `HQ_BATCH.rollMs` 0.35): THE STATIC BATCH's watchdog read all ~8,200 merged pieces
  in ONE frame every 500 ms (the lens's "tick: static batch 4.1" average = ~45 ms twice a second). A round is spread over the frames;
  the next starts `checkMs` after the last ended. `visible` / `parent` writes still break a batch at once. Off (whole round in a frame):
  `window.EW_HQ_BATCH_CHECK_WHOLE`. THE RESCAN ON CHANGE: the late-piece scan (a forced matrix walk + a key read of every piece, every
  4 s for good) runs in a ready room only when something joined the scene (`_ewAddCount`) or every `rescanIdleMs` 30 s. Off:
  `window.EW_HQ_BATCH_RESCAN_ALWAYS`.
- THE UNIT MASK (three-post.js `_scanPixelMaskTargets`, `PIX_LAYER_UNIT` 9, `_renderPixelMask(..., unitOnly)`): with Pixelate off the
  mask's only reader is THE BOLD UNIT LINE, yet its static pass drew every `_ew_pixelate` mesh = every Meshy prop (his lens "extra":
  178 draws / 353K tris; props so wore the units' bold line, which his ask never wanted: "bolder lines on units, same thinness
  everywhere else"). The scan tags the still meshes that ride a unit (under a bone, or under the group holding an `_ew_modelSkin`
  body) on layer 9; the style's own mask draws layer 9, skips every chunk (`renderer._ew_maskUnit`, the `_projectObject` wrapper) and
  draws nothing when the scene holds none. The skinned pass short-walks chunk groups too (was every child of every drawn chunk; off
  `window.EW_MASK_CHUNK_FULL_WALK`). Pixelate "models" still draws every prop. LOOK CHANGE: props now take the map's ink width.
  Old mask: `window.EW_STYLE_MASK_PROPS = true`. Main Hall, cloud browser: extra pass 6-8 draws (the bodies), 0 frame errors.
- THE MOVING SIDES (`_hqHeroGate`, `_heroSideBits`, `_heroBodySides`, `_heroSidesHook`): a hero point lamp redrew all six cube sides
  whenever one body in reach moved. Now only the sides whose 90-degree pyramid a moved body touches (now + where the map last drew
  it); a body on bones asks every frame, a rigid mover (the lava lamp's wax: inside the lamp = every side) at THE SLOW PIECES' 10 Hz.
  All six on a list change, a live material, the lamp moving, the refresh, and every `HERO_FULL_MS` 4 s. The gate hands the sides to
  the draw (`L._ew_heroFaces`, read once); a wrapper on `THREE_GPU.PointShadowNode.prototype.renderShadow` leaves the other sides
  uncleared and undrawn (WebGPU side order +X -X -Y +Y +Z -Z). `HERO_REFRESH_MS` 1000 -> 3000 (a held lamp in view redrew all six
  once a second). Off: `window.EW_HERO_ALL_SIDES`. Counts: `heroShadow().sides / sidesDrawn / sidesSkipped`.
  NOT EXERCISED in the cloud browser (its frames are seconds apart, so the wax is always due = all six): `_heroSideBits` was checked
  against 20,000 random spheres (0 missed sides). Ask for his F3 beside a room lamp.
- THE CLOUD BROWSER'S GPU: headless Chromium lost the WebGPU device at boot ("Could not find SharedImageBackingFactory ...
  WebgpuSwapChainTexture", then "A valid external Instance reference no longer exists" and every createBuffer failing). Flags that
  work: `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader --use-gl=angle --use-angle=swiftshader --enable-features=Vulkan
  --use-vulkan=swiftshader --disable-vulkan-surface`. The picture is black there on main too: counts and errors only.
- LEFT (structural): the shell as per-plot chunks (cull + own bundle; today one group of 10,000 pieces, 209 classic draws); merged
  walls redrawn whole by a lamp's sides (a 96 m batch for a 3.5 m lamp); the pixel side (render scale by itself on Firefox + Mac).

## THE DOORS REST + THE COPIES REST + THE ADD'S OWN GROUP (2026-11-15, mondo's F3 after THE LAMP'S TIGHT REACH)
His readout: 20.3 FPS, CPU 39.2; matrix walk 6.5 · bundle check 6.1 · scene replays 4.9 · shadow replays 2.4; "refreshed 1809 of 12710",
"check 7.47 ms/frame (67 quiet skipped, 21 still-checked)", "Re-recorded most: doors (values 14, tree 17, demoted)".
- THE DOORS REST: the door group is a still-walk group in a chunked room (`_hqChunkTick` arms it, `st.hold = HQ_STILL_DOOR_HOLD_MS` 30 s).
  `_hqDoorMotionStep` / the revolving door wake their door (`_hqStillWake(d.group)`), so a leaf that swings is drawn outside the
  recording while it moves and 30 s after: one re-record a swing. Before, a swing changed the group's values every frame -> demoted
  (three refreshes each of its pieces in every pass; retried after 30 s .. 8 min, demoted again). Two city doors carry a part that
  never stops (a spinning way mark): those two are always out (12 meshes).
- THE COPIES REST (`rpList` / `rpReplay`): a "dynamic" instanced batch asked for a full refresh every frame in every pass (three's
  `hasDynamicInstancing`); it now rests after RP_REST quiet frames like node objects and is refreshed the frame its
  instanceMatrix / instanceColor version or count moves (`ro._ew_rqI`, `_ew_rqV`). Off: `window.EW_BUN_INST_NO_REST`.
- The still walk keeps each kept child's position / quaternion / scale objects in the group's arrays (`st.P/Q/SC`): no property
  read off 11,000 children of many kinds each frame.
- THE ADD'S OWN GROUP (`_ewBunTick`): the 7.47 ms average was the frames where the groups were NOT quiet: any Object3D.add anywhere
  had every group checked, and a re-recorded group needed 40 still checks (2 s) to be quiet again. Now the add hook marks only the
  bundle group the object lands under and the one it leaves (`_ew_bunDirty`), quiet comes after `BUN_QUIET` 8 checks, and a group
  quiet for `BUN_QUIET_LONG` 90 checks takes every fourth frame. Old rule: `window.EW_BUN_ADD_ALL`.
- The sandbox draws one frame every 5 s, so its ms rows and "quiet skipped" are not his; verify by counts (movers, outs, errors).
- WHERE EACH FIX RUNS (mondo 11-15 "make sure all of these fixes apply everywhere ... story mode, battles, all of it"):
  every HQ / story / site room (any `_hqFrame` scene): quiet replay, copies rest, quiet groups + the add's own group, movers /
  changers out, the mask's short walk, the lamp's reach + tight reach + held lamp, quiet instance sync, scans on change, the
  Frame JS lens. Battles in a room (the field bundles, `_ewBunFieldTargets`): quiet replay, copies rest, mask short walk, and
  since this PR THE QUIET GROUPS (`field` in `_ewBunTick`; VS CPU on Mount Shasta: 531 groups, 353 skipped a frame, check
  0.6 ms; off `window.EW_BUN_FIELD_CHECK_EVERY`). Big rooms only (>= chunkMinSpanM 200 m, today the city), on purpose: the
  chunks and THE STILL WALK / STILL CHECK / DOORS REST — a small room's whole matrix walk is under 1 ms (3,500 objects, 0.6 ms
  measured 11-09) and a still walk starts a hand-animated nested piece up to 0.5 s late, so there is nothing to win there.

## THE LAMP'S TIGHT REACH + THE CHEAP SWEEP (2026-11-15, mondo's F3 at another spot of the city)

His Mac after #1396, standing where a room's bedside lamp (the hero light, reach 3.5 m) is in view: 17.6 fps, CPU 51 ms; "shadow 564 calls,
943K tris", "shadow: classic draws 7.3 + projection walk 4.4", "matrix walk 10.8" with 0 moving. The mask rows fell 14.5 -> 6.3 ms.
- Reproduced in the cloud browser (teleport beside the lamp, `EW_HERO_SHADOW_UNSEEN = true`): 724 shadow draws, 3.5M tris a frame;
  `heroShadow().why` = "a mover in reach". By kind: instance batches 2.4M tris (a 42 m cell's batch, every copy), shell meshes with a
  sphere > 20 m 501K, static batches 99K. The reach cull tested bounding SPHERES.
- THE LAMP'S TIGHT REACH: `_ewRchBoxOut` (world box vs the reach + 0.5 m, cached per object on its matrix checksum) and `_ewRchInstOut`
  (any copy within reach; cached per lamp place + instanceMatrix.version) in the reach branch of the `_projectObject` wrapper (leaf meshes,
  not skinned / morphing) and in `_hqHeroGate`'s "in reach" test. Off `window.EW_SHADOW_REACH_LOOSE`.
- Cloud browser after: 3.5M -> 0.6M tris a lamp frame, instance batches 2.7M -> 2K, in reach 312 -> 74 pieces. What stays: the plot's own
  merged walls + ground (their boxes hold the lamp).
- Why it redrew EVERY frame: (1) the city's water sheet (`_ewNode.k === 'fluid'`, 645 x 505 m, 2.4 m under the lamp) was a "live material"
  = "a mover in reach"; `_heroLiveMat` no longer counts fluid. (2) the lava lamp's own wax blobs (rigid meshes 1-8 cm from the light).
  THE SLOW PIECES: when only rigid pieces drifted (no bones, no live material, no list change) the map redraws at most every
  `HERO_RIGID_MS` 100 ms; `heroShadow().why` = "held (slow pieces)". Off `window.EW_HERO_RIGID_EVERY_FRAME`.
- THE NEAR LIST: `_hqHeroGate` runs inside the frame's matrix walk (`scene._ew_afterWalk`), so its loop over all 31,000 casters showed as
  "matrix walk" (10.8 vs 4.6 ms with the lamp in view; cloud browser 38 vs 17). `G.near` = the casters within reach + 6 m (+ every
  instanced / skinned one), rebuilt every 500 ms / on a new list / lamp move; frames between read only it. Off `window.EW_HERO_NO_NEAR`.
- THE CHEAP SWEEP: THE STILL WALK's twice-a-second sweep composed + multiplied every in-view subtree to look for a change; `_hqStillSum`
  now sums each object's own position / quaternion / scale (its `matrix` when `matrixAutoUpdate` is false) and the sweep walks the
  subtree's matrices only when that sum changed.

## THE MASK'S SHORT WALK + THE QUIET SYNC (2026-11-15, from mondo's first Frame JS readout)

His Mac after #1395: 20.2 fps (was 13.1), CPU 38 ms, frame 48.5 ms. Biggest rows: "mask: projection walk 8.2", "mask: setup + lights + sort
6.3", matrix walk 4.6, scene bundle replays 4.2, bundle check 2.8.
- THE MASK'S SHORT WALK (`_ewBunSetup`'s `_projectObject` wrapper, `maskFile`): three-post's model mask renders the scene twice (skinned
  layer 7, static layer 8) as a side render, which draws bundle groups the classic way, so it walked the shell's 10,000 children twice. A
  group with > 32 children (not a chunk, not a clipping group) keeps `_ew_mkIdx`: the children whose subtree holds a layer other than 0, a
  light, a bundle group, a chunk, a clipping group or an LOD, with their layer union; a side render whose camera lacks layer 0 projects only
  those meeting its layers. Re-filed on an add (once a second at most), a child-count change or every 10 s. Off `window.EW_MASK_FULL_WALK`.
- THE QUIET SYNC (`_hqInstSync`, scene.onBeforeRender, so the frame's FIRST render pays it = the mask's "setup"): 12,000 instanced copies
  walked to the scene for visibility + a matrix multiply each, every frame. A batch with no change for 30 syncs (`HQ_INST_REST`) syncs
  every 4th frame; any change wakes it. Parent visibility once per parent a frame (`_hqInstShown`, stamp props `_ew_shS/_ew_shC/_ew_shV`).
  Off `window.EW_HQ_INST_SYNC_EVERY`.

## THE STILL CHECK + THE FRAME BREAKDOWN (2026-11-15, Disaster City, after THE OUTS ON A REPLAY FRAME)

mondo's Mac (#1393): CPU 70 ms of which submit 40 with 99 draws, "check 8.85 ms/frame", and the lens could not say where the rest went.
- THE STILL CHECK (`_ewBunTick`, `S.noM`): in a group THE STILL WALK owns (`g._ew_st`: the shell, fence + prop chunks) the pieces' matrices
  are no longer hashed every frame (12 rounded numbers x 6,500 pieces): a piece's matrix changes only through that walk, which turns a mover
  `_ew_bunOut` the same frame and back (a tree change = re-record) at rest. The group's own matrix is hashed. Off
  `window.EW_BUN_HASH_MATRICES`. Lens bundles line: "check X ms/frame (N quiet skipped, M still-checked)".
- THE FRAME BREAKDOWN (lens open only): `_lensIn/_lensOut` spans (exclusive time) + `_lensMark` checkpoints. `_hqFrame`'s ticks each get a
  "tick: …" row, "matrix walk", "mirrors", "bundle check", "render: node + rig ticks"; inside the renders `_lensSpanHook` wraps three's
  `_renderScene` (sets the pass: scene / shadow / mask / pane / mirror/extra / post), the top `_projectObject` ("projection walk"),
  `_renderBundles`, `_renderObjects`, `_renderTransparents`, `_renderOutput`, backend `beginRender` / `finishRender` ("pass end + submit").
  Printed as "Frame JS (ms/frame): …" (biggest first, + "rest of the frame" = CPU minus the spans). Never unwrapped (other hooks wrap over).
- Cloud browser cannot time a frame (software GPU, ~0.2 fps): ask mondo for the F3 with the Frame JS lines and cut the biggest row next.

## THE OUTS ON A REPLAY FRAME (2026-11-14, a bug shipped in #1391 / #1393, fixed the same day)

three r186 `_projectObject` projects a BundleGroup's children ONLY when the bundle needs a new recording; on a replay frame it pushes the
bundle and returns. So a piece that is out of the recording (`_ew_bunOut`: traffic cars, signals, movers, changers) was drawn on record
frames only: with a still shell (0 re-records/s) the cars and signals were INVISIBLE. mondo's readout showed it: no `_ew_hqCar` /
`_ew_hqSignal` draws in the scene pass. I had read "34 shell draws outside its bundle" in the cloud lens as proof; it was a record frame.
- Fix: `_ewBunTick`'s walk collects the out pieces per group (`g._ew_bunOuts`); the `_projectObject` wrapper, when the group's recording
  is current for this camera + context (`_ewBunCurrent`), projects them itself into the list the group was handed to (`_ewBunOutsDraw`).
  A flag set / cleared by THE STILL WALK marks the group `_ew_bunDirty` so the quiet-group skip does not delay its walk.
- Proof to use next time: wrap `onBeforeRender` of the out meshes and count per frame over replay frames (scratchpad outs.js).
- Rule: before diverting anything out of a three code path, read whether three runs that path every frame.

## THE CHANGERS OUT (2026-11-14, the regression after THE MOVERS OUT)

mondo's Mac on #1391: 11.2 fps (was 14.9), "1.9 re-records/s (values 1.9)", shell 2,802 draws "outside its bundle", bundles holding 881
meshes only. With the cars out the shell was a STILL recording for the first time, so any piece whose values change (a traffic signal's
lens colour, a flickering glow) re-recorded all 4,400 pieces; ~2 a second never reaches the "5 in 2 s" that demotes a group, so it went on
forever. Before #1391 the cars had demoted the shell and this never showed. Lesson: making a group static exposes every slow changer in it.
- `_ewBunWalkTop` (walk rooms): each direct child's own value hash; a child that changed 3 times in 20 s goes `_ew_bunOut` for good
  (`_ew_bunOutV`), unless a quarter of the group (or > 400) would go at once (the hour changing = left to demotion). Only once `_hq.ready`.
- Traffic signals are `_ew_bunOut` from the build.
- A slow churn demotes too: 8 value re-records in 20 s. A demoted group is retried as static after 30 s, doubling to 8 min.
- Lens line "Re-recorded most: <group> (values, tree, rests) · changers moved out N". Cloud browser: 0 re-records/s after 4, 3 moved out,
  draws 540 → 147.

## THE MOVERS OUT + THE QUIET REPLAY + THE QUIET GROUPS (2026-11-14, Disaster City, after THE STILL WALK)

mondo's Mac after THE STILL WALK: 14.9 fps (was 7.3), matrix walk 4.25 ms, but "Draw calls 95" with "submit 52.8 ms" and
"check 7.60 ms/frame". The draw time was not draws.

- What it was: three's `_renderBundle` replays a recording in one GPU call but still loops over EVERY render object in it, each pass
  (picture, model mask, sun depth = 3.3 a frame), calling `_nodes.needsRefresh`; a material whose monitor says `hasNode` (the depth
  pass's materials, the game's dressed ones) answers FULL every time = updateBefore + geometry + nodes + ALL bindings per object.
  And the shell was not even a static recording: the 16 traffic cars are children of the shell group, their matrices move every
  frame, so `_ewBunTick` re-recorded it 5 times then DEMOTED it (st.dyn: three checks every object's values every pass).
- THE MOVERS OUT: `object._ew_bunOut === true` → the `_projectObject` wrapper hands it to the list the bundle group itself was handed
  to (`this._ew_bunBase`): classic draw, culled, current matrices; `_ewBunWalk` hashes only "it is out". Set on traffic cars at build
  (`_hqBuildTraffic`) and by THE STILL WALK on any direct child it finds moving (`_ew_bunOutA`, cleared when it rests 4 s).
  Off: `window.EW_BUN_NO_OUT`. Cloud browser: shell "outside its bundle" 5,988 draws → 34 (the cars).
- THE QUIET REPLAY (the `rb` wrapper in `_ewBunSetup`): for a STATIC group whose recording is current and has had one whole replay
  by three since it was made (`bd._ewLoopV`): plain objects = only the first per monitor (one per shader; three hands that one the
  shared camera/light buffers and answers NONE for the rest); `hasNode` objects = refreshed in full while their refresh writes a
  non-shared buffer, rested after 20 frames with no write (every 20th frame, by place); a rested one that writes wakes all rested
  ones of that recording the same frame. Skinned / morph / dynamic-instanced never rest. Measured: main pass asks 47 of 5,933 shell
  objects. Moving the camera / the sun does not write object buffers (three computes model-view in the shader), checked.
  Off: `window.EW_BUN_FULL_REFRESH`. Lens: "refreshed N of M a frame".
- THE QUIET GROUPS (`_ewBunTick`): a recorded group unchanged for 40 checks is hashed every third frame; every group on a frame with
  an `Object3D.add`, a freed resource, a missing pipeline or a lamp change. Off: `window.EW_BUN_CHECK_EVERY`.
- Sandbox lesson: at 0.5 fps a group never reaches "5 changes in 2 s", so it re-records every frame instead of demoting; the shell
  drew classic there for that reason (not the texture shrink). With the cars out the sandbox finally matches the Mac's shape.
- three r186 facts worth keeping: `RenderObject.getMonitor()` is the node builder state's observer (shared per shader);
  `createBindings()` reuses shared bind groups per builder state; `needsRefresh` returns SHARED once per render per monitor.

## THE STILL WALK (2026-11-14, Disaster City, after THE UNSEEN LAMP)

mondo: "Still really slow and laggy ... there have to be multiple huge performance saves that you are missing" (7.3 fps, CPU 129.5 ms of
which submit 69.3: ~60 ms a frame was NOT the draw).

- What it was: three's `scene.updateMatrixWorld()` (once a frame since THE ONE MATRIX WALK) composes + multiplies the matrix of EVERY
  object, drawn or not, moved or not. The city has 59,082 objects; ~300 move (people, 16 cars, doors). Cloud Chrome: 21-45 ms a walk.
- THE STILL CHUNKS (same day) did nothing for the walk: `matrixWorldAutoUpdate = false` on a group only skips that group's own
  multiply, three recurses into the children regardless (36,145 objects under off-camera chunks were still walked). Lesson: read
  three's method before trusting a flag.
- The fix (`_hqStillArm / _hqStillUpdate / _hqStillSceneWalk`, three-renderer.js before `_hqChunkRules`): in a chunked room the shell
  group and every chunk group (prop plots, rooms, fence plots) carry their own `updateMatrixWorld`, used ONLY inside `_hqFrame`'s one
  walk (`_hqStWalk`); any other caller gets three's walk. Off-camera chunk: nothing. Drawn group: per direct child a 10-number compare
  of position / quaternion / scale; changed = walked now and for 4 s after (HQ_STILL_HOLD_MS); a child that got an `add` under it
  (the Object3D.add hook, `_hqStillAdded`) = walked that frame; the rest in slices, all of it every 500 ms (HQ_STILL_SWEEP_MS), a child
  whose subtree checksum changed joins the movers (inner parts: wax, fans, sway pivots, bones). Group moved / chunk back on camera =
  whole group twice (seeds the movers).
- Known limit: an INNER part that starts moving with no add and no move of its placement starts up to 500 ms late the first time.
  A mover that must not: `_hqStillWake(obj)` (also `ThreeRenderer.hq.dev.stillWake`).
- `_hqBatchCheck` no longer force-walks the shell + prop groups every 500 ms in such a room (it was the whole city twice a second).
- `_hqChunkTick`: an out chunk is re-walked only when something joined THAT chunk (was: any add anywhere, e.g. a gun flash).
- Lens: new line `Matrix walk N ms/frame · still groups …`. Counts: `ThreeRenderer.hq.dev.still()`. Off: `window.EW_HQ_STILL_OFF`.

## THE UNSEEN LAMP + THE SCANS ON CHANGE (2026-11-14, Disaster City, his 7.3 FPS readout)
His Mac after THE LAMP'S REACH: CPU 129.5 ms (submit 69.3), shadow 776 of 1,056 draws / 3.22M tris, "0 re-records/s".
A CDP CPU profile of the city in the cloud browser (harness `/profile` endpoint, `scratchpad prof_an.js`: self time folded
onto the nearest game function) showed the 60 ms outside the draws was whole-scene walks (37,000 objects) on timers.
- **THE UNSEEN LAMP (`_hqHeroGate`).** The 776 shadow draws were the hero lamp's six cube sides drawing the nearby instance
  batches + merged batches classic (one batch spans a 42 m plot; the lamp reaches 3.5 m), every frame, with the lamp streets
  away. A point lamp whose reach sphere (x1.15) is off the camera has its map held; it redraws the frame the sphere is back.
  Off: `window.EW_HERO_SHADOW_UNSEEN = true`.
- **The scans, now on change** (`_ewAddCount`: every Object3D.add counted; zero adds a frame standing still in the city):
  the hero lamp's caster list (was a scene walk every 100 ms; now on an add, and every 2 s); a prop chunk's sphere
  (`Box3.setFromObject` of the chunk every 4 s; now on an add / count change, and every 60 s); the LOD list (`_hqLodScan`
  every 2 s; now on an add or a landed level `_lodLandN`, and every 30 s); CSS2DRenderer (three scene walks a frame; skipped
  while the scene holds no label, `window.EW_CSS2D_ALWAYS`); THE MEMORY BUDGET over its cap with nothing free to drop
  (`_mmLive` every 4 s; now waits 30 s); the pixel mask's timed scan 400 -> 1500 ms (adds still re-scan at once).
- Left, in order: the shell is ONE group of 10,000 pieces (matrix walk, bundle check 7 ms, every pass) -> chunk it like the
  props; the static batch's forced matrix walk every 500 ms; Firefox's cost per draw.

## THE HELD KEEP THE CAMERA (2026-11-15, mondo: "trees and other props are moving when i move my camera ... its in door hq too")
- **Cause**: THE COPIES REST (#1409) let instanced batches be HELD in the quiet replay (`rpReplay`). The frame's camera sits in
  SHARED uniform buffers (one per set of shared values a shader reads); three writes each when the first object reading it is
  refreshed in a render. The instanced shaders read a set of their own, so with every batch held nobody wrote it: instanced props
  were drawn with the camera of up to 20 frames ago (glued to the view on a turn, then snapping home). Game-wide (HQ, city, sites).
- **Fix**: `rpShared` — the first held object of each shared bind group gets its SHARED part refreshed in every render
  (`updateSharedForRender`); the rest stay held. Off: `window.EW_BUN_HELD_NO_SHARED`. Count: `_ewBun.rpShared`.
- **Proof** (cloud browser, WebGPU, main hall, camera turned 70 degrees, the FIRST drawn frame against the settled one):
  fix off 1.8-2.3% of pixels differ (lamps, boxes, chairs at their old screen places); fix on 0.1%.
  `/mnt/project-files/props-move-camera-20261115/`.
- **How to test a camera-stale bug**: `teleport` `face` is in DEGREES. Rest 30 drawn frames, then in ONE eval teleport and
  allow one drawn frame (harness `__ph.draw.mode='demand'; frames=2`), screenshot, draw 30 more, screenshot, diff. A test that
  lets undrawn ticks pass, or a 1 degree turn, shows nothing.
- **Rule**: anything that skips an object's refresh in a replayed bundle must still refresh the shared buffers it reads.

## THE CRASH TRAIL (2026-11-15, mondo: "Crashed inside the door main hall/lobby", Firefox M1 WebGPU, no error in the console)
Not reproduced, cause NOT found. What was ruled out by reading: the `[terrain] bridge ... headroom` lines in his log are the
survey worker warming every room's floor plan from the main menu (map.js `_hqSurveyWarmAround`, started by the arrival
warm); Disaster City's plan compiles in 12 s and is 13 MB, so it is not a memory spike. The 681 Urban Decay sheets
(PR #1426) are names for the editor's picker, loaded lazily. His log had no `[HQ] entered` line, so that console was
either from before the hall landed or from the load after the crash.
What shipped (index.html only, THE FREEZE TRAIL grown): a session records how it ended (`clean` on pagehide, `frozen`
when the picture stops 5 s+ while timers run), where it was (`ThreeRenderer.hq.room()`, the model memory, `gpuStatus()`),
and the `[HQ]` / `[MENU]` / lab sweep console.log lines. A session that did not end cleanly is printed at the top of the
next load's console as one `[CRASH TRAIL]` block (so his usual console paste carries it) and kept in localStorage
`ew_freeze_trail_hist` (last 3; ?ewdiag=1 lists them). Read the block first on any future crash / freeze report.

## THE HOLDERS (2026-11-15, the main hall crash, second pass)
His F3 in DOOR HQ: `MEM 1726/700 MB` in the Foyer, `2047/700 MB` in the Main Hall (Firefox M1 WebGPU): three times the budget
and climbing through the door, the best lead for the crash. THE MEMORY BUDGET can only drop what nothing drawn wears, and in the
walk it never drops unit models, so "over the budget with nothing free to drop" was silent. three-renderer.js `_mmReport`: once
per room, when over the budget with nothing to drop, one `[MEM]` console.warn block: the props / unit-model split, how much is
worn by something drawn, the built stage parts, the 14 biggest props and 10 biggest unit models (LIVE / idle).
`ThreeRenderer.hq.memTop()` gives the lines on demand. Read-only; nothing is dropped differently yet. NEXT: read his block, then
cut what holds the memory (candidates: unit models never dropped in the walk, too many stage parts built, the menu scene kept).

## THE UNDRAWN MAPS (2026-11-15, the main hall crash, third pass: MEM 2047/700 MB)
Measured off the CDN files (no browser): the Main Hall + the Foyer place 69 distinct prop keys; 45 are Meshy `_texture.glb`
files that each ship three 2048 x 2048 sheets (colour, normal, metal + roughness) = 64 MB a file by the readout's count
(the security camera: nine sheets, 193 MB). Sum about 2.86 GB counted, of which only the colour sheet (a third) is ever drawn:
`_hqPropMatPick` draws a prop as a Lambert on `sm.map` alone. The loader still decoded all three and the cache held them.
Fix: three-renderer.js `_hqPropDropPbr(sm)` runs once per file material right after its room material is made: normalMap,
roughnessMap, metalnessMap, aoMap are set null, disposed, and their ImageBitmap closed (unless a kept sheet reads the same
source); the file material becomes matte. `_mmStale` makes `_mmRead` count the cache again. `hq.mem().undrawn` = sheets let go.
Off: `window.EW_KEEP_PBR_MAPS = true`. NOT run in a browser (repo rule); whether this was THE crash is not proven, it is the
memory his readout showed. The readers of a file material's normalMap are creator hair / wings (unit cache) and the gem / key
picks (their own files), none of them a room prop. NEXT if the hall is still far over budget: the unit models (also three
sheets each, also drawn as Lambert), and stripping the two sheets in the .opt.glb bake so they are never downloaded.

## THE ROOM NEXT DOOR (2026-11-15, mondo: "the lighting isnt on at first and suddenly turns on as i walk through the door")
- Seen: from the Foyer the Main Hall was dark with hard lit strips; one step through the door it was fully lit.
- Cause: THE ROOM-BOX AO (`_hqAoHook` GLSL, `_ewNodeAo` node renderer). Its box is the room you STAND in (`_hqAoArm`,
  re-armed at every `_hqStageSwap`), but the shader runs on everything drawn. A point outside the box read as hard
  against both walls and the ceiling, so every joined room seen through a door was drawn at the clamp (0.3 of its
  colour), bar the strips in line with the box's own walls. The crossing swapped the box and the room "turned on".
  Not the lamps, the rig, the lamp budget, the key shadow, the look or the fog (all measured the same on both sides).
- Fix: outside the box (past 0.15 of the reach, about 8 cm) the walls and ceiling shade nothing; the floor contact
  term stays, as in a round room. No lights added, no memory touched. Applies to every box room on a stage.
- Left as is: a box room's own corner shade only shows while you stand in it (small, near its walls).
- Proof: /mnt/project-files/hall-light-pop/. Cloud repro: WebGPU harness, enter central_egress, wait for the foyer,
  teleport {deg:195,r:22.5}, first person at {x:0,z:-3.05}, lookAt(4,-20,0).

## THE WALK DROPS UNIT MODELS TOO (2026-11-15, the main hall crash, fourth pass)
His [MEM] block after THE UNDRAWN MAPS: `1212 of 700 MB` in central_egress (was 2047): props 257 files 934 MB (worn 535, idle
399), unit models 56 files 278 MB (worn 81). The menu already held 577 MB / 216 files before the building. The idle props go by
the existing budget once 120 s idle (the block printed at the first tick, before that); the unit models were never dropped in
the walk. `_mmTick` now lists `_unitGlbCache` too: not worn (geometry, material or colour sheet, `_mmWorn`), not named by a
live rig / parked rig / roster / `H.chars`, idle `cacheIdleMs` -> `_mmRigEvict`. Never: the animation libraries, anything under
`/characters/creator/`. Off: `window.EW_WALK_KEEP_UNITS`. The [MEM] line now says whether it is dropping. Not browser-run.
STILL OVER after this: the 535 MB that IS drawn is 2048 x 2048 colour sheets on small props (camera_01 = 65 MB for three
materials, each lava lamp part 21 MB). Getting under 700 needs smaller sheets on small props (a look decision, his) or a bigger
budget. Spell props (Spear.fbx 22 MB, Christmas.dae 21 MB, halloween.fbx, top_fangs) are `_ewOneFile`, held by the weapon cache.

## THE SMALL PROPS (2026-11-15, the main hall crash, fifth pass; mondo "sure")
After THE UNDRAWN MAPS the hall still drew 535 MB of 2048 x 2048 colour sheets on small props. three-renderer.js
`_hqSmallPropCap(url, root)` runs where a misc model lands (both landings): a DOOR_HQ.catalogue file whose largest placed
size (max over its catalogue rows and every room prop row's `h` / `span` / `size`, turned into the model's longest side by
its box) is up to 0.6 m gets its colour sheet drawn down to 512 px, up to 1.15 m to 1024 px (`_capModelTextures(root, cap,
['map', 'emissiveMap', 'alphaMap'])`, new `only` argument). Bigger, a pack `node` piece, a row with a free `scale`, or no
size: untouched. In the hall + foyer: 18 files to 512 (papers, mug, pen, stapler, folders, security camera, fan, nameplate,
box, speakers, CRT, picture b, exit sign, hook rail), 11 to 1024 (pictures a/c, wet floor sign, folding / teal / office chair,
mop bucket, boxes, coffee table, railing, plant, cabinet, long hook rail), desks and everything larger full (preview:
scratch caps.js off the CDN files). R2 files untouched. Off: `window.EW_NO_SMALL_PROP_CAP`. `hq.mem().smallCapped`.
Not browser-run. If he says a prop reads soft: raise its size class here, do not turn the cap off for all.

## THE CITY AT 5.5 GB: THE LEAVE SWEEP + THE NEAREST SHEET READ WITH DERIVATIVES (2026-11-15)
mondo: "crashed going into camelot from the woods clearing". The trail of the session before: Disaster City at `[MEM] 5716 of 700 MB`
(props 680 files 5412 MB, 4725 MB of it worn), WGSL errors `no definition in scope for identifier: nodeUniform1_sampler`, one
`execute_bundle` validation error naming `PointShadowDepthTexture`. Nothing here was run in a browser (RULE #1c).
- WHY 5.5 GB (measured in Node off the CDN files: `DOOR_HQ.rooms.site_prebuilt_downtown_streets.props` -> catalogue -> GLB image
  headers): 5411 prop rows, 505 keys, 431 files; about 240 Meshy files wear one 2048² colour sheet (21 MB counted each) = 5035 MB of
  colour sheets. THE SMALL PROPS (0.6 m / 1.15 m) only brought that to 3723 MB: the city's props are furniture-sized.
  `_hqSmallPropCap` 1024 class widened 1.15 m -> 2.5 m: 1819 MB (61 files at 512, 235 at 1024, 57 full: statues, machinery,
  couches, the conference table, palm trees, the boxing ring). A soft-looking prop = raise its class, never switch the cap off.
- WHY IT WAS NOT GIVEN BACK: `_mmTick` only runs while a room stands ready, waits 120 s idle and drops 6 files a 4 s sweep. Between
  rooms nothing dropped, so the city's files were held while the Woods loaded and both while Camelot loaded.
  · `_mmLeaveSweep()` at the end of `_hqLeave` (not on a hand-over to a battle, not on a dissolve): over the budget, every file
    nothing drawn wears goes at once, oldest first, down to 85 %. Under the budget nothing is touched. Off `window.EW_NO_LEAVE_SWEEP`.
  · `_mmTick` far over (sum > 1.5x budget): idle wait 15 s, 48 files a sweep, next look in 6 s.
  · `_mmListRigs(H, live, list)` = the unit-model rows, shared by both.
- THE SHADER ERROR: three 0.186.1 WGSL declares no `<name>_sampler` for a texture with min AND mag NearestFilter
  (`isUnfilterable`), but `generateTextureGrad` / `generateTextureBias` still write `textureSampleGrad(tex, <name>_sampler, ...)`.
  The ground materials read their sheets with `.grad(gx, gy)` (`_ewNodeTerrain`, the calm fluid), so a nearest ground sheet made a
  shader that did not compile (that ground did not draw). `_ewGpuNearestGrad(r)` (beside `_ewGpuSafeBindings`) patches the node
  builder's prototype once: an unfilterable sheet read with grad / bias goes through `generateTextureLod(..., '0')` (textureLoad,
  what a nearest sheet with no mips is anyway). Counter `gpuStatus().nearestGrad`. Off `window.EW_NO_NEAREST_GRAD_FIX`.
- THE BUNDLE ERROR, NOT FIXED: the trail cut the line at 240 chars ("Texture with 'PointShadowDepthTexture' lab"). Read: a render
  bundle replayed a bind group whose point-shadow depth texture had been freed (`destroyTexture` is hooked -> `_ew_bunFree`, but the
  group only re-records on the next tick, so a free after the tick replays once). Seen once at 445 s. index.html's trail now keeps
  900 chars of a GPU / shader error and the whole `[MEM]` block (3200), so the next trail says the reason.

## THE BUILD IN ONE GO (2026-11-15, the real cause of `nodeUniform1_sampler`)
mondo's next trail (build woodsretire-01, the grad fix live) still had the error, and with 900 chars kept the line reads
`nodeVar0 = textureSample( nodeUniform1, nodeUniform1_sampler, ( object.nodeUniform2 * vec3( uv, 1.0 ) ).xy )` on MeshPhong /
MeshLambert: a material's own `map`, a plain read. THE NEAREST SHEET READ WITH DERIVATIVES above was a wrong reading of a line
cut at 240 chars (its patch is harmless and stays).
- CAUSE (read in three 0.186.1, not run): `MaterialNode` keeps ONE texture node for `material.map` for all materials
  (`_propertyCache`), repointed by `ReferenceNode.updateValue()` at setup and on every drawn object. `NodeBuilder.buildAsync()`
  (used by compileAsync / the async pipeline path) awaits `yieldToMain()` after each shader stage, then `buildCode()` lists the
  bindings (`needsSampler = !isUnfilterable(node.value)`). A frame drawn in the gap repoints the node: text written for a smooth
  sheet, bindings listed for a Nearest one (or the reverse) = "no definition in scope for identifier <name>_sampler".
- FIX: `_ewGpuNearestGrad`'s builder hook also replaces the prototype's `buildAsync` with `build()` in one go (resolved promise).
  Counter `gpuStatus().syncBuilds`. Off `window.EW_ASYNC_NODE_BUILD`. Cost: a shader's build no longer yields mid-way.
- MEMORY, same trail (Camelot Keep 895 of 700 MB, 607 MB idle, "nothing idle long enough"): `_mmTick` over the budget at all waits
  30 s idle (was 120); `_mmLeaveSweep` goes down to 50 % of the budget (was 85 %), the next room loads on top of what is kept.
- NOT TOUCHED: `computeBoundingSphere(): Computed radius is NaN` entering site_prebuilt_camelot_kingdom (the Camelot plot build).

## THE NATURAL ROCK — cliffs and far mountains without the repeat (2026-11-15)
mondo on the Hollywood Hills pictures: "the sides/cliffs texture looks too repeated, it needs to look more natural". Seen on screen after
(playtest_city.js, the Hills' cove + canyon, the Mountains' lodge + scree).
- CAUSE: the rock sheet (`rocks_5` = calm_rock) is one even pattern of cracks at one size. A steep face already read it without a repeat (ntRead),
  but it was still a wall of same-size cells; rock PAINTED on a gentler slope (terrain.paint) was the plain sheet, a tile a square; the land past the
  edge (_hqBuildEdgeLand) repeated one small sheet up a whole range.
- three-renderer.js `_hqTerrainMat`: a natural cliff sheet (the calm table's `noTile` list) is mixed 42 % with itself read 3.4 x larger and its tone
  drifts over the land (`natDrift`, two noises of about 40 m and 8 m); a painted natural sheet is read with ntRead and takes the same drift
  (`palNt`, per palette sheet; a paved / urban sheet is untouched). The node renderer's twin reads `palNt` / `natC` off the terrain tag.
- `_hqBuildEdgeLand` matFor: the far land's sheets drift in tone; rock and sea cliff are also mixed with themselves read 3.7 x larger (WebGL only:
  an onBeforeCompile on the Lambert material; the node renderer keeps the plain sheet).
- Every terrain room gets it (not only the Hills). Cost: up to three more plain reads on a cliff pixel. Kill switch `window.EW_NO_NATURAL_ROCK`.

## THE SLOW PROBES: probe-fast.js + THE SEAT'S SHARE (2026-11-16, mondo: "the screenshots and probes run slow as fuck")
Measured in the cloud container on the Disaster City (729 files, 5,296 props, every file already in the probe's disk cache):
- The software GPU (SwiftShader) drew the room at 0.3-0.5 FPS (7,000-9,000 draw calls, 1-2 M triangles). Mesa llvmpipe: 0.8-2 FPS.
- `page.screenshot` took 20-45 s EACH: ~10 round trips to a page whose main thread sits inside a 2-3 s frame. With the game loop
  held for the capture: 0.2-2 s.
- The load never finished in 6 minutes. CPU profile of the page while loading: 74 % drawing the room UNDER the load card (the files
  land between frames: 4 of 719 after 70 s), 20 % `getImageData` (ui.js `_alphaScanSprite`, a GPU-backed 2D canvas read back through
  the busy software GPU; `--disable-accelerated-2d-canvas` ends it). With the drawing off, HALF of what was left was
  `_hqSeatTabletops`: `_hqSeatLater` ran the pass 120 ms after the first model that asked, so with files landing all the time it ran
  back to back for the whole load.
- Harnesses with no route of their own loaded the LIVE R2 scripts and played on the red CODE MISMATCH page.
The fixes: `probe-fast.js` (repo tooling; all 30 harnesses launch through it: llvmpipe on its own Xvfb, the held screenshot,
`roomReady` = the gate + a quiet network with the drawing off until ready, the checkout's scripts for cdn.entropywars.net) and, in
the game, THE SEAT'S SHARE: three-renderer.js `_hqSeatLater` waits 12x the last pass's own cost (120 ms .. 5 s; `_hqSeatCost`, reset
per room), so the pass stays under a tenth of the main thread on any machine and the last model still gets its pass. Players get
that part too (a big room's load is shorter on a slow CPU). After: the city's files in ~95 s, ready in ~170 s, three pictures by
~200 s. What is left is the room's real work on a CPU-only machine (GLB parse, texture upload, `_hqWarmRun`, the still-matrix walk).
Not done, ideas only: the game could skip drawing under an opaque load card for players too (needs the shader warm-up kept).


## THE HILLS IN THE CITY'S ROOM — the ground zones, the dead strip, the numbers (2026-11-16, second side)

mondo 11-16: "make Hollywood hills a part of disaster city ... the whole point is to be able to look over the city". The Hills are 36 rows of
squares north of the city's plots in `site_prebuilt_downtown_streets` now (areas-complexes.md "THE HOLLYWOOD HILLS ARE PART OF DISASTER CITY").
Three engine pieces came with it:
- **THE GROUND ZONES** (three-renderer.js `_hqGroundZones`, `_hqTerrainTiles`; data.js `HQ_GROUND_RULES.paintMax` 8 -> 16): `terrain.zones:
  [{ x0, z0, x1, z1, floor, cliff, path, pal, floorTint, cliffTint, pathTint, floorColor }]`. Inside the box the field wears the zone's own floor /
  cliff / path sheets and its own eight painted sheets. The shader still reads 8 painted sheets a material (11 samplers with the three role
  sheets); the room's palette may be 16 long, and a zone's tiles map a node's sheet to the zone's slot. The tiles are cut on the zone's line
  (a quad is its middle's zone). A zone's material is made by `_hqTerrainMat` from a copy of the room's info, so the node renderer gets it
  through the same `_ewNodeTag`. One more ground material + one more program a zone. `EW_HQ_NO_GROUND_ZONES` = off (the zone wears the room's sheets).
  This is also the way to a ground sheet per city district (the note "the palette is FULL at 8"): a zone a district.
- **THE DEAD STRIP** (`_hqDeadStrip`): where `edges.<side>.inset` starts the land past the edge on the room's old line, the field under that land
  is not put in the mesh (quads more than 2 m past the line). The city: the 70 m west strip (drawn, unseen, since Bayside's beach grew the room)
  and the new 126 m south strip. Heights, walker and edge land read the same ground. `EW_HQ_DRAW_DEAD_STRIP` = draw it again.
- **`edges.n.back`** without `land` (`_hqEdgeLandFn`): how much of the made-up range stands past a north side (the city 0.35, behind the Hills' crest).
- **THE NUMBERS** (cloud browser, Mesa llvmpipe, the same two views before and after: x 105 z -190 y 12.4, first person, looking north up the
  mountain road and looking south down it; frames drawn in 30 s; before = main 4e39efb + newer, after = this change):
  looking NORTH (the Hills now fill that view): 49 -> 33 frames; looking SOUTH (no Hills in view): 19 -> 17 (16 before the dead strip was cut).
  Meshes in the scene 43,109 -> 44,352 (+2.9 %); visible in the north view 12,346 -> 12,614 (+2.2 %). The field is 741 x 869 nodes (was 741 x 581),
  a third of it not meshed. The software GPU pays for triangles and pixels, his Mac for meshes fed to the GPU (see THE SPLIT STACK), so the north
  view's drop there is the real hillside's triangles (126 x 546 m at 0.875 m a node in place of a coarse far mesh); on his Mac expect the +2 %
  meshes. NOT measured on his machine: his F3 on the mountain road looking north is the number that counts.
- If his F3 says the Hills cost too much: (1) a coarser lattice for a zone (`zones[].res`, not built: the field is one lattice); (2) the 95 oaks +
  5 palms are single `tree` rows (the thicket's instanced trees were the old room's generator).

## THE JOINED GLOWS (2026-11-18, the 60 FPS thread, restarted; mondo's F3: 36 FPS, 2,126 replayed meshes, "shell rest 296 (1 groups)")

- The 216K "chars" triangles in that F3 are six bodies counted twice (scene pass + style mask), ~18K each: normal. No character
  model has a distance LOD (the 11-14 `.opt.glb` copies are smaller files, same triangles).
- What "shell rest" was (census in the cloud, WebGPU): 386 additive glow SPRITES (`_hzGlowSprite`: street lamp halos and the
  like), each on its own material, all on ONE glow picture, hung in the shell group itself = replayed wherever the camera looks.
- `_hqGlowOk` / `_hqGlowKey` / `_hqGlowMat` / `_hqGlowGeo` (three-renderer.js, beside THE LOOSE PIECES): in a big room's shell the
  static batch scans sprites too; glows that share picture + blend + square join into ONE mesh per 96 m square (hung in the
  square, culled with it): a quad per glow, centre / size / colour+opacity in the points (`ewGc`, `ewGs`, `ewGk`), drawn by
  three's SpriteNodeMaterial (positionNode = centre, scaleNode = size, colorNode = materialColor x ewGk), which faces each quad
  exactly as a sprite. Additive + no depth write = order-free, so the sum is the same. Never: breathing glows (`_hzGlowPulse`),
  `_ew_night` lamps, turned / off-centre sprites, changers out. A later change hands the square's glows back (the batch's own
  watch: material snapshot, visible, parent, matrix). WebGPU only. Off: `window.EW_HQ_NO_GLOW_BATCH` before the room.
  Lens: "glows, joined N" in the squares line.
- PROOF: cloud (WebGPU on SwiftShader, counts): 286 glows -> 41 meshes (29 in view at the spawn), "shell rest" 296 -> 10, worst
  place difference 0.0008 units. Picture: standalone three 0.186.1 page, 40 random glows vs the joined mesh, render-target
  readback: max 3/255 on 7 of 307,200 channels (summing order), the glows themselves change 59,357 pixels.
- Tried and dropped: instance cells at 128 m (in view 526 -> 588 meshes: more cells reach the view); signs stacked by rounding
  their canvas width up (far copies differ, up to 101/255 on letter edges). Signs of the SAME canvas size in one stack (exact)
  are written but not shipped yet (scratchpad diff), not counted in the cloud.
- Cloud harness: `EW_PROBE_GL=webgpu` in probe-fast.js (the flags that keep WebGPU alive headless; counts only, picture black;
  the device still gets lost after a while in the full city, so no compile proof there). The full city with real sheets is
  ~10 GB in the cloud renderer: shrink GLB bitmaps (createImageBitmap hook) or it is killed.
- WHAT IS LEFT by the cloud's squares line: cut-out signs ~420 + opaque sign canvases ~88, many looks ~140 (multi-material
  pieces: split per material, then they stack), instance cells ~520.

## THE TICK LENS LINES (2026-11-18, Disaster City 60 FPS thread)
mondo's Shift+F3 after the joined glows: 1,748 meshes but still 35.5 FPS; the frame is our JS now (CPU 24.2 of 28.2 ms). The
biggest line was "doors + residents + scene" at 4.3 ms. `_hqFrame` now marks each tick on its own lens line: walker (seam),
portals + gun doors, scene moves + drop + cut beside, rounds (walking people), residents, ladder, crowd near, awareness + marks,
grass field, scene door + key + cast. No change on screen. Read the code first: residents / crowd / awareness picks are already
throttled (300-400 ms), so the per-walker rounds tick and the scene moves are the likely cost; his next readout says which.

## THE NAV GRID (2026-11-18, Disaster City 60 FPS thread)
His Shift+F3 after the tick lens lines: "tick: rounds (walking people)" 1.9 ms, the biggest tick. Each walking townsperson asks
`_hqNavQuery` for the floor up to three times a frame, and `_hqBlockersUnder` read EVERY blocker in the city for each ask. Now the
people's own list (`_hqNavStatics`) gets a grid of 8 m cells (`_hqNavGrid`, rebuilt when that list changes); an ask reads its cell
plus the blockers seen moving (1,500 positions re-read a frame; a blocker that moved or grew leaves the grid for good), in the list's
own order, so the answer is the same. Node check on 5,000 random discs / turned rects / model boxes: 0 of 6,000 asks differ, 39x
faster. The officer's walk and the ladder keep the whole list. Off: `window.EW_HQ_NAV_GRID_OFF = true`.

## THE HIDDEN CELLS (2026-11-18, Disaster City 60 FPS thread)
"mask: setup + lights + sort 2.6 ms" on his F3 was not the mask: the instance pass's sync (`_hqInstSync`, the scene's
onBeforeRender) runs once a frame inside the FIRST render, and the model mask renders first. It read ~15,000 copies (the quiet
ones every 4th frame) although 351 of 414 instance cells were hidden (off the camera / past far). A batch whose cell is hidden
draws in no pass that frame (the sun's own chunks re-show only shell cells and door chunks), so its copies are skipped and the
batch syncs in full (`qN = 0`) the first frame its cell is shown; the sync runs before that frame's first draw. Off:
`window.EW_HQ_INST_SYNC_HIDDEN = true`.

## THE CHECK'S + THE WALK'S SPLIT (2026-11-18, Disaster City 60 FPS thread)
His F3 after THE NAV GRID + THE HIDDEN CELLS: 35.1 -> 42.6 FPS (frame 28.2 -> 23.6 ms; rounds 1.9 -> 0.4, "mask setup" 2.6 -> 1.0).
Left on top: bundle replays 3.9, bundle check 2.3, matrix walk 2.1. Two lens lines (lens open only) say where the last two go:
"Bundle check by group" (each group's walk in `_ewBunTick`, ms a frame + meshes) and "Matrix walk by group" (`_hqStillSceneWalk`
does the scene's step of three's walk itself and times each top child; keeps `_hqWalkHook`'s reader and `_css2dRender`'s mark).

## THE MOVERS STAY OUT (2026-11-18, spikes thread)
mondo's Shift+F3 in Disaster City (23.4 FPS, worst 99 ms; three minutes earlier at the same spot 42.6 FPS): "bundle check 15.2"
(was 2.3), "scene: projection walk 4.8" (was 0.7), and the shell re-recorded 96 times, 70 of them "movers" (a piece the still walk
saw move going out of the shell's recording, or coming back 4 s after it rests). Each start and each stop cost a shell re-record
(three projects all ~10,000 children that frame) and a full check of the shell (`_ew_bunDirty` wakes it out of THE QUIET GROUPS).
Now (`_hqStillUpdate`): a piece comes back into the recording once; if it moves again it stays drawn outside the recording for good
(`_ew_bunOutS`). Lens: "movers kept out N" at the end of "Re-recorded most". Off: `window.EW_BUN_OUT_RETURN_ALWAYS`.

## THE HIDDEN PEOPLE (2026-11-18, Disaster City 60 FPS thread)
His F3 with the split lines: "Matrix walk by group: hq_part 2.31 · hq_instances 0.75"; "Bundle check by group: downtown_streets
shell 1.22 (10)" (the shell's ~10,000 children walked for 10 meshes; it is quiet-skipped only once its re-records stop: THE MOVERS
STAY OUT, PR #2107, other thread). The room holds 122 rigs, 22 animating: three's walk composed every bone of every hidden body
(residents past the drawn count, the crowd past its cap, a scene's taken-out cast) each frame. `_hqCharGroupMW` (the walk room's
charGroup's own updateMatrixWorld, armed in `_hqStillSceneWalk`, walk frames only) leaves a hidden body as it stands and walks it in
full (force) the first frame it is shown, before that frame's draws (visibility is set in the ticks, before the walk). Lens: the
Matrix walk line ends "N hidden people left as they stand". Off: `window.EW_HQ_CHAR_MW_ALL = true`.
- 11-18 correction: his next F3 (42.8 FPS, worst 38 ms after the spikes thread's #2107/#2109) showed no "hidden people" tail: "skinned 92 / rigs animating 12" counts skinned MESHES (a body is several), not rigs, so there were few hidden bodies; THE HIDDEN PEOPLE stays (cheap, exact) but bought little. "Matrix walk by group" now splits two more levels below each plain top group (`hq_part/<part>/<group>`, "(still)" = a still-walk group) to find the 1.8 ms in hq_part.

## THE MERGED QUARTER (2026-11-18, Disaster City 60 FPS thread)
His F3 at 45.5 FPS: "Matrix walk by group: hq_part 1.70 · hq_part/Group (still) 1.00" = the city shell's still walk comparing
~10,000 children's poses every frame. A child THE STATIC BATCH holds (`_ew_bRec`) is not drawn itself and the batch's watchdog
(`_hqBatchCheck`, rolling over seconds) is what notices it moved, so `_hqStillUpdate` compares a merged child on one frame in four
(its turn by its place; never skipped when it is new at its place, fresh, woken, a mover, or in the sweep slice). A moved one becomes
a mover and is walked every frame as before. Off: `window.EW_HQ_STILL_MERGED_EVERY = true`. The shell's bundle check (1.05 ms) is
the other ~10,000-child loop; it rests only when the shell stops re-recording ("merge 17" left).

## THE SLOW FRAMES + THE NEAR LIST (2026-11-18, spikes thread)
His 07:06 F3 during drops (26 FPS, worst 102 ms) had a new top line "tick: walker 7.2" (0.1 in steady play), "Static batch ... watch",
400 draws held. The lens averages could not say which frames.
- Lens "Slow frames": every gap of 50 ms+ between two frames, with the previous frame's JS and its three costliest parts / inner steps
  (last 6). A gap with little JS = the browser (GC, GPU, compositor).
- Lens "Inside the ticks": `_lensSub(k, t)` = a tick's own steps (kept out of the parts sum); `_hqTickWalker` marks stuck watch,
  modes, portal sweep, step (floor + blockers), carry, jump + landing, turn + place, swim check, climb check (prefixed "walker:").
- `_hqStuckFree` (THE WAY OUT OF A COLLIDER) asked the floor up to 2,560 times over EVERY blocker of the room (the officer's walk keeps
  the whole list): now the search swaps in the blockers within its 8.6 m reach. Off: `window.EW_HQ_STUCK_FULL_LIST`.

## THE SPIKES, ROUND 4 (2026-11-18, spikes thread; from the "Slow frames" lens line)
His 07:18 / 07:19 F3s named the slow frames: "tick: ladder 12.3" every frame (10.9 FPS), "tick: awareness + marks" 25 ms frames,
"tick: memory budget" 91 / 36 ms, "tick: prop chunk sweep" 96 ms (and "mask: setup" 73, "bundle check" 81: the 60 FPS thread's code).
- THE LADDER ON THE NAV GRID: `_hqLadderQuery` (a running / chasing / homing body's floor asks) uses `_hqNavStatics()` (THE NAV GRID's
  8 m cells) in place of its own people-less copy read whole. Off `EW_HQ_LADDER_OWN_LIST`.
- THE NEAR LINE: `_hqLosClear` reads only the blockers within half the line's length of its middle (once a line, not once a 35 cm
  sample). Off `EW_HQ_LOS_FULL_LIST`.
- THE SWEEP'S SHARE: `_hqPropChunkSweep` moves props into chunks 3 ms a frame at most, the rest next frame. Off `EW_HQ_PC_SWEEP_ALL`.
- THE DROPS SPREAD: `_mmTick` queues its drops, two a frame (`_mmDrain`; a file used again since the pick is kept); the worn walks stop
  at a file's first worn piece (`_mmWears`). Lens "Inside the ticks" gains memory: read / worn list / props list / unit models list /
  pick / drops. Off `EW_MM_DROP_ALL_AT_ONCE`.

## THE RIG GROWN AT THE DOOR (2026-11-18, Disaster City 60 FPS thread)
The spikes thread's "Slow frames" line (his 07:18/07:19 F3s) showed frames with "bundle check 81 ms" / "scene: bundle replays 32 ms"
and "mask: setup + lights + sort 73 ms"; the lens said "one rig: 2 grows". A point-rig grow (`_ewRigTick`, steps of 4 when a 9th /
13th / ... lamp is in view) is a new light list: every shader of the scene again and `_ewBun.epoch++`, so every recorded group is
walked and re-recorded that frame. In a big chunked room (`_hqChunkBig`) the walk scene's point rig now takes HQ_RIG_PREGROW_P = 20
slots on its first frame, behind the card; the spare slots stay dark (intensity 0; THE LAMP'S REACH skips them). The rig is one,
shared, and never shrinks (as before). Off: `window.EW_RIG_NO_PREGROW = true`.
- (2026-11-18 later) "Slow frames" entries also say how many bundle groups that frame re-recorded and "epoch moved" (a freed
  resource / a rig grow re-records every group); "Inside the ticks" gains camera: boom march / feel. His 07:34 F3: the ladder,
  awareness, memory and sweep spikes are gone; left: bundle replays 26-82 ms and check 58 ms frames (60 FPS thread), one
  "tick: camera 69 ms" frame (no lazy work found in the camera; likely a GC landing there: the new split will say).

## THE BUNDLE SPIKES (2026-11-18, Disaster City 60 FPS thread)
His 07:34 F3 "Slow frames": "scene: bundle replays 82 / 36 / 26 ms", "bundle check 58 ms". A replay spike is three RECORDING groups
(a re-record draws every mesh of the group into a new bundle). Lens line "Bundle spikes (last 6)": each `_ewBunTick` that took
6 ms+ or re-recorded 300+ meshes, with groups walked, groups re-recorded (+ meshes), the causes (tree / values / lamps / frees /
lod / cold / rests), LAMPS MOVED, and the three biggest re-recorded groups. Lens open only.

## THE ONE WORN WALK (2026-11-18, spikes thread)
His 07:44 F3 "Slow frames": "tick: memory budget 44 ms" = "memory: worn list 21" (`_mmLive`: the whole scene walked, 18,000 geometry
uuid strings written into an object) + "memory: unit models list 21" (`_mmListRigs` -> `_mmWorn`: the whole scene walked AGAIN for the
materials). Now `_mmLive` returns a Set of geometries and, from the same walk, `live.worn` (a Set of materials + colour sheets) that
`_mmListRigs` reads; `_mmWorn` stays as the fallback. Same answers.
## THE CULLED CHUNKS COUNT (2026-11-18, Disaster City 60 FPS thread)
His 07:44 F3 "Slow frames": "tick: instance pass 42 / 50 / 43 ms" (three of six). `_hqInstTick` rescans every rescanMs and runs the whole
`_hqInstAdd` (a forced `scene.updateMatrixWorld(true)` of ~45,000 objects, a second scan, the build) when the scan's count differs
from the copies it left alone. The scan was `traverseVisible`, and a prop chunk the camera culls reads hidden (`_ew_ckOut`), so the
count moved every time a chunk went out or came back and the pass re-ran for nothing. `_hqInstScan` now walks a culled chunk as if
shown (hidden pieces are still skipped), so the count moves only when a file lands or a copy is handed back. The "Bundle spikes"
line in the same F3 showed six 6 ms checks with 0 re-records: the bundle side is quiet. Off: `window.EW_HQ_INST_SCAN_VISIBLE = true`.
- 11-18 11:51 CORRECTION (his F3): THE CULLED CHUNKS COUNT made it worse: "tick: instance pass 61 ms" x3 and "2335 left alone" (was ~270): walking culled chunks counted every closed room's and far plot's pieces, mostly singletons, and the count still moved. Reverted to `traverseVisible`. In its place THE LEFT ALONE, BY NAME: `_hqInstAdd` keeps the pieces it left alone in `I.leftSet`; `_hqInstTick` re-runs the pass only when a candidate in view is in neither the set nor a batch (a file landed, a copy came home, a chunk seen for the first time), never because the camera culled or showed a chunk. Off: `window.EW_HQ_INST_RESCAN_COUNT = true` (the old count compare).

## THE RIDER'S GRID (2026-11-18, spikes thread)
His 11:51 F3: "walker: ride" 6-8 ms on every slow frame (on the board: `_hqTickRide` steps at 120 Hz and each step asks the floor several
times, each ask reading every blocker of the city). While `_hqTickWalker` runs (`_hqWalkGridOn`; the body is `_hqTickWalkerIn`) the
officer's own asks read THE NAV GRID over the whole blocker list, in its own slot (`_hqNavGrid(L, 'wgrid')`): same answers (the people in
the list are seen moving and read every ask; a list that grows or is replaced is laid again). Off `EW_HQ_WALK_GRID_OFF`. The lens's
"Inside the ticks" gains the static batch's steps (batch: check / stack prep / scan step / build step) for its 17-30 ms frames.

## THE FRONT DESK + THE SCAN ALARM (2026-11-18, Disaster City 60 FPS thread)
mondo 11-18: "how does this same bug of counting every single object in the room keep happening ... Can we go through
everything that does that and make sure it doesnt". The audit (every function reached from `_hqFrame` and `renderFrame`, two
calls deep, that walks the scene or loops a room-sized list) found four still polling the whole room:
- the shadow tick's flags (`_hqShadowTick`): prop + door + people groups walked every 30 frames;
- the hero lamp's caster list (`_hqHeroGate`): the WHOLE scene on any add anywhere (up to 10x a second) and every 2 s;
- the instance pass's fresh check (`_hqInstTick`): shell + prop + door groups with a string key per object, every 2 s;
- the airborne landing (`_hqBlockerFloor`): every blocker of the room each frame of a jump/fall (walker: spikes thread).
Also slow-polled, left for now: chunk spheres of non-prop chunks every 2 s (`_hqChunkTick`, spikes thread), LOD scan safety
read every 30 s (`_hqLodScan`), CSS2D label count every 60 s.

THE FRONT DESK (`_ewDeskQueue()` / `_ewDeskTake(Q)` / `_ewDeskUnder(o, root)`, beside `_ewAddCount`): the Object3D.add hook
also pushes each added object into every open queue. A reader takes `{ list, over }`: the roots that joined since its last
read (walk only those), or `over` = read the room once (new queue, more than 4,096 arrivals, or the queue was closed after
10 s unread). The shadow flags and the hero list now read arrivals only (hero list: whole scene every 20 s to drop what left,
`HERO_LIST_FULL_MS`). The instance pass stamps each top piece of its groups with the pass number once read; only an unread
piece, one an arrival joined, or one shown for the first time is read again (`_hqInstFresh`). Off: `window.EW_DESK_OFF` (desk
reads always full), `window.EW_HQ_INST_FULL_SCAN` (old fresh check).

THE SCAN ALARM: while F3 is open, `Object3D.prototype.traverse/traverseVisible` are wrapped (`_scanHook`); a walk of 500+
objects is charged to the first two named functions of its stack. Lens line "Scene walks (objects read a second · walks a
second · biggest)", top 8, `!!` = 20K+ a second. Rule: CLAUDE.md RULE #1e.

### THE LANDING ON THE GRID + THE CHUNKS MEASURE ON CHANGE (2026-11-18, spikes thread, from the 60 FPS thread's whole-room-scan audit)
- `_hqBlockerFloor` (the landing under a jump, a fall, a ride's landing) read every blocker of the city on each airborne frame. During
  the walker's / rider's own tick (`_hqWalkGridOn`) it now reads THE RIDER'S GRID (`_hqNavGrid(L,'wgrid')` + `_hqNavGridAt`): the grid
  pad (HQ_BODY_R + 0.1) holds HQ_BLK_STAND_PAD, and the highest top does not depend on order. Off: `EW_HQ_FLOOR_FULL_LIST` (or `EW_HQ_WALK_GRID_OFF`).
- `_hqChunkTick`: the non-prop chunks (fence, shell, door, instance cells, signals) re-measured their sphere every 2 s, all on the same
  frame (a door chunk's measure is a walk of the door). They now follow the prop chunks' rule: own count changed, add count changed
  (at most every 4 s), `g._ew_ckDirty` (set by `_hqInstFit` on its instance cell when a batch refits) or every 60 s. Door swings stay
  inside the 15 m chunk pad. Off: `EW_HQ_CHUNK_POLL_2S`.

### THE ONE BODY A FRAME + THE SLICED SCAN + THE MEASURES SPREAD (2026-11-18, spikes thread, his 12:18 F3)
Slow frames: "tick: residents 48-50", "tick: chunks 23", "batch: scan step 24".
- `_hqTickResidents`: the 0.4 s pick stood up EVERY newly wanted resident in the same frame (a whole character each). It now marks them
  `s.spawnDue` and stands ONE a frame, nearest first. Lens sub-marks "residents: new day / pick / new body / walk". Off: `EW_HQ_RES_SPAWN_ALL`.
- `_hqBatchScan`: `root.updateMatrixWorld(true)` + the recursive key-reading walk of the whole group ran in one step before the first
  yield. Now an explicit stack that yields with the slice (a Set stops a piece being taken twice) and each found piece
  `updateWorldMatrix(true,false)`. Off: `EW_HQ_BATCH_SCAN_WHOLE`.
- `_hqChunkTick`: the optional re-measures (add count, dirty, 60 s) stop at 2 ms a frame and finish on later frames; a count change or
  first measure is immediate. Off: `EW_HQ_CHUNK_MEASURE_ALL`.
- THE LIST'S OWN STAMP: the rider's grid now hangs on its own list (`L._ewWG`, so the stuck watch's near list and the people's list do not
  make it lay again as lists take turns), `_hqBlkListStamp` counts reorders of `_hq.blockers` (splice/shift/sort...: lay again) and joins
  at the end are read on every ask (a resident's body joining no longer shifts or rebuilds the grid).

### THE ONE-BY-ONE PASS + THE DESK FOR LOD AND LABELS (2026-11-18, his first F3 with the alarm)
The "Scene walks" line on his 12:18 F3 named: `_hqInstAdd` (47K a read: the pass re-ran in full every few seconds, "tick:
instance pass 36-37 ms", because each prop chunk shown for the first time had candidates the pass never saw), `_hqLodScan`
(74K every 2 s: any add anywhere re-read the room), `_css2dRender` (77K every second: same), `_lensCensus` (the lens itself).
- `_hqInstAdd(H, I, only)`: a run for fresh candidates reads only them + the left-alone set (no room-wide flags, no
  `scene.updateMatrixWorld(true)`, no scan; the new batches fill at the next sync). `_hqInstFresh` returns the fresh list; its
  stamps reset only when the desk overflowed (`I.seenN`). Full read: first run, `EW_HQ_INST_FULL_SCAN`.
- `_hqLodTick`: arrivals' meshes join `L.list`; full read when a LOD level landed (`_lodLandN`), the desk overflowed, every 60 s.
- `_css2dRender`: arrivals looked through for a label; recount when one arrived / overflow / every 60 s.
- Alarm names now parse Firefox's `ThreeRenderer</fn/<` frames; the lens's own census is marked "(the F3 lens itself)".

### THE RARE READ (2026-11-18, spikes thread, his 12:30 F3)
The "Scene walks" alarm named `_mmLive` (77K objects every 2-4 s): over the budget, `_mmTick` read the whole scene every 4 s to drop 6
files. After a sweep that found files the next read waits 20 s (8 s when 1.5x over) and takes up to 24 (48 far over); the drops still go
two a frame. Off: `EW_MM_READ_EVERY_4S`. Same F3: two 176-179 ms frames with only 19-20 ms of JS (the browser, not our code: KTX2 uploads /
pipelines while new models loaded, or GC); the instance pass 39-43 ms frames went to the 60 FPS thread.

### NO WARM IN PLAY ON FIREFOX (2026-11-19, spikes thread, his 12:16 F3)
His Disaster City F3: 10.6 FPS, frames 94 ms, slow frames 136-283 ms, each with only 18-24 ms of JS; the shader cache line "warmed 661
(67 to go)". Firefox builds a WebGPU pipeline in its GPU process in line with the frame submits, so even createRenderPipelineAsync holds the
frame (his 11-18 12:30 F3 already had 176 ms frames with 20 ms of JS beside "35 pipelines made off the frame"). `_ewScTick`'s warm made those
pipelines one after another during play. On Firefox (`_ewScGeckoHold`) the warm now runs only in the menu and while the walk's card is up
(`!_hq.ready`); in play a look builds when it first shows (THE LATE LOOK). Off: `EW_SC_WARM_IN_PLAY`.

### THE SLICED WORN WALK (2026-11-19, spikes thread, his 12:31 F3: 40.8 FPS steady after NO WARM IN PLAY)
- His slow frames still had "tick: memory budget 20, > memory: worn list 19" (the 20 s whole read). `_mmLiveSliced` walks the same roots
  2 ms a frame (a stack), then reads THE FRONT DESK's arrivals since the walk began (their whole subtrees) into the live/worn sets, so a
  file that came into use mid-walk still counts as worn; an overflowed desk = one whole `_mmLive` as before. `_mmTick` re-enters each
  frame until the walk is done. Off: `EW_MM_WALK_WHOLE`.
- A 70 ms "tick: static batch" frame named no inner step: new sub-marks "batch: sheet stack watch" (`_hqStackWatch`, which refills every
  sheet of a stack whose GPU texture was re-made) and "batch: hold check". Next F3 says which.
- Same F3, the 60 FPS thread's: bundle check 62/99 ms frames, sun shadow classic draws 68, scene classic draws 25; and 557-1000 ms gaps
  with 21-74 ms of JS (the browser).

### THE FIRST DRAWS ON THE SLOW FRAMES (2026-11-19)
His 11-19 F3 (40.8 FPS steady after the spikes thread's #2151) still had "sun shadow: classic draws 68 ms", "bundle check
62 / 99 ms" and 0.5-1 s gaps with 20-74 ms of JS. The suspected cause is Firefox building a GPU pipeline in its GPU process,
in line with the submit, the first time a look is drawn (new in a pass: the sun's depth pass, or a bundle re-record). The
"Slow frames" entries now say how many shader builds (`_ewKeep.builds`) and new pipelines (`_ewKeep.pipes`, every
createRenderPipeline) the frame made. "Bundle spikes" keeps only ticks of 12 ms or more (was 6 ms: the steady 6 ms ticks
pushed the big ones off the list).

### THE DESK SCAN + THE BAKES KEPT SIDE BY SIDE (2026-11-19, spikes thread, his 12:52 F3 via the 60 FPS thread)
- "batch: scan step 2.06 ms" every frame, the props' merge always in 'scan': since THE SLICED SCAN a rescan of the whole group took many
  frames and any add anywhere began the next one. A live merge's rescan now reads only THE FRONT DESK's arrivals under its group (`B.dq`;
  each arrival's chain read upward for visibility + `_HQ_BATCH_FLAG_OFF` flags); a whole walk on the first scan, an overflowed desk, and
  every `HQ_BATCH.rescanIdleMs` (30 s, `B.fullAt`). Off: `EW_HQ_BATCH_SCAN_WHOLE` (whole walks) / `EW_HQ_BATCH_RESCAN_ALWAYS`.
- "residents: new body 48 ms" with one body a frame: `_animLibBakeForModel0` kept ONE bake per model keyed by its slot count; a city
  resident's def has one more slot (`hqSleep`) than a native of the same race, so alternating bodies re-baked every clip. Bakes now stay
  by key (`modelEntry._libBakedMap`) and are handed back at once. Off: `EW_LIB_BAKE_ONE`. (If a body still costs 40 ms+, the next step is
  a body pool by model.)

## THE MEMORY PROFILE + THE GARBAGE CUT (2026-11-19, 60 FPS thread)
mondo OK'd a cloud memory profile of Disaster City (CDP HeapProfiler sampling, 90 s walking after a 30 s warm, WebGL backend in the
cloud). About 5 MB a second was thrown away; most of it is three.js's own per-draw work on the WebGL path (not his WebGPU path).
The game's own share, biggest first: `_hqNavGridAt` (a new answer array per walker ask, ~15 MB/90 s), `_hqStillSum` (number boxing
in the recursive checksum, 12.5 MB), `_hqSeaRules` (a fresh merged object per boat per frame via `_hqFindTarget`, 11 MB),
`_hqCharCullSetup` (once per body: the skinned bounding box), `_hqRoutePose` (traffic, 5 MB), `_hqBatchMatSnap` / residents /
`_hqNavPath` / `_mmVisit` / `_hqChunkTick` (spikes thread's areas, passed on). Cut here: `_hqSeaRules` caches its merge per rules
pair; `_hqNavGridAt` refills one array per grid (`G.out`, every caller reads it at once and keeps nothing; comparator hoisted to
`_hqNumUp`). Finding: the garbage rate is modest, so GC is a small part of the drops at best; minor collections, not big pauses.
- THE ONE-STAMP LIST (11-19, his 13:36 F3: 32.5 FPS, bundle check 2.2 ms/frame, check spikes 80 + 29 ms with 0 re-recorded): `_ewBunTargets`
  de-duplicated its ~722 groups with `out.indexOf` every frame (~260,000 compares); now a per-call stamp `_ew_bunTS` and one kept array
  (`_ewBun.tOut`). The F3 "Bundle spikes" entry now also says the time before the groups and the slowest group's walk (name, ms,
  pieces), so the next 80 ms spike names its cause.

### THE SLOWER WATCHDOG (2026-11-19, spikes thread, his 13:36 F3: 32.5 FPS, no slow frame in this thread's code)
"batch: check 1.35 ms" every frame: the merged pieces' check (~16,000 pieces, 0.35 ms a frame per merge, a round ~3 s) restarted 0.5 s
after each round. In a chunked room (`_hqChunkBig`, the current room) the next round now starts 4 s after the last (`ckGap`). Off:
`EW_HQ_BATCH_CHECK_FAST`. Same F3: #2156 holds (no re-bakes, 0 builds/s); bundle check/replay spikes 29-80 ms are the 60 FPS thread's.

## THE PIECE CAP (2026-11-19, spikes thread)
mondo's Firefox F3 at 13:42 still showed "batch: check 1.25 ms" every frame after PR #2158's 4 s gap. Firefox's `performance.now()` steps
coarsely (whole ms outside cross-origin isolation), so the rolling watchdog's "stop after HQ_BATCH.rollMs (0.35 ms)" ran until the next clock
tick: up to ~1 ms a batch, two batches a frame, and a round over 15,800 merged pieces never finished inside the gap. `_hqBatchCheck` now
also stops a slice after `HQ_BATCH.rollN` (160) pieces. A city round = ~65 frames, then the 4 s gap. Off: `window.EW_HQ_BATCH_CHECK_NOCAP`.
Any other "stop after N ms" slice is subject to the same coarse clock on Firefox: give it a count cap too.

### THE HELD PIECES ONCE (2026-11-19, 60 FPS thread, his 13:44 F3: 40.1 FPS after a walk, "downtown_streets shell 1.59 ms" bundle check)
The shell's ~10,000 children are nearly all held by the static batch, and every bundle check read each of them. `_ewBunWalkTop` now keeps,
for a group over 1,000 children, a book (`g._ew_bunF`): the held pieces' hash once (`hh`, count `hc`) and the rest (`live`) walked each
check. The book is laid again when the child count, `_hqBatchHoldN` (bumped where the batch takes / hands back a piece) or an add under the
group changes, and every 240 checks. Off: `window.EW_BUN_HELD_EVERY`. Same F3: one slow frame left (rig ticks 11 ms), 0 builds/s.


- THE FREES SPREAD (11-19, same F3: one slow frame, "render: node + rig ticks 11 ms"): that tick also destroyed every GPU buffer three
  forgot the frame before (`_ewGpuFreeLater`), hundreds at once when a chunk or room lets go. Now at most `EW_FREE_PER_FRAME` (48) a
  frame, the rest kept for later frames (a count, not a time: Firefox's whole-ms clock). The lens shows it as its own row
  "render: gpu frees". All at once: `window.EW_FREE_ALL_AT_ONCE`.

### THE DIP LOG (2026-11-19, 60 FPS thread; mondo: "do i have to shift f3 the exact moment it happens ... no where near stable yet")
Always on in the walk, lens open or not (`_dipBegin` / `_dipEnd` at `_hqFrameGuarded`'s edges). The walk's named parts are timed every
frame through the lens's own spans (`_dip.cur` stands in for the lens frame; `_lensIn` / `_lensMark` / `_lensSub` and the tick gates read
`_lensOn()`), without the lens's draw counting or census. A frame gap of 50 ms+ or a second under 30 FPS opens or extends a dip (closed
1.5 s after its last slow frame; a room's first 3 s are the load and skipped). Each dip keeps: time, length, lowest FPS, worst gap, slow
frames + their JS, where the officer stood (squares, start → end), its top 4 parts summed, and what happened in it (bundle re-records,
epoch moves, shader builds, new pipelines, GPU buffers freed, objects added, models loaded). Shift+F3 prints the last 12 of the session
as "Dips this session" (40 kept). Off: `window.EW_DIP_OFF`. Stability (the dips), not the average, is the goal from here.

### THE ZSEP — FACES SHARING A PLANE (2026-11-19, mondo: "z fighting ... textures flickering ... mostly on the sides/walls of buildings, some on the ground")
Cause: two surfaces drawn in the SAME plane (the depth test cannot choose, they trade pixels each frame). Not depth precision (near 4 units,
the separations were exactly 0). A detector sweep of Disaster City (121 squares of 62 m, every visible shell triangle, same-facing coplanar
overlaps) found 316 groups / ~8,500 m²: a storey's ceiling on the roof slab's underside, wall on wall, floor on floor, window sheet on its wall
(the Civic colonnade at x 133 z -19 = his screenshot: the brown base band over the window wall), a road on a roof. Nearly all from the
plot-built buildings (data.js arch rows + plot shells), so every plot-built area had them.
Fix: three-renderer.js `_hqZSep` (HQ_ZSEP), called once from `_hqBatchBuild` on the shell's pieces right before they merge (a build-time
pass, sliced with `_hqSliceDue`; nothing per frame). Faces = vertices joined by triangles; pairs = same quantized normal, same plane within
3 mm, overlap > 0.01 m². Per stack, biggest face stays, each smaller one is lifted 1.2 cm per layer toward its own front (max 4). The
terrain / bent sheets never move; polygon-offset decals are left out. A lifted piece's geometry is copied first (it may be shared).
City: 5,666 pairs, 4,732 faces lifted on 979 pieces, ~4.3 s sliced on the cloud's software renderer. Sweep after: 8 groups / 16 m² left
(props' instances, a few tilted pieces). Off: `window.EW_HQ_NO_ZSEP = true` before the room. The detector (scratch, not in the repo) is the
recipe: walk `dev.hqScene()` skipping `_ew_bRec`-merged originals' copies (`_ew_hqBatch`) and hidden instance sources.
The Bayside sea-wall ground in his second picture showed no overlapping surfaces in a sweep with decals and cut-outs included; if it still
flickers, suspect shadow acne at a low sun (HQ_LIGHT_RULES.shadows.normalBias 2.4 vs a ~3-6 cm shadow texel).
- THE BURIED KERB (11-20, mondo: "found another spot with flickering", a pale torn strip on the ground at a wall's foot by a ladder,
  Disaster City). Cause: the pack's railings are cut out of the pack with a piece of its floor under them (`guard`, "on a kerb" = a slab
  1.15 m wide, 0.25 m deep; data.js railings `box` y from -0.05 / -0.45 / -0.86). The slab's top lay in the ground's plane (4 mm up),
  untextured pale steel (`_spSheet(null)` #8d939a), under EVERY guard rail (bake-disaster-city.js ways, L.js, N.js, bake-route.js): 1,028
  half-metre cells in the city. THE ZSEP never saw it (railings land later, in the plots' `hq_chunk` groups, not in the merge's
  candidates) and the ground slab it lifts 1.2 cm then cut through it. Fix: `_spBuildRailings` leaves out every triangle at or under the
  railing's own foot (all three corners y <= 5 mm; `_spEmit` skips a role of null). Proof at x 126 z -220 (plot ground y 12.25): 9.9 m2 of
  slab before, 0 after. THE SWEEP that found it (scratch, not in the repo; rebuild it like this): walk `dev.hqScene()` skipping `_ew_bRec` and
  `_ew_instHidden`, take each up-facing triangle, sample it on a 0.5 m grid IN 48 m STRIPS of x (one pass over the whole city = 16 M
  samples and the page dies), sort by cell + height, report pairs within 4 mm grouped by the two materials. Still on its list, not looked
  at (11-20, then looked at, see the next row).
- THE ZSEP, THE REST (11-20, mondo: "So why don't you fix the other ones too?"). The sweep again, FRONT faces only (the first list was mostly
  two-sided undersides: a barrel's bottom, a slab's underside, never seen), each group photographed and named. Real, fixed in `_hqZSep`:
  (1) PAINT ON PAINT: decals were skipped whole, so the stadium's white lines tore against its mown stripes (both depth-offset, same plane);
  a second pass `{ decals: true }` reads the decals alone and lifts the smaller. (2) Only the shell's merge was read: furniture built in code
  in a building's prop chunk (dark slab on dark slab, the stilt house's orange piece) had exact pairs; every merge is read now
  (`{ noModels: true }` outside the shell: a piece under a loaded model, `_ew_mm` / `_ew_oneModel` / `_ew_decor`, is left alone).
  After: each pair 1.2 cm apart. Looked at and NOT a flicker (leave them): the edge land on a road sheet at z 254 (9 m under the sea);
  desk items 0.7 mm over a desk top and the shag rug's two layers 2 mm apart (inside one prop, steady from any distance a player sees them
  at); blob shadows over each other (no depth write); tree leaves. A probe tip: more than ~4 teleports across the city in one run crashes
  the cloud browser; three views a run.

## THE NEW BODY SPLIT (2026-11-19, spikes thread)
mondo's 14:53 F3 had one 116 ms frame with "residents: new body 51 ms" (one body a frame since PR #2137, bakes kept per key since #2156),
and the lens could not say which step. Three lens sub-marks now name it: "new body: game unit" (createUnit), "new body: model + rig"
(`_attachUnitModel` in `_hqSpawnCharacter`), "new body: clip bake (first of a model)" (`_libBakeClips` in `_animLibBakeForModel0`).
They cost nothing with the lens shut. Next step decided by the readout: a big clip bake = slice the first bake of a model over frames;
a big model + rig = a parked-body pool per model in `_hqResDispose` / `_hqResSpawn`.
- THE DIP LOG FIX + FINER SPLITS (11-19, his 15:24 readout: every dip read "999 FPS · 0 ms"): a comment on the load-card line swallowed the worst-gap and lowest-FPS updates; fixed. Bundle spikes over 5 ms "before the groups" now print [start, targets (n), releases (n), lamps + rest]; the instance pass tick has inner rows "instance: fresh look", "instance: add N fresh", "instance: sync".
- THE LAMPS IN THEIR CHUNK (11-19): on the node renderer with the light rig, a prop whose only lights are plain point lights (rig kind `p`) now goes into its prop chunk (was: every lit prop stayed in the prop group, drawn classic). Shadow / spot lights and the classic path keep the old rule; `window.EW_HQ_PC_LAMPS_OUT` = old rule everywhere.
- THE DIP LOG MARKS THE LOAD (11-19, his 15:14 readout: a 32 s dip at 1 FPS = the city load): a dip whose frames ran under the load card (`!H.ready`) prints "LOADING (n of m frames under the load card)".
- THE LIGHTS AT THE DESK + THE BODY'S OWN BOUNDS (11-19, his first dip log, 14:53): the dips after the load were 0.1-2 s at 21-43 FPS.
  (1) "render: node + rig ticks 7-8 ms" in 4 of 6 slow frames = `_ewRigRead` re-reading the whole scene (45K objects, own recursion, so
  the scan alarm missed it) on ANY add anywhere and every second. Now arrivals from the front desk (a light, or the lights under an
  arrival); whole read on first frame / desk over / lent child list / 20 s. Old rule: `window.EW_RIG_LIST_EVERY_ADD`. (2) A new body's
  frame ("mask: projection walk 22" + "tick: characters 11"): three culls a SkinnedMesh by its own sphere, computed once by posing every
  vertex; `_hqCharCullSetup`'s `setFromObject` did the same for the box. The mesh now takes the geometry's padded rest sphere + rest box.
  Exact: `window.EW_HQ_SKIN_BOUNDS_EXACT`. Lesson: the scan alarm only sees `traverse`; hand-written recursions over the scene hide from it.

## THE WAITING PROPS (2026-11-19, spikes thread)
mondo's 15:14 F3, ~47 s after entering the city: ~160 props still drawn "outside its bundle" (18 when settled). `_hqPropChunkSweep`
re-measured every prop whose file had not landed (empty box) first on every sweep, in placement order; with hundreds waiting, the 3 ms
share ran out before a landed prop was reached and "the rest next frame" restarted from the top. Now a waiting prop is skipped for 0.5 s
after its last try (`p._ew_pcTry`), the share goes to landed props, and while any wait (`H._pcWait`) the sweep runs every 0.5 s, not 1.5 s.
Off: `window.EW_HQ_PC_RETRY_ALL`.

### THE WAKE KEEPS THE REST (2026-11-19, 60 FPS thread, his 16:11 F3: 29.7 FPS, "scene: bundle replays 5.3", "refreshed 1157 of 3948 a frame")
THE QUIET REPLAY wakes a recorded group when one of its rested objects writes something on its turn (every REST = 20th frame): every
held object of the group is refreshed that frame. Each was also set back to "awake" (`_ew_rq = 0`), so the whole group (a square holds
50-80 pieces) was refreshed IN FULL every frame for the next 20 frames, though nearly none of them wrote anything. One object writing
once a second kept its square hot most of the time. Now the woken ones are still all refreshed that frame (a shared change still reaches
every one), and only one that writes something on that refresh stays awake. Old rule: `window.EW_BUN_WAKE_ALL`.
The lens's bundles line now splits "refreshed N of M a frame" into awake (refreshed every frame: they wrote in the last 20), turns
(rested, their 1-in-20 turn), woken (held, refreshed by a wake), firsts (the one plain object per shader asked) and whole groups (a
group three replayed itself: recorded again, not static, or not yet seen through once). Next F3 says which one is left to cut.
- THE QUIET GROUP (11-19, his 16:33 F3: 40.0 FPS, "refreshed 188 of 3137 a frame (... firsts 108 ...)" yet "scene: bundle replays
  4.1 ms"): what was left was the bookkeeping: every own-node object of every group read each frame to learn that it rests. A group
  whose objects all rested last frame (none wrote) is a quiet group (`L.quiet` on the bundle's `_ewRep`): only this frame's turns
  (every REST-th object, by place) are visited, its instanced batches' versions are compared, and one object per set of shared buffers
  (`L.shr`, `rpShrList`) gets its shared refresh. A turn that writes or a batch rewritten sends that frame to the full loop with the
  wake already on (every object refreshed, only writers stay awake). Old loop: `window.EW_BUN_QUIET_LOOP`. The lens's bundles line
  adds "quiet groups N" (per frame, all passes).
- THE STILL BATCHES' WALK (11-19, his 16:42 F3: 32.8 FPS, "Matrix walk by group: hq_instances 0.93", "quiet groups 311" yet "scene:
  bundle replays 4.9"): the instance pass's ~2,700 batches never move (their copies' places live in the batch's buffer), yet three
  composed each one's matrix every frame. `hq_instances` now walks itself in the frame's one walk (`_hqInstGroupMW`): an off-camera
  cell is skipped (walked in full when it is back), and in a drawn cell a batch is walked when it joins, when its pose changed, or when
  the group / cell moved. Off: `window.EW_HQ_INST_MW_ALL`.
- THE REPLAY'S SPLIT (lens): "Inside the ticks" gets "replay: a group, all of it" (every group's whole replay, all passes) and "replay:
  the refreshes" (the quiet replay's own work). The quiet groups did not lower "bundle replays", so the cost is either the refreshes
  left (~160 a frame, each a full node update) or three's per-group steps around them; this says which.
- THE REFRESH BY OBJECT (11-19, his 17:40 F3, ~30 s after the load: 15.2 FPS, "replay: the refreshes 20.88" of "a group, all of it
  21.13" ms, ~400 refreshes a frame (awake 135, turns 147) = ~50 µs a refresh, ten times a plain one). So the replay's cost IS the
  refreshes, and something in them is heavy. Lens open only: every refresh of the quiet replay is timed and filed under what it is
  (name of the object or its nearest named parent, its look: node kind / sign canvas / video / see-through / material type, batch or
  skinned) with the sheet uploads it caused (backend `updateTexture` / `generateMipmaps`, counted in `_ewBun.uplN`). New lens line
  "Refreshes by object": the top 10 by ms a frame, refreshes a frame, uploads, worst single refresh.
  (11-19, his 18:06 F3 had no such line: it filled only on the lens's own sampled frames. It now fills from the dip log too (always on
  in the walk), over a rolling window of ~300 frames (`_ewBun.rf`, the last full window kept in `_ewBun.rfLast`).)
  (11-19, his 18:12 F3, the first with the line: 6.05 ms of refreshes a frame; the top one "hq_part · MeshLambertMaterial · batch 1.91
  ms a frame" for ONE refresh a frame (worst 4 ms), then static-batch "node stack" 0.86 (24 a frame) and the instance pass's Lambert
  batches 0.59 (58 a frame). The label now says where the object hangs (parent chain to the named one), its copies (drawn / room for),
  corners, looks and "never culled"; the top four also show full / shared refreshes and ms a frame per step: check (needsRefresh),
  before (updateBefore), geometry (attribute uploads), nodes (updateForRender), bindings (uniform / sheet writes), after.)

### THE SUN IN THE FIRST REFRESH + THE LONGER TURN + THE WAITING LEVELS (2026-11-19, his 18:28 F3: 36.0 FPS, worst 46 ms)
- READ THIS before chasing "Refreshes by object": its top row ("Mesh in Group<hq_part · MeshLambertMaterial · batch · 1610/1610 copies",
  2.03 ms, all of it "before") is the SUN'S SHADOW PASS: three draws the shadow map from the first lit object's updateBefore, inside that
  object's refresh. The row's ms are the shadow pass's, already counted in the "sun shadow:" rows. The rest (~4.4 ms) is ~220 small
  refreshes a frame (firsts ~110, turns ~70, awake ~30), ~20 µs each, mostly "bindings".
- THE LONGER TURN: a rested object (still rests after REST = 20 quiet frames) is asked on its turn every RP_TURN = 60 frames (was 20):
  turns a frame / 3. A change that moves no version (a node value set by hand on a still object) shows up to ~1 s late. Old:
  `window.EW_BUN_TURN_20`.
- THE WAITING LEVELS: `_hqLodTick` re-read the whole room (74,000 objects; the scan alarm's "!! _hqLodScan < _hqLodTick 36K/s") on every
  LOD level landing, i.e. every 2 s while models streamed ("tick: LOD 12 ms" frames). `_lodAttach` marks a model's geometries
  `_ew_lodWait`; meshes on them are kept aside as they arrive (`L.pend`, filled by the desk and the whole read), and a landing moves the
  ones whose levels came into the list. Whole read: first run, overflowed desk, every 60 s. A mesh placed BEFORE its model's attach
  marked it waits for the 60 s read. Old rule: `window.EW_LOD_LAND_RESCAN`.

### THE PIXEL RATIO TEST + THE TIMERS BETWEEN FRAMES (2026-11-19, his 18:44 / 18:45 F3s)
- Same spot, ratio 2.0 vs 1.5: 35.4 → 42.0 FPS, frame 28.2 → 23.1 ms, CPU 19.1 → 19.5 ms. At 2.0 the GPU is part of the limit; at 1.5 the
  CPU (~19.5 ms) is the wall to 60.
- At both ratios: a 90-125 ms frame EVERY 6 s exactly (18:44:08, :14, :20 ... 18:45:30), with ~20 ms of the frame's own JS and "nothing
  loaded or rebuilt". Not the HQ save timer (4 s, writes only when he moved), not the memory sweep (timed). The lens's slow-frame entries
  now carry "timers N ms (slowest …)": every setTimeout / setInterval callback made after three-renderer.js loads is timed (wrapper at
  the file's top; off: `window.EW_TIMER_WATCH_OFF` before load). If that reads ~0 on the 6 s frames, the time is the browser's own
  (Firefox GC / cycle collector, its GPU process): record it with the Firefox Profiler (about:profiling, "Graphics" preset).
- (18:57 F3) "timers 0" on every slow frame: the 6 s ~100 ms gaps are NOT game JS (no timer, no frame code). Firefox's own work (GC /
  cycle collector / GPU process); next step = a Firefox Profiler recording.
- THE MASK FILES BY THE DESK: the model mask's short walk (maskFile) made EVERY big group's file stale on any add in the scene, and the
  next mask render filed them all in one frame ("mask: projection walk 16-22 ms" whenever the instance pass added). Now the front desk's
  arrivals mark only the groups they landed under (`_ew_mkDirty`, climbing parents), three-post.js `_pixMkDirty` marks a group when a
  piece is tagged onto a mask layer, and each file is also made again on its own staggered ~10 s (`10000 + (id % 40) * 125` ms); an
  overflowed desk refiles all (`mkEpoch`). A layer turned on elsewhere waits for the 10 s refile. Old: `window.EW_MASK_FILE_ANY_ADD`.
- THE LEFT ALONE BY KIND: `_hqInstAdd`'s one-by-one run read the whole left-alone set (~2,300 pieces: matrix walk up, key, place) for
  every few fresh pieces ("instance: add 1-10 fresh 13-17 ms"). A left-alone piece keeps its key (`_ew_instK`) and is read again only
  when fresh copies of its kind came. Old: `window.EW_HQ_INST_LEFT_ALL`.

### HIS FIRST FIREFOX PROFILE (2026-11-19 19:14, Mac, 120 Hz, ~2 s, Graphics preset; how to record: docs below)
How to get one from him: Firefox address bar → `about:profiling` → pick "Graphics" (his Firefox has no Start button there) → in the game
tab Control+Shift+1 (start), ~15 s, Control+Shift+2 (capture) → profiler tab → Upload → link. share.firefox.dev / profiler.firefox.com
are blocked from the cloud container: ask him to drop the downloaded `.json.gz` instead (Upload's menu has "Download"). Read it with a
python script over `shared.stackTable` (`prefixOffset`: prefix = i - offset, 0 = root), `frameTable`, `funcTable`, `stringArray`.
What it said:
- The walk frame is ~21.5 ms of solid main-thread JS (no blocking; Firefox's WebGPU C++ is only ~0.6 ms of it). On 120 Hz a 21.5 ms
  frame lands on the 25 ms beat (40 FPS); ≤16.6 ms = 60. No major GC in the window (GCMinor 0.14 ms a frame). The 6 s hitches did not
  fall in these 2 s.
- GPU process: WebRender's "WR OS Compositor frame" ~11 ms a frame (max 13.6), "Lock MacIOSurfaceTexture" ~3.7 ms: compositing the
  3456×1812 canvas. Parallel to the main thread; pixel ratio 1.5 shrinks it.
- Fixed from it: THE SIZE BY OBSERVER (`_hqFrame` read `host.clientWidth/Height` every frame = a forced style + layout, 0.67 ms;
  now a ResizeObserver + a 1 s backstop; old: `window.EW_HQ_SIZE_EVERY_FRAME`); window flag reads hoisted out of hot loops
  (`_hqInstSyncHidden` once per batch = 0.42 ms a frame, `_hqStillOff` / EW_HQ_STILL_MERGED_EVERY once per still group: a missing
  property read off `window` is slow on Firefox, never put one in a per-object loop); the always-on dip log no longer does lens-only
  work (the per-pass visit count on every `_projectObject` 0.40 ms; the refresh-by-object clock reads run on lens frames or 1 dip frame
  in 8; the "replay:" sub-spans lens-only).

### HIS SECOND FIREFOX PROFILE: THE 6-SECOND HITCH IS FIREFOX'S CYCLE COLLECTOR (2026-11-19 19:26, 42 s, Mac 120 Hz)
- Recording tips that worked: raise the buffer on `about:profiling` (the Graphics preset's default kept only the last ~2 s); Control+Shift+1
  ONCE (pressing it again throws the recording away), play 20-30 s, Control+Shift+2; in the profiler tab Upload's panel → Download, drop the
  `.json.gz`. RefreshObserver markers come in pairs (~0 ms apart): count frames from one of each pair.
- Steady walk: ~1,550 frames in 42 s (~37 FPS), frame JS median 19.4 ms (p90 24, p99 34): it lands on the 25 ms beat of 120 Hz; under
  ~16 ms lands on 16.7 (60). Firefox's WebGPU C++ is ~0.6 ms of the frame; the rest is our JS + three's.
- THE HITCHES (100-161 ms gaps after a normal ~20 ms frame): the CYCLE COLLECTOR, `CC` markers every ~6.5 s, reason MANY_SUSPECTED
  (2,000-10,000 suspected), its first slice 77-134 ms on the main thread, NOT idle (the frame leaves no idle time). Inside it:
  `CycleCollectedJSRuntime::FixWeakMappingGrayBits` (~half; walks the runtime's WeakMap entries: three's WebGPU keeps a WeakMap entry per
  attribute / texture / binding / render object) and `TraverseRoots` (~a third; native objects holding JS). Also one GCMajor
  (TOO_MUCH_MALLOC, max pause 74 ms) and 6 GC slices over 20 ms in the 42 s. Timers: 0 (THE TIMERS BETWEEN FRAMES).
- What feeds "suspected": per-frame browser objects (each render's GPUCommandEncoder / render pass / command buffer: ~12 renders a frame
  with the 9 post passes), not audio (SFX go through Web Audio buffers). The 6.5 s cadence is Firefox's own CC timer; the lever is how
  much each CC has to read (live WebGPU objects, WeakMap entries), not when it runs.
- Next experiments (not done yet): (1) the same walk in Chrome (no cycle collector) to split "Firefox-only" from "the game";
  (2) free the GPU-side data of the static batch's merged originals (their geometries were uploaded while the room loaded and stay
  live while they are hidden: ~15,800 pieces' attribute buffers + three's WeakMap entries + render objects), a geometry `dispose()`
  once per geometry not shared with anything drawn; a handed-back piece re-uploads.

### THE SECOND PROFILE, READ FUNCTION BY FUNCTION: THE PAGE BEHIND THE WALK + FOUR CUTS (2026-11-19, 60 FPS thread; mondo: "Get the game to stable 60 fps")
His 19:26 Firefox profile again (42 s, 1,546 frames; main thread 100 % busy: 81.9 % the frame's JS, 14.5 % Firefox's own Paint) with
his 19:35 F3 (41.7 FPS, frame 24.0 ms, CPU 18.2 ms). 1 % of that profile = 0.27 ms a frame. Reading tool: a node script over
`shared.stackTable` (`prefixOffset`), `frameTable.func`, `funcTable.name / lineNumber`; the lines of three's own functions match
`three@0.186.1/build/three.webgpu.js` from jsdelivr exactly (DataMap.get = 31710, Backend.get = 69567, Renderer.render = 63157).
- THE COVERED SCREENS (the new find, ~3.9 ms a frame): `nsRefreshDriver::PaintIfNeeded` 14.5 % = Firefox building the HTML page's
  display list on every frame the canvas changes (DisplayList building 4.4 %, WebRender display list 9.9 %, of it
  `nsCSSGradientRenderer` / `ColorStopInterpolator::CreateStops` 5.8 %, and 124 "Image Paint" markers a frame). A DOM census in a
  city probe: `#builderOverlay` (the pre-match Party Builder, asleep behind the walk) = 2,024 laid-out elements, 250 gradients,
  220 background pictures, all still rendered under the opaque `#hqPage`; the menus' 36 motes, grain and title sprites still
  animating at opacity 0. Fix: three-renderer.js `_hqCoverSync` (a class observer on `#hqPage` / `#startOverlay`) puts
  `ew-hq-cover` on `<html>` 1.2 s after the walk's page is the active one and takes it off at once when it is not;
  styles-base.css: under it `#builderOverlay` is `visibility: hidden; content-visibility: hidden` and the other title pages'
  animations are paused. Off: `window.EW_HQ_NO_COVER`. RULE: a full-screen screen that stays mounted behind another one costs
  Firefox per element, per gradient, EVERY frame; a covered screen must be `display: none` / `visibility: hidden` /
  `content-visibility: hidden`, not only under something opaque or at opacity 0 with its animations running.
- THE FLAGS ARE THERE (~0.7 ms a frame left after #2187; 5.2 % in the profile): a read of a property that does not exist on
  `window` goes through `nsOuterWindowProxy::get` every time (Firefox cannot cache a miss: it must ask the page for an element of
  that name). Left after the hoists: `_hqCkOldPoll`, the bundle code's `_projectObject`, `rpReplay`, `rbOne`. Every `window.EW_*`
  name three-renderer.js and three-post.js read (358) is now defined on `window` at load (undefined, not enumerable) from a list
  at the top of three-renderer.js, so the read is a plain cached one. A flag set before load or later works as before. Keep the
  list fresh with the grep in its comment; a name missing from it only reads slowly.
- THE MAPS ON THE OBJECTS (the 6.5 s hitch + ~0.7 ms a frame): three keeps its per-object data in WeakMaps (`DataMap`: attributes,
  geometries, textures, pipelines, bindings, nodes; `Backend.data`); Firefox's cycle collector reads every WeakMap entry of the
  page (`FixWeakMappingGrayBits`, half of each 77-134 ms stop), and the `get`s were 2.6 % of the frame. `_ewGpuPropMaps(r)` (run
  first after `init()`) keeps that data on the object itself under a per-map Symbol (non-enumerable); an older entry is moved on
  its first read; a frozen object stays in the WeakMap. ChainMap is untouched. Old maps: `window.EW_GPU_WEAKMAPS` before the
  renderer is made. NOT measured on his Mac yet: the next profile's `CC` markers say what is left (TraverseRoots is the other third).
- THE HELD BOOK (`_hqStillUpdate`, 1.47 ms own time, the largest single function): "held by the static batch" is read from a byte
  array per group (laid again when the child count / `_hqBatchHoldN` changes or a new child is seen), not off each of ~14,000
  pieces every frame; a held piece with no children is no longer swept (the batch's watchdog has it). Off:
  `window.EW_HQ_STILL_NO_HELD_BOOK`.
- `_hqInstSync`: a batch's copies ask "is my parent shown" once per run of the same parent (`_hqInstShown` was 0.5 ms a frame).
- THE BARE BONES (`_projectObject` + its wrapper ~2.5 ms a frame over the mask, shadow and scene passes; the bones are a share of
  it: 342 visible bones in the probe's quiet view, more in a crowd): each pass walked every bone of every visible body. A bone whose subtree holds only bones and plain Object3Ds is not walked (`boneBare` in
  `_ewBunSetup`; the answer is kept on the bone and worked out again when the add counter moved, so a hat or held gear put on a
  bone later is seen). Off: `window.EW_BONES_WALK_ALL`. The lens's "Walk visits" line shows the drop.
  Runs on the WebGPU backend only (the bundle set-up), so the cloud cannot draw with it: its rule was run on the city's real rigs
  in a probe instead: 1,524 bones, 1,498 bare, 15 drawable things under bones (hair, held gear, the door gun), 0 under a bare bone.
- Checked in a city probe (node renderer on the WebGL 2 backend, HEAD of this PR): `<html>` carries `ew-hq-cover`, the builder is
  `hidden / hidden`, rendered elements 2,434 → ~420, running animations 39 → 1; `backend._ewPM` / `_attributes._ewPM` are set and
  26,000-29,000 position attributes carry their data as a property (that many entries left each WeakMap); the still walk sweeps
  ~290 pieces a frame (was ~1,000); no page errors, same picture. NOT measurable in the cloud: his Mac's frame time; the next F3 /
  Firefox profile is the proof.
- What the profile says is left (ms a frame, old code): the scene pass's bundle replay 5.0 (of it the shared uniform groups of
  ~110 shaders 2.6: `updateSharedForRender` → `NodeUniformsGroup.update` compares every uniform of every shader's shared group
  each render), the sun's shadow pass 1.7, the mask pass 2.0 without the sync (projection walk 1.3 for a dozen bodies), the bundle
  check 1.5, the matrix walk 3.3 (before THE HELD BOOK), the ticks ~2.5. On his 120 Hz screen a frame lands on 16.7 ms only when
  JS + Paint stay under ~16 ms AND the GPU does; at pixel ratio 2.0 (3456×1812, 9 post passes) the GPU was part of the limit in
  THE PIXEL RATIO TEST, so Render Scale 75 % is the test for "is it the GPU now".
- THE RESULT + THE LIST KEPT (11-19, his 20:11 F3 after #2189, same streets, pixel ratio 2.0): **59.5 FPS, frame 16.8 ms, CPU 13.7 ms**
  (was 41.7 / 24.0 / 18.2); matrix walk 2.3 (88 swept, was 1,000), walk visits scene 2.6K / shadow 2.5K / mask 3.4K. Left: (1) a
  70-99 ms gap every ~6 s with 11-17 ms of JS and "nothing loaded or rebuilt" = Firefox's cycle collector still (was 100-160 ms);
  the next Firefox profile's `CC` markers say what it reads now (TraverseRoots, ChainMap, the node caches). (2) "bundle check 40 /
  43 ms ... targets 29 / 38 (1044)": `_ewBunTargets` refilled its list every frame with three `for in` walks and a closure, about
  the only allocation left in a settled frame, so the collector's slices landed there. The list now stands until the add counter
  moves, the room changes or 30 frames passed. Every frame: `window.EW_BUN_TARGETS_EVERY`.
- THE REST OF THE MAPS (11-19, his third Firefox profile, 20:24, after #2189 / #2190): the ~6.5 s stop was still 62-64 ms (`CC`,
  MANY_SUSPECTED, 4,000-5,000 suspected) and ALL of it WeakMap reads (`FixWeakMappingGrayBits` 0.57 % + `TraverseRoots >
  TraceWeakMaps` 0.43 % of the profile). HOW TO COUNT WEAKMAPS (the recipe): a scratch copy of playtest_city.js with an init
  script that swaps `window.WeakMap` for a subclass (a record per map: its maker's stack, a WeakRef, a count of keys set) and a
  CDP `HeapProfiler.collectGarbage` exposed to the page; the view's eval collects, then sums the records whose map is still alive.
  City, node renderer on WebGL 2: **228,760 live entries in 53,781 maps** before; the top: render objects' ChainMap 76,000 entries
  in 53,000 one-entry maps, `Info.memoryMap` 71,000, `Geometries.attributeCall` 46,000, `NodeMaterialObserver.renderObjects`
  16,000. (Counting every map ever made, 1.1 million entries: 700,000 in the shader builders' NodeCaches, dead after the build.)
  `_ewGpuPropMaps` now also moves those: `_EwPropMap` (a WeakMap look-alike keeping the value on the key under its own Symbol;
  `info.memoryMap`, `_geometries.attributeCall` / `wireframes`, each observer's `renderObjects` through `NodeMaterial.setupObserver`)
  and ChainMap (`_getWeakMap` / `set` on its prototype: the first key carries the entry, the levels under it are plain Maps; a
  level that reaches 32 keys on one object is emptied, the valve). After: **17,552 live entries in 406 maps** (three's module
  caches 14,000, `_hqBatchIds` 1,400), same picture, no page errors. Old maps: `window.EW_GPU_WEAKMAPS`. On his Mac the proof is the
  next profile's CCSlice length (62-64 ms before).
- THE BAKE IN SLICES (11-19, his 20:49 F3, ~50 s after the load, 45.2 FPS while the static batch still scanned and bodies arrived):
  four dips in 40 s were "new body: clip bake (first of a model) 49 / 92 / 134 / 231 ms" in one frame each (the first body of a
  model retargets all 30-45 slots of the library at once). `_animLibBakeForModel0`: while the walk is drawing (`_hq.ready`, a walk
  frame in the last 250 ms) the eager slots are baked one at a time through `_libBakeClips(…, { only, ctx, byClip })` (new
  `opts.byClip`: one clip shared by the slots that name it, across calls), ~3 ms or 6 slots a frame on requestAnimationFrame, and
  the model settles when the last is done; a fight, the menus and the forge bake whole as before. Off: `window.EW_LIB_BAKE_WHOLE`.
  Probe (sliced vs whole, same view, 10 s): 22 bodies seen in both, 4 vs 5 changing pose, no retarget warning, no page errors.
  Still in that F3: 59-71 ms gaps with 14-19 ms of JS (the cycle collector, ~15 ms shorter than before THE REST OF THE MAPS; the
  WebGPU backend's own maps and Firefox's GPU wrappers are what a next profile would name), and "new body: model + rig" without
  the bake (the clone + rig of a body, ~5-15 ms).
- THE RESULT, SETTLED + THE SHADOW KEY KEPT (11-19, his 21:06 F3 + fourth Firefox profile, ~4 min after the load): **70.9 FPS, frame
  14.2 ms, CPU 11.9 ms**, worst 25 ms. The cycle collector's slice is under 18 ms (was 62-64 before THE REST OF THE MAPS, 77-134
  before THE MAPS ON THE OBJECTS): no `CCSlice` over 15 ms but one of 18. What the profile shows now:
  (1) MAJOR GCs: two in 27 s (`FULL_GC_TIMER`, `CC_FINISHED`), each ~300 ms of marking in 60-73 slices, longest 38-59 ms: the JS
  heap is ~800 MB (malloc heap 4.1-4.9 GB), and the mark time follows the live heap. Not cut here; the lever is the size of what
  stays alive (the hidden originals of 15,800 merged pieces, the parked rooms).
  (2) Short-lived garbage: 1,113 MB of nursery in 27 s (~41 MB/s, a minor GC about every frame, ~0.12 ms each). Of the minor GCs
  with a game frame under them the first name by far was three's `RenderObject.getMaterialCacheKey` under the SUN SHADOW's draws
  (also 1 % of the frame): the shadow pass draws every caster with one shared material and copies each caster's alphaTest onto
  it; three's `alphaTest` setter bumps the material's version whenever it crosses zero, so with cut-out and solid casters mixed
  every shadow render object looked stale on every draw and built its key string again. `_ewInstShareSetup`'s
  `getMaterialCacheKey` now keeps a shadow-pass key on the render object with the values the pass copies (alphaTest > 0,
  alphaMap, side, the three nodes, displacement, transparent, geometry id, receiveShadow, the clipping key). Off:
  `window.EW_SHADOW_KEY_EVERY`. Probe: palm (cut-out), lamp post and body shadows draw as before, no page errors.
  HOW TO READ ALLOCATIONS FROM A PLAIN PROFILE: the samples whose stack holds a `Nursery` / `Minor GC` frame, grouped by the
  nearest JS frames above it, are a sample of the allocation sites weighted by bytes. 136 of 209 had no JS frame (the browser's
  own objects, e.g. WebGPU wrappers per render).
- THE CHAIN MAPS, SECOND CUT (11-19, mondo's 21:37 F3 with "The cars are always glitching out of place"; cause NOT proven, the
  cloud has no WebGPU): THE REST OF THE MAPS had patched ChainMap's PROTOTYPE, so three's other chain maps changed too. One of
  them starts with a SHARED key: `NodeManager.groupsData` [group node, uniforms group]. With the entry on the one group node its
  inner Map collected every uniforms group of the scene, hit the 32-key valve constantly and forgot them all, so `updateGroup`
  answered "update" for shared groups again and again inside one render (three means once per render / frame). That is a real
  change of behaviour on the path the classic-drawn movers (the traffic cars, `_ew_bunOut`) take, and the one thing found that
  could misplace them. Now only the render objects' own chain maps are dressed (`RenderObjects.getChainMap` wrapped, per
  instance); every other ChainMap is three's own again. RULE: a "keep it on the key" map is only right when the FIRST key is one
  of a kind; and such data is INHERITED by `Object.create(key)` (a WeakMap's is not): `_ewScCheck`'s stand-in render object now
  shadows every such Symbol first (`_ewOwnSymbols`). A probe showed three's shader build does not read them off the stand-in (12
  builds, 0 inherited reads), so that one was a hazard, not the cause.
  If the cars still jump after this: bisect on his Mac with the off switches, set before the page loads: `EW_GPU_WEAKMAPS`,
  `EW_HQ_STILL_NO_HELD_BOOK`, `EW_BONES_WALK_ALL`, `EW_SHADOW_KEY_EVERY`, `EW_BUN_TARGETS_EVERY`.
- CONFIRMED (11-20, mondo's 00:20 F3 after #2199: "Cars are good now"): the cars out of place WERE the prototype-wide ChainMap
  patch (`groupsData` emptied by the valve, shared uniform groups updated over and over inside one render). Same F3, a busier
  corner (squares 28-32, 6-13; 259 draw calls, 214 meshes drawn one by one): 47.3 FPS, frame 21.3 ms, CPU 15.5 ms. The frame is
  5.8 ms longer than its CPU there (2.3 ms at the 70.9 FPS spot), so at pixel ratio 2.0 the GPU side is likely the limit at this
  corner: Render Scale 75 % is the test. CPU left at this corner: "props: one of a kind" 90 own draws, `_ew_hqSignal` 39,
  `_ew_hqCar` 22, fx 36 (131 props drawn outside their bundle).
- THE CPU IS THE CAP AT THE BUSY CORNERS (11-20, his 00:34 F3 at Render Scale 75 % = ratio 1.5, squares 49,18: 48.0 FPS, frame
  20.8 ms, CPU 17.0 ms, 284 draw calls): the lower resolution did not lift it, so there it is the game's JS (17 ms > 16.7), spread
  thin: bundle replays 4.2 (the ~100 shader "firsts" a frame + the sun shadow inside the first one), matrix walk 2.3, classic
  draws 1.5 (212 own draws: props one of a kind 92, `_ew_hqSignal` 39, `_ew_hqCar` 28, fx 26), bundle check 1.5, the mask pass 2.1.
  Cut here: (1) "Bundle spikes: 12-17 ms check, slowest downtown_streets shell 8-13 ms, 0 re-recorded" about every 15 s = THE HELD
  PIECES ONCE's just-in-case re-lay of the shell's 10,000 pieces every 240 checks; every real change (child count, the batch's
  hold counter, an add, a mover) already asks for a re-lay, so it is every 3,600 now. (2) the `_projectObject` wrapper (the
  frame's top own-time function in the fourth profile, 0.64 ms for ~9,000 calls) passed `arguments` through `apply` five times;
  now a plain call with the named arguments. What would move this corner by milliseconds is structural, not another small cut:
  the 39 signals and the one-of-a-kind props into recordings (fewer own draws), fewer distinct shaders (each costs a "first" in
  every render), or the unit mask drawn from a kept list of bodies in place of a walk of the scene.
- THE MASK'S LISTS (11-20, mondo picked cut 2 of three: "draw the character outline pass from a kept list of bodies"): the unit
  mask (THE BOLD UNIT LINE: two renders of the scene a frame, the skinned layer and the still parts that ride a unit) walked the
  scene for a few dozen pieces ("mask: projection walk 1.0-1.1 ms", "Walk visits: mask 3.4K-5.4K"). three-post.js
  `_scanPixelMaskTargets` (which already reads every object on an add / every 1.5 s) now writes down what stands on each of the
  two layers (`sc._ew_pixSkinL`, `sc._ew_pixUnitL`: by the layer bits, a piece under a listed one not listed again), and
  `_renderPixelMask` hands the list to the renderer for its render (`_ew_maskList`, `_ew_maskListSc`). three-renderer.js
  `_ewMaskListSetup` (any node renderer, set up after `init()`): for that render the scene's children are not walked; each listed
  piece whose parents are all shown up to the scene goes to three's own projection with its nearest Group's render order.
  The Pixelate "models" static pass and every other render are untouched. Off: `window.EW_MASK_LIST_OFF` (live).
  Proof (city probe, node renderer on WebGL 2, `--post`, ink style on, same frame conditions, the walk then the list): the mask
  drew the SAME objects in the SAME order (4 of 68 listed bodies in view); projection visits 30,487 → 37 (skinned) and 30,487 → 1
  (unit parts). On his WebGPU path the walk was already cut to ~4,000 by the mask files; the list makes it a few dozen.
  PROBE FACTS learned: playtest_city.js sets `EW_HQ_NO_POST` unless `--post` (no mask, no style without it); the ink style's
  picture is broken on the cloud's WebGL 2 software path (ground missing) with or without this change, so compare DRAWS (wrap
  `renderer.renderObject` during the render), not pixels; `EW_PROBE_GL=webgpu` + `--gpu=webgpu` runs real WebGPU on SwiftShader
  (black picture, counts only); a small room for a 40 s probe: `site_ow_r1`.
- THE GHOSTS KEPT (11-20, mondo: "still really bad slowdowns and freezes during battle, especially during combos (the ones where
  units have to be standing adjacent)"; his battle F3 in the city's fight room: 2.5 FPS, frame 412 ms, "770.7 re-records/s
  (tree 770.7)", "scene: classic draws 88.0", 278-820 groups re-recorded in one check, 4.2 shader builds/s, 11.5 new pipelines/s,
  "fight: may fade (own piece) 1507 (1371 groups)"). Reading: each fade of a piece (`_occApplyFade`: the occlusion fade, the
  canopy cutaway) cloned its material and `_occRestore` disposed the clone. A new material = a new render object + uniform
  buffers + bind groups (+ a pipeline lookup) per mesh per fade, and its one-piece bundle re-records (the tree hash holds the
  material's id). A combo's camera cuts recompute the blockers every frame and sweep hundreds of pieces in and out. At low FPS
  the fade's step (`rate * dt`, dt capped at 0.05) reaches its end in one frame, so pieces are restored and re-faded even faster:
  the slower it got, the more it rebuilt. Now the clone stays on its mesh (`_ew_occKeep`, registry `_occKept`) and is put back on
  at the next fade when the piece's material is the same object at the same version (opacity / colour / emissive copied again);
  freed when the mesh has left the scene (a look every 10 s) or past 4,000. Off: `window.EW_OCC_NO_KEEP`.
  The FIRST fade of a piece still pays; the fog fade (`_ew_fogOrig`) still clones each time. NOT measured on WebGPU (the cloud's
  SwiftShader WebGPU loses the device in the city: "createBuffer ... too large"); a VS-CPU arena match on the classic renderer
  ran 9 rounds with spells and no page error. Note for the lens: in a fight `_ewBunWalk` does not count shown / hidden pieces, so
  a visibility flip reads as "tree ... other".
- THE LAMPS PER CAMERA (11-20, mondo: "still huge slowdown for combo attack"; his second battle F3: 3.6 FPS, CPU 243 ms, "2609.5
  re-records/s (lamps 2609.5)", "Bundle spikes: 2312 walked · 2312 re-recorded · LAMPS MOVED" on every check, "pane: classic
  draws 773"). A combo's shot splits the screen (ThreeSplitscreen panes): two cameras render the fight's room in one frame, each
  with its own lit lamps (the rig lights what stands near its camera). `_ewBunTick` kept ONE lamp list (`r._ew_lights`, noted at
  the last render's first draw) and one stamp per group (`st.G`), so before each pane's render it compared against the OTHER
  pane's lamps and re-recorded all 2,312 groups, twice a frame. Now the draw hook also notes the list on the camera
  (`cam._ew_bunL`), the tick reads this camera's list, `lampMoved` is per camera (`_ewBun.lampGc`) and a group's stamp is per
  camera (`st.Gc[cam.id]`, swapped into `st.G` for the group's check; a camera first seen for a group starts from what it sees:
  its recording is fresh). One camera = as before. Old rule: `window.EW_BUN_LAMPS_ONE`. NOT measured on WebGPU. Left: the first
  split-screen shot of a fight still records every group once for each pane camera ("pane: classic draws 773 ms" once).
  THE GHOSTS KEPT (above) was a guess from the first battle F3 ("tree"); this one is named by the lens.
- OPEN (11-20 02:00, "The cars and the roads are glitching again"): NOT fixed by #2199 after all. Pattern across his F3s: the two
  sessions with the glitch (21:37, 02:00) both WALKED from the HQ into the city (dips at HQ squares first, "one rig: N scene
  moves"); the sessions without it loaded the city directly. So it is a crossing / stage thing on WebGPU, present since before
  21:37 11-19 (candidates by date: THE MAPS ON THE OBJECTS 20:01 + 20:39, THE HELD BOOK, THE BARE BONES, THE LIST KEPT, THE
  SHADOW KEY KEPT). What glitches is what the shell draws OUTSIDE its recording (cars `_ew_hqCar`, signals, road marks). The
  address-bar switch `?ew_weakmaps=1` loads with three's own WeakMaps (the maps off) to split "the maps" from the rest.

## THE FAR COLOUR (2026-11-25, mondo: "turn fog back on by default. bloom should stay off. and yes you can do the distance thing")
- Atmospheric perspective: a fogged material's colour drains toward its own grey with distance BEFORE the fog mixes in, with Scene Fog on
  or off. One row: `EW_AIR.desat` (how much a very far thing loses, 0.45) and `desatM` (the e-fold distance, 60 m); `_ewAirHold` writes
  the shared `_EW_DSAT` (uniform `uEwDsat` in the patched fog chunk; the WebGPU twin builds its fog node from `output` with the same sum).
  0 = off. `window.EW_AIR` is exposed for live retuning.
- Fog back ON by default: SHIPPED-KEYS ew_retro fogDensity 0.00008 -> 0.00044 (the factory 55 %, Fog Density scale 1); fogEnabled was
  already true. A player who set the slider or the toggle himself keeps his own value (Settings > Video).

## THE ONE AIR (2026-11-20, mondo: "it's just a hard cutoff from the horizon to the sky" + "one consistent fog system for the entire game, all rooms, exploration and battle and the main menu ... not per room")
- **Why the line was there:** the sky dome's fog band was written to END at the horizon (`uFogTop`), the ground fogged by camera
  distance in a colour the sky above it did not wear, and the far land past a room's edge had its haze painted in at the build.
- **One row, three-renderer.js `EW_AIR`** (`rho`, `base` per metre, `farM`, `hazeH`, `mist`, `mistH`, `mistMove`, `mistSize`,
  `mistSpeed`, `warmDay`, `warmDusk`). `_hqFogHold` writes the whole air for every walk frame AND the menu frame, `_hqFogBack` puts
  the room's values back. A room's own fog numbers are NOT read by the draw any more: `shell.fog.density`, `sky.fog.density / height /
  amount / top / band`, `shell.heightFog.h / amount`, a menu biome's `fog[1]`. Do not add per-room fog amounts; change `EW_AIR`.
  A room still owns its fog COLOUR (the clock's hour), its floor height and `shell.heightFog: false` (no mist here).
- **The levers (the same everywhere):** Scene Fog OFF = the clear day: `base` per metre + the soft band it leaves on the horizon.
  Scene Fog ON = + `rho` × Fog Density, the ground mist, a fuller band. Fog Horizon = how high the band and the mist climb. MAP LOOKS
  OFF = the player's fog colour everywhere (as before). Fog on can only ADD to the clear day's haze.
- **The sky's band:** new dome uniform `uAir` (x = the haze at the line, y = 1 / its height, z = warmth, w = the line). At the line it
  is `_ewAirFar` = what the air does to a thing `farM` m away, and it thins upward; same formula on the far scenery
  (`_injectHorizonFog`).
- **THE SAME AIR IN A FIGHT (same day, mondo: "I said to make the exploration and battle fog the same. We are going for a seamless
  transition, can't have that if the fog changes in between"):** one writer, `_ewAirHold(fog, units a metre, { wet, sun, dusk, keep })`.
  The walk (`_hqFogHold`), the menu and the battle's draw (`_ewAirFightHold`, round the frame's render) all call it; a fight has NO
  fog of its own. THE BOARD FOG (11-01) is off under the one air (`_bfogTick` returns at once); it is still there behind
  `EW_NO_ONE_AIR`. The sky shot thins the air through `keep`. A fight's painted silhouettes: `_ewAirPaintFight`.
- **THE AIR THINS UPWARD (same day, the Hollywood Hills at night stood as a flat green cut-out on a clear sky):** the distance fog on
  every fogged material is multiplied by the sky haze's own curve of the view ray's height over the line (`uEwAir2.z / .w`), so a far
  ridge and the sky behind it carry the same share at every height. `hazeH` 0.16.
- **Warm toward the sun + the drifting mist:** two shared objects in the patched fog chunks, `uEwAir` (the sun's heading, warmth,
  the mist's clock) and `uEwAir2` (patch size, depth). Walk only (the clock's sun); off under the player's own colour.
- **The far land** (`_hqBuildEdgeLand`): its far sheets take the scene fog now (were `fog: false` with haze baked in the vertex colours).
- **Fixed on the way:** a day room with no fog colour of its own faded to near black (0x0d0e12): it wears `HQ_WORLD_CLOCK.day.fog`.
- Every shader piece has its WebGPU twin (the fog node, the dome's node graph, the `hzfog` layer). Under water is untouched.
- Probe: `ThreeRenderer.hq.dev.air()`. Off (the rooms' own fog as before): `window.EW_NO_ONE_AIR` (set before a room builds).
- Checked by picture: the Desert walk (off / on / low density, classic + the node renderer), both menus, one fight (Giza). NOT yet
  looked at: indoor rooms, dusk, the other zones, a fight on a room (the hand-over itself). Disaster City at night: looked at 11-20.
  NOT built: lamps and neon glowing in the fog.

- THE LAMPS' WHY (11-20, his third battle F3, 02:10, a session loaded 3 min after THE LAMPS PER CAMERA merged: STILL "lamps
  2342.2/s", "2375 walked · 2375 re-recorded · LAMPS MOVED" on the main scene's checks, and "Shader builds 29.4/s"): so the lit set
  really changes every frame in a combo on ONE camera (the shader builds say three sees it too), or the check's camera has no
  list of its own. Not known which light. Added: the lamp stamp is by the SET (three sorts lights by id; the order no longer
  counts), and the lens's spike line now reads "LAMPS MOVED [cam N, n lights: +PointLight "name" in parent +shadow | -… | ~…]"
  (what joined, left or flipped its shadow flag against this camera's last list; fog and environment too; "(no list of its own)"
  when the camera never drew). The next battle F3 names the light. The fix is then at that light: into the rig, or held on for
  the shot.
- OPEN, his words 02:1x: "And the road is like flickering" (with the cars; the sessions that walked HQ → city). Flicker on a
  road reads like two surfaces in one plane or shadow acne (THE ZSEP's note on the Bayside ground), or a piece drawn on
  alternate frames; not told apart yet. Live switches to try while looking at it, one line in the console:
  `EW_SHADOW_KEY_EVERY = EW_MASK_LIST_OFF = EW_HQ_STILL_NO_HELD_BOOK = EW_BUN_TARGETS_EVERY = EW_OCC_NO_KEEP = EW_BUN_LAMPS_ONE = true`.
- THE BUILD LINE (11-20, his 02:24 battle F3, a session loaded 7 min after THE LAMPS' WHY merged: its spike lines read "LAMPS
  MOVED)" with no "[cam …]", so the browser was still running an OLDER three-renderer.js; the 02:10 F3 very likely ran without
  THE LAMPS PER CAMERA too). The page comes from Render, which redeploys some minutes after a merge (longer when PRs land back to
  back), and until the page carries the new `?v=` token the browser keeps the old cached script. The lens's second line is now
  "Build ?v=<token of the page> · renderer code <stamp>" (`_ewBuildTok`, `_EW_TR_STAMP` at the top of three-renderer.js). RULE:
  bump `_EW_TR_STAMP` in every PR that changes the walk's / the fight's drawing, and read that line in his F3 before
  concluding a fix did or did not work. No judgement on THE LAMPS PER CAMERA is possible from the 02:10 / 02:24 readouts.
- THE LIST COPIED + THE BUILDS' NAMES (11-20, his 02:37 battle F3, the first on a known build: "Build ?v=…buildline-10 · renderer
  code 11-20 lamps-why"). THE LAMPS PER CAMERA works: 0 re-records/s in the steady combo frames (was 2,300-4,500), one 4,598
  re-record frame = the shot's two new pane cameras recording the room once each (a shot's panes are NEW camera objects each
  time, ids 96246 / 96247). Two false alarms left, named by THE LAMPS' WHY: "LAMPS MOVED [cam 96246, 0 lights: -AmbientLight
  "ew rig a" … -PointLight "ew rig p"]": the kept list was three's own render-list array, emptied when that camera's list begins
  again; the unit mask draws with the same camera and no light on its layers, so the reference read empty at the next check.
  A COPY is kept now. Per-camera stamps are capped (8 a group, 32 lists) since panes keep coming.
  STILL 4.7 FPS in that F3, and not from re-records: "scene: classic draws 93.3 ms" for 105 meshes, every slow frame "1 shader
  builds · 1-3 new pipelines" (5 builds and 6 pipelines a second, "Late look … 6 compiling"), one "_popDamageFeedback 254 ms"
  timer. So a combo still BUILDS SHADERS mid-fight, ~50-270 ms each. Which looks is not known: the lens now lists "Last shader
  builds (newest last): <material type, name, node kind, fade-clone / shadow / see-through> on <skinned / batch / sprite + name>
  (pane / side)", the last 12 (`_ewKeep.last`, filled in `debug.onNodeBuilderCreated`). `_EW_TR_STAMP` = "11-20 builds-named".
- THE COMBO, AFTER THE LAMPS (11-20, his 02:48 battle F3 on "renderer code 11-20 builds-named"): **37.0 FPS, CPU 22.1 ms** in a
  combo (3.6-4.7 FPS before), 7.9 re-records/s (was 2,300-4,500). What is left in a combo:
  (1) slow frames of 240-520 ms, each "1-3 shader builds · 1-12 new pipelines", all in "scene: classic draws". THE BUILDS' NAMES:
  "MeshBasicMaterial see-through on skinned mpfb_male (side)", "MeshLambertMaterial see-through on skinned
  EWCreator_wear_feet_bs", "MeshPhysicalMaterial see-through on skinned EWCreator_hair_hair", "… fade-clone see-through on Root /
  Glass_Cap", "node:fxop see-through on batch fxBatch / fxGlobs". So: a UNIT GHOSTED in a shot (`_occSetUnitGhost` sets
  `transparent = true` on the unit's own materials: a new material key = a new node build + pipeline per body material, 150-300
  ms each for a creator body), a wall's first fade clone, and a spell's see-through batches. NOT known: whether the time is
  three's node build (CPU) or Firefox compiling the pipeline at `createRenderPipeline`; a Firefox profile of two combos says
  which. Then: node build = pre-build the see-through twin of each body material when the unit joins the fight (the kept builds
  hand it back); pipeline = make it off the frame (THE LATE LOOK) and keep the solid look until it is ready.
  (2) "Bundle spikes: 820 re-recorded (values 820): room hq_ceil" several checks in a row: the canopy / fade stepping the
  opacity of 820 one-piece ceiling groups each frame = 820 value re-records a frame while it fades (5-6 ms check + their
  replays); a fade's opacity should not need a re-record (a demoted group lets three refresh values itself).
  (3) "Pick (raycasts) 370/s · 42.9 ms/s" in the combo (36-81/s before).
  The walk in the same session: 52.8 FPS, CPU 14.6 ms.
- THE PORTRAITS STEP ASIDE (11-20, his combo Firefox profile, 20:59 local, 132 s; F3 03:01: 17.2 FPS, CPU 51 ms). The profile's
  first line: **27.6 % of the main thread asleep in `__psynch_cvwait` / `semaphore_timedwait`**, i.e. blocked on Firefox's GPU
  process: (1) 18.65 % under three-renderer.js `_ptLiveTick` (THE LIVE PORTRAITS, 12 a second for up to 2 bodies):
  `CanvasRenderingContext2D.drawImage(P.canvas)` of the portrait renderer's WebGL canvas = `PWebGL::Msg_ReadPixels`, a
  synchronous read-back that waits behind the game's own WebGPU frame, so it costs MOST when the fight is slowest; (2) 5.4 % under
  three's `_copyImageToTexture` → `GPUQueue.copyExternalImageToTexture` (canvas / image sheets uploaded from classic draws: 3 %
  re-uploads through `_updateBindings`, 2 % first uploads at `_createBindings`; which sheets is not known yet). No shader-build
  or pipeline function is near the top in this recording.
  Fix for (1): the tick measures its own beat (one a frame); over 28 ms the portraits move every 400 ms, over 45 ms once a
  second, at full pace 12 a second as before; a portrait on several HUD canvases is read back once and copied canvas to canvas.
  Old rule: `window.EW_PT_LIVE_STEADY`. Also: `_ewBunFieldTargets` refills one kept array ("targets 18-77 ms (1888)" spikes).
  `_EW_TR_STAMP` = "11-20 portraits-aside".
  Same F3, not fixed here: "943 re-records/s (tree)", "275-820 re-recorded" per check on `room hq_ceil` one-piece groups
  (tree "other" = a fade's material swap or a ceiling shown / hidden: each start and end of a ceiling's fade re-records its group,
  820 at once when the camera cuts); hud.js `EntropyTrace` draw 2 % (reads `clientWidth` every frame); RULE for the HUD: never
  `drawImage` a WebGL canvas per frame on Firefox.
- THE PORTRAIT WITHOUT THE WAIT (11-20, mondo: "do the proper fix. I don't understand how adding a little portrait slows the game
  down so much ... why is adding 1 more unit making the game slow down?"). It was never the extra body (128 × 128, one small
  render): it was `drawImage(WebGL canvas)` onto the HUD's 2D canvas, a synchronous read-back in Firefox that holds the main
  thread until the GPU process answers, behind the fight's WebGPU frame. `_ptLiveTick` now reads back WITHOUT waiting, on WebGL 2:
  `_ptReadAsk` (after `_ptRender`: `readPixels` into a PIXEL_PACK_BUFFER + `fenceSync`, flush), `_ptReadTake` (every tick:
  `clientWaitSync(…, 0, 0)`; once passed `getBufferSubData`, rows turned upright, colours un-premultiplied, `putImageData` into
  the sub's own small 2D canvas, then `drawImage` 2D → 2D onto each HUD canvas), `_ptReadFree` (in `_ptDrop`). One read on its
  way per portrait; the picture is a frame behind its body. Full PT_LIVE_FPS again (the step-down of THE PORTRAITS STEP ASIDE
  only applies to the old copy path: no WebGL 2, or `window.EW_PT_LIVE_COPY = true`). `_EW_TR_STAMP` = "11-20 portraits-no-wait".
  Proof (cloud probe, `site_ow_r1`, Agent Locke's cast portrait attached to a test canvas; note playtest_city.js sets
  `EW_DISABLE_CAST`, the eval must clear it): the new path's picture and the old copy's are the same portrait, upright, same
  colours (opaque pixels 7,710 vs 7,818, top / bottom 2,666 / 5,044 vs 2,675 / 5,143, mean colour 138,128,129 vs 138,127,128;
  the difference is the animation between the two shots). The stall itself only shows on Firefox with WebGPU busy: his next
  profile should have no `PWebGL::Msg_ReadPixels` under `_ptLiveTick`.
- HIS 03:40 BATTLE F3 + FIFTH PROFILE (11-20): (a) THE BUILD LINE reads "?v=20261120-oneair-02-cors · renderer code 11-20
  builds-named", the same as his 03:01 F3: that tab never got THE PORTRAITS STEP ASIDE (merged 03:09) nor THE PORTRAIT WITHOUT
  THE WAIT (03:2x); main's page token is `20261120dist-cors` by now. Either the tab was not hard-reloaded or Render is serving
  an old page; nothing about the portrait fixes can be read from it. (b) The profile (200 s) holds only the parent process and
  the GPU process; the game tab's own thread is NOT in it, so no game JS can be read. (c) What the GPU process's CanvasRenderer
  thread shows (57 % busy; share of its CPU): `__bzero` 12.2 %, `-[AGXBuffer initWithDevice…]` 8.3 %, buffer `dealloc` 3.8 %,
  `__mmap` 3.9 %, `madvise` / `munmap` ~2.7 %, `copyFromBuffer:…toBuffer:` 1.6 % = about 30 % of that thread CREATING, ZEROING,
  COPYING FROM AND FREEING small Metal buffers. Reading: every `GPUQueue.writeBuffer` (a uniform group's write) becomes a fresh
  staging buffer in Firefox's wgpu (allocate, zero, blit, free). The fight refreshes "whole groups 908" objects a frame (the
  one-piece ceiling / wall groups a fade demoted) on top of the ~200 classic draws, each a write when the camera moves. So the
  count of uniform writes a frame is a GPU-side cost on Firefox, not only a JS one ("One write" already merges the ranges of
  one buffer). The lever: fewer objects refreshed a frame in a fight (the 1,400 one-piece "may fade" groups, the demoted ones),
  not a cheaper write. `PWebGL::Msg_ReadPixels` (the old portrait copy) is 0.8 % of that thread: cheap for the card, the cost
  was the main thread waiting for it.
- THE PORTRAIT'S OWN CANVAS (11-20, his sixth Firefox profile + 03:52 battle F3, the first on "portraits-no-wait"): THE PORTRAIT
  WITHOUT THE WAIT DID NOT WORK. 16.3 % of the main thread was still blocked, now in `WebGL2RenderingContext.getBufferSubData`
  (`PWebGL::Msg_GetBufferSubData`) under `_ptReadTake`. LESSON: on Firefox EVERY WebGL call that must answer (readPixels,
  getBufferSubData, drawImage / toDataURL of a WebGL canvas) is a synchronous round trip to the GPU process's canvas thread,
  which is the thread drawing the game's WebGPU frame; a pack buffer + fence does not make it asynchronous there. The only
  read-back that does not wait is none.
  So: a live portrait draws into a small WebGL canvas of its OWN (`_ptOwnMake`: its own WebGLRenderer, the studio's scene and
  camera, `_ptRender(S, false, dt, own.r)`), and that canvas is what the HUD shows: `_ptOwnMount` puts it right after the HUD's
  own canvas (hud.js LiveFace: a canvas in a foreignObject; same `width:100%;height:100%` box, class `ew-live-own`), hides the
  HUD's while it stands there and gives it back when the place goes. The biggest of a portrait's HUD places gets it; its other
  places take a copy once a second (the one waiting call left, 1 a second in place of 24). `_ptOwnFree` in `_ptDrop`. The
  pack-buffer code is gone. Old copy (stepped down when slow): `window.EW_PT_LIVE_COPY`. `_EW_TR_STAMP` = "11-20
  portrait-own-canvas". Cost: one more WebGL context a live portrait (2 at most) and its model's GPU data a second time.
  Probe (cloud, two HUD-like round slots, Agent Locke): the own canvas sits in the bigger slot with the HUD canvas hidden, the
  small slot shows the copy (7,777 opaque pixels), and when the big slot is removed the canvas moves to the other one. Picture
  `shots/portrait_own_canvas.png`.
  Same F3 (10.9 FPS, CPU 60.7 ms in a combo): besides the portrait wait, "scene: classic draws 36.7 ms" with 7 shader builds
  and 7 pipelines a second, named: spell effects ("MeshBasicMaterial / SpriteMaterial see-through on ew scene", "node:fxop
  see-through on batch fxBatch / fxGlobs", "ew_node_prog") and "kept 640/384/768" = all three keep lists AT THEIR CAP, so a
  build put aside is thrown out and made again. Next: raise `_EW_KEEP_CAP`, and pre-build a spell's looks when it is equipped.
- THE FIRST FIGHT PAYS (11-20, mondo after THE PORTRAIT'S OWN CANVAS: "my 2nd and 3rd fights after this one were a lot smoother
  and the combo attack didn't have a slow down"). So what is left of the combo slowdown is FIRST-TIME work: each look a fight
  shows for the first time in a session is built once (a spell's effects, a ghosted unit's see-through materials, a wall's first
  fade, a shot's two pane cameras recording the room), and later fights find it made. `_EW_KEEP_CAP` raised from 640 / 384 /
  768 to 1,600 / 1,000 / 2,000 (the lists were full in his fights, so kept builds were being thrown out). `_EW_TR_STAMP` =
  "11-20 keep-more". Next for the first fight: build a unit's spell looks and see-through twins when the fight is set up
  (behind its start), not at the first cast.
- THE SHADER COUNT (11-20, mondo: "what are all the shaders? can any of them be dropped?"). A census in a city probe (node
  renderer on WebGL 2, post on, three views of Disaster City; every render object's node build grouped by identity; recipe:
  walk the meshes' render objects through the Symbol-keyed Maps of THE REST OF THE MAPS, key by `ro._nodeBuilderState`):
  **198 distinct shaders for 19,149 render objects**, 82 kinds by what a designer would call a look. By family: Lambert 71
  (1,450 objects: props, bodies, instanced props), Basic 41 (2,393: glows, marks, see-through effects, unlit pieces), the
  shadow pass's depth shaders 40 (2,290), Phong 33 (6,099: the buildings and ground), wind 4, terrain 2, fluid 2, sprite 1,
  points 1, line 1, + the 9 post passes and the unit mask (not counted). The same LOOK appears as several shaders (24 plain
  shadow shaders, 9 "Lambert, instanced, sheet, two-sided, takes shadow", 6 "Phong, sheet, takes shadow"): they differ only by
  the geometry's attribute layout (a second UV set, vertex colours, tangents present or not) or by which optional sheet is set.
  Size: a lit shader is 35-51 KB of code, the terrain's 88 KB, a shadow one 2-4 KB. A fight adds its own (a ghosted unit's
  see-through twins, each spell's effects).
  What could go, cheapest first: (1) the shadow pass to ~4 shaders (plain, cut-out, skinned, instanced): it only needs
  positions (+ UV for a cut-out), so the layout differences are waste: -35, nothing visible. (2) Lambert and Phong made one
  family: the buildings' Phong shine is the only visible difference: about -30. (3) Flags that fork a look for little: two-sided
  where the back is never seen, "takes shadow" off on small props, vertex colours carried by models that are white: -20 to -30,
  each needs a look. (4) Layout forks of the lit shaders (strip unused attributes at load): -10 to -20, nothing visible.
  Each shader costs a "first" in every render (~20 µs) and a build the first time it is met.
- THE KEY BY WHAT IS READ (11-20, mondo "Yes please" to cuts 1 + 2 of THE SHADER COUNT). RESULT: 198 → **180** builds in the same
  census (three runs: 198, then 191 / 195 with the first half of the change, 180 with all of it), the shadow pass 40 → 26. LESS
  than the ~45 promised: the premise "the forks are unused attributes" was only partly right. What the change does, in
  `_ewInstShareSetup` (the RenderObject prototype): `getGeometryCacheKey` for a shadow-pass material or a plain Basic / Lambert
  / Phong / Standard / Physical material (no `_ewNode`, no hook, not a node material, a Mesh) lists only the attributes that
  material can read (position; normal; the uv sets when it has a sheet or, for a shadow, cuts out; `color` with vertexColors;
  `tangent` with a normal map; the skin's two); while a BUILD's key is written (`geoForBuild`, set in `gkInst`) it also leaves
  out where an attribute sits in its buffer (stride / offset) and the index flag (the pipeline's key keeps them);
  `getDynamicCacheKey` + the material key read receiveShadow as off for a shadow-pass material. Off: `window.EW_GEO_KEY_FULL`
  before the first draw. `_EW_TR_STAMP` = "11-20 key-by-read". Picture: the same city view as 11-19's, shadows / props /
  buildings alike; no page error, no "draw failed".
  WHAT REALLY FORKS A LOOK (measured on the shadow pass: 29 builds, only 11 different shader TEXTS): the skeleton's bone count
  (8 values: three sizes the bone array by it, so every rig with another count builds every one of its looks again), the render
  context's id (the same pass into 2 targets = 2 builds each), `side`, cut-out or not, instanced or not. The text-identical
  builds share one GPU program already; what they cost is the node BUILD the first time and a "first" per render. Next cuts, in
  order: (a) one bone-array size for all rigs (pad to the largest, or the bone texture) = the biggest fork of the skinned looks;
  (b) the context id out of the key where the targets have the same formats; (c) `side` out of the build key (it is pipeline
  state). The Lambert (72) and Basic (36) families were not broken down yet: run tools like the shadow one before cutting.
- THE SLOW FIRSTS (11-20, mondo picked "first fight stutter"). His sixth profile's longest frames, one by one (tool: group the
  samples into frames by the animation-loop root, list each long frame's leaf JS + its native leaf): **291 ms = ONE sheet upload,
  211 ms asleep in `copyExternalImageToTexture`** (`_copyImageToTexture` ← `updateTexture`; which sheet is not in a profile);
  152 / 117 / 105 ms = shader node builds (`build` / `setup` / `getChildren` / `NodeVar`), several a frame; 113 ms at the fight's
  start = 77 ms asleep inside `_fieldBatchTick` → `_hqBatchTick` (a synchronous call into the GPU process; which is not known).
  Over the whole 22 s recording the node builds were 5.4 % (~8 ms a build on average): the stutter is a few very long firsts,
  not their sum. So the first fight needs NAMES before a warm-up can be aimed. Added to the lens: "Slow first-time work
  (session's worst)": every sheet upload ≥ 12 ms (`backend.updateTexture` / `generateMipmaps`, timed in `_ewBunSetup`'s hook;
  the sheet's name, file, size, kind of picture: img / bitmap / canvas / video / data) and every shader build ≥ 20 ms
  (`_nodes.getForRender`, with its look from THE BUILDS' NAMES), each marked fight / walk and the time; the 16 worst of the
  session (`_ewSlow`, `_ewSlowNote`). `_EW_TR_STAMP` = "11-20 slow-firsts". The fix follows that list: a sheet that is an `img`
  = decode it (`image.decode()`) and upload it when the fight is set up; a build = make the look's twin then.


## THE GRASS RINGS (2026-11-20): detail by distance for the walked room's grass
mondo in the Woods: "the grass loads in late as I get closer to it". The walked room's grass field is now three rings of less and less detail out
to 110 m, each tuft sized by its distance in the shader (nothing appears, nothing is cut off), paid for by culling the cells off camera and by
dropping the per-cell tuft sort. The whole note: areas-complexes.md "THE GRASS RINGS". For models the same idea is THE LOD LEVELS above; only 13
model files have lower copies baked so far.


## THE STEPPED SUN (2026-11-20, mondo: "My character's shadow looks like it's pulsating or wavy or rippling when I stand still, but it doesn't do that when I am moving ... it's not just my shadow it's like some other stuff too like textures or other objects or their shadows")
WHAT IT WAS. In a clocked outdoor room the world clock turns the sun (the key light, `H.keyDir`) a little EVERY frame (`_hqClockTick`:
a 24 minute day, ~0.15-0.3 degrees a second), and `_hqShadowTick` took that direction every frame. The sun's map is snapped to its own
texel grid "so nothing swims", but that grid was pinned to the ROOM'S CENTRE (`round(c . right / texel)`, `c` measured from 0, 0): when
the direction turns by an angle a, the grid slides by (distance from the centre x a) at the walker. Disaster City is 728 x 756 m: at
the spawn (116 m out) one 60 Hz frame of sun slid the grid ~0.25 of a texel under every shadow, at 300 m ~0.6. So every shadow edge, and
the fine self-shadow on every sunlit surface (what he read as "textures"), was sampled from a different place each frame: a 60 Hz
crawl on everything the sun lights. A walking camera hides it; a still one shows it.
THE SAME FUNCTION HELD A SECOND FAULT: the map's target kept only the walker's place ACROSS the light (`right`, `up`); along the light it
stayed on the plane through the room's centre. The map's depth range is `D` either side of that plane, so a walker more than ~70-150 m
from the centre ALONG the sun's direction (by the room's `top`) stood outside it and nothing near him cast or took the sun's shadow.
WHAT IT IS NOW (`_hqShadowTick`, `H.shadows.dir / right / up / anchor`):
- the shadow's direction is HELD and follows `H.keyDir` in steps of `HQ_LIGHT_RULES.shadows.sunStep` degrees (0.25, about one step
  a second; 0 = every frame). Between two steps the map's camera does not move at all while he stands, so a still scene draws the same
  map every frame. The key light's own direction (its shading) is the held one too (a step changes it by under 1 %); the dome's sun
  disc still glides (`K.sunCur`).
- the grid is pinned to where the map last stood (`anchor` = the last target, beside the walker), not to 0, 0: a step turns the grid
  about the walker, so at a step the shadows near him keep their samples and move by a fraction of a texel (his own shadow ~1-2 cm).
- the target carries the walker's place along the light too (`rel . dir`): the map's depth is centred on him anywhere in the room.
- a snap takes the direction at once: `H.shadows.snap` (set by `_hqClockApply`'s snap, `_hqClockArm`, a crossing's turn, a turning
  plot). `H.shadows.dirty` is NOT that flag: a rolling prop sets it every frame.
Old behaviour, live: `window.EW_SUN_SMOOTH = true`. `ThreeRenderer.hq.dev.polish().shadows` shows `sunStep` and `sunSteps` (steps
taken). The fight's own sun does not move (the clock is held in a fight). All of the sun's uniforms (`lightShadowMatrix`, the light's
position and target, bias) are in three's shared render group, so a step reaches every object in the same frame, rested or not (THE
QUIET REPLAY above).
MEASURED (llvmpipe probe, `site_ow_l3`, the walker still at z 100, the clock slowed 40x so one probe frame turns the sun as much as
one 60 Hz frame; HEAD 7308425 + this change): old rule, the map's camera moved on 10 of 10 frames, and 228-539 pixels changed along
one still shadow edge between two shots a few frames apart; new rule, the camera moved only on the steps (6 in 9.5 s at full clock
speed) and 0 pixels changed. At full speed over 33 s the shadows had followed the sun. The old rule's near plane also cut the redwoods'
crowns toward the sun at that spot (holes of light in the trail's shade); with the map centred on the walker the shade is whole.
Disaster City itself could not be probed (the cloud container ran out of memory three times); the code path is the same.
IF HE STILL SEES IT: ask where. Indoors there is no clock; the candidates there are the hero lamp's held map (THE STILL TORCH, THE
MOVING SIDES: `window.EW_HERO_SHADOW_EVERY_FRAME = true`, `EW_HERO_ALL_SIDES`) and the quiet replay's 60-frame turn (`EW_BUN_TURN_20`,
`EW_BUN_FULL_REFRESH`).

## THE PHONE BOOT (2026-11-20, mondo: "The game keeps crashing for me on my phone ... iPhone 13. Probably crashing trying to download a bunch of stuff")
Measured in Chromium on the "iPhone 13 landscape" profile (EW_MOBILE + EW_PERF_LOW on by themselves), llvmpipe, every file from the CDN.
NOT measured on the phone itself: no WebKit in the cloud container. He did not say where it dies; the numbers below say the title was enough.
- **What was found at page load, before the first tap:** 666 files, 656 MB (123 models = 605 MB) on a cold start; the emulated browser died there.
  With the manifest in time: 693 files, 258 MB, JS memory 811 MB at the title, the tab at 1.3 GB. All of it the SPELL LIBRARY.
- **Cause 1, the party builder's warm.** party-builder.js mounts at page load under the title (resetGame renders PARTY_BUILDER) and its mount
  effect called `ThreeVFXEffects.warmSpellLibrary()`: ~190 models (115 spell props asked for in the same 3 seconds, the rest through the
  one-at-a-time queue). In Low mode that effect now warms nothing; `libWait` still loads the library for a preview that needs it and the battle's
  loading card loads it as before. Desktop keeps the warm (mondo 10-05, NO STAND-INS).
- **Cause 2, the manifest race.** `_asManReady` gave up on ASSET_MANIFEST.json after 2.5 s (`AS_MANIFEST_WAIT_MS`) and every model asked for after
  that was the ORIGINAL file (a Meshy prop: 10-13 MB, four 2048 px PNG sheets) in place of its `.opt.glb` (2 MB, KTX2). A phone still parsing the
  game's scripts misses 2.5 s easily; the first probe run did. Low mode waits 30 s (`AS_MANIFEST_WAIT_LOW_MS`); a failed fetch still settles at once.
- **The spell props load three at a time on a phone** (three-vfx-effects.js `_spellLibWarm`, Low mode): same files, same promise, same progress
  count. A cast that needs a prop the warm has not reached still loads it at once (`_wpnLoad`).
- **The loose sheets** (three-renderer.js `_lowSheetCap`, Low mode only, off: `EW_NO_LOW_SHEET_CAP`): a picture loaded through `textureLoader.load`
  is drawn down to 2048 px when it lands, a `_miscTex` sheet to 1024 px. The menu's far pyramid wore a 4096 x 4096 PNG (85 MB of video memory);
  the menu scene's sheets went 148 MB -> 71 MB. A GLB's own sheets were already capped (512 px, the KTX2 cap); these never were.
- **ONE COPY ON THE GPU** (three-renderer.js `_hqTex`, EVERY device, off: `EW_NO_SHARED_SHEETS`): a repeat of a building sheet (`name|ru|rv`) was a
  new Texture holding the first one's image, and three uploads one picture per `source`, so the foyer held one wall sheet eleven times: 55 sheets
  at 1254 px for a dozen files. A repeat now shares the first one's `source` (what `Texture.clone()` does); repeat / offset stay per texture.
  Foyer, phone profile: textures on the GPU 196 -> 142, the GPU process 1,329 MB -> 956 MB, the picture the same (proof pictures compared).
  RULE: a second Texture of a file already loaded takes `.source`, never `.image`.
- **THE PHONE DRAWS CLASSIC** (index.html THE WEBGPU SWITCH): on a phone (UA iPhone / iPod / Android Mobile) in Low mode AUTO = the classic
  renderer: no probe, no three.webgpu.js. WebGPU became the default on 11-11 and reaches iPhones through Safari 26; every phone memory pass was
  measured on the classic renderer, the one his phone last ran (10-27). A picked WebGPU (Settings, `?ew_gpu=webgpu`) is honoured; iPads and
  desktops are untouched. UNPROVEN that WebGPU was part of his crash: it is the cautious choice until a phone run says otherwise.
- **After, same profile:** title 539 files / 51 MB (18.6 MB of it the logo video), JS memory 192 MB; menu 71 files / 44 MB; Play into the foyer
  104 files / 136 MB. The library loaded for a fight rests at about 400 MB of JS memory in this emulation (no compressed-texture support under
  llvmpipe = every KTX2 sheet as RGBA; a phone's ASTC is about a quarter of that).
- **STILL OPEN:** (1) the whole library still loads for every fight on a phone; a per-fight load needs a spell -> prop table that does not exist.
  (2) The spells' copy of a prop keeps its normal + metal/roughness sheets (the rooms drop theirs, THE UNDRAWN MAPS). (3) The menu scene stays in
  memory during the walk. (4) The title's logo video is 18.6 MB. Ask him WHERE it dies if it still does.
- **DISASTER CITY DOES NOT FIT A PHONE (measured after the fixes, same profile, room ready in 420 s):** 746 files / 438 MB to enter, JS memory
  1,416 MB, geometry 846 MB, textures 933 MB (1,365 on the GPU), 5.6 M triangles, 7,283 draw calls, 406 model files held (465 MB against the
  phone's 320 MB budget, 1 file evicted). An iPhone 13 has 4 GB and Safari ends a tab near 1.5 GB. CONTINUE resumes in the saved room and the
  menu's arrival warm warms that room, so a save standing in a big outdoor zone ends the tab on Play, whatever the boot does. Nothing in this
  pass changes that: a phone needs its own tier for the plot-built zones (a smaller built radius, the far LODs only, no whole-room build).
- Desktop check of ONE COPY ON THE GPU: the foyer on the "Desktop Chrome" profile, HEAD 2a47c0f, no page errors, the picture right.

## THE SOFT CANVASES + THE LOG SCROLLS WITH THE FRAME + THE LABELS' LIST (2026-11-22, mondo in a fight, Firefox / Mac / WebGPU: "Still getting a lot of frame dips in battle ... It dips when taking damage")
His two F3s: "1384 ms upload · 158×168 canvas" (and 557, 272, 77, 53 ms the same), "timers 63 (slowest 57 ms _popDamageFeedback)",
"!! filterAndFlatten < zOrder 83K/s". The 1,000 / 2,000 ms "slow frames" with 10-50 ms of JS are the tab in the background
(the browser runs a hidden page once a second); the dip log leaves them out. A profiled fight in the cloud browser named the rest:
- THE SOFT CANVASES (three-renderer.js `_ewSoftCv*`). The 158×168 canvas is a unit's NAME PLATE (`_pmPaint`): every HP change
  paints it again and uploads it (57 uploads in 45 s of a fight). Firefox keeps a 2D canvas on the GPU process, so three's upload
  (`copyExternalImageToTexture`) and every `getImageData` (the hit number's tint + side edge, battle.js `_hitReadDress3D`) wait for
  that process to read the canvas back, behind the frame it is drawing. Now: on Firefox every 2D canvas made off the page is asked
  for as `willReadFrequently` (the `getContext` wrap; it lives in the page's memory), and such a canvas goes to the GPU as bytes
  (`getImageData` + `queue.writeTexture`, flip + alpha done in JS; `textureUtils._copyImageToTexture` wrap, set up in `_ewKeepSetup`).
  F3 line "Soft canvases on · N made · N sent as bytes (ms each, worst) · N fell back". Off: `window.EW_NO_SOFT_CANVAS`. Any
  browser (to test): `window.EW_SOFT_CANVAS` or `?ew_softcv=1`. Cloud check (Chromium, WebGPU on SwiftShader, forced on): 128 plates
  and sheets sent as bytes, 0.43 ms each, worst 5.2, none fell back. NOT measured on Firefox / Mac: his next F3's "Slow first-time
  work" must show no canvas upload from the new session; if one still does, the wait is not the canvas read-back.
- THE LOG SCROLLS WITH THE FRAME (ui.js `_clogToBottomSoon`). Every hit: flashUnit → focusUnitPanel → renderIfDirty → renderTeams →
  renderFloatCombatLog → `_clogToBottom` read the log's scrollHeight right after the HUD was rewritten = a whole-page layout on
  the spot, ~30 ms a hit in the cloud browser (427 ms of a 70 s fight). The scroll now waits for the next frame; until then
  `_clogAtBottom` says yes, so a burst's lines all stick. After: 1 ms.
- THE LABELS' LIST (`_css2dRender`). CSS2DRenderer walked the scene twice a frame (its recursion + `zOrder` → `filterAndFlatten`) to
  find the CSS2D labels (the CUBE plates). The count that already ran on arrivals keeps the labels (`sc._ew_c2L`); the renderer is
  handed a stand-in root with only the ones in the scene and shown. Off: `window.EW_CSS2D_WALK`. F3 after: "Scene walks: none".
- NOT changed: `ew_grass_field` 359K triangles (one draw, GPU side, a steady cost at 63 FPS, not a dip); the plates still paint
  on every HP change; `_wmMenuRects` (~4 ms a second of DOM reads). `_EW_TR_STAMP` = "11-22 soft-canvas".

## THE SKIN READS THE NORMAL AND THE TANGENT (2026-11-22, mondo: "im trying to rotate the map but it gets to a certain point and then the screen freezes but i can still see the shadows rotating")
- **His crash trail** (WebGPU, Firefox): `RenderPipeline 'renderPipeline_MeshLambertMaterial_1266' requires vertex buffer 5 to be set`
  in squad setup, then `renderPipeline_ShadowMaterial_1654 ... vertex buffer 4` in a Tower of Babel fight. WebGPU refuses the WHOLE
  frame's commands for one such draw: the picture stands still on every frame the unit is in view (turn it out of view and it moves
  again), while anything not in that pass keeps going.
- **Cause**: THE KEY BY WHAT IS READ (11-20) keyed a plain material's build by the attributes the MATERIAL reads. three's skinning
  also reads the geometry's normal whenever it has one and its tangent whenever it has both (it turns them with the bones), its
  instancing reads the normal, morph targets may. Unit files differ (the rabbit carries TANGENT, the gangster does not), so two
  skinned units with the same kind of material shared one build; the one without tangents was drawn with a shader and pipeline
  that want a tangent buffer it never sets. Which unit built first decided who broke, so it came and went with the team.
- **Fix** (three-renderer.js `getGeometryCacheKey` in `_ewInstShareSetup`): a skinned mesh's key always holds normal + tangent,
  an instanced or morphed mesh's its normal, a batched mesh keeps three's full key; the pipeline's half of the key also holds each
  attribute's number type and width. Old key: `window.EW_GEO_KEY_FULL = true`.
- **Proof** (cloud browser, WebGPU): before, 7 Random teams in squad setup = 36 validation errors, draws with 5 buffers on a
  6-buffer pipeline (`char1`, shader attributes position, skinIndex, skinWeight, normal, tangent, uv). After, 31 Random teams and a
  Tower of Babel fight turned 360 degrees: 0 errors, 0 short draws. `/mnt/project-files/rotate-freeze-20261122/` (the probe that
  counts a draw's buffers against its pipeline's: `vertex-buffer-probe.js`).
- **WebGPU in the cloud browser**: headless Chromium 153 loses its WebGPU device as soon as the game draws ("A valid external
  Instance reference no longer exists"). Headful on Xvfb holds: the harness's `--gpu webgpu` is headful since today.
- **RULE**: a build key may only drop an attribute when NOTHING in three's build reads it for that object: check
  `hasGeometryAttribute` / `geometry.hasAttribute` in three.webgpu.js (skinning, instancing, batching, morphs) before cutting a key.


## THE SHEET WITH NO PICTURE (2026-11-22, mondo: "i went across and the screen was black in the circus")
- **His crash trail** (WebGPU, Firefox, `site_prebuilt_area51_ow_circus` entered from the Desert): `a draw failed and was skipped
  (elephant-3d / MeshLambertMaterial: can't access property "complete", image is null)`, the same throw from `Render Pipeline /
  RenderPipeline` (= the WHOLE frame skipped: black world, HUD fine), `Unsupported texture type with RGBFormat. 1009`, and, when he
  opened the dev tools (a resize), `Texture with 'depth' label has been destroyed` in Queue::submit.
- **Cause**: the elephant is an FBX whose sheet (`elephant-3d.png`) is the FBX loader's own fetch, so the model is built while
  the picture is still on its way. `_hqPropMatPick` sets the sheet's colour space and FLAGGED it for upload (`needsUpdate`) with no
  picture. three's node renderer reads `image.complete` of a flagged sheet without checking for null and throws, on every frame
  until the picture lands (WebGL just skips such a sheet). A direct draw is caught by THE DRAW GUARD; a path outside a draw is not.
- **Fix** (three-renderer.js): (1) `_ewTexSetSRGB` reports "changed" (its callers' cue to flag) only for a sheet that has its
  picture: the root cause, for all 20-odd callers. (2) `_ewGpuSafeTextures`: three's `Textures.updateTexture` gives a flagged sheet
  with no picture three's placeholder instead of throwing (gpuStatus: "sheets with no picture N (first: name)", one console line);
  an 8-bit RGB sheet becomes RGBA (the texture loader marked every JPEG RGB: those drew as the blank placeholder on WebGPU; a data
  sheet's bytes are widened); a destroyed texture goes with the late frees (the next frame's first render), so a resize can no
  longer pull a pass's texture from under commands already encoded. (3) THE GROUP GUARD: a throw while a recorded group replays
  or records skips that group for the frame and re-records it, the frame goes on. Off: `EW_NO_SAFE_TEXTURES`, `EW_NO_GROUP_GUARD`.
- **Proof** (cloud browser, real WebGPU headful on Xvfb, the circus): a hook on `Texture.needsUpdate` named the flag
  (`elephant-3d.png` from `_hqPropMatPick` < `_animalBuild`); after the fix it never fires. A sheet flagged with no picture on the
  elephant: fix off = his line, "skipped draws 12 (first: elephant-3d / MeshLambertMaterial: Cannot read properties of null
  (reading 'complete'))", the elephant gone; fix on = 0 skipped draws, 0 GPU errors through two window resizes, the elephant drawn.
  NOT reproduced here: the whole frame going black (the throw reached only the guarded draw in the cloud run) and the destroyed
  depth texture. Picture: `/mnt/project-files/circus-black-screen-20261122/`.
- **The probe**: `playtest_city.js` with `headless: false` under `EW_PROBE_GL=webgpu xvfb-run -a … --gpu=webgpu` draws real
  pictures on WebGPU (about 80 s to the circus being ready, 2.5 min a run).
- NOT touched: the memory budget (his trail: 1934 of 700 MB in the circus, 980 MB of it worn by things drawn).

## THE OUTLINE'S BOUNDS (2026-11-22, mondo walking Disaster City: 43.6 FPS, "Still frame drops, lets keep trying to get to 60 fps")
His dip log: one-frame dips of ~60 ms, "tick: characters 22", three in 40 s of walking, and 141 ms of it inside each long dip.
A profiled walk (cloud, classic renderer): every new townsperson spent ~22 ms in `_hqCharCullSetup` → `box.setFromObject(e.model)` →
`SkinnedMesh.computeBoundingBox` (every vertex posed through its bones). The body's own meshes got rest-pose bounds on 11-19, but
the body's OUTLINE copy (`_ew_silhouette`) was skipped by that loop and had none. It now takes its geometry's rest-pose box and
padded sphere. Profile after: `_hqTickChars` 358 ms → 13 ms over the same walk. Off: `window.EW_HQ_SKIN_BOUNDS_EXACT`.
- WHERE THE STEADY 43.6 FPS STANDS (his F3): the frame is JS (CPU 18.6 of 23.0 ms) and still follows the replayed meshes
  (2,285 in view: squares 1,303, instance cells 674, prop plots 207, fences 78; the 11-15 price 12.5 ms + 4.8 µs a mesh gives
  23.5 ms). 60 FPS wants ~850. The census of pieces alone in their look (cloud, whole city): the "see-through / cut-out" ones are
  cut-out SIGNS (Phong, alphaTest 0.35, glow on, a canvas of its own 128 px high and 64 to 2048 px wide), ~450 in the city, each
  with a different picture; same-size groups (128×128 38, 64×128 44, 355×128 32, 840×128 32 ...) could stack (THE SHEET STACK
  refuses cut-outs and canvases today) for ~200 fewer meshes = ~1 ms. Not done: the stack's shader path cannot be seen in the
  cloud (WebGPU picture is black, the full city crashed the WebGPU page at "ready").
- The cloud WebGPU city: crashed ("Target crashed") right after the room was ready, 15 GB machine, no texture shrink.

## THE SIGNS STACK (2026-11-22, mondo picked "Keep merging, same look" for the Disaster City walk, 43.6 FPS)
His F3: "alone: see-through / cut-out 410" of 1,303 square meshes in view. The census (THE OUTLINE'S BOUNDS above) says they are the
city's CUT-OUT SIGNS: a plate with its own canvas picture (128 px high, 64 to 2048 px wide), alpha test 0.35, full opacity, depth
written. THE SHEET STACK refused them twice: a see-through look, and a canvas picture.
- `_hqStackTex` now takes a cut-out (alphaTest > 0, opacity 1, depthWrite, normal blending) and a CanvasTexture. The layer's texel
  carries the alpha (`_ewNodeStack`: `colorNode = tx`, a vec4) and the stacked look is a clone that keeps `alphaTest`, so the cut is
  the look's own. Truly see-through pieces (depthWrite off, no alpha test) still stay alone: they sort by their own centre.
- `_hqStackFill` puts a canvas in by three's own `_copyImageToTexture` (so on Firefox it goes as bytes, THE SOFT CANVASES).
- A sign painted again after it joined: `_hqStackWatch` looks at ONE stack a frame (its own short list of sheets, never the room)
  and fills a stack whose canvas version moved (`_hqStk.repaints`).
- Off: `window.EW_HQ_NO_SIGN_STACK` before the room.
- Cloud (WebGPU on SwiftShader, counts only, the picture is black, model textures shrunk to 64 px so the page lives): the city
  lands, 76 stacks / 551 sheets, stacks like "355x128 x12", "840x128 x12", "1405x128 x7", no frame errors. What is left alone at that
  spot: cut-out 189 (a size with no partner in its square, or truly see-through) and "sign canvas 72". NOT seen: the picture itself
  on WebGPU, and the count on his Mac. WAITING: his Shift+F3 line "squares, what each mesh is".
- Next in the same line: signs of ONE height and different widths could share a layer size (pad to the widest, scale the UVs), which
  would take most of the 189; then "many looks" (163) and the instance cells (808).

## THE GRASS GROWS IN (2026-11-22, mondo: every fight in the Woods opened frozen; "is it because it's the first fight of the session ... how do we make it never do that")
His battle F3: a 1,436 ms frame whose drawing JS was 33 ms, right as the fight began. The lens "JS" number is the render's own;
the fight is LAID outside it (map.js `_hqEncounterStart` -> three-renderer.js `activate`).
- NOT a first-fight cost. Cloud, The Clearing (`site_prebuilt_fairy_forest_ow_clearing`), two fights back to back on WebGPU: worst
  frame 1,392 ms then 916 ms; no shader builds in either. (The session's first fight adds shader / pipeline builds on top.)
- The profile (classic renderer, CDP, scratchpad fightp.js): `activate` 815 ms, of it `rebuildTerrainDecorations` > `_ggBuild`
  729 ms: THE GRASS FIELD (the board + the meadow round it, ~27,700 tufts of 49 corners) grown in one go. The board is a WINDOW
  round the strike, so it differs from fight to fight: keeping the result between fights does not hit (tried, dropped).
  `_hqEncounterStart` is another 250-370 ms (the party build 148, `_hqLeave` + its one render 112, `hqFieldRegister` 60); the
  parked room's copies (`_hqParkClone`) are only ~30 ms.
- The fix (`_ggBuild`): tufts go straight into typed buffers (`_ggW` / `_ggNeed`; `_ggBlade` once a blade, not a list per
  corner), and the loop is resumable (`run(deadline)` / `finish()`). The FIRST field of a room fight (within 4 s of `activate`,
  or while one is still growing) is a job: `_ggJobTick` (from `_ggTick`, the battle frame) gives it 8 ms a frame; when whole,
  the mesh joins and rises from the ground over 350 ms (its own `G.fade`, `uGgF.z`). A later build in the fight (a dig, a build,
  a flood) and a board that is no room are grown in one go as before, so the old field is never missing.
  Off: `window.EW_NO_GRASS_SLICE`. `window._ewGrassField` = { tufts, buildMs, frames }.
- Measured (cloud): the grass is out of `activate` (it no longer shows in the profile's top list); 27,761 tufts in 37 frames,
  406 ms in all (849 ms in one go with the same build before the typed buffers... 729 in the first profile).
- NOT done, next: `_hqEncounterStart`'s 250-370 ms; on WebGPU his fight ran "bundles 2453 groups" at 31 FPS (the walk: ~200
  groups): the fight's room is ~2,700 unmerged copies, each its own recording. Merging the fight's copies (or taking the
  walk's merged squares) is the next step for both the entry and the fight's frame rate.

## THE GRASS IS NEVER RAY-TESTED (2026-11-22, mondo's Fairy Forest fight at 6.3 FPS: "Pick (raycasts) 177/s · 881 ms/s", "rest of the frame 144.5")
- The fight's wall-fade rays (`_occComputeBlockers`: `objectGroup` is one of its groups, and the grass field hangs in it) and the
  picks ray-tested `ew_grass_field` triangle by triangle: three's plain `Mesh.raycast`, ~5 ms a ray on his Mac for 73K triangles
  (the cloud's Clearing field: ~970K). THE BVH's tree for it is dropped for good the second time the tufts are re-sorted (the
  index version moves when the camera turns ~10°: `_bvhSig`, `_ew_bvhNo`), so a fight ran well until the camera had turned twice.
- Cloud profile of a fight's first 8 s on WebGPU (scratchpad fightp.js, `EW_PROBE_GL=webgpu SHRINK=1`): `_updateActionCamOcclusion`
  3,420 of 6,100 ms of frame work; in it plain raycasts 2,349 ms and a 483 ms tree build for the grass.
- Fix: `mesh.raycast = function () {}` on both fields (`ew_grass_field`, the walk's `ew_hq_grass`). No pick wants a tuft.
- Lesson: a big mesh whose index or positions keep changing must opt out of raycasts (or keep its own cheap test); F3 "Pick ...
  ms/s" over ~100 with a large "plain" count names this.

## THE FIGHT'S START IS LOGGED (2026-11-22, mondo: "Still freezes and drops to 0 when a fight starts"; his "Dips this session" showed nothing after the walk's last dip)
- The dip log ran in the WALK's frame only (`_hqFrameGuarded`), and leaving the walked room counted as "a new room", whose first 3 s
  are never logged. So no fight frame, and above all not the switch, was ever in the log; and the lens's "JS" is the render's own, so
  the fight's lay (`activate`, map.js `_hqEncounterStart`) is in no number.
- Now `renderFrame` (a fight, no walked room live) runs `_dipBegin` / `_dipEnd` too; into a fight the log runs on (no 3 s skip), the
  dip is tagged FIGHT START with what `activate` cost ("its scene was laid in N ms, outside the frames"); where = "in a fight".
  A fight frame is never counted as "under the load card" (it was: `!(_hq && _hq.ready)`). Off: `window.EW_DIP_FIGHT_SKIP`.
- What his 16:54 F3 says of the switch on his Mac (Fairy Forest clearing): "2486 walked · 2486 re-recorded (3169 meshes)", shader
  builds 8.9/s, pipelines 6.1/s, worst 1,465 ms, then "awake 574" groups refreshing for seconds. The fight is a SECOND scene of
  ~3,100 copies with its own camera and lights; every recording, render object and many pipelines are made again. Proposed to him
  (decision card): the fight keeps drawing the walked room. See project memory perf-fight-start-20261122.

## THE FIRSTS BY BUFFER + THE BATCHES BY TURN (2026-11-22, mondo's 18:10 F3 walking Disaster City downtown: 36 FPS, 105 dips, a 2.7 s dip at 15 FPS)
- What the readout says: CPU 22.9 of the frame's 27.7 ms, so the walk is JS-bound there now, spread thin: bundle replays 6.2, matrix
  walk 2.7, classic draws 2.6, bundle check 1.8, projection walk 1.3. No rebuilds (0 re-records/s). "firsts 196" a frame at ~20 µs
  each was the largest single line ("replay: the refreshes 8.00" ms with the sun shadow's 2 ms inside the first one).
- THE FIRSTS BY BUFFER (three-renderer.js `rpReplay`): a first of a static recorded group only ever gets three's SHARED refresh, and
  all that sends is the shared bind groups its shader reads (camera, lamps, fog). three keeps ONE BindGroup object per set of shared
  uniforms per render context (`_getBindGroup`'s cache), so ~200 shaders rewrote the same few. A first whose shared bind groups all
  carry this render's stamp (`_ew_rid`, the stamp THE HELD KEEP THE CAMERA already used) is left out. Always asked: a first's own
  first look, and any first reading a buffer nobody wrote yet in this render. Off: `window.EW_BUN_FIRSTS_BY_SHADER`.
  Check: `window.EW_BUN_FIRSTS_AUDIT` refreshes the left-out ones anyway and counts those that sent anything
  (`ThreeRenderer.bundleFirsts()` → `auditWrote`, must be 0). Lens: "firsts N (M more left out, their buffers already written)".
- THE BATCHES BY TURN (`_hqInstGroupMW`): "Matrix walk by group: hq_instances 1.00". In a drawn cell whose batch count is unchanged,
  one batch in eight has its pose compared a frame; a cell that gained / lost a batch or moved is read whole. Off: `window.EW_HQ_INST_MW_EACH`.
- NOT fixed, said to him: the one-frame dips every ~6 s (gap 53-75 ms with the frame's JS at its usual 16-24 ms) are outside our JS
  (Firefox's collector, see THE MAPS ON THE OBJECTS); the 2.7 s dip had EVERY part of the frame 1.5-2x slower at once, "post: pass
  begin" included (normally ~0), nothing loaded: the browser / GPU process was busy, no one code path.
- THE SHORT REST (`_ewBunTick`): the same F3 read "rooms b|dc:P02-08-B1 (tree 73 [... other 71], rests 15, classic now)" + a second
  room, and "170 props (outside its bundle)": a group whose piece list changed 5 times in 2 s was released (drawn piece by piece)
  for a fixed 5 s. Now 0.7 s first, doubling for each further rest within 20 s, up to 5 s; a group of 1,000+ children (the shell)
  keeps 5 s. Off: `window.EW_BUN_REST_5S`. WHAT changes those rooms' trees is not known yet: THE TREE'S OTHER, NAMED keeps each top
  piece's own tree hash (`_ew_bunCs`, `_ewBunWalkTop`) and the lens line "Re-recorded most" now ends with "last piece whose own
  tree moved: <name> (N meshes, M times in this group)". Read that in his next F3 and stop the churn at its source.
- Cloud check: WebGPU on SwiftShader loses its device loading the city today ("Instance dropped in popErrorScope", lands in the
  lobby), so the counts are the lobby's: firsts 31 -> 19 a frame; audit 24,792 left-out refreshes while the camera turned, 0 wrote.

## A THROWN DRAW LEAVES NO MARK (2026-11-22, found while proving THE FIGHT IN THE WALKED ROOM)

Two traps in three's node renderer turned ONE thrown draw into a slow game until the page was reloaded:
- three counts nested renders (`_callDepth`) and keys every render context by that count, with no try round the draw. One throw
  left the count one too high for good: every later frame drew into NEW contexts, so every look, pipeline and recording was
  prepared again EVERY frame (the cloud: fight frames 450 ms, 20 shader builds and 70 re-records a frame). The render wrapper
  now puts back what three holds for the length of a render (`_callDepth`, the current context and draw functions, the
  lighting stack, the node frame's render id) when a render throws.
- three sets the scene's override material and its own draw function round a shadow's depth pass and restores them after it,
  again with no try. A throw inside that pass went up into the main pass's draw guard, and the rest of the frame drew every
  sprite and prop WITH THE SHADOW MATERIAL (a depth shader built for each: ~160 builds in a fight's first seconds). A shadow
  pass that throws is now swallowed (the map misses what was not drawn yet), so three's own restore runs.
- Both are counted: `ThreeRenderer.gpuStatus()` / F3 "thrown renders N (M shadow passes; first: …)". A number there on his Mac
  is a bug to chase (what threw), but it no longer costs the frames after it.
- Why the cloud throws: SwiftShader's WebGPU refuses some buffers ("createBuffer failed, size (…) is too large for the
  implementation when mappedAtCreation == true"), in the old fight flow too ("skipped draws" in gpuStatus). Cloud only as far
  as known; his F3 will say.

Probe: `EW_PROBE_GL=webgpu EW_PROBE_EVAL=<file.js> node playtest_handover.js <room> --gpu --post --fight=4000` gives the node
renderer's counts in the cloud (the picture is black); `--fprofile` = a CPU profile of the fight's first seconds; `--flip` =
the round turns and a picture after; `--again` = a second fight and the way back again; `--flags=EW_FIGHT_COPIES` = the old
copy flow as a control. `ThreeRenderer.hq.dev.fw()` = the walked room's state (`keep.kept`, `keep.why`, re-records).
`window.EW_BUILD_COUNT = true` tallies every shader build by name (`EW_BUILD_STACKS = []` adds where from).

## THE SHARED REFERENCES (2026-11-23, mondo's 11:35 F3 walking Disaster City downtown: 38.9 FPS, CPU 21.0 of 25.6 ms, "firsts 123 (256 more left out)", "replay: the refreshes 7.00")
- After THE FIRSTS BY BUFFER 123 firsts a frame were still asked, ~35 µs each, nearly all of it "bindings": each wrote a ~150-value
  shared buffer (camera, sun, the rig's lamps) of its OWN. Why they were not one buffer (dev dump, `window.EW_BUN_FIRSTS_DUMP` +
  `ThreeRenderer.bundleFirstsDump()`): three keys a shared bind group by the ids of the uniform nodes in it, and in every lit shader
  7 of ~157 ids were unique to that shader build:
  · 5 = the sun shadow's `reference('bias' | 'intensity' | 'normalBias' | 'mapSize' | 'radius', shadow).setGroup(renderGroup)`, made
    fresh in ShadowNode.setupShadow / setupShadowCoord / the filter on every build;
  · ScreenNode.setup's `uniform(_screenSizeVec).setGroup(renderGroup)` (fresh per build that reads the screen);
  · 2 = pointShadowFilter's `shadowCameraNear / Far` uniforms (a point light that casts: the hero lamp indoors). NOT fixed (made
    inside a module-private Fn); rooms with a casting point lamp keep one buffer per lit shader.
- `_ewRefShare(T)` (three-renderer.js, called first in `_ewNodeLayer`): ReferenceNode.prototype.setNodeType hands every reference to
  a FIXED object's property in a shared group the same inner uniform (kept on the object as `_ewRefU[property|type|group|name]`);
  ScreenNode.prototype.setup returns one uniform per scope. Same values, same update code, one id: shaders that read the same set
  now share the BindGroup, and THE FIRSTS BY BUFFER leaves the later ones out. Off: `window.EW_NO_SHARED_REFS` (before the renderer).
  Dev: `window.EW_REF_TRACE` counts who makes shared uniforms (`window._ewRefTrace`).
- Cloud (lobby, WebGPU SwiftShader; the city loses the device there): unique ids per lit shader 7 -> 2 (the point pair, lobby only),
  749 references shared, audit 101,866 left-out refreshes / 0 wrote. Picture: node renderer on WebGL2 (`?ew_gpu=webgl2`, llvmpipe)
  in the Woods clearing, on vs `EW_NO_SHARED_REFS`.
- THE TREE'S OTHER, what moved: "Re-recorded most" now adds the placed prop's key + model and the counts that changed since the
  piece's last change (`_ewBunTxSig`: hidden / held / out / meshes / geometries / materials / copies / layers / shadows / order).
  His 11:35 line only said `"Group" (10 meshes, 89 times)` for the rooms that keep resting.
- Also in that F3: "GPU errors 1 ... Queue::submit ... Texture with '' label has been (destroyed)": one frame used a texture already
  destroyed. Once in a session; not traced here (candidates: the memory budget's drops, `_mmDrain`).
- THE CHANGERS, NAMED (11-23, same F3: "changers moved out 59", "164 props (outside its bundle)"): the single prop draws downtown are
  pieces THE CHANGERS OUT took out of their chunk's recording (values changed 3x in 20 s), drawn classic from then on. On HIS renderer
  the parked cars are in their chunks (their lamps are rig point lamps); a classic-renderer census calls them "lamp" and misleads.
  A dry city run in the cloud (classic, `EW_BUN_DRY`, 26 stops over 3 min) produced 0 changers, so which props they are is not
  known. `_ewBunChgName` now files each changer under its prop model + what its materials carry (glow / fade / canvas / video /
  node kind); the lens line "Re-recorded most" lists the top 10 (`ThreeRenderer.bundleChangers()`). Read that in his next F3.

## THE WHERE LINE + THE DIPS' CAUSES (2026-11-23, mondo: "the game is above 60 fps everywhere except the city where it is like 45 fps ish, which i dont mind, the bigger issue is still frame drops/consistency ... Anything you can add to the f3 loadout that would help nail those issues down? Also ... a coordinate system for where I am, so whenever i send you a screenshot i can send you an f3 too")
All in three-renderer.js, F3 only (read when the text is made; the per-frame part is a few number writes, no scene walk).
- **WHERE** (third line of F3; `Copy where` copies the build + this line + the time alone): zone · room name (room id) · district,
  plot [plot col,row] (HQ_ZONE_MAP, the map's own names) · `world map X, Y` = THE WORLD MAP'S PLOT GRID (HQ_ZONE_MAP row `wx, wy`
  + (metres - `ox`/`oz`) / 42; north up, east and south +; the frame map.js draws YOU ARE HERE in) · `square` in the room (3.5 m,
  the dip log's frame) · height · the walker's facing and the camera's (compass, N = -z). In a fight: IN A FIGHT, the round, the
  active unit's board square, then the walked room the fight stands in (`_hqParked`). `_ewWhere()` / `_ewWhereText()`;
  console: `ThreeRenderer.hq.dev.where()`. A dip's `at` also names its district now.
- **Steadiness** (top of the dip block): the last 60 s of frame gaps (after a room's first 3 s): middle frame, 1 % / 0.1 % lows,
  frames over 25 / 33 / 50 / 100 ms, and the worst gap of each 5 s oldest first (a beat shows as a pattern in that row).
- **Dip rhythm**: the spacing of dip starts in one room; REGULAR when most sit near one spacing (a timer or a cycle, not a place).
- **Dip causes**: over the kept dips (40), how often each part was in a dip's top four (+ its ms), and the slow gaps split into our
  frame JS / our timers (setTimeout + setInterval, `_ewTmr.tot`, with the slowest timer's name) / outside our JS (GC, browser, GPU).
- **Each dip** now says `(+N s)` since the dip before it, the worst frame's timers and outside-our-JS ms, the gaps' split, and
  `lamp shadow sides drawn` (the hero lamp's cube sides drawn in the dip, `_heroStat.sidesDrawn`).

## THE TREES BY SQUARE + THE LANDINGS SPREAD (2026-11-23, mondo's first F3 on the WHERE panel, the Clearing then a fight)
- **The 1.2 s frozen last frame under the load card** ("tick: ripples + wind + gate 1187") was `_hqGateTick`'s field warm
  (`hqFieldLattice`, THE FIELD IS SURVEYED UNDER THE CARD): data.js `hqFieldTerrainInfo`'s `treeAt` asked all 3,382 trunks and
  thicket clumps for every sample. The trees are now filed in buckets as wide as the widest reach; a sample asks 9 buckets.
  Node, the Clearing: 22.5 s -> 0.36 s, the 8,640 cells IDENTICAL (in, top, key, tree, hazard compared). Cloud browser: the gate
  frame 1,854 ms -> 214 ms.
- **The walk dip with "64 models loaded"**: a GLB's owner onLoad ran from the loader's promise between frames, untimed. Once the
  walked room is ready, landings wait in a line worked in a requestAnimationFrame at ~6 ms a frame (`_asLandPut`; off
  `EW_LAND_NOW`; `ThreeRenderer.hq.dev.lands()`); F3 dips split out "model landings". Cloud Clearing: 430 landings, 1.2 s in all,
  worst single 169 ms (one landing is not split).
- F3: dips mostly under the load card are left out of the steadiness ring, the rhythm and the cause tally (still listed, LOADING).
- The 6.5 s load dips themselves (22,711 objects added, 216 shader builds, under the card) are the room's load, not touched here.

## THE CARD HOLD + THE SPRITES' ONE SHAPE (2026-11-23, mondo's Downtown F3 on WebGPU: a 50.8 s load into Bayside, "skipped draws 495 (first: Sprite / SpriteMaterial: GPURenderPassEncoder.setIndexBuffer: Argument 1 is not an object.)")
- **THE CARD HOLD** (three-renderer.js, the walk's draw): while the load card is up and the files still land (`!H.ready && !H.landed`,
  not the way back from a fight), the room is drawn at most once a second, and a slow draw waits 3x its own time after it ends.
  His load spent ~20 s of 33 s JS drawing the whole city under the card (scene + sun shadow draws, 165 frames). Cloud llvmpipe,
  the Clearing with drawing ON (`EW_PROBE_DRAW_LOAD=1`): before, 105 / 322 files after 247 s (starved); after, all 333 files in
  ~60 s, room ready 157 s (the settle after landing draws every frame as before). Off: `EW_LOAD_DRAW_ALL`.
- **THE SPRITES' ONE SHAPE IS KEPT**: three gives every THREE.Sprite the same geometry; a clean-up disposing `o.geometry` on a removed
  sprite freed it, and on the node renderer every later sprite draw had no index buffer (skipped). `_ewSpriteGeoKeep()` (init + first
  skipped draw) makes that shared geometry's dispose a no-op; F3's renderer line: "sprite shape disposes refused N". Not reproduced
  in the cloud (WebGPU there cannot hold the city): his next WebGPU F3 should show 0 skipped draws and some refusals.

## THE BITMAPS GO WITH THE FILE (2026-11-23, mondo: "Game crashed, firefox crashed ... out of system memory and firefox was using 120gb")
Thread cmsg_01XWpxyTn3nnw98znVzKdFjsHP9tobq3538S4ekoT4oFPo. Not today's code: THE MEMORY BUDGET (11-15, `_mmEvict` / `_mmRigEvict`,
the leave sweep `_mmLeaveSweep`, the walk's `_mmTick`) has dropped idle model files since PR #1451/#1458, and every drop leaked.
- three r186's GLTFLoader decodes a GLB's pictures into ImageBitmaps (Chrome, Firefox 98+, Safari 17+). Its docs: "image bitmaps are
  not automatically GC-collected ... they require special handling during the disposal process". `texture.dispose()` frees the GPU
  copy only. The drop disposed textures, geometries, materials and deleted the cache entry, never closed the bitmaps; the next room
  (or the same room again) loads the file again and decodes new ones.
- The budget is 700 MB and one room wears 600-1,100 MB of model files, so every room change drops 100-300 files (the leave sweep goes
  to half the budget) and loads them back: the leak grows with each door, each fight hand-over, each walk over the budget.
- MEASURED (cloud, Chromium, node renderer on WebGL2, `memprobe.js` in the thread's scratchpad: wraps createImageBitmap / close,
  GPUDevice / GL create+destroy, samples every 10 s): the Clearing, then lobby / Clearing / lobby / Clearing. Live decoded pictures
  BEFORE: 621 MB at the first ready, 675, 1,029, 1,069, 1,423 MB after the 4th change (+~200 MB every return to the Clearing), a
  forced GC freed nothing (40 MB collected of 4,167 MB made). AFTER (same run): 642, 314, 637, 283, 637 MB: flat, every dropped picture handed back (3,523 MB closed). STILL OPEN: the JS heap grew ~1.1 GB over the 4 changes in BOTH runs (1,350 -> 2,430 MB, a forced GC freed nothing): a second, separate growth, next to chase.
- THE FIX: `_mmCloseBitmaps(texs, mats)` in both drops closes the dropped file's ImageBitmaps, except a picture a drawn thing still
  wears (the worn walk's set, `_mmWornRef`: a static batch draws a file's material on its own merged shape), so the GPU can still take
  it again. Count: `ThreeRenderer.hq.mem().bmpClosed / bmpKept / bmpClosedMB`. Off: `window.EW_KEEP_DROPPED_BITMAPS`.
- Other bitmap paths already closed theirs: `_capModelTextures` (the big-sheet cap), `_lowSheetCap`, the undrawn PBR sheets.
- Not touched: `_disposeR` (room clean-up of objects whose textures the cache may still hand out again: closing there would break a
  reuse). The node renderer on WebGL2 never deletes VAOs (`deleteVertexArray` 0 in the run): WebGL2-only, not his WebGPU path.

## THE FREEZE (2026-11-23, step 1 of the freeze plan)

mondo 11-23: "stop scanning pieces that dont move" ... "this should be for every zone". The plan of record (replaces the
Disaster City pre-bake plan): https://claude.ai/artifact/JA81YtXbyhfQchxF5GuYkR. Thread cmsg_01XWpxyTn3nnw98znVzKdFjsDrdGmvBHpwtxD1pG6scT7n.

- Why no bake files: a row-only fingerprint misses builder code changes (stale rooms), and merging the repeated props would
  write every copy (the Clearing: 16.8 M placed points vs 1.15 M unique, ~0.5 GB). The freeze sorts the room the player is about
  to play, as it loads, so it is never out of date.
- three-renderer.js THE FREEZE (`_hqFreezeTick` before the frame's one matrix walk, `_hqFzUMW` on each still group):
  movers are NAMED (rig, morph, points, LOD, car, signal, animal, door, moving plot, `_ew_bunOut`, `_ew_mover`: a proc that
  registers a ticker, a kickable + its disc), then the room is WATCHED for `freeze.watchMs` (8 s) after it is ready. Frozen
  groups (shell, prop group, prop + fence chunks) walk only their movers, the chunks inside them and a piece something landed
  under; the whole group once when it moves (the fight laying the room on the board), comes back on the camera or its
  child count changes. `force` from three's walk is NOT a tell (every parent passes it every frame).
- THE LATE MOVER: a slice a frame so every frozen piece is looked at once per `freeze.sweepMs` (12 s); a hit is named in the
  console "[FREEZE] a mover found late ... (flag it where it is built: _ew_mover)". Flag that builder.
- The static batch's watchdog does not run over a frozen room; the bundle check does not hash a frozen group's matrices.
- Rooms: data.js `HQ_ENGINE_RULES.freeze.rooms` (step 1: Western Town + the Clearing); `window.EW_FREEZE_ALL` tries every
  room; `EW_NO_FREEZE` off (live: groups handed back); the editor sets EW_NO_FREEZE while open. Not for the stage (joined DOOR
  HQ rooms), the battle's room, round worlds, a vessel under way. Lens line "Freeze"; `ThreeRenderer.hq.dev.freeze()`.
- Cloud, 11-23 (webgl2 node renderer, llvmpipe): Western Town 1,217 still pieces never walked, matrix walk 3.6 -> 2.0 ms (the
  rest is the walking people and animals' bones); the Clearing 11,782 still pieces, 6.0 -> 2.4 ms. Pictures live vs frozen
  differ only where people walk (0.2 %). A fight in each room drew the frozen walked room, wall fade, back to the room: fine.
- NOT YET (next steps of the plan): the originals leaving the drawn scene (the renderer's own projection walk, 12 ms in the
  Clearing on WebGL; on WebGPU a quiet bundle skips it), the other zones (add each to `freeze.rooms` after its check),
  deleting THE STILL WALK / batch watchdog layers once every room is frozen.

## THE LEFT ROOM LETS GO (2026-11-23, same thread, the second leak)
After THE BITMAPS GO WITH THE FILE the JS heap still grew ~250 MB per return to a room. Census (CDP `Runtime.queryObjects` on
`THREE.Object3D.prototype`, results in their own object group and released, else the census itself keeps everything): lobby 9,000
pieces, the Clearing 49,000, back in the lobby 51,000: the whole Clearing stayed after leaving, every visit another copy.
- THE CAUSE FOUND: the hero point lamp (`H.heroLit`) keeps the room's shadow casters ON ITSELF (`_ew_gate.list` + `.seen`, 16,278
  meshes in the Clearing) and the lamp outlives the room (THE ONE RIG keeps its lights). One named piece keeps its parent and the
  parent every child, so the lamp's list kept the whole room. `_hqHeroGateDrop(H)` in `_hqLeave` drops the gate.
- Belt and braces in `_hqLeave` (not for a parked room, not for what is handed to a fight): `_hqUnlinkLeft` cuts the left room's
  `hq_part*` trees apart after the disposal (a stray reference keeps one piece, not the room) and `_hqScrubLeft` empties the left
  record's lists / groups / sub-records (a late callback holding the record holds an empty room). Off: `window.EW_KEEP_LEFT_TREES`.
  Counts: `ThreeRenderer.hq.mem().unlinked / scrubbed`.
- MEASURED (cloud, lobby -> Clearing -> lobby -> Clearing -> lobby): BEFORE 9.0K, 49.1K, 51.1K pieces; AFTER 6.1K, 43.9K, 15.5K,
  53.1K, 25.3K. About 80 % of a left room now goes; ~10K pieces a Clearing visit are still kept (NOT FOUND YET: next suspects are
  other per-light / per-object lists outliving the room; find them with an Array.prototype queryObjects scan for arrays holding
  detached pieces, `/tmp/q7.js`-style, in the thread's scratchpad memprobe.js `--serve`). Heap snapshots crash the cloud tab
  (1.7 GB heap): use the queryObjects scans.
- THE THIRD HOLDER FOUND (11-24): the node renderer (three r186) keeps a draw record (`RenderObject`) for every object it ever
  drew, in its own set `renderer._objects._renderObjects`, until the object, its material or its geometry fires 'dispose'. A
  room's materials + geometries are the shared prop files (they stay), so every drawn piece of a left room stayed alive through
  its record: 7,588 records = 12,222 detached pieces after one Clearing visit (`Object.prototype` queryObjects scan: objects
  whose own values are detached pieces, by constructor + keys). FIX: `_hqUnlinkLeft` sends `{type:'dispose'}` to every left
  piece (three's own way to drop an object's records). MEASURED lobby -> Clearing -> lobby: pieces after leaving 15.5K -> 8.9K
  (lobby alone 6.0-6.2K); detached pieces 12,222 -> 5,664, most of them the memory budget's cached GLB files (`Scene` groups).
  Rule: any code that throws away drawn objects whose materials / geometries stay shared must dispatch 'dispose' on them.
  Probe note: a `/q` function that THROWS keeps its queryObjects array alive (an 8M-entry array that holds everything): never
  measure after a thrown scan; restart the probe.

- STEP 2 (11-23): `freeze.rooms` takes `'<prefix>*'` (every room whose id starts so). On: Disaster City
  (`site_prebuilt_downtown_streets`), the Bayside Mall, every Hotel floor (`site_prebuilt_hotel_*`), Hero Tower, the Sewers,
  and The Estate's rooms (`site_prebuilt_skinwalker_ow_*`, the first of step 3). THE SLOW WATCH: a slow frame sums more of the
  watch (the slice grows with the frame's length, at most 12 ms) and after four watches' time one full round is enough; before
  this the cloud's 0.5 FPS in the Estate's lake (43,120 objects, 8,431 top pieces) never finished the watch. The lake, cloud:
  8,055 still pieces never walked, matrix walk 10.6 -> 6.4 ms (the rest: 157 rigs, the animals, the instance cells); a fight
  from the corn and back: fine. Disaster City itself is too big for the cloud browser: checked through its insides + the
  same code; its first frozen frame logs "[FREEZE] site_prebuilt_downtown_streets frozen: ..." on his machine.
- STEP 3 (11-24): `freeze.all: true`, every plot room. One room of each zone checked in the cloud with the freeze on (all froze,
  no errors): Ski Lodge 7,064 still pieces, Giza 529, Camelot Kingdom 4,514, Redwood Trail 3,644, Katana 2,996, the Cavern
  (`…_ug_cavern`) 978, Hell 254, Babel 871, the D.U.M.B. 2,712 (3 late movers caught by the sweep), Antarctica 893, the
  Internet 4,075, the Astral Realm 2,236, the Deep 1,471. Not frozen by design: DOOR HQ (the stage), the round worlds of Outer
  Space (the Moon probe: `freeze null`), a vessel under way. Next: the originals out of the drawn scene (projection walk), then
  step 4 (delete THE STILL WALK + the batch watchdog).
- STEP 4 (11-24): THE STILL WALK IS GONE (`_hqStillArm` / `_hqStillUpdate` / `_hqStillBook` and its riders THE MERGED QUARTER,
  THE HELD BOOK, THE MOVERS STAY OUT, the door hold). The freeze took its last job, THE DOORS REST: the door group is frozen
  too and a door wakes itself while it moves (`_hqStillWake` -> the frozen group's `wake` map, walked until HQ_FZ_WAKE_MS =
  600 ms after the last wake): the exit doors through `_hqDoorMotionStep`, the revolving door, and the city's swinging doors
  (`_hqTickCityDoors`, added this step). A door-gun door (`_ew_noDChunk`) is a mover. `EW_HQ_STILL_OFF` now = `EW_NO_FREEZE`.
  Checked: Katana's city door swings under a frozen door group (leaf placed every frame, no late mover), a fight there and
  back fine, Western Town frozen with the doors in it. KEPT on purpose: the static batch's watchdog (it already skips every
  frozen room; it still guards the battle board and DOOR HQ), `_hqStillSum` (the freeze's checksum), `_hqStWalk` (the
  frame's one walk). The renderer's projection walk was looked at: chunk culling, the lamp's reach cells and the WebGPU
  bundles already trim it; the cost left there is the draws, which only merging per square + look would cut.
- Dev: `ThreeRenderer.hq.dev.doors()` / `.cityDoors()` (the room's door records, for probes).

## THE STALE RECORDING NEVER REPLAYS + THE LAMPS LOSE THE HALO (2026-11-24, DOOR HQ main hall)
mondo's F3 in the main hall (Firefox WebGPU, build drawrec-01): "GPU errors 1 (first: In Queue::submit · In a execute_bundle command ·
Texture with 'PointSha…" and "i always get this huge frame drop in door hq and the game freezes and some stuff goes black". Then:
"the lamps are ugly anyway and the glow looks fake/cheap" (his pick on the card: every lamp in the game; fires, torches, orbs keep theirs).
- THE BUNDLE ERROR (the class noted twice before, "THE CITY AT 5.5 GB" + "THE DOOR CHUNKS", never fixed): a recorded group whose
  recording holds a freed buffer / texture was flagged (`_ew_bunFree`) but re-recorded only by `_ewBunTick`, which skips groups
  (a chunk off the camera, a resting group, a quiet one, a camera it has not checked). A skipped group replayed a recording that
  named a freed point-shadow map; Firefox throws the WHOLE submit away = the picture freezes while the game runs (FPS stays high),
  and what came back first drew without its lamp's shadow (black). Three changes, three-renderer.js:
  · `rbOne` (the replay): a flagged group bumps its version and records again right there, whoever asked. Off `EW_BUN_FREE_AT_TICK`.
    Count `_ewBun.freeAtReplay`.
  · the backend `destroyTexture` wrapper: a texture named /Shadow/ (three's PointShadowMap / PointShadowDepthTexture / ShadowDepthTexture)
    flags EVERY marked group (a recording can hold it through a binding listed after `_ewBunUse` read the list). Count `_ewBun.shadowFrees`.
  · the device's `uncapturederror`: an error naming a bundle flags every group (the next frame records again); 3 within 10 s =
    `_ewBun.offErr` = the recordings off for the page (`_ewBunOff`), never a frozen picture. The full message goes to the console
    (the crash trail keeps it); the lens's first-error line drops the "Validation Error Caused by:" filler so the name fits.
  NOT reproduced: the cloud's SwiftShader WebGPU loses its device in the hall ("createBuffer failed", "Instance dropped").
- THE LAMPS LOSE THE HALO: a catalogue `glow` was an additive camera-facing disc (`_hzGlowSprite`), the bloom stand-in from before bloom
  went off. `HQ_LAMP_KEYS` (lamps, lanterns, chandeliers, lit signs: 27 keys) no longer get it in rooms (`_hqLampHalo(key)` at the three
  catalogue sites: proc rows, model rows, drop slices); a lamp drawn from a model gets its own sheet lit on landing (`_hqLampBulb`:
  emissive = the glow colour through the model's colour sheet, intensity `glow.lit` or 0.22). The built-in lamps lose theirs too
  (`_ewLampHalos()`): the main hall's 16 strip-light discs, the D.U.M.B. hall strips, city street lamps (both builders), battle board
  street lamps (two), the far exit sign + fluorescent, the room-kit street lamps, flicker_tube, bare_bulb. Kept: fires, torches,
  braziers, crystals, orbs, machines, cars, signals, portals, finds. Old look: `window.EW_LAMP_HALOS = true` before the room builds.
  Proof (cloud, llvmpipe, main hall, before/after): /mnt/project-files/hq-freeze-lamps/.
- THE 28 LAMPS vs "stage lamp budget 19": not a leak. The budget counts only the parts' prop lamps; the hall's own 8 lights
  (`_hqRoundRoomLamps`: 4 over the floor, 4 under the cone) hang on the scene, plus 4 dark match pads and the key (intensity 0).
- THE GLOBE LAMPS OUT OF DOOR HQ (same day, mondo: "can we just get rid of those lamps, they dont even look like lamps"): every
  `globe_lamp` row of the handmade DOOR HQ rooms is gone from data.js (36 rows: the main hall's 13, the wings, the garden, the
  wood stair, the observatorium ...). The plot-built zones keep theirs (their bakes write them).
- THE OUT CHUNKS WAIT (11-24, mondo's F3 in Disaster City after step 4: 45 FPS, 1% low 19, "tick: chunks" ~20 ms in 20 of 22
  dips, every ~4.6 s): the freeze took chunks off THE STILL WALK, so `_hqChunkTick`'s off-camera branch fell back to "anything
  joined the scene anywhere -> walk this out chunk whole": every resident's new body walked every off-camera chunk of the city
  in one frame. Now a frozen chunk (or a door chunk under the frozen door group) is walked out of view only for what landed in
  it (`fresh`) or a count change, and is MEASURED again only when something landed in it (`_hqStillAdded` sets `_ew_ckDirty`)
  or every 60 s, not on every add in the room. Cloud, the Estate's lake with an add every 400 ms: tick: chunks 15.3 -> 2.2 ms a
  frame (old worst frames 468 / 145 ms at the cloud's speed).

## THE WARM THAT MISSED (2026-11-25, mondo's F3 in the DOOR HQ Main Hall, Firefox / Mac / WebGPU: "game drops to 0 fps randomly in door hq")
His lens: dips to 2 FPS every ~7 s, each with "1-31 shader builds · 1-22 new pipelines" (10x MeshPhong on hq_part, see-through
variants, skinned bodies), 69 % of the dips' time outside our JS (Firefox building the pipelines). The load card's warm-up was
meant to build all of it. A cloud probe of the hall (node renderer on WebGL 2, every build logged with its keys) showed it built
NONE of what the frames then used: 34 builds under the card, 142 new ones in the first minute of walking. Four faults, one each:
- **The light list.** The warm compiled each piece with only THE ONE RIG's lamps; the frame draws with the rig AND every light the
  rig never carries (the hero torch: a shadow-casting point lamp, id 946 in the hall). three keys every look on that list, so no
  warmed look matched. The rig now keeps those real lights in three's own walk order (`R.real`, `R.pre` = how many come before
  the rig's group) and the warm uses the frame's whole list (`_ewRigWarmKids`, `_ewRigFrameLights`).
- **The rig grew after the warm.** Under the card the point rig grew 8 -> 20 -> 28 as the foyer / reception / office lit their lamps,
  each step a new light list. Every walk room now takes HQ_RIG_PREGROW_P = 32 point slots on its first frame (was 20, big chunked
  rooms only; the spare ones are dark). A warm whose light list changed while it ran starts over (`W.sig` = `_ewRigSig()` + the
  context id; `W.restarts`), and the settle warms the room again when the list moved after it finished. Old rule: `EW_RIG_PREGROW_BIG_ONLY`.
- **The wrong render context.** three puts the render context's id in every material key. `renderer.compile` (= compileAsync)
  asks for the context of call depth 0, while the walk's scene pass draws one call deep in the post chain; and compileAsync
  builds later, one piece per macrotask, reading whatever the frames in between left. **THE WARM ON THE REAL PIECE**
  (`_ewWarmReal`): for each piece the warm now does a real draw's own steps at once (the render object for the piece, the room's
  scene + camera + its render list's lights node + the scene pass's own context and clipping, then the node build, bindings and
  pipeline), with the lights / target / MRT pinned (`_ewScPin`). The render object made is the one the frame's draw fetches.
  The context comes from `_ewWarmCtx`: every context a real render asked for, by its target (`RC._ew_by`, kept from the first
  call); under the card the warm waits up to 4 s for the first frame that draws the scene pass. Off: `EW_WARM_COMPILE` (the old
  compile), `EW_WARM_OWN_CTX`.
- **The camera's view.** compile drops a piece outside the walk camera's view or switched off, so the old warm built only what the
  card's camera faced. The old compile path now counts the piece as shown and in view for its call (the real-piece path never culls).
Also: the warm's "seen" key takes the geometry's attribute layout (+ an InstancedMesh's id, a skeleton's bone count), as three's key does.
Proof (cloud llvmpipe, node renderer on WebGL 2, the hall, drawing under the card like the game: `EW_PROBE_DRAW_LOAD=1`; the same
two stops each turned a full circle, at 3,1 and 1,-6): builds after the card **56 -> 8** (stop one 33 -> 8, stop two 23 -> 0); the 8
left are see-through fades (a wall or a prop fading in front of the camera = a new material key) and one unit outline.
The card: settled in 24 s after landing vs 32 s before (llvmpipe); the log line "[HQ] central_egress landed ..." now says
"N drawn the real way". Not reproduced: Firefox itself (the cloud has no real WebGPU). NOT touched yet: the see-through fade
variants, the shadow-pass builds (sun + hero torch faces), and the bundle re-records of "central_egress doors" (an hq_plate
hiding / showing by distance re-records the 153-piece doors group).

## THE SHADOW HEAL + THE WARM'S ONE SIGNATURE (2026-11-25, mondo's crash trail after PR #2583)
His trail (Mac M1, Firefox, WebGPU, DOOR HQ hall, a fight in setup): "Texture with 'PointShadowDepthTexture' label has been
destroyed" in draws and in bundles, then "Async render pipeline creation failed", a 3.1 s stall, `'dFdx' is not supported in
the vertex stage`.
- **THE SHADOW HEAL** (three-renderer.js `_ewShHeal*`, set up with the node renderer): three remakes a light's shadow map on the
  SAME texture object (same id, same version) when its size moves or its shadow node is rebuilt. A bind group is rebuilt only by
  a FULL bindings update of a group that was on the texture's list of users; a still piece gets the SHARED update each frame and
  the bundle / late-look paths skip the list, so pieces kept drawing with the old group, which points at the destroyed texture
  once the late frees run. Now a freed shadow texture is stamped (`t._ew_shFree`), and the next bindings update of any piece
  that samples it resets those bindings, drops the group's cached GPU groups and runs the full update once. The first remake
  of a session prints `a shadow map was remade (...) Freed by: <stack>` so the trail names who remade it; F3 shows
  "Shadow maps remade: N · pieces rebound: M". The cloud WebGPU probe saw a real remake (`ShadowDepthTexture`) 2 s after the
  hall settled. Off: `window.EW_NO_SHADOW_HEAL`.
- **THE WARM'S ONE SIGNATURE**: the settle compared the warm's `rig/context` string with the rig signature alone, which never
  matched, so it re-warmed the room up to 8 times after the card (30 s of shader churn in the probe). Both sides use
  `_hqWarmSig(H)` now.
- **The hair in the vertex stage**: the creator hair's bump normal (`_ewNodeHair`) uses dFdx/dFdy; a vertex-stage request for the
  normal now gets the plain geometry normal. This is the likeliest source of the dFdx error, NOT proven (SwiftShader WebGPU
  here loses its device before a fight can load). If the error is still in a trail, the shader name next to it says which look.
- Not touched: the `[MEM] ... nothing idle long enough to drop` line 7 s after a room change is the budget waiting its 30 s for
  the left room's files to go idle (by design).
- **Second trail (11-25 20:50)**: the heal's first-remake line named the freer: the SUN's map (`ShadowDepthTexture`) resized inside
  three's shadow render (`updateRenderTarget` -> `updateTexture`), i.e. THE ONE RIG's shadow lamp taking a new sun's `mapSize`
  (`_ewRigShadow` copies it). A normal remake: the heal covers it. The dFdx/dFdy line was still there, so the hair was not (only)
  it. Read in r186: MathNode turns a vertex-stage dFdx into a comment, so the shader still compiles; it is a wrong value on one
  look, not a crash. **THE LOOK NAMED** (`_ewBlame*`): while a look builds its piece is remembered, and the first 12 "not supported
  in the ... stage" / "not found on geometry" warnings of a session are followed by `[ThreeRenderer] the look being built: <type>
  on <object path> (skinned) · attributes ...`. The cloud hall (probe, default hero) shows none of them and has no skinned mesh
  without skin attributes, no lit mesh without normals and no flat look; the next trail names it.
- **Third trail (11-25 21:05, build shheal-01)**: stalls of 2.6 s and 1.7 s came 3-6 s after entering the hall / during the Drop-off
  replay, each time as the room beside was warming ("warmed 526 material(s) in 34 frames"). **THE WARM'S QUEUE** (`HQ_WARM_FLY`,
  `_hqWarmFull`): after the card at most 4 pieces' pipelines are in flight; the warm waits for them before asking for more
  (a pipeline that never answers holds it 2 s at most). Why: Firefox compiles "async" pipelines one after another on the GPU
  side and the frame's own submit queues behind them. Reasoned, not measured here (no Firefox in the cloud). Off:
  `window.EW_WARM_FLY_ALL`. The memory line at 858-1000 of 700 MB was the Drop-off's cutscene files (sedan, Locke outfit,
  Bigfoot, spear) right after it ended: the budget drops them once 30 s idle, two a frame (146 dropped so far in that session).
- **The main hall's dips at 68 FPS (11-25 21:08 F3, after the stalls were gone)**: "lamp 6 side renders, 1.22M tris", "replay: the
  refreshes 8.3 ms" (the lamp map drawn inside the first lit piece's updateBefore). The hall's shadow lamp is a LAVA LAMP, and its
  four wax blobs (rigid movers, centimetres from the light, inside the glass) touched all six cube sides, so THE SLOW PIECES rule
  redrew the whole room's lamp map ten times a second. **THE WAX CASTS NO SHADOW** (`_hqLavaLampBuild`): the blobs neither cast nor
  take a shadow (re-set each tick). Cloud probe (hall, webgl2 node renderer, 30 s): the lamp's drift went 55 of 55 frames -> 1,
  the map now redraws only on its 3 s refresh.
- **The big drop while walking (11-26 00:59 F3, build wax-01)**: one 515 ms frame, "scene: classic draws 491", 16 shader builds,
  10 new pipelines, 27 groups re-recorded, walking the hall toward the foyer. THE LATE LOOK only made the scene pass's pipelines
  async; three makes every other draw's pipeline IN the frame (`createRenderPipeline`: no compile promises outside compileAsync),
  i.e. a bundle being re-recorded, the sun / lamp shadow passes, the model mask, and Firefox waits for each. **THE PIPELINES OFF
  THE FRAME, EVERY PASS** (`_ewLateSetup`: `r._pipelines.updateForRender` wrapped): in the walked room after the card every
  pipeline of the room's scene goes into THE LATE LOOK's sink (async); three skips the draw till it stands (a recording group is
  flagged `_ew_bunMiss` and records again); each landing re-dirties the sun map and the hero lamp (`_ew_gate.sig = 0`) so a caster
  that sat out is back. A bundle recording also keeps the frame's build budget (past 4 ms, a new look sits the recording out,
  `L.bunHeld`). Cloud probe: the hall draws whole (screenshot). Off: `window.EW_SYNC_PIPES`.

### THE BUILDS' REASONS (2026-11-26, build `20261126-buildwhy-01`)
mondo's F3 after THE PIPELINES OFF THE FRAME: the 515 ms frame was gone (worst 177 ms), but one 2 s dip at 12 FPS walking the Main
Hall toward the foyer (squares -2,3 to -3,3) built 29 shaders: the walker's hair, clothes and body (built once already 36 s before)
together with the hall's walls, batches and props. three r186 builds a look again only when its key is new, and the key holds:
the light list (every light's id + castShadow, in order; THE ONE RIG keeps the point lamps' slots fixed, so only the real lights
move it: the hero torch, a caster, a spot), the pass's render context id (a target made again = a new id), the material's settings
(transparent, side, maps, ...), the piece's receiveShadow, and the scene key (fog, environment, the context node's version).
What we checked: the stage lamps' nearest-N pick does not reach the key on WebGPU (the rig). The cloud cannot walk the hall on
WebGPU (SwiftShader loses the device), so the cause is not yet seen.
Built: `_ewWhyOf(ro)` (three-renderer.js, beside `_ewKeep`) at every node build compares the piece's last build in the same kind of
pass and tags it: `[first]`, `[lights]`, `[light node]`, `[pass]`, `[receive shadow]`, `[geometry]`, `[material swapped X>Y]`,
`[material: transparent,side…]`, `[material key]`, `[scene key]`, `[same key]` (a build whose key was put aside and lost). The
tags ride on "Last shader builds" and the dip's "built:" list; a new lens line "Why looks were built (session): …" counts them and
names the last change of the light list (`_ewWhyLights`, from THE ONE RIG's signature: `+name#id` came, `-name#id` went).
Next: the F3 from a walk names the reason, and the fix goes at it.

### THE RIG'S OWN LAMPS (2026-11-26, build `20261126-riglamps-01`)
mondo's first F3 with THE BUILDS' REASONS (walking the Main Hall): "lights 73 · scene key 46 · same key 42 …", and the one light list
change named was "-ew rig p#4770 -ew rig p#4772 …" at 02:12:50, under the card: 24 of THE ONE RIG's own point lamps (32 pregrown
minus the 8 seeded) LEAVING the list of real lights. Cause: THE KEPT LIGHT LIST reads what the scene gained from THE FRONT DESK, and
a rig that grows adds its new lamps to its own group, so the desk handed each new rig lamp over as a newly added light; the rig
does not carry its own lamps (`_ewRigKind` null), so they were listed as REAL lights until the list's 20 s re-read dropped them.
In those 20 s every warm (`_ewRigFrameLights` / `_ewRigWarmKids`) compiled the room's looks for a light list with 24 extra lamps,
which no frame draws with: those builds were wasted, the frames built each look again as it came into view ("[lights]" after the
card), and the 20 s re-read changed the rig's signature, so the warm settled for another list. Fix: the desk's additions skip the
rig's lamps and anything else in the rig's group (`ao._ew_rigLamp || ao.parent === R.group`).
The reasons now read three's own list: `_ewWhyLi` (each light id + shadow from `ro.lightsNode.getLights()`), so "[lights]" is
exact and the lens names which lights differed between a piece's two builds ("light lists differed N times, last: +name#id …").
"[scene: fog,environment,context node,shadows,lighting]" names a scene-key part; "[same key, same moment]" = two builds of one
key within 50 ms (two draws asked before the first build was kept). "[material: side]" on see-through two-sided pieces is three's
own back + front pass of a transparent DoubleSide material (two builds, once each), not a rebuild.

### THE KEPT LOOKS STAY KEPT (2026-11-26, build `20261126-keptlooks-01`)
mondo in the DOOR HQ 2.0 Lobby (Mac, Firefox, WebGPU, MEM 1352/700): "The open rooms are all black along the surface, lots of textures
loading black, they come back but then they go black again." Mechanism: since THE PIPELINES OFF THE FRAME (above) a look whose
pipeline is not made yet is left OUT of the frame (three's `isReady`) until Firefox hands it back, so any REBUILD of a look a wall
already wore shows that wall black for a beat (a missing wall = the void behind it). His F3 on the builds' reasons had already named
the rebuilds: "same key 42" = a look put aside and lost, then built again. Cause of the loss: THE KEPT SHADERS' lists (`_ewKeep.kept`)
were queues: every release pushed a NEW row, so the same churning looks (a wall fading see-through in front of the camera and back,
a light list / scene key flipping back) filled the 1,000 pipeline rows with copies and pushed the room's other looks out; programs
(cap 2,000) could also go while a kept pipeline was made from them, and three keys a pipeline on its programs' ids, so that pipeline
was unreachable and compiled again.
Fix (three-renderer.js `_ewKeepPush`, `_ewKeepProgUsed`): each kept list is a Map in last-released order; a look released again moves
to the end (one row); only the looks unused longest go. A program goes only once no pipeline in three's cache is made from it (held
count `_ewKeep.gHeld`), and a dropped pipeline lets its programs go with it. Caps unchanged (1,600 / 1,000 / 2,000).
Not reproduced in the cloud: SwiftShader WebGPU loses its device in the Lobby, and the node renderer on WebGL 2 (llvmpipe) walked the
Lobby with no rebuild at all ("first 164 · material: side 4"). Check on his machine: F3 "Why looks were built (session)" should show
few or no "same key" rows after a walk round the Lobby. If walls still flash black with "same key" near 0, read the other tags
(lights / scene key / pass): those are genuinely new looks and the next fix is to keep drawing the old look while the new one compiles.

### THE HUB'S OTHER OPEN FRONTS (2026-11-26, build `20261126-openfronts-01`; the real cause of the Lobby's black rooms)
His F3 after THE KEPT LOOKS (Door Store, WebGPU): 0 shader builds a second, so no rebuild was making things black. The cause was the
stage: from a box room joined to the Lobby (Door Store, Medical, Cafeteria, a gallery office) `hqStageRoundNeighbours` built only the
Lobby and the Ring, so every OTHER open-fronted room round the Lobby was an unbuilt hole (black) in the Lobby's wall. The HUD still
named the Door Store while he stood just past its front, and the holes filled once the feet crossed into the Lobby (the Lobby builds
all its rooms), then went black again on the way back. Fix (data.js `hqStageRoundNeighbours`, box branch): the hub's other rooms with
an open front (`door.open.w`) stand beside as `beside, portal, wait` neighbours, their frame = the hub's frame here composed with theirs
in the hub (checked: a point round-trips to 1e-14). Cloud probe (node renderer, WebGL 2): from the Door Store the gallery offices and
the Cafeteria are drawn through the Lobby where the picture showed black before.

## THE PORTAL BUDGET + ONLY THE ROOM BEYOND + THE MORPH LIST KEEP (2026-11-26, mondo's H-Wing F3: 5.6 FPS, "DOOR HQ is a buggy mess")
His F3 in H-Wing: "mirror/extra: classic draws 17.3" ms a frame (one dip 1635 ms), "replay: a group, all of it 41 ms", 49.6 re-records/s,
hwing_corn's groups re-recorded again and again, "skipped draws 56 (influences is null)", "238x EWCreator_eyes [same key, same moment]".
- THE PORTAL BUDGET (three-renderer.js `_hqImpRender`, data.js HQ_STAGE_RULES `impPerFrame 1, impEveryN 2, impFarEveryN 6`): each
  see-through doorway on screen drew the whole scene again every frame. Now one a frame, the nearest every 2nd frame, the others every
  6th, the most overdue first; between turns a doorway keeps its last picture + the view it was drawn from. Old: `EW_HQ_IMP_EVERY_FRAME`.
- ONLY THE ROOM BEYOND (`_hqImpDraw`, WebGPU with the light rig only): for the picture's render the other built parts are hidden and the
  part you stand in shows only its walker once through; the render skips the bundle check (`renderer._ew_noBunTick`), so recordings are
  no longer replayed + refreshed for a second camera and re-recorded for its lamps. One camera for every doorway. Old: `EW_HQ_IMP_WHOLE_SCENE`.
- impKeepM 60 -> 100: H-Wing's rooms were taken down and rebuilt while walking its floor (1,177 objects added, 64 shader builds a time).
- THE MORPH LIST KEEP (`_ewMorphListKeep`, from init): three's MorphNode keeps the influences it found at a mesh's first build forever;
  a mesh first built with face shapes and no list (clone, twin, warm-up build) threw on every build. Mesh.prototype.morphTargetInfluences
  is now an accessor that hands out a list of zeros when the geometry has shapes and no list. Off: `EW_NO_MORPH_KEEP`.
Unverified on WebGPU from the cloud (no WebGPU here): needs his next F3 from H-Wing.

## THE KEPT SLOTS + THE SOFT LAMP + THE STICKY PICK + THE SOFFIT LIFT (2026-11-26, mondo in the Ring: "flickering ceiling textures, flickering lights or lights not loading and turning on all of a sudden in far away rooms")
- THE KEPT SLOTS (`_ewRigTick`): the rig's point slots were handed out in list order, so lighting or darkening one lamp moved every
  lamp after it one slot. three writes a light's colour + intensity once a FRAME (the frame's first render) but its place every
  render: for a frame each moved slot drew one lamp's colour at another's place, a flash across the level every time the stage's
  lamp pick (0.5 s) changed. A lamp now keeps its slot while lit; a new one takes a free (dark) slot. Old: `EW_RIG_SLOTS_IN_ORDER`.
- THE SOFT LAMP: in the walk a lamp that takes a slot fades up over 0.6 s (squared) instead of popping on.
- THE STICKY PICK (`_hqStagePick`): a lit lamp counts as 20 % nearer, so two lamps near the budget line no longer swap every 0.5 s.
- THE PORTAL PASS skips the rig tick too (`_ew_noBunTick`): its hidden parts handed the rig's slots to other lamps and, the portal
  being the frame's first render, the room you stand in drew with those every other frame (H-Wing).
- THE SOFFIT LIFT (`_hqOpenFrontFill`): the open front's soffit lay exactly on the drum lintel's underside (panel60 vs light60 at 4 m
  and 12 m, found by an up-ray probe over the Ring + Lobby stage): z-fighting. Now 2 cm higher; the probe finds no ceiling pairs.

## THE MOVING REVEAL (2026-11-26, mondo: "I should NEVER see a character not animating or staying still waiting for their animations to load")
three-renderer.js `_attachUnitModel`: a rigged body stays hidden (`m.visible = false`, the board's sprite stand-in stays) until its clips
are wired (library bake, procedural clips, or the Meshy idle file; a missing / failed idle does not hold it), then shows two frames
later so the caller's own slot (a seated pose) is already on; `entry._ew_animReady` false = still waiting, `entry._ew_animFresh` =
no crossfade out of the hidden first clip (`_playUnitModelAnim`). A kept rig still baking keeps its body hidden (`_rig.animEntries`).
The HQ load card waits for every body's clips (`_hqCharsAnimWaiting`, in the gate's progress signature) and the walker counts as
attached only with its clips on. The forge viewer (`_cvAnimOn`) and the dock do the same. Probe: `ThreeRenderer.hq.dev.chars()`
gives `shown` + `animReady` per body (shown && !animReady = the bug). Off: `window.EW_NO_ANIM_GATE`.

## THE KEPT INSTANCE PASS + THE KEPT LAMP LIST (2026-11-26, mondo's Cafeteria F3: "it still glitches when i cross into rooms")
- THE KEPT INSTANCE PASS (`_hqStageSwap`): every crossing threw the instance pass away and built it again (the whole stage scanned,
  ~100 new InstancedMeshes = new looks, pipelines, recordings). The batches now move with the swap's re-anchor `A` (each batch's
  matrix premultiplied, its inverse and centre too), so every copy's instance matrix stays as it is. A chunked room drops it as before.
  Old: `EW_HQ_INST_SWAP_DROP`. Cloud probe: Lobby -> Cafeteria crossing, the chairs and tables stand where they were.
- THE KEPT LAMP LIST (`_hqStagePick`, RULE #1e; his lens: "!! _hqStagePick < _hqStageLamps 21K/s"): each part's point lamps listed once
  (`R._ew_lampList`), new lamps through THE FRONT DESK (`st.lampDq`), an overflowed desk or 20 s lists all again, a lamp out of its part
  dropped by the parent test. Old: `EW_HQ_LAMP_WALK`.

## THE TURNED BODY AT THE CROSSING (2026-11-26)
mondo (Extraterrestrial F3, build hqcross-01): "the character faces another direction for a split second" at every crossing.
A frame recorder (scene.onAfterRender: model yaw minus camera yaw, per main render) walked the Lobby into the Cafeteria:
the body read 1.574 rad (90°) off the camera for exactly the swap frame, 0 before and after; the camera itself was
continuous. Cause: `_hqTickChars` sets `entry.model.rotation.y = ch.yaw` before `_hqStageTick`, and `_hqStageSwap` turned
`pl.yaw` by the re-anchor but not the model, so that one frame drew the body in the old frame's turn. The swap now sets the
model's turn too. After: 0.004 rad at the swap. Probe note: a headless window drops real key presses on every evaluate;
walk with `ThreeRenderer.hq.dev.press('w', true)` + `press('shift', true)`; `teleport` / a view's `face` is in DEGREES.

## THE MOVED RECORDINGS AT THE CROSSING (2026-11-26)
mondo on WebGPU: "it still glitches when crossing into a room, like the lighting changes and everything for a split second".
A WebGL frame recorder across the Lobby -> Cafeteria swap read the hemisphere, the sun, the lamps, the fog, the exposure and the
screen's brightness (49 pixels read straight after the scene render): all the same on the swap frame. So it is WebGPU-only: the
swap's re-anchor moves every part, and a recorded group (a bundle) replays the places it was recorded with; a quiet group's check
runs one frame in three, so a group could draw where its room stood in the OLD frame under the NEW camera. `_hqStageSwap` now
does what the fight-in-the-walked-room does when it moves the room whole: `_fwEp++` and every target `_ew_bunDirty`, so every
group is checked that frame and keeps its recording with each piece's place written once (no re-record). Off:
`window.EW_HQ_SWAP_NO_BUNMOVE`. The cloud's WebGPU (SwiftShader) loses its device on this walk, so this was not seen there.

## THE CROSSING CAPTURE + THE DOORWAY AT YOUR BACK (2026-11-26)
mondo on hqswap-01: still a split-second glitch at a crossing, "the lighting changes and everything", and in it the wallpaper of
the room he is leaving. WebGL drawn frame by frame (the swap frame grabbed with readPixels in scene.onAfterRender) is clean, and
the cloud's WebGPU (SwiftShader) loses its device on the walk. So the F3 lens now prints **Last crossing**: the two frames before
the swap, the swap frame [0] and three after, each its gap, the camera + walker (metres, part frame, look/body degrees), the parts
drawn, and what the renderer did in it on WebGPU (shader builds, pipelines, draws HELD for a compiling look, recordings made, recordings
moved, light-list changes, rig changes). `_hqXcFrame` after the main render, `_hqXcSwap` at the swap's start, `_hqXcText` in `_lensText`.
Also (H-Wing / any see-through doorway): after a doorway crossing the new room arms its doorway back while the camera stands a few
cm on the room's side of it; its two-sided 0.6 m box was cut by the near plane and filled the screen with the room just left.
`_hqImpRender` no longer shows a doorway the camera stands at while looking away from it. Old rule: `window.EW_HQ_IMP_BACK_SHOW`.

## THE MOVED ROOM IS NEVER QUIET (2026-11-26, the Lobby crossing glitch, found)
mondo on hqxc-01 (WebGPU): "Im seeing the wallpaper of the room im exiting when the screen gltiches, which doesnt make sense because
its behind me"; his Last crossing line (Lobby > Door Store): "moved 6" on the swap frame, "moved 1" the frame after.
Cause: THE MOVED RECORDINGS woke the groups of `_ewBunTargets(H)` taken in the MIDDLE of `_hqStageSwap`. The swap had just added a
group (`Q.extra`), so the kept list was refilled right there, with H already holding the new room's keys and the room being left
not yet back in `st.parts`: the left room's shell / props / doors were on neither side of the books and were not woken. They waited
for their quiet turn (one frame in three or four) and until then replayed where the room stood in the OLD frame under the NEW
camera. From the Lobby that is its round shell turned 35 degrees and shifted 25 m: wallpaper across the whole screen for 1 to 3 frames.
Fix (`_ewBunTick`): the rule sits in the check itself, where no list can miss a group: a walk group not checked since the rooms last
moved as a whole (`st.fwE !== _fwEp`) is never skipped as quiet; every checked group takes the epoch. Old rule: `window.EW_BUN_FW_BY_TURN`.
The capture prints `moved N (k LATE)` when a group is re-placed on a later frame than the move (`_ewBun.fwLate`).
Checked in the cloud (node renderer on WebGL 2 with `EW_BUN_DRY`, the check without the recordings; walker stepped by
`dev.teleport` across the Door Store's front, `ThreeRenderer.hq.dev.crossing()` read after): old rule "moved 6" then "moved 1 (1 LATE)"
two frames on, his pattern; new rule "moved 8" on the swap frame, none late. Real WebGPU in the cloud (`EW_PROBE_GL=webgpu`) does
cross with the teleport steps, but its groups re-record every frame there, so nothing is ever quiet and the bug cannot show.

## THE NaN WALLS (2026-11-27, the Haunted House crash)
mondo: a flood of `computeBoundingSphere(): Computed radius is NaN` in the Haunted House, then a crash. Cause: three-renderer.js had two
`var HQ_DOOR_CLEAR` tables in the same scope: the arch rows' doorway clear (`cell, inZ, outZ, minX, post, ...`, THE CLEAR DOORWAYS) and the
doorway squares' (`sq, pad, dy, cost, cell`). The second, set later at load, replaced the first, so `inZ`/`outZ` were undefined, every
cleared doorway's box was NaN and an arch wall beside a door (the crypt's front, `est:crypt:look`) was built with NaN corners. The arch one
is `HQ_ARCH_DOOR_CLEAR` now. Checked: all 2,593 arch rows in every room build with no NaN (headless, the real `_hqArchGeometry`), the
Haunted House probe logs 0 NaN errors. A probe that names the owner of a NaN geometry: wrap `BufferGeometry.prototype.setAttribute`
('position') and `computeBoundingSphere` in a `--pre` script and log the stack / the mesh's `_ew_hqArch`.

## THE DEPTH FIT (2026-11-27): no ground flicker zoomed out in battle
mondo: "during battle, when i zoom out of the map there is a lot of flickering on the ground that isnt there when i am zoomed in
closer". The battle lens (three-camera.js) had its near plane fixed at 1 unit (a square is 128). A depth buffer's step at distance
d is about d² / (near × 2^24): wheeled all the way out (zoom 0.3, the lens ~5,800 units from the board) that is ~2 units, and every
layer laid half a unit over the ground (tile overlays, paths, decals, pads, grass cards) fought the ground and flickered as the
camera's damp drifted. Now `_fitNear` sets the near plane to 1 % of the lens-to-focal distance each frame (never under 1; a spell
shot caps it at 0.08 of a square, its lens may sit at a shoulder; the first-person eye keeps 1; a 2 % dead band, so no projection
rebuild every frame). Zoomed out it is ~47 units: the step at the board is ~0.04 units. The fight in a walked room copies the lens
(three-renderer.js `_fwCamOf`), the post passes read `cam.near` each frame. Kill switch `window.EW_NO_DEPTH_FIT = true`; probe
`ThreeCamera.depthFit()`; the A/B probe `playtest_flicker.js` (same match, same camera, old then new; it prints the lens and saves
the pictures to shots/flicker/).

## THE STYLE LAYERS (2026-11-28)
mondo: "can i have an option for just ink? Or just checkboxes for the shaders (grade, ink, vhs)". Settings > Video > Entropy Style is
now three checkboxes, any mix: **Grade** (the Entropy palette), **VHS Tape** (the VHS palette; both on = the two palettes met
halfway), **Ink** (the five light bands + the depth line). The old Palette row is gone (VHS is its own box). three-post.js
`_style.gOn / vOn / iOn` (stored in `ew_style`; an old save's Off / Grade / Grade + Ink pick is read into them once);
`ThreePost.setStyleLayer('grade'|'vhs'|'ink', on)`. `_styleMode()`: 0 off, 1 a grade, 2 a grade + ink, 3 THE INK ALONE (the
picture's own colours banded and lined, no grade: both the GLSL pass and the TSL `_ngStyle`; with no depth texture it draws
nothing). `_style.mode` / `palette` are still written from the boxes for old callers (`setStyle('off'|'grade'|'ink'|'line')`).
Proof: classic + WebGPU (headful xvfb) runs of the Woods Clearing with each box alone and combined.

## THE REFUSED STACK LOOP (2026-12-01, mondo's F3 in Bayside, Cordon plaza: 2 FPS for good)
His F3 (Firefox M1 WebGPU, 10:44Z): frame 435 ms, "Static batch: build 0→0 · props scan 0→0", "terrain: alone in its look / not
yet merged 9175", the shell (11,374 pieces) re-recorded cold every frame ("replay: a group, all of it 443 ms"), "batch: build step
67 ms" every frame, fresh "hq_part [first]" looks, 1,968 GPU buffers freed. Both batches at nothing at once = the only walk path that
sets `_hq.batch = null; _hq.batchP = null`: a SHEET STACK THE CARD REFUSED (`_hqStackFill`'s error scope). That drop handed back
every merged piece and the merge began again; the next merge's `_hqStackPrep` put the same sheets in a NEW stack (it only skipped a
sheet whose stack was alive), the card refused it again, and so on for good: the city drawn piece by piece, every merged look new.
The dead stacks were never freed either (a GPU leak each round).
Fix (three-renderer.js): (1) a stack holds at most the device's `maxTextureArrayLayers` (256 unless asked; the split took bytes
only, so 300 small sheets of one size made one stack the card cannot take), `_hqStackLayerCap`; (2) a layer whose picture is no longer
the stack's size (a sign painted again at a new width) is not copied (the copy the card refuses) and keeps its old picture;
(3) a refused stack's sheets go in `_hqStk.refusedImg` and never stand in a stack again; the stack leaves the list, gives its bytes
back and is freed after its pieces are handed back (`_hqStackForget`). The merge is dropped once, not in a loop.
Lens: the Static batch line ends "· REFUSED N sheets in M stacks, K resized layers left" when any of this happened; the console
says "[HQ batch] the card refused a sheet stack (<name>)" with the card's own message.

## THE BLOCK FIT (2026-12-02, mondo's D.U.M.B. crash on WebGPU)
His trail in `site_prebuilt_dumb_base`: `Device::create_texture, label = 'taperecorder' Width 226 is not a multiple of Bc7RgbaUnorm's
block width (4)`, then every bind group naming it invalid, then the recorded groups, then the picture stopped. The Classroom 7 tape
recorder's `.opt.glb` sheet is 904 x 2048 (whole blocks); over the memory budget THE KTX2 CAP (`_capCompressedTexture`) dropped
its top levels to 512, keeping the 226 x 512 level, which is not whole 4 x 4 blocks. Any KTX2 whose size is a multiple of 4 but not
of 8 / 16 could hit it. Fix (three-renderer.js): the cap keeps the nearest whole-block level (a step bigger first, else smaller,
else the sheet stays whole); and `_ewGpuSafeTextures` refuses to hand the GPU a compressed sheet whose top level is not whole blocks
(drops to the first whole-block level, or the placeholder), counted in `gpuStatus()` "sheets fitted to whole blocks".

## THE GPU GAIN + THE MENU SWEEP + THE UNSEEN MIRROR (2026-12-02, mondo: "22 mb for a texture? surely that can be compressed ... for the entire game")
His D.U.M.B. trail: `1897 of 700 MB`, props 476 files 1488 MB (1147 MB worn), many Meshy props 22 MB each; stalls of 4-9 s after a
map GO; the session before, `3386/700 MB (431 files)` in the menu and Select Your Team without entering a room.
- WHY 22 MB: a 2048 x 2048 WebP / PNG colour sheet unpacks to RGBA on the graphics card (16 MB + its levels). find-unoptimized.js had
  kept 615 files with no KTX2 copy because the copy was not smaller TO DOWNLOAD ("already compressed in place" = meshopt + WebP, or
  "under 5 % gain"). THE GPU GAIN: `optimize-assets.js --gpu` keeps a KTX2 copy whose download is up to 3x + 2 MB the original;
  `find-unoptimized.js --fix --gpu --keys ...` re-does kept files. Run on the 254 of them with a sheet of 1024 px or more (props,
  Meshy decor, units, gear, packs with big sheets; the PSX packs' small pixel sheets untouched): their sheets stay compressed on the
  GPU (BC7 / ETC, ~5.6 MB a 2048 sheet with levels: 4x less, and no mip build on upload). Same format every other model already wore.
- THE MENU SWEEP (three-renderer.js): the budget only ran in a ready room, on leaving one and in an auto-sim; the menu, the team rooms
  and a match off the walk never gave anything back (each Random team loaded its unit models for good). A 5 s timer runs THE LAB SWEEP's
  rule every 20 s whenever no room is up (no `_hq`): over the budget only, drops what nothing draws, 30 s idle. The worn walk now also
  reads the character viewer, the team room and the portrait painter's scenes (`_mmViewerRoots`), and the lab sweep sets the worn set
  for the bitmap close. Measured in the cloud: the title menu alone holds 697 MB (warm-up), under the budget: nothing dropped there.
  Off: `EW_NO_MENU_SWEEP`.
- THE UNSEEN MIRROR: a room's reflector (puddles / the barber mirror) drew the whole room a second time EVERY frame, seen or not; the
  D.U.M.B. probe: `mirrors 554 ms` a frame (llvmpipe) and every slow frame after a GO led by it. Now drawn only when one of its surfaces
  is in view within `HQ_LIGHT_RULES.reflect.reach` (40 m). Off: `EW_REFLECT_ALWAYS`.
- The budget stays 700 MB: it is the line where idle files start to go, not a cap on what a room may wear.

## THE FREED SHEET HEAL + THE WORN LOOKS STAY (2026-12-04, mondo: "battle stopped working, screen went black" on WebGPU)
His crash trail: in the D.U.M.B.'s dungeon floor `[MEM] 1418 of 700 MB, dropping 48 idle file(s)`, the fight started (no room up, so
THE MENU SWEEP runs every 20 s during it), and 22 s in `GPUValidationError: Texture with '' label has been destroyed` in Queue::submit;
from then on every frame's submit was refused (a black board). An unlabeled texture = a GLB / sheet picture, not a shadow map.
- **The hole** (three 0.186.1, node renderer): a sheet disposed while a drawn piece still samples it is uploaded again only on that
  piece's FULL bindings update. A piece that is drawn with refresh "shared" or "none" (nothing about it changed; most of a board)
  keeps its old GPU bind group, which names the freed GPU copy. The classic renderer just uploads the sheet again, so this was never
  seen there. THE SHADOW HEAL (11-25) closed it for shadow maps only.
- **THE FREED SHEET HEAL** (three-renderer.js `_ewShHealFreed` / `_ewShHealSetup`): every freed sheet is stamped now, and the heal
  also runs at the draw (`backend.draw`), because the measured offenders (MeshLambertMaterial pieces of the board) never reached the
  bindings updates the shadow heal hooks. Last resort: a GPU error naming a destroyed texture makes every piece rebind its sheets
  once (a sheet whose GPU copy is really gone, `GPUTexture._ew_dead`, is let go so the rebind uploads it again) and every recorded
  group record again, at most once in 3 s. Off: `window.EW_NO_FREED_SHEET_HEAL`. Counts: `ThreeRenderer.freedSheets()`.
- **THE WORN LOOKS STAY** (`_mmKeepWorn`, in `_mmEvict` + `_mmRigEvict`): a file is idle when nothing drawn holds its SHAPES, but a
  static batch or a copy can still wear its LOOK; a drop now leaves every material the worn walk saw on a drawn thing, and its
  sheets, alone. Off: `window.EW_MM_DISPOSE_WORN`.
- **Proof** (`playtest_freedtex.js`, WebGPU headful in the cloud, a VS CPU board): GPU copies of 9 drawn sheets destroyed by hand
  (MODE=raw, the positive control). Before: GPU errors every frame, 8 after 10 s and still climbing. After: 2 errors, then none
  (the next frames reach the screen; 5 sheets uploaded again). A field fight in `site_prebuilt_md_dumb_f1` with the budget squeezed
  to 60 MB (the sweep dropping files mid-fight, his setting): no GPU errors either way, the exact trigger of his error was not
  hit in the cloud, so the fix covers the whole class (any freed sheet, any path) rather than one caller.

## THE STEADY 60, PIECE 1 (2026-12-04, mondo's Disaster City F3: 17.7 FPS, CPU 47.8 ms, "rest of the frame 22.2", "tick: grass field 5.7", 108 ms in one frame)
His words: "this fps is unacceptable ... get the game to 60 fps everywhere ... im fucking tired of sending you f3 readings". The thread's
first piece is the two things his own readout named and one it could not see. What is still open is at the end.
- **THE PERF PROBE (`playtest_perf.js`, PLAYTEST_NOTES "THE PERF PROBE")**: the city on WebGPU in the cloud under a CPU profile. Two
  things made the cloud useless before: the software GPU needs seconds to draw 6.8M triangles (0.2 FPS, so the room never left its
  warm-up and every profile was first-time work), and the page died without all its memory. `--nodraw` empties the render pass (its
  draws and bundle replays return at once; every line of JS still runs), `--onlyglb='^[a-e]'` loads a fifth of the models
  (50,000 scene meshes of his 62,000), `--settle=120000` waits out the warm. The numbers are JS ms a frame on a cloud CPU about
  2.5x slower than his M1; a part's SHARE and its before/after are what to read.
- **THE MASK READS ARRIVALS (three-post.js `_pixScanFor`)**: the outline mask's scan read EVERY object of the scene on every frame
  anything had been added anywhere (one add = a grass cell, a streamed prop, a resident, a spark), and once more every 1.5 s. It is a
  recursion of its own inside `renderScene`: outside the render, outside every tick mark, and invisible to the lens's scan alarm
  (which hooks `traverse`): the "rest of the frame". Now it reads only what joined (THE FRONT DESK, exported as `ThreeRenderer.desk`),
  each arrival with its subtree, under the same unit rule and list rule (`_pixNode` is the one copy); a flag set after the add is
  found by THE SLOW SWEEP (0.15 ms of the same read a frame, a round at most every 1.5 s); a scene's first mask, an overflowed or
  unread desk read it whole as before. Probe, the lens's own line: **rest of the frame 8.7 ms -> 2.7 ms** (plaza -> highway;
  2.0 in the woodland), `_styleMaskFor` 5.67 -> 1.95 ms a frame, the scan itself 3.7 -> 0.19. On Firefox the same scan is far
  dearer (every `_ew_*` read on an object that lacks it is a miss): his 22.2 against the cloud's 8.7, when every other part of
  his frame is 2.5x CHEAPER than the cloud's. The lens's "Scene walks" line now ends with "the mask read N whole scenes (ms),
  A arrivals (objects) and swept S objects". `ThreePost.maskScanCheck(scene)` = a probe's dry whole read against the kept lists
  (all zeros = nothing left behind). Old way: `EW_MASK_SCAN_ALL`.
- **THE FLAGS ARE THERE, BY A TOOL (`node list-flags.js`)**: the 11-19 list at the top of three-renderer.js (a `window.EW_*` flag
  that does not exist is a slow read on Firefox) was kept by hand for two files: 373 names. The game's scripts read **821**: data.js's
  per-tuft rules (`EW_NO_FLORA_ZONES`), the grass's (`EW_NO_DAPPLE`, a read a tuft), the VFX's per-particle ones, the battle, the AI.
  The tool rewrites the list from every script index.html loads; `--check` lists what is missing. Run it in any PR that adds a flag.
- **THE CELL IN SLICES (three-renderer.js `_hqGrassCell`, `_hqGrassTick`)**: a grass cell (676 tufts) was built whole in one frame,
  at least one a frame while the field was behind, and each TUFT walked every building of the city, every point of every fluid's
  line and of every path whose box it stood in (the Highway's box is the city). Now a cell is a job built a row at a time against
  the tick's real time limit (`HQ_GRASS.buildMs` 1.5, `lateMs` 3 when the nearest missing cell is already in sight, `fillMs` 6 for
  the first fill and after a jump), and the room's lists are cut to the cell once when its job starts (buildings, path SEGMENTS,
  fluids). Also: one read of the standing things a tuft (was two), number keys for the ground rules' buckets (`_grKey`; were strings
  made 27 times a tuft), the sea's height read reused for the tuft's foot. `--grassab` grows the field both ways at a spot and sums
  every cell's corners and colours: **THE SAME FIELD** at Woodland Parkway (146 cells, 29,345 tufts), the Highway and Bayside.
  Woodland Parkway, his spot: build time 926 -> 484 ms, **longest grass tick 271 -> 6.7 ms**; skating it, "tick: grass field"
  10.8 -> 3.6 ms a frame at the cloud's 7 FPS (3 = the late limit; at 60 FPS the same ground is 1.5). Old: `EW_HQ_GRASS_WHOLE_CELL`.
- **THE EXACT INDEX (data.js `_hqTExactTop`)**: every height read walked the room's whole exact list (the city: 131 tiers, flights,
  decks); a tuft asks seven heights, a step a dozen. The list is bucketed once on an 8 m grid by its pieces' own boxes: the same
  pieces in the same order (200,000 reads over the city, none differ; 210 -> 139 ms). Off: `EW_EXACT_NO_INDEX`.
- `hqTerrainFluidAt(info, x, z, list)`: an optional list of fluids to read in place of the room's every one.
- **WHAT THE PROBE SAYS IS LEFT in the city walk** (cloud ms a frame, settled, woodland): matrix walk 7.5 (the instance groups 3.5
  of it), sun shadow projection walk 7.0 + its bundle replays 5.5, scene projection walk 5.2, static batch scan 3.2, bundle replays
  3.1, bundle check 2.7, chunks 2.4, world 1.9. The F3 lens's own census reads the whole scene once a second while it is open
  (88K objects; about 5 ms a frame of the cloud's time, not counted in its CPU line). And his dip list's "outside our JS 70 ms"
  every 6.2 s is Firefox's cycle collector (no JS of ours in the gap): not touched by this piece.

## THE PARKED ROOM IS IN USE (2026-12-04, the steady 60 thread, piece 2; mondo: "im fucking tired of the game completely freezing for a few moments when i enter a battle from exploration mode" + "randomly dipping to 12 fps" in battle)
The fight-start probe (`playtest_perf.js --fight --fight2`, Hero Plaza, WebGPU, two fights in a row) logs every picture sent to the GPU
with where it came from, every bind group and every texture `dispose()` with its stack.
- **Found**: in EVERY fight on the walk, 3 to 5 s after the strike and every 20 s after, **about 400 sheets were uploaded again and
  10,000 bind groups made again** (first fight: 413 uploads, 22,245 bind groups in 40 s; second fight the same: not a first-fight cost).
  403 of the 413 sheets had been disposed a moment before, by `_labTexRelease` < `_labSweep` < THE MENU SWEEP's timer (12-02).
- **Why**: a fight on the walk PARKS the room (`_hq` is null, `_hqParked.H` holds it) and draws it where it stands (THE FIGHT IN THE
  WALKED ROOM). THE MENU SWEEP runs "whenever no room is up" every 20 s when over the budget (a city always is), and every reader of
  "what is drawn" (`_labTexRelease`, `_mmLive`, `_mmLiveSliced`) started from `_hq` and the fight's own small scene: the room the
  fight was drawing counted as worn by nobody. Its sheets' GPU copies were thrown away (three then drops every bind group that
  names them, and uploads and binds them all again at the next draw: a frozen screen), its model files were evicted (`_mmEvict`,
  the GPU buffers made again: 2,096 buffers in a fight) and their pictures closed under the room (`_mmCloseBitmaps`: a sheet that
  can never be uploaded again). The same hole stood under THE PARKED CITY (a building's door): the city's files were idle to
  the small room's budget tick.
- **Fix** (three-renderer.js `_mmParkRoots`): the parked room's scene (and its stage's parts) is a root of every such read. A fight
  on the walk no longer runs the whole-scene MENU SWEEP at all: its frame runs the walk's own budget tick for the parked room
  (`_mmTick`: the worn walk 2 ms a frame, the drops two a frame), so a long fight still gives back what nothing wears.
  Off: `window.EW_MM_PARKED_IDLE`.
- **Measured** (cloud, same spot, same probe): first fight **413 -> 25 pictures uploaded** (the 25 are the fight's own: the units'
  plates and model sheets), **22,245 -> 1,244 bind groups**, 2,096 -> 1,273 buffers; second fight 404 -> 21 pictures,
  21,538 -> 483 bind groups, 440 -> 486 buffers, no shader builds; no burst at 5 s or 25 s in either. Longest frame gap of the
  first fight 7.3 s -> 1.8 s on the cloud's software GPU (what is left there is the plates' canvases, slow on that GPU only).
- **The rule for later code**: "what is drawn" is `_hq`, the fight's scene AND `_hqParked.H.scene`. A reader that forgets the
  parked room frees what a fight is drawing.
- Also learned: three's WebGPU backend uploads every `Texture.clone()` as its own GPU copy (no sharing by source, unlike WebGL):
  a clone costs a full upload and its memory. Not changed here.

## THE ROSTER STANDS (2026-12-04, the steady 60 thread, piece 3; mondo: "Some spells are still laggy, especially combos and entropy strikes ... not being able to tell what the fuck just happened because the fps dropped")
The spell probe (`playtest_perf.js --spells`, PLAYTEST_NOTES.md "THE PERF PROBE") fires every dual tech, every Entropy Strike and
every spell the party carries TWICE through the engine's own calls on the Training Room (8 units, WebGPU) and counts what each
cast asks the GPU for.
- **Found**: every combo, every time (not only the first), sent 37-59 pictures to the GPU, made 150-480 bind groups and 140-320
  buffers; an Entropy Strike 800-1,600 of each. 23-26 of the pictures were NAME PLATES, new canvases and new GPU textures, for
  units nothing had happened to.
- **Why**: `rebuildUnits()` tore down and rebuilt EVERY unit (wrapper, ring, pick pillar, plate DOM + canvas + texture, every
  unit lamp) whenever the roster's structural serial moved, and that serial holds every unit's square and `state.selectedUnitId`:
  one step, one shove, one new selection = the whole roster again. A combo does that three times.
- **Fix** (three-renderer.js THE ROSTER STANDS, `_rebuildUnitsPart`): each unit carries the signature it was built from
  (`_unitOwnSig`: its own terms of the serial + what its entry and plate read when built). A structural change rebuilds only
  the units whose signature moved; a unit whose only change is the selection gains or loses its white tile (`_unitSelTileMake`);
  the rest keep everything and take the frame's stats (`_patchPlateStats`). The whole rebuild still runs on `invalidateUnits()`
  (a model landed, a look setting, a new match), when a term every unit is built from moved (`_unitGlobalSig`), in a Simul plan,
  and under `window.EW_UNITS_WHOLE` (the old way, for an A/B). A unit drawn as a flat sprite or a bat swarm is rebuilt every
  time, as before. `ThreeRenderer.rosterStats()` counts both paths.
- **Checked** (`--unitscheck`): after each of 30 actions (walks, three combos, four Entropy Strikes, eleven spells, each twice) the
  kept roster is read unit by unit (place, head line, rings, white tile, model, plate classes, words and bar widths), then
  rebuilt whole and read again: equal every time. Two classes are told apart from a difference because the frame sets them
  from the camera and the shot (`tp-far`, `tp-shot`).
- **Measured** (cloud, second cast of each, before -> after): Reality Fracture 49 -> 25 pictures, 38 -> 24 new textures, frames
  over 33 ms 46 of 47 -> 23 of 40, middle frame JS 54.6 -> 36.3 ms; Abyssal Pact 46 -> 39 pictures, 37 -> 27 slow frames;
  Holy Ordnance 37 -> 29 pictures, 37 -> 23 slow frames, 272 -> 192 bind groups. In 30 actions: 45 part rebuilds built 36 units
  and kept 324.
- **THE HEAD LINE KEEPS THE BODY'S HEIGHT** (found by that check): the head line (`_ew_spriteTopY`: where the plate, the chevron
  and the turn beacon hang) is built at the model's own height (`heightRatio`), but 17 writers (the end of every walk, jump,
  shove, lunge, hop and bob) wrote it back at the plain body height, so a tall body's plate dropped (Bigfoot: 51 units) and a
  short body's rose until the next rebuild. The writers now add the offset the build measured (`_unitTopOff`).
- **What a cast still asks for** (the next piece): the plates repaint when the shot camera swaps them between the small and the
  full plate (a new canvas size = a new texture each way), 2-12 shader builds on a SECOND cast (half of them the shader
  cache's own proof build of a look met in play: the same keys built again 250 ms later), and an Entropy Strike's panes
  (700-900 bind groups and buffers a strike).
- **THE LIGHTNING GETTER** (found by the same probe, live since the morning's long-tail spell PR): `var _LT = { bronze: … }`
  (the long tail's colours) stood in the same scope as `function _LT()` (the lightning module's getter) in three-vfx-effects.js,
  so all 27 `_LT()` calls threw "_LT is not a function" and each sky bolt, chain bolt and arc ended its spell's look there.
  The colours now hang on the function (`Object.assign(_LT, {…})`). A name at that file's top level is taken: grep before
  declaring one.

## THE LAMP GRID (2026-12-07, tile-sorted lighting; mondo: "the lighting and the lamps are killing fps ... it seems like such a simple thing to just make a light")
Why a lamp was dear: three's forward lighting writes every light of the list into every lit shader, each pixel works every one of
them out, and the list is part of every shader's key (a lamp more = every look built again). Hence THE ONE RIG's 32-44 fixed slots,
the ten-prop-lights-a-room cap, and 12-05's THE LAMPS OFF + THE ROOM FILL. His frames before: city walk 49 FPS / fight 45 / Grove 36
with the lamps on (12-05 rows 55-73, scene pass 15-19 ms of GPU at 3456 x 1812); lamps off: fights 67, city walk 37-46 (12-06).
- **What** (three-renderer.js "THE LAMP GRID": `EW_CLU`, `_ewClu`, `_ewCluSort`, `_ewCluFeed`, `_ewCluSetup`): the lamps THE LAMPS OFF
  takes out of three's list (every world point lamp: rooms, streets, torches, braziers, lava, battle-map torches, units' own) are
  sorted on the CPU into a 64 x 64 grid of squares over the ground (x / z), up to 32 lamps a square. Two data sheets: `dataTex`
  (float 1024 x 3: place + reach, colour x strength x pi + decay, the grid's corner / square size / any-lamp flag) and `cellTex`
  (bytes: each square's lamp list, two bytes a lamp). After three's own lights, every lit look (Phong / Lambert / Standard with their
  own lamp maths; a toon look with a stepped diffuse) runs ONE loop over its square's list, with the game's ramp
  pow(1 - d / reach, decay). Loads only (`textureLoad`), so it is legal in the loop on Tint and naga.
- **The lamp count is in no shader key**: nothing rebuilds when lamps come and go, no rig slot is spent (the point rig stays at 8
  for the key light, flashes, wards). The grid is sorted again only when a lamp joins, leaves or leaves the half-square margin it was
  sorted with; the lamp sheet (48 KB) is sent when a lamp's colour or place changed. Fed once a render from the rig's kept light list
  (`_ewRigRead` -> `R.lamps`): no scene walk.
- **Limits**: 1023 lamps lit at once (more: the nearest, the far quarter fading); a square no wider than the lamps' middle reach
  (else the grid is a window round the camera, re-sorted every sixth of its width); no lamp casts a live shadow (the hero torch's
  cube shadow stays off); spot lamps (2 in the game) stay off; a lamp with no reach or decay 0 lights every square.
- **With it on** (`_ewCluActive()`): no room fill (`_hqLampFillTick` eases it out, a copied-room fight takes none), every lamp of the
  drawn stage parts is on (`_hqStageLamps`), a room lights EVERY prop that carries a light (`_hqPropLightMax()` 600, was
  HQ_PROP_LIGHT_MAX 10; the fight's room 600 not 4; finds 64 not 4).
- **Where**: the node renderer (WebGPU; its WebGL 2 backend compiles the same graph). The classic WebGL renderer keeps THE ROOM FILL.
- **Proof** (cloud, Firefox WebGPU on lavapipe + Chromium WebGPU, no GPU errors): main hall 38 lamps lit, 2.5 lamps a square on
  average, 10 at most; Ritual Room grid vs `?lamps=on` = the same picture (mean 17.2 / 255 both); 3D menu, Training Room fight draw.
  The cloud's software GPU cannot time it (2-4 FPS in every mode): read his beacon rows, `lc` = [cap, slots, given, lampsOn, off,
  fill, GRID on (1 / 0 / -1 asked off), lamps lit, lamps shown, sorts, drops, feed ms].
- **The guard** (`_ewCluGpuError`): 3 shader / pipeline GPU errors in the page's first two minutes with the grid in use = this
  browser goes back to the fill (localStorage `ew_lamps_fill` = `auto`, the reason in `ew_lamps_fill_why`) and reloads once. The
  12-05 lamp skip went black on his Mac and never did in the cloud, so the cloud is not a full proof for his GPU.
- **Switches**: `?lamps=fill` (the 12-05 fill, kept) / `?lamps=grid` (back); `?lamps=on` (three's own list); `window.EW_LAMPS_FILL`,
  `EW_LAMP_PROPS = N` (prop lights a room), `EW_LAMP_GRID_NO_GUARD`. Readout `ThreeRenderer.lampGrid()`. A material opts out with
  `_ew_noLampGrid`.
- **Baked light later**: this stacks with a Blender bake. A bake lights the still set (walls, floors); the grid then lights only what
  moves (units, spells, doors) from the same lamps, or everything where a room has no bake.
- Found, not done: the classic renderer's loop (a ShaderChunk patch + the two sheets as shared uniforms); spot lamps as cones;
  lights for lit windows and candles (they have no PointLight today; with the grid they can be given one).

## THE PERF BEACON (2026-12-04, the steady 60 thread; mondo: "im fucking tired of sending you f3 readings")
The game reports its own frame numbers, so nobody has to send an F3.
- **What**: three-renderer.js THE PERF BEACON rides THE DIP LOG (which already times every walked and fought frame's named parts
  and keeps every frame gap). Once a minute of play, when the play changes between the walk and a fight, and when the tab is
  hidden or closed (a window of 8 s or more), the page posts ONE line to its own server: `POST /api/perf` (text/plain,
  `navigator.sendBeacon`; server.js). The server stores it in D1 `perf_beacons` (migrations/007_perf_beacons.sql), 14 days, the
  newest 8,000 rows.
- **In a line**: window length, frames, FPS, the middle / 1 % / 0.1 % frame gap, frames over 25 / 33 / 50 / 100 ms, the worst gap,
  the mean and worst JS of a frame, the 18 costliest named parts (ms a frame), the dips that closed in the window (the rows of
  "Dips this session": length, lowest FPS, worst gap, JS / timers / unexplained split, top parts, shader builds, pipelines,
  re-records, where), what was built (shader builds, pipelines, objects added, models loaded), the roster's rebuild counts, the
  room and THE WHERE LINE, `mode` (`walk`, `battle`, `battle online`; since 12-15 THE FRAME METER's modes, see that section), the renderer stamp, and the machine in a few words
  (browser family + major version, OS family, WebGPU or WebGL, canvas size, pixel ratio, core count).
- **Not in a line**: no account, no name, no saved id (`sid` is a random word made for one page load), no address is stored.
- **Off**: `window.EW_NO_PERF_BEACON = true`, or `?nobeacon` in the address. A local server without D1 drops the line (204).
  `ThreeRenderer.perfBeacon()` = the last line sent; `perfBeacon(true)` closes the window now.
- **Read it** (the Cloudflare D1 query tool; database `entropy-wars`):
  `SELECT id, at, mode, room, browser, os, gpu, canvas, secs, frames, fps, mid_ms, p99_ms, worst_ms, cpu_ms, dips FROM perf_beacons ORDER BY id DESC LIMIT 40;`
  one line's parts and dips: `SELECT body FROM perf_beacons WHERE id = ?;` · a session: `WHERE sid = ? ORDER BY seq` ·
  the worst minutes: `WHERE at > datetime('now','-1 day') ORDER BY p99_ms DESC LIMIT 20` ·
  parts over many lines: `SELECT json_extract(body,'$.parts') …`.
- **The rule**: before asking mondo for a reading, read the table. A new counter worth having goes in the line (keep it under 11 KB).

## THE CLIPS BAKED ONCE + THE PLATES KEEP THE FRAME (2026-12-04, the steady 60 thread, piece 4; mondo: "im fucking tired of the game completely freezing for a few moments when i enter a battle from exploration mode" + "not being able to tell what the fuck just happened because the fps dropped")
What a fight's start and its first minutes were made of, measured with the fight probe (`playtest_perf.js --fight --fight2`, the
Clearing, the cloud: about 2.5x slower than his M1; counts are exact, ms are the cloud's):
- **The clip bakes.** A unit model's animation clips are retargeted ("baked") onto its own skeleton. The first body of a model
  baked ALL its eager clips in the frame it was built on (his own F3: 49-231 ms a model; the probe: 155 ms inside `activate`),
  and its 49 late spell verbs then baked for minutes on a chain of idle callbacks a model, each with a 400 ms deadline: in a
  page with no idle time every chain's deadline came up together (clusters of 3-8 bakes back to back every half second, in
  the middle of spells; 50 runs in the 23 s after a strike).
- **The plates.** 24 name plates painted and sent to the GPU in a fight's first frame; one 383x122 plate sent again 49 times
  in the 20 s of the second fight (its canvas was repainted each time the camera crossed a half step of zoom); every paint
  from a canvas the browser keeps on its GPU side (Firefox: a read-back before the upload).
- **The hit numbers.** Each damage number did two `getImageData` and about 25 `drawImage` on fresh GPU-side canvases.

What changed (three-renderer.js unless named):
- **THE CLIPS BAKED ONCE** (`_libBakeClips`, `_libStoreKey`): a baked clip belongs to its MODEL (`modelEntry._libClipStore` /
  `_libCtxStore`, keyed by the libraries + pose mode), not to the def that asked. A second def on the same model (a resident's,
  a unit's, a posed agent's) bakes only the clips it adds. Off: `window.EW_LIB_CLIPS_PER_BAKE`.
- **THE BAKE IN SLICES, EVERYWHERE A FRAME IS DRAWN** (`_libEagerPush` / `_libEagerPump`): the slices that ran only in the walk
  run in a fight too, and all the models in flight share ONE budget a frame (4 ms; 14 ms under a loading card, `_libHurryN`).
  "A frame is drawn" = one in the last second (`LIB_DRAWN_MS`; a quarter second read "no" exactly when frames were slow).
  The body stays hidden until its clips are on (THE MOVING REVEAL), as before. Off in a fight: `window.EW_LIB_FIGHT_WHOLE`;
  budget: `window.EW_LIB_EAGER_MS`.
- **THE LATE BAKES WAIT THEIR TURN** (`_libBakeDeferred`, `_libDQ`, `_libDeferPump`, `_libBusy`): ONE line for every model's late
  verbs. Idle time bakes them; a page with no idle time bakes ONE every 1.5 s; nothing bakes while an action plays or in the
  1.2 s after it (`_libBusy`, set where a one-shot model clip starts); a model that joins in a fight goes to the head. Old way:
  `window.EW_LIB_DEFER_CHAINS`.
- **THE CAST'S OWN VERB, NOW** (`_castChainWarm`): a cast or a basic attack bakes the first verb of its chain that the def names
  and the rig lacks, at its start (one clip), so the right clip plays the first time and never the chain's stand-in.
- **A LATE CLIP GOES TO ITS OWN DEF** (`_libBakeKey`, `_libMapFor`, `_libDeferTell`, `_libSameSlot`): a late clip was written
  into whichever bake was the model's last one, and a second def's bake replaced the model's listener list (the first def's late
  verbs then never reached its rigs). One listener list a model for its life; each listener is told the def.
- **THE CLIPS ARE ON BEFORE THE BOARD** (`preloadUnitModels(units, onProgress, { hurry })`; battle.js passes `hurry` for a match
  with a loading card): the loader makes the clips too before it says done, a model a task. Off: `window.EW_NO_PRELOAD_BAKE`.
- **THE PARTY IS READY BEFORE THE FIGHT** (`_hqPartyWarm`, the walk's frame, every 3 s): reads the profile's party record (a
  plain read, no scan), and for a member whose race / gender / look is new fetches that battle body and bakes its clips in the
  walk's slices, a member a pass. `_pwKeep` names those files to THE MEMORY BUDGET (`_mmRosterUrls`), which gave the party's
  bodies back between fights in any room over the budget (the city, always), so every fight read and baked them again.
  Off: `window.EW_NO_PARTY_WARM`.
- **ONLY THE WAITING UNIT IS REBUILT** (`_unitsModelLanded`, `_ew_pendUrl`): a model file landing rebuilt the whole roster; now
  only the units that were built waiting for that file (through `_rebuildUnitsPart`). Whole: `window.EW_LAND_WHOLE`.
- **THE PLATES KEEP THE FRAME** (`_pmTick`): at most 3 plates painted a frame (`PM_PAINTS_FRAME`; the acting and the aimed
  plate never wait, an unpainted plate goes before a repaint); a plate's sharper painting waits until the zoom has rested 220 ms
  on the new step (`PM_RES_REST_MS`). Off: `window.EW_PLATE_PAINT_ALL`.
- **PAINTED IN MEMORY**: the plates (`_pmPaint`), the hit numbers (`_buildFloatTextCanvas`, battle.js `_hitReadCtx` for
  `_hitReadSideEdge` / `_hitReadDress3D`) and the zodiac wheel's 16 pictures (`_zwCtx`) are drawn on canvases kept in memory
  (`willReadFrequently`): an upload is a plain copy, a read-back never waits for the GPU. Off: `window.EW_PLATE_GPU_CANVAS`,
  `window.EW_HIT_READ_GPU`.
- data.js: `_hqFieldTreeAt` built the room's tree list anew for every sample of every square of a field (30 ms of the frame a
  fight begins on, in a wood): kept in `_hqFieldTreeLists` until the trees change. `universalPassiveIds()` read every spell row
  for each unit of a launch: kept for the task, dropped by every spell edit (`_uniPassiveMemo`).
- ui.js **THE LOG SCROLLS WHEN IT GREW** (`renderLog`, `_logScrollDue`): every `render()` read the combat log's `scrollHeight`
  to pin it to its last line, lines added or not: a forced layout of the whole page each render. Now only when lines were
  drawn (a log that was hidden then is pinned on the first render it has a height). Old way: `window.EW_LOG_SCROLL_ALWAYS`.
- **Measured** (the cloud, WebGPU on a software GPU; a canvas copy to the GPU is slow there the way Firefox's read-back is, so
  the picture times fall further than they will on a real GPU; read the direction and the counts):
  · the fight probe, the Clearing, first fight: clip bake time inside `activate` 193 → 45 ms; `_libBakeClips` over the 20 s of
    the fight 349 → 108 ms. Second fight: 122 → 25 ms, the 49 re-uploads of one plate → 0.
  · the spell probe, 27 actions fired twice in both builds (`perf_sp5` → `perf_sp8`): time in long tasks (over 50 ms) 111.8 s →
    29.8 s; on the 13 repeat casts 52.6 s → 9.1 s; picture uploads 79.0 s → 12.2 s for the same count (724 → 762); the middle
    action's p95 frame 616 → 120 ms, its worst frame 815 → 277 ms. A repeat Transform: p95 630 → 36 ms, no long task.
    THE ROSTER STANDS' check after every action: equal, 62 of 62. ERRORS [].
  · the counters after that run: 614 clips made, 462 of them in 89 sliced frames under the loading card (worst slice 26 ms on
    the cloud), 146 late verbs baked one at a time, 60 times the line was held behind an action, 9 verbs baked at their cast.
- **Read the counters**: `ThreeRenderer.libStats()` = `store` (clips made / handed back), `eager` (slots, frames, ms, worst
  slice), `late` (idle, forced, held behind an action, `now` = baked at a cast's start, waiting), `party`, `plates.waited`.
- **Found, not done** (the next pieces): a fight's start still runs in one frame `_hqEncounterStart` (`_msConfirm` + the field's
  build: 110-160 ms on the cloud) with three whole redraws of the log and `_metaFitUnderBars` (hud: a layout read after every
  render of the match pill, three in a 20 s fight); THE STILL TORCH's caster list is read off the whole scene when a fight joins or leaves
  (`_hqHeroGate`, `G.xs !== XS`), and its near-list check is about 5 ms a frame on the cloud in a fight beside a lamp; a fight's first frames make about 690 new draw records (440 the room's: 316 in the lamp's
  shadow pass under the fight's camera, 108 in the scene pass) with their 1,200 bind groups and buffers; a plate whose size in
  px changes makes a new canvas and texture (12 in a 20 s fight); an enemy model that no resident wears is given back by the
  memory budget between fights and read again at the next.

## THE PLATE PAINTS WHAT CHANGED + THE BOARD IN ONE PIECE (2026-12-04, the steady 60 thread, pieces 5 and 6; mondo: "Some spells are still laggy, especially combos and entropy strikes" + "im fucking tired of getting like 45 fps")
What a REPEAT cast still made new after piece 4, read off the spell probe (27 actions fired twice, the cloud, WebGPU): about 9 in 10
of the pictures a cast sends to the GPU were NAME PLATES, not effects. 324 times in that run a plate made a new canvas and a new
texture and threw the old ones away, because its size in px had changed (the far card and the full plate swap at every camera
push; a plate's box moves a px or two with its HP number); about 500 more times a plate was painted and sent although nothing
it shows had changed (a write of the same text or class is still a DOM note). The only real per-cast effect copies were a
texture clone at every hit spark (never disposed: a leak) and one at every crescent slash.

What changed (three-renderer.js `_pmPaint` unless named):
- **(1) THE SAME DOM**: a plate marked dirty whose markup is letter for letter what it was last painted from, at the same
  resolution, with no animation running, is not read, painted or sent. What a plate's look hangs on outside its own markup
  bumps `_pmEpoch` (attributes of `<html>` / `<body>`, anything in `<head>`, the window's size: `_pmEpObs`) or forces the paint
  (`_pmDirtyAll` → `pm.force`: a UI Maker sheet, a font or a picture that landed). A class taken off and put back in one go
  (a restarted animation, the same markup) still paints: the skip asks `getAnimations` first.
- **(2) THE SAME PAINTING**: `_pmCollect` copies what the paint reads off the live styles once (`PM_DRAW_PROPS`; `n.cs` is the
  copy, `_pmDraw` reads only it) and that copy's text, with the boxes and the texts, is the painting's signature. A plate whose
  signature is the one its canvas already shows is not painted or sent. A piece whose opacity is 0 is one mark, whatever is
  inside it. A NEW style read in `_pmDraw` must be added to `PM_DRAW_PROPS`, or the signature will not see it change.
- **(3) THE PAINTINGS KEPT** (`_pmPoolTake` / `_pmPoolPut`, `PM_POOL` 3 a plate, `PM_POOL_PX`): a plate keeps its canvases and
  textures by size. A size met again takes them back: no new texture, and when that canvas already shows this signature, no
  paint and no upload, only the sprite's sheet is swapped.
- **(4) THE SHEET COMES IN STEPS** (`PM_STEP_W` 32, `PM_STEP_H` 16): the canvas is cut in steps and the plate painted in its top
  left corner; the sprite is the sheet's size, so the painted part stands where it stood. A box that moves by a px is the
  same canvas and texture.
- A plate skipped unread takes no place in the 3-paints-a-frame count (`_pmPaint` returns 0).
- **THE HIT SPARKS ARE KEPT** (`startHitEffect`, `_hitFxFree`, `_hitFxDone`, `HIT_FX_KEEP` 10 a sheet): a finished spark (mesh,
  material, its copy of the sheet) waits for the next hit on that sheet; one shared unit plane, sized by `mesh.scale`. Before,
  every hit cloned the sheet's texture and nothing disposed the clone.
- **THE SLASH'S COPY IS KEPT** (three-vfx-effects.js `_sigCrescentSlash3D`, `_sigSmearFree`, 8): the smear's texture copy goes
  back to a free list when its material is disposed.
- Switches: `window.EW_PLATE_PAINT_ALWAYS` (every marked plate read, painted, sent; a new size a new canvas and texture),
  `EW_PLATE_EXACT_SIZE`, `EW_HIT_FX_NEW`, `EW_SLASH_TEX_NEW`. Counters: `ThreeRenderer.libStats().plates`
  (`paints, sameDom, sameSig, fresh, pooled, swaps, epoch`) and `.hitFx` (`made, reused`). Viewer-local (RULE #2: each seat
  paints its own plates and sparks; nothing on `state`).
- **Measured** (the cloud, WebGPU, a ROOM fight, 31 actions fired twice, the canvases sent the way his Firefox sends them (see
  below); the same build with the four switches set = before): plate paints 1,504 → 601 (436-519 marks skipped unread, 259-275
  read and found the same painting); plates made new 575 → 350 (what is left is the probe's own roster rebuild after each
  action); pictures sent in the 27 compared actions 792 → 474, on the 13 repeat casts 332 → 177; the plate tick's JS 2,428 →
  1,554 ms (`_pmPaint` 982 → 720, the read of the canvas 1,813 → 1,230 ms); hit sparks made 32 → 5 (27 reused); garbage
  collector 2,824 → 2,068 ms. The run's whole busy time did not move (45.5 s both): the plates were 5 % of it. ERRORS [].
  Pictures of the plates, the HP bars, the hit numbers and the blood as drawn on WebGPU were looked at.
- **THE CLOUD SENT ITS CANVASES THE SLOW WAY (found here, and it bent every picture time measured before it)**: on Firefox a
  canvas goes to the GPU as bytes (THE SOFT CANVASES, 11-22: `getImageData` + `writeTexture`, 0.17 ms each on his F3). The
  cloud's Chromium sent it with `copyExternalImageToTexture`, which waits for the software GPU: 12-15 s of a 55 s spell run
  was that wait, a cost his machine does not have, and piece 4's "picture uploads 79.0 s → 12.2 s" was mostly that wait
  moving, not a gain on his machine (its clips, late verbs, party warm and paint rate are real). playtest_perf.js now sets
  `window.EW_SOFT_CANVAS` (his path; `--gpucanvas` = Chromium's own). Compare only runs made the same way.

**THE BOARD IN ONE PIECE (piece 6)**, what a standing fight DRAWS (the probe's new `--draws`: every draw of a standing frame by
pass and by piece):
- A fight on a VOXEL board (a room's survey failed, a clash stage, an editor map, a `· voxel` row; a room fight has no tile
  columns) drew 4,860 single pieces a frame on the 8 x 8 Training Room board, 4,608 of them the board itself: every one of the
  64 columns as 6 runs x 6 faces, in the picture and again in the sun's shadow. THE MERGED TERRAIN (§4.1,
  `_rebuildMergedTerrain`, one mesh a look) had been OFF on every forged board, for two reasons:
  · (a) `_tileMergeWhy` (was `_tileMergeable`) refused any column with lava in it, and every forged map's bed starts with
    lava (data.js `MF_DELTA_STRATA`, the map forge's `strata`): so every column of every board. Only a lava tile that IS one
    mesh pulses (`_updateLavaEmissive` writes `root.material`); a column is a Group and never did. Now only the single-mesh
    lava tile stays out.
  · (b) the bed's lava run wore the liquid's moving top face (`buildFluidBoxMaterials`: its own shader), although that face is
    buried under the next run. A buried liquid run now wears its side look on top (`rebuildTerrain`, THE BURIED LIQUID'S TOP
    IS PLAIN). The top of an OPEN liquid (air or another liquid over it) is as it was.
  · `_mergeBucketKey` tells two glow strengths apart (lava built by day and by night are two looks).
- `ThreeRenderer.terrainMergeStats()` = `{ wanted, on, tiles, folded, pieces, out: { reason: count }, sample, fog, fogGrid }`:
  why each column that did not fold stayed out, with one such column's runs and looks. Read it first when a board draws
  thousands of pieces. The probe prints it as THE BOARD under `--draws`.
- Switches: `window.EW_TERRAIN_LAVA_UNMERGED` ((a) and (b) as before), `EW_DISABLE_TERRAIN_MERGE` (the old one: no merge).
- What still keeps a column out, by design: a cliff (it rises over a neighbour by more than one step: the occlusion fade
  fades it alone), a canopy, an open liquid tile, THE RISE's climbing columns, a tile in a fade; and the WHOLE merge under fog
  of war with the fog GRID on (`_terrainBatchWanted`; the grid is off by default since 10-07, so his fogged fights fold).
- **Measured** (the cloud, WebGPU, the 8 x 8 Training Room voxel board, standing): single draws a frame 4,860 → 235 (the board
  4,608 → 12: 6 merged pieces, in the picture and in the shadow); the standing frame's JS, middle, 45-55 → 16.5 ms. A ROOM
  fight (the usual arena) draws 213 singles a frame at 25.4 ms JS on the cloud. Before and after pictures on WebGPU: the same
  board. ERRORS [].
- **A SPELL RUN IS A ROOM FIGHT OR A VOXEL FIGHT** (the probe's lesson): `_msConfirm` waits for the arena's room survey; the
  probe started the match 2.5 s later whatever it said, so about every second run fought on the baked voxel board and the
  rest in the room, and two such runs do not compare. The probe now waits for the arena (`arena room ready|failed|none`);
  `--voxel` asks for the voxel board. PLAYTEST_NOTES.md "THE PERF PROBE".
- **Found, not done** (a room fight's frame during spells, the same run, shares of its 44 s of busy JS; the next piece):
  the HUD measuring itself every frame: `_wmMenuRects` 4.5 % (asked twice a frame, by the Nexus counter and by the plates,
  each a forced layout), hud.js `tick` 4.7 % (`_subDodge`, `_backChipDodge`, `querySelector` every frame), `_cvFrame` 2.5 %
  (the unit card's 3D viewer: its own renderer, a `clientWidth` read and two renders a frame); the fight's whole room placed
  again every frame (`sc.updateMatrixWorld` 6.4 %: THE FREEZE is not for the battle's room); the outline mask pass 5.5 %; the
  action camera's occlusion rays 3.4 %; `_ewScCheck` 2.9 % (THE PROOF builds each new look a second time in a timer 400 ms
  after its first build: in the middle of a spell; his F3 named it "slowest timers: 4x _ewScCheck", 16-17 ms each); three's
  `needsRefresh` on every classic draw 6 %; the Entropy Strike's panes 12 %; first-time shader builds 7 %. A multi-part unit
  (the Civic) is 62 + 36 + 36 draws; 27-37 sprites, sanctuaryWalls 20, spawnZoneOverlays 16 a frame.

## THE PAGE IS ASKED ONCE + THE FIGHT'S ROOM STANDS (2026-12-04, the steady 60 thread, piece 7; mondo: "im fucking tired of getting like 45 fps and then the game randomly dipping to 12 fps" + "Some spells are still laggy")
What every frame of a room fight redid, read off the spell probe (WebGPU, the cloud, 17 actions fired twice): the page was laid
out 1.7 times and its styles worked out 4 times A FRAME, because a dozen places wrote to the page and then asked it a size
(`getBoundingClientRect`, `getClientRects`, `clientWidth`, `getComputedStyle`) in the same frame; THE RESTING HUD never rested
(1,301 frames measured, 27 skipped: the name plates, the perf lens, the clock and every colour fade woke it); the menu code
searched the whole page (11,360 elements in a battle: the hidden main menu and party builder are 9,873 of them) several times
a frame; THE FREEZE left the battle's own room out, so its 2,346 pieces were composed and multiplied every frame; THE PROOF
(the shader check of each new look) ran in a timer 400 ms after the look was first drawn, in the middle of the spell.

What changed:
- **THE PAGE IS ASKED ONCE** (three-renderer.js `_pbxSync`, `_wmMenuRects`, `_pmGate`, `_updateTowerCubes`, `_ewFrameNo`): the
  canvas parent's size and place are kept (a ResizeObserver + resize / scroll / fullscreen mark them old; a 500 ms / 250 ms
  net re-reads) and every per-frame reader takes the kept box (the frame's resize check, the float text, the plates' scale,
  the plate painter, the Cube plates). The menu boxes are measured once a drawn frame (they were asked twice, 3 ms apart, so
  each ask laid the page out again). The plate painter's "is the overlay shown" answer is kept until the viewport's or the
  overlay's class or style changes (then read every frame for 1.2 s). A Cube plate's box is kept against the place the
  label pass WROTE for it (the px pair in its holder's `style.transform`, `_tpRe`: a string read, no layout), re-read every
  200 ms or when its HP changes. Two tries before that were wrong and the check caught both: a projection of the anchor by
  this frame's camera (the page shows the plate where LAST frame's label pass put it, and a shot's camera is posed after
  the Cube plates run: 233 of 1,120 frames over 24 px off on the cloud's slow frames), then the same against last frame's
  projection (47 of 981). `window.EW_TP_CHECK` fills `window.__ewTpCheck`: the kept box against the page's own, px off.
  A status badge's class and text are written only when they differ.
- **THE HUD RESTS THROUGH A SPELL** (hud.js `HUD_CHURN`, `HUD_STILL_PROPS`, `_hudDoc`): what changes every frame and moves no
  menu (the 3D name plates and their mirror, the board stage, the float text, the perf lens, the clocks, the cinema grade,
  the old 2D panels that are hidden in a battle) no longer wakes the HUD's measure loop, and a transition of a property that
  moves no box (a colour, an opacity, a shadow, a filter) does not either. The menu code asks its lists of `#reactHudRoot`
  (557 elements), not of the whole page (`window._ewHudDoc()`; the whole page while a UI Maker sheet is on). The match plate's
  fit under the bars runs when what it shows changed (and on a size change of the plate or the scoreboard), not after every
  render.
- **THE PROOF WAITS ITS TURN** (`_ewScArm`, `_ewScCheck`): the check of a new look waits for the action on screen to end
  (`_libBusyUntil`, the same gate as the late verbs) and runs in the page's idle time, one build at least a call.
- **THE UNIT CARD'S PORTRAIT AT HALF RATE IN AN ACTION** (`_cvFrame`): the card's own 3D viewer draws every other frame while a
  cast or a strike is on screen; its host's size is kept, not asked every frame.
- **THE SPHERES IN SLICES** (`_occFieldRefresh`): the occlusion's bounding spheres are re-measured 40 roots a call, round
  robin, not all of them in one frame every 2 s; in a shot the blocker set is worked out every other frame (and at once on a
  new shot).
- **THE FIGHT'S ROOM STANDS** (`_fbFreezeTick`, `_fbFz`, `_fbMoverWhy`, `_fbFreezeRelease`, `_fbFreezeStale`): 1.2 s after a
  room fight starts its room group is frozen the way a walked room is (THE FREEZE): inside the frame's one matrix walk only
  its movers are walked (a rig, a morph, points, an LOD, a flagged piece, on the holder or the piece in it), a holder
  something landed under, and the whole group once when it moves or its count changes. Nothing is marked out of its recording
  (`noOut`). THE SINK's props say so (`_fbFreezeStale`: the whole group is walked once and its sums taken again). What turns
  by itself (the Shasta slopes' campfire) is found by THE WATCH before the freeze: every piece is looked at three times, 0.4 s
  apart (its pose summed, its parts counted, `_fbCount`), and a piece that changed BOTH times with the same parts is a mover
  from the first frozen frame. A piece that changed once (set down, its ground dug) or whose parts changed (its model landed
  in it) is not one: the first frozen frame walks the whole room, so it stands right. (Two looks were not enough: the drawn
  WebGPU run on the Shasta slopes marked 373 of the 531 pieces as movers, all trees whose parts changed once in the watch;
  with three looks and the parts count the same run walks 1, the campfire, and the console line says "372 with new
  parts".) What starts
  to move later is found by the sweep, the whole list ten times a second (`FB_FZ_SWEEP_MS` 100; `[FREEZE] the fight's room:
  "<prop key>" at … started to move` in the console), and walked from then on. Summing every piece EVERY frame was tried and
  measured as dear as walking them (0.74 + 0.83 ms a frame on the cloud for 2,346 objects). Released when the battle ends or
  the room goes. This is the COPIED room (a VS CPU or PvP arena cut out of its site); a fight in the walked room (the story's
  fights) keeps the walk's own FREEZE.
- Switches: `window.EW_HUD_WAKE_ALL`, `EW_PAGE_ASK_LIVE`, `EW_SC_PROOF_NOW`, `EW_CV_EVERY_FRAME`, `EW_OCC_REFRESH_WHOLE`,
  `EW_OCC_EVERY_FRAME`, `EW_FIGHT_ROOM_WALKED` (each = as before). Counters: `ThreeRenderer.fightRoomStill()`,
  `ThreeRenderer.pageAsks()`, `ThreeRenderer.shaderCache().proofWaits`, `window._ewHudRest()`. All of it is viewer-local
  (RULE #2: each seat measures its own page and walks its own scene; nothing on `state`).
- **THE TREE COMES BACK** (`_bvhTree`): found by the second run. A shape that changed twice under its raycast tree was refused
  a tree FOR GOOD; a fight's room is still being laid when its first sight lines are cast, so in one run of two the room's
  28,000-triangle water sheet lost its tree in the first second and every ray of the fight walked all its triangles (the
  sight lines 43 -> 98 ms of a standing frame's JS). Now a changed shape is HELD: no new tree until its signature has stood
  still for 0.5 s (1, 2, 4, 8 s each time again). `ThreeRenderer.bvhWhy(true)` starts a tally, `bvhWhy()` reads it: every
  mesh a ray reached, by the path it took (the tree, small, held, no tree yet, shape not fit) and the triangles walked plain.
- **Measured** (the cloud, WebGPU, `--nodraw`, the same 19 actions before and after): busy JS 38.7 s -> 32.5 s. By name:
  the menu boxes (`_wmMenuRects`) 1,664 -> 81 ms, the HUD's `tick` 1,832 -> 629, the Cube plates 1,257 -> 1, the match plate's
  fit 431 -> 0, THE PROOF 958 -> 136, the card's portrait 872 -> 508, the matrix walk 1,356 -> 453 (the frozen room 90 of it:
  531 holders, 1 mover found late), the spheres 341 -> 137. The page-measuring calls over the same 12 actions: 2,079 ->
  1,197 ms. A standing fight frame's JS, middle: 26.0 -> 21.3 ms. Repeat casts, middle frame: Abyssal Pact 32.7 -> 27.5,
  Reality Fracture 36.0 -> 27.1, the unholy Entropy Strike 48.5 -> 38.3, Cryptid Vanish 39.0 -> 25.5 ms; their frames over
  33 ms: 19 -> 15, 25 -> 16, 27 -> 19, 16 -> 4. The roster check equal after every action, ERRORS [].
  The last checks on the final build: the Cube plate's kept box 0 px off the page's own over 979 frames (two moves, a combo,
  four Entropy Strikes); the Shasta slopes' room stands with 531 pieces and 1 walked (the campfire, seen by THE WATCH; the
  same in the undrawn and in the drawn run), the Training Room with 149 and 11; nothing started to move after the freeze in
  either. The WebGPU calls A FRAME on the Shasta
  slopes (`--gpucount`): a standing fight 191 `drawIndexed`, 219 `setBindGroup`, 127 `writeBuffer`, 15 passes; an Entropy
  Strike 540-640, 620-720, 350-450 (1.0-1.4 MB) and 20-22 passes.
- **Not done by this piece** (measured, still there): the page is still laid out 1.8 times a frame: the reads that are left
  each force one (battle.js `_ewFloatSafeRect` and `_menuFreeArea` and `_cineMaskLayer`, ui.js `_clogFit`, hud.js `onHit` and
  the footer's font fit; together 1.5 % of a spell's JS). The HUD still measures most frames of a spell (a real HUD change
  wakes it for 700 ms; wakes a frame: DOM 1.7 -> 1.0, transitions 2.4 -> 0.6). On the cloud's page THE PROOF never finds
  idle time (26 forced, one build each, 3 s apart; 8 held behind an action).
- **WHAT MONDO'S OWN PLAY SENT** (THE PERF BEACON's first rows, 12-04 19:09-19:15 UTC, Firefox 161, Mac 14 cores, WebGPU,
  3456 x 1812, the build before this piece): standing in Disaster City 50 FPS, JS 12.0 ms a frame, gap 20 ms, no dips ·
  riding the Highway to Hero Plaza 26 FPS, JS 26.5 ms, "scene: classic draws" 8.4 ms a frame, 21,699 re-records and 271
  shader builds in the minute, a 1.1 s frame, `_ewScCheck` the top timer of two dips · the city's first 55 s one dip at about
  10 FPS (matrix walk 11.6 s, ripples + wind + gate 5.3 s, static batch 4.5 s, 492 shader builds, 16,491 objects added) · a
  fight in the walked room (the subway platform): middle gap 16 ms, 49 FPS over the fight, the first Entropy Strike a 4.2 s
  dip with a 1,287 ms frame ("pane: classic draws" 767 ms, 10 shader builds, 1.8 s outside our JS), the second a 2.1 s dip
  at 24 FPS, one 412 ms frame with 23 ms of JS and one shader build (a new pipeline stalls Firefox outside JS), and 109,344
  GPU buffers freed in 44 s (the 48-a-frame cap reached on every frame; `window.EW_FREE_WHO = true` +
  `ThreeRenderer.freeWho()` tally frees by caller).
- **Open for the next piece (the Entropy Strike)**, read the same day:
  · A REPEAT strike asks the GPU for about 800-1,100 new buffers and as many bind groups on the probe (a combo 130-200, a
    walk 30), although the pane cameras are kept since 10-07. The probe's new lists say what they are: 447 new draw records
    (335 of them the MAIN pass's: the strike's own effect, 186 `MeshBasic` pieces, 109 sprites, 92 meshes; about 100 the
    panes'), and 826 buffers let go at its end, 407 uniform and 329 vertex, nearly all by three-vfx-effects.js
    `_sigDisposeGroup` (57 `PlaneGeometry`, 17 `TorusGeometry`, 60 `MeshBasicMaterial`, each made new by every strike and
    thrown away after it) and `_cleanup3D` (sprite materials).
  · mondo's second strike (the beacon's row 6, the walked subway platform): 33 frames in 2.1 s, JS 13.6 ms a frame, and
    28.5 ms a frame OUTSIDE the game's JS (`out` 942 ms; a standing fight frame there is 16 ms in all). The strike is held
    by the graphics side on his machine, not by the game's code. What is different in a strike's frame on that side: every
    pane draws the whole walked room the classic way (`_ew_paneRender`: no recordings, one draw call a piece a pane), each
    pane is a render pass of its own into the full-size atlas, the model mask runs a pane. Which of the three it is cannot
    be measured here (no Firefox, no Metal): the probe's spell mode now counts the WebGPU calls A FRAME (`--gpucount`:
    passes begun, submits, draws, bundles run, bind group sets, buffer writes), a standing frame against a strike's.
  · The 109,344 buffers freed in his 44 s of fight are most likely the room he LEFT (Disaster City's buffers, given back 48
    a frame, `_ewGpuFreeLater`): the cap is reached on every frame, which a backlog does and a fight's own churn does not
    (a probe strike lets go about 800 in all). Not measured (it needs a walk out of the city into a fight).

## THE PANES IN THE FRAME'S OWN PASS + THE WHEEL IN SIX DRAWS (2026-12-04, the steady 60 thread, piece 8; mondo: "Some spells are still laggy, especially combos and entropy strikes" + "the game completely freezing for a few moments")
His own play through THE PERF BEACON (row 6, a fight in the walked subway platform, before piece 7): the first Entropy
Strike a 4.2 s dip with a 1,287 ms frame, "pane: classic draws" 767 ms of it; a REPEAT strike 13.6 ms of game code a frame
and 28.5 ms a frame outside it (the graphics side). Both are the split screen (the strike's panes, the combo page, the
death and key close-ups are one rig, `_ssRenderFrame`).

What a split-screen frame did. Several panes drew each through ITS OWN camera into one big target (the atlas), outside the
post chain's scene pass; the chain then ran once over that picture. three keeps what it prepares per pass and per camera
object (a piece's draw record, its pipeline, a room group's recording), so for the panes it prepared the whole room a second
time, the slow way: no recordings (every piece of the room drawn one by one, in every pane, every frame: 970-1,026 single
draws a frame on the probe against 196 for a standing frame) and no late look (every new shader and pipeline built inside
the frame: the freeze at the first strike). On top of that the zodiac wheel in the sky was 221 objects, 196 of them
sprites with a material each: 79 single draws in every close-up view (316 a four-pane frame), and in every battle frame
that sees the sky.

What changed:
- **THE PANES IN THE FRAME'S OWN PASS** (three-post.js `_renderPanesInPass`, `_panesDrawInPass`, `_camPose`,
  `_camChainPose`; three-renderer.js `_ewGpuCompat`'s `_ew_paneMore` / `_ew_paneIn`): with two panes or more on the node
  renderer, the panes are drawn INSIDE the chain's own scene pass by the battle's OWN camera wearing each pane's pose in
  turn, each in its rect of the pass's target (the pass's one `renderer.render` is taken once and becomes one draw a
  pane). The same pass, camera object and scene as any battle frame: the recordings replay (about 780 a four-pane frame),
  nothing is built for a pane, and a new look (the strike's own effect) comes in the late way. The first pane clears the
  whole target and runs the frame's ticks (the node tick, the rig tick, the recordings' check, the shadow); the others draw
  with no clear and no ticks (`_ew_paneMore`; a colour background is taken off for them, it would clear). The room pieces'
  cull by camera is worked out again for each pane's pose (`_ewBun.cullF = -1` in the aim call). One pane (a death, the
  key) is as before (the battle's camera borrowed for the frame). If the pass ever does not ask for its scene, the frame
  after goes back to the atlas (`spPanesBad`, a console warning).
- **THE CHAIN'S DEPTH UNDER THE PANES**: the old picture's quad wrote no depth, so the chain (the AO, the ink, the dither,
  the sky's rays) read the far plane under every pixel. The pass's depth is cleared after the panes to give it the same.
  FOUND THE HARD WAY: the first build cleared it to the quad's own distance (4 units from the camera) and a close-up's
  grass came out twice as contrasty as the old way's (the chain took every pixel for a near one). The probe's `--paneraw`
  (the scene pass's own picture, read back before the chain) showed the scene draw equal in both ways and the chain's
  input the difference. A difference between the old and new split screen is in the scene draw OR in the chain: read the
  raw picture first.
- **THE PANES' ONE WALK** (`_ssRenderFrame`): a split-screen frame made none of a battle frame's preparations, so each of
  its draws (every pane, every pane's model mask) walked every matrix of the scene with three's own walk. Now one walk a
  frame as a battle frame's (THE FIGHT'S ROOM STANDS, the walked room's own still walk, `_fwWalk` for a walked fight), the
  scene's own auto walk off for the frame's draws; what a pane turns to its own eye (the billboards) is placed as it is
  turned (`_ssAimWalk`, `_aimBillboardsAt`). Off: `window.EW_BATTLE_MW_EVERY_RENDER`.
- **THE WHEEL IN SIX DRAWS** (`_zwOne`, `_zwQuads`, `_zwQuadAt` / `_zwQuadSize` / `_zwQuadCol`, `_zwLinks`, `_zwGlyphSheet`):
  the wheel's stars, their halos and the twelve seals are three meshes of quads (corners moved and coloured on the CPU each
  frame, the quads facing the wheel's centre as the sprites faced the camera from inside it), the constellation lines and
  their glow two meshes of ribbons, the seals one 4 x 3 sheet: 5 meshes + the rim + 12 haze sprites = 18 objects (221
  before), 5-6 draws a view (79). A sign's colour is written only when its glow changed. A node material multiplies the
  vertex colour's alpha in, so a star's fade is its corners' alpha. The old sprites: `window.EW_ZW_SPRITES = true` before
  the battle starts.
- **THE PANE'S OWN UNITS** (`_ssPaneOut`, `_ew_paneOut` bits on a unit's group, `renderer._ew_paneBit` / `_ew_paneCam`): each
  pane skips the units that stand outside its own view (a ball of 1.6 tiles or 1.25 heights round the body against the
  pane's frustum), in the pane's draw and in its model mask. A unit's pieces draw three times each (body, outline hull,
  x-ray twin: the sedan bot alone is 54 draws a view), so a unit out of a pane's view is the dear thing to draw there. On
  the probe's start line (four units a tile apart) it skips 1 unit-pane pair; a spread fight skips most. Off:
  `window.EW_PANE_ALL_UNITS`.
- Switches: `window.EW_PANES_ATLAS` (the old split screen, live), `EW_ZW_SPRITES`, `EW_PANE_ALL_UNITS`. Counters:
  `ThreePost.paneStats()` (frames, panes, draws, `inPass`), `ThreeRenderer.paneUnits()` (units skipped, the wheel's
  counts). `window.EW_LATE_WHY = []` (+ `EW_LATE_WHY_ALL` for every skinned draw) logs why THE LATE LOOK held or built a
  piece: `[why, piece, material, key parts, context id, frame]`. `window.EW_PANE_DBG = true` is filled with the panes'
  eyes and each unit's bits on the next split-screen frame. All of it is viewer-local (RULE #2: each seat draws its own
  panes; nothing on `state`, nothing relayed).
- **A DRAWN CLOUD RUN HIDES THE BODIES OF A FRESH FIGHT.** THE LATE LOOK builds about one new look a frame and a drawn frame
  on the software GPU takes 3-4 s, so a fight's unit bodies come in over two to three minutes there, in a standing frame
  too. The first pane pictures showed plates and no bodies and looked like a fault of the panes; piece 7's own proof
  picture has none either. Take no comparison picture before the late look has held nothing back for 12 s: the probe's
  `--panewarm=<max secs>`. An undrawn run (`--nodraw`) does not show this (a build lands at once).
- **Measured** (the cloud, WebGPU, the Shasta slopes arena; "old" = the same build with `EW_PANES_ATLAS`, `EW_ZW_SPRITES`,
  `EW_PANE_ALL_UNITS` on):
  · A STANDING fight frame (undrawn): 197 -> 80 single draws, 225 -> 116 bind group sets, 146 -> 102 buffer writes a frame;
    the wheel's sprites were 117 of its draws.
  · The four-pane split screen held by hand, drawn (`--panes=4 --panewarm`, three runs): its FIRST frame the old way asks for
    10-14 shader modules and 9-11 pipelines inside the frame, worst frame 1,126 / 1,233 / 1,528 ms; the new way asks for
    none (two runs) or 4 modules built the late way (one run), worst frame 98 / 142 / 304 ms. A repeat hold: single draws a
    frame 701 -> 594 (the run with the sedan bot) and 383 -> 268, with 515-780 recordings replayed; frame JS middle
    66 -> 29 ms in the last run.
  · The same in a WALKED room's fight (the Fairy Forest clearing, two units, undrawn): first hold 8 shader modules + 13
    pipelines + 1,590 buffers + 2,348 bind groups -> 0 + 0 + 57 + 114; single draws a frame 1,669 -> 945 with 192
    recordings replayed; frame JS middle 130 -> 87 ms.
  · Real actions through the engine, each twice, undrawn, the calls A FRAME averaged over the whole action (`--gpucount`):
    Entropy Strike human 523-561 -> 260 draws, 594-642 -> 311-314 bind group sets, 375-404 -> 221-223 buffer writes; frame
    JS middle 51.8 -> 38.6 (first) and 63.6 -> 36.5 ms (repeat), worst frame 182 -> 109 and 116 -> 74 ms; buffers made
    1,003 -> 577 and 829 -> 530. Entropy Strike unholy 554-557 -> 259 draws; repeat frame JS 37.3 -> 30.4 ms. The combos
    (Abyssal Pact, Reality Fracture): 251-294 -> 172-188 draws a frame; repeat frame JS 25.9 -> 20.5 and 27.5 -> 19.1 ms;
    the first combo of a fight 37 shader modules + 32 pipelines and a 778 ms frame -> 14 modules + 11 pipelines (all late)
    and a 92 ms worst frame. ERRORS [] in every run.
  · THE PICTURE: the new split screen against the old, drawn on WebGPU after the warm-up, same hold number: mean and
    spread of brightness equal within 1 % in four regions, both in the scene pass's own picture and after the screen
    effects (`/mnt/project-files/steady-60/piece8-split-screen-new-webgpu.png` and `…-old-webgpu.png`). What differs
    between two holds is what moves on its own (the ring under the unit whose turn it is pulses, the Cube turns).
- **Found, not done** (the next cuts of a strike):
  · THE STRIKE'S OWN EFFECT IS MADE NEW EVERY STRIKE: 260 new draw records (174 flat meshes, 62 sprites) and 530-870
    GPU buffers + 460-560 bind groups made, about 25 buffers made and 25 destroyed A FRAME through the action
    (three-vfx-effects.js `_sigDisposeGroup` frees 57 planes, 17 toruses and 60 materials a strike). Kept meshes would
    make none.
  · THE UNHOLY STRIKE RE-RECORDS THE ROOM: 23 recordings re-recorded a frame through the whole action
    (`createRenderBundleEncoder` 23-24 a frame, old way and new), the human strike none. Not looked into.
  · A unit's pieces draw three times (body, outline hull, x-ray twin); the sedan bot is 54 draws a view. The plates are
    repainted about 40 times in a strike (`_pmPaint`, 160 x 176 canvases).
  · In the walked room's fight a pane still draws 370 of the room's pieces one by one (the walked room keeps most of its
    pieces out of recordings); a horizontal close-up sees to the room's edge.

## THE MOVERS AT REST + THE COLLIDERS' OWN THREAD + THE JUNCTION'S OWN RECORDING (2026-12-04, the steady 60 thread, piece 9; mondo: "im fucking tired of getting like 45 fps and then the game randomly dipping to 12 fps")
Read off his own play first (THE PERF BEACON, rows 10-16, walking Disaster City on Firefox / WebGPU: 35.7-47.2 FPS, 16.7-20.5 ms
of JS a frame; the matrix walk 3.5-4.9 ms of it, classic draws 2.1-3.0, the dips name `_mcPump` timers), then off the cloud's walk
profile at Downtown (`--at=-45,60`, 94.6 ms of JS a frame there). What a walked city frame redid:
- **THE FORCE IS NO TELL** (`_hqInstGroupMW`): three's `Object3D.updateMatrix()` sets `matrixWorldNeedsUpdate` on every call, so
  three's walk hands `force = true` down from every parent that composes its own matrix, every frame. The instance group read
  `force` as "the group moved" and composed and multiplied all 448 cells / 1,797 batches every frame (2.4 ms a frame in the
  cloud). It now goes by its own matrix's sum only. Old rule: `window.EW_HQ_INST_MW_FORCE`.
- **THE MOVERS AT REST** (`_hqFzUMW`, `_hqChunkTick`; the comment in `_hqFzUMW` is the rule): THE FREEZE walked every "mover"
  (a piece that MAY move) whole, every frame, moving or not: 1,600 pieces a frame Downtown (135 traffic junctions of 1,402
  objects, 646 kickable props and the discs under them, 100 dungeon pieces, 46 cars), hidden ones too. Now a hidden mover is
  not looked at and is walked whole the frame it shows again; a shown one is asked for its pose (`_hqStillSum`, no matrix
  composed) and walked only on a frame the pose differs; one that moved three frames running is walked unasked for thirty
  frames. A frozen chunk off the camera is not called, and the frame it comes back only its movers are walked (it used to be
  walked whole: `F.back`, not `F.stale`). The fight's room freeze (piece 7) runs the same code. Old rule:
  `window.EW_FZ_MOVERS_ALWAYS` (live). The lens line "Freeze" prints "N walked, N movers at rest, N hidden".
- **THE JUNCTION'S OWN RECORDING** (`_hqSignalChunk`, `_ewBunTargets`, `_ewBunWalkTop`, the projection wrapper's out branch): a
  junction's masts and heads were drawn one by one outside every recording (93 of the 258 single draws of the scene pass
  Downtown: "flag _ew_hqSignal"). Each junction's group (`_ew_bunOwn`, listed in `H.sigGroups`; the bus stop signs use the same
  function) is now a recording of its own; a colour change is a VALUE change of its lamp materials (`_ewBunMat` hashes
  `color`), which re-records that junction alone. The glow sprites stay outside it (`_ew_bunOut`). An out piece that is itself
  a recording goes through the wrapper's own bundle branch (it was handed to three's stock walk, which would have recorded it
  with culling on). Old way: `window.EW_BUN_NO_SIGNALS`.
- **THE COLLIDERS' OWN THREAD** (`_mcBuild` = `_mcPlain` + `_mcCore`, `_mcWorker`, `_mcSend`, `_mcWBack`, `_mcWorkerOff`,
  `_mcCheck`): THE REAL COLLISION + THE SOLID LOOK built every collider on the main thread in `_mcPump` timers, 6 ms a turn:
  10.2 ms of every frame while walking Downtown, and the timers his dips named. The builder is now two parts: `_mcPlain`
  (main thread) reads the footprint and hands over plain arrays (positions, indices, a matrix a mesh), `_mcCore` is the old
  builder unchanged but for reading those arrays (it names nothing outside itself: its own text is the worker's code). Up to
  `HQ_MC.fly` (2) jobs are in flight, a model's first, then the building nearest the walker; the answer's arrays are
  transferred, not copied. `_mcLookNow` (an arrival, a door gun's door) still builds here, whole, and takes a job back from
  the worker if it has it. A worker that fails is given up once (`[MC] the collider thread is off`) and the timers build as
  before. `ThreeRenderer.hq.dev.mcThread()` = sent / back / built here / dropped / worker ms; `mcCheck(n)` builds n standing
  looks both ways and compares every number. Old way: `window.EW_MC_MAIN_THREAD` (live).
- The probe: `--evalend=<js | @file.js>` (an expression read at the end of a walk run, a promise is awaited, printed as
  `END <label> <json>`), `--shotend=<png>` (the page's picture at the end of a walk run). `ThreeRenderer.hq.dev.bundleBook()`
  = why the shell's book was re-laid (count / hold / dirty / age).
- **Measured** (the cloud, WebGPU, walking Downtown undrawn with the lens open, the models named a to c only; before -> after):
  · JS a frame 94.6 -> 71.4 ms. The collider builder's timers 10.2 -> 0 ms a frame (1,209 colliders built on the thread in
    20.4 s of its own time, the longest 4.6 s; 7 built here by `_mcLookNow`). Garbage collection 6.9 -> 2.7 ms a frame.
  · The matrix walk 7.3 -> 4.0 ms a frame (the instance group 2.40 -> 0.20, `_hqFzUMW` 3.59 -> 1.96). The lens: "1601 walked"
    -> "28 walked, 378 movers at rest, 535 hidden".
  · Draw calls 318 -> 241 a frame (`drawIndexed` 313.9 -> 214.8); the junctions' single draws 93 -> 9 (the glows).
  · `mcCheck`: 40 of 40 colliders identical to the last number (54,424 triangles) Downtown, 20 of 20 in Nowhere's town (239
    built on the thread there, none here). ERRORS [] in every run.
  · THE PICTURE: a junction on the Badlands Highway (`site_ow_r9`), drawn on WebGPU, the new way against `EW_BUN_NO_SIGNALS`:
    the junction's crop differs by 0.005 of 255 on average (`/mnt/project-files/steady-60/piece9-junction-new-webgpu.png` and
    `…-old-webgpu.png`). Its colour changes, counted undrawn over 75 s: 6 changes and 6 re-records
    a junction, each on screen at most 3 frames after the lamps changed.
- **Found, not done** (the walked city frame after this piece, the cloud, of 71 ms):
  · THE PROJECTION WALKS: three visits 9,400 objects a pass, twice a frame (the picture, the sun's shadow): 12.6 ms
    (`_projectObject` 7.9 ms of its own). 6,150 of the visits are holders under the prop group that draw nothing themselves
    (in the probe 2,850 are empty because only the models named a to c load; his machine has fewer). A kept list of what can
    draw would cut both passes.
  · THE SUN'S SHADOW PASS: 10.5 ms (its projection 5.9, its recordings 3.1, single draws 0.9).
  · The recordings' check 4.5 ms (the shell alone 1.4: 5,677 of its 15,189 children are on its live list).
  · `_hqStillSum` over the movers at rest 1.0 ms; the world tick 2.5 (every door and counter each frame, `_hqFindTarget`
    over doors, counters, people, seats and finds, the traffic 0.8); the walker's `_hqNavGridAt` 1.1; the open lens's own
    census 3.4 (not there with F3 closed).
  · The cloud's memory: the shell group is 14.3 GB and the whole city no longer fits with the models named a to e (two runs
    killed). The run that fits is in PLAYTEST_NOTES.md "THE PERF PROBE".

## THE ROOM STANDS STILL FROM ITS FIRST FRAME + THE BIG ROOM IS MERGED UNDER ITS COVER (2026-12-05, the steady 60 thread, piece 10; mondo: "im fucking tired of getting like 45 fps and then the game randomly dipping to 12 fps" + "the game completely freezing for a few moments")
His own entry into Disaster City, read off THE PERF BEACON (row 9, Firefox / Mac / WebGPU, walking in through the subway door):
100 s at 5 to 8 FPS. The slow frames' JS, 61 s of one 79 s dip: the matrix walk 20.9 s, "scene: classic draws" 12.6 s, "sun
shadow: classic draws" 6.6 s, the static batch 4.4 s, and 10 s of timers, the slowest named `_hqSeatTimer`. Five causes, each
found again in the cloud profile of the load (`playtest_perf.js --loadprofile`):
1. THE FREEZE armed 8 s after the card dropped, so every frame of a load walked every matrix of the room, and once armed a
   count that changed (a model landed, a merge went live) walked its whole group again.
2. A WALK THROUGH A DOOR kept its blink whatever stood behind the door: the cover lifted when the files were in and the looks
   warm, and the static batch merged the city in the open room, 30,000 loose pieces drawn one by one in two passes meanwhile.
3. Under the card, from the moment the files were in, every frame drew the whole room again while the passes and the warm-up
   were still working on it.
4. The seat pass (what stands on a table is set down on it) filed every mesh of the room into a new grid and cast a ray for
   every tabletop after every model that landed: 1,342 tabletops and 38,652 meshes in the city, 0.7 to 1.1 s a run in the cloud.
5. The settle's cap counted from the settle's first tick: in a room whose warm-up takes longer than 30 s the card dropped the
   moment the warm-up ended, its looks still compiling and not one quiet frame counted.

What changed:
- **THE FREEZE FROM THE FIRST FRAME** (three-renderer.js `_hqFreezeTick`, `_hqFreezeWanted`, `_hqFzLate`): every group of the
  room is frozen the frame the room's record is made, under the card too (it was `watchMs` after READY). While the room loads
  and for `watchMs` after it is ready the late sweep runs FAST (the whole list every `HQ_FZ_FAST_MS` = 1 s, not every 12 s),
  so a piece the loaders move after it joined is seen within a second. The console says once what it holds:
  `[FREEZE] <room> frozen from its first frame: N groups, N still pieces, N movers, N placed once, N found moving late`.
  While it loads the list of groups is asked every 30th frame (770 groups in the city: 0.19 ms a frame asked every frame).
  Old rule: `window.EW_FZ_LATE` (set before the entry).
- **THE COUNT IS NO MOVE** (`_hqFzUMW`, `_hqStillAdded`): a frozen group whose child count changed walked ALL of it once. Now
  only the children it has not seen are walked (`fw.joined`, `fw.counts`), a piece hung on the group itself is counted by the
  add hook (`fz.addN`: a leave and a join in one frame kept the count equal), and a mover that left its group is dropped from
  the lists (it marked the group stale: a whole walk). Old rule: `window.EW_FZ_COUNT_WHOLE`.
- **THE SECOND STRIKE** (`_hqFzUMW`'s late sweep, `_hqFzMovedOnce`): a still piece the sweep finds moved ONCE is placed (its
  matrices, its sum, the recordings above it made again: a frozen group's recording does not hash matrices, so
  `_ew_bunFree`), not made a mover for the rest of the visit; found moved again within three sweeps it is a mover, as before.
  A load places hundreds of pieces after they joined (a model's fit, a seat): they were all movers for good.
  Old rule: `window.EW_FZ_ONE_STRIKE`.
- **THE BIG ROOM IS MERGED UNDER ITS COVER** (`_hqMergeFirst`, `_hqSettled`): on a walk through a door a room that is BIG (a
  chunked terrain room, `_hqChunkBig`, or `HQ_MERGE_FIRST_N` = 1,200 top pieces in its shell and props) waits for its first
  merge under the cover, as a card entry always did. A hallway keeps its blink (map.js turns a blink that lasts into the
  card by itself, `HQ_WALK_BLINK_MS`). Old rule: `window.EW_HQ_WALK_BLINK_ALL`.
- **NOTHING IS DRAWN WHILE THE ROOM SETTLES** (`_hqFrame`'s card hold, `H._cardHeld`, `HQ_CARD_HELD_SLICE_MS`): THE CARD HOLD
  (one draw a second while the files land) now lasts while the settle has work of its own (its step is 'files', 'props',
  'warm' or 'shaders'); every frame draws again for the settle's last step, the quiet frames it counts. A slow draw now
  waits 9x its own time (it was 3x: a quarter of a load was draws of a room nobody sees). While no frame is drawn the static
  batch and the warm-up take 60 ms a frame (24). The warm-up asks for a draw when it does not know its pass yet, and a page
  that went straight into a room hangs the pass note at that room's first frame (`_ewCtxHook`).
  Old rule: `window.EW_LOAD_DRAW_MERGING`.
- **THE SEAT GRID KEPT + THE SEAT PASS IN SLICES** (`_hqSeatKept`, `_hqSeatFileTree`, `_hqSeatCells`, `_hqSeatOne`,
  `_hqSeatTabletops`, `_hqSeatBusy`, `_hqSeatMoved`): the grid of what a tabletop can stand on is kept for the visit. A run
  files what joined since the last one (THE FRONT DESK; a desk that lost count reads the room once and files only what is not
  filed), and casts a ray only for the tabletops over a 4 m cell something was filed in or a seated piece moved in. A
  tabletop whose own model landed is asked by name where it stands NOW (the loader sets a wall piece by its model's depth),
  and a piece THE FREEZE's sweep finds moved after it was filed is filed again where it stands and what stands there asked
  again. A merged mesh is not filed (`hq_batch` / `hq_inst` answer no ray, their pieces do), so a merge that goes live asks
  nobody: that alone was a 0.85 to 1.1 s stop the moment the city's merge went live. A seated tabletop gets its matrices and
  its recordings at once (`_hqFzMovedOnce`), and what stands on it is asked again. A run stops after 6 ms (40 under the card)
  and hands the rest, lowest first, to the next run 50 ms (4) later; the card does not drop while a run is owed.
  The check: `ThreeRenderer.hq.dev.seatCheck()` = what the OLD whole pass would move now and why (what each grid stands the
  piece on); `seatCheck(true)` adds every tabletop's height (`ys`): two runs, old way and new, are compared by those.
  Old way: `window.EW_HQ_SEAT_GRID_NEW` (a new grid and every tabletop, each run); `EW_HQ_SEAT_WHOLE` still = no grid.
- **THE LOWER NEVER STANDS ON THE HIGHER** (`_hqSeatOne`): a tabletop took ANY surface within 0.3 m of its typed height,
  another tabletop's too. A pile of books (each typed a step above the one under it, all over one spot: `districts/U.js`
  `books`) stood on itself: the bottom book climbs onto the top of the one above, that one onto the bottom one, a book's
  thickness a run. The old pass ran once a model that landed and stopped where the load stopped (the city's old way ends
  with 16 books it would still move); the kept grid asks again what a seated piece moved and ran the piles to the 0.3 m
  limit, 25 cm in the air (found by comparing the two ways' `ys`). A tabletop now stands on another tabletop only when
  that one is typed LOWER: the author's order, one answer however many runs. Old rule: `window.EW_HQ_SEAT_ON_ANY`.
- **THE CAP IS NO CLOCK ON A ROOM THAT MOVES** (`_hqGateTick`, `_hqSettled`: `S.capAt`, `S.busyAt`): the settle's cap (30 s and
  300 frames) no longer drops the card on a 'props' or 'shaders' step that moved in the last 8 s (`HQ_SETTLE_MOVE_MS`: the
  merge's own counts, the seat's rays, a look that landed; a step that begins has moved), and gives the quiet check 3 s and
  45 frames after the settle's last work (`HQ_SETTLE_QUIET_MS`, `_FRAMES`). A step that stands still for 8 s is a stuck one
  and is dropped as before; the gate's own cap (75 s with no progress) stands over all of it.
  Old rule: `window.EW_HQ_SETTLE_CAP_OLD`.
- **THE COLD RECORDING WAITS FOR ITS OWN PIPELINE** (`_ewBunTick`, `_ew_bunWait`): a recording that left a piece out because its
  pipeline was still compiling was made again every frame until the pipeline stood. It keeps the pipelines it waits for and
  is made again when one of them stands or failed, or after 2 s. A piece left out for the frame's build budget records
  again the next frame, as before. Old rule: `window.EW_BUN_COLD_EVERY`.
- **THE LOAD IN THE BEACON** (`_perfBeaconLoad`): a window that holds a room's entry sends `load`: `landed` / `ready` (ms from
  the entry), `walk`, `cap` (which cap dropped the card, '' = none), `steps` (the settle's), `bat` (when the shell's and the
  props' first merge went live), `held` (frames the card held without a draw), `fz` (from the first frame, placed once, found
  late, groups), `seat` (runs, whole reads, ms, longest run), `mc` (colliders sent, built here, the thread's ms, its
  longest), `cold` (recordings made again, waits for a pipeline). Read it in `perf_beacons.body` after his next entry.
  `ThreeRenderer.hq.dev.loadStats()` = the same, live.
Measured (the cloud: Chromium on a software GPU, WebGPU, about 2.5x slower than his Mac; Disaster City entered at Downtown,
counts only, the models named a to c; an entry run is launched with `EW_PROBE_DRAW_LOAD=1`, PLAYTEST_NOTES.md), old way
(every switch above set) against new:
- CARD ENTRY, from the entry to the card's drop: 253.0 s -> 176.7 s. Files in at 128.8 -> 105.1 s; the first merge live
  (shell / props) at 206.6 / 212.6 -> 125.3 / 126.3 s. The old way's card is dropped by the settle's cap with 46 looks
  still compiling; the new one drops by itself (`cap: ''`).
  The load's own profile, `_hqFrame` 159.8 -> 78.2 s: draws 85.6 -> 25.5, the matrix walk 31.6 -> 6.4, the static batch
  15.7 -> 15.1, the gate (the warm-up) 12.8 -> 18.0 (it has the frames the draws had). Busy a frame of the load 205.0 ->
  116.1 ms. Recordings made again for a cold pipeline 8,872 -> 944.
- A WALK THROUGH A DOOR (his own entry; the probe's `--pre` sets `walk: true` on the entry): the old way lifts the cover at
  215.9 s with the city unmerged, the first merge live 14 to 18 s AFTER it (224.6 / 227.9 s) in the open room (undrawn in
  the cloud; drawn on his machine those are the 100 s at 5 to 8 FPS). The new way merges at 126.3 / 127.1 s under the cover
  and lifts it at 180.8 s, by itself. `_hqFrame` in the load 130.4 -> 86.2 s (draws 74.7 -> 31.6, the matrix walk
  22.2 -> 5.7).
- The freeze: armed from the first frame, 770 groups, 23,000 still pieces, 1,740 movers, 17 pieces placed once, 16 found
  moving late.
- The seat pass: 0.7 to 1.1 s a run -> 129 to 178 runs, 3.1 to 5.4 s in all, the longest 71 to 121 ms (under the card:
  40 ms of rays and a filing).
- The seat's result, every tabletop's height, old way against new: the cafeteria's 24 identical. The city's 1,342
  identical but for the book piles: the old way ends with 14 to 16 books it would still move, the new one with the piles at
  their typed heights and nothing to move but one wall keypad both ways leave 12 mm off (its model's depth moves it after
  its last ask; old).
- The 60 s after the drop: 52.6 to 59.9 ms of JS a frame new, 54.5 old: the standing frame is not this piece.
- A small room DRAWN on WebGPU (the cafeteria, 111 instanced batches, 24 tabletops), three runs each way: the new way's card
  drops by itself 145 to 150 s after the entry (once at the gate's cap, 207 s, before the stuck-step fix below) and the
  picture is whole every time. The old way's card is dropped by the gate's cap at 183 to 189 s with the looks still
  compiling, and for 85 s more the picture has no tables, no chairs and no clock (the instance pass's recording leaves
  them out until their pipelines stand; in one run the walker's body too, THE WHOLE BODY's gate). On the software GPU a
  look compiles for tens of seconds while every frame draws; on a real GPU the same thing is a second of pop-in. The
  table items stand at the same 24 heights both ways.
- A slip of this piece found by that run and fixed in it: the cap's "quiet check" clause was true on every tick of a
  'props' or 'shaders' step, so a step that stood still held the card until the gate's 75 s. A stuck step is now dropped
  8 s after its last move, as written above.
- ERRORS [] in every run.

Found, not done:
- The walked city frame after the cover: `_ngRender` is 26.6 of `_hqFrame`'s 41 ms in the cloud (projection walks, the
  sun's pass, the recordings' check, the classic draws: piece 9's list). The next piece.
- Draws under the card are still 25 to 32 s of the cloud's load: 44 draws of the unmerged city at 0.7 s each, kept for
  the warm-up's pass and the quiet check. A warm-up that learns its pass from one small draw would save most of them.
- The static batch is 15 s of the load: `_hqStackPrep` 6.3 s (the sheet stack) and `_hqBatchBuild` 6.7 s.
- The gate's cap (75 s with no progress) does not count a look that lands as progress: a room whose looks take longer
  than that to compile (the cloud's software GPU in a drawn room: 40 s a round) is dropped with them still compiling.
- The wall keypad that seats on an arch 25 cm under its typed height (`psx_keypad_1`, a wall piece that is asked as a
  tabletop).
- His own entry: the beacon's `load` (rows above id 16) after his next walk into the city.

## THE VALUES IN ONE BUFFER + THE HIDDEN GROUP KEEPS ITS RECORDING (2026-12-05, the steady 60 thread, piece 11; mondo: "Some spells are still laggy, especially combos and entropy strikes ... not being able to tell what the fuck just happened because the fps dropped")
His own second strike of a fight, read off THE PERF BEACON before piece 8 (row 6): 13.6 ms of the game's JS a frame and
28.5 ms a frame OUTSIDE it. The cloud cannot time that outside part (a software GPU in the page's own process), so this
piece counted what the page asks of the browser's GPU side A FRAME (`playtest_perf.js --spells=strikes --gpucount`, the
Shasta slopes arena, WebGPU): Firefox pays for each ask in its GPU process (a message, and for a buffer write a staging
buffer made there).
1. THE SENDS. A standing fight frame made 97 to 127 buffer writes (`queue.writeBuffer`), an Entropy Strike's frame 242 to
   347, and about 260 of a strike's were ONE PIECE'S OWN VALUES each (its place, colour, opacity: 80 to 270 bytes). three
   gives every drawn piece, in every pass, GPU buffers of its own for those values and sends each one by itself; a plain
   value buffer (an array a shader reads, 1.5 to 3.7 KB) was sent again on every pass, 3 to 5 times a frame, unchanged.
   A strike's effect is made of new pieces, so the same frame made 19 to 31 GPU buffers, destroyed 18 to 29 and made 17
   to 25 bind groups (722 to 932 buffers let go a strike).
2. THE ROOM RECORDED AGAIN AT THE HIT. A strike's void hides the whole room for its shot (`cineVoidEnter`: the world's
   holder goes `visible = false`). The recordings' check RELEASED every hidden group, so the frame the room came back
   (the blow lands) every group in view was marked anew and recorded again for the picture's camera and for the sun's:
   270 groups a strike, about 500 recordings in the frames right after the void, 17 to 18 a frame averaged over the whole
   action. Found with a `version` setter trap on the groups (the probe's `--pre`), which named the tick's first-marking
   line, then a trap on `isBundleGroup` that named the release and the hidden holder (`horizonScenery`, by
   `cineVoidEnter`). Piece 8's note "THE UNHOLY STRIKE RE-RECORDS THE ROOM, not looked into" was this.
3. A fade in a walked room's fight (`_fwCut` / `_fwUncut`) changed a few hundred entries of a merged square's index and
   sent the whole index again.

**What changed** (three-renderer.js):
- **THE VALUES IN ONE BUFFER** (`_ewGpuUboSlab`, `_ewUboAlloc`, `_ewUboFlush`, `_ewUboFrame`): every piece's value buffer
  is a SLOT in a few big GPU buffers (slabs of 1 MB, slots of the device's uniform alignment, 256 bytes). A bind group
  names the slab with the slot's offset and size (the game's wrap of `device.createBindGroup`). A value update is written
  into the page's own copy of the slab AND ONLY IF IT DIFFERS from what the copy holds; right before each `queue.submit`
  the changed pages (1 KB) of each slab go to the GPU as a few runs (runs join over 16 clean pages: a call costs more
  than 16 KB copied). The GPU holds at every submit exactly what it held the old way: a `writeBuffer` issued before a
  submit is in the buffer when that submit runs, both ways. A new piece takes a slot (no `createBuffer`), a freed one
  gives it back at the next frame's start (no `destroy`, no late free), a slot met again is zeroed first (a new GPU buffer
  is zeros). A buffer over 16 KB or not made of 4-byte words keeps its own GPU buffer (none met: `raw` 0). A recording
  that still names a freed slot reads another piece's values for the frames until it is made again; the old way that was
  a destroyed buffer and a refused pass. Old way: `window.EW_NO_UBO_SLAB = true` or `?ew_ubo=own` (before the renderer
  is made). Counters: `ThreeRenderer.uboStats()` (`slabs`, `live`, `made`, `reuse`, `raw`, `upd`, `same`, `writes`, `kb`,
  `flushes`, and `gq`: every `writeBuffer`, KB, `submit` and `createBuffer` of the page, counted both ways).
- **THE HIDDEN GROUP KEEPS ITS RECORDING** (`_ewBunTick`): a group that is only HIDDEN (itself or a holder above it, still
  in the scene) stays marked and keeps its recording. three does not walk into a hidden holder, so it is neither drawn
  nor asked anything while away; it is woken (`_ew_bunDirty`), so its first shown frame checks it in full and records it
  again only if something in it did change (a piece gone, a look freed: `_ew_bunFree`, other lamps). A group no longer in
  the scene at all is released as before. The same rule keeps a parked room's recordings behind a fight. Old rule:
  `window.EW_BUN_HIDE_RELEASE`.
- **ONLY THE STRETCH THAT CHANGED** (`_ewAttrStretch`, `_fwCut`, `_fwUncut`): the cut names its stretch of the index
  (three's update range) and only that is sent; a 2-byte index's stretch is widened to even ends (`writeBuffer` wants
  4-byte steps); after anyone else's `needsUpdate` the whole array goes once. Old way: `window.EW_ATTR_WHOLE`.
- **THE SENDS IN THE BEACON** (`_perfBeaconGq`): each window posts `gq` = a frame's buffer writes, KB written, submits,
  GPU buffers made, the slab's runs, value updates and slots handed out (`slab` 0 = the old way). Read it beside `cpu`
  and the frame's middle: it is the count his GPU process pays for.
- The probe: the spell mode runs `--pre=<js>` and prints `--evalend=<js | @file>`; a walk run ends in `--steps=<file.js>`
  (each step evaluated, a picture each); `ThreeRenderer.hq.dev.attrStretch` (PLAYTEST_NOTES "THE PERF PROBE").

**Measured** (the cloud, WebGPU, the Shasta slopes arena, Entropy Strike human + unholy, each twice, undrawn; "old" = the
same build with `EW_NO_UBO_SLAB`, and before the hidden rule):
- A STANDING fight frame (the run's 300 frames outside an action): 96.6 -> 23.6 buffer writes a frame (the 4 s standing
  sample: 71 -> 11), 6.5 -> 2.0 GPU buffers made.
- A STRIKE'S frame (115 frames of four strikes): 274.4 -> 72.2 buffer writes a frame (by strike 242 to 302 -> 43 to 82),
  GPU buffers made 31.0 -> 20.2. KB written 984 -> 1,103: the grass field's index is 850 KB a frame of it either way
  (below), and the slab sends 316 KB a frame where the single writes sent 24 (whole pages, joined runs).
- The slab in that fight: one slab, 1,450 to 1,600 slots live, 2,650 handed out over the run, 1,041 of them a freed slot
  met again; a strike's frame takes 217 value updates (21 of them unchanged, sent nowhere) and sends 17.6 runs in 8.6 of
  its 20 submits. `raw` 0 in every run.
- The recordings made in a strike's frames: 18.0 -> 4.1 a frame; groups marked anew 9.2 -> 0 a frame (1,060 -> 0 over
  the four strikes).
- THE ROOM HIDDEN AND SHOWN, scripted and drawn on WebGPU (the Training Room, 149 groups: `cineVoidEnter`, 5 frames,
  `cineVoidExit`, 6 frames): old way the marked groups go 149 -> 0 -> 149 and 153 recordings are made at the exit; new
  way 149 -> 149 -> 149 and none. The same drawn minute made 5,129 buffer writes and 1,656 GPU buffers the old way, 880
  and 757 the new.
- The cloud's JS a frame did not move (a strike's middle 34 to 51 ms both ways, by the units in the fight: the probe's
  roster is random a run). What this piece cuts is paid in the browser's GPU process, which the cloud does not have.
- THE PICTURES (drawn on WebGPU, `/mnt/project-files/steady-60/`): `piece11-strike-human-webgpu.png` (the split screen),
  `piece11-strike-unholy-webgpu.png`, `piece11-after-strike-webgpu.png` (the room back, the numbers, the blood),
  `piece11-room-after-hidden-new-webgpu.png` against `…-old-webgpu.png` (the Training Room after the scripted void, both
  whole), `piece11-cafeteria-webgpu.png` against piece 10's picture of the same room from the same spot (the old value
  buffers): mean difference 0.56 of 255, the four quarters' brightness and spread equal within 0.2 %, 0.4 % of the
  pixels differ (the walker's pose).
- THE STRETCH, by hand and drawn on WebGPU (the cafeteria walked: 163 merged squares, 893 pieces, 281 KB of index; the
  probe's `--steps`): every second piece of every square cut out of its index, a quarter more on a later frame, then all
  752 put back: 1,341 stretches sent, 163 whole indexes (each square's first cut), the cut pieces gone from the picture
  and every one back at the end (`piece11-stretch-cut-webgpu.png`, `piece11-stretch-back-webgpu.png`). TWO FIGHTS IN
  THE SUBWAY (undrawn, counted) cut nothing (`stretch` [0, 0]), so a real fight's own cut was not met in a run; the
  function it calls was, with the same arguments. (CORRECTED 12-05, piece 12: not because "the walker stood in the
  open", as this note first said. The subway's fight is a COPY fight, `_fw` is never on there, so `_fwCut` cannot run
  in it. A walked-room fight in the cloud: the Woods Clearing, PLAYTEST_NOTES "A FIGHT RUN NEEDS A ZONE ROOM".) The merged squares met had 4-byte indexes:
  the 2-byte widening ran in no run.
- ERRORS [] in every run.

**Found, not done** (the next cuts of a strike, measured in the same runs):
- THE GRASS FIELD'S ORDER AT EVERY CAMERA TURN: the board's field draws its tufts far to near (they write no depth) and
  sorts them again when the camera has turned 10 degrees: the whole index, 5.7 MB in the Shasta arena, sent again 4 times
  a strike (every cut of the shot) and at every 10 degrees of a turn by hand. Kept orders by direction (one index a
  22.5 degree bucket, made at its first use, the last few kept) would send each once a fight.
- A MANY-PART UNIT IS 80 TO 160 DRAWS A FRAME: the seraphim's 36 loose meshes each draw as body, outline hull and x-ray
  twin: 79 of a standing frame's 165 draws, 162 of a strike frame's 490. Its loose parts joined into one skinned mesh a
  look (each part wholly weighted to the bone it hangs on) would be 3 to 9.
- THE STRIKE'S OWN PIECES: about 50 flat planes a frame, each its own draw and its own geometry buffers made new
  (19 to 20 `createBuffer` a frame left, with the lightning's MeshLine bolts), and 41 instanced attribute writes a frame
  from the effect batches (each attribute its own buffer).
- The JS of a strike in the cloud did not move with this piece (51 and 34 to 40 ms a frame middle, old and new): it is
  the draws. `getImageData` for the plates' canvases is 16 % of a strike's JS, `_occComputeBlockers` 10 %.
- At a fight's start the room's groups are recorded about 2,100 times over (pieces landing change a group's list,
  the lamps arriving re-record every group): under the card, not looked into.
- His own numbers: the beacon's `gq` and the frame's middle in rows above id 16, after his next fight.

## THE SWEEP KEEPS THE BOARD + THE WALK'S OWN LIST + THE FRAME'S TAIL (2026-12-05, the steady 60 thread, piece 12; mondo: "im fucking tired of getting like 45 fps and then the game randomly dipping to 12 fps")
Three things, each found in a profile of the build piece 11 shipped (the cloud, WebGPU, `playtest_perf.js`).
1. THE CLEAN-UP REBUILT THE BOARD. A repeat Entropy Strike's profile ended in one frame of 348 ms. It was not the strike:
   THE MENU SWEEP (every 20 s in a match off the walk, while the models' sum is over the memory budget) had dropped a few
   idle files and marked the board's objects dirty, and a dirty board is built again WHOLE: every object, every unit stood
   again, the terrain decorations and the grass field (`rebuildObjects()` -> `rebuildTerrainDecorations` -> `_ggBuild`).
   The walk's own budget (`_mmTick` / `_mmDrain`, `_mmLeaveSweep`) and the lab's sweep did the same. A drop takes only
   files nothing drawn wears, so nothing on the board had changed.
2. THE WALKS OVER HOLDERS THAT HOLD NOTHING. In the walked city three's walk for the picture and its walk for the sun's
   shadow each visited 9,400 objects to find the 570 that draw and the 480 recorded groups: 5,660 of the visits were
   holders with nothing in them that draws (a prop's holder whose pieces went to a chunk, to the instance pass, or whose
   model is not loaded), and 1,690 were hidden (a chunk off the camera). Each visit runs four functions (the lens's
   count, the recordings' wrapper, the mask's list, three's own).
3. NOTHING SAID WHAT THE 7.5 ms ARE. His rows read: a frame comes every (the game's JS + about 7.5 ms), walking and
   fighting, on a screen that could show more. The page timed its own JS and nothing after it.
Also checked, nothing changed: THE VALUES IN ONE BUFFER (piece 11) in the city. One run showed `queue.writeBuffer` at
11.2 ms a frame (40 calls) and `setPipeline` at 3.0; `prof-read.js runs` showed single calls of 20 to 90 ms: the page
WAITING for the software GPU, not working. The next run of the same build had 0.25 ms a frame in it, and the old way
(`EW_NO_UBO_SLAB`) shows the same wait as idle time between frames (12.4 of 32 s). The cloud's city is bound by its
software GPU: a native call's time there is not the page's work (PLAYTEST_NOTES "THE PERF PROBE").

**What changed** (three-renderer.js):
- **THE SWEEP KEEPS THE BOARD'S GRASS AND ITS UNITS** (`_mmObjectsReread`): the four sweeps (`_mmLeaveSweep`, `_mmDrain`,
  `_mmTick`'s at-once path, `_labSweep`) ask for the re-read a LANDED file gets (`_objectsLanded` -> `rebuildObjects
  (true)`: the objects are read again, the units, the decorations and the grass stay). Old way: `window.
  EW_SWEEP_REBUILDS_ALL`. `ThreeRenderer.rebuildStats()` = { hard, soft, deco, sweeps, log: which re-read ran when }.
- **THE WALK'S OWN LIST** (the projection wrapper: `wfBare`, `walkFile`; `_ewWfTouch`; the add hook in `_ewAddCount`): a
  plain holder (a Group, an Object3D, a scene; not a recorded group, not a clipping group) with over 32 children keeps
  a list of its children whose subtree holds ANYTHING A PASS COULD WANT: a mesh, a line, points, a sprite, a light, a
  LOD, a recorded group or one marked for recording, a clipping group, a chunk. Every pass walks that list, in the
  children's order, with the render order three would have handed on, and does not hand on a listed child that is
  hidden (three leaves it at its first line). A child's answer "nothing in it" (`_ew_wfB`) is kept on the child. Only
  ADDING can make it wrong, so the add hook clears the answer on every holder above the place something lands and marks
  the lists above; the places that hang a piece WITHOUT `add` call `_ewWfTouch` (the fight in a walked room: `_fwMove`,
  the way home, the holder set into the scene). A list is made again when its holder's children changed (their count,
  the array itself: a warm-up's stand-in list) or it was marked: one read a child. No parent test in the loop (the
  warm-up's stand-in children hang elsewhere: `_ewRigWarmKids`). The mask's own short walk and its unit list come first
  and are untouched. Old way: `window.EW_WALK_ALL_HOLDERS`. Counters: `ThreeRenderer.walkStats()`; THE AUDIT:
  `ThreeRenderer.hq.dev.walkCensus(all, battle)` walks as a pass does and counts visits, hidden, holders, bare holders,
  drawables, lights, recorded groups, what the lists left out, and `wrong` = a kept answer that is no longer true (0).
- **THE FRAME'S TAIL IN THE BEACON** (`_pbTailPing`, `_pbTailBack`): at each frame's end the page posts itself a message
  (a MessageChannel: the main thread's next free moment). Back before the next frame's end = the frame's TAIL, the time
  the main thread still spent on that frame after the game's JS (the browser's style, layout and paint of the HUD, its
  hand-over of the frame's GPU calls). The next frame ending first = LATE: the main thread had no free moment between
  two frames (it is the limit, not the GPU and not the screen). Each window posts `tl` = [mean tail ms, tails timed,
  frames late, worst tail ms]; mid = cpu + tail + waiting. `ThreeRenderer.tailStats()`.
- Tools: `prof-read.js` (new, repo root: a .cpuprofile read four ways: `incl`, `self` under a function, `runs` = how
  long single calls took, `callers`); the probe's `--idlewait=<s>`.

**Measured** (the cloud, WebGPU, undrawn unless said; ERRORS [] in every run):
- THE SWEEP, a standing fight on the Shasta slopes arena, 70 s, the budget forced low (`--pre=window.EW_MEM_MB=50`) so
  the sweep drops files: it ran twice in both runs. OLD WAY (`EW_SWEEP_REBUILDS_ALL`): `sweep@73.9, hard@73.9,
  grass@73.9`; that frame is 539 ms of work (the grass field 229, then every recording and the pixel mask made again
  179 + 129), worst frame JS of the run 494 ms. NEW: `sweep@73.8, soft@73.9`; no rebuild in the profile at all (under
  one sample), the sweep itself 13 ms, worst frame JS of the run 121 ms (a garbage collection). Frame JS middle 17.7 and
  17.8 ms both ways.
- THE WALK'S LIST, Disaster City walked (models a to c, the same spot, 30 s profiled after the settle): visits a pass
  9.4K -> 2.5K (the census: 8,878 -> 1,908; bare holders 5,660 -> 104, hidden 1,686 -> 272); drawables 568 = 568,
  lights 42 = 42, recorded groups 479 = 479, `wrong` 0. The two walks 11.57 -> 5.86 ms a frame, the sun's shadow pass
  9.56 -> 6.49, the frame's code (`_hqFrame`) 49.47 -> 42.61 ms a frame (14 % less). 2,850 of the bare holders are the
  probe's own (only the models a to c load), so his share is smaller: his row 16 had the two walks at 2.1 of 18.7 ms.
- A FIGHT IN THE WALKED ROOM (the Woods Clearing: the walk, a fight, the way back, a second fight; the census of both
  scenes with and without the lists every 3 s, 70 samples; `ThreeRenderer.hq.dev.fw().on` true in the fights): drawables,
  lights and recorded groups EQUAL in every sample (the walk's scene in a fight 328 to 404 drawables, 68 to 98 recorded
  groups, 41 lights; walking 504 to 554, 81 to 106, 42; the fight's own scene 128 to 141), `wrong` 0 in every sample.
  This is the path that hangs the room's pieces without `add` (`_fwMove`, the way home).
- The subway's fights (run first for this) are COPY fights (`fw().on` false): the same count there, 70 samples, equal too.
- THE TAIL in the cloud: the walked city 4.5 ms mean, 3 frames late of 984; a standing fight 6.4 to 6.8 ms mean and
  200 of 445 frames late (the cloud's fight frames come faster than its software GPU takes them). His Mac's `tl`
  arrives with his next rows.
- THE PICTURES (the cafeteria walked, drawn on WebGPU, the probe's `--steps`; `/mnt/project-files/steady-60/`):
  `piece12-cafeteria-list-webgpu.png` (the kept list) against `piece12-cafeteria-oldway-webgpu.png` (the same page a
  moment later with `EW_WALK_ALL_HOLDERS`): mean difference 0.65 of 255 and 0.66 % of the pixels, less than two frames
  the same way differ (0.76, 0.78 %: the walker's and the cook's pose). The census at each step: the same drawables,
  lights (77) and recorded groups (31) both ways, `wrong` 0. (A small room: its lists skip 3 holders a pass; the city's
  count is above.) A later frame of the same run is lit 3 of 255 brighter over the whole serving line, both ways' frames
  against it alike: the room's flickering tube, not the walk.

**Found, not done** (the walked city frame after this piece, the cloud, of 42.6 ms of `_hqFrame`):
- THE SUN'S SHADOW PASS 6.5 ms: its walk 2.5, its recordings' replays 2.4, 40 calls. It is drawn every frame.
- THE RECORDINGS' CHECK 3.7 ms (`_ewBunTick`: about 200 of the 601 groups walked a frame), the still walk 3.6 (`_hqStill
  SceneWalk`), the world tick 2.3, the prop chunk sweep 1.2, the chunk tick 1.3, the pixel mask 2.9.
- THE CLASSIC DRAWS 172 a frame in the scene pass: 61 small props "one of a kind" or "own geometry" (8K triangles), 42 of
  the people, 24 terrain (9 signals, 8 see-through, 6 cars).
- A GARBAGE COLLECTION OF 266 ms in a standing fight (one in 70 s, the cloud; heap 2.2 GB in the city): what makes the
  garbage is not looked into. `_ewScCheck` built a look in the frame (102 ms) 58 s into a standing fight.
- A 1.3 s stall in native code 15 s after a match starts, both ways (the software GPU's pipeline builds, by the look of
  it): the cloud only, or his "freeze for a few moments"? The beacon's dips of his next fight will say.

## THE TORCH AT REST: THE SIX SIDES, ONE WALK + THE PAINTED LOOKS ARE STILL + THE COPIES IN THE WIND + THE SMALL BODIES (2026-12-05, the steady 60 thread, piece 13; mondo: "im fucking tired of getting like 45 fps and then the game randomly dipping to 12 fps")
His own rows say where his frames go: his fights hold 16 ms a frame (rows 6 to 8), his walk in a big zone 20 to 26 ms
with 16.7 to 20.5 ms of the game's JS (rows 10 to 16). So this piece measured a WALKED zone frame against a fight frame
in the same room, side by side (`playtest_perf.js site_prebuilt_fairy_forest_ow_clearing --fight=dinosaur --fight2
--fightsteady=12`, the cloud, WebGPU, undrawn, standing): the walk 68.9 ms of JS a frame, 5,934 WebGPU calls, 27.8
render passes; the fight 51 to 55 ms, 2,639 to 2,978 calls, 14.8 passes. The 13 passes more are a torch: its shadow
(THE STILL TORCH, a six-sided map) was 20.3 ms of the walk's frame (`P.renderShadow` in the profile; the lens' lines
"lamp shadow: projection walk" 9.6 and "classic draws" 5.4, and the gate) and the fight draws none.
1. THE TORCH NEVER RESTED. `heroShadow()`: drawn on 676 of 676 standing frames, all six sides, `why` "a mover in
   reach". Two pieces counted as moving that do not move:
   - THE SHEET STACK'S LOOK. `_heroLiveMat` called every look tagged for the node renderer live unless it was the
     terrain's or the flowing water's. THE SHEET STACK (2026-11-15) is such a tag (`node:stack`) on every merged square
     of a big room on WebGPU, and the calm lava and water another (`calmfluid`). They only paint. So since 11-15, on
     WebGPU, every torch, brazier, campfire, hearth, forge, pyre, candelabra or lava lamp (data.js HQ_LIGHT_RULES
     `shadows.hero.keys`) beside a merged square drew its six sides on every frame, in every big room.
   - THE COPIES THE WIND SWAYS. THE WIND AT THE LAMP's branch asks `rad < 1e8`; a batch of copies has no one place
     (`rad` 1e9), so an instanced batch of swaying plants fell through to "a free mover".
   - A RABBIT. With those two fixed and the walker 18 m off, the torch still drew a side on every frame, "a body
     moved": a rabbit sitting in the torch's reach (0.22 m over its bones), breathing. (A blue butterfly by the flame
     drew two more sides in the cloud: it is a rigid piece, THE SLOW PIECES already pace it at 100 ms, and at 100 ms
     every cloud frame is due.)
   (The readout named the LAST mover the loop met, a wind batch, and the first fix went there and changed nothing:
   the two free movers were ground squares. The readout now names the first FREE mover, the first wind piece and the
   first body that moved, apart. "A body moved" at the spawn was never the walker: he stands outside that torch's reach.)
2. EACH SIDE WALKED THE ROOM BY ITSELF. three draws the six sides as six renders, each with its own walk of the scene:
   six times through the game's projection wrapper (the reach tests, the walk's own lists) for one lamp. What a side's
   walk hands to three does not depend on the side: the reach is the lamp's, and three's own test (visible, layers, the
   side's frustum) is what tells the sides apart.

**What changed** (three-renderer.js):
- **THE PAINTED LOOKS ARE STILL** (`_heroLiveMat`): a look tagged `stack` or `calmfluid` is not live: none of its points
  moves, so no shadow of it does. The looks that move their points stay live (`wind`, `grass`, `kelp`, `flag`, `ggrass`,
  a `positionNode`, a shader material). Old rule: `window.EW_HERO_PAINT_LIVE = true`.
- **THE WIND AT THE LAMP, THE COPIES TOO** (`_hqHeroGate`): an instanced batch whose look is the wind's alone is the
  wind's: the map follows it at the wind's pace (`HERO_WIND_MS`, 10 a second), not every frame. It was already measured
  copy by copy against the reach (`_ewRchInstOut`). Old rule: the existing `EW_HERO_WIND_EVERY_FRAME`. A probe's knob:
  `window.EW_HERO_PACE_MS = <ms>` sets the wind's and the slow pieces' pace (the cloud's frames come 140 to 160 ms
  apart, so at 100 ms every frame there is due; 1000 there is one frame in seven, as 100 is one in six at his 60 FPS).
- **THE SMALL BODIES AT THE SLOW PIECES' PACE** (`_hqHeroGate`, `HERO_SMALL_M` 0.35, `HERO_SMALL_HOP_M` 0.1): a body
  whose bones all stand within 0.35 m of each other (a rabbit, a rat, a small bird) and that has not left its place asks
  for its sides ten times a second like a rigid mover (THE SLOW PIECES, 2026-11-15), not on every frame. Once its first
  bone is 0.1 m from where the map last drew it (a hop, a run) it is a body like any other and the map follows it that
  frame. A person or a beast always does. Measured over the BONES: the first build measured the rest shape and read the
  walker himself as small (his shape is 0.1 m across, his armature scales it); the drawn check caught it (`small` 1 in
  the Ritual Room). Old rule: `window.EW_HERO_SMALL_EVERY_FRAME = true`.
- **THE SIX SIDES, ONE WALK** (`_heroSix`, the projection wrapper `r._projectObject`, `_heroSidesHook`): inside one
  lamp's `renderShadow` the first side drawn walks the scene as before and writes down every piece it hands to three
  (a mesh, line, points, sprite or light, with its group order). Each later side hands three that list: three runs its
  own test a piece (so each side keeps exactly its own frustum's pieces) with the piece's children put aside, they are
  on the list themselves. The list lives for that one `renderShadow` call: nothing moves between two sides of one
  frame. It is REFUSED (that lamp walks six times, as before; counted) when the first walk meets a recorded group still
  marked, a clipping group, another render list or clipping context, or a later side's lamp place, reach, scene or
  layers differ. THE MOVING SIDES (a part of the six) record on the first side they draw. Old way:
  `window.EW_HERO_SIX_WALKS = true`.
- `ThreeRenderer.hq.dev.heroShadow()`: `mover` = the first FREE mover (was: the last piece of either kind), `moverWind`
  = the first piece the wind sways, `drifter` = the first body or rigid piece that moved (`drifterM` its bones' span in metres),
  `smallOne` / `smallM` = the first small body, `hops` = small bodies that left their place,
  `free` / `wind` / `small` = how many of each stand in reach, `six` = `{ walks, replays, pieces, refused, last, ok }`.
- The probe: `--fightsteady=<secs>` (a frame of the walk against a frame of each fight, standing: the frame's JS, what
  the main thread did with the rest, the WebGPU calls, the lens), `--fightsteps=<file.js>` (steps in the first fight,
  each measured), `--walksteps=<file.js> --steady=<secs>` (the same in a walk: an old-way flag against the new way in
  one page). PLAYTEST_NOTES "THE PERF PROBE".

**Measured** (the cloud, WebGPU, the Woods Clearing, standing, undrawn; one page, the old ways switched back by flag):
- THE TORCH: before, drawn on 676 of 676 standing frames, six sides and six walks each. After, with the paces set as
  his 60 FPS meets them (`EW_HERO_PACE_MS = 1000` in the cloud: one frame in seven due): held on 61 of 75, 66 of 77,
  63 of 74 and 50 of 59 frames (`why` "held (slow pieces)"), each drawn frame one walk and five lists. `six.refused`
  0 in every run (2,800 walks, 13,000 replays; 367 to 370 pieces a side in the Clearing, 186 in the Ritual Room).
- THE FRAME'S JS at the spawn, the torch in view: all old 80.9 and 83.4 ms a frame (the lamp's walk 15.4, its draws
  7.3) -> 51.4 to 58.2 in four samples of two runs (no lamp line among the top nine). 13 m off, the torch in view:
  70.6 (14.1 + 7.1) -> 49.7 and 52.5.
- THE SMALL BODIES alone (the same page, the rest new): with `EW_HERO_SMALL_EVERY_FRAME` the rabbit draws one side on
  58 of 58 frames (a walk each), the frame 67.5 ms; paced: held 50 of 59, 60.7 ms. The rabbit's own bones moved by
  hand (the probe): 0.25 m a frame = drawn on 15 of 16 frames, its one side each (`hops` 15, "a body moved"); sitting or
  shuffled 0.03 m a frame = held on 13 and 14 of 16.
- With every frame due (the cloud's own frame rate, the paces at 100 ms): 70.6 -> 64.7 off the spawn, 71.9 and 78.1
  -> 55.5 and 59.1 at the spawn in two earlier runs: the lamp's walk 13.4 -> 3.6 to 4.7 ms a frame (one walk and five
  lists against six walks), its draws 6.7 -> 3.9 to 5.3.
- THE SIX SIDES alone (a run of the build before the other three): six walks 69.6 ms, one walk 59.1; the lamp's walk
  12.4 -> 4.1.
- THE PICTURES (the Ritual Room, a brazier's map, drawn on WebGPU, the probe's `--steps` with
  `EW_HERO_SHADOW_EVERY_FRAME` so every frame draws all six sides; `/mnt/project-files/steady-60/`):
  `piece13-ritual-one-walk-webgpu.png` (one walk and five lists) against `piece13-ritual-six-walks-webgpu.png` (the same
  page a moment later with `EW_HERO_SIX_WALKS`): mean difference 0.38 of 255 and 0.35 % of the pixels, less than two
  frames the same way differ (0.46, 0.41 %): the flames, the dust, the walker's outline. The floor under the walker with
  his shadow: 0.60 against 0.55. `piece13-ritual-both-brightened.png` = the two side by side, brightened (the room is
  dark). The gate's own way in the same room right after: "a body moved" on every frame, the walker (1.6 m over his
  bones: not small), one side of six drawn a frame.
- ERRORS [] in every run.

**Found, not his problem: THE FIGHT HUD IN THE CLOUD.** In the cloud a fight's frames come 256 to 261 ms apart with 51
to 55 ms of JS: the rest is the software compositor drawing the HUD's top strip (hud.js `Scoreboard`: filtered wings,
a masked canvas redrawn every frame with a blur; hidden alone the gap falls 263 -> 163 ms; animations paused, the
canvases stubbed, filters and masks off, each alone: nothing). His own fights hold a middle frame of 16 ms with it on
(rows 6 to 8), so it is the cloud's screen, not his. Nothing changed in the HUD. For a fight in the cloud compare the
frame's JS, never the gap.

**Found, not done:**
- THE LAMP'S WALK WHEN ONLY A BODY BREATHES: with a person inside a torch's reach his idle redraws the sides he
  touches on every frame, and each such frame still walks the room once for the lamp (about 3.5 ms in the cloud's
  Clearing) before its draws. The list could be kept ACROSS frames while the gate's signature holds (no caster joined,
  left, hid or changed): then a breathing body costs its sides' draws alone. Not measured: no run stood a person in
  a torch's reach in a big room.
- THE WIND'S SIX SIDES COME AS ONE BURST: every 100 ms one frame draws all six. One side a frame in turn would even
  the frames (and walk six times again unless the list is kept across frames, above).
- The Clearing's walked frame after this piece (the cloud, of 50 to 58 ms): the scene's classic draws 10 to 13, its
  recordings' replays 7 to 12, the matrix walk 6 to 8, the mask's setup 3.4, the recordings' check 2.7 to 3.6, the
  scene's walk 2.5, the sun's shadow about 4. `_hqHeroGate` itself reads 1,038 near casters a frame (1.5).
- THE GRASS FIELD'S ORDER AT EVERY CAMERA CUT (piece 11's note) is still the next cut of a strike.

## THE WALKED FIGHT'S START: THE SUN'S CHUNKS + ITS LOOKS KEPT + THE TREE CHECK BY SQUARE + THE OWNED READ ONCE (2026-12-05, the steady 60 thread, piece 14; mondo: "im fucking tired of the game completely freezing for a few moments when i enter a battle from exploration mode")
Measured in the cloud (Chromium, software WebGPU, the Woods Clearing, `--fight=dinosaur --fight2`, undrawn).
1. THE SUN'S OWN CHUNKS IN THE WALKED ROOM'S FIGHT (three-renderer.js render wrap): such a fight draws the walk's scene
   while the walk is parked (`_hq` null), so the sun's chunk rule never ran: the sun's shadow drew every chunk the fight's
   camera sees, and the fight's first frames prepared those pieces for the shadow pass for the first time. The test now
   runs with the sun's box taken into the room's frame (`_fw.M`); it only HIDES there (a chunk outside the box cannot land
   in the map). Old way `window.EW_FW_SUN_CHUNK_ALL`. Readout `ThreeRenderer.hq.dev.fw().sunHid` (24 to 74 of 221).
   Room pieces prepared anew at a first fight: 309 -> 51 (the sun's pass 286 -> 19).
2. THE WALKED FIGHT'S LOOKS ARE THE WALK'S (`_ewScTagOf` tag 'f' -> noted as 'w', `_ewSC.fwNoted`): the fight's own new
   looks now go into the shader cache and are warmed under the walk's card at the next visit. Old way `EW_SC_NO_FW`.
   The proofs of those looks wait six seconds from the fight's first frame. A second visit's first fight (kept looks
   loaded, `--lsload`): shader builds 27 -> 18, shader modules 20 -> 6, pipelines made in the frame 10 -> 3, async
   pipelines 17 -> 7; warmed 114.
3. THE TREES BY SQUARE (data.js `_hqFieldTreeGrid` / `_hqFieldTreeAt`): the board's tree check read every tree for every
   square; now a 4 m grid. 47 ms -> 3 ms of the fight's first frame. Old way `EW_FIELD_TREES_SCAN`.
4. THE OWNED READ ASKS THE STORE ONCE (data.js `_ownedProfileRead`): a write counter on the profile keys; while it stands
   no localStorage read. ownedRaceForSlot 20 to 23 -> 5 to 13 ms. Old way `EW_OWNED_READ_EVERY`.
5. THE DIP'S SENDS: the lens' dips and the beacon's dips now carry `cb` (GPU buffers made), `bg` (bind groups), `tx`
   (pictures sent), `kb` (KB written).
- `_hqEncounterStart` (the frame the fight begins on): 151 to 167 -> 58 to 105 ms. The longest stall of the start
  1.3 s -> 0.7 s (cloud). ERRORS [] in every run. No drawn shadow picture was finished (stopped at his word mid-run).
- Probe: `--lsdump=<file>[:keys]` / `--lsload=<file>` (a two-visit test), the "had before the strike" readout per new
  draw record, fight steps with `wait` + `shot`; prof-read.js `win` + `tasks` (a profile's FIRST delta is a ~2 s start
  offset: add it to window times).

**Found, not done:** the fight's first frame when warm (recordings re-recorded ~97 ms, `_hqFzUMW` + `_fwWalk` matrices
~58, `_buildHorizonScenery` ~35, mask file 26-62, the first hover raycast against a new BVH ~60, cloud); a lit node build
~100-150 ms per new lit look; the renderLog layout read ~20 ms; 65 room pieces "never drawn" before (grass field cells
out of the walk's view) still prepared at a fight.

## THE GRASS ORDERS KEPT BY HEADING + THE ROOM CARRIED ONTO THE BOARD (2026-12-05, the steady 60 thread, piece 15; mondo: "Some spells are still laggy, especially combos and entropy strikes" + "freezing ... when i enter a battle")
1. THE ORDERS KEPT BY DIRECTION (three-renderer.js `_ggFace`, `_ggOrd`, `_ggOrdFree`): the board's grass field draws far
   to near and re-sorted + re-sent its WHOLE index at every 10 degrees of turn, so every camera cut of a strike sent it
   again. The view is now snapped to 16 headings (22.5 degrees apart, at most 11.25 off: the old rule allowed 10); each
   heading's order is its own index attribute, sorted and sent once; a cut back to a known heading swaps the index (no
   send). Four kept, the oldest's array reused and its GPU buffer freed (three's `renderer._attributes.delete`); all freed
   when the field's geometry is disposed. The field mesh is `_ew_bunOut` (never from a recording: its index changes).
   Old way `window.EW_GG_ONE_ORDER`. Readout `window._ewGgOrd` {sorted, reused, freed}.
   Measured (cloud, the Shasta slopes arena, 10 Entropy Strikes, 13,846 tufts): 10 headings sorted, 11 cuts reused one;
   KB written a strike frame 380 to 513 (piece 11's run: 984 to 1,103, of it 850 the field). ERRORS [].
2. THE ROOM CARRIED ONTO THE BOARD (`_fwCarryAll`, `_hqFzCarry`): laying the walked room under its holder at a fight's
   start walked every piece with three's own walk (every local matrix composed again), and the next frame found every
   frozen group moved and walked it whole again. Now each piece's world matrix is its parent's times its kept local one
   (movers, flagged pieces, bodies and bones walked as before) and each frozen group notes where it now stands. Old way
   `window.EW_FZ_MOVE_RECOMPOSE`. Checked over the whole room in the fight (every shown piece's world matrix against a
   fresh compose): 112 off new, 140 off old, all animated bones and critters between walks. Cloud JS of the entry walk
   plus the fight's first walks 146 -> 127 and 165 -> 152 ms (small, runs vary by 20).
No picture: a draw-order change within the old tolerance and a matrix change checked by number.

**Found, not done:** the fight's first frame when warm still has the instance pass sync (`_hqInstSync` + `_hqInstShown`,
~90 ms over the first 5 s, cloud), the mask file (26-62), the first hover ray building its hit trees (~45), the lit node
build per new look (~100 to 150).

## THE COPIES IN THE BOOK + THE FIGHT'S PICTURE IS THE SCENE (2026-12-05, the steady 60 thread, piece 16)

mondo's own play on the build of piece 15 (D1 `perf_beacons` rows 17-28, Firefox 161 / Mac): the city walk 48 FPS (was ~40), JS
14.6 ms a frame (was 17-18), the matrix walk 1.0 ms (was 3.5); fights in Disaster City 36-46 FPS, JS 14-18, with "bundle check"
1.5-1.7 ms and the fight's picture filed as "other render".

- THE COPIES IN THE BOOK (three-renderer.js `_ewBunNothingDrawn`, `_ewBunWalkTop`, `_hqInstHoldN`): a big group's book (THE HELD
  PIECES ONCE) now also lists out every top piece that draws nothing: every mesh under it a hidden original of THE INSTANCE PASS,
  a held piece, or no mesh at all. The book is laid again when the instance pass hides an original or hands one back
  (`_hqInstHoldN`, bumped in `_hqInstAdd`, `_hqInstSync`'s hand-back / come-home, `_hqInstDrop`). The Woods Clearing's shell:
  11,128 pieces, 224 held, the check walked 32,749 objects to hash 16 drawn meshes (11 ms a check in the cloud). Measured in one
  page (cloud, the Woods Clearing, standing): "bundle check" 5.0 / 3.6 ms a frame the old way, 1.2 / 1.2 the new. Old way:
  `window.EW_BUN_INST_EVERY`. Readout: `ThreeRenderer.hq.dev.bundleBook()` (`inst` = re-lays for the instance pass).
- THE FIGHT'S PICTURE IS THE SCENE (`_lensFwScene`): a fight in a walked room draws the parked walk's scene, which the lens and the
  beacon filed as "other render" (draws counted as "post", in the lens "mirror/extra"). It is the frame's scene now: his next fight
  rows read "scene: …".
- Found on the way (cloud): the fight's "before" step of the ground's refresh is the sun's shadow map drawn inside it (not a cost of
  its own); in the Woods ~300 trees and plants are "one of a kind" props drawn one by one (prop plots), walking and fighting;
  the fight's sight lines (`_occComputeBlockers`) still walk small meshes triangle by triangle (no tree under 256 triangles).
- Tried and dropped: skipping the multiply for still instanced copies in `_hqInstSync` saved ~8 % of a 0.23 ms step.

Found, not done: the Woods' one-of-a-kind props drawn one by one; the occlusion's small-mesh rays; a many-part unit's draws.

## THE DRAWS IN THE BEACON (2026-12-05, the steady 60 thread, piece 17)

mondo in a fight in Bohemian Grove (`site_prebuilt_fairy_forest_ow_ritual`, beacon row 35): 22.6 FPS, a frame every 41 ms with 12.5 ms
of game JS, and a 77 s dip at its worst (52 s of it outside the game's JS). The frame was WAITING, not working, and the beacon said
nothing about what the GPU was asked to do. The cloud's run of the same fight sent ~60 KB a frame (his: 500), so the cloud cannot
show it. The beacon's `gq` now also carries, a frame: `dc` draws three was asked for (all passes; a recorded group's pieces not
counted), `bn` recorded groups replayed, `shS` sun shadow renders, `shL` lamp shadow cube sides drawn (a torch / bonfire's map: up
to six a frame). Counted in the draw hook (`r.renderObject`), `r._renderBundle` and the render wrapper's shadow test.

Found, not done: what the Grove fight asks of his GPU (read his next rows' `gq`).

## THE GROUND COVER RECORDED (2026-12-05, the steady 60 thread, piece 18)
mondo: "if the city is already at around 50 fps ... why are other areas getting worse fps? ... every place is going to be different. just fix all of it".
- His Woods / Bohemian Grove rows (beacon `gq.dc`, piece 17) read ~320-345 draws a frame with ~98 bundle replays: most draws were
  classic, one by one. The probe's list of loose draws under `hq_part`: 177 grass cells (`ew_hq_grass`), 50 leaf litter
  (`ew_hq_litter`), 49 small-plant cells (`ew_hq_flora`), 15 stone cells (`ew_hq_stones`). Every outdoor room grows these
  (the city's parks and verges too), and none of them was in a recording.
- Now: three-renderer.js `_hqCoverAdd` puts each cell into a holder group a 28 m square (`hq_cover`, `H.cover.cells`), registered as a
  chunk (`_hqChunkReg`, far = never: the cells' own rings decide distance; the holder is culled whole off the camera) and listed in
  `_ewBunTargets` as 'ground cover' (a recording of its own). A holder re-records only when a cell joins or leaves it (the rim of the
  field as the walker moves; the cell builds in slices still add one whole cell). `_hqCoverRemove` takes a cell out and drops an empty holder.
- The materials are opaque / alpha-tested (litter: polygon offset) and the grass wind, ring fade and camera face are uniforms, which
  a replayed recording reads fresh: nothing the check hashes moves while the walker stands.
- Old way: `window.EW_COVER_LOOSE` (read when a cell is made). Dev: `ThreeRenderer.hq.dev.cover()` (holders, cells),
  `ThreeRenderer.hq.dev.coverFlush()` (drop the grass and plants, they grow again under the switch as it stands).
- Probe: `playtest_perf.js --walksteps` steps take `wait: <ms>` now (the regrow before a measure).
- Cloud, Bohemian Grove standing, one page (old way, new way, old, new; 20 s regrow each): classic draws a frame 167 -> 87-93, WebGPU calls a frame 1,253 -> 773, "scene: classic draws" 6.0 -> 2.4 ms, frame JS 31.8 -> 26.9 ms.
- Found, not done: the crop fields' cells (`_hqCropCell`) are still loose; the one-of-a-kind props of the Woods; occlusion small-mesh rays in fights.

## THE GPU'S SIDE IN THE BEACON + THE LAMP'S REASONS (2026-12-05, the steady 60 thread, piece 19)
His rows 55-73 (Grove walk 36 FPS: frame 27-28 ms, JS 13.5; city fight 45 FPS: frame 22, JS 14.5; city walk 49 FPS: frame 20, JS 13.4)
all read `tl` 0.2-1.6 ms with 0-2 frames late: the main thread is FREE for the rest of each frame. The missing 7-14 ms is the page
waiting on Firefox's GPU process / the Mac's GPU, not JS. Cutting JS alone does not raise his FPS where that wait is the limit.
- `gw` [mean ms, asked, worst]: from a frame's end to the queue's `onSubmittedWorkDone` (one question open at a time). Firefox
  can't use timestamp queries (they kill its device), this works there. gw near or above (mid - cpu) = GPU side bound.
- `pc` [post chain set, passes, pixel ratio drawn].
- `hero` [frames, held, drawn, moving, changed, drift, sides drawn, last reason]: the hero lamp (bonfire, torch) over the window
  (the Grove walk drew 3.7 lamp cube sides a frame standing still).
Found, not done: read `gw` in his next rows; if GPU bound, the levers are pixels (Render Scale; his canvas is 3456 x 1812, the full
Retina size), the lamp's cube sides and the draw count, not JS.

## THE AO'S OWN DEPTH (2026-12-05, piece 21)
His first `gp` rows (93-95, city walk + fight, full res 3456 x 1812, chain `smaa|gtao|-DSF`, 8-10 passes): `post > GTAONode.AO`
3.3-12.6 ms and `scene > output` 9-14 ms a timed frame were the top GPU passes (gw 49-91 ms). Note: Firefox answers
onSubmittedWorkDone in batches, so a pass that reads 0 finished in the same answer as the one before; read the big ones.
three-post.js `_ngAoDepth`: one small pass writes the depth at the AO's half size (r = nearest of the 2 x 2 full depths, g = it as
a distance); GTAO reads r (its 24+ taps + normals no longer walk the 6.3 M texel depth), `_ngAoMix` reads g for its 16 neighbour
taps (no per-tap distance maths), its centre still the full depth. Cloud WebGPU cafeteria: draws, same look. Old way
`window.EW_AO_FULL_DEPTH = true` (the chain rebuilds, key `:fd`).

## THE DARK LAMPS COST NOTHING + THE LAMP'S REACH (2026-12-05, piece 22)
His `gp` rows: `scene > output` 8-14 ms of the GPU side a frame at 3456 x 1812. three writes every light of THE ONE RIG into every
walk shader one after another, and each pixel ran the light model's maths (GGX on Standard) for all of them: cloud cafeteria = 44
rig point lamps, 38-39 LIT at once, most far from any given pixel (zero past their range) yet fully paid. three-renderer.js
`_ewDarkLampSkip` (installed in `_ewGpuCompat`, patches `LightsNode.prototype.setupDirectLight`): each lamp without a shadow map
draws behind `If(light here > 0)`: on Phong / Lambert / Standard (no texture, no slope in their lamp maths, normal + colours set
before the lamps) the test is the lamp's colour x fall-off AT THE PIXEL; on any other model the lamp's colour uniform only (dark
spares). Same picture (cloud WebGPU cafeteria, new vs old diff mean 0.27/255 = the dust motes), no WGSL errors on Chromium/Tint.
Counts: `THREE_GPU.LightsNode.prototype._ewDarkN / _ewReachN / _ewDarkFall`. Old way: `EW_DARK_LAMPS_PAY` (before load);
reach off alone `EW_LAMP_REACH_ALL`. Shaders build once more on the first load after it.
Found, not done (from the old thread, 12-05): his city dips every 6.0 s exactly = Firefox's cycle collector after each GC;
its unmerged commit 4308677 (branch claude/project-thread-x5w5bc: AE readback every 600 ms on WebGPU, mask clear folded) has
no picture check yet.

## THE GPU ERRORS IN THE BEACON (2026-12-05, piece 23)
His city fight 18:51-19:01 (rows 104-115, page vb67): the recorded groups went OFF for the page (`bn` 0, 560 loose draws, JS 15 ->
29.5 ms, 31.7 FPS) = three GPU errors in recorded groups within 10 s (`_ewBun.offErr`); nothing in the row said which. Now `ge` =
[GPU errors this page, recordings off, first error, last error]. Read it on any row with `bn` 0 in a fight.
AO test (his own, 19:05): AO off 46 FPS / 21 ms vs AO on 40-41 / 24 ms in the same city walk = the GPU work is the cap (not a fixed
Firefox copy); the scene pass (15-19 ms GPU) is next. The lamp skip of piece 22 must come back Firefox-safe (uniform branch only).

## THE LAMP CAP (2026-12-05, piece 24, a test switch)
mondo: "can we just turn off all lamps? ... is a main light in the sky not enough?" Every pixel works out every point slot of THE ONE
RIG (32 in a walk room, lit or dark); his scene pass is 15-19 ms of GPU. `?lamps=N` in the address (kept in localStorage `ew_lamps`;
`?lamps=all` clears it) = N point slots, given to the N lamps nearest the camera (lit before dark); `?lamps=0` = sun + sky only.
Read once at page load (the slot count is in every shader). No shader code changed. Beacon `lc` = [cap or -1, point slots, lamps given].
Real lights the rig never carries (shadow-casting points, spots) still draw.

## THE WEBGPU RECIPE (2026-12-05) — real WebGPU pictures in the cloud
Cloud probes draw WebGPU now, in Chromium and in Firefox (mondo's browser). `EW_PROBE_GL=firefox node <probe>` = Playwright Firefox
on its own Xvfb, WebGPU on Mesa lavapipe (probe-fast.js installs mesa-vulkan-drivers + the repo's Playwright Firefox on first use).
`EW_PROBE_GL=webgpu node <probe>` = Chromium headless; the fix was `--use-angle=vulkan` (the old ANGLE-on-SwiftShader-GL flags left the
WebGPU canvas black). Open the page with `?ew_gpu=webgpu`. Proof probe `playtest_webgpu.js`. Software GPUs: trust pictures, not fps.
Full recipe + lessons: PLAYTEST_NOTES.md "THE WEBGPU RECIPE". PR #2972.

## THE LAMPS OFF + THE ROOM FILL (2026-12-05, mondo's pick)
mondo: "turn all the lamps off ... we eventually need to switch to baked lighting anyway but indoors still need light ... figure out a
different solution"; his pick: the fill light, the bulbs as they look today; he is wary of baking ("what if i decide to completely change
the room?"). three-renderer.js "THE LAMPS OFF + THE ROOM FILL" (beside THE LAMP CAP):
- Every lamp (a point or spot light the world stands: room lamps, street lamps, torches, braziers, lava glow, battle-map torches, the
  units' own lamps) leaves the light list by layers = 0 (`_ewLampsOffTick`, THE FRONT DESK arrivals; a whole read of a scene only when the
  desk overflowed). Neither renderer lights a pixel with it, the rig gives it no slot, no shadow renders. The hero torch shadow is off.
- Kept (`_ew_keepLight`): ThreeVFX's flash pool, the effects' two lights, a ward's light, the Neon Sign Girl's pink, the Key Light (walk +
  fight), the void key, the slot burst. Rig lamps and pads stay. The stage's cull pads are 0 (no lamp count to hold).
- The point rig stays at 8 slots (was 32 in a walk room, 44 measured in the cafeteria on Firefox): `HQ_RIG_PREGROW_P = 8`.
- THE ROOM FILL: an enclosed room (or a cave) gets one AmbientLight `ew room fill` (`H.lampFill`): its lamps' light over their reach
  (ramp integral 2 pi D^2 / ((k+1)(k+2))), summed, over the floor (shell w x d, else the part's box), x `HQ_LAMP_FILL.gain` 0.23 (tuned
  so the cafeteria and the Ritual Room keep their mean brightness: cloud 105/132 vs 106/~135, 17/21 vs 19/19), colour = the lamps'
  weighted. Worked out in the browser when the room is ready, again at 3 s and 10 s; eased. A fight in a copied room hands it to the
  board's ambient (`field.ambient`); a fight in the walked room keeps the walk's fill.
- Old way: `?lamps=on` (localStorage `ew_lamps_on`), `?lamps=N` / `?lamps=all` (THE LAMP CAP test, lamps on); `?lamps=off` back;
  `window.EW_LAMPS_ON`. Readout `ThreeRenderer.hq.dev.lampFill([set])`. Beacon `lc` = [cap, slots, given, lampsOn, lamps off, fill].
- Lost by design: the pools of light under a lamp, the torch-lit warm spots (a fill is even). Found, not done: a load-time bake of each
  lamp into the room's surfaces would bring the pools back with no per-pixel cost (offered to mondo 12-05, he has not picked it).

## THE CARD WAITS FOR THE MERGE + THE FIRST MERGE KEEPS PACE (2026-12-18, mondo's PC: Disaster City walked at 2 FPS; "what else could there possibly be left that is making it run so slow?")
HIS ROW 282 + F3 (Firefox 162, Windows, RX 470, token texpark-01): 2.4 FPS, CPU 381 ms, 4,040 draws a frame ("scene: classic draws"
169 ms), "tick: static batch 28.0" on EVERY frame, "Static batch build 21→3", "shell rest 11493 (1 groups)", "squares 3", 2,420
re-records and 9,972 objects added in 57 s, "the tab hidden 2x (1520 s)". A settled city on the old machine (rows 128-197) was
150-320 draws and 2 ms of classic draws. Rows 265-280 (46-58 FPS) are the BLACK SCREEN (`gq.dc` 0, 530-1,682 GPU errors): read
`gq.dc` and `ge` before calling an FPS a baseline.

THE CAUSE. The city's first merge (static batch) was running in the open. Every cap of the load card read the wall clock:
`now - H.t0 > HQ_GATE_HARD_MS` (600 s), `_hqGateProgress` standing still for HQ_GATE_CAP_MS (75 s; its line does not read the merge),
the settle's 8 s without a change of the merge's phase / counts. The gate tick runs with the frames; a hidden tab has none, so
the first tick back after 25 minutes was past the hard cap and the card dropped: nothing merged, nothing warmed. In the open the
merge had HQ_BATCH.firstSliceMs (28 ms) a FRAME, and each piece it installs changes the shell group's tree, so the whole unmerged
shell (11,493 pieces, ONE recorded group) is recorded again, about half a second each time. Slow frames starve the merge; the
merge keeps the frames slow.

WHAT CHANGED (three-renderer.js):
- `_hqGateTick`: a gap of 1.5 s+ between two ticks is taken out of every clock of the card (`H.t0`, `_gateAt`, `landedAt`, the
  settle's `t0` / `at` / `capAt` / `busyAt`; counted in `H._gtGaps` / `_gtGapMs`). No cap (gate, hard, settle) drops the card of a
  big room (`_hqMergeFirst`) while its first merge still works: `_hqBatchTick` counts its slices in `B.work`, a merge whose count
  moved in the last HQ_SETTLE_MOVE_MS holds the card, for at most HQ_MERGE_HOLD_MS (300 s) of ticked time. The settle's 'props'
  progress line reads `B.work` too. Old rule: `window.EW_HQ_CARD_CLOCK_OLD`.
- `_hqBatchTick`: a first merge in the open takes 60 % of the last frame's length (never under firstSliceMs, never over
  holdSliceMs 220 ms). Old rule: `window.EW_HQ_BATCH_FIRST_FIXED`.
- THE PIECE KEEPS ITS SHEET (`_destroyTexture` wrapper): the record's `bindGroups` is left an EMPTY SET, not null. three's Bindings
  reads the record before `updateTexture`; when that call lets the GPU copy go (a near sheet taken again at its level) three adds
  the bind group to the old record, and the null threw inside the draw: his "skipped draws 308 (hq_arch ... texturesTextureData.
  bindGroups is null)".

PROOF (cloud, WebGL, `node playtest_cardclock.js [room] [--old]`: Came A Lot Kingdom, the page's clock jumped 700 s under the card,
as a hidden tab does). Old rule: "settled in 700320 ms more (warmed 0 material(s) + 0 sheet(s))", cap `gate`, shell merge in
`build`, props in `watch`. New rule: cap none, both merges live, 1,666 materials + 200 sheets warmed, settled in 5 s of ticked
time. Logs: project files `dc-unstick/`. NOT seen on his PC: read his next city rows (`load.cap` empty, `gq.dc` in the hundreds,
"tick: static batch" under 1 ms).

NOT FIXED HERE (the root, next): the shell's leftover is one recorded group, so any change records all of it; the city is built
from rows and merged in the browser at every load (132 s to land, 188 s to ready on his PC). Plan: the city packed into
pre-merged chunk files offline, a ring of chunks loaded, a merged far version (his Invasion Day GDD's method).

## THE FRAME METER (2026-12-15, the master plan's job 01; mondo: "make sure the FPS counter, F3, dip history and automatic performance reporting consistently measure actual drawn frames")
One count of the pictures the game drew, read by every reader. Measurement only: no pacing, picture, gameplay or setting changed.
- **What was wrong** (checked on main 263f90b against the three audits in `docs/plans/implementation/references/`):
  each reader kept its own clock. The Video counter counted the battle's admitted callbacks and EVERY callback of the walk (a held
  load card too). F3 counted any callback in which three drew anything (a mirror under a held card was "a frame") and dropped gaps
  of 2 s+. The dip history and THE PERF BEACON ran on every callback: under a 30 cap on a 120 Hz screen the beacon said 120
  frames a second, a middle gap of 8.3 ms and a quarter of the true JS a frame; both dropped gaps of 3 s+, so a 3.5 s freeze was in
  no number. Nothing knew a hidden tab from a freeze. The beacon's `fps` was frames (the load's left out) over a window that held
  the load. `mode` said `battle` for VS CPU, a story fight and the board drawn behind the menus, `battle online` for both seats.
  The old ui.js overlay (`ew_showFps`) counted the screen's refreshes.
- **THE FRAME METER** (three-renderer.js, `_fm*`, the block between `/*EW-FM-BEGIN*/` and `/*EW-FM-END*/`). A CALLBACK is one run of
  a loop (`_fmBegin` / `_fmEnd` in the four loops: battle `renderFrame`, walk `_hqFrameGuarded`, `_menuFrame`, `_trFrame`). A PICTURE
  is a callback in which the loop handed its MAIN picture in (`_fmPicture()` right after that one draw; the split screen's panes are
  one; shadows, mirrors, portraits, the mask and the post passes mark nothing). A callback without one says why: `cap` (the FPS
  cap's skip), `hold` (the walk's load-card / way-back hold), `lab` (the dev sim), none (the room was left mid-frame), FAILED (it
  threw). A picture's GAP = its callback's start minus the last picture's, never dropped for being long, and it carries a PHASE:
  `play` (settled) · `load` (the card is up, or held callbacks sit in the gap) · `switch` (first picture of another room / loop) ·
  `warm` (a room's first 3 s, from the later of its change and its card's drop) · `fight` (a match's or a walked fight's first 6 s).
  A HIDDEN TAB breaks the chain (its first picture back has no gap; `hidN`, `hidMs`); so does 2 s+ of a free page with no loop running
  (`idleN`). A gap of 500 ms+ with the tab showing is kept in `stalls` (newest 24). Cost: a few adds and one ring write a callback.
- **The readers.** The Video counter (`_tickFpsCounter`): pictures over the time between them. F3 (`_lensEnd(M)`): its frame is a
  picture, its gap the meter's; new lines "Pictures (last 10 s): N drawn in M screen refreshes · not drawn: FPS cap a, held b ...
  · FPS cap · screen ~Hz", and in the dip block "Pictures this page", "Target", "Steadiness (settled play ...)" with "late for the
  target", "Kept out of the steadiness" (load / switch / first 3 s / a fight's first 6 s, each with its worst gap), "Long gaps",
  "Left out of every number" (hidden). The dip history (`_dipEnd(M)`): pictures only; a callback that drew none adds its JS to
  the gap it sits in; no 3 s cut-off. `perf()`'s average and the old ui.js overlay read the meter too.
- **The target.** In a fight the cap's gap (33.3 / 16.7 ms), and since THE PACE (12-19) in the walk too; uncapped, the screen's
  refresh, read off the callbacks' own spacing (`_fmHz`, set on a common rate within 7 %; only as good as the page is fast). A settled
  picture later than 1.25x the target is LATE (`late` = [count, longest run]). Under a 30 cap in a fight a dip opens at 58 ms / under
  26 FPS (was 50 ms / 30 FPS, which the limiter's own 50 ms beat would hit every second); the beat is counted as late.
- **THE PERF BEACON's line** (same server, same table, the new fields ride in `body`): `mode` = `walk` · `battle cpu` · `battle story`
  (a fight from the walk) · `battle host` · `battle guest` · `battle local` · `battle lab` · `pre-match` (the board behind the menus)
  (old rows: `battle`, `battle online`; query `mode LIKE 'battle%'`); `tok` (the page's `?v=` token); `fm` [callbacks, pictures, cap
  skips, holds, dev-sim skips, other no-picture, failed]; `cap`, `capOn` (1 = this loop obeys it), `hz`, `tgt`, `late`; `ph`
  {play, load, sw, warm, fight: [pictures, s, worst gap ms]}; `st` the window's long gaps [ms, phase, s into the window, callbacks
  inside, held]; `hid` [times hidden, s, idle breaks] this page. `frames` = pictures outside the load; `fps` / `mid` / `p99` /
  `p999` / `o25..o100` / `worst` = SETTLED play only (`fpsAll` = frames over the whole window); `cpu` = JS a PICTURE (skipped
  callbacks' JS included). A change of mode, of the cap, or the tab back from hidden closes the window. Under a 30 cap read `late`,
  not `o33` (a 33.3 ms gap is over 33).
- **Read it**: `ThreeRenderer.frameMeter()` (totals, mode, cap, hz, stalls); `frameMeter(60000)` adds the last minute's settled
  gaps + phases. Query: `SELECT id, at, mode, json_extract(body,'$.tok') tok, json_extract(body,'$.cap') cap, json_extract(body,'$.hz') hz, fps, mid_ms, p99_ms, worst_ms, json_extract(body,'$.late') late, json_extract(body,'$.fm') fm, json_extract(body,'$.ph') ph, json_extract(body,'$.st') st FROM perf_beacons ORDER BY id DESC LIMIT 40;`
- **Checked** (`playtest_meter.js`, PLAYTEST_NOTES "THE METER PROBE"; logs + picture in `/mnt/project-files/frame-meter/`): the clock
  check (the meter's own code on a mock clock behind the battle's cap gate): 120 Hz + cap 30, 10 s = 300 pictures, 1,200 callbacks,
  900 cap skips, middle gap 33.3 ms (the old report: 1,200 frames, 8.3 ms); caps 30 / 60 / off at 60 and 120 Hz all exact; a 3.5 s
  freeze = worst gap 3,517 ms + listed; the same pause hidden = left out, counted; a whole-ms clock under cap 30 = 100 of 300
  pictures late (the limiter's 50 / 17 / 33 beat: job 02's "before"). The browser (cloud, WebGL llvmpipe, 4-5 FPS: counts only): a VS
  CPU match at cap off / 60 / 30 with F3 closed and open, six windows, the meter's callbacks and pictures equal to the probe's own
  count every time (cap 30: 62 refreshes, 43 pictures, 19 cap skips, on both); a walked room's load = 2,008 callbacks, 63 pictures,
  1,945 held; the walk with cap 30 saved: 0 cap skips.
- **Not checked / not built**: his Mac (Firefox, WebGPU) and the PC; a live host + guest pair (the seat's label is read off
  `window._NET.role`, by code only); idle / moving / acting are not told apart inside `play`; the portrait renderer's own loop and
  the work before a callback are not timed; nothing reads the table by itself yet (a regression flag is a later job).
- **Undo**: revert the PR (measurement only; nothing else reads `_fm`). The dip log's own switches (`EW_DIP_OFF`, `EW_DIP_FIGHT_SKIP`,
  `EW_NO_PERF_BEACON`) work as before.

### THE FRAME METER, THE 12-18 CHECK (mondo: "i think we did job 01 already. are we ready for job 02?"; his F3 in the city)
His PC's rows are in D1 (`perf_beacons` 252-282, Firefox 162 / Windows / WebGPU, 60 Hz, FPS cap OFF in every row), so job 01's "target
hardware" check is done from them: `mode` reads `walk` and `battle cpu`, `fm` counts match, `hz` reads 60 wherever the page keeps up.
Two faults of the meter showed in his F3 ("Steadiness (settled play, 527 s of the last 60 ... worst 482347 ms", a dip "1250.3 s"
long with a 511,935 ms gap, under "the tab hidden 2x (1520 s)"; "screen ~15 Hz", target 66.7 ms). Both fixed in the meter itself:
- **A CALLBACK BEHIND A HIDDEN TAB IS NO PICTURE.** Firefox does not park a hidden tab's animation loop: it runs it 1 s apart, then
  2, 4, 8 ... 512 s (511,935 ms is that last step). The first of those took the meter's 'hidden' break off and each later one was a
  "picture" with a gap of minutes. Chromium parks the loop, and job 01's hidden check held the loop by hand, so it never showed.
  `_fmEnd` now reads `document.visibilityState`: hidden = counted in `skHid` (F3 "the tab hidden N", `frameMeter().hiddenCallbacks`,
  beacon `hid[3]`), no picture, no gap, the break stays on; the dip log and the lens drop those callbacks' JS. The game still runs
  those callbacks exactly as before (nothing about what is drawn or when changed).
- **THE SCREEN IS THE FASTEST RATE THE PAGE WAS EVER GIVEN.** `_fmHz` read the callbacks' spacing, so a page at 4 FPS said "screen
  ~15 Hz" (rows with `hz` 13 to 38 are this) and the target, and so `late`, were measured against the game's own slowness. It now
  keeps the fastest common rate seen this session (`hzTop`, looked at every 256 callbacks); `_fmHzNow` / beacon `hzn` = the rate
  right now, and F3 says both when they differ. Limit: a page that is never fast enough once (not even in the menu) still reads low.
- Clock check: two new cases in `node playtest_meter.js --clock` ("17 min hidden, Firefox still calls 10 times": 600 pictures, 610
  refreshes, worst 17 ms, hidden 1x; "60 Hz screen, the page down to 4 a second": screen 60 Hz, 240 of 240 late). All pass.
- **Read with care, not fixed:** (1) rows 265-278 say the city ran 58 FPS on 12-16. Their parts hold no `scene: classic draws` and 9 ms
  of JS: that was the black screen after the lost device. A picture handed to a dead device still counts; tell it by the parts list
  and `ge`, never by `fps` alone. (2) A screen lock or sleep that fires no visibility event reads as a freeze. (3) "N s of the last
  60" is the sum of the gaps that END in the last 60 s, so one real long freeze makes it more than 60.
- Token `20261218-framemeter-02-cors`, renderer stamp `12-18 a hidden tab draws no picture`.

## THE PACE (2026-12-19, the master plan's job 02; mondo: "a consistent 30 FPS beats an inconsistent 60")
ONE timing rule decides whether a callback draws, for the fight and the walk: three-renderer.js `_fpGate(loop, ts, cap)`, the block
between `/*EW-FP-BEGIN*/` and `/*EW-FP-END*/` (right under the meter). The master plan's Job 02 record has the five lines.
- **What was wrong.** The fight's limiter asked `performance.now() < due` against an exact 33.333 ms grid. On a 60 Hz screen with a
  clock rounded to the millisecond (Firefox) the callback at 33 ms was "early" by 0.33 ms and skipped, the picture came a refresh late
  (50 ms), and the grid asked for the next one 17 ms after it: gaps of 50 / 17 / 33, a third of the pictures late at "30 FPS"
  (`node playtest_meter.js --clock --old`: 100 of 300). After a hitch it drew every refresh until the grid caught up (up to 250 ms of
  them). The walk did not read the cap at all.
- **The rule.** The time is the animation callback's own timestamp (`setAnimationLoop` hands it to `renderFrame(ts)` and
  `_hqFrameGuarded(ts)`; `_fpTime` falls back to the clock when it is missing or over a second off). Where the cap divides the
  screen's rate (the meter's `hzTop`: 30 on 60 / 120 / 240, 60 on 120 / 240) a picture is due a whole number of refreshes after the
  last DRAWN callback, with half a refresh of give: the slot is anchored on the picture, so a late one is followed by a full gap,
  never a short one. Elsewhere (144 Hz and a 60 cap; a rate not read yet; a rate read wrong) the slots are a 1000 / cap grid with
  1.5 ms of give, and a picture over a refresh late starts the grid again from itself. A cap at or over the screen's rate skips
  nothing. It starts again on a cap change (`setFpsCap` -> `_fpReset`), a change of loop, a hidden tab, and all through the walk's
  load.
- **Hidden tab.** Firefox still calls a hidden tab's loop 1 to 512 s apart. Those callbacks PASS the gate (as they always did: timers
  and the online relay may lean on them), the meter counts them as hidden, and the first callback with the tab showing draws.
- **The walk obeys the cap** once its card is down (`H.ready`); never under the card (the load's slices ride the callbacks). A skipped
  callback runs nothing of the frame: the walker, the people and the camera move by `dt` = the time since the last frame that RAN (at
  most 50 ms), so the speed is the clock's. What rides the walk's frames by COUNT (the static batch's steps, the chunks' attach, the
  near sheets' uploads) gets half the turns at a 30 cap on a 60 Hz screen: the same as a machine that draws 30 by itself. Not measured.
- **Not capped** (as before): the menu's loop and the team room's. The dev sim's own throttle (`lab`) is untouched.
- **The meter's readers.** `_fmTarget` = the cap's gap in the walk too; the beacon's `capOn` is 1 in both; the dip log's 30-cap rule
  (a dip opens at 58 ms / under 26 FPS) covers the walk.
- **Old way:** `window.EW_PACE_OLD = true` (the fight's old limiter, the walk uncapped).
- **Proof.** `node playtest_meter.js --clock` runs the game's own block on a mock clock, 25 checks: cap 30 at 60 / 120 / 59.94 Hz, on an
  exact and a whole-millisecond clock and with callbacks +-2 ms off = 300 pictures 33 to 34 ms apart, 0 late; a 100 ms hitch = one
  long gap and no gap under 33 ms; a 60 cap on 59.94 / 60.05 Hz = 0 skips; 144 Hz + cap 60 = 600 pictures, 13.9 or 20.8 ms apart (two
  or three refreshes: the meter calls the 20.8 ones late, which is what that screen can do); cap 30 -> 60 mid-run; back from a hidden
  tab; the walk = 180 pictures + 180 skips in 6 s, none under the card. `--clock --old` = the limiter it replaced.
  `node playtest_meter.js --walk --pace` (cloud Chromium, the draw swapped for nothing so the callbacks come at 60 a second; DOOR HQ
  Central Egress, W held 3 s): off 2.378 and 2.400 squares a second, 60: 2.399 and 2.401, 30: 2.397 and 2.412; at 30: 180 callbacks,
  90 pictures, 90 cap skips, middle gap 33.4 ms, 1 late (a 53 ms callback of the cloud's). `node playtest_meter.js` (VS CPU): the
  meter's callbacks and pictures equal the probe's own in all six windows. In the cloud a fight's callbacks never come faster than
  30 a second (even with `--pace`), so the cap skipping IN A FIGHT is proven by the clock check and by the walk (one function), not
  seen in a browser fight. Logs: project files `frame-pace/`.
- **His PC before** (rows 285-290, 12-19, cap OFF): a VS CPU fight 33 to 39 FPS settled, middle gap 25 to 28 ms, 1 % worst 37 to 71 ms,
  2,213 of 2,345 pictures late for a 60 Hz target; DOOR HQ Central Egress 19 to 31 FPS. No cap 30 row exists from before this build.

## THE RAIN IN ONE DRAW + THE ONE SIDE (2026-12-21, the master plan's job 03)
mondo's fight of 12-21 (D1 rows 329-340, Bermuda, 5v5, cap 30): 22 to 24 FPS dry, 18 to 21 from round 2 on, 23.6 in the minute the storm had
stopped. `hk` named it: 114 loose top-level `Mesh` = three-vfx.js's rain pool (90 drops + 24 splashes), each its own Mesh and material. The
same jump of ~130 groups stands in rows 321-323 (unnamed there).
- **THE RAIN IN ONE DRAW** (three-vfx.js `_rainGroup` / `_rainFlush`): the slots keep the simulation, sizes, spin, colour and opacity; a
  slot's `mesh` is a pose (an Object3D in no scene) and every live one is written into an InstancedMesh per (sprite, blend), named
  `fxRain:…`, renderOrder 103, far drops first. No `_ew_fxBatch` / `_ew_fxPool` mark: the rain goes with the world in the void stage and
  the Shadow Realm, as before. A group empty for 20 s is freed. Off (reload): `window.EW_NO_FX_BATCH`.
- **THE ONE SIDE** (three-renderer.js `_ewOneSide` / `_ewFlatGeo`, used in the `renderObject` wrap): three draws every see-through two-sided
  material TWICE (`material.transparent && side === DoubleSide && !forceSinglePass`: back faces, then front). A flat shape shows one side
  only and light that only adds (AdditiveBlending, no depth written) sums the same in any order: both are drawn once now. Not taken:
  skinned pieces, shape keys, own vertex code, instances (unless they only add), stencil writers. Live switch: `window.EW_TWO_SIDES = true`.
  The effect batches (`_batchMaterial`) say `forceSinglePass: true` themselves, so the classic renderer gains it too.
- **So `gq.dc` under-counted**: it counts pieces asked for, and a two-sided see-through piece was two draws. `gq.os` = pieces drawn once by
  this rule, `gq.db` = still drawn twice, a picture.
- A NEW SEE-THROUGH TWO-SIDED MATERIAL on flat cards or instances of cards that all face the camera: give it `forceSinglePass: true`.
- Proof `playtest_oneside.js` (one held frame, new / old / new; compare with `playtest_onetwin_diff.py shots/oneside`), Firefox WebGPU, Proving
  Grounds, real GPU draws a picture: thunderstorm 553 -> 322, tesseract storm 611 -> 329, blood rain 563 -> 336, blizzard 576 -> 349. Pixels
  apart new vs old 1,250-1,627 of 921,600; new vs new 1,162-1,786 (the HUD's own motion): no difference beyond the noise.
- **TRIED, DROPPED (12-21): THE NEAR FIRST.** The held room bundles replayed nearest first in place of arrival order: same picture, no gain (ten pairs in turn, 1,280 ms against 1,287 on the
  software card). Found on the way: most of a room's groups are empty recordings in the other passes. Patch: project files `job03-near-first/`. `playtest_fill.js` = what each part of a fight costs the card.

## THE ONE TWIN (2026-12-21, the master plan's job 03: a unit's twin draws joined, same look)
Every mesh piece of a unit's model was drawn three times (body, see-through twin, outline twin: "WHOSE DRAWS" below). On mondo's PC a
draw costs about 0.13 ms of JS, so the count is the lever. three-renderer.js `_oneTwinWear(m, o)` (called where the twins were built,
`_buildUnitEntry`'s model attach) now lays a body's twins:
- the pieces that CAN share a draw (`_oneTwinCan`: position + normal, no shape keys, not instanced, an attached bind) wear ONE x-ray twin
  and ONE outline twin: `_oneTwinMerge` lays their vertices end to end in one geometry (position, normal, skinIndex, skinWeight, a 32-bit
  index) and draws it as ONE SkinnedMesh under the model root. A skinned piece keeps its bones + weights; several skeletons / bind poses
  sit side by side in one bone list (each inverse = the piece's boneInverse x its bindMatrix, the joined mesh's bind = identity). A loose
  piece is weighted whole to ITSELF as a bone (inverse = identity), so it follows its node exactly. One skeleton + one bind + nothing
  loose = the pieces' own Skeleton is used as it is (no second bone texture). A mirrored piece's triangles are turned.
- the rest keep a pair a piece exactly as before (`_oneTwinPiece`): shape keys (`_twinFollowParent`), a one-piece body, `def.neon`.
- the same materials (`_makeModelSilhouetteMaterial` / `_makeModelOutlineMaterial`), renderOrder 1 and 3, flags `_ew_silhouette` /
  `_ew_teamOutline` (+ `_ew_oneTwin` = the record), all in `entry.modelSilMats` / `modelOutlineMats`: every recolour, re-stamp, fade,
  hide sweep and the rig carry-over work unchanged. A new material is made "as the unit's others stand now" (`_oneTwinMat`).
- per drawn frame (`_oneTwinHook`, the joined mesh's onBeforeRender, once a frame): each piece's geometry / position attribute /
  skeleton / can-join is compared with what was laid (changed = laid again next task, one body a task, `_oneTwinAsk`), and each
  piece's shown-ness up to the model root (hidden = its triangles folded to index 0 in the joined index, `_oneTwinIndexPart`). N pieces
  a unit, never a scene walk (RULE #1e).
- LAZY: `_oneTwinWear` only adds two empty stand-in meshes; the first DRAW of one asks for the real pair. Walkers, townspeople, crowd
  bodies (their twins are hidden) never build it.
- the Last Stand aura (`_lsAuraBuild`) hangs its shells on the joined hull (3 a unit); a re-lay (`rec.gen`) makes the aura rebuild.
- owned: the joined geometry (`_ew_shared`, so a clone's sweep leaves it) + a bone list made here; freed in `_oneTwinDrop` from
  `_disposeModelRig`. The record rides the rig (`rig.oneTwin`) and the model root (`m._ew_oneTw`).
- `window._ewOneTwinStat` = { units, joined, own, lays, verts, ms, fails, old(on) }: `old(true)` lays every standing body the old way
  NOW, `old(false)` joins them again (the proof's switch). `?twins=old` / `window.EW_TWINS_OLD` = the old way from the start.
- A NEW PIECE-WISE TWIN (anything that hangs a shell on each piece of a unit): hang it on the joined hull when `o._ew_oneTwin`, as the
  aura does. A model whose code swaps one piece's twin geometry by hand: set `piece._ew_noOneTwin = true` before the unit is built.
- Probe: `EW_PROBE_GL=webgpu RACES="honda civic,boltzmann brain,succubus:female,demiurge" node playtest_onetwin.js`, then
  `python3 -I playtest_onetwin_diff.py shots/onetwin`: the same held frame joined / old / joined, the draws of each, the pixels apart.
  Measured 12-21: 262.8 draws a picture -> 159.6 (twins 112.8 -> 9.6); the board 0 px apart joined twice, 44-231 px joined vs old (where
  two pieces' rims cross: the old order among pieces followed the camera on WebGPU, the joined order is the pieces' own).
- Not done: the BODY pieces (the Sedan's 36), the mask passes' unit draws. Master plan "Job 03, the one twin".

## WHOSE DRAWS + THE TWINS TEST (2026-12-19, the master plan's job 03, first pass; measurement only)
His PC's cap 30 fights (rows 295-307) run 16 to 24 FPS by themselves: JS 26-49 ms a picture and `gw` 60-90 ms, both following
`gq.dc` (115 draws = 39 FPS, 170-260 = 16-24). Cloud count of a standing fight: every mesh piece of a unit is drawn three times
(body, see-through twin at renderOrder 1, team-outline twin at renderOrder 3); the Sedan's 31 pieces are ~110 draws.
- The beacon's `gq` carries `tw` (twin draws a picture), `ub` (unit bodies), `sk` (skinned among both), counted in the
  `renderObject` hook beside `dc`; a fight's row carries `arena` (`_hqBattleRoom().roomId`) and `party` (player:race).
- THE TWINS TEST: `?twins=off` in the address (that page only, not saved; the row says `two: 1`) skips every draw of an object
  marked `_ew_silhouette` (both twins). A test switch like `?lamps=N`, not a setting.
- playtest_perf.js `--q=<more of the address>`.
- Not built: one merged twin a unit (3N draws -> N + 2). The master plan's "Job 03, the first pass" has the table and the plan.

## THE VIDEO MEMORY COUNT + THE CITY'S GPU COPIES (2026-12-15, mondo: "i cant even get the game to fucking load properly on my pc")
mondo has no MacBook any more: he plays on a Windows PC, Firefox 159, WebGPU, 1920 x 995. His beacon rows 249 + 251 (Disaster City):
the load 200-270 s, single stalls of 22-38 s, then 68 / 179 GPU errors whose first says **"Out of Memory"** (`Texture::create_view ...
invalid`, `Queue::write_buffer Buffer ... invalid`). Small DOOR HQ rooms ran 58 FPS on the same PC. The M1's 16 GB shared memory hid it.
- **THE VIDEO MEMORY COUNT** (three-renderer.js `_ewVramWrap`, hung on the WebGPU device in THE CORE ADAPTER's requestDevice): every
  texture and buffer the device makes is counted at its real size (format block x w x h x layers x levels x samples) and taken off at
  `destroy()`. A sum, never a scan. `ThreeRenderer.vram(top)` = now, the high mark, the biggest names (an unnamed sheet is listed by
  format and size), MB by format. The beacon carries `vr` = [textures MB, n, buffers MB, n, compressed MB, high mark MB, top 3 names,
  top 3 formats]. Off: `?ew_vram=0`. WebGL has no hook (empty there).
- **THE GRAPHICS CARD** (`_pbGpuCard`): beacon `env.card` = WebGL's unmasked renderer name (Firefox rounds it, "X, or similar") plus
  the WebGPU adapter info when it says more. Query: `json_extract(body,'$.env.card')`.
- **WHAT THE CITY HELD** (cloud, Chromium WebGPU on SwiftShader, `playtest_perf.js --nodraw`, the count above): 3.2 GB of textures and
  still climbing when the cloud browser itself ran out of memory in the warm. By format: rgba8unorm 1.58 GB, bc7 0.47 GB at 2 GB. The
  KTX2 path worked (BC7 picked on desktop, as it should); it just covered a quarter. Copies of one sheet were small (~140 MB).
- **THE ROOT**: 107 city props (100 Meshy props in `Assets/world/props/meshy/`, the elbolilloduro interiors, the playground pack,
  a few `Assets/misc/`) wear 2048 px sheets whose optimized copy was an old `.opt.glb` SIBLING with WebP sheets (small to download,
  full RGBA on the card: 21 MB a sheet). THE GPU GAIN (12-02) only re-did files OPTIMIZE_KEPT.json listed, never these.
- **THE FIX**: `find-unoptimized.js --fix --gpu --redo --keys <the 107>` made KTX2 copies of 104 (3 keys were pre-move paths), all through the tool's own `--check`, uploaded to `Assets/opt/`, `alt` rows in ASSET_MANIFEST.json. Sheets compressed, never
  repainted or resized. **THE GPU COPY FIRST** (`_asResolve`): a file whose sibling copy is not KTX2 and whose `alt` copy is wears the
  `alt` one where KTX2 transcodes (before, a sibling always won and the new copy would never load).
- A second cloud run found 8 more (closed bitmaps had hidden them from the first list; `Assets/misc/ebd_*` is
  `Assets/world/packs/elbolilloduro/` after EW_ASSET_MOVES): 112 copies in all, 0 failed the check.
- **AFTER** (same probe): the city loads to the end in the cloud and settles at **2.6 GB** of textures (before: past 3.2 GB and the
  browser died in the warm); model sheets still uncompressed ~0.3 GB (from ~1.5 GB). What is left: ~0.37 GB of pictures drawn in
  code (signs, plates, sheet stacks), the PSX packs' small sheets (kept on purpose), 3 files whose KTX2 copy still loaded the
  original once (elbolilloduro pizzeria inside / open, playground sandbox: not chased). Proof picture, original (top) vs the
  copy (bottom), three 0.186.1: project files `pc-windows-vram/props_original_top_vs_gpu_copy_bottom.png`.
- find-unoptimized.js: `--keys` naming a folder and its sub-folder listed each object twice (two jobs on one file); now once.
- The list of city files with uncompressed sheets came from the probe reading `_miscModelCache` (each file's open sheets); the
  283 files with sheets under 1024 px (the PSX packs' pixel art) were left alone on purpose, as on 12-02.

## THE NEAR SHEETS + THE LEFT ROOM'S SHEETS + THE HONEST CARD (2026-12-16, mondo: "still stuck. why does it say 1126/1126 files if its still not loading?")
His PC: Radeon RX 470, **4.0 GB** of its own video memory, 1.0 GB of it in use before the game starts (his Task Manager), 24 GB of
system RAM (which a discrete card cannot draw from: past its own memory Windows pages pictures through system RAM, the 25 s GPU
stalls of beacon row 252, and creations fail with "Out of Memory"). Firefox names the card "Radeon R9 200 Series, or similar".
Beacon row 252 (after PR #2998): 3.77 GB of pictures + 0.30 GB of buffers, 353 GPU errors, `load.steps "0 props, 25784 warm"`,
ready never set: the warm-up under the card has no time limit and each of its frames took seconds once the card was full.
- **WHAT WAS FOUND, measured in the cloud** (`playtest_perf.js --init=<hook>` on GPUDevice.createTexture + a read of the scene:
  every GPU picture by what wears it; listing in project files `pc-load/`):
  1. Entered straight, the city holds 2.54 GB. The warm-up sends EVERY sheet of the 504 m room whole: ~770 MB is furniture inside
     closed buildings (`hq_room_props`, drawn only within 40 m), the rest props far off wearing 2048 px sheets.
  2. Entered the way he does (DOOR HQ first, then the city) it holds **3.26 GB**, with his own signature (1.09 GB of unnamed
     1024 px rgba8, 0.32 GB of 1254 px): **1.9 GB of pictures that nothing in the city wears**. A room that is left hands its
     files to the file store, the store keeps their sheets with the GPU copies, and THE MEMORY BUDGET only drops idle files later.
- **THE NEAR SHEETS** (three-renderer.js `_ns*`, WebGPU, rooms cut in chunks): a card draws a far thing from the small levels
  of its picture. Each chunk (prop chunk, closed room, door chunk) and each person keeps the list of sheets its pieces wear with
  size factor = piece size / its reach across the sheet (`_nsUse`, `_nsUvE`); from the camera's distance each sheet is held from
  the first level that still gives `NS.margin` (8) x the pixels its nearest wearer shows, never under `NS.floor` (256 px), and
  takes its higher levels as the camera nears (`_nsEval` every 120 ms over the lists, never the scene; ups 4 ms a frame).
  NOTHING IS RESIZED OR REPAINTED: a KTX2 copy uploads its own levels from k down (`_nsUpload`, mipmaps sliced for the call);
  an image goes up whole, the GPU makes its levels as always, the levels from k down are copied GPU to GPU into the copy that
  stays and the whole one is freed. `texture.image` is never changed. A sheet anything outside a chunk wears (shell, ground, sky,
  walker, a fight's units, any other scene: THE FRONT DESK's arrivals) is pinned whole; so is a sheet no chunk listed, a sheet
  under 512 px, a sheet with no levels, a canvas drawn twice in ten seconds. A changed level lets the GPU copy go
  (`Textures._destroyTexture`, THE FREED SHEET HEAL rebinds) and marks its chunks' recordings (`_ew_bunDirty`).
  The lists are read at the room's build (`_nsBuild`, called by `_hqWarmWholeNew` BEFORE the warm-up sends anything).
- **THE BUDGET** (`NS.budgetMB` 2300, `?ew_vram_mb=`): THE VIDEO MEMORY COUNT over it cuts the spare round far sheets a step at a
  time (8x down to 2x the pixels shown); back up after 20 s under 65 %.
- **THE LEFT ROOM'S SHEETS** (`_nsSweep`): on entering a chunked room and again at its build, the GPU copy of every sheet nothing
  in the room's scene wears is let go (only the GPU copy: the picture stays in the store; drawn again = sent again by three).
  Never a target, a stack, a film, a closed picture. Leaving a chunked room gives back the copies held low (`_nsForget`).
- **THE HONEST CARD** (map.js `_hqLoadTick`, `gate().settleP`): once the files are in the line says
  "building <room> · all N files are in · step k of 4: <what is running> · NN%" and the bar is the whole load (files = its first half).
- Counts: `ThreeRenderer.nearSheets()` (owners, sheets, held, byLevel, ups, downs, copies, slices, swept, sweptMB, step, sent = MB
  sent by kind: comp / bmp / img / canvas, 1k / 2k, P pinned · L listed · U nobody listed). Beacon `ns`. `nearSheets(false)` = every
  sheet whole again (the proof's switch); `nearSheets('spots')`. Off: `?ew_near=0`, `window.EW_NO_NEAR_SHEETS`, `EW_NO_SHEET_SWEEP`.
- Probe: `playtest_near.js` (the same spots with the near sheets on and off, the memory both ways).
- NOT merged: PR #2999 (a `?ew_tex=512` switch that shrinks sheets: against mondo's rule, nothing is shrunk).
### THE FREES UNDER THE CARD + SMALL FIRST + THE COUNT SEES THE LATE FREE (same day, later: the traced DOOR HQ -> city session)
- **THE ROOT OF HIS OUT OF MEMORY.** three's texture destroy is deferred to "the next frame's first render" (`_ew_freeLater`,
  drained by `_ewGpuFreeLater` in the outer render). Under a load card NO frame renders, so every picture the left room gave
  back stayed on the card for the whole load of the next room: DOOR HQ's 1.66 GB sat beside all of the city's own. `_hqGateTick`
  (between frames, under the card) now destroys the whole queue. Traced: leaving DOOR HQ the card goes 1,701 -> 110 MB at once;
  the city then builds from there (about 1.15 GB of pictures when the cloud page ended), where the same session passed 3.2 GB.
- **THE COUNT WAS WRONG TOO.** `_ewVramWrap` hangs its own `destroy` on each GPU texture; the late-free wrapper wrote over it,
  so a freed picture never left `ThreeRenderer.vram()` / the beacon's `vr` (it only ever grew). The late free now runs whatever
  destroy the texture carried. Every `vr` number before token 20261216-near-01 overstates what was held after any room change.
- **SMALL FIRST** (`_nsProvK` / `_nsProvEnd`, off `window.EW_NO_SMALL_FIRST`): a big room's pieces are drawn under its card as
  they join, so each sheet went up whole before the room's one read; until that read a sheet goes up from its lowest kept level,
  then the read sends near ones whole and anything no list holds goes back whole. Counts `prov`, `provBack` in `nearSheets()`.
- **A third sweep** when the big room stands (`_nsSwept2`). Dev: `window.EW_NS_TRACE` + `ThreeRenderer.nearSheets('unworn')`
  (the pictures on the card nothing in the walked room wears, by the scene that sent them; a whole walk, never on a timer in play).
- The cloud cannot finish a DOOR HQ -> city session: the PAGE's own memory passes 5 GB of JS heap about 300 s in and the
  container kills it (not the GPU). A city entered straight finishes. Not looked into here.

### THE PROOF RUN'S FIVE FINDS (same day, later still: playtest_near.js, new way against old way, drawn)
- **THE PIECE KEEPS ITS SHEET** (`_ewGpuSafeTextures`, `TXk._destroyTexture`; old way `window.EW_BIND_RELEASE_OLD`): three 0.186's
  `Textures._destroyTexture` RELEASES every binding that samples the texture (`_texture = null`). Right for a texture gone for
  good; this game lets a GPU copy go and uploads it again. A released binding never rebuilt its bind group, the piece kept
  drawing the freed copy: "Destroyed texture used in a submit" and a torn frame. Caught on the device (the stale group's first
  sampled binding read `texture: null`). Now: the bind groups are taken aside for three's call, their caches cleared, their
  bindings RESET, and each is marked `_ew_stale`; `B.draw` updates a stale group before it is set. This is not only the near
  sheets: every free-and-reuse (the memory budget, a left room) went through the same hole.
- **A level change RE-RECORDS** (`_nsBunDirty` sets `_ew_bunFree`): `_ew_bunDirty` alone only has a group CHECKED, and a new GPU
  copy changes no hash. Every wearer's parent is kept a sheet (`_ns.wp`) and walked up from.
- **A joined batch and a rigged body WEAR their sheets**: `_nsUse` skipped `_ew_hqBatch` (the gym's floor was held at a far
  chunk's level) and read a skinned mesh as centimetres (the walker's own 2048 sheet at 256, two metres away). Batches are
  measured like any piece; a person / skinned piece counts as two metres across its sheet; an unowned batch pins.
- **THE SWEEP IS ONLY UNDER THE CARD** (`_nsSweep` returns when `H.ready`; `window.EW_SHEET_SWEEP_IN_PLAY` = the old way): in play
  it let go the sheets of building insides that were not attached at that moment, and the gym drew without its ring after a
  jump across the city.
- **THE RARE WHOLE READ**: a desk overflow no longer re-reads the room every frame (seven in a row, 0.3 s each, one 10 s):
  cheap road at once, the whole read at most once in 20 s, and a whole measure in play is applied a few sheets a frame.
- The acceptance check: `ThreeRenderer.nearSheets('here')` = every shown piece within 12 m of the camera that wears a lowered,
  missing, stand-in or dead sheet. It must be empty; the probe prints it at every view.
- Cloud numbers, city entered straight, drawn, 1280x720: OLD 2,570 MB pictures + 450-500 MB buffers = 3.0 GB; NEW 1,740-1,765 MB
  + the same buffers = 2.2 GB. DOOR HQ first: the old way kept HQ's 1.7 GB on top of that.

## THE UNDRAWN SHAPES LEAVE THE CARD + A REFUSED SLAB IS NOT A LOST FRAME (2026-12-17, mondo's PC, same thread)

mondo 12-17 on build geoslab-01: "getting better, not all black but still frozen and things not loading. can still move around ...
the minimap showing me moving, but the screen is still frozen" (8 FPS, 1654 calls, MEM 2015/700 MB).

HIS ROW 281: pictures 1,520 MB (2,386; rgba8 988, bc7 316), buffers 587 MB in 283 real buffers (133 slabs, 95,118 ranges = the WHOLE
city's shapes: the 12-16 "49,868" was a count taken mid re-send), peak 2,108 MB, the near sheets already at step 4 of 4. 259 GPU
errors: first "Out of Memory", last "In CommandEncoder::finish, label = 'renderContext_9' In a set_index_buffer command Buffer with
'ew_geo_slab_76' label is invalid". So: (1) his real limit is about 2.0 GB counted, as rows 260-263 said; (2) ONE refused slab made
every pass that bound a range of it invalid, so no new picture was shown while the game ran: the freeze. The 8 FPS is those failing
frames. (3) A cloud city whose device was lost and rebuilt re-sends only what is drawn: 250 MB of pictures and 240 MB of shapes at
step 0. Everything above that is held because the warm-up under the card drew it once.

THE FIX (three-renderer.js, in THE SHAPES IN A FEW BUFFERS; `_ewGeoFrame`, `_ewGeoBack`, `_ewGeoBad`, `EW_GEO_PARK`):
- PARKING. Each range keeps when a pass last bound it. When the card holds over 80 % of the near sheets' budget, a range no pass
  bound for 20 s (6 s over the budget or after a refusal) gives its bytes back to the slab; the next bind sets it down again and
  sends the whole array with three's own `updateAttribute`, before the draw (at most 6 MB / 500 ranges a frame; past that the range
  draws from the zeros for that frame). A slab under 40 % full is emptied so the memory returns. A range bound by a render bundle
  is pinned (the recording names slab + offset). Not a scene scan: 500 ranges of a list a frame (RULE #1e).
- THE REFUSAL. A slab is made under an out-of-memory error scope; refused, it is dropped and its ranges park. With no room, a parked
  range binds `ew_geo_zeros` (4 MB of zeros, made at start): the draw paints nothing and the frame is valid. Asked again after 2 s,
  doubling to 30 s. Recorded groups re-record.
- Off: `?ew_geopark=0` / `window.EW_NO_GEO_PARK`. Beacon `gs` gains [.., parked, parks, backs, blanks, refused, emptied].
  Probe hook `ThreeRenderer.geoRefuse(n)`; playtest_near.js `--eval=<file>` (+ soon.png / later.png).

CLOUD: DOOR HQ lobby at `?ew_vram_mb=600`: 2,360 ranges parked, 349 back, same picture, no GPU errors. `geoRefuse(3)`: 2,397 ranges
parked at once, 0 GPU errors, props blank for the wait and back after it. The city cannot be read whole in the cloud any more: the
cloud's own device dies at room-ready on main (with or without this).

THE SAME BYTES OR IT STAYS (12-17, PR after #3011; the fault was live in geopark-01 for about two hours). The first look-away-and-
back proof (Came A Lot, `--back=25000`) came back with a huge garbled rock: a range that had been WRITTEN AGAIN after its start (a
moving / instanced shape) did not come back right from its array. Now a range parks only if (a) nothing wrote it after its first
send and (b) its array still sums to the bytes first sent (`_ewGeoSum` / `_ewGeoSame`; a padded attribute never parks). What comes
back is byte for byte what the card held. Same run after: before / back pictures 1.8 % apart (the day clock), no GPU errors.

THE UNDRAWN SHEETS LEAVE THE CARD (`_tpFrame`, `_tpStamp`, `EW_TEX_PARK`, the same PR). The draw stamps the sheets its piece samples
(`B.draw`, at most every 0.4 s a piece). Over 80 % of the near sheets' budget, a sheet of `_ns.gpu` no draw sampled for 30 s (10 s
over the budget) gives up its GPU copy (`TX._destroyTexture`, 6 a frame, 80 looked at); the draw that samples it again sends it
again first (THE FREED SHEET HEAL at the draw). Never: what `_nsFreeOk` refuses, the scene's background / environment, a sheet drawn
inside a render-bundle recording (`B.beginBundle` .. `finishBundle`: pinned), anything under a load card. Unlike the 12-16 in-play
sweep it asks "was it drawn", not "does something attached wear it". Off: `?ew_texpark=0` / `window.EW_NO_SHEET_PARK`.
Read: `ThreeRenderer.sheetPark()`, beacon `tp` [parked, MB, pinned, on the card]. Cloud (Came A Lot at a 600 MB budget): 173 sheets
(106 MB) and 2,721 ranges parked while looking away, the first view back the same. NOT seen in the city (the cloud cannot hold it):
read his rows after 281 (`tp`, `gs`, `vr`, `ge`). A refused TEXTURE can still cost frames (not handled).

## THE SHAPES IN A FEW BUFFERS + NEVER LEFT BLACK (2026-12-16, mondo's PC, thread "DC load fix")

mondo 12-16, build fronts-01, Disaster City on his Radeon RX 470 4 GB (Windows, Firefox 162, WebGPU): "it finally made it past the
loading screen but everything is still black", then "audit and diagnose what the fuck the problem is".

THE AUDIT (his rows, `perf_beacons` 279-280). The city is 1,064 m x 756 m (0.80 km2, 0.31 square miles). When it went black the card
held 2,307 pictures = 1.17 GB and **49,868 GPU buffers holding 0.29 GB** (about 6 KB each: 12,650 shapes, one buffer an attribute and
one an index), 57,034 meshes. The load took 260 s, the device was lost 3 times in it (123,477 buffers and 7,461 pictures sent), 1,682
GPU errors starting "Out of Memory", then draw calls 0.

THE ROOT. On Windows Firefox draws through Direct3D 12, where a buffer is placed in its own slot of whole 64 KB steps (wgpu-hal dx12
`suballocation.rs` places every buffer with the size and alignment `GetResourceAllocationInfo` gives; for a buffer that is 64 KB). So
49,868 buffers cost about 3.0 GB of the card, not the 0.29 GB THE VIDEO MEMORY COUNT showed: the city asked for 4.2 GB of a 4 GB card.
wgpu also refuses an allocation when the process nears the budget Windows gives it, which is why "Out of Memory" came under 4 GB. All
the picture cuts before this (the KTX2 copies, the near sheets, one copy a picture, the sheet copies) cut the smaller part. The same
rule explains DOOR HQ's lobby (rows 260-263: 1.8 GB pictures + 9,085 buffers = 0.57 GB more). This is read from documented Direct3D 12
/ wgpu behaviour and his numbers; no Direct3D 12 machine was at hand to measure it. The "texture is invalid" lines and the 227
"image could not be decoded" (`tf`) come with the device deaths.

THE FIX (three-renderer.js `_ewGpuGeoSlab`, `_ewGeoAlloc`, `_ewGeoPatchPass`). Every vertex / index buffer of up to 512 KB is a range of
a 4 MB GPU buffer. three's own `createAttribute` still makes, pads and fills it: for the length of that call `device.createBuffer`
hands out a stand-in (`{_ewGeo: slab, off, size}`, with `getMappedRange` / `unmap` / `destroy`); `queue.writeBuffer` and the pass /
bundle encoders' `setVertexBuffer` / `setIndexBuffer` turn a stand-in into (slab, offset, size). Freed ranges join their neighbours;
an empty slab is freed through the late frees. Storage / indirect buffers and bigger ones keep their own. The same bytes reach the
same shaders. It is in the one node renderer the game makes (`_ewMakeBoardRenderer`), so every zone, DOOR HQ, battles, the creator.
Old way: `?ew_geo=own` / `window.EW_NO_GEO_SLAB`. Read: `ThreeRenderer.geoSlabs()`, beacon `gs` [slabs, ranges, range MB, free MB,
own buffers, own MB]; `ThreeRenderer.vram().bufCardMB` = the buffers at 64 KB a slot (beacon `vr[8]`).

CLOUD (Chromium WebGPU, HEAD 569a661 + this): city 44,192 buffers / 2,861 MB at 64 KB a slot the old way, 84 buffers / 285 MB the new
way (44,076 ranges in 66 slabs); DOOR HQ lobby 7,860 / 515 MB -> 19 / 46 MB; 11,159 attributes checked, none dead, no GPU errors,
the player (skinned) and the recorded groups draw. The cloud's own device dies once right after the city is ready, BOTH ways
("A valid external Instance reference no longer exists"): not this change; the rebuild then came back by itself with the slabs.

NEVER LEFT BLACK (`_ewGpuRebuild`). The stop after three lost devices a session left the screen black for good. Now: three in any three
minutes, then a 20 s wait and one more build (twelve a session at most); each rebuild after the first takes a fifth off the near
sheets' budget (floor 700 MB). The F3 line shows the true count.

NOT CONFIRMED ON HIS PC YET: read the rows after 280 (`gs`, `vr[8]`, `ge`, load).

## ONE COPY A PICTURE + THE SECOND TRY (2026-12-16, mondo's PC: "its just all black")
His lens in Disaster City: `DEVICE LOST: Out of memory (rebuilt 3x)`, 191 GPU errors, draw calls 0. His beacon rows 260-263: the card
already reports "Out of Memory" in DOOR HQ's lobby at 1.8 GB of pictures + 0.25 GB of buffers, before and after THE NEAR SHEETS.
So HIS REAL LIMIT IS ABOUT 2 GB FOR THE GAME, not the 3 GB the Task Manager suggested (Firefox's WebGPU refuses new memory well
before the card is full). Plan every room for under ~1.5 GB of pictures.
- **THE FIND (cloud census, /tmp probe: every material's texture -> its GPU copy, grouped by `texture.source`):** a wall that tiles
  a picture its own way wears a CLONE of the texture (own repeat / offset), and three 0.186's WebGPU backend sends every clone up
  as its own GPU texture. DOOR HQ's lobby: hq60_panel_wall.png 59 times, hq60_teak_slats 39, aged_beige_office_drywall 25,
  hq60_tangerine 25. 1,001 MB of the room's 1,478 MB of pictures were repeats.
- **ONE COPY A PICTURE** (three-renderer.js `_ewShareJoin` / `_ewShareOwn`, in `_ewGpuSafeTextures`' upload hook; the leave is in the
  `tu.destroyTexture` wrapper): the first clone that goes up WHOLE is the copy (kept per backend, `B._ewShare`, key = Source +
  colour space / format / type / flip / premultiply / levels / size); a later clone runs three's own `updateTexture` with the
  backend's create / upload / mipmap calls stood in for, so it takes the copy and sends nothing; the copy is destroyed when its
  last wearer lets go (a wearer that leaves while others stay calls three's destroy as for a default texture). Never shared: a
  canvas, video, data sheet, cube / array, or a sheet THE NEAR SHEETS holds lowered (`_ew_nsK > 0`, `_ew_nsSmall`).
  Count: `ThreeRenderer.sharedSheets()`, beacon `sh` = [wearers on another's copy, MB not sent twice, joins, leaves].
  Off: `?ew_share=0` / `window.EW_NO_SHARE_SHEETS`. Nothing deleted, resized or repainted.
- **Measured (cloud, WebGPU, 1280x720, the lobby):** 1,612-1,618 MB of textures the old way, 616-627 MB now; the two pictures differ
  in 0.038 % of pixels (project files `pc-load/door-hq-one-copy-old-vs-new.png`).
- **THE SECOND TRY** (`_asTexRetry`, a GLTFLoader plugin every loader gets in `_asWireMeshopt`): his console had fifteen
  "THREE.GLTFLoader: Couldn't load texture blob:…" in a row; the cloud's Firefox (WebGPU, both menu scenes) had none, so the cause
  on his PC is NOT KNOWN yet. Until now one refusal left the model bare for the session. Now a refused picture is asked for twice
  more, then through a plain image element; `ThreeRenderer.texFails()` and the beacon's `tf` = [refused, healed, lost, first
  reason] name the reason on his next row. Old way: `window.EW_NO_TEX_RETRY`.
- data.js `_mfRegisterAreaDeltas`: a board for a room `DOOR_HQ.retired` sends elsewhere is skipped quietly (13 warnings a page load).
- **THE BLACK SCREEN, read (rows 264-278):** Out of Memory -> device lost -> `_ewGpuRebuild` sends the whole room again -> lost
  again; after the third rebuild the game stops (by design, "reload"), draw calls 0 = black. Those rows' `vr` (3.6 GB, 6,120
  textures, 247,338 buffers) was three devices' worth: THE VIDEO MEMORY COUNT never forgot a lost device. Now `_ewGpuRebuild`
  starts the count again (`_ewVram.gen`; a lost device's late frees take nothing off), and a texture's shared-copy entry of the
  lost backend is dropped so the rebuilt one shares again.
- **THE BUDGET 2300 -> 1500** (`NS.budgetMB`, `?ew_vram_mb=`): the city in the cloud (1280x720) holds 1,725 MB of textures at step
  0 and 1,555 MB at step 4 (2x the pixels a far sheet shows, was 8x; run at 1300: no GPU error, nothing lowered within 12 m).
- **THE CITY'S CENSUS (not fixed yet):** 1,175 MB of its textures are uncompressed. Sharing gains 11 MB there (no clones). What it
  holds: every sheet of a SHEET STACK twice (the array `ew sheet stack WxH xN` AND each loose source: 1024 x 1024 x13 138.7 MB
  beside 240 MB of loose 1024 sheets, every sign strip size twice), the same `calm/*.png` file loaded as 2-4 separate Sources,
  hundreds of code-drawn sign canvases, 78,096 buffers = 431 MB. The next cuts are there (about 300 MB of stack twins first).
  `playtest_near.js --q='&ew_vram_mb=1300'` adds to the page's address.
- **THE STACK'S TWINS, TRIED AND NOT SHIPPED (12-16):** freeing the loose GPU copy of a sheet that stands in a stack took 3 MB off.
  Counted (a probe: every texture a live-joined piece wears as `map`, and who else wears it): 752 such sheets on the card =
  539 MB; 564 of them (473 MB) are ALSO worn loose, by `hq_arch` pieces as `emissiveMap`, by `hq_batch` meshes as their own
  `map`, by `hq_edge_land`; only 188 (67 MB) are worn by joined pieces alone. So the stack is not the waste; the waste is that
  these sheets are UNCOMPRESSED (rgba8, 5.3 MB a 1024 sheet; BC7 would be 1.3 MB). The city's real next cut = KTX2 copies of
  the loose `calm/*.png`, `textures/*.png`, `urban/*.png` sheets (and a compressed stack), which is the streaming thread's job.

## THE STREAMED WORLD, STEP 1: EVERY BIG SHEET HAS ITS GPU COPY (2026-12-16, mondo: "why the fuck load the entire fucking world ... fix for the entire game"; "dont fuck with my game")
The game-wide plan (five steps: GPU copies of big sheets, the small sheets + creator files, pictures by distance in every zone, the
budget, files by distance): https://claude.ai/artifact/QduBu7YU8yVFfs8opbKVir. Nothing is deleted, shrunk or repainted in any step.
- **THE CENSUS** (project files `world-streaming/census.js`, no downloads: it range-reads the JSON chunk and each image's header of the
  copy `_asResolve` would pick for every GLB in ASSET_MANIFEST.json; `census_before.json` / `census.json`): 3,265 files, 5,231
  pictures. Before: 2,112 KTX2 (3.5 GB on the card), 715 uncompressed of 1024 px and up (10.5 GB), 2,404 smaller (1.7 GB); all of it
  on the card at once would be 15.8 GB. A copy with WebP sheets is small to download and full RGBA on the card.
- **THE FIX**: `find-unoptimized.js --fix --gpu --redo --keys <296 files>` = every non-creator file with an uncompressed sheet of
  1024 px or more (223 props, 47 unit files, 12 pack files, 8 flora, 4 animation libraries, gear, an animal), the tool's standard
  setting, each copy through `--check`, uploaded to `Assets/opt/`, `alt` rows in the manifest. 294 KTX2 copies; 2 failed the check
  and got the lossless repack (still RGBA). After: 2,769 KTX2, 9.7 GB if all were on the card (from 15.8).
- **Proof** (three 0.186.1, original on top, the copy below, BC7 picked): project files `world-streaming/step1_*.png`
  (`shot.js <out> <zoom> <keys…>` + `page.html` make them for any key).
- **Left for step 2**: the creator's wear + hair (2.75 + 0.56 GB; `_ktxNoCompress` refuses KTX2 there and the lossless pass keeps
  their custom attributes byte-exact, so they need a copy that changes the pictures only), JPEG sheets inside files the optimizer
  kept, and the small sheets (PSX packs: to be compared close up before any ship, `--ktx2 uastc` is the sharper setting).
- Lanes: the Disaster City load thread builds THE NEAR SHEETS (a sheet's top level by the camera's distance to its prop chunk) in
  three-renderer.js; step 3 extends that to every zone rather than build a second one.

## THE ONE SHEET (2026-12-16, the streamed world; three-renderer.js `_os*`)
- **What**: the same picture arriving inside two DIFFERENT model files (a pack's sheet packed into each of its GLBs) was decoded
  and sent to the card once per file. A GLTF parser hook (`_osHook`, registered in `_asWireMeshopt`'s loader wrapper) keys each
  image by its bytes (SHA-1 of the buffer view + length + mime + sampler): the second file takes the first file's Texture.
  ONE COPY A PICTURE (the city thread, same day) covers the other case, many Textures of one file's picture.
- **Frees**: a per-parser set counts the files that hold a sheet; `_mmEvict` / `_mmRigEvict` pass their dispose list through
  `_osLeft`, which takes out every sheet another file still holds. Nothing is resized, repainted or deleted.
- **Numbers (cloud, headless WebGPU)**: DOOR HQ `central_egress` 102 hits of 790 loaded, about 150 MB; Came A Lot about 7 MB.
- **Proof**: Came A Lot, three views in one page, on vs `?ew_onesheet=0`: the same pictures, no errors.
- Count: `ThreeRenderer.oneSheet()`. Off: `?ew_onesheet=0` / `window.EW_NO_ONE_SHEET`.
- **Not shipped**: this thread's own GPU-copy sharing (the same idea as ONE COPY A PICTURE, built before that merged); dropped.
- **Open, told to the city thread**: Came A Lot, spawn -> far jump -> castle jump, cloud: the castle view is an empty white scene
  with GPU-copy sharing on (4 of 4 runs) and whole with `?ew_share=0` (3 of 3). Cause not found; the cloud is flaky both ways
  (the far view is black both ways). Picture `/mnt/project-files/world-streaming/camelot_jumps_share_on_top_off_bottom.png`.
- **His card's real limit (beacon rows 260-263)**: out of memory at 1.8 GB pictures + 0.25 GB buffers: plan every room under
  about 1.5 GB of pictures, not 2.5-3 GB.

## THE SHEET COPIES (2026-12-16, the streamed world; three-renderer.js `_shc*`, tool `bake-sheet-copies.js`)
(12-28: only `/terrain/calm/calm_*` sheets wear their twin; one with a top hung upside down in it. See THE SHEETS THE RIGHT WAY UP.)
- **What**: a loose sheet (a .png the game loads by itself through `textureLoader.load`: the calm ground / wall sheets, DOOR HQ's
  walls) sat on the card uncompressed, 5.3 MB a 1024 px sheet. `node bake-sheet-copies.js <out dir>` writes a KTX2 / UASTC twin of
  the SAME picture with its own levels (`Assets/opt/sheets/<path with __>.ktx2`, 71 sheets: 64 calm + 7 DOOR HQ `hq60_*`), uploaded
  with `node sync-zip.js --put` (which writes the ASSET_MANIFEST.json rows). The game finds a twin by its name alone (`_shcKey`):
  a manifest row for that key = a twin exists. The .png is never changed and is still loaded.
- **How it goes up**: `textureLoader.load` asks for the twin beside the .png and lands the sheet when both are in (the room's gate
  waits for both). The Texture stays a plain Texture with the picture in `image` (canvases, the sheet stack, colour reads: all read
  the original); the twin's blocks ride on `texture.source._ew_bc`. `_shcInstall` wraps `Textures.updateTexture` OUTSIDE every other
  hook: for the one call that sends the sheet it reads as a compressed texture (`isCompressedTexture`, `format`, `mipmaps`,
  `generateMipmaps` swapped, put back in `finally`), so THE NEAR SHEETS slice it and ONE COPY A PICTURE shares it like any KTX2 sheet.
- **Way up**: the twin is the file's own way up. The walk decodes a sheet as a flipped bitmap, three flips it back at the send and
  flips the read in the shader, so the card holds the file as it is. An `<img>` sent with `flipY` (the battle board's `getTexture`)
  would need the flipped picture: it keeps its .png. So: the walk only, WebGPU only.
- **Never a twin**: a sheet under 1024 px (the 128 px urban sheets are 87 KB each), a size that is not whole 4 px blocks (DOOR HQ's
  seven 1254 px sheets: a picture is never resized), a sheet THE WHITE SHEETS darkened or Low mode capped at its load, no transcoder.
- **Numbers (cloud, headless WebGPU)**: Disaster City's calm sheets 220 -> 64 MB, the city's pictures 1,478 -> 1,347 MB; DOOR HQ
  lobby 613 -> 549 MB. Download: 66 MB of twins in all, each fetched only with its sheet.
- **Proof**: DOOR HQ lobby, copies on vs `?ew_sheetcopy=0`: floors and walls the same
  (`/mnt/project-files/world-streaming/door_hq_sheet_copies_on_top_off_bottom.png`). Not checked on mondo's PC.
- Count: `ThreeRenderer.sheetCopies()` (`plain` = why a sheet took the plain way). Off: `?ew_sheetcopy=0` / `window.EW_NO_SHEET_COPIES`.
- **A new calm sheet** (1024 px): rerun the tool with `--only <name>` and `--put` its twin in the same PR.
- **Left in the city (same measure)**: 303 MB of pictures drawn in code (666 canvases: signs, fronts), the sheet stacks (rgba8
  arrays built from the .png pictures: a compressed stack can be built from the twins' blocks), 141 urban sheets 11 MB.
- **A probe trap**: `playtest_near.js`'s `prop_far` spot in Came A Lot is outside the map; after it the next view is empty and
  white. It is the probe, not the game (the city thread drew the castle whole on the DOOR HQ route).

## THE COMPRESSED STACK (2026-12-16, the streamed world; three-renderer.js `_hqStackBc`, in the sheet stack)
- **What**: the sheet stack of the 1024 px ground sheets was an rgba8 array filled from the .png pictures (13 layers a stack, two
  stacks, 139 MB in Disaster City). Sheets that have a twin (THE SHEET COPIES) now stand in a stack of their own, a
  `THREE.CompressedArrayTexture` whose levels are the twins' blocks one after the other, sent by three's own upload: 26 layers in
  ONE stack, 35 MB (the 96 MB split no longer cuts it in two). `_hqStackKey` carries `,bc<format>:<levels>` so twin sheets never
  share a stack with plain ones; `_hqStackFill` copies nothing for it; a device rebuild re-sends it from its own blocks.
- **Numbers (cloud, headless WebGPU, DOOR HQ then the city)**: Disaster City's pictures 1,478 MB with both off, 1,229 MB with the
  sheet copies + this. Proof picture `/mnt/project-files/world-streaming/city_sheet_copies_on_top_off_bottom.png`.
- Off: `window.EW_HQ_NO_BC_STACK` before the room (the plain stack), or `?ew_sheetcopy=0` (no twins at all).
- `_ewScTexSig` (the shader cache's stand-in sheets) now leaves a compressed array alone, as it does a data array.
- **Left**: the sign-strip stacks and the 666 code-drawn canvases (304 MB) are painted in code: no twin can exist for them.

## THE FRONTS BY DISTANCE (2026-12-16, the streamed world; three-renderer.js `_nsBuild`)
- **What**: a building front painted in code (`hq_arch` wearing a canvas of its own, 445 of them in Disaster City, strips like
  2048 x 128) had no owner in THE NEAR SHEETS, so every one was pinned whole: 272 MB. In the room's read each such front is its own
  owner now (kind 'c', its sphere from its own geometry bounds, set once: `sphAt = 0`), so its picture goes by distance like a
  prop's. Only fronts whose `map` is a canvas get an owner (all 8,200 `hq_arch` pieces would be 10,000 owners to measure a tick).
- **Numbers (cloud, headless WebGPU, DOOR HQ then the city)**: code-drawn pictures 305 -> 164 MB; the city's pictures 1,227 -> about
  1,150 MB (the budget's pressure also eases, so some props stand a level higher than before). `nearSheets('here')`: 0 low within 12 m.
- **Proof**: three views by a mall front, on and off: `/mnt/project-files/world-streaming/city_fronts_by_distance_on_top_off_bottom.png`.
- **Not measured**: the cost of a level change while walking (a front's frozen group is recorded again, as a prop chunk's is); the
  cloud's software frames cannot show it. Read his beacon rows (`fm`, `st`) after he walks the city. Off: `window.EW_NS_NO_FRONTS`.
- **A probe trap, again**: a direct entry to a big room in the cloud often draws a broken state (night sky, no people, no trees);
  the DOOR HQ first route draws the room whole. Enter with no room, wait 15 s, then ask for the room.

## THE GIANT PLANTER (2026-12-18, mondo's PC in Disaster City: "a huge grey chunk like a rectangular prism or a cube, walking into it did nothing")

- **What it was**: the `planter` at room metres 120.75, 82.25 (beside the Bayside arrival spot), drawn 73 times too big and about
  60 m from where it stands. Only its picture was wrong (its place in the room, its blocker and its sun shadow were right), so
  nothing stopped the walker. WebGPU only. Its colour differs run to run (whatever its sheets hold at that size).
- **The cause**: THE FREED SHEET HEAL and THE PIECE KEEPS ITS SHEET ask three for a piece's FULL bindings update at the draw
  itself (`B.draw`), "whatever three thought needed a refresh". A full bindings update copies what the shared uniform nodes
  hold AT THAT MOMENT into the piece's own buffer, and three sets those nodes to a piece's values (`modelWorldMatrix`,
  `modelNormalMatrix`) only when it decides the piece needs a refresh. A piece recorded again unchanged gets refresh NONE: the
  nodes still hold the piece refreshed before it, and the heal wrote that piece's matrix into this piece's buffer. Nothing
  corrected it afterwards: to three the piece never changed (a re-record, `EW_BUN_FULL_REFRESH`, sending the value slabs again:
  all left it). A `_hqBox` planter is built at world size (matrix scale 1), so another prop's scale of 73 made it a 70 m box.
  Since THE UNDRAWN SHEETS LEAVE THE CARD (12-17) a heal fires for every piece whose sheet came back, and since the card
  waits for the merge (PR #3014) sheets park under the card: that is why it showed now.
- **The fix**: `ufrOwn` in `_ewShHealSetup`: the two heals at the draw call `r._nodes.updateForRender(ro)` first (three's own
  order), then the full bindings update. Count: `_ewGpuInfo.ownVals`. The heal inside `updateSharedForRender` was already
  right (its callers set the nodes first).
- **RULE**: never call `_bindings.updateForRender(ro)` without `_nodes.updateForRender(ro)` just before it for the same piece.
- **How it was found** (the cloud holds the city on headless WebGPU again: ~190 s to ready, ~10 s a frame after). Stand at room
  metres 141.75, 64.75 facing 334. (1) Skip recorded groups one by one in a wrapped `backend.addBundle`: one `hq_prop_chunk`.
  (2) For each render object of that group print every uniform of its object bind group beside `object.matrixWorld`: the
  planter's `modelWorldMatrix` was another object's. Hiding pieces to search does NOT work (no single hide removes it for the
  right reason, and the fault can leave by itself when a later heal lands on a good moment).
- **Wrong leads, each ruled out by a test**: refused pictures, LOD files, geometry parking and its offsets, the values slab's
  slots and its bytes on the card, the quiet replay's shortcuts, the instance pass (hiding the benches' batches left the box).
- **Not seen on his PC yet.** Any other "one prop huge / in the wrong place / missing, walk-through" report on WebGPU before this
  token is this fault.

## THE CITY IN CHUNK FILES, the offline half (2026-12-19, mondo: "start the offline half of the disaster city chunk fix (the tool that bakes the city into chunk files)")
The root rebuild of Disaster City (plan https://claude.ai/artifact/PZZ5gBgQjg2oZZYfejXuCC; cause in "THE CARD WAITS FOR THE MERGE"): the city is built from
data rows and merged in the browser at every load. Step 1 of the plan is a tool that does that work ONCE, offline, and writes it as files.
- **The tool:** `bake-city-chunks.js` + `bake-city-chunks.page.js` (repo-only, never on R2). It stands the room in a real browser by the game's own
  builder, waits for the first merge, reads what the renderer DRAWS and files each piece into a 96 m square by its centre (the shell cells' rule).
  `node bake-city-chunks.js [room] --cells="3,-1;2,-1"` (or `--cells=all`) writes `c_<cx>_<cz>.glb` (near) + `f_<cx>_<cz>.glb` (far: what is drawn
  from 150 m+, lowest LODs, props thinned) + `index.json` into `shots/chunks/<room>/`. A flag's value is ALWAYS `--key=value` (a loose value is read as the room id).
  `--census` = the counts only; `--serve` = keep the page, run `<out>/cmd.js` files (a load is 3.5 min); `--exact` = no float rounding.
- **The file:** a standard GLB, meshopt-compressed; the game's part is in `extras.ew`. One node = one draw: a merged piece per look, or a table of
  copies (shape + 4 x 4 places). A look is a RECIPE (type, properties, `_ew*` flags, the `_ewNode` descriptor, a hook's NAME). A picture is a POINTER
  (loose file url; model file path + texture index, checked) and is never copied, re-baked or repainted; only code-painted pictures (signs, fronts) are
  saved, once, as `pic/<sha1>.png`. The full format + what the loader must do: `docs/plans/dc-chunks/FORMAT.md`.
- **What is not baked:** doors, cars, signals, animals, flora cards, skinned and code-moved things: listed in the file's `live`, built the old way.
- **A look that reads the model's own space** (wind, fluid, layered hooks) is never laid into the square's frame: a table of copies even for one
  (`worldSafe`). Found by the proof: three swaying trees stood 0.4 % of the picture off.
- **Trial squares** (the marina `3,-1` and the street west of it `2,-1`): near 4.1 / 5.2 MB, 119 / 195 draws; far 1.2 / 1.8 MB.
- **The proof:** `--proof --views=docs/plans/dc-chunks/trial-views.json`: clock held still, HUD hidden, each view four times (live, pieces out, the
  chunk FILES read back in their place, live again), pixels compared, `proof/<view>_side.png`. Without the held clock water and sky differ 1-8 %.
- **The whole city** (`--cells=all`, 40 min): 141 squares, near 543 MB (358 gzipped), far 122 MB, 11,326 draws, 34 M triangles, no pointer error. Worst 3 x 3
  ring 2,370 draws / 103 MB: OVER the plan's 400 draws, because every look stays apart (the sheet stack's joining is not in the bake yet) and the
  download is not smaller than today's 761 MB by much (a model is stored once per square). Both are the next bake steps, in FORMAT.md.
- **Bake first, prove after:** the proof's switching makes the game mark pieces as changers (`_ew_bunOut`); a square baked after it lost 253 of 258 copies. `CK.bake` refuses a page that ran the proof.
- **Not done / next:** the loader half (ring of squares, behind a switch; waits for Job 03, which owns three-renderer.js), the upload (no chunk file is
  on R2), a shared shape library if the whole-city size asks for it, a WebGPU draw of a chunk, the full walk + nav data.

## THE SELF TEST (2026-12-19, master plan job 03)
`?bench=1` in the address (three-renderer.js `_bn*`, beside THE PACE): 25 s into a fight the game times itself under eight set-ups in a row, 7 s each (first 2 s thrown away), then puts everything back: yours / cap off / cap 30 old limiter / cap 30 the pace / no twins / half size / no post / yours again. The last three run uncapped. Rows go in the perf beacon as `bench` = [name, pictures a second, middle gap ms, worst gap ms, callbacks a second, GPU wait ms, pictures] (`benchRun: 1` while it is still running), in the console as `[EW BENCH]`, and a probe reads `window.EW_BENCH`. A fight that ends in the middle restores everything (9 s watchdog) and the next fight starts over. Nothing is saved. Why: mondo's twins-off fight (rows 308-313) showed a quarter fewer draws for about one FPS, so the twins are not the stall, and one fight on this link splits cap / card / post / size without another round trip. Cloud run: `EW_PROBE_GL=webgpu node playtest_perf.js --spells=none --nodraw --idle=100 --q=bench=1 --evalend='JSON.stringify(window.EW_BENCH)'`.

## THE FIGHT'S HEAD COUNT (2026-12-19, master plan job 03)
Beacon `hc`, fights only: one read of the fight's scene a report (a minute apart, ~1,500 objects; never the walk's room, RULE #1e) = [objects, meshes seen, unit pieces seen, twins seen, aura shells seen, lights lit, point lights lit, sprites seen, particles, top-level groups]. Why: mondo's self test fight (rows 314-318) ran 30 FPS at its start and 17 a minute in on the same settings; the rows of one fight side by side now say what grew (units in view, aura shells, lights, left-over effect groups).
Beacon `hk` (12-20, same read): the fight's top-level groups by name, the ten most numerous = [name, groups, groups shown, meshes seen in them]; an unnamed group is named by its first child. Why: rows 319-323 showed the groups going 37 -> 208 in two rounds and staying, with the draws going 87 -> 364.

## THE CITY FROM CHUNK FILES, the loader (2026-12-21, mondo: "are we on disaster city chunks and job 04? which one of those should continue being worked on now?")
The second half of "THE CITY IN CHUNK FILES" (the root plan's steps 2 and 3): the game now READS the baked squares, behind a switch. Format + rules: `docs/plans/dc-chunks/FORMAT.md`.
- **The switch:** `?chunks=1` on the address (or `window.EW_CHUNKS`, or localStorage `ew_chunks` = 1). Off by default. A room with no `Assets/chunks/<room>/index.json`
  row in ASSET_MANIFEST.json is left alone, so only Disaster City (`site_prebuilt_downtown_streets`) answers. Read: `ThreeRenderer.chunks()`.
- **What it does** (three-renderer.js "THE CITY FROM CHUNK FILES, THE LOADER", `_ckf*`, after `_hqChunkHome`): the room is still built by the game (walking, doors, lamps,
  cars, people stay its own). Before the instance pass and the merge run (`_ckfTick` says hold), every built piece a square's file draws is found in `taken.bin` by its place
  and never drawn, merged, copied or sent to the card (`_ew_ckHid`; the batch, the instance pass, the LOD tick, the card's warm-up all skip it). A file's mesh wears the
  material OBJECT of a built piece that wore it at the bake (a witness), so the look is the game's own and no picture is loaded twice. The ring: near file within 150 m,
  far file to 700 m; inside a file what the game drew to 40 / 100 / 120 / 260 m is only stood when the camera is that near. Each group is a chunk of THE CHUNKS
  (`_hqChunkReg`) and a recording of its own on the node renderer (`_ewBunTargets`). The card waits for the sort and the ring round the entry (`_ckfBusy`, the "props" step).
- **Two things the first run taught.** (1) The room is NOT built the same twice: trees are turned and sized at random, some roofs scatter small pieces at random (28 per roof,
  a few cm apart). A piece that is not where the bake saw it is taken by THE LOOSE MATCH (`_ckfLoose`: nearest unclaimed piece of the same point count within 1.5 m);
  without it 10 of 12 trial squares were refused. (2) A look is found per SQUARE, never per id for the room: two squares' grounds have the same recipe and each its own
  paint map (a recipe only names it); with one look per id the road wore the next square's grass.
- **Guards:** the stamp (`_ckfStamp`: shell, ground, doors, counters, every prop's key + place; the bake writes it in the index, a city that changed is drawn the old way
  with a console line until `node bake-city-chunks.js --cells=all` runs again); a square with under 85 % of its pieces found is the game's own again; a hidden piece shown
  again by anything is hidden again and counted (`reshown`, 0 in every run).
- **The bake tool, same PR:** the two review findings of PR #3019 fixed (the proof's stand-in table is built from the union of taken copies; `--cells=all` drops the rows and
  files of squares that left the room), `taken.bin` + witnesses + the stamp written, the game held still during the bake (its frames starved the page: 0.6 squares a
  minute became 5), `--play=on|off` = the loader's probe. Whole city 12-21: 141 squares, near 523 MB (1,212 MB decoded), far 113 MB (320 MB decoded), 43,391 pieces listed, 0 errors.
- **Measured in the cloud (HEAD 66e6bcc + this PR, whole city on files, 0 squares refused, 42,200 built pieces drawn from files, 4,600 of them by the loose match):**
  draws a picture on WebGL, files against the old way: marina 438 / 891, the street from above 1,606 / 3,695 and 1,872 / 3,949, on foot downtown 4,136 / 11,169, the entry
  view 3,390 / 8,239. The ring stands 9-12 s after the room's own files. Shapes held by the loader 376 MB at entry, up to 465 MB after moving round. On WebGPU (Chromium,
  the game's own count `ThreeRenderer.vram`): 0.96 GB at entry (pictures 728 MB, buffers 236 MB), 1.3 GB peak after moving. The old way on the same WebGPU run: 1.49 GB at entry
  (pictures 1,193 MB, buffers 297 MB) and 11,271 draws against 2,677 on files. Pictures: `/mnt/project-files/dc-chunk-loader/`.
- **NOT done / not measured (said to mondo):** (a) his PC: nothing here ran on it; (b) the draws are about half, NOT the plan's 400: every look is still its own draw
  (the sheet stack's join is not in the bake) and each of ~110 far files is 30-60 draws; next step = join looks by sheet stack + merge far squares; (c) the room's rows are
  still built, so the load is not shorter (it is 9-12 s longer) and the JS memory of the built pieces stays, plus the files' shapes; (d) a fight in the walked room does not
  cut a file's walls, a piece of a file cannot be knocked over or hidden one by one (the plan's step 4); (e) 1,200 baked pieces found no built piece (random scatter with a
  different count): they are drawn from the file beside the room's own; (f) no walk across squares was timed for hitches (a near file is stood 5 ms a frame; `popIns` counts).

### THE JOINED FILE DRAWS (2026-12-21, mondo: "okay continue"; PR after #3028)

The count first (cloud, WebGPU, `?chunks=1`, the probe's new `who` list = the pieces standing in the scene by owner): 5,400 pieces at the
city's entry, 4,500 of them the files'. A file kept every look apart because the bake ran on WebGL, where THE SHEET STACK is off.

Now, on WebGPU only (where the stack lives): after the sort the loader hands every witness look to the game's own `_hqStackPrep`
(`_ckfStackPrep`), and when a file's group stands, its meshes whose looks differ only by sheet, colour or glow become one mesh
(`_ckfJoin`: the keys are the stack's own, `_hqStackOf` + `_hqBatchMatKey`; the points carry colour, glow and layer as `_hqBatchMerge`
writes them; the mesh wears `_hqStackMat`). Tables of copies, see-through pieces and dressed looks (ground, water) are left. No rebake:
the files are the same. Off: `window.EW_CHUNKS_NO_JOIN` before the room; the probe's `--nojoin`.

Cloud numbers (Chromium WebGPU, same build, join off / on): the files' pieces in the scene at the entry 4,543 -> 2,650, downtown on foot
5,263 -> 3,162 (all pieces in the scene on foot about 6,280 -> 4,180); 3,912 meshes became 723; the join took 288 ms in all, 17 ms the worst
file. The price: 86 stacks, graphics memory at the entry 0.96 -> 1.12 GB, on foot 1.35 -> 1.50 GB (a stacked sheet still worn by a table of
copies or a live prop is on the card twice). Picture: the same but cars, clouds and the trees' sway (4.2 % of pixels, none on a wall or road).

What is left in the scene on foot (4,180): far files 1,600 (111 squares in view, each its own draws: the next cut is joining far squares
into blocks), near files' walls 630, tables of copies about 850, the game's own live pieces 670 + 300. Still not the plan's 400.

## THE SHORT SIGHT LIST (2026-12-22, the master plan's job 03: a fight's busy minutes)

mondo's match (beacon rows 347-354): 33 FPS while the board stood still, 27 to 16 once units acted, gaps of 0.5-1.3 s.
Probe: `EW_PROBE_GL=webgpu node playtest_action.js` (the AI plays both seats; long timers + frames, pipelines in / off the frame, canvases read back, sight rays).

- **What blocks the view** (three-renderer.js `_osRead` / `_osAdd` / `_osLine`, used by `_occComputeBlockers`): a reading walked the whole board with three's `intersectObjects` for every
  sight line (9 bodies x 5 lines in a shot, every other frame). Now one walk a reading keeps each piece, its world ball and its root; a line asks only pieces whose ball it passes and whose root is
  not found yet. Same roots (1,730 readings both ways, 0 apart). Pieces with a raycast of their own are still asked each line. Off `window.EW_OCC_LONG_LIST`; counts `ThreeRenderer.sightList()`.
- **A fight's pipelines off the frame**: `updateForRender`'s async path was the walk's only; now also a fight's scene after its first 600 ms (`L.on`). A caster whose pipeline is still being made sits
  the frame out and `_shadowsDirty` draws the shadows again when it lands. Off `window.EW_SYNC_FIGHT_PIPES`.
- **The CPU's beams** (ai.js `_bestLineAimAI`): `getLineForecast` (it copies the board) runs only for headings with a live seen enemy within one step of the spine. Same choices.
- **The beacon**: parts `fight: units + turns / what blocks the view / rings + fog + pulses / moving bodies / effects + weather / camera + hover / name plates` (26 parts sent, was 18); a dip's worst
  frame split `wj` JS, `wt` timers, `wo` outside the page, `wl` model landings.
- Left, seen in the profile: a name plate's repaint costs ~3 ms (`_pmPaint` read back), `_menuFreeArea` asks the page's layout, the CPU's forecasts (`_fcRatio`, the round's race clocks).

## THE ANIMALS OFF THE SCREEN (2026-12-22, the master plan's job 03: mondo's Atlantis match, rows 355-365, 10-17 FPS)

Probe: `CENSUS=1 MAP=prebuilt_atlantis_delta EW_PROBE_GL=webgpu node playtest_action.js` lists every single draw by pass, owner and look.

- **The mask** (three-renderer.js `_ewMaskListSetup`, `_mkAnimalOut`): the units' outline mask draws from a kept list, and a room's rigged animals (`_ew_pixelate`, `frustumCulled` off) are on it. All 31 of
  Atlantis' (72 draws) went to the card every picture. Now a listed skinned piece that is no unit's body (`_ew_modelSkin`) is asked first: a ball round its root bone, 1.5x its measured pose, against the
  camera. 75 mask draws -> 6-24. Any room with animals gains. Off `window.EW_MASK_ALL_ANIMALS`; counts `ThreeRenderer.maskAnimals()`.
- **The zones in one draw each** (`_zoneJoin`): shield walls (20 meshes) and start zones become one mesh a material and renderOrder. Off `window.EW_ZONES_APART = true`.
- **The tall and the wet fold too** (`_tileMergeWhy`): PLAIN BLOCK BOARDS only (a walked arena room has no tiles). Columns over one step and fluid tops join the merged board; one Atlantis block board had 28 squares
  out, 1,900-2,700 draws a picture with the shadows redrawn, now 155-194. Off `window.EW_TERRAIN_TALL_APART = true` + a board rebuild.
- Same held frame, Firefox WebGPU: 0 px apart on the block board; in the Atlantis room only the HUD's clock and spinner.

## THE EMPTY RECORDINGS (2026-12-22, the master plan's job 03: mondo's Atlantis match, rows 366-370, 20-24 FPS)

His rows: `gq.bn` 188-244 recorded groups replayed a picture, 3.7-4.0 ms. A fight's room is one recording a piece (Atlantis: 406). Probes: `playtest_replays.js` (same held frame both ways; `SIDE`, `TIME=1`),
`playtest_action.js` with `EVAL` / `READ` (js run at the fight's start / printed at its end).

- **Empty** (`_ewBunIdle`, `rbOne`): a held-still group that draws nothing (`st.n` 0: its pieces are in a merged mesh) is not projected; any recording that holds no object is not handed to the card (the
  mask camera's too). Off `window.EW_BUN_KEEP_EMPTY`.
- **Moving, off the screen**: `_ew_bunSph` is for held-still groups only, so fish and glow cards were refreshed wherever the camera looked. Now each piece of such a group (8 at most, list kept until its make-up
  changes, `_ewBunMovers`) is asked with THIS picture's place; skipped only when all are out. Sprite = three's sprite test, animal = THE ANIMALS OFF THE SCREEN's ball, mesh = its sphere x 1.1 + 1. Shader-moved,
  points, lines, copies, shape keys, `frustumCulled` off = always in. Off `window.EW_BUN_KEEP_MOVERS`. Counts `ThreeRenderer.bunIdle()`; `bunIdle(camera).out` = the groups out now.
- **One draw an animal** in the mask (`_mkOneLook`): looks that ask the flat mask for the same thing, covering the whole shape. Off `window.EW_MASK_EACH_LOOK`.
- **The ring's ground reader** is fetched once a ring (`_fieldDrapeRing`); it was looked up for each of a few thousand steps, building the room's key every time.
- Cloud Firefox: replays 218 -> 74, 160 -> 43, 163 -> 46; same picture. JS only about 1 ms a picture less (Chromium, a running fight): an empty replay is cheap, so do not chase the replay COUNT further; what is left is pieces in view. Probe trap: read what is skipped INSIDE the frame's own scene render; the mask's renders run before the tick, under the last picture's view.

## THE TREE FOLLOWS THE GROUND (2026-12-22, the master plan's job 03; mondo: "still fps drops when doing spells")

His rows 376-392: stretches of 1-2 FPS in action shots, `fight: what blocks the view` up to 650 ms a picture. A spell's dent (`_fieldDeformMesh`) rewrites the points of the floor and the water (28-30K triangles each); the changed
shape lost its BVH and THE TREE COMES BACK held it without one for 0.5-8 s, so each of a shot's 45 sight lines walked every triangle.

- Same index, same number of points (`_bvhTopo`): the tree is REFIT in place (`_bvhRefit`, ~2 ms), nothing is held.
- Triangles taken out (a gap, a carve): a new tree at the first ray that asks (`_bvhBuild`, no hold, no budget). A build costs about two plain rays, so waiting never pays for a shape that had a tree.
- Off (both, the hold comes back): `window.EW_BVH_NO_REFIT`. Counts `ThreeRenderer.bvhWhy().stat`: refits, refitMs, again, held.
- Cloud, same party, 200 s fights: 27.2 s -> 3.4 s, worst picture 808 -> 79 ms. "Which rays walk a tree" (`bvhWhy(true)`, then `bvhWhy()`) names the shape and the reason at once: read it first when this part is high.

## THE MARKS IN ONE PIECE (2026-12-22, the master plan's job 03: what a fight draws, counted)

His rows 393-398 (Atlantis, the build before THE TREE FOLLOWS THE GROUND): 12-21 FPS, `gq.dc` 152-275, classic draws 12-19 ms. The guess was the units' bodies; the census (`CENSUS=1 playtest_action.js`, his map and
parties) said the ZONES: a delayed blast is a fill + line + glow + skirt + icon a tile, about half of the scene's draws late in the fight.

- **The zones** (`_markZoneJoin`, after each zone and each delayed blast in `_syncWeatherOverlays`): the pieces that share a map, blending, order and pulse are one mesh; colour and strength sit on the corners (RGBA). Icons that breathe have
  their corners rewritten (`_zoneIconsBreathe`). Rims and rings: `_markGroupJoin`.
- **The lit squares** (`_hlJoinTick`, `setOverlay`, `_glowAddEntry`): squares sharing one material are one mesh + one see-through twin + one ice backing. The squares themselves stay in `highlightGroup` with an empty layer mask, so the picker and
  the owners' code find them. Every lit square was also drawn TWICE a plate (three draws a transparent double-sided material back then front): `forceSinglePass`.
- **The room is asked once a shape** (`_hqBRHeld`): a draped plate asked for the battle room at every height sample.
- Off, live: `window.EW_MARKS_APART = true` (the cube board is always apart). Counts `window._ewMarksStat`. Probe `playtest_marks.js` (one held clock, new / old / new; `playtest_onetwin_diff.py` compares).
- **The name clash (PR #3053):** the join first shipped as a second `_zoneJoin` and replaced the older one (`_zoneJoin(parts, group, ro)`: spawn strips, light walls), so those were not drawn for about 15 minutes. The old way / new way pictures could not show it: both ran the same broken builder. A new function in this file: grep its name first, and compare one picture against main too.
- A new zone or square builder: share the material and let the join find it; a material a piece is a draw a piece.

## THE DENT IN PLAIN NUMBERS (2026-12-22, the master plan's job 03; found in the census's LONG list: 300-700 ms pictures)

Each spell that dents the ground (`rebuildTerrain` > `_fieldDeformApply`) measures the whole floor, water and paint again: normals, ball, box. Two thirds of it was three's reader (`fromBufferAttribute`, three calls a number).

- `_fdMeasure(geo)`: the same sums in the same order on the raw arrays. Checked against three 0.186.1 on 29,241 points: every number the same to the bit, about 12 ms -> 2 ms. Not plain Float32 / not indexed / morphs = three's own way.
- The paint's nodes are kept by number, not by a text name (`_fieldDeformMarks` `nodeDy`).
- Off: `window.EW_DENT_SLOW`. For any other code that re-measures a big shape mid-fight: use `_fdMeasure`.

## THE AUDIT + BATCH 1 (2026-12-23, the master plan's job 03; doc https://claude.ai/artifact/4XypSuWDH86meKbVZdJZAj)

- **The card's name at load** (`_perfBeaconEnv` 6 s after load; `_pbGpuCard` calls `WEBGL_lose_context` on its 1 px context): no 1.4 s freeze on the first send in a fight.
- **The portrait's shaders unchecked** (`_cvEnsure`: `r.debug.checkShaderErrors = false` on the unit card's WebGLRenderer; `window.EW_CV_CHECK_SHADERS = true` = check again for debugging).
- **The portrait at the board's pace** (`_ewFrameNo` / `_ewFrameNoAt` counted in `_renderFrameBody`; `_cvFrame` draws a portrait once per board picture while the board drew in the last 150 ms).
- **The small pieces get trees too** (`BVH_MIN_TRIS` 32, was 256; `window.EW_BVH_MIN_TRIS`): sight rays were walking 144-triangle pieces by hand.
- Cloud (Chromium WebGPU, his Atlantis party, probe = playtest_action.js + CPU profile): `_computeIntersections` 2,764 -> 101 ms, `_cvFrame` 2,320 -> 430 ms, worst frame 137 ms. Software GPU timing is vertex-bound and noisy: never use it for per-pixel shares.

- **WHAT THE CARD PAYS FOR** (batch 2, `_gxFeatures`, beacon `gx`): every timed frame of THE GPU'S SIDE BY PASS also files [scene ms, mask ms, rest ms, unit screen share /1000, draws, transparent draws (`gq.tr` counts them), camera distance, lit rig point slots], at most 60 a window. Fit scene ms against them across his match to tell pixels from draws from blending from lights. Cloud check: 23 samples in 50 s, all fields filled. `window._ewGpStat` = the live record. GPU call census method: wrap GPUQueue / GPUDevice / GPUCommandEncoder / GPURenderPassEncoder prototypes in a probe EVAL (the game wraps `queue.writeBuffer` / `submit` on the instance, so count those from `gq`). His fight: 16 passes, ~110 draws, 321 vertex buffers a picture; skinning is under 1 ms of card time.

- **THE DYNAMIC RESOLUTION** (batch 2b, mondo's yes 12-23; `_drTick` called from the frame's end beside the beacon, `_DR_STEPS` [1, 0.875, 0.75] of the ratio he had at the fight's start, through `ThreePost.setPixelRatio(r, false)` so nothing is stored; `window._ewDynRes` live state; beacon `dr`). If he changes Render Scale mid-fight his choice becomes the new 100 %. WebGPU board only.

- **THE CARD'S OWN CLOCK** (batch 2c, `_gt*`, beacon `gt` / `gt0` / `gtOff`, live state `window._ewCardClock`): GPU timestamp queries on the timed frame's render passes, only this device's encoders (tagged in `createCommandEncoder`), a copy of each pass descriptor (three caches its own), one resolve + copy + map after the frame. Older Firefox killed the device on `timestampWrites`; 162 does not (cloud, 12-23). The 16 passes of a fight picture (cloud census): mask clear + 3 mask renders (half size), the scene, ~10 post steps (rgba16float, each a TSL pass node's own render with a depth clear), a 90x50 step, the canvas.
- **THE MASK'S ONE BODY** (batch 3, 12-23; three-renderer.js `_mkHull*`, inside `_ewMaskListSetup`'s list loop; counts `window._ewMaskHull`; off `window.EW_MASK_EACH_PIECE`): the style mask's skinned pass draws a body's joined pieces (THE ONE TWIN `one.geo`, its attributes shared) through an index of its own a mask layer (the skinned pass and the unit pass each hold their own pieces: on that layer, a skinned one only if `_ew_modelSkin`, shown from the model root, look visible); the rigid pieces of the unit pass (the Snowman's 23, the Sedan's panels) ride it as their own bones. The mesh hangs on nothing, world matrix + bind inverse identity; what hangs under a taken piece is still drawn (`_mkHullRest`). Pieces with shape keys keep their own draw (a creator body, its eyes).
- **THE STILL ROOTS STAY MEASURED** (batch 3; `_occFieldRefresh`, `_fbStillEpoch`, counts `window._ewOccStill`, off `window.EW_OCC_REMEASURE_STILL`): in a frozen fight room a non-mover root's sphere is measured again only when the freeze's whole-walk count (moved / stale / count / joined / fresh) changes.
- **THE TURN IN PIECES** (12-23, job 03 batch 4; ai.js `aiTakeTurn` -> `_aiPiecesRun`, steps: `_visionSee` / `_visionThreat` / `_visionFocus`, `_tacticClockWarm` (our race clock read a step early, taken by `aiRaceClocks` only on the same key), `_ensureTacticPlan`, `_GATHER_STEPS` (the scorers, same order), rank + `_aiTurnDecide`, `executeAction`): about 10 ms a go, each go right after a picture (`ThreeRenderer.afterPicture`, fallback 150 ms); a go that finds the turn gone stops (`dropped`). One go when no picture was drawn in 400 ms, devAutoSim, `_aiTurbo`, or `window.EW_AI_ONE_PIECE`. battle.js `_aiInPieces()` shortens the CPU step's wait 200 -> 120 ms. Proof switch `window.EW_AI_PIECE_CHECK` -> `window._ewAiPieceCheck` (note: the team focus `_aiFocusId` is sticky, so a re-rank must put back the focus the turn found). Counts `window._ewAiPieces` (stepMax by step), beacon `ai`. Two old-way matches with the same seed part ways by move 2 (timing), so a whole-match A/B proves nothing; compare per decision.
- **THE COPY STAYS BUILT** (12-23, job 03 batch 5; three-renderer.js `rebuildDeployables`, `_decoyBodyKey`, `_decoyReuse`, `_decoyPlateOn`): a decoy whose body key (copy id, square, height, tile top, look, side, the caster's height when the copy has none, the caster's max HP/MP) is unchanged keeps its body group and rig across a deployables rebuild; only its plate is rebuilt. Kept bodies no copy took back are disposed after the deployed loop with their rigs (the old "gone rig" loop runs before the copies are laid, so it skips kept rig ids). A hovered copy's glow is cleared with `_clearUnitHover`. Old way `window.EW_DECOY_REBUILD = true`.
- **THE BODY'S ONE DRAW** (12-23, job 03 batch 6; three-renderer.js `_bjMake` / `_bjLay` / `_bjTake` / `_bjDrop`, hooked in `_ewMaskListSetup`'s `_projectObject` wrapper for every non-side pass, stamp `renderer.info.calls`): THE ONE TWIN's parts (`one.parts`) that are rigid, opaque, one material, no hooks, grouped by material kind + map + attribute list, 2+ a group, become one SkinnedMesh a group (bones = the pieces, identity inverses, bindMode detached, matrices identity, not in the scene). A piece is in it this pass only if `_oneTwinShown`, opaque, `_bjSameLook` to the first included piece (every own setting; `defines` compared word by word; uuid / name / version / userData skipped), same layers / renderOrder / shadow flags, even scale (2e-3); det < 0 = its triangles laid turned. Its children are walked from `_bjTake`. Dropped with its `one` (`_oneTwinDropOne`). Counts `window._ewBodyJoin`; off `window.EW_BODY_EACH_PIECE`. Probe: a copy of playtest_onetwin.js toggling that switch, NOCOVER=1.

## THE STUCK DOWNLOAD (2026-12-23, mondo's new PC: "still loading slow on my new pc, where are the units?")
His console at Select Your Team: the menu's flamingo, black cadillac, cop car and his own body (Player biped) each "did not settle in
90 s". The model queue streams MODEL_MAX_INFLIGHT = 4 files at once, so those four held every slot for 90 s and every unit waited
behind them. (The old paths in that line, `Assets/misc/…`, `Assets/Sprites/Races/maincharacters/…`, are the job's name; the fetch
goes to the moved key through EW_ASSET_MOVES, so their 404 on the old key is not the cause.) The same files load in under a second
in the cloud; why they stuck on his PC is not known yet. What was wrong in the game: no step of the store's path had a clock.
- three-renderer.js, before `_asFetch`: the store opening and its lookup race AS_STORE_WAIT_MS (6 s; a store that never opens is
  left out for the page); the download is abortable: no answer in AS_NET_ANSWER_MS (20 s) or no new bytes for AS_NET_STALL_MS
  (20 s) = aborted + failed, so THE RETRY asks again at once under a fresh key (`_asNetTimed` returns the answer with its bytes
  read on that clock: ok/status/headers/arrayBuffer/blob/text/json/clone, what the callers use).
- `_asGltf`: one answer per try; a parse (KTX2 pictures are made in a worker) that never answers fails after AS_PARSE_WAIT_MS
  (45 s); an optimized copy then falls back to the original as before.
- the queue (`_mqStart`): a file still on its way after MODEL_SLOW_MS (12 s) gives its slot back (it keeps loading; at most
  MODEL_SLOW_MAX = 12 at once), so a slow file never holds the files behind it.
- every stall is counted by step: `ThreeRenderer.stalls()`, beacon `stl` = [open, lookup, answer, bytes, parse, slots given back,
  the last file]; console "stuck <step> (n): <url>". Old way: `window.EW_NO_STALL_CLOCK = true`.
Cloud proof (Firefox WebGPU, the four files made to hang for ever by the probe): the team stood at 50-55 s, same as with nothing
hung; each hung file failed at 20 s, its original / retry tried, then gave up. Picture:
/mnt/project-files/stuck-downloads/team-select-with-4-files-hung.png. NEXT: read `stl` in his rows to name which step sticks on his PC.

## THE MENU BEHIND THE TITLE (2026-12-24, mondo: "retarded to have to wait for a loading screen and then the main menu is all black bc its not even loaded yet")
Cause (cloud, Firefox WebGPU): the match's PartyBuilder component mounts under the title at page load, and its effect asked for the
WHOLE spell library (`warmSpellLibrary`, ~250 files) plus the default party's bodies. That held the 4 model slots from 9 s to 51 s,
and the menu scene was only built after ENTER, so its door leaf, vistas and pyramid (~8 MB in all) were the last files in: 41-45 s
of black after ENTER.
- party-builder.js `hiddenByTitle`: that mount loads nothing while the title overlay is up; the builder really opening does. The
  pizza box no longer loads when three-vfx-effects.js is read.
- map.js `_titleWarmMenu` (called by ui.js right before `_gameReady`; not for `?hq`): enters the menu scene UNDER the title page and
  warms the walker's rig + the animation libraries in the same gate. `_titleReady()` / `_titleProgress()`: index.html's bar is half
  code, half the menu's files; ENTER reads LOADING and lights when the scene is complete. A press before that (key, pad) is kept
  (`__queuedEnterGame`). Cap TITLE_MENU_CAP_MS 60 s for a dead connection.
- three-renderer.js menu: `enter({ behind: true })`, `front()`, `ready()`, `progress()`. Complete = the gate open AND the card
  has finished 12 pictures in a row under 80 ms (or 5 s). Behind the title a picture waits for `onSubmittedWorkDone` of the one
  before: a covered page is not held back by the browser, pictures piled up on the card and the first visible one came 9 s late
  (cloud). Warm = it stops drawing until ENTER.
- The spell library loads behind the MENU instead: THE QUIET LIBRARY, below.
Cloud after: ENTER lights at ~21-23 s with the scene complete, and it is on screen at the press (before: ENTER at ~10 s, scene at
~51-55 s). Both biomes. Pictures: /mnt/project-files/menu-behind-title/.

## THE TEAM AHEAD (2026-12-24, mondo: "popping in one at a time as i keep hitting random team. Can they not just already be loaded?")
Select Your Team built its room on opening and each body on the press. Now both stand ready off stage.
- three-renderer.js team room: `prepare({ host })` builds the room without entering it; `ahead(slots, { all })` = the whole wish list,
  in order (a new list replaces the old one): each body is built off the scene (`_trMakeMember` with `ahead`, dressed, idling) and put
  on THE BENCH, where `_trAddMember` looks first, so `setTeam` stands them at once. One still being built when its team is asked for
  is taken over on stage. Three at a time, only while everyone on stage is in; `_trAheadPump` does it on the title / menu, the room's
  frame loop on the desk, nothing in a fight or the building. `aheadHas(slots)`, `aheadBusy()`. TR_BENCH_MAX 16 -> 30; a body that
  has not been on stage yet (`wait`) is trimmed last. `_trGone` replaces the bare token checks.
- Under the title the menu draws ONE picture of the room with the benched team (`_trBehindPicture`), so pipelines + pictures are on
  the card; ENTER waits for it.
- map.js: `_sqAheadTitle` (the desk's opening team, else the first random roll), `_sqAheadFill` (SQ_AHEAD = 4 random rolls, from the
  menu on), `_sqAheadTake` (the first roll that is built, else the first in line). A roll made ahead draws from the whole roster
  (`_ewRosterScope` 'all' for the roll: the title's scope is the owned one and rolled the same unit twice). Low mode: none of it.
- The arrows of the desk were left off when Random was pressed with one saved team; they come on now.
Cloud (Firefox WebGPU): saved team 5/5 standing as the desk opens; 9 s on the menu, then Random pressed once a second: 5/5 at once for
4 presses, the 5th 2/5 (the cloud builds slower than that pace). Pictures: /mnt/project-files/menu-behind-title/team-select-*.png.

## THE QUIET LIBRARY + THE HOVER WAITS (2026-12-24, mondo: "the spells still have to load at some point bc in the party builder when you hover over a spell its supposed to play the full spell vfx")
- three-vfx-effects.js `warmSpellLibraryQuiet(clear, over)` (map.js `_spellFilesWarm`): once the menu stands and the teams ahead are
  built, the spell props load three at a time, only while no other model is on its way, then the rest of the library
  (`_spellLibWarm`). It stops when the player walks into the building or a fight. Low mode: not at all.
- party-builder.js `libWant`: a hover before the library is in was dropped; now the last spell pointed at plays the moment the library
  lands (the note counts LOADING SPELLS n / total), unless the pointer has left it.
- three-renderer.js `_mmViewerRoots`: bodies on the team room's bench count as worn, so the memory sweep keeps their pictures.
Cloud (Firefox WebGPU): library whole after about 50 s on the menu; hover then plays at once. Builder opened 2 s after ENTER: the first
hover played after 23 s by itself. Menu stops while it loads: mostly 50-120 ms on the cloud's software card, a few of 200-500.

## THE PIPELINE BOOK (2026-12-24, master plan job 03, mondo: "fixing those hitches")
**What it was.** His rows on the GTX 980 (beacon ids 479-493): 38-54 FPS, and 20-30 pictures a minute over 50 ms, worst 0.3-0.6 s.
In the long dips the page's own JS is small and the time follows `pp`, the NEW GPU PIPELINES: 24 of them = 4.4 s held, 15 = 2.2 s
(one picture of 623 ms). Firefox makes a pipeline in the process that takes the frames, so three's "async" way holds the picture as
well. THE SHADER CACHE (recipes of materials) refuses hooks, ShaderMaterial programs and dressed looks, and its key misses fades,
shadow and mask variants: a second match in the cloud still made 58 in play.
**What shipped games do** (Epic, "Game engines and shader stuttering", PSO precaching + the bundled PSO cache; Mozilla bugs 1878449,
1885217; wgpu's dx12 backend): keep the finished descriptor, ship the list, make them on loading screens.
**The build** (three-renderer.js `_pBook` / `_pb*`, before `_ewGpuCoreShim`): the device's own `createShaderModule`,
`createBindGroupLayout`, `createPipelineLayout`, `createRenderPipeline(Async)` are wrapped.
- A shader text is named by its content; three's session-wide `NodeBuffer_<id>` names are renumbered per text, so the same look is
  the same text on every visit and for every object. Same text, layout or descriptor = the same GPU object handed over.
- three lays the shared values (camera, fog, clock) out in the order their nodes were MADE this session, so another visit wrote the same
  look in another order (30 of 41 looks a second visit made again). `_pbOrderSetup` gives them one fixed order: name, kind, age. Two
  fresh browsers then asked for the very same pipelines (88 and 70, none of the 70 missing from the 88).
- Every pipeline used goes to IndexedDB `ew_pipebook` with its maps (`b:<map>` fight, `w:<room>` walk) and the units that were there
  EVERY time. Oldest out over 1,600.
- The shipped list: `Assets/data/pipe_book.json` on R2, written by `bake-pipe-book.js` (`--gather`, `--pack`, then `sync-zip.js --put`).
  Read with `no-cache`, no `?v=` token. A missing file is harmless; an old one is only less useful.
- Made ONLY where nobody plays (`_pbQuiet`): under the title once the menu is finished, before a menu stands, behind the walk's card,
  behind the match's card. The match's card waits for the ones its map and units use and the ones nearly every match has
  (`_pbFits` 3 and 2; the maybes are made after them, nothing waits; `pipeBookWarm`, at most 20 s, "PREPARING EFFECTS").
**Cloud, Firefox WebGPU, the same match twice in one browser:** pipelines made in play 54 → 1 (before the book the second visit made 58).
**Read it:** `ThreeRenderer.pipeBook()`; beacon `bk` = [shipped, learned, made, warmed, handed over, NEW IN PLAY, failed, the card's
[wanted, made, ms], warm ms]. Off: `window.EW_NO_PIPE_BOOK`, `?pipebook=0`.
**The shipped list is up (12-24):** 22 matches, every unit once on 22 maps, each firing all it has: 717 pipelines, 727 shader texts, 9.6 MB
(0.99 MB gzipped). A FIRST visit in cloud Firefox, never seen before: 58 made in play -> 9, the card's own wait 12.5 s with 74 of 74 made,
the whole card no longer than without the list (72 s and 76 s). The tool keeps a `<n>.part.json` a unit, so a page that dies for memory
goes on where it was.
**A tab that ate all its memory, found by the gathering.** map.js `getLinePoints` walks to its end square and only ends on whole squares; a
dash (Sprint) staged at a body off the board (x null) ran until the tab died. It gives an empty line now.
**The small gaps, what the cloud's Firefox recording says** (SIGUSR1 / SIGUSR2 to the browser's parent process = start / write a profile, `MOZ_UPLOAD_DIR`
= where): no single code of ours. GARBAGE COLLECTION runs nearly all the time in a fight: every picture leaves ~20 WebGPU wrapper objects
(encoders, passes), so the cycle collector asks for a collection every ~6 s, and Firefox lets one that has run over 1.5 s take slices
that grow to 100 ms (seen: 130, 99, 93, 84). About 10 % of the page's thread in the cloud. What it walks: 4.3 M objects. DOOR_HQ rooms 24 %,
shader nodes 13 %, PREBUILT_MAPS 7 %, animation clips 5 %. If his `hb` shows the page's thread silent in those gaps, the cut is the room
data: keep a room's rows packed as text until it is entered. Not done: not proven on his PC.
**THE HEARTBEAT.** His smaller gaps (80-230 ms, `pp` 0, little JS) are not named yet. The dips' `kb` / `tx` are NOT a clue: a dip closes
1.5 s after its last slow picture, so they hold ~90 normal pictures' sends. A 16 ms beat in fights now gives the dip's `hb`: the longest
silence of the page's thread in the worst gap. Near the gap = the page's thread (garbage collection, layout, React); small = held outside.

### THE SUREST FIRST (2026-12-24, his rows 537-574)
**Why effects were still built in play (72-93 a match).** Not because the list lacked them. The card wants what this map and these units use;
with the browser's own list on top that was 447-464, his PC makes 129-133 in the card's 20 s, and the rest is never made (nothing is made in
play). The order was: seen on this map or with one of these units first. After a few Atlantis matches nearly everything had been seen on
Atlantis, so the 20 s went to other parties' looks and the effects EVERY match uses came after them.
**Now** `_pbOdds(e, w, N)` = how likely this match asks for it, 0..1; `_pbQueue` sorts by it, the card waits for `_PB_WAIT` (.15) and up.
- A row keeps two tellers apart: `e.m / e.u / e.n / e.s` = the shipped list (maps, units there every time, matches, casters), `e.o` = this browser
  (`m`, `u`, `n` visits, `t` last). They were added into each other and saved back, so the counts grew by themselves. IndexedDB rows written now
  carry `s: 1`; an older row counts as one visit.
- A second match of the same visit adds its map and units too (it added nothing before).
- A map's fog and light make their own version of an effect: what this browser never met on a map it has fought on counts a third.
**Check:** recorded matches replayed against the real function: needed but not ready with 129 made, 58 -> 27, 52 -> 26, 78 -> 49 (two earlier
matches of other parties on that map); with nothing learned 32 -> 33, 48 -> 30, 61 -> 50. What is left are looks the shipped list ties to ten units at once.
**The gathering tool** now writes every map a row was met on and everybody whose turn (or death) brought it on (`s`), which names those.

## WHAT LEFT THE SCENE LEAVES THE LIST (2026-12-24, master plan job 03, his rows 556-580)
**The rows.** One Atlantis match, rows to 588, 32 minutes: 55 FPS at its start, 40-49 from minute 21, and freezes with NO work in them (JS 12-22 ms, no pipeline, no
upload, `hb` as long as the gap = the page's own thread silent): 141 ms at 8 minutes, 218-257 at 17, 424-442 at 21, 103-354 after. Textures, objects and
lights flat; `gq.slab` (THE VALUES IN ONE BUFFER, 4,096 slots each) 1 -> 9. Silent and growing with play = garbage collection over a pile.
**The pile.** three r186 `RenderObjects._renderObjects` is a strong Set: a draw record per object x material x pass, holding the object, its node state
and its value slots, let go only on a 'dispose' event of the object, its material or its geometry. Effects share those and are only removed.
Cloud, his party, 200 s: 829 records made since the start still held, 399 of them for objects in no scene (ribbons, aim ghosts, effect meshes).
**The fix** (three-renderer.js `_ewRoSetup`, `_ewRoSweep`, called where the value slots are freed): `RenderObjects.get` stamps the record; 10-80 records a frame
are looked at, round and round the set; one first drawn in a fight, whose object hangs in no scene and that no pass asked for in 20 s, is disposed
the way three does it. Pieces in a recorded group and everything first drawn on a walk are left alone. Off: `window.EW_KEEP_DRAW_RECORDS`.
**Read:** `ThreeRenderer.uboStats().rec` = [records, let go, laps]; beacon `ro` = [records, let go, laps, value slots in use]; watch it stay level over a
match, and the silent gaps (`hb` = `worst`, `wj` small) stop growing.
**Check (cloud, one page):** the old way for 150 s of play, then the switch: records 941 -> 764 (182 let go), in no scene 184 -> 1, value slots 1,152 -> 966,
the page's memory after a forced collection 261.8 -> 256.8 MB, about 28 KB a record. His 9 slabs are some 30,000 slots, one a record: several hundred MB
by that measure (an estimate, NOT measured on his PC). Drawn for real (Atlantis, WebGPU in software): 18 let go while it
played, 0 graphics errors, nothing missing from the picture.

## ONLY WHERE THE GROUND MOVED (2026-12-24, master plan job 03, his Atlantis match rows 519-536)
**The rows.** 42-54 FPS, JS 12-18 ms, draws 83-185, 14-46 gaps over 50 ms a minute, worst 93-295 ms. By class: (A) a spell dents the ground, 110-295 ms;
(B) held outside our code with the page's thread free (`hb` 17-50), 160-270 ms, some with 1-7 new pipelines, some with none: STILL OPEN; (C) 'mask:
projection walk' 65-285 ms; (D) single 32-44 ms spikes in 'bundle check' (likely garbage collection); (F) timers 45-111 ms, the CPU's act.
**A, the dent** (three-renderer.js, `_fd*` before `_fieldDeformMesh`). `rebuildTerrain` in a field laid every vertex of the floor, the water and the paint
again and measured it all for each dent, and each repaint. Each mesh now keeps its vertices by square (`m._ew_fd`) and the dig it wears;
`_fdDirty` compares the plans, only vertices on changed squares (+1, paint +2) are laid, `_fdMeasurePart` sums only the normals of the triangles they
touch, in the same order (same bits). The paint's triangle list stays one list: a triangle on a dug square is folded to a point.
- `_fieldDentWarm` behind the match's card: the paint's cut along the lattice, the by-square lists, the rest normals (kept aside, so nothing drawn
  changes before the first dent) and the sight trees. ~270 ms of the card in the cloud. A walked fight has no card: its first dent still does that work.
- The sheets (`_liqDrape`, `_tdKept`, `_skinGeoKept`): a change drops only the reads within two squares; the room's own ground under a point (`nat`) is kept all
  fight; a run of squares whose cells, tops and ground did not change wears the geometry it wore.
- A floor copied for the fight takes a copy of its sight tree (`_bvhCopyTo`).
- Off: `window.EW_DENT_ALL`. Check: `window.EW_DENT_CHECK = true` lays the old way beside it; `ThreeRenderer.hq.dev.dentStat()` = counts, `wrong` must be 0,
  `log` = the last builds [pick, strata, mound, skins, whole] ms.
**F, the log** (battle.js `_ctDecorate`): the store of coloured lines was emptied whenever the active unit changed. Whose turn it is matters only when both sides wear
one name; only then is it in the key now. Off: `window.EW_CT_EVERY_TURN`.
**C, the animals** (`_mkAnimalOut`): one measured in 100 ms. Suspected from his rows, never caught in the cloud's profile. Off: `window.EW_MASK_MEASURE_ALL`.
**For B:** beacon dips `wd` = the counters of the picture inside the worst gap alone (`d` sums the whole dip), `wn` = names of pipelines made in it.

## THE SOFT GROUND EDGE (2026-12-24, the roads thread; mondo picked "Build all of it")
- Where two NATURAL grounds meet (grass, dirt, sand, snow, ice, rock) the line between them wanders through up to 2.7 m instead of following the squares. Laid and built grounds (asphalt, paving, tiles, brick, planks,
  `calm_sandstone`) keep their straight line. Every outdoor room, no data: three-renderer.js `_hqSoftKey` / `_HQ_SOFT_RE` / `_HQ_HARD_RE` say which sheet is which, `_hqSoftShares` spreads the shares over the ground's own
  corners once, at the build; GLSL in `_hqTerrainMat`, TSL in `_ewNodeTerrain`. No new mesh, picture or draw. Fights, walking and the paint data are untouched. Off: `EW_NO_SOFT_EDGE = true` before entering.
- A new natural sheet whose name is not in `_HQ_SOFT_RE` keeps a hard line: add its word there.

## WHOSE BODY (2026-12-24, master plan job 03, THE PIPELINE BOOK's third list)
**What was still made in play.** Replayed against three recorded matches, the live list (THE SUREST FIRST) still missed 97 of the 191 looks needed
(card budget 129, two matches remembered). Most were looks drawn on a unit's own body (its shell, its tint, its ghost: each bone count and
set of clothes makes its own), filed under the ten units that stood there or under whose turn it was.
**The rule** (three-renderer.js `_pbOwner`, `_pbOwn`, `_pbOdds`): a look asked for by an object under a unit's group carries that unit (`.b`, in the
shipped list and in the browser's own): one of them here = .9, nobody here = only how often it is met at all. (Tried and
dropped: no "other map" discount for looks that read no light or fog of the room; 35 missed instead of 31.)
**The list** is gathered with `_PB_GATHER` on, which also notes the second, third... owner of a shared look (three hands them the kept pipeline).
**Traps of the gather:** the CDN hands its models only to `localhost:3000`: a whole gather from port 3001 had no 3D body in it and looked
fine (210 rows, 0 skinned); the tool now stops by unit 5 when it has met none. A match page with bodies takes ~5 GB while it loads: two at a time, and only
one LOADING at a time.
**Result (replay of three recorded matches, 191 looks needed in play, budget 129):** missed 97 -> 31 with two matches remembered, 113 -> 27 on a first
visit. The list: 759 rows, 8.4 MB. NOT measured on his PC: read `bk` ([6th] made in play, 72-93 before).
One match in cloud Firefox, a new browser, old list against new: ready when asked 100 of 150 -> 146 of 153, made in play 6 -> 1, 0 failed.

## THE CITY'S COMPILE, HALVED (2026-12-25)
`hqTerrainInfo` of Disaster City took 308 s of a cloud core (296 s on the 12-24 data, two running side by side): `_hqTReturnJump` asked all 475 bridges of the room at every step whether a cell had a node there. The nodes are
listed per cell once now: 160 s, heights and mask byte for byte the same (sha1). Every bake of the city and THE SURVEY worker gain; the load on his PC was not measured. Next in the profile: `_hqTEllipse`, `hBefore`, `hqFluidGridDin`.

## THE FIRST COPY LOST (2026-12-28, WebGPU, every room)
Seen as one of the Penthouse's two aquariums missing, its light still on the wall, in about 8 of 10 loads. The warm-up behind the loading card (`_hqWarmRun`) shows a hidden piece for
one `renderer.compile`; that call runs the scene's `onBeforeRender` = `_hqInstSync`, which took the shown piece for one its owner had claimed back and dropped it from its batch
(`rel = 1`); the warm-up then hid it again. So the FIRST copy of any repeated prop could vanish for the whole visit. Now `H.warmOne` makes the sync sit that call out.
How to spot it: a mesh with `visible false`, `_ew_noInstance true`, `_ew_instHidden false`. Probably also why three chalkboards once drew one slate (hq-building-rooms.md, 12-25).

## ONE ROOM, ONE BATCH (2026-12-28, the cost check after the visual pass, three-renderer.js)
**Why.** The 12-27/28 visual pass (PRs #3240-#3249) added draws: a DOOR HQ room drew 1.1 to 2 times what it did. Nothing was taken out, shrunk or repainted: the same pieces are handed to the card in fewer draws.
**Three causes, each true long before the pass, in every room under `chunkMinSpanM` (200 m):**
- **Cut in four.** The instance pass and the static batch laid their squares from the world's middle, and a hall stands around that middle: three equal lamps drew as three singles. The squares now start at the kind's own corner (`_hqInstOrigin`) or the room's (`B.org`), and a copy alone in its square joins the nearest batch of its kind (`_hqInstPool`). A kind over `_HQ_INST_HEAVY` (60,000 triangles in all) keeps the old squares, so the camera can still drop those behind it. Off: `EW_HQ_INST_OLD_CELLS`, `EW_HQ_BATCH_OLD_CELLS`.
- **Split by colour.** THE ONE PAINT (plain colours merged, the colour in the points) ran only in a big room's shell and in fights. Now in every room, furniture too (`_hqSmallPaint`; off `EW_HQ_NO_SMALL_PAINT`). A painted merge wears a COPY of the look, so THE PAINT'S WATCH (`_hqPaintWatch`) asks 24 pieces a frame, from the merge's own list, whether their look changed (a screen that blinks); one that did hands its batch back and is never painted again.
- **The door frames.** Every door hangs in its own block of wall (12 to 17 boxes), and the doors' group was never merged: 146 single draws in the Labs. A stairway passage is about 100 boxes more. `R.batchD` merges them; only pieces marked `_ew_dFrame` where they are built are taken (never the leaf, the back plate, the lamp's lens, the name plate). A new box on a door or in a passage that never moves: give it `_ew_dFrame`. Off: `EW_HQ_NO_DOOR_BATCH`.
- **THE COPIES GO FIRST.** With more pieces in recordings, a see-through glow in the middle of the draw order was painted before the copies behind it and vanished (the two braziers on the wood stairs). In a small room the instance pass's group is now the scene's first child and its see-through copies are a group of their own at the end (`hq_instances_clear`). Off: `EW_HQ_INST_LAST`.
- **THE JOINED ROOMS STAND.** The biggest one, and it was the page's time, not draws. THE FREEZE refuses a room with joined neighbours, and DOOR HQ is always walked that way: 11,700 matrices composed a picture beside Continuity, for rooms where nothing moves. `_hqFzStageTick` freezes the still groups of the room and its attached neighbours (the walk only: recordings and the merge read them as before). About 1,300 now; the page's JS a picture 24.0 to 13.4 ms on the cloud's probe. Checked: every matrix against a fresh one, standing, through the door and back: 0 of 6,000 to 10,700 stale. Off: `EW_HQ_STAGE_WALKED`. **A probe that sets `EW_HQ_NO_STAGE` measures a room nobody plays**: use it for draws of one room only.
**Checked in the cloud only** (WebGPU, Chromium for the counts and Firefox for the pictures): 86 rooms read before and after the cuts, 8 views each: 31,062 to 23,504 draws together (-24 %), the DOOR HQ halls about a third fewer, H-Wing floor 1,194 to 566, the wood stairs 410 to 141, the Labs 733 to 334; two big rooms 1 % up; Disaster City's PvP map, the Foyer and the Lobby have no "after" reading. Triangles the same to a few percent. A fight in the Spaceship (walk, strike, win, back) draws the same pictures old and new. His PC is not measured.
**Not a cost:** the pass's textures (20 to 125 MB a room) and models (every new GLB has its GPU copy).

## THE ZONE MOODS — each zone's own sky, fog colour, light and neon glow (2026-12-28)
mondo asked for the Adult Swim / lofi futurefunk look game-wide; on the mock-ups: "softer, and there are already vhs settings in the pause menu, so
dont add mroe on top. you can add to those settings or improve them". So: ONE new row (Zone Mood, 0-100, factory 50 = half, `ew_mood`) and the
existing VHS Tape layer made a real tape.
- **The table**: data.js `HQ_MOODS` (10 moods: desert, city, woods, kingdom, empire, snow, ancient, haunted, road, hq; day / dusk / night rows, the colour
  order is in its header) and `HQ_MOOD_ROOMS` (first regex that matches a room id wins; `false` = a place with a look of its own: Hell, Heaven, space, the
  Internet, the sewers, the dungeons, the D.U.M.B., H-Wing). `hqMoodKey(roomId)`. A new zone = a line there; an unlisted outdoor room wears `road`,
  an unlisted DOOR HQ room `hq` (the grade alone).
- **One hook** for the walk AND the fight: three-renderer.js `_ewMoodHold` inside `_ewAirHold`, put back by `_hqFogBack`. It writes the dome's `uMood*`
  uniforms, the fog's COLOUR (never its amount: THE ONE AIR), the hue of the sky / sun lights (brightness kept; the night's sky light lifted a little)
  and hands the row to `ThreePost.setMood`. Sunset comes from the sun's height (22 deg to 11), night from `uDayNight`. A room change eases in 1.2 s.
- **The sky**: a block in `_envDomeFS` + its TSL twin, before the eclipse. It uses the day sky's own cloud field and cover, so a half share tints
  today's clouds and never doubles them. Events, storms and painted skies push it out.
- **The fog he picks wins**: the shipped Haunted Green (`ew_retro` preset `green`) counts as "not picked"; any other fog preset keeps its colour (`moodFogOk`).
- **The glow in the air** (bloom stays OFF): three-post.js `sGlow` = the closed-form light along the eye's ray to the 24 lamps / neon parts that matter most,
  depth aware, no blur, damped on bright pixels so letters stay readable. The list is written down when a room is built (`_ewGlowAdd`: every catalogue
  row with a `light`; `_ewGlowPart`: every architecture part with `glow`), picked every 250 ms; never a scan of the scene (RULE #1e).
- **VHS Tape** (Entropy Style, off by default) was only a colour palette; it now also smears the colour, wobbles each line a hair, ghosts hard edges,
  adds a little snow and the head-switch strip at the bottom (`sTape`).
- The party builder's stage has no mood (its own clone of the shader, amount 0). Off: the slider at 0 or `window.EW_NO_MOOD = true`.
  Look at it: `ThreeRenderer.hq.mood()`, `ThreePost.setMoodAmount(0..1)`.

## THE STILL PAGE (2026-12-29, THE PIPELINE BOOK, master plan job 03 follow-up)
**What it was NOT.** The new PvP maps made 65-79 looks in play (his rows 621-880), and the list was gathered before those maps existed. Gathered again on two boards (`prebuilt_shasta_delta` and `prebuilt_lodge_delta`):
185 looks used, 180 already in the shipped list. No new gather needed.
**What it was: time.** The title had stood a while (warmed 1,052-1,454): 2-24 made in play. Straight into a match (warmed 82-308): the card wants 128-169, makes 51-67 in its 20 s on his PC, the rest comes in play. Once the menu was
entered nothing was made until the card.
**The fix** (three-renderer.js `_pbStillPage`, `_pbNext`, `_pbPump`): also made (1) on a page where nothing moves: no fight, walk, menu scene or team room live, no `queue.submit` on any device for .7 s, no pointer / key / wheel / pad for 1 s;
one at a time, 120 ms apart; (2) while the tab is hidden. The match being set up goes first (the map picked in the list, both parties as they stand), also from the card's first moment (it finished the title's list first).
The team room is left alone: its bodies move, a held picture would show. Off: `EW_NO_STILL_WARM`.
**Cloud, Firefox WebGPU:** 25 s on the map list: 0 -> 112 made. With every pipeline slowed to 310 ms (his PC's pace), 40 s on the list, 90 s of play by the AI: made in play 51 -> 33 (one match each, not the same moves). NOT measured on his PC.
**Read:** beacon `bk` has a 10th number = made on a still page; the 6th (made in play) should fall. Next if it does not: the team room.
**The card finishes its work (2026-12-28, mondo: "thats the whole point of the ... loading screen").** The match's card waits until ALL its effects are made (was cut at 20 s). Guards for a hang only: 12 s with none finished, 120 s in all; the card's
own guard 180 s (battle.js LS_MAX_WAIT_MS), the wait for the other player 150 s. At his PC's pace a quick start is about 50 s of effects the first time; `bk`'s 8th = [wanted, made, ms] should read wanted = made. Cloud at his pace, quickest start: made in play 51 -> 6 (one match each).
