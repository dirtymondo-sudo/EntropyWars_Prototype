# CLAUDE.md

Entropy Wars — a browser Tactical-JRPG PvP prototype. `server.js` (Express +
socket.io) is only matchmaking/relay; ALL gameplay logic is client-side in
`index.html` + ~35 scripts loaded from a Cloudflare R2 bucket (custom domain
`cdn.entropywars.net`, brotli + long-cache edge) and CDNs.

## NEW HERE? (a second developer / another Claude account, 2026-11-15)
**A FRESH ACCOUNT TAKING OVER (11-25): start with `docs/plans/PROJECT_HANDOFF.md`** (the one-file handoff: game, rules,
shipping, access to set up, open work, the owner project's instructions verbatim), then the "SINCE 11-25" section at the top of `docs/plans/HANDOFF_PROMPTS.md` (12-04: what shipped since, what waits his look). Then read `docs/notes/onboarding.md` (access you need, how to work beside the owner's threads, what does not travel to
another account) and `docs/notes/owner-rules.md` (mondo's standing rules: what he wants and never wants; they bind
every account). The owner project's memory as of 11-25 is frozen in `docs/project-memory/` (`INDEX.md` first). New
lasting facts go in the matching docs/notes file in the same PR, never only in one account's memory.
**THE MODEL LIST FIRST (mondo 11-16):** before building or dressing any room, district or zone, search `MODEL_LIST.md` for your theme and look
inside the pack files themselves; the prop catalogue is not the whole list (owner-rules.md section 1).
**TWO ACCOUNTS, ONE BOARD:** before starting on an area or system, read `docs/notes/claims.md` (who has what). Never
work an area the other side holds; take or free a row in your own PR; leave notes for the other side at its bottom.

## NOTES INDEX — feature history lives in docs/notes/

**Do not append feature notes here. Put new notes in the matching docs/notes file and keep this file under 20 KB.**

Feature history (was 760 KB here) moved verbatim to these files. Grep the matching one; they are large.

| File | Covers | Read when |
|---|---|---|
| `docs/notes/owner-rules.md` | MONDO'S RULES: hard rules, world, visuals, combat, UI/input, camera, story, how to work with him. | Before ANY design decision; when unsure what he wants. |
| `docs/notes/onboarding.md` | Second developer / other account: access, set-up, parallel work, where state lives. | First session on a new account. |
| `docs/notes/door-docs.md` | Map of the DOOR design docs (DOOR_MASTER, HQ build plan, Phase 9 brief). | Before ANY DOOR / story / hub / HQ work. |
| `docs/notes/hq-building-rooms.md` | HQ rooms, floors, wings, gallery, seams, directory map, floor plans. | HQ room / floor / link work. |
| `docs/notes/STATUS_2026-11-16.md` | THE REVIEW DOC for 11-16: what was built that day, where every zone and district stands, what is unverified, known problems, requests waiting for the other account, open questions for mondo. | Coming back after 11-16; before starting any zone or district work. |
| `docs/notes/world-layout.md` | THE WHOLE WORLD (11-16): every zone, how it is reached, built / old / planned, the door check, how the zones sit, which zone is next. | Before picking or starting a zone; before moving a door between zones. |
| `docs/notes/npc-system.md` | THE NPC SPAWN SYSTEM (11-16): how NPCs work today vs mondo's order (fixed levels per race, variants, rarity tiers, district caps + refill, zodiac, boss sheet); the proposal + build order. | Before ANY NPC / resident / enemy-level / capture-refill work, in any zone. |
| `docs/notes/flora.md` | THE FLORA (11-20): every zone's trees and small plants BY CLIMATE, worked out at room build (data.js `ZONE_FLORA`: a rule, no rows); the plant inventory; the Retro Foliage kit + hand-painted flowers. | Before planting in a zone, changing its ground sheets, adding a room to a zone, or moving a room on the map. |
| `docs/notes/areas-complexes.md` | Explorable areas, complexes, terrain rooms, Area Content Plan D1-D5, population. | Area / complex / site work. |
| `docs/notes/seamless-field-encounter.md` | Encounter, Phase 9 field stages, Seamless Field deliveries 1-10. | Fights in the explored room. |
| `docs/notes/story-party-progression.md` | Tutorial, party, bag, levels/XP, intake, debrief, capture. | Story-mode progression. |
| `docs/notes/champions-combat.md` | Battle rules, champ rework, races, Nexus/Arena, targeting, badges. | Combat rules / races. |
| `docs/notes/spells-vfx.md` | Spell VFX/timing, spell camera, finishers + EXECUTIONS, spell director. | Any spell / VFX work. A spell pass includes the 21 COMBO ATTACKS (three-vfx-effects.js `COMBO_PIECES`, probe `playtest_combos.js`; mondo 12-02). |
| `docs/notes/door-gun-skate-vehicles.md` | Door Gun revs, skateboarding revs, vehicles. | Those systems. |
| `docs/notes/character-creator.md` | Character creator revs 3-11, cloth, wardrobe. | Creator work. |
| `docs/notes/character-models-plan.md` | THE TRACKER for all new character-model work: MPFB bodies, creator rebuild, pack + Blender clothes, sway, the Meshy list, owner thread + status per piece. Remaking Meshy units (clothes + faces): `docs/notes/meshy-remake-plan.md`. | BEFORE any MPFB / creator / clothes / sway / Meshy-part / face work; update its row in the same PR. |
| `MODEL_LIST.md` (`node list-models.js` writes it) | THE master list: every 3D model in the game + how it was made (pack/author, MakeHuman, Meshy, Blender, code) + §8b every horizon / sky / monument builder and what it is made of (model files or three.js shapes) + §10 decor still missing. | ANY model OR horizon builder added/changed (a new `_hz*` / `_NR_BUILDERS` / `_hqLandmarkBuilders` / `_monBuilders` entry lands in §8b by itself): add a SOURCES row in list-models.js if new folder/pack/maker, rerun it, commit MODEL_LIST.md in the same PR (mondo 11-03). |
| `docs/notes/models-assets.md` | Model batches, kits, model queue, asset store, matte bake. | Adding models/assets. |
| `docs/notes/maps-terrain-battle.md` | Battle maps, moving maps, horizon, planets, sky. | Battle map work. |
| `docs/notes/ui-menus-audio.md` | Main menu, terminal, forge, HUD, nameplates, pause menu, music. | UI / audio work. |
| `docs/notes/editor.md` | The in-game editor (EDITOR_PLAN.md): editor.js, world file, E0+. | Editor work. |
| `docs/notes/rendering-loading-perf.md` | Polish passes, bloom, textures, loading/lanes, freezes, crashes. RENDERER_PLAN.md = the three.js r128→current upgrade + add-ons (R1-R7). WEBGPU_PLAN.md = the WebGL→WebGPU (TSL) port, W0-W13; read it before any shader/renderer work. THE PERF BEACON (12-04) = the game posts its own frame numbers to D1 `perf_beacons`: read that table before asking mondo for an F3. THE FRAME METER (12-15) = the one count of drawn pictures every perf reader uses (probe `playtest_meter.js`). | Render / load / perf work; before touching three.js versions. |
| `docs/notes/anti-cheat.md` | ANTI-CHEAT (11-18): where wallet, roster, Elo, results live, who decides, the open holes, dev tools to gate, the fix plan. | Before ANY wallet / economy / Elo / PvP-result / progress-sync / dev-tool work. |
| `docs/notes/branding.md` | THE BRANDING (11-20): every sign's business name, typeface and mark by zone, mondo's answers (Disaster Hills, Calamity Mutual, Mid Records, no Bangers), how a sign is renamed, what is built. | Before writing ANY sign, shop, billboard or place name, in any zone. |
| `docs/notes/inbox.md` | THE INBOX: mondo's drop-off folder `/mnt/project-files/inbox/` + the sorting routine (where each kind of file goes). | Whenever he says "sort the inbox" / "I dropped X", or a task needs a file he dropped. |

## RULE #0 — THE INBOX (mondo 11-03)
Files mondo uploads by hand go in `/mnt/project-files/inbox/` (huge ones: R2 bucket `dirtymondo`, prefix `inbox/`).
On "sort the inbox", follow docs/notes/inbox.md exactly: identify each file, leave it + ask if unsure, move it home
(repo / R2 / project files), models -> `node list-models.js` + MODEL_LIST.md, upload with `node sync-zip.js`, verify the
sha256, THEN remove the inbox copy and log it in `inbox/_sorted-log.md`. Never delete a file that has no verified home.

## RULE #1 — DELIVERY WORKFLOW (do this, nothing else)
The game loads its scripts from the R2 bucket, NOT from the repo and NOT from a
local server, so a merged commit alone does not change the live game. The
workflow (mondo's standing authorization, 2026-10-05: every thread commits,
pushes, opens a PR, merges it to main and writes the sync zip itself, in the
same turn as the fix, without asking first):
1. Edit the ACTUAL existing files in the repo in place (never create new GAME
   .js files, never split game logic into a new module — work with what's
   already there; that rule protects the fixed R2 upload set. Repo-only dev
   tooling at the repo root (deploy.js, load-data.js, bake-*.js) is fine —
   see TOOLING).
2. Commit on your thread branch, push it, open a PR and merge it to main.
   Before merging, `git fetch origin main` and merge main into the branch; if
   it conflicts, resolve by hand keeping BOTH sides, never one side wholesale.
   Never force-push main. Render auto-deploys index.html from main.
3. **UPLOAD IT YOURSELF (mondo 11-03, replaces the zip):** right after the merge run `node sync-zip.js --upload`
   (PUTs every file differing from origin/main to bucket `ewmusicsfx` = cdn.entropywars.net, re-checks each live).
   R2-only assets: `node sync-zip.js --put <local file> <R2 key> ...`. Reply: each file + sha256[:8], "live, nothing
   to upload". Never delete R2 objects you didn't upload. Auth = env Network secret (never in files/chat). Only if
   refused: the zip fallback below. FALLBACK — the CUMULATIVE SYNC ZIP with `node sync-zip.js`
   (does all of this step): for every R2 file that
   index.html on origin/main loads from cdn.entropywars.net, fetch the live
   copy (`curl --compressed` with a random query string) and compare its
   sha256 to origin/main. Zip EVERY differing file, taken from origin/main
   (not only this PR's files), to
   `/mnt/project-files/r2-sync/ENTROPY_WARS_SYNC_<UTC yyyymmdd-hhmm>.zip`,
   every file INSIDE one top-level folder `ENTROPY_WARS_SYNC_<same stamp>/`,
   even a single file. NEVER `zip -j` (a loose file unzips renamed, e.g.
   `three-renderer_3.js`; mondo 2026-10-13 + 2026-11-01).
   Re-fetch origin/main right before replying and rebuild if anything
   zipped changed. In the reply list each file with the first 8 chars of
   its sha256 and say "upload only the newest sync zip". Expected
   non-matches: react, react-dom, MeshLine (R2-only). ASSET_MANIFEST.json is in the repo since 2026-10-28: zip it when it differs.
4. Only on the zip fallback: the user uploads the newest zip to the R2 bucket.
Never deliver patches, diffs or loose files in place of the merged PR + upload (or zip).

### TOOLING
- **NO TESTS (2026-09-29, mondo):** the test suite, the check-* tools and the CI workflow were deleted. Never write
  test files, never run a test suite, never re-add CI. Check work with `node --check <file>` on the JS you edited
  (a stray brace in data.js takes the whole game down) and, when useful, a quick load/playtest of what changed.
- **THE TUTORIAL STAYS TRUE (2026-10-23):** a PR that changes a rule function named in data.js TUTORIAL_MECHANICS
  (`watch`) re-reads that lesson's coach steps in the same PR and fixes any line the change made wrong. No test, no tool.
- **NO TAPE / FIND / OLD-SAVE GUARDS (2026-09-27, mondo):** "I do not care about the tapes or the finds ... I do
  not care about save files or old saves." Don't migrate old save keys, and let tapes/finds move or drop when a
  room changes.
- The server RUNTIME derives the ACCT_* constants / starter lists / race lists from data.js at boot (server.js
  `ECON` object, headless load via load-data.js); the server literals are the boot-failure fallback, so keep them
  synced by hand when you change those lists in data.js.
- `npm run deploy` — USER-run (needs wrangler auth + EW_R2_BUCKET env): finds
  the changed R2 files (git status, explicit args, or `--all`), node --checks
  them, bumps the `?v=` token in index.html, uploads via wrangler, and prints
  the Render-redeploy reminder. `--dry-run` previews. Without a bucket it
  still bumps the token and prints a manual upload checklist. Claude has no
  wrangler creds; since 2026-11-03 Claude uploads itself with `node sync-zip.js --upload` / `--put` (RULE #1 step 3).
- `load-data.js` — loads data.js headlessly in a Node vm sandbox (real
  values, not a copy). Use it for any new data validation/tooling instead of
  regex-scraping data.js.
- `bake-spell-mods.js` (2026-09-26, SPELL_LIBRARY_PLAN.md Phase 0) — bakes a
  Spell Library export into data.js's literal rows (`node bake-spell-mods.js
  <export.json>`; `--stamp-tiers` wrote the explicit numeric `tier` on every
  row). Notes go to docs/spell-notes.md, never data.js.
  Phase 1 (the v2 screen): probe playtest_library.js. Phase 2 (the grid + the look): notes in ui-menus-audio.md +
  spells-vfx.md. Phases 3/4/5/6/7 (riders/passives/upgrades/families/pools): notes in champions-combat.md + ui-menus-audio.md. Phase 6: RACE_FAMILIES is the pool; SPELL_CATALOGUE.md.
- `bake-setup.js` (2026-10-28): `node bake-setup.js <Entropy_Wars_Setup_….json> [--keys k1,k2|all]` bakes mondo's SAVE
  EVERYTHING file (UI Maker > Share): the whole UI Maker store → hud.js UIM_SHIPPED, the look settings → index.html
  SHIPPED-KEYS; it lists every other setting (ask him before baking those). Never bake a theme-only file as "his setup".
  Notes: ui-menus-audio.md "pass 32".
- `bake-arenas.js` (2026-09-30, EDITOR_PLAN E8): picks each site's PvP 8×8 ARENA from its own room and writes data.js
  HQ_ARENA_RULES.picks (`node bake-arenas.js`, a few minutes; `--dry-run`). Rerun after a site room changes. Notes: editor.md "E8".
- THE BALANCE LAB, headless (2026-11-21): `EW_ALLOW_STALE=1 PW_CHROMIUM=/opt/pw-browsers/chromium node train_headless.js --lab balance --workers 3 --minutes 115 --out shots/bal/pN` (a tracked background task, 2 h cap),
  then `node bal-analyze.js` / `bal-families.js` / `bal-plan.js`. Merge main first (a stale checkout's server answers 503). Notes: docs/notes/balance-loop-20261121.md.
- `bake-power.js` (2026-10-29): `node bake-power.js <newest balance export> [older exports…] [--fit-stats] [--fit-on=2]` bakes Balance
  Lab data into data.js SPELL_POWER_RULES (SPELLS), POWER_TRAIT_RULES (PASSIVES) and, with --fit-stats, RACE_POWER_WEIGHTS + perPoint
  (held-out r printed). Notes: champions-combat.md "THE SPELL POWER" + "THE POWER REFIT".
- `bake-sway.py` (2026-11-01): `python3 bake-sway.py <preset> <in.glb> <out.glb>` bakes spring-bone chains (a cape) into a
  Meshy rig; three-renderer.js THE SWAY swings them. Notes: models-assets.md "THE SWAY".
- `bake-looks.js` (2026-11-01): `node bake-looks.js <Entropy_Wars_Race_Look_….json> [--dry-run] | --list | --remove race[:gender]` bakes a
  forge EXPORT DEFAULT LOOK into sprites.js RACE_CREATOR_LOOKS (a race's creator look replaces its Meshy model). Notes: character-creator.md "THE RACE LOOKS".
- `r2-layout.js` (2026-11-04): THE R2 LAYOUT (docs/notes/r2-layout-plan.md): `--copy/--verify <wave>`, `--manifest`, `--archive`.
  Moved folders = sprites.js EW_ASSET_MOVES (+ r2-layout.json); upload NEW files to the new folders.
- `bake-creator-thumbs.js` (2026-12-21): THE PICK PICTURES, a photo on every creator pick: `node bake-creator-thumbs.js --out shots/ccp` (shoots what is missing), then `--pack` + the printed `--put` line. A NEW creator pick gets its picture in the same PR. Notes: character-creator.md "THE PICK PICTURES".
- `bake-busts.js` (2026-12-25): every unit's 3D model as a cut-out picture, both ways round (`--out <dir>`, `--sheet`, `--pack`). Notes: ui-menus-audio.md "THE FACE-OFF".
- `bake-faces.js` (2026-11-03): .mhm face -> creator FACE preset. Notes: character-creator.md "THE FACE PRESETS".
- `bake-sculpt-head.py` (2026-12-22): a Meshy head sculpt -> an MPFB head shape + face skin + hair pick (the Music Producer). Notes: character-creator.md "THE SCULPTED LIKENESS".
- `bake-custom-shape.js` (2026-11-11): custom head shapes into mpfb_shapes.glb. Notes: character-creator.md "THE CUSTOM SHAPES".
- `bake-surfaces.py` (2026-12-27): THE SURFACES, ten grey grain sheets every plain-coloured code prop and ocean model wears. Notes: models-assets.md "THE SURFACES".
- `bake-cliff-grain.py` (2026-12-28): real rock over a Meshy rock whose picture is one flat grey (the cove cliffs of the Cove, Atlantis, the Sea Floor). Notes: models-assets.md "THE CLIFF GRAIN".
- `bake-lash-mesh.py` (2026-12-21): the MakeHuman mesh lashes as real hairs for the creator (`lash_mesh.json`). Notes: character-creator.md "THE REAL LASHES".
- `bake-outfit.py` (2026-11-12): a Meshy T2 a-pose remake of a unit -> its clothes as creator pieces on the MPFB bodies (`ewm_t2<unit>_outfit/_hat.glb`;
  sprites.js RACE_REMADE_LOOKS). Notes: models-assets.md "THE MESHY OUTFITS".
- `bake-paper-clips.py` + `bake-paper.py` (2026-12-26): THE PAPER STOCK, the scanned paper, clips, folder and ID card plastic of the paper UI (`Assets/ui/paper/lp_*`). Notes: ui-menus-audio.md "THE PAPER STOCK".
- `bake-rug.py` (2026-12-28): THE MEDALLION RUG, the straight rug (hung + laid) that replaced the crooked holy carpet everywhere. Notes: models-assets.md "THE MEDALLION RUG".
- `bake-necks.py` (2026-12-22): the clean necklines of every Meshy outfit, the last step of bake-outfit.py (per-unit settings = its `UNITS`). Notes: models-assets.md "THE NECKLINES".
- `bake-foliage.py` (2026-11-20): `python3 -I bake-foliage.py --retro <kit>/3D\ Models --tex <kit>/Textures --blend <flowerset.blend> --flowertex <dir> --out <dir>` (needs `pip install bpy`) turns the Retro Foliage kit + the hand-painted flowers into `rf_*` / `hp_*` GLBs and the one-sheet `ew_flora_field.glb`. Notes: flora.md.
- `bake-vistas.py` (2026-11-29): `python3 -I bake-vistas.py <out dir> [--only cone,range,…]` bakes THE VISTAS, the far mountains outside a map (real elevation surveys -> thinned mesh + painted colour sheet, `Assets/world/vistas/`); a room wears them by data.js `HQ_VISTAS`. Notes: maps-terrain-battle.md "THE VISTAS".
- `bake-medieval-hut.py` (2026-11-30): `python3 -I bake-medieval-hut.py <Medieval_Assets_Pack.blend> <out dir>` writes mondo's medieval hut pack as 21 `mh_*` GLBs, unchanged (catalogue group `Medieval Hut pack`). Notes: models-assets.md "THE MEDIEVAL HUT PACK" (how each piece stands), areas-complexes.md "CAME A LOT, THE MEDIEVAL HUT PACK".
- `bake-crops.js` (2026-11-27): `node bake-crops.js <out.png>` draws THE CROP CARDS sheet (the fields behind the Estate's corn line). Notes: flora.md G30 + G31.
- `bake-crop-beds.py` (2026-12-24): the sheet of THE CROP BEDS, the walked sunflower / wheat / lavender fields (`cropBeds` in a route's json). Notes: flora.md G32.
- `bake-demiurge.js` (2026-11-26): `node bake-demiurge.js <raw models dir> <out dir>` shrinks the Demiurge's Meshy bodies + parts and writes their bones. Notes: models-assets.md "THE DEMIURGE'S PARTS".
- `bake-brain.py` (2026-11-27): `python3 -I bake-brain.py <Meshy_AI_boltzmann_brain.glb> <out.glb> [--thick 4]` cuts the Floating Brain's still model into moving pieces (brain, eyeball, lids, tendrils on THE SWAY). Notes: champions-combat.md "THE FLOATING BRAIN'S PIECES".
- `bake-sedan-bot.py` (2026-11-27): `python3 -I bake-sedan-bot.py <models dir> <out.glb> --plates <dir> [--shots <prefix>] [--unit <prefix>]` cuts the Meshy sedan into hinged panels + glass and lays them on the rigged robot core (catalogue `car_sedan_bot`, F at the wheel); `--unit` also writes the battle unit's car + robot forms (`honda civic`). Notes: door-gun-skate-vehicles.md "THE SEDAN BOT". THE SEDAN'S IDLES + THE PLATES (11-28): `bake-plate.py <BarlowCondensed-Bold.ttf> <-SemiBold.ttf> <dir>` draws the plate sheets; notes same file.
- `bake-wings.py --soft` + `bake-tail.py` (2026-11-27): wing bones for wings fused to the body, a spring chain down a tail; `playtest_wings.js` = the probe. Notes: models-assets.md "THE SOFT WINGS" + "THE LOOSE TAILS", champions-combat.md "THE LOOSE WINGS EVERYWHERE".
- `bake-writhe.py` (2026-11-28): `python3 -I bake-writhe.py --arms|--hair <in.glb> <out.glb> [--mirror 1] [--persist 1] [--cut <part>] [--debug <dir>]` hangs one spring chain down each tentacle of a rigged Meshy GLB (the Kraken's arms, the Octopus Girl's hair); the race's `sway.wave` makes them writhe. Notes: models-assets.md "THE WRITHING TENTACLES".
- `bake-jelly.py` (2026-11-28): `python3 -I bake-jelly.py <mane|crown|nettle> <bell.glb> <arm.glb> <out.glb>` builds a real jellyfish in moving pieces from two Meshy parts (bell, one oral arm; thin tentacles made in code, all on THE SWAY); `playtest_jelly.js` = the probe. Notes: champions-combat.md "THE JELLYFISH, A REAL ONE".
- `bake-winged.py` (2026-11-28): a Meshy TEXTURE-stage model whose wings are loose pieces -> wings cut off, body rigged (Meshy via `--body-out` + `--rigged`, or fitted in code), wings put back on `ewwing_L/R` (they flap: THE LOOSE WINGS EVERYWHERE). Notes: champions-combat.md "THE HARPY + THE MOTH QUEEN".
- `bake-tarot.py` (2026-11-30): `python3 -I bake-tarot.py <tarotdactyl_rigged.glb> <out.glb>` re-weights the Tarotdactyl's wings (Meshy rigged it as a man) to four new wing bones. Notes: models-assets.md "THE TAROTDACTYL'S WINGS", champions-combat.md "THE ARTIST + THE TAROTDACTYL".
- `bake-hydra.py` (2026-11-30): `python3 -I bake-hydra.py <hydra_body.glb> <hydra_neck.glb> <out.glb>` rigs the Pit Hydra in code (body + seven necks on the three stumps; Meshy will not rig a four-legged body). Notes: models-assets.md "THE HYDRA'S BONES", champions-combat.md "THE HYDRA".
- `bake-wing-part.py` (2026-11-28): a wing modelled ON ITS OWN hung on both sides of a wingless rigged body (`ewwing_L/R`), the Succubus remake. Notes: models-assets.md "THE WING PART".
- `bake-wing-cut.py` + `bake-halo.py` (2026-12-03): `python3 -I bake-wing-cut.py <rigged body.glb> <whole-look.glb> <out.glb>` cuts the wings out of a Meshy whole-look model onto `ewwing_L/R` of the rigged body; `python3 -I bake-halo.py <body.glb> <source.glb> <out.glb> [--up 0.3]` hangs a loose halo ring on a new bone `ewhalo` (the Stained Glass Saint). Notes: models-assets.md "THE WING CUT + THE HALO PART".
- `bake-ouroboros.py` (2026-11-30): `python3 -I bake-ouroboros.py <straight Meshy snake.glb> <out.glb>` hangs a body modelled STRAIGHT on a tail-to-head bone chain and writes the ring as its rest pose (the Ouroboros; numpy, no Blender). Notes: champions-combat.md "THE OUROBOROS", models-assets.md "THE OUROBOROS' BONES".
- `bake-military-pack.py` (2026-11-30): `python3 -I bake-military-pack.py "<pack>/Military Vehicles.blend" <out dir>` writes BitSoft's Military Vehicles pack as 8 `mil_*` GLBs (nose at +Z, one mesh a vehicle). Notes: models-assets.md "THE MILITARY VEHICLES PACK", areas-complexes.md "AREA 51, THE MILITARY VEHICLES".
- `bake-candles.py` (2026-11-30): `python3 -I bake-candles.py <CandlesBLEND/Candles.blend> <Textures/Candles.png> <out dir>` writes mondo's PSX candles as 10 `cnd_*` GLBs, each LIT (a flame card a wick; catalogue group `PSX Candles pack`, 14 rows with the standing sizes). THE CANDLE PASS `docs/interiors/candles.js` `dress()` (a line in a zone tool) stands them at altars, on set tables, coffins and sigils. The ring of candles (`candle_ring` / `candleRing`) is GONE (mondo): never bring it back as a prop. Notes: models-assets.md "THE PSX CANDLES", areas-complexes.md "THE CANDLE PASS".
- `bake-melee-pack.py` (2026-11-30): `python3 -I bake-melee-pack.py <unpacked PSX-Melee-Pack> <out dir>` (plain Python) writes the 24 tools as 64 `mel_*` decor GLBs (lying / `_lean` / `_bloody`). Notes: models-assets.md "THE PSX MELEE PACK".
- `bake-construction-pack.py` (2026-11-30): `python3 -I bake-construction-pack.py <pack>/GLB/psx-low-poly-storage-construction-pack.glb <out dir>` (plain Python + Pillow) cuts AQUICOR's PSX Storage & Construction Pack into the 198 `con_*` GLBs, unchanged (catalogue group `PSX Storage & Construction pack`; first placed in Disaster City's Industrial district, `districts/I.js`). Notes: models-assets.md "THE PSX STORAGE & CONSTRUCTION PACK", areas-complexes.md "INDUSTRIAL, THE CONSTRUCTION PACK PASS".
- `bake-home-pack.py` (2026-12-01): `python3 -I bake-home-pack.py <pack>/GLB/psx-low-poly-home-interior-props-pack.glb <out dir>` cuts AQUICOR's PSX Home Interior pack into the 323 `home_*` GLBs, unchanged (catalogue group `PSX Home Interior pack`). `bake-house-garage.py` (same day) rolls up the House pack house's garage door (`city_house_garage`, the Conspiracy Theorist's garage). Notes: models-assets.md "THE PSX HOME INTERIOR PACK", areas-complexes.md "THE CONSPIRACY THEORIST'S GARAGE".
- `bake-western-pack.py` (2026-11-30): `python3 -I bake-western-pack.py <unzipped PSXWesternInteriorPack> <out dir>` turns NiKo Gillsky's PSX Western Interior Pack (.blend / .fbx) into the 35 `west_*` GLBs (catalogue rows at the top of data.js HQ_CATALOGUE_ALL; sheets `urban:West*`). Notes: models-assets.md "THE PSX WESTERN INTERIOR PACK".
- `bake-florida-pack.js` (2026-11-30): `node bake-florida-pack.js <unzipped pack>/ps1/glb <out dir>` writes AssetsFactory's PSX Florida Beachfront sampler as 15 `fl_*` GLBs, art unchanged (catalogue group `PSX Florida Beachfront pack`); `docs/disaster-city/florida.js` (run by the city bake) dresses the city's beach with them. Notes: models-assets.md "THE PSX FLORIDA BEACHFRONT PACK", areas-complexes.md "THE BEACH, THE FLORIDA PACK".
- `bake-desert-pack.py` (2026-11-30): `python3 -I bake-desert-pack.py <unzipped psx-style-western-desert-pack> <out dir>` turns NiKo Gillsky's PSX Western Desert Pack (.fbx) into the 15 `wdes_*` GLBs (cacti, stones, brush, a bison skull, the huge canyon rock; catalogue group `PSX Western Desert pack`). Notes: models-assets.md "THE PSX WESTERN DESERT PACK", areas-complexes.md "NOWHERE, THE POLISH PASS".
- `bake-shapes.py` (2026-12-02): `python3 -I bake-shapes.py <in.glb> <recipe> <out.glb> [--weld]` bakes shape keys (morph targets) into a rigged model; recipe `goo` = the Black Goo's shapes, `clay` = the Claymation Kid + Girl's (made off the skin weights; `--weld` = smooth an unwelded Meshy rig). `bake-claysaurus.py` (12-03) rigs the clay velociraptor in code. Notes: models-assets.md "THE SHAPE KEYS".
- `bake-rig-fix.py` (2026-11-19): `python3 -I bake-rig-fix.py <in.glb> <out.glb> --preset egirl | --set Joint=x,y,z` repairs a Meshy auto-rig's shoulders (joints + collarbone/arm weights). Notes: models-assets.md "THE RIG FIX".
- `bake-face.py` (2026-11-12): an old Meshy unit's head -> MPFB head shape + face skin (`<race>Face`, `ew_face_<race>`). Notes: character-creator.md "THE UNIT FACES".
- `bake-beards.py` (2026-11-02): `python3 -I bake-beards.py --mpfb /tmp/mpfb2 --packs /tmp/mhpacks [--only full]` joins a pack beard + moustache
  into one Facial hair pick (`ewb_beard_<key>.glb`). Notes: character-creator.md "THE JOINED BEARDS".
- `bake-disaster-city.js` (2026-11-13): writes the 144-plot Disaster City room (`site_prebuilt_downtown_streets`; the old streets = `…_oldstreets`) into data.js from
  `docs/disaster-city/city-layout.json`. Notes: areas-complexes.md "DISASTER CITY, THE 144 PLOTS". THE DISTRICT MOVE (11-15): districts stand per `docs/disaster-city/move.js`;
  a plot id is a NAME (its built place), not where it stands; district files still write in their home squares. Notes: same file, "THE DISTRICT MOVE".
  THE SPREAD (11-27): the tool ends by running `docs/disaster-city/spread.js`, which cuts the districts apart and lays the roads between them (the Highway through the city, the avenues, Bluff Drive, the parkway); a room coordinate is no longer a district file's (`hqCitySpread`). Notes: same file, "DISASTER CITY, THE SPREAD". THE HILLS REJOINED (11-28): `docs/disaster-city/hills-pass.js` (run by spread.js) sets the sign down as one word about Bluff Drive's line, builds THE SIGN VIEW and the shell at the Highway's end; the letters' plan is `districts/N.js` `exports.sign`, the ridge's lift its `RISE`. Notes: same file, "THE HILLS REJOINED".
  THE HOLLYWOOD HILLS (11-16) are its district N (`districts/N.js` + `hills-layout.json`), on 36 rows north of the plots (`room.north`), one room with the city. Notes: same file, "THE HOLLYWOOD HILLS ARE PART OF DISASTER CITY".
- `bake-cutscenes.js` (2026-11-15): `node bake-cutscenes.js <Entropy_Wars_Cutscene_Notes_….json> [--dry-run]` bakes mondo's CUTSCENE EDITOR export: changed
  lines into data.js STORY_CUTSCENES word for word; prints the cuts, added lines and notes to do by hand. Notes: story-party-progression.md "THE CUTSCENE EDITOR".
- `bake-quests.js` (2026-12-02): `node bake-quests.js <Story planner export.json> [--dry-run] [--only id,…]` writes the planner's game-ready quests (each step's Done when / optional / turn-in, the quest's order + mentioned / accepted / botched triggers) into data.js STORY_QUESTS_PLANNED; THE QUEST STATES (unknown → mentioned → accepted → achieved → completed + botched, script calls via `quest:<id>:<verb>` story flags). Notes: story-party-progression.md "THE QUEST STATES".
- `bake-dungeons.js` (2026-11-14): checks the plot dungeons (data.js PD_DUNGEONS). Notes: areas-complexes.md "PLOT DUNGEONS, THE BUILD".
- `bake-woods.js` (2026-11-15): writes The Woods on plots from `docs/areas/woods/layout.json`; since the One World test slice (11-17) THREE rooms: the Clearing (`…_fairy_forest_ow_clearing`) and Dead Man's Cave (`…_ow_creek`) at their world places, `site_prebuilt_fairy_forest_plots` = the Redwood Trail + the Ritual Ground (not moved). Notes: areas-complexes.md "THE WOODS ON PLOTS"; each district's content is its own file, `docs/areas/woods/districts/C|T|G|M.js` (11-16, one thread a district; the tool is shared: board note first). Rules: same file, "THE WOODS, THE DISTRICT FILES".
- `bake-trees.py` (2026-11-15): `python3 bake-trees.py <pack GLB folder> <out>` builds THE PAINTED TREES in code, no Blender (trunk + boughs in the pack's bark, round leaf puffs, leaf pictures drawn in three tones, no leaf under 40 % of the height; `rt:<name>_full`, tree_52-56). Notes: areas-complexes.md "THE PAINTED TREES". `--world-tree <out.glb>` (11-29) = the North Pole's giant white tree; notes "THE CUBE LANDSCAPES".
- `bake-giant-tree.py` (2026-12-24): `python3 bake-giant-tree.py <tree_rt_4.glb> <out dir>` builds THE GIANT TREE (180 m, the Bug Colony's; + its far copy) in code. Notes: areas-complexes.md "THE GIANT TREE".
- `bake-babel.py` (2026-12-24): `python3 bake-babel.py <dir with the Horror_* sheets> <out dir>` builds THE TOWER OF BABEL (150 m, hollow, on whole squares; + crown, clouds, kiln, far copy, `babel-foot.json`) in code. Notes: areas-complexes.md "BABEL, THE HOLLOW TOWER".
- `bake-tenochtitlan.py` (2026-12-24): the same arguments, builds TENOCHTITLAN's pyramid, court, star tower and houses in code. Notes: areas-complexes.md "TENOCHTITLAN, THE PAINTED CITY".
- `bake-agartha-city.py` + `bake-agartha.js` (2026-12-24): draw and lay AGARTHA, the crystal city, from `docs/areas/cavern/agartha/plan.js`; `bake-cave-kit.py` = the cave kit. Notes: areas-complexes.md "AGARTHA, THE CRYSTAL CITY".
- `bake-caves.py` (2026-12-24): THE DUG CAVES, the rock of a labyrinth room as one model: `node bake-ug.js cavern --cells`, `python3 bake-caves.py cavern <out dir>`, `node bake-ug.js cavern`. Notes: areas-complexes.md "THE DUG CAVES".
- `bake-leyline.py` (2026-12-24): the same arguments, builds THE LEY LINE's gates, ring, bed of light and watch tower in code (laid by `docs/areas/leylines/districts/Y-room.js`, `node bake-leylines.js`). Notes: areas-complexes.md "THE LEY LINE, THE GATES + THE RING".
- `bake-bug-colony.js` (2026-12-24): writes THE BUG COLONY's grounds round the giant tree (`site_prebuilt_fairy_forest_bugs`, 5 x 5 plots beside the Woods), then `node bake-map.js <room>`. Notes: areas-complexes.md "THE BUG COLONY, THE GROUNDS".
- `bake-bug-root.py` (2026-12-25): `python3 bake-bug-root.py <tree_rt_4.glb> <out dir>` builds the root ramps of the Bug Colony's PvP map, in the board's own frame. Notes: areas-complexes.md "THE BUG COLONY, THE PVP MAP".
- `bake-cove-kit.py` (2026-12-24): the galleon halves, cave, bergs and frozen Kraken of THE FROZEN SEA + PIRATES' COVE; the rooms' squares = `docs/areas/beach/frozen.js` / `cove.js`, laid by `bake-beach.js`. Notes: areas-complexes.md "THE FROZEN SEA + PIRATES' COVE, REBUILT".
- `bake-dutchman.js` (2026-12-24): writes THE FLYING DUTCHMAN, BELOW DECK (`site_prebuilt_revenge_below`: cabin, gun deck, berth, hold in one room), then `node bake-map.js <room>`; `bake-dutchman-kit.py` = its woodwork GLBs. Notes: areas-complexes.md "THE FLYING DUTCHMAN, BELOW DECK".
- `bake-bug-nest.js` + `bake-bug-nest.py` (2026-12-24): THE INSIDE OF THE GIANT TREE (`site_prebuilt_fairy_forest_nest`): `--cells`, then the .py (the model), then the .js. Notes: areas-complexes.md "THE GIANT TREE, THE INSIDE". THE HIVE + THE LOOKOUT outside = `bake-bug-hive.py <tree_rt_4.glb> <out>`; notes "THE GIANT TREE, THE HIVE".
- `bake-camelot.js` (2026-11-15): THE SNOWY PINES (11-20) = 22 plots, three wide, DESIGNED IN THE ROOM'S OWN FRAME: `districts/N-room.js`, and so The Forest (21 plots, `W-room.js`) and The Fairy Forest (13, `F-room.js`) (a wood's room design, the tool's step 0; notes areas-complexes.md "THE SNOWY PINES, THREE PLOTS WIDE"); a map change after v13 = a row in `docs/plans/one-world/after-v13.js` (it writes plots.json; `gen.js --plots` no longer can), then `node bake-map.js <room>`. writes Camelot Kingdom on plots (from `docs/areas/camelot/layout.json`; since One World phase 3 (11-17) FIVE rooms at their world places: the castle + village block `site_prebuilt_camelot_kingdom` + `…_ow_pines`, `…_ow_garden`, `…_ow_fairy`, `…_ow_forest`; `--home` = the old single room; notes areas-complexes.md "ONE WORLD, CAMELOT KINGDOM RE-LAID"; plan 3 = castle, village, town wall, moat, woods; the castle = redesign 2, one palace on a two-step hill, its squares in the layout's `castle`). What stands in a district is in `docs/areas/camelot/districts/<K T L F N W>.js` (11-16, one thread a file; rules: areas-complexes.md "CAMELOT, THE DISTRICT FILES"). A rebuilt area's old rooms go in data.js `DOOR_HQ.retired` in the same PR. Notes: areas-complexes.md "CAMELOT KINGDOM ON PLOTS" + "CAMELOT CASTLE, REDESIGN 2".
- `bake-camelot-sky.js` (2026-12-25): writes THE CASTLE IN THE SKY (`site_prebuilt_camelot_sky`, behind the palace's Spire Room door + secret chimney); the three Camelot tools share `docs/areas/camelot/castle-kit.js`. Notes: areas-complexes.md "THE CASTLE IN THE SKY, REBUILT".
- `bake-camelot-castle.js` (2026-11-15): writes Camelot Castle, one stacked room on six levels (`site_prebuilt_camelot_palace`); the rules for floors over floors are in its header. Notes: areas-complexes.md "CAMELOT CASTLE, ONE STACKED BUILDING".
- `bake-desert.js` (2026-11-15): writes The Desert on plots (`site_prebuilt_area51_desert`, from `docs/areas/desert/layout.json`). Notes: areas-complexes.md "THE DESERT ON PLOTS". THE DISTRICT FILES (11-16): the four districts' content = `docs/areas/desert/districts/<C|W|A|G>.js`, one thread a file; rules: same notes file, "THE DESERT, THE DISTRICT FILES".
- `bake-desert-insides.js` (2026-11-15): writes Hangar 18, the White Rooms and the inside of the Great Pyramid on whole squares (plan `docs/plans/desert/insides_plan.png`). Notes: areas-complexes.md "THE DESERT'S INSIDES".
- `bake-mountains.js` (2026-11-15): THE MOUNTAINS ARE ONE SKI MOUNTAIN (11-20): one room `site_prebuilt_shasta_ow_lodge` (84 plots, Olympus on top, the Ski Lodge at the foot) + The Long Descent `…_ow_shasta`, stood by THE PLAN `docs/plans/world-polish/thread5/draw-mountain.js` (levels, runs, ways; it checks itself); after a plan change: `node docs/plans/one-world/after-v13.js`, the bake, `bake-map.js`. Notes: areas-complexes.md "THE MOUNTAINS, ONE SKI MOUNTAIN". Olympus' crown + the North Pole's surroundings (12-25) = `districts/O-room.js` / `N-room.js`, laid last; notes "MOUNT OLYMPUS + THE NORTH POLE, REBUILT"; signs = `docs/areas/mountains/signs.js`, one row a sign. Before: writes The Mountains + the North Pole village on plots (`site_prebuilt_shasta_mountains`, `site_prebuilt_northpole_plots`, from `docs/areas/mountains/layout.json`). The Hollywood Hills left it 11-16 (Disaster City's district N). Notes: areas-complexes.md "THE MOUNTAINS ON PLOTS" + "THE HOLLYWOOD HILLS + THE SWAP"; what stands on the plots = one file a district, `docs/areas/mountains/districts/<N P K O S>.js`, rules "THE MOUNTAINS, THE DISTRICT FILES" (11-16).
- `bake-estate.js` (2026-11-15): writes The Estate on plots (from `docs/areas/estate/layout.json`; the corn is the wall); since One World phase 3 (11-17) FOUR rooms at their world places: the Corn Fields (`site_prebuilt_skinwalker_ow_corn`, County Lane down its middle), the Lake (`…_ow_lake`, written by `bake-route.js R7`), the Haunted House (`…_ow_house`), the Ranch (`…_ow_ranch`); `site_prebuilt_skinwalker_estate` is retired. Districts = `docs/areas/estate/districts/{C,L,H,R}.js`, one thread a file (11-16). Notes: areas-complexes.md "THE ESTATE ON PLOTS" + "THE ESTATE, THE DISTRICT FILES".
- `bake-hyperbolea.js` (2026-11-30): writes HYPERBOLEA (`site_prebuilt_hollow_earth_ug_hyperbolea`, 5 x 4 plots under Hollow Earth, the sword-and-sorcery land) from the height plan `docs/plans/world-polish/plans/hyperbolea.js` + its two links; `--check` compares the feet with the plan; districts = `docs/areas/hyperbolea/districts/<S G J C R>.js`, one thread a file; the eight `hb_*` set pieces' keys = `docs/areas/hyperbolea/set-pieces.js`. Notes: areas-complexes.md "HYPERBOLEA, THE ROOM".
- `bake-hyperbolea-land.py` (2026-12-25): cuts HYPERBOLEA's cliffs (one model, from `land.json` that the tool above writes). Notes: areas-complexes.md "HYPERBOLEA, THE REBUILD".
- `bake-labyrinth.js <design>` (2026-11-20, world polish thread 10): an underground plan (`plans/ug-<district>.js`) laid as a room square for square; THE SEWERS = `node bake-labyrinth.js docs/areas/sewers/districts/room.js` (`site_prebuilt_downtown_underworld`, 8 x 6 plots, levels 118-144; `bake-sewers.js` is RETIRED, its district files are the record; their look since 12-24 = `docs/areas/sewers/look.js` + `districts/look.js`, notes "THE SEWERS REBUILT, PLAN 2"). Notes: areas-complexes.md "THE SEWERS' LABYRINTH"; waterfalls (`k: 'fall'` rows, any room): same file, "THE WATERFALLS".
- `bake-pvp-map.js` (2026-12-25): THE PVP MAPS' OWN ROOMS: `--find <story room>` lists the best spots, `node bake-pvp-map.js docs/areas/pvp/<name>.js` cuts one into a small room with a fair 13 x 13 / 11 x 11 board (corner or edge starts; an unfair board is refused), `--check` judges all. Notes: maps-terrain-battle.md "THE PVP MAPS' OWN ROOMS".
- `bake-nebula.py` (2026-12-28) + `docs/areas/pvp-dress.js`: painted nebula skies for space rooms; the ground lines + lamps that dress a PvP map round its board. Notes: maps-terrain-battle.md "THE EMPTY MAPS, DRESSED".
- `find-doors.js` (2026-11-23): THE DOOR FINDER (mondo: every door opens). `node find-doors.js <room id…> | --all [--jobs 3] | --zone "<ZONE>"` lists every door that does not open (painted, pack building, solid row) and whether its ground is reached; an unreached door becomes a window or moves to a reached side. Furnish an opened one with THE INTERIOR KITS `docs/interiors/kits.js` (`kit: 'shop'` on a city row). Notes: areas-complexes.md "THE DOOR FINDER" + "THE INTERIOR KITS".
- `find-collision.js` (2026-12-04): THE COLLISION AUDIT (mondo: fix the collision of everything). `node find-collision.js <room id…> [--spots 4] [--at x,z;x,z] [--onlyglb zzzz] [--before]` compares what is DRAWN with what the walker stands on and bumps into, and lists every hole, unseen wall and walk-through mass. A builder that draws something solid calls three-renderer.js `_mcForMeshes` (WHAT IS DRAWN SOLID IS SOLID). Run it on a room after changing how it is walked. Notes: models-assets.md "THE SOLID LOOK".
- `find-softlocks.js` (2026-11-22): THE SOFT-LOCK FINDER. `node find-softlocks.js <room id…> | --all [--jobs 4] | --zone "<ZONE>"` lists every pit, crevice at a wall's foot and drop with no way back, by the walker's own rule. Run it on a room you built or changed before the PR. mondo's rule: beside a wall or an edge the ground goes STRAIGHT UP, a gradient only on open ground that leads somewhere. Notes: areas-complexes.md "THE SOFT-LOCK FINDER + THE STRAIGHT RAISE".
- `find-step-doors.js` (2026-11-30): THE DOORWAY STEP SCAN. `node find-step-doors.js` lists every Disaster City doorway whose ground outside is not at the floor inside (a buried door, a door in the air). Run it after a change to a district's doors or levels. Notes: areas-complexes.md "THE DOORS OFF THE STEPS".
- `find-bumps.js` (2026-11-27): THE ROAD SCANNER. `node find-bumps.js [room id]` walks every `gen.streets` row on the walker's feet and lists every STEP, BUMP and DIP of a road. Run it after a change to the spread or a street. Notes: areas-complexes.md "THE SPREAD, THE POLISH PASS".
- `docs/disaster-city/place-pass.js` (2026-12-25): THE PLACED STREET, a pass of the city bake: doors clear, pots in pairs, benches with a view, hedges in the beds, signs on their canopies, ledges shut; a district joins by its letter in `ON`. Notes: areas-complexes.md "DISASTER CITY, THE PLACED STREET".
- `docs/disaster-city/sweep-IR.js` (2026-12-28): Industrial + Southside, lit windows, dressed walls, found-object giants, a pass of the city bake. Notes: areas-complexes.md "DISASTER CITY, THE SWEEP".
- `docs/disaster-city/sweep-HU.js` (2026-12-28): the giant sculptures, court floors, lit windows of Hero Plaza + the University, a pass of the city bake. Notes: areas-complexes.md "HERO PLAZA + THE UNIVERSITY, THE SWEEP".
- `docs/disaster-city/sweep-FC.js` (2026-12-28): THE BARE SQUARES of Financial + Civic Center, a pass of the city bake. Notes: areas-complexes.md "DISASTER CITY, THE BARE SQUARES (F + C)".
- `docs/disaster-city/jazz-club.js` (2026-12-25): A MINOR CATASTROPHE, the jazz club in Entertainment, a pass of the city bake. Notes: areas-complexes.md "A MINOR CATASTROPHE, THE JAZZ CLUB".
- `find-cramped.js` (2026-11-30): THE WALKWAY CHECK (mondo: no bench in the middle of a thin walk). `node find-cramped.js [--all] [--near x,z]` lists every Disaster City prop that stands in a walk's walking line (MID) or leaves under 1.5 m to pass (PINCH); the city bake's last pass (`docs/disaster-city/sidewalk-pass.js`) moves street furniture to the wall band or the kerb band. Notes: areas-complexes.md "DISASTER CITY, THE CLEAR WALK".
- `find-doorways.js` (2026-11-26): THE DOORWAY CHECK (DOOR HQ 2.0, mondo: nothing and nobody in a doorway). `node find-doorways.js [room id…]` fails any DOOR HQ room with a prop, a post (agent, native, cast) or a walker stop inside the 3.5 m clear square inside a door. Run it on every DOOR HQ room a PR builds or changes. Notes: hq-building-rooms.md "THE DOORWAY CHECK".
- `bake-dumb.js` (2026-11-16): writes The D.U.M.B. on plots (`site_prebuilt_dumb_base`, 7 x 7, all underground, from `docs/areas/dumb/layout.json`, itself written by `docs/plans/world-zones/draw-dumb.js`); districts = `docs/areas/dumb/districts/K|P|S|R|C.js`, one thread a file; the White Rooms live in R. Notes: areas-complexes.md "THE D.U.M.B. ON PLOTS" + "THE D.U.M.B. REBUILT" (12-24; its Meshy pieces = `bake-dumb-models.py`).
- `bake-spaceship.js` (2026-12-24): writes THE SPACESHIP's inside, one room (`site_prebuilt_derelict_airlock`: bridge, crew deck, hold, airlock) from the square plan in the tool. Notes: areas-complexes.md "THE SPACESHIP, ONE ROOM".
- `bake-molten.js` (2026-12-24): `node bake-molten.js <gtlf folder> <out dir>` writes the CC0 Molten Maps Sci-Fi pack's pieces as `mlt_*` GLBs + their catalogue rows. Notes: models-assets.md "THE MOLTEN MAPS SCI-FI PACK".
- `bake-space.js` (2026-11-16): writes OUTER SPACE on plots, four rooms, one a world (`site_prebuilt_moon_plots`, `…_mars_plots`, `…_saturn_plots`, `…_singularity_plots`; the Spaceship stays handmade) from `docs/areas/space/layout.json`, which `docs/plans/world-zones/draw-space.js` writes (the heights are the map). Districts = `docs/areas/space/districts/<M C F · Y V R · H G · D A>.js`, one thread a file. Notes: areas-complexes.md "OUTER SPACE ON PLOTS" + "OUTER SPACE, THE ZONE KIT". The open ground of the balls (landmarks, drifts, hills, lamps) = `docs/areas/space/wilds.js` (12-28); notes "OUTER SPACE, THE WILDS".
- `bake-astral.js` (2026-11-16): writes The Astral Realm on plots (`site_prebuilt_lookingglass_realm`, 36 islands over the void, from `docs/areas/astral/layout.json`, itself written by `docs/plans/world-zones/draw-astral.js`); districts = `docs/areas/astral/districts/S|L|N.js`. Notes: areas-complexes.md "THE ASTRAL REALM ON PLOTS".
- `bake-deep.js` (2026-11-16): writes The Deep on plots (`site_prebuilt_atlantis_deep`, 8 x 5, a drowned room: Atlantis' ring city, the Sea Floor, the Trench) + the Temple of the Deep's dry inside (`site_prebuilt_atlantis_pocket`), from `docs/areas/deep/layout.json` (made by `docs/plans/world-zones/make-deep.py`); districts = `docs/areas/deep/districts/C|R|S|T.js`, one thread a file. The open floor, cliffs, kelp + Station (12-24) = `docs/areas/deep/open-floor.js`. Notes: areas-complexes.md "THE DEEP ON PLOTS" + "ATLANTIS + THE DEEP, REBUILT".
- `bake-afterlife.js` (2026-11-16): writes Heaven + Hell + Vatican on plots, FOUR rooms (`site_prebuilt_hell_plots` 4 x 4, `site_prebuilt_vatican_under` = the Catacombs 3 x 2, `site_prebuilt_vatican_plots` 6 x 4, `site_prebuilt_heaven_plots` 4 x 5) from `docs/areas/afterlife/layout.json`; THE MAP is `docs/plans/world-zones/draw-afterlife.js` (run it, then the bake). 14 districts = `docs/areas/afterlife/districts/<B S P C G K R D L W T A F Y>.js`, one thread a file. HEAVEN (12-24) = one file, `districts/heaven-room.js`; notes "HEAVEN, THE REBUILD". HELL (12-24) = `districts/hell-room.js` over R/D/L/W; notes "HELL, THE REBUILD". Notes: areas-complexes.md "HEAVEN + HELL + VATICAN ON PLOTS" + "THE AFTERLIFE, THE ZONE KIT".
- `docs/areas/snow-dress.js` (2026-12-28): THE SNOW FIELDS, what stands in the empty snow of seven rooms, called by their own bake tools. Notes: areas-complexes.md "THE SNOW FIELDS".
- `bake-antarctica.js` (2026-11-16): writes Antarctica on plots (`site_prebuilt_antarctica_plots`, 6 x 6, from `docs/areas/antarctica/layout.json`, itself written by `docs/plans/world-zones/draw-antarctica.js`; the wall, ridges, crevasse and sea are the height sheet); districts = `docs/areas/antarctica/districts/H|W|C|S|O|F.js`, one thread a file. Notes: areas-complexes.md "ANTARCTICA ON PLOTS" + "ANTARCTICA, THE ZONE KIT".
- `bake-cavern.js` (2026-11-16): writes The Cavern on plots (`site_prebuilt_hollow_earth_cavern`: the Cavern, Hollow Earth, Agartha, from `docs/areas/cavern/layout.json`); districts = `docs/areas/cavern/districts/K|H|A.js`, one thread a file; `shell.suns` = a room's big lights. Notes: areas-complexes.md "THE CAVERN ON PLOTS" + "THE CAVERN, THE ZONE KIT".
- `bake-dmt.js` (2026-11-27): writes THE INSIDE OF THE BLACK CUBE, the DMT realm (`site_prebuilt_cube_dmt`, nine floating platforms; the plan is the table at the tool's top); `--stills <dir>` writes the trip sheets' still pictures. Plan `docs/plans/dmt-realm/PLAN.md`; notes areas-complexes.md "THE INSIDE OF THE CUBE" (THE TRIP SHEETS `dmt_*`: textures drawn in code, both renderers).
- `bake-katana.js` (2026-11-20): writes KATANA ISLAND on plots (`site_prebuilt_bermuda_katana`, 29 plots in a 9 x 9 box, from `docs/areas/katana/layout.js`; districts = `docs/areas/katana/districts/<B …>.js`; all six districts stand, pass 1; a NEW island just south of the Volcano Island, which stays (mondo 11-20: "part of the empire, like how Japan is made up of multiple islands"); the skiff from the Harbour lands at the bay's pier, a boat from its East Shore goes on to the Volcano Island). Notes: areas-complexes.md "KATANA ISLAND, THE PLAN" + "THE PILOT" (the curved roof in code `jroof`, the blossom trees `cherry` / `maple`). ONE ROOM WITH THE VOLCANO ISLAND (11-30): its last step `docs/areas/katana/join-volcano.js` sets Katana and the Volcano Island (bake-beach.js's block) down in one room, 9 x 15 plots; after `node bake-beach.js` run this tool. Notes: areas-complexes.md "THE EMPIRE'S ISLANDS, ONE ROOM".
- `bake-hospital.js` (2026-12-01): writes NEW HAVEN HOSPITAL's four floors (`site_prebuilt_newhaven_hospital`, over the clinic in districts/U.js; the city lift door = data.js `hospitalInstall`). Notes: areas-complexes.md "NEW HAVEN HOSPITAL".
- `bake-mall.js` (2026-11-20): writes THE BAYSIDE MALL's inside (`site_prebuilt_bayside_mall`, two floors, the same box as its outside in Bayside) from `docs/disaster-city/mall/box.js`; the city tool draws the outside from the same file (`districts/B.js` mallShell). Run both after a change to the box. Notes: areas-complexes.md "THE BAYSIDE MALL".
- `bake-katana.js` (2026-11-20): writes KATANA ISLAND on plots (`site_prebuilt_bermuda_katana`, 30 plots in a 9 x 9 box, from `docs/areas/katana/layout.js`; districts = `docs/areas/katana/districts/<B …>.js`; all six districts stand, pass 1; a NEW island just south of the Volcano Island, which stays (mondo 11-20: "part of the empire, like how Japan is made up of multiple islands"); the skiff from the Harbour lands at the bay's pier, a boat from its East Shore goes on to the Volcano Island). Notes: areas-complexes.md "KATANA ISLAND, THE PLAN" + "THE PILOT" (the curved roof in code `jroof`, the blossom trees `cherry` / `maple`).
- `bake-beach.js` (2026-11-15): writes The Beach on plots (`site_prebuilt_bermuda_beach`, a sea room, from `docs/areas/beach/layout.json`; the heights are the map). ONE BEACH, ONE ROOM (11-27): this room is RETIRED as a room; its block is the SOURCE that `docs/disaster-city/harbour.js` (run by the city bake) lays into Disaster City's room east of the Shore (x 392..532): after this tool, run `node bake-disaster-city.js`. Notes: areas-complexes.md "ONE BEACH, ONE ROOM". ONE BEACH (11-20): THE BEACH IS DISASTER CITY'S COAST (`docs/disaster-city/districts/B.js` beach() + `W.js`, which runs `S.js`); this room is THE HARBOUR, no Shore in it, reached by walking the Long Pier. Notes: areas-complexes.md "ONE BEACH". District content = `docs/areas/beach/districts/S|H|O|T.js` (11-16), one thread a file. Notes: areas-complexes.md "THE BEACH ON PLOTS" + "THE BEACH, THE DISTRICT FILES".
- `bake-leylines.js` (2026-11-16): writes Leylines on plots (since the One World move, 11-17: THREE rooms at their world places, the Line `…_ow_line`, Babel + Tenochtitlan `…_ow_babel`, Stonehenge `…_ow_henge`, Bug Colony left 12-24 for its own zone; notes "LEYLINES, THE ONE WORLD MOVE"; was `site_prebuilt_gobekli_ancient`, 9 x 7, one glowing line, from `docs/areas/leylines/layout.json`, itself written by `docs/plans/world-zones/draw-leylines.js`); districts = `docs/areas/leylines/districts/G|B|S|Y|T|Z.js`, one thread a file. Notes: areas-complexes.md "LEYLINES ON PLOTS" + "LEYLINES, THE ZONE KIT".
- `bake-internet.js` (2026-11-17): writes THE INTERNET on plots (`site_prebuilt_internet_web`, plan 3: 9 x 9, 71 tiles over a glowing grid, CYBERSPACE: no buildings, cars or roads; from `docs/areas/internet/layout.json`, written by `docs/plans/world-zones/draw-internet.js`); districts = `docs/areas/internet/districts/H|S|M|F|V|C|B|K|D.js`, one thread a file; kit `docs/areas/internet/kit.js`. Notes: areas-complexes.md "THE INTERNET, PLAN 3" (+ THE MAIL: moving platforms, any room).
- `bake-net-art.js` (2026-12-25): `node bake-net-art.js textures` draws THE INTERNET'S SCREENS (the 2001 windows, wallpaper, lawn, key tiles) from `docs/areas/internet/art/windows.json`, after every `node bake-internet.js` that changed a board; then `--put` + `bake-sheet-copies.js`. Notes: areas-complexes.md "THE INTERNET + THE ASTRAL REALM, REBUILT" (also the Astral Realm's heights + giants, `docs/areas/astral/tiles.js`).
- `bake-route.js` (2026-11-17): THE ROUTE KIT (One World): `node bake-route.js <R1…R12 | L1…L16 | DH1…DH4> [--look trail|road|highway] [--from i --to j]` writes a route room (`site_ow_<id>`) from `docs/plans/one-world/plots.json` (itself written by `node docs/plans/one-world/gen.js --plots`; never by hand), dressed by each plot's ground kind. Notes: areas-complexes.md "ONE WORLD, THE ZONE MOVES" (the plot list, where a room stands = `HQ_ZONE_MAP` `wx, wy` / `room.world`, the room-splitting rule, the kit, `terrain.edges.world`).
- `ow-places.js` (2026-11-17): THE PLACES ON THE WAY, the table bake-route.js lays one of on every route plot (names = ideas, marked). Notes: areas-complexes.md "THE ROUTE KIT, what the slice added", THE PLACES.
- `ow-move.js` (2026-11-17): THE PLOT MOVER a zone tool calls to stand its home-frame plots at their One World places (bake-woods.js / bake-estate.js THE ONE WORLD MOVE are the pattern). Notes: areas-complexes.md "ONE WORLD, THE TEST SLICE"; the slice's report = `docs/plans/one-world/TEST_SLICE_REPORT.md` (read before any phase 3 / 4 zone work).
- `ow-census.js` (2026-11-17): the count before and after a One World zone move (`node ow-census.js <old room> > before.json`, then `--diff before.json <new rooms>`: "nothing missing"). Notes: areas-complexes.md "ONE WORLD, HOW A ZONE MOVES".
- `bake-map.js` (2026-11-16): THE MAP REMAKE: every plot-built room's ground -> `Assets/ui/map/<room>.png` (one pixel a square) + data.js HQ_ZONE_MAP (zone places, districts, the city's plots). Rerun for a room whose heights changed, then `--put` its picture. Notes: ui-menus-audio.md "THE MAP REMAKE".
- `grow-room.js` (2026-10-28): `node grow-room.js <prebuilt_site | room id…> [--k 2] [--dry-run]` grows a room ×k in plan for
  the 3.5 m squares (props real size, kept with their walls/tables) and compares its lattice. Notes: maps-terrain-battle.md "2× EVERYWHERE".
- `bake-city-chunks.js` (2026-12-19): THE CITY IN CHUNK FILES, the offline half: `node bake-city-chunks.js [room] --cells="3,-1;2,-1" | --cells=all [--proof --views=docs/plans/dc-chunks/trial-views.json]` stands the city in a browser and writes each 96 m square as a pre-merged chunk file (`shots/chunks/<room>/c_*.glb` + far `f_*.glb`; pictures pointed at, never copied). THE LOADER (12-21): the game reads them behind `?chunks=1` (three-renderer.js `_ckf*`, `ThreeRenderer.chunks()`); the files live on R2 `Assets/chunks/<room>/`. After ANY change to Disaster City's room run `--cells=all` again and `--put` the files (the loader refuses an old bake by its stamp: the old way, never a wrong picture); `--play=on|off` = its probe. Format: `docs/plans/dc-chunks/FORMAT.md`. Notes: rendering-loading-perf.md "THE CITY IN CHUNK FILES" + "THE CITY FROM CHUNK FILES, the loader".
- `bake-pipe-book.js` (2026-12-24): THE PIPELINE BOOK, the list of GPU pipelines the game makes behind its loading cards (`--gather <dir>`, `--pack <dir> --out f`, then `--put` to `Assets/data/pipe_book.json`). Again after a batch of new units / spells or a shader change. Notes: rendering-loading-perf.md "THE PIPELINE BOOK".
- `bake-sheet-copies.js` (2026-12-16): `node bake-sheet-copies.js <out dir> [--only <name>]` writes the GPU-compressed twin of each loose 1024 px sheet (calm ground, DOOR HQ walls); a new such sheet gets its twin in the same PR. Notes: rendering-loading-perf.md "THE SHEET COPIES".
- `find-unoptimized.js` (2026-11-29): THE OPTIMIZE CHECK, lists every game-named GLB on R2 with no optimized copy; `--fix` makes, checks, uploads
  and lists them (RULE #1f). Notes: models-assets.md "THE OPTIMIZE CHECK".
- `optimize-assets.js` / `manifest-assets.js` (2026-09-27, OPEN_WORLD_PLAN Phase 9): `npm run optimize -- <dir>` writes
  `<name>.opt.glb` (meshopt + WebP, NO quantize: r128 reads it raw on the CPU) beside each GLB; `npm run manifest --
  <bucket mirror>` writes ASSET_MANIFEST.json ([bytes, sha] per bucket path). The game loads a listed `.opt.glb` in place
  of its original and fetches every listed file as `?h=<sha>`. Notes: docs/notes/models-assets.md "THE ASSETS".
  `--lossless` (2026-11-14): byte-exact repack (meshopt in place + PNG→lossless WebP, verified) — the one for creator data files;
  notes models-assets.md "THE LOSSLESS PASS".
  Phase 10: `--lod` also bakes `<name>.lod1.glb` / `.lod2.glb` (geometry only) that the game draws far off.
  Phase 11 (the smooth attach: sliced build, compile warm-up, static batch, bitmaps): notes in
  rendering-loading-perf.md "THE SMOOTH ATTACH".
  Phase 12 = WORLD_GEOGRAPHY_PLAN G1 (portals `_hqCull*`, memory budget `_mm*`, the MEM line): notes rendering-loading-perf.md "THE PORTALS + THE MEMORY BUDGET".
- THE LAND is CUT (2026-09-29, ZONES_PLAN.md Z0): no bake-land.js, no land.json, no HQ_LAND, no LAND/ATLAS map tabs, no
  editor land mode. The world is DOOR HQ + zones behind doors (ZONES_PLAN.md, the plan of record; its §12 is the log). The
  stage (door-joined parts, no card) is HQ-only: HQ_STAGE_RULES.zones. Engine rows (heap, LOD, instance, cull, queue) are
  HQ_ENGINE_RULES. OPEN_WORLD_PLAN.md + WORLD_GEOGRAPHY_PLAN.md are history in docs/archive/.
- `migrations/*.sql` (added 2026-07-29) — versioned D1 schema, applied at
  boot by server.js `runMigrations` (recorded in `schema_migrations`;
  duplicate-column/already-exists errors are tolerated so it converges on
  the pre-existing live DB). Schema changes = a NEW `NNN_*.sql` file, never
  ad-hoc ALTERs in code. Account tokens are SHA-256-hashed at rest since
  2026-07-29 (`players.token_hash`; plaintext column holds a `'#'+hash`
  tombstone, legacy rows are backfilled at boot — all lookups MUST go
  through server.js `findPlayerByToken`). HTTP endpoints are per-IP
  rate-limited (`httpRateLimit`). Production checklist: set
  `EW_ALLOWED_ORIGINS` on Render so arbitrary sites can't open sockets.

### RULE #1c — BROWSER RUNS: YES FOR ANYTHING VISUAL, NOT FOR THE REST (mondo 11-15, replaces "do not playtest unless asked")
mondo 11-15: "you are allowed to playtest and screenshot for anything visual". A change you can only judge by looking at it
(a room, a building, props, terrain, a model, VFX, camera, UI, HUD) gets a browser run and screenshots without asking first:
look at the pictures yourself, fix what is wrong, and show him the proof picture with the `[EW BUILD]` HEAD (RULE #1d).
A change that is not visual (rules, data, numbers, tooling, docs) still gets only `node --check <file>`: browser runs burn a
lot of his tokens, so no full "play a match" playtest unless he asks for one ("playtest <mode>"). Keep runs few and aimed:
one probe run with several views beats many runs. Probe tips: PLAYTEST_NOTES.md "THE CITY PROBE".
**WebGPU proof (mondo plays Firefox/Mac/WebGPU):** `EW_PROBE_GL=firefox` (his browser, WebGPU on lavapipe) or `EW_PROBE_GL=webgpu`
(Chromium, headless) + `?ew_gpu=webgpu` draw real WebGPU pictures (12-05); probe `playtest_webgpu.js`; PLAYTEST_NOTES.md "THE WEBGPU RECIPE".
**Every probe launches through `probe-fast.js`** (11-16: llvmpipe, held screenshot, `roomReady`, the checkout's scripts): never
`chromium.launch` directly, never a fixed `--wait=150000`; read "THE FAST PROBE" there before writing a probe.

### RULE #1d — THE FRESH CHECK: NEVER BUILD OR TEST ON AN OLD COPY (mondo 11-15)
A cloud container's clone is shallow and its local `origin/main` ref can be DAYS old. On 11-15 a thread ran
`git checkout -B <branch> origin/main` without fetching, got the 11-09 game and posted a proof picture of it.
- FIRST command of every thread, and again before any browser run or proof picture:
  `git fetch origin main && git merge origin/main` (branch from the FETCHED ref only). "refusing to merge unrelated
  histories" = shallow clone: `git fetch --deepen=300 origin main`, then merge.
- `node fresh-check.js` prints `[EW BUILD] HEAD … · main … · N PRs behind · FRESH|STALE`; exit 1 when stale (a PR main
  merged over 60 min ago is missing, no common history, or GitHub unreachable).
- The local server (`npm start`, off Render) runs it on every page load: a stale checkout serves a red STALE CHECKOUT
  page, not the game. A fresh page gets `window.EW_BUILD` + the `[EW BUILD]` console line and re-reads every game
  script it loaded from cdn.entropywars.net; any that differs from the checkout (live R2 code in place of your edits, a
  cached old file) covers the page in a red CODE MISMATCH screen. So a harness must serve the checkout's .js/.css
  (playtest_hq.js does). Never work around either screen; fix the checkout. `EW_ALLOW_STALE=1` only for a bisect.
- Every proof reply states the `[EW BUILD]` line's HEAD. `.claude/hooks/session-start.sh` fetches main at session start.

### RULE #1b — CACHE-BUSTING (MANDATORY on EVERY R2 file delivery)
Assets are served with immutable long-cache headers, so an uploaded file does
NOTHING until `index.html`'s version token changes — players keep the cached old
copy otherwise. Therefore: **whenever you change ANY R2-hosted file (.js/.css/
asset), you MUST also bump the `?v=` token in `index.html` in the SAME PR**,
so the bumped index.html merges to main (Render deploys it) alongside the
file. No exceptions — one R2 file changed ⇒ a fresh token too. If two
parallel threads bumped the token, merge main and re-bump. If the token URL
on the CDN still serves old content while a random query serves new, the
CDN cached the old file: bump the token again in a new PR.
- Bump = one global find/replace of the current token to a new unique one:
  `sed -i 's/?v=<OLD>/?v=<NEW>/g' index.html`  (e.g. `20260705a` → `20260705b`,
  or a fresh date). The token is shared across every URL, so one bump
  invalidates everything — that's intended. KEEP any suffix after the date+rev
  (the current tokens end in `-cors` — that part is load-bearing).
  `npm run deploy` / `node deploy.js` does this bump automatically.
- `index.html` is served by Render (NOT R2); the user redeploys it to Render.
  It must stay revalidated (short/no cache), so the new token is seen immediately.
- Asset URLs *inside* the JS (sprites/textures/audio/GLB in sprites.js `_S`,
  audio.js `_R2_BASE`, inline data.js/three-renderer.js URLs) are NOT `?v=`-tagged.
  Since 2026-09-27 a file changed in place reaches players once ASSET_MANIFEST.json
  lists its new sha (`npm run manifest`, then deploy); else rename it or tell the user.

## RULE #1f — EVERY NEW MODEL GETS ITS OPTIMIZED COPY (mondo 11-29)
mondo 11-29: "make sure any new unit models or props or meshy models for their spells get their optimized versions". A PR that
uploads a GLB to R2 (unit, prop, spell prop, gear, pack piece) runs `node find-unoptimized.js --fix --keys <its bucket keys>` (or
`--since <day>`) in the same PR: units/props → KTX2 + meshopt copy, creator files → the lossless repack, each checked against the
original, uploaded to `Assets/opt/`, ASSET_MANIFEST.json rows added; commit ASSET_MANIFEST.json + OPTIMIZE_KEPT.json, bump the token.
`node find-unoptimized.js` with no flag lists what is still missing (exit 1). Notes: models-assets.md "THE OPTIMIZE CHECK".

## RULE #1e — NO WHOLE-ROOM SCANS IN ANYTHING THAT REPEATS (mondo 11-18)
mondo 11-18: "every single time ... this tiny little lamp is literally scanning for every object in the room every single frame ...
can we just not do that anymore?" A city room holds 40,000-60,000 objects: a walk that is free in a hallway is 5-20 ms there.
Code that runs every frame, every N frames or on a timer NEVER calls `scene.traverse` / `traverseVisible` / loops every blocker,
prop or child of the room "to find what changed". Use, in order: THE FRONT DESK (three-renderer.js `_ewDeskQueue` / `_ewDeskTake`:
the objects that joined since you last asked), a list kept when the thing is made, a change counter (`_ewAddCount`), the nav grid
(`_hqNavGrid` / `_hqNavGridAt`) for "what is near x, z". A whole read is for building a room, an overflowed desk, or a rare
(20 s+) clean-up. Before shipping anything that repeats, open F3 in Disaster City: its line "Scene walks" names every code that
reads 1,000+ objects a second; a new name there (!! = 20K+/s) is a bug in your change. Notes: rendering-loading-perf.md "THE FRONT DESK".

## RULE #2 — ONLINE PVP PARITY (every gameplay/visual change MUST work online)
Online is host-authoritative: the HOST runs the entire engine (blitz turns, AI
auto-play, damage, banners, camera); the GUEST is a dumb mirror that only (a)
applies `state-sync` snapshots and (b) replays `relay` events it's explicitly
sent (online.js). **Anything that happens engine-side — a banner, a camera move,
a VFX, floating text — simply does not exist for the guest unless it is relayed.**
That's why online kept drifting behind VS-CPU. So, for EVERY change:
- New on-screen moment (banner/announce/VFX/camera)? Wrap the global fn in
  online.js like `showTurnBanner`/`showPlayerTurnAnnounce`/
  `playOffensiveActionCamera`: host `_emit('relay', {type: ...})`, plus a guest
  handler in the `socket.on('relay')` dispatcher. Relay ALL opts that change
  behavior (dropping `noActionCam` is how guests got cinematics on basic attacks).
- New `state.*` field the guest needs? Check `_serializeState`'s skip list.
  New UI-only field? ADD it to the skip list + `_guestUIKeys` if guest-local.
- New player action? Guest must EMIT it (engine-wrapper pattern, see
  `doEntropyStrike`/`doBuildAction`), never execute locally.
- Fog is ENFORCED online. Any camera pan / select / text keyed to an ENEMY unit
  must gate on screen-true visibility: `_shouldCameraFollowUnit` /
  `_isTileVisibleToViewer` (both use the fog renderer's `computeVisibleTiles`
  set — do NOT reintroduce flat awr-radius checks, they see through walls and
  leak positions to the opponent).
- Before delivering, ask: "what does PLAYER 2 (guest) see when this fires?"
  If the answer is "nothing" and it's player-facing, it's not done.
- NEVER store a unit / state OBJECT on a unit or on `state` — store the ID
  (`_lastDamageSourceId`, resolve with `unitFromId`). A back reference made
  `state.units` cyclic and every host snapshot threw (2026-09-12 freeze; see
  PLAYTEST_NOTES "Online freeze"). online.js `_ewSafeStringify` now cuts a
  cycle and warns with the key instead of killing the sync — treat that
  warning as a bug in the writer.

## Most common request: "playtest <mode>"
The user wants Claude to **actually play Player 1 against the CPU** (NOT auto-sim /
dev-sim — they can do that themselves) and report pain points: unresponsive
clicks, getting stuck, confusing UI, bad pacing, plus the bug classes in
PLAYTEST_NOTES.md. There is a ready-made harness — don't rebuild it:

```bash
npm install && npm start            # server on :3000 (background it)
# first time only:
npm install playwright && npx playwright install chromium --with-deps
node playtest.js tdm                # arena | tdm | clash | simul | gauntlet
```

It drives the real menus → starts a VS-CPU match → plays P1 with real tactics and
spells → flags bugs → writes screenshots + combat log + `<mode>-flags.json` to
`shots/`. Read the console output and the artifacts, then summarize findings.

**Read `PLAYTEST_NOTES.md` first** — it has the full menu flow, the `window.GAME`
API (blitz turn model, move/attack/spell calls), and prior findings. That file is
the anti-"start over" memory; keep it updated when you learn something new.

## Wiring up a 3D character (frequent request)
Units can render as rigged Meshy GLB models instead of sprites. Since
2026-07-10 animations come from SHARED libraries on R2 (`Assets/characters/animations/`, was `Assets/Models/`):
Quaternius `UAL1_Standard.glb` + `UAL2_Standard.glb` (non-root-motion), and
since 2026-07-11 `MAL1_Sniper.glb` — the 20 Meshy animations exported ONCE
from the male sniper, consolidated offline into a 1.4MB animation-only GLB.
three-renderer.js retargets all of them onto every Meshy rig at load, so
per-character animation exports are no longer needed; Meshy-sourced
libraries retarget exactly like UAL ones (_libEnsureSrc auto-detects rig
naming). To grow the library: download animations for ONE character, then
consolidate (strip meshes/textures, merge clips named by file stem — see
PLAYTEST_NOTES "MAL library"). Retargeting
keeps each character's OWN rest posture (hunched beasts stay hunched; only
arm bind angles are standardized), and per-character clip flavor is one
`lib: {slot: {clip, lib, ts}}` opt (see UAL_SLOTS + PLAYTEST_NOTES). Recipe:
1. The user uploads the rigged model `..._Character_output.glb` (or any
   `_withSkin` export) to the race's R2 folder (`Assets/characters/races/<race>/<gender>/`). The
   `_generate`/`_texture` stage GLBs are BONELESS — never use them.
2. Add ONE line in sprites.js RACE_MODELS_3D:
   `'<race>': { male: _mkUAL('<folder>', '<meshy file prefix>', { heightRatio: 1.0 }) }`
   — done. Slot→clip map + timescales live in `UAL_SLOTS` (sprites.js);
   heightRatio is relative to the male fortune teller (=1.0). The renderer
   measures true SKINNED bounds for scaling — don't compensate manually.
3. Optional 128×128 `portrait.png` in the same folder + a `RACE_PORTRAITS`
   entry → shows in HUD panels/turn clock instead of the map sprite.
4. Verify a GLB before wiring (rigged? boneless?): parse its JSON chunk with a
   node script (see PLAYTEST_NOTES.md "Rigged 3D unit models").
5. Its OPTIMIZED COPY (mondo 11-29): `node find-unoptimized.js --fix --keys <bucket key>` (RULE #1f).
6. Deliverable: commit sprites.js, merge, and write the sync zip (RULE #1).
Legacy path: per-character Meshy `..._Animation_<Name>_withSkin.glb` clips
(must be exported FROM that character — direct cross-character playback warps
the mesh) still wire via `_mk3d(folder, prefix, {slot: Clip})` and are the
automatic fallback when the library fails or a def sets `noAnimLib: true`.
Kill-switches (console): `window.EW_DISABLE_3D_UNITS = true` (all 3D),
`window.EW_DISABLE_ANIM_LIB = true` (library → per-character Meshy clips).

## Key facts
- Server: `npm start` → http://localhost:3000.
- External assets load behind TLS inspection → Playwright needs
  `ignoreHTTPSErrors:true` and `--use-gl=swiftshader` (already in playtest.js).
- Turn model is blitz (`GAME.state._blitzActiveUnitId`); the engine auto-plays AI
  (P2) units and waits when a local P1 unit is active.
- TDM/FFA score is `state.matchKills`, NOT `state.matchScores`.

## Conventions
- Don't run auto-sim/dev-sim for playtesting — play P1 manually.
- `node_modules/`, `package-lock.json`, `shots/` are gitignored; commit code + docs.
- Each thread works on its own `claude/...` branch and commits, pushes, opens
  a PR and merges it to main itself (RULE #1). If a tool refuses a commit,
  push or merge, retry once, then say plainly what refused.

