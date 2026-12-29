# Notes: spells-vfx

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Spell VFX/timing, spell camera, finishers + EXECUTIONS, spell director.
Append new notes for this system at the end of this file.

**READ FIRST (mondo 12-02): a spell pass covers the 21 COMBO ATTACKS too.** They are not spells (data.js `COMBO_REGISTRY`, fired by
battle.js `doComboAttack` → `_comboPlayPresentation`, never `doSpell` / `VFX3D.fire` / `SPELL_MAP`), so a pass that walks the spell
list or hooks `_fireStage` never meets them. Walk three-vfx-effects.js `COMBO_PIECES` as well and check them with `playtest_combos.js`
(section "THE DUAL TECH SET PIECES" at the end of this file).

## THE STRIKE FRAME (animation ↔ VFX timing) — added 2026-09-09
Every action slot in sprites.js `UAL_SLOTS` carries **`strikeAt`** — the
SOURCE-clip second on which the hit / release / bloom lands (read off frame
contact sheets of every library clip; the table is in PLAYTEST_NOTES "THE
STRIKE FRAME") — and optionally **`trim: [from, to]`** (bake only that window;
strikeAt stays in source seconds). The renderer answers
`ThreeAnim.castStrikeMs(unit, kind)` / `attackStrikeMs` (−1 = no library
clip); battle.js starts the clip that many ms BEFORE the launch / impact it
scheduled (`_releaseCastSprite` trades the source hold for it, doAttack's
`_attackStrikeLeadMs`), and the forge preview fires its burst on the same
frame (`_cvStrikeMs`). Adding / retuning a clip = set `strikeAt` (and `trim`)
in UAL_SLOTS — never a per-site delay. `classifySpellAnimKind` routes
`kind: 'dash'` / `'tackle'` BY KIND (castDash / castTackle) before the text
rules. `rigged_animations/` (repo, 218 MB, NOT an upload set) holds the
libraries + the Meshy exports; **`node anim-sheets.js`** renders a contact
sheet of every clip so Claude can LOOK at an animation before wiring it
(needs `npm i --no-save playwright three@0.128.0`; that is not a playtest).
`npm test` runs `anim-strike.test.js` (the table ↔ the GLBs ↔ the consumers).

## Adversarial continuation — 2026-09-10: shared VFX helper cleanup (local delivery)

Shock ring and speed burst helpers now dispose instance resources if `_sigRun` refuses registration; do not move this disposal into `_sigRun` without auditing callers that already own refusal cleanup. Flame scene switches detach groups before material disposal, preserving cached box geometry. Host and guest use the same helpers; relay payloads are unchanged. See ENTROPY_WARS_ADVERSARIAL_REVIEW_PLAN.md for the current continuation and EFFECT_CALLBACK_INVENTORY.md for remaining work. 13 focused tests pass (8 fail before fixes); full local suite 445 pass, 2 existing failures, 2 skips; syntax 85/85 clean. Complete-file delivery is ENTROPY_WARS_SHARED_HELPER_FIXES.zip; deployment and browser acceptance are unverified.

## Adversarial continuation — 2026-09-11: `_sigRun` refusal sweep (local delivery)

`_sigDisposeGroup` is the ONE disposal rule for a signature group (skip `_ew_shared` geometry, dispose materials incl. arrays, never textures) — `_sigRun`'s `finish` and `_sigRunOwned` both use it. A helper that builds a fresh group and does not read the entry back MUST call `_sigRunOwned`; a helper that checks the entry and cleans up itself keeps `_sigRun` (never both — that double-disposes). `sig-refusal-cleanup.test.js` fails on any `_sigRun(` call whose entry is ignored. Test harnesses that stub `_sigRun` must stub `_sigRunOwned` too (descent-lifetime.test.js does). `_wpnLoad` / `_loadCachedTex` are cache-only loaders with application lifetime — keep them outside `_fxCancelDelays`. Full local suite 464 / 462 pass / 2 skips; syntax 88/88. Delivery zip `ENTROPY_WARS_SIG_REFUSAL_FIXES.zip`; not deployed.

## Adversarial continuation — 2026-09-10 (America/Chicago): ritual emissions (local delivery)

After the preceding entry labeled 2026-09-11, refreshed the full main archive at `ccbdde65b0ca8636ef45a0ab29d1f9af059443f9`. Candle embers and burning-cross licks now use `_fxDelay`, so they retire with the originating battle/preview even after partial emission or a fresh cast. Keep `_sigRunOwned` geometry/refusal cleanup and cache-only loaders unchanged. New production-helper tests: 16 pass, nine fail on unchanged source; full package test command via bundled Node: 479 pass, zero fail, two skips; syntax 89/89. `ENTROPY_WARS_RITUAL_EMISSION_FIXES.zip` contains complete files; not deployed or browser-playtested. Continue with sleigh frost wake and stand-sword dissolve motes, then remaining bespoke timers and VFX-04; see the review plan and inventory.

## Adversarial continuation — 2026-09-10: sleigh/stand-sword emissions (local delivery)

Sleigh frost wake and stand-sword dissolve motes now use `_fxDelay`. Keep `_sigRunOwned` geometry cleanup and application cache warmup unchanged. Thirteen new checks pass (five fail before); full suite 492 pass, zero fail, two skips; syntax 90/90. Complete files: ENTROPY_WARS_SLEIGH_SWORD_FIXES.zip. Not deployed or browser-playtested. Next: slash-combo dissolve motes and jaws terminal mist, then remaining bespoke timers and VFX-04.

## Adversarial continuation — 2026-09-10: slash-combo/jaws emissions (local delivery)

Slash-combo dissolve motes and jaws terminal mist now use `_fxDelay`. Preserve `_sigRunOwned` cleanup and cache warmup. Fifteen checks pass (six cancellation regressions fail before); full suite 507 pass, zero fail, two skips; syntax 91/91. Complete files: ENTROPY_WARS_SLASH_JAWS_FIXES.zip. Not deployed or browser-playtested. Next audit `_sigCannonShot3D` detached-ball disposal ownership; its timer cleans up resources and must not simply be canceled. Then continue remaining emissions and VFX-04.

## Adversarial continuation — 2026-09-10: cannon and four emission helpers (local delivery)

Cannon carriage and ball now share an identity-transform `_sigRunOwned` group, retaining independent carriage recoil/world-space flight while disposing together on finish, refusal or retirement. No detached-ball cleanup timer remains. Tesla arcs, storm impact, judgment pillar and staggered music-note creation use `_fxDelay`; preserve geometry owners and cache warmup. 27 checks pass (15 fail before); full suite 534 pass, zero fail, two skips; syntax 92/92. Complete files: ENTROPY_WARS_CANNON_EMISSION_FIXES.zip. Not deployed or browser-playtested. Next: whiteout second ring, rune sphere and remaining bespoke callbacks, then VFX-04. See the plan's top entry for evidence limits.

## Adversarial continuation — 2026-09-10: whiteout/seal/gas (local delivery)

Whiteout second ring, Spear Prison finisher and Gas Cloud puffs now use `_fxDelay`. Rune Sphere returns `_sigRunOwned` so refusal disposes its instance resources; its entry/null API and cached glyph texture are preserved. 24 checks pass (11 fail before); full suite 558 pass, zero fail, two existing skips; syntax 93/93. Complete files: ENTROPY_WARS_WHITEOUT_SEAL_GAS_FIXES.zip. Not deployed or browser-playtested. Next: Aurora Curtain and Spiral Beam refusal paths (returning `_sigRun` alone is not cleanup), then Bad Trip staggered skull emissions and VFX-04. See the review plan's top entry for evidence limits.

## Adversarial continuation — 2026-09-10: Aurora Curtain/Spiral Beam/Bad Trip (local delivery)

Aurora Curtain and Spiral Beam return `_sigRunOwned` to dispose refused allocations while preserving entry/null results and shared textures. Bad Trip delayed skulls use `_fxDelay`; its first skull remains immediate. 16 new checks pass (six fail before); full suite 574 pass, zero fail, two existing skips; syntax 94/94. ENTROPY_WARS_CONTINUED_VFX_FIXES.zip includes these three fixes plus the preceding four whiteout/seal/gas fixes and both test files (40 new checks total). Not deployed or browser-playtested. Next: Magic Circle, Magic Orb and Light Pillar refusal paths, then remaining return-only consumers and Psychosis timers; VFX-04 remains open. See the review plan's top entry for evidence limits.

## Adversarial continuation — 2026-09-11: magic helper ownership (local delivery)

Fresh complete main archive `2042f1062c480cf68d3d2ec70d6061f88d39df94`. Magic Circle, Magic Orb and Light Pillar return `_sigRunOwned` for refusal disposal. `_sigDisposeGroup` retains engine-shared Sprite geometry (`isSprite`) as well as `_ew_shared` geometry, while disposing instance materials and keeping cached textures. Preserve this rule when fixing remaining return-only consumers. 21 new tests pass (15 fail before); 12 supplemental real Three.js r128 object checks pass. Full suite 618 pass, zero fail, two existing skips; syntax 99/99. Complete files: ENTROPY_WARS_MAGIC_OWNERSHIP_FIXES.zip. Not deployed or browser-playtested. Next: Crescent Slash and Orb Burst, then six remaining return-only helpers; Psychosis has no direct timer in current source, so inspect its downstream helpers and subsequent Ego Death emissions. See the review plan's top entry for evidence limits.

## Adversarial continuation — 2026-09-11: Crescent Slash / Orb Burst (local delivery)

Refreshed full main archive `4f9e0fdcbd1fffa970b62a1127be7739f7e85169`; prior magic-ownership fixes are present in the repository. Crescent Slash and Orb Burst now return `_sigRunOwned`. Keep the slash main material's private smear-texture disposer (the echo shares that texture), Orb Burst's preallocation cap guard, and cached sphere/plane plus Sprite geometry retention. 22 focused checks pass (four fail before; 18 controls pass before/after). Full suite 640 pass, zero fail, two existing skips; syntax 100/100. ENTROPY_WARS_CRESCENT_ORB_FIXES.zip contains complete files. Not deployed or browser-playtested. Next: Neon Grid, Fractal Tunnel, Kaleidoscope, Spectrum Burst, Prism Refraction and Stat Rings, then downstream Psychosis/Ego Death ownership and VFX-04. See the review plan's top entry for evidence limits.

## Adversarial continuation — 2026-09-11: remaining six helper owners (local delivery)

Main still `4f9e0fdcbd1fffa970b62a1127be7739f7e85169`; continued cumulatively from local Crescent Slash/Orb Burst edits. Neon Grid, Fractal Tunnel, Kaleidoscope, Spectrum Burst, Prism Refraction and Stat Rings now return `_sigRunOwned`. No return-only `_sigRun` sites remain. `_sigDisposeGroup` deduplicates instance materials within each cleanup and reads `userData.wireMat` to retain ownership when wireframe edge construction yields no meshes. Bars/joints share one material; all current wireframe callers allocate per-effect materials. Keep cached texture, shared geometry and Sprite policies unchanged. 51 new tests pass with doubles AND real Three.js r128 objects; 27 fail before in both modes. Full suite 691 pass / 0 fail / 2 skips, syntax 101/101. ENTROPY_WARS_SIX_HELPER_FIXES.zip supersedes the Crescent/Orb zip and includes both tests and all eight helper fixes plus material ownership correction. Not deployed or browser-playtested. Next: downstream Psychosis and Ego Death emission ownership, then VFX-04; the semantic audit remains partial.

### 2026-09-11 — Ego Death / Time Rewind lifetime ownership

Main 8bc3bf594b79786a059c0dee77d008fdeec0270d includes the preceding six-helper package. Two Ego Death and four Time Rewind direct timer sites now use _fxDelay; delayed calls recheck spell-category and suppression gates. Preserve normal timings and particle-budget independence. 14 focused checks pass (eight fail before); full suite 705 pass / 0 fail / 2 skips; syntax 102/102. ENTROPY_WARS_EGO_REWIND_FIXES.zip contains complete files, not deployed or browser-tested. Next: Merkaba and following signature timer ownership, then VFX-04. See the review plan top entry for evidence limits.

### 2026-09-11 — adversarial Phase 6 spell dispatch (local delivery)

Pinned main: `82906801a763c0ce5fe943bdde48980d60ee7776`. AI stamp:
`v4.3-2026-09-12-spell-routing`. Hit a Lick (`steal`) and Purify
(`cleanseArea`) had scorer and target-picker branches nested under
`utility`, so normal spell selection skipped them. Both now dispatch at
kind level; missing targets score zero. Existing values and all execution,
resource, failed-action and online contracts are preserved.

`ai-spell-routing.test.js` executes production dispatch/candidate/executor
functions with canonical data and controlled board, damage and engine-call
doubles: 13 pass, 10 fail on the pinned baseline, three controls pass on both.
The champion source guard now requires direct dispatch and null guards.
Full suite: 720 total, 718 passed, zero failed, two existing skips. No browser
playtest, simulation, actual doSpell-effects validation or deployment.

`check-ai-spell-dispatch.js` inventories 501 canonical spells / 65 kinds.
It does not prove every utility ID or executor works. Remaining direct
scorer/picker gaps: guard/Trick Room. Prism self-casts have scorers and
no-target admission but no target coordinates for the generic executor;
inspect mirror ownership as well. Wide Plasma Cannon/Tsunami still use
spine-only AI geometry. The review plan contains evidence and the exact
next task: prism self-cast contract, then wide-beam direction/footprint.

Complete files: ai.js → R2, index.html → Render (shared token
`20260912-ai-spell-routing-01-cors`); tests, tooling and docs → repository.

### 2026-09-11 — Phase 6 prism self-cast contract (local delivery)

Baseline main: `043dede2ada453c7ccc9d022438988107eeba64a`; relevant Git blobs verified. AI stamp `v4.4-2026-09-12-prism-selfcast`.
Pulse Lattice and Tune Frequency return the caster as their target, supplying coordinates to ordinary execution and Simul conversion. Removed their no-target exemptions. Keep player-wide mirror ownership: `ownerUnitId` is only the placement-cap owner; the lattice intentionally aggregates `owner === unit.player`.
Canonical Tune costs 75 MP, so its score 12 is rejected under default MP weight; trained weight 0.1 admits it. Preserve this distinction when assessing reachability. Frequency-aware valuation remains open.
Twelve new production AI/real network checks pass; six fail on baseline. Full package script via bundled Node: 732 total, 730 pass, zero fail, two skips. Syntax 105/105. `doSpell` is doubled; no gameplay, simulation or live multiplayer acceptance. Simul conversion was source-reviewed.
Complete delivery: ENTROPY_WARS_PHASE6_PRISM_FIXES.zip. ai.js → R2; index.html → Render (`20260912-prism-selfcast-01-cors`); tests/docs → repository. Not deployed. Exact next task: wide-beam footprint/direction correspondence for Plasma Cannon and Tsunami, then guard/Trick Room and Tune valuation, then mode-aware endgame evaluation. See review plan for evidence limits.

### 2026-09-11 — Phase 6 wide-beam direction/footprint (local delivery)

Baseline main `3a00af7735cb8e96681bc1c771841794c85cb368`; relevant Git blobs verified. AI stamp `v4.5-2026-09-12-wide-beams`. Plasma Cannon/Tsunami side lanes now follow the spine's reach, engine width/diagonal offsets and side-cell passability. Shared AI footprint drives full-direction scoring, target discovery, hypothetical movement and cast-time re-aim. Return aligned aim coordinates plus a victim ID for Simul; never aim directly at an off-spine victim. Movement charges MP once and uses destination elevation. Shared narrow-beam direction valuation also uses total spell value; no tuning weights or online fields changed.
28 production AI/engine-footprint/Simul checks pass; 26 fail before. Full package script via bundled Node: 760 total, 758 passed, zero failed, two skips. Syntax 106/106. Damage, board and doSpell boundaries are doubled; no browser, simulation, performance or live multiplayer acceptance. Destructive wall-boring prediction and existing Simul null-re-aim fallback remain open; see the review plan for scope and evidence.
Complete delivery: ENTROPY_WARS_PHASE6_WIDE_BEAM_FIXES.zip. ai.js → R2; index.html → Render (`20260912-wide-beams-01-cors`); test and docs → repository only. Not deployed. Exact next task: AI-04b guard/Trick Room and Tune valuation, then AI-06 endgame evaluation. Phase 6 remains open; VFX work stays deferred.

### 2026-09-11 — Phase 6 utility contracts / Trick Room reset (local delivery)

Pinned main `844c4ba424963f301a0dd24e952f2ce08cc5838a`; nine relevant Git blobs verified. Added initial `_trickRoomRounds: 0` and clear it in the four match/roster data reset blocks in battle.js. An old cast can no longer reverse the next match's opening order through these blocks. Actual Blitz duration/order and host scalar serialization are preserved. No AI weights or relay changes; ai.js remains unchanged.
12 new focused checks pass; five fail before, seven controls pass before/after. Runs actual reset blocks/order builder/host serializer with controlled boundaries, not complete UI/map reset routes. Full suite via bundled Node: 772 total, 770 passed, zero failed, two existing skips. Syntax 108/108. No browser, simulation or deployment.
The utility diagnostic confirms null Chivalry/Trick Room targets, Simul comparator ignoring reversal, constant Tune scores and Pulse scoring independent of frequency despite distinct engine damage/effects. See the latest review entry for detailed contracts, evidence limits and residuals. Simul duration does reach common end-of-round upkeep; do not describe it as never decrementing. Chivalry transfers a raw hit to the guardian, not shield HP. Tune must compare the next frequency against the current one; Pulse/crossing/burn effects share the frequency.
Complete package: ENTROPY_WARS_PHASE6_TRICK_ROOM_RESET.zip. battle.js and state.js → R2; index.html → Render (`20260912-trick-room-reset-01-cors`); tests/diagnostic/docs → repository. Next: Chivalry legal-target/net-transfer scoring, Trick Room Simul/effective-speed contract and mode-aware scoring, then coupled Tune/Pulse valuation and AI-06. Phase 6 stays open; VFX stays deferred.

### 2026-09-11 — Phase 6 Chivalry landing prerequisite (local delivery)

Latest main `99ff7c86f82113cc46fa2aee6f3c43ca16cd0356` refreshed and changed files Git-blob-verified, including the new online snapshot-cycle regression. Preserved the current ID-only damage-source/safe-serialization fix. Chivalry interception now uses nearestWalkableZ at the ward's elevation and canOccupy3D before assigning x/y/z. It skips blocked or missing surfaces; if no adjacent landing exists, the existing in-place interception remains. No AI scores, weights, stamp, damage formula or new network fields changed.
19 new focused checks pass; 12 fail before, seven controls pass both. Tests execute actual interception/early immunity and landing predicates with board queries controlled, stopping before final damage arithmetic and rendering. Full suite: 794 total, 792 passed, zero failed, two existing skips. Syntax 110/110, 12 inline entry scripts clean, import map valid. No browser/simulation/deployment or live guest acceptance.
Complete package: ENTROPY_WARS_PHASE6_CHIVALRY_LANDING.zip. battle.js → R2; index.html → Render (`20260912-chivalry-landing-01-cors`); test and docs → repository. AI-04b scoring remains the exact next task: legal allies, corrected landing, guardian-specific net loss and kill risk, pledge replacement, ordinary/Simul execution. Interception runs before ward immunity checks; preserve that distinction in prediction. See review plan AI-04b-L2 for limitations. Phase 6 remains open and VFX deferred.

### 2026-09-12 — Phase 6 deadline and Simul correctness (local delivery)

Main tree `3aeb17bbc68def72faa5885617f921ee93c621cc` verified unchanged before/after. AI stamp `v4.6-2026-09-12-match-deadline`. AI urgency follows the actual clock/mode round cap, uses inclusive remaining rounds, distinguishes unlimited play/sudden death and no longer fabricates numerical advantage. Final-quarter/final-tenth thresholds remain an initial heuristic; lead/trail decisions are not implemented by this input fix.
Simul identity-tracked beams with no current target use one committed-resource whiff instead of casting at stale coordinates. Explicit tile shots remain unchanged. Simul resolution snapshots effective SPD once, preserving plan priority and initiative ties; logs use the same snapshot. Trick Room reversal remains open because its counter decrements at common order building: it needs round ownership, not a naive positive-counter comparator.
23 added regressions (20 fail before, three controls pass), focused 51/51; full suite 815 pass, zero fail, two skips (817 total); JS syntax 112/112 plus 12 inline scripts and import-map JSON. Controlled production function tests, not browser/simulation/live multiplayer acceptance. No deployment.
Complete package `ENTROPY_WARS_PHASE6_DEADLINE_SIMUL.zip`: ai.js and battle.js → R2; index.html → Render, token `20260912-ai-deadline-simul-01-cors`; tests, diagnostic and documents → repository. See latest review tracker for remaining Chivalry, Trick Room, frequency valuation and endgame/breach batches plus acceptance gates. Next: Chivalry net-interception scoring. Preserve unuploaded delivery on refresh.

## THE CAPSTONE PASS + THE CHARGED CAST — added 2026-09-13
**Why Charged_Spell_Cast was rare**: sprites.js `UAL_SLOTS.castAOE` was
the only slot on the clip and `classifySpellAnimKind` reached it only for
`/horde|stampede/` and the terrain-raise words — every other big magic
EVENT played the one-arm bolt push (`castMagic`). Now: **`castUltimate`**
(same clip, ts 1.6 → 1.69 s, `strikeAt` 1.90 = the arms-to-the-sky beat)
+ `_castChainFor('ultimate')` → `['castUltimate','castAOE','castMagic',
'cast']` (three-renderer.js); `classifySpellAnimKind` returns
**`'ultimate'` for every CAPSTONE** (`_isCapstoneSpellForAnim` → data.js
`isCapstoneSpellId`, `tier: 'III'` when data.js is absent) unless it is a
weapon / adjacent physical strike, a gun, a move kind or a single-target
heal; and **`'aoe'` for every big magical event** (aoeRadius ≥ 2,
barrage / aoePull / delayed / summon / storm / zone / terrainCreate /
healAll / warCry kinds, a line with `lineWidth` ≥ 2). Fixed on the way:
`/arrow/` caught MARROWstorm (now `/(^|[^m])arrow/`), quake / tremor
slam, the horde rule promotes a capstone. **`isCapstoneSpellId(id)` /
`capstoneSpellIds()`** (data.js, on `window`): ring 3 of
`buildTreeRingIndex` — the r4★ of every RACE_TREE / CLASS_TREE pillar,
both alternates of a twin capstone, Nuke included (it sits on no lower
ring); cached, `applyTreeRingCosts` drops the cache.
**THE VFX** (three-vfx-effects.js "THE CAPSTONE PASS" section, right
after the pass-3 END marker): `_isCapstoneSpell(id, def)` →
`_stageWeight` promotes every capstone to the **`ultimate`** staging tier
and `_stageBurst` adds **THE CAPSTONE BLOOM** (`_sigCapstoneBloom3D`: a
sigil disc + a thin light column in the archetype's colours — the shared
"this is an ultimate" stamp on top of the spell's own recipe; damage
bursts only). Bespoke signatures: **`_sigTsunami3D`** (the beam def flag
`beamTsunami` — `_fireBeamMapped` routes it like breath / boomerang; a
lofted curling WAVE WALL `lineWidth` lanes wide rises behind the caster,
rolls the spine, washes every lane tile, crashes on the last tile and
recedes — Tsunami was a byte-copy of Water Pulse), the breath rig's
**`breathScale` / `inhale` / `firestorm`** (Dragonfire = the INFERNO at
1.7× with `_sigFirestorm3D` at the far end; Dragon Breath r1 keeps a
plain `raceDragonBreath_beam`; Atomic Breath / Hellmouth grew),
`_sigFaeRing3D` (the ring of toadstool lights; `EFFECTS[x].geom3D: true`
on an aoe def makes `fire('aoe')` run the registry beside the recipe —
the aoe intent never reached it before), `_sigCataclysmMark3D` (`:mark`,
the burning crown) + `_sigCataclysmDecree3D` (fires from the descent
pipeline at detonation), `_sigDrainingEmbrace3D` (the crimson wings),
`_sigCrusade3D` (the cross of light). Registry entries are written with
`Object.assign(_spell3DGeometry, {…})` — party-builder.test.js counts
`_spell3DGeometry[` reads. Data-only recipes gave the HITCHHIKERS their
own look (Glitter Bomb, Snowball Volley, Artillery Strike, Terror Pounce,
Hallelujah, Dragon Breath) and every theme-fallback capstone an identity
(Supernova, Singularity, Marrowstorm, Eternal Slumber, Baphomet's Rite,
Fire for Effect, Indomitable Will, Awakening, Overtinker, Colossal Crush,
Sasquatch Smash, Crusade). RULE #2: everything rides `fire()` /
`fireGeometry` — and **online.js now relays `fireGeometry`** through the
`vfx3d-x` sibling wrapper (`fireGeometry: [[1, 2]]`), so every `:mark` /
`:dash` / end-of-round apparition reaches the guest (they were host-only).
`npm test` runs `capstone-vfx.test.js`: the capstone set, the slot + chain
+ classify rules, the hooks, **no capstone shares an effect id with a
sibling on its pillar**, every capstone has an identity (a map row, a
geometry, a CINE_SEQUENCES director, or a kind whose travel is the
signature). Smoke-tested headlessly with real three r128 (a scratch
harness; not a playtest) — the LOOK is unseen: eyeball Tsunami, Dragonfire,
Fae Ring, Cataclysm Decree, Draining Embrace, Crusade live first.

## THE DIRECTOR'S PASS — the spell camera (2026-09-13, local delivery)
Three things in battle.js's SPELL CINEMATICS block + playDetonationCinematic.
**THE BOARD-AWARE RIG (the beam edge bug)**: a beam ending at the rim put
the reel's end-cap pivot 0.8 tiles PAST the victim and the eye 2.6 beyond;
off the board `_camGroundPx` answered 0, so on a raised board the rig's
flat floor sat under the map and the frame was the strata. Now
`window._camGroundPx` clamps every lookup to the nearest edge tile,
`_cineTpsAnchor(pos, unit, { liftPx })` clamps the pivot's ground read
(`_cineClampTile`) and takes an explicit pivot height, `_cineEdgeRoom(x,
y)` = tiles inside the rim (negative past it), `cineEndCapReverse` keeps
its pivot on the victim's tile and becomes THE HIGH REVERSE (shorter boom,
craned down) when there is no room past the rim, `cineSideDolly` scores
both perpendiculars by where the EYE lands and takes the inside one, and
`_cineYawTowardBoard(center, yaw, boom)` turns any strike-tile yaw whose
eye would hang over the apron. Any new shot near the rim reads those.
**THE SNIPER KIT** (`CINE_SEQUENCES._sniperKit` — headshot / precisionShot
/ deadEye / kneecapShot / railgun): `cineSniperPov(caster, target, { fov,
zoomMs, squint })` = FIRST PERSON — ThreeCamera's `cam._fpEye` branch
(Strike Mode's rig) with the shooter's model hidden (`window._ewFpHideUid`),
the gaze slope-aimed down the line, the lens zooming by FOV
(`_cineFovTween`, the dolly-zoom's base/restore) and THE EYELIDS
(`cineEyelids(ms, { amt, closeMs })` / `cineEyelidsBlink` /
`cineEyelidsClear`; styles-cinematic.css `.cine-eyelids`) closing to a
slit round a reticle; the shot blinks them, `_cineFpRelease()` hands the
eye back (the sequence, `camera._apply`'s rig auto-release via
`_cineFpOwned`, and `_cineReleaseAllFx` all call it), then the bullet cam
and a freeze on the victim. Never over Strike Mode (`_shooterCamOwns`).
**THE FLYOVER STRIKE** (Nuke / Artillery Strike are DELAYED spells — the
cast is a mark, the camera is `playDetonationCinematic` at the end of the
round): `VFX.getDescentFlyover(id)` says a craft flies it in → `cineFlyBy`
(level lens at 3.2 tiles over the strike tile, span 11 — the VFX flies its
craft ACROSS THE SCREEN, now on the horizon line: `fo.ndcY` 0.1 in the
three flyover defs) → `cineFlyByTrack` (the VFX publishes its real path in
`window._ewDescentCine`; the frame pans at 0.35× its speed) → `cineFallFollow`
(`_cineTweenLift` rides the pivot from the jet's altitude to the tile,
easeIn, tilt 90 → 56; the warhead now DROPS FROM THE JET — `fromZ` in
`_fireDescent`, and the three flyovers are retimed `delayMs` = telegraph −
duration/2 so the craft is overhead at the release) → the blast reverse +
the Nuke's whiteout / bone-desat. Meteor-class delayed strikes (no craft)
get `cineSkyWatch` (look UP into the airspace at the release, pitch DOWN
with the fall); cast-time descent spells with no director get the same
through `_cineApplyFamily`'s sky-fall branch (`shotOpts.descentCam`, now
relayed). RULE #2: online.js wraps `window.playDetonationCinematic` (relay
`det-cine`, guest fog-gated) and carries `descentCam`. `npm test` runs
`spell-camera.test.js`. **`node playtest_spellcam.js`** (repo tooling, see
PLAYTEST_NOTES "THE SPELL CAMERA PROBE") casts any spell between two
teleported units offline and samples the rig; `FREEZE_AT` photographs a
beat. Unseen live: the jet under the level lens, the eyelids' paper feel.

## THE BOW ON EVERY ARROW (2026-09-14, local delivery)
Every arrow attack draws the bow (three-vfx-effects.js `_sigBowShot3D`)
and plays the archery clip (sprites.js `castArrow`): **`_SIG_BOW_FOR`**
now names all seven arrow spells (Bomb / Fire / Poison / Splitting /
Piercing / Green Arrow / Arrow Volley — never `knifeThrow`, which only
shares `_bolt_arrow`), read through **`_sigBowShotFor(spellId, params)`**
(`params.bow` = the basic attack's flag). Three paths reach it: the bolt
intent (`_fireBoltMapped`, as before), the BEAM intent (`_fireBeamMapped`
— Piercing Arrow looses down the lane to its last tile; guarded with
`typeof` because mapped-effect-lifetime.test.js sandboxes that function
without the helper) and **`fireBoltDirect`** (battle.js
`playBasicAttackShot` passes `bow: true` for an arrow-kind attacker —
Robin Hood's quick shot; the flag rides the delivery, so the `basic-shot`
relay needs nothing new). Arrow Volley got a `_BOLT_WIRING` row so the
aoe's travel projectile fires the first shaft (bow + tracer) before the
`raceArrowRain` geometry rains. sprites.js `classifySpellAnimKind` judges
the ARROW rule BEFORE the throw rule (Bomb Arrow read as a lob). **The
arrow GLB comes in tip-backward** like the guns — `_WPN_MODELS.arrow`
wears `tweak: { ry: Math.PI }` (the bow's loose and the volley's plunge
both take the same instance, so one flip fixes both). Unseen live (RULE
#1c): the flipped arrow's head at the string and in the dirt.

## 2026-09-14 — adversarial Phase 6: endgame policy and Nexus membership (local delivery)

Refreshed full main at `58483d42e0693e9c2aca6dd385792e7f9effb475`. `ai.js` now reads TDM/Simul team kill-score lead against the real deadline: preserve a lead through increased exposure cost and reduced pursuit; seek needed kills or break ties through bounded pursuit/kill premiums. These are initial heuristics, not measured optimal play. Simul gets the TDM kill-mode bonus and `_aiPlanCandidates` now uses final `rankCandidates` in Simul only; it previously bypassed danger scoring. Other planner consumers keep their prior contract.

Nexus channel scoring now calls the production `GAME.getNexusAtUnit` query, respecting roaming precedence, tile footprints and authored elevation. It no longer picks a nearby unrelated zone or duplicates overlapping zone promises; roaming-only states work. Airborne landing projection and macro route selection remain unvalidated. No new synchronized fields or relays: vision values are ephemeral; host-driven actions still execute through existing paths.

Two new test files: `ai-endgame-policy.test.js`, `ai-nexus-membership.test.js`, 36 passing checks (30 fail unchanged AI; six controls pass). Full suite/syntax results and limitations are in `ADVERSARIAL_20260914_VALIDATION.txt`. `check-ai-breach-review.js` records the still-open destructive-beam forecast mismatch using controlled production walk/footprint functions. Dispatch inventory: 508 spells / 71 kinds, no missing direct routes; not proof of tactical coverage. No browser test, full-match simulation, deployment, commit or push. See the latest adversarial plan entry for evidence and exact next task.

Delivery: `ENTROPY_WARS_PHASE6_ENDGAME_NEXUS.zip`; ai.js → R2, index.html → Render (`20260914-ai-endgame-nexus-01-cors`), other files → repository. Preserve newer repository work on future refreshes. Phase 6 stays open for beam breach, Arena immediate-win/denial precedence, reserves/door scenarios, timing and authorized observed play.

## 2026-09-14 — Phase 6 prerequisite: door LOS and production breach evidence

Fixed `doorBlocksSightBetween` skipping the first interior tile: production `getLinePoints` excludes the source. Start at index 0; exclude only the endpoint so doors remain targetable. The existing door test now uses the actual map helper instead of a source-inclusive mock. New door LOS tests exercise the real map/AI/line-walk boundary, eight directions and both seats. 22 new tests pass (18 fail on unchanged battle.js); full suite 1,095 passed, zero failures, four skips; syntax 142/142. No new state/relays, no live test or deployment.

`check-ai-breach-terrain.js` adds production voxel/door evidence. In the controlled raised-column fixtures the LOS blocker can precede the current beam cell, but the engine attempts to breach that current cell; the original simplified successful-removal probe is not full voxel evidence. A last-hit enemy door removes its pair and permits continuation, which the static AI footprint misses. The pure forecast and Arena precedence remain open; see AI-05e/f/g in the adversarial tracker for evidence and exact next work. Water settling and several non-door destruction effects remain doubled in this probe; it stops before unit damage/aftermath.

Complete package: `ENTROPY_WARS_PHASE6_DOOR_LOS.zip`. battle.js to R2, index.html to Render (`20260914-door-los-boundary-01-cors`), other files repository-only. Preserve the existing AI version; no AI runtime edit in this batch.

## 2026-09-14 — Phase 6: actual-obstruction beam boring

Baseline main `ed196c9e9ae1f47be0d870befd373f045adc4585`, including the prior door fix. Implemented locally: map LOS optionally reports the first terrain/object obstruction; beam resolution checks occupancy and breaches that column, then reruns LOS before continuing. This fixes failing to bore the earlier wall and breaking later innocent columns, while respecting hardness, the body window, retained upper blocks and two-bore cap. No new persistent state or relay fields. AI prediction remains unchanged and is the next task (including mid-cast door-pair removal).

30 new production-boundary tests pass; 27 fail on unchanged map/battle source. Full suite: 1,129 total, 1,125 passed, zero failures, four skips. Tests stop before damage/aftermath and double water settling/destruction side effects; no browser, live guest or match acceptance. See AI-05f's latest adversarial entry and BORE_VALIDATION.txt for scope/evidence. Deliver ENTROPY_WARS_PHASE6_BEAM_BORE.zip: map.js/battle.js to R2, index.html to Render (20260914-beam-bore-obstruction-01-cors), remaining files to repository; sync runtime files too. Not committed, pushed or deployed.

## 2026-09-14 — Phase 6: read-only destructive beam forecast

Baseline main `d34afac086cacd043d6a39f8d35937020ebef4d9` includes the previous actual-obstruction beam fix. New `GAME.getLineForecast` applies hypothetical wall/tree/door changes to private copied rows/columns and door records, using existing map LOS and breach-window queries with an optional board view. AI scoring/direction selection use this footprint, including two-bore limits, body height, occupancy, hardness, retained lintels, door-pair destruction, terrain painting and final-board wide lanes. No live-state swap or side-effect callbacks; hypothetical caster movement replaces old occupancy. AI stamp `v4.9-2026-09-14-beam-forecast`.

71 new checks pass; unchanged AI fails 48 with 23 controls passing. Full suite: 1,200 total, 1,196 passed, zero failures, four skips. Actual production footprint/terrain/door boundaries, plus controlled scorer/picker and frozen-input checks. Not full damage/aftermath or browser acceptance. Explosion, fatal building collapse and possible flooding yield only a conservative prefix with uncertainty; their full prediction remains open. No serialized fields/relays, commit, push or deployment. See the latest adversarial entry and FORECAST_VALIDATION.txt for exact scope.

Deliver `ENTROPY_WARS_PHASE6_BEAM_FORECAST.zip`: ai.js/battle.js/map.js to R2; index.html to Render (`20260914-ai-beam-forecast-01-cors`); remaining files to repository. Sync runtime/entry files to repo too. Next: Arena immediate-win/legal-denial precedence and reserves-aware wipeout; retain AI-05 complex aftermath and Phase 6 scenario/timing/observed acceptance as open.

## 2026-09-14 — Phase 6 continuation: Arena Key scan priority

Retained the preceding beam forecast and corrected Inspect selection: shared `getInspectFootprint` now drives both actual Key collection and AI known-Key valuation. Registry-backed held counts/current `getKeysToWin` replace stale counters. A projected winning revealed-Key scan precedes ordinary attacks, danger/kill overrides, Easy random picks and automatic reserve retreat; other Key pickups receive initial collection/one-away denial value. No hidden-Key or hidden-bomb oracle. Engine inspect geometry and online host execution are unchanged; no new synchronized fields.

21 new checks pass (13 fail with preceding AI, eight controls pass), including actual `doInspect`/`checkWin` victories for both seats and sudden death. Combined with 71 beam checks: 92 new tests; full suite 1,221 total, 1,217 passed, zero failures, four skips. Rendering/rewards/timers are doubled; no full-turn browser/guest acceptance. Hidden bomb/aftermath interruptions can invalidate projected Key wins. Cube terminal forecasts, carrier denial, move-then-inspect and home-team/reserves wipeout remain open; `checkWinConditionOnly` still needs its current-player/home-player discrepancy audited against `checkWin`.

Combined complete delivery `ENTROPY_WARS_PHASE6_BEAM_AND_KEY_AI.zip` supersedes this task's beam-only ZIP. ai.js/battle.js/map.js → R2; index.html → Render (`20260914-ai-beam-key-priority-01-cors`); remaining files → repository; sync runtime/entry files too. AI stamp `v4.10-2026-09-14-arena-key-priority`. No commit, push or deployment. See latest adversarial entry and ARENA_KEY_VALIDATION.txt.

## 2026-09-14 — Phase 6 continuation: Cube finish and wipeout consistency

Shared `getCubeAttackDamage` preserves actual Cube damage order and RNG execution, and supplies minimum/neutral/maximum forecasts to AI. Supported direct attacks that finish the Cube even on the minimum roll gain the existing objective priority. AP/status, surface-height range, LOS, fog and occupied-column checks gate it. Private unit copies absorb stat/level caches. Remote/telescope/terrain-face and spell/multi-hit finishes remain outside this conservative query.

`getTeamWipeoutCount` now supplies both actual winner and early-stop readers: home player, dead/dying and living reserves (including promised replacements). Early stop no longer treats possession as a wipeout, agrees with the final reader's both-empty case and handles FFA without bypassing clock expiry. Key/Cube priority avoids already-terminal home-team boards.

26 new tests pass (nine fail prior AI/early-win source, 17 controls pass); all 26 pass with the original pre-extraction Cube attack body too. Full suite: 1,247 total, 1,243 passed, zero failures, four skips. This task adds 118 checks across all three batches. Syntax: 146/146. Re-read the unchanged three_ways tutorial and updated its early-win hash and added watches for the extracted wipeout/Cube helpers in data.js. Stats/range/LOS/rewards/rendering/timers are controlled in Cube tests; no browser/live guest/full-match or full-candidate timing acceptance.

FINAL delivery: `ENTROPY_WARS_PHASE6_BEAM_ARENA_OBJECTIVES.zip`, containing all beam, Key, Cube and wipeout changes. R2: ai.js/battle.js/map.js/data.js; Render: index.html (`20260914-ai-beam-arena-objectives-01-cors`); remaining files: repository. Sync runtime/entry files too. AI stamp `v4.11-2026-09-14-arena-cube-priority`. This supersedes interim package scopes in earlier entries. No commit, push or deployment. Next: carrier denial, move-then-inspect, residual scenarios/timing and authorized observations; Phase 6 remains open.

## THE FINISHER PASS, delivery 1 — TO THE MOON · METEOR STORM · THE TRICK SHOT + THE SPELL-MADE MONUMENTS + THE ROCKS (2026-09-18, local delivery)
**`FINISHER_PLAN.md` is THE doc for the over-the-top capstones** — the rules (§1: a
finisher is a capstone, reworked in place or a ring-4 twin (≤ 2 per node, 8 per
branch); the round-10 Entropy alternative is deferred, §4 has the sketch), the
catalogue of the rest of the user's brief with home spells / engine needs / effort
(§3), the checklist (§5). Read it before touching a capstone. **THE SPELL-MADE
MONUMENTS** (the user's rule: raised terrain that means a wall or a pillar is a
Meshy piece): a `terrainCreate` row with `monument: { kind }` (data.js: `rampart`
→ `menhir`, `raceShieldWall` → `castle_wall`, `raceGothicRampart` →
`gothic_wall`, `raceZigguratProtocol` → `ziggurat_block`) stands ONE real
monument per affected tile through map.js **`placeSpellMonument(mon)`** (the ONE
live placer: appends to `state.monuments` — synced —, stamps the kind's
`_MON_GRID` box into the voxel + column grids, records the floor in
`state._monumentTiles`, syncs the column; refused on a wall / objective /
non-walkable object / another monument / a living unit — the damage still
lands, the stone does not) and never raises the ground (`terrainDeform` stays on
the row for the ghost preview only). The four kinds are `[1, 1, 2]` grid rows in
map.js + three-renderer.js `_MON_GRID`, delta-maps.test.js's mirror,
`MF_DELTA_SOLID_MONS` and the editor catalogue; builders `_hzPropMenhir`
(the woods `menhir` GLB), `_hzCastleWallSeg` (procedural crenellated masonry in
the castle sheet — a wall piece is authored along X, the placer's `rot` = 0 for a
horizontal line / 90 vertical), `_hzGothicWallSeg` (the Vatican `church_wall`
GLB), `_hzZigguratBlock` (a stepped sandstone block); `_buildMonumentObj` fits
each into its tile box. Adding a wall spell = `monument: { kind }` + a grid row
in the three tables + a builder. **THE ROCKS**: `_WPN_MODELS.asteroid` /
`.asteroid2` (the D.O.O.R. kit's `asteroid_1/2.glb`, `axis: 'y'`) through
**`_finRockBody(diam, { key, glbOnly })`** — the boulder projectile (Boulder
Hurl, Stone Throw, Stonefall — added to `_BOULDER_SPELL_IDS`), the Meteor's body
(`_spawnMeteorSphere3D`: asteroid → moon → icosahedron), the storm, the moon's
debris; warmed 3.5 s after load. **THE THREE**: (1) cyborg `raceRocketToss` =
**To the Moon** (`moonshot`, `moonArcTiles` 7, `carryHeight` 6): battle.js
`playSkyThrowFx` flings 1.9 s with `arcPx` (three-renderer.js
`startThrowArcTween`'s new opt — the bump above the carry line), publishes
`window._ewMoonshot` and calls **`ThreeVFXEffects.sigMoonshot3D`** INSIDE the
relayed function (never through `fireGeometry` — the guest would get the moon
twice): the `moon` misc GLB (`getMiscModelClone`) drops into the fling's apex,
the body hits it at half the fling, whiteout, 18 shards, seven `_sigAsteroidDrop3D`
pieces onto the landing's 5×5; director `CINE_SEQUENCES.raceRocketToss` = sky
watch on the apex column, freeze + slow-mo on the crack (the throw's own
`_cineRetargetShot` yields to it). (2) mothman `raceProphecyOfDisaster` =
**METEOR STORM** (`aoeRadius` 2, `groundsFlyers`): `EFFECTS['raceProphecyOf
Disaster_descent']` (`storm: true`, descentMs 1600) → `_fireDescent` runs
**`_sigMeteorStorm3D`** — ONE `_sigRunOwned` group for every body (the cap is
20 live groups), n = 10 + 6r rocks on random tiles across the first 62 % of the
fall, streakers across the sky, THE BIG ONE on the centre timed to the descent's
impact, a landing beat per rock (a light `raceProphecyOfDisaster_tile` per
tile); the camera is the descent grammar's `cineSkyWatch`. (3) cowboy
`raceHighNoon` = **THE TRICK SHOT** (`ignoresLineOfSight`, `travelMs` 1500,
range 6, no `projectileOverride`): battle.js `executeSpellAnimation` hands a
row's `travelMs` to the action camera (`playCinematicAttack` honours it and the
bolt's flyMs reads it back); `_fireBoltMapped` hands High Noon to
**`_sigTrickShot3D`** after the revolver rig — the path is planned off the LIVE
board (raised tiles higher than either end, `wall` / `mountain`, `state.
_monumentTiles`, never a unit; the board's rim past the edge fills in on a flat
map), 3–5 bounces, the legs share the travel by length, steel sparks per bounce,
the tracer cools behind the head; director `raceHighNoon` = the clock, the slam,
a high wide `cineFlyBy` at half speed, the slam on the hit. RULE #2: all three
ride relays that exist (the throw FX, the descent intent, the bolt intent); the
guest's ricochet plans its own bounces (cosmetic). `npm test` runs
`finishers.test.js`. UNSEEN LIVE (RULE #1c): all of it — the moon's size and its
fall into frame, the shards' spread, the storm's density and the big one's
timing against the damage tick, the ricochet's read at half speed (a bounce off
the rim on a flat map), every monument's scale in its 1×1×2 box (the menhir GLB
fitted to a full tile wide may read chunky — `_MON_GRID` and the builders'
widths are the edits), the church_wall GLB's facing as a wall piece.

## THE FINISHERS — THE EXECUTIONS (the gauge's other verb) + THE CAMERA A DIRECTOR OWNS (2026-09-19, local delivery)
The user: "instead of the finishers replacing the capstones they should be an alternative to the Entropy Strike — a
single-target attack with one unit, or a team attack on the entire enemy team; completely unique finishers for every
playable unit; the cinematic camera is supposed to enhance, not ruin". **FINISHER_PLAN.md rule 0 is the spec** — read
it before touching a finisher. A FULL GAUGE buys either the ENTROPY STRIKE (unchanged) or a FINISHER: ONE unit executes
ONE visible enemy for ~3× the strike's slice (data.js `FINISHER_RULES`), typed by the chart (one of the race's own
types → STAB), 1 AP + the whole gauge. **THE CATALOGUE** data.js `FINISHERS[race]` = a row for ALL 99 races (`name ·
glyph · type · tagline · desc · sig · built`); `sig` names a BESPOKE director + signature, `sig: null` = designed, not
built — it plays the TYPED EXECUTION (`FINISHER_TYPE_DEFAULTS`, battle.js `_finTypedDirector` = the six apocalypse
directors on one victim). Read it ONLY through battle.js `getFinisherFor(unit)`. **THE ENGINE** (battle.js, the block
after `_EWS_DIRECTORS`): `canUseFinisher` / `getFinisherTargets` (= the strike's: every visible enemy) /
`getFinisherDamage` / `getFinisherForecast(unit, target)` (`dmg · kill · weak · resist`) / `getFinisherBestTarget` /
**`doFinisher(unit, targetId)`** (drains the gauge, `state._finisherCount`, spends all AP, Simul-queues as
`{ type: 'finisher', targetId }`) → **`_finPlayCinematic(unit, target, hooks)`** = the shared skeleton (the ⚛ banner in
the type's theme with a FINISHER kicker — `_ewsShowBanner` takes `opts` now —, ONE live pane on the executioner + the
name slam, the director's `charge` → `cam` + `stage` at CHARGE −120 → `strike` (damage lands) → `resolve`, on FIXED
`chargeMs / strikeMs / resolveMs`; `camera.save` → `restore` — it NEVER runs the stock two-beat action shot).
`_FIN_DIRECTORS[sig]` hooks: `siren · charge · cam · stage · strike · resolve` on the strike's ctx + `target · hitAt ·
shot · dive · slow · freeze · fade · enterVoid`. **THE BUILT SIX**: king arthur WORLD CLEAVE (`_sigWorldCleave3D`, the
sword falls, the blade sweeps, a wall of light + a fissure edge to edge), anubis THE WEIGHING (`_sigWeighing3D`, the
scales, the heart vs the feather, Ammit's jaws), santa clause THE NAUGHTY LIST (`_sigNaughtyList3D`, the scroll with
the name, coal, the house-sized present, the bow last), honda civic HIT AND RUN (`_sigHitAndRun3D`, a misc-cache car
off the map, the ramp, the tumble, the airbag), kaiju THE STOMP (`_sigKaijuStomp3D`, the shadow first, then the foot),
ai SEGFAULT (`_sigSegfault3D`, the scan, the cage, the voxel deletion + `cineUnitFade`). three-vfx-effects.js "THE
FINISHER PASS 2" (one group through `_sigRunOwned`, timers through `_fxDelay`, called INSIDE the relayed cinematic —
never through `fireGeometry`). **HUD**: the ☠ row LEADS the ⚛ picker (hud.js `_hrlgEntropyBlades`, forecast on the
best victim) → `chooseActionMenu('finisherTargets')` → `_hrlgFinisherTargetBlades` (face, HP, ≈−dmg, KILL) →
`doFinisher`; ui.js gates the view like the entropy one. **RULE #2**: online.js wraps `doFinisher` (engine
game-action, `targetId`) and `_finPlayCinematic` (relay `finisher-cine`; the guest replays with no applyHit, muted).
**AI**: ai.js `scoreFinisher` (a candidate per victim the execution KILLS + the best non-kill, `_noDanger`), the
executor case, `_candMatchesHuman` / `_candDesc`; battle.js's Simul conversion / label / resolver know the step.
**THE CAMERA A DIRECTOR OWNS**: battle.js `cineOwnShot(sequenceId)` — the stock action shot's beat 2 (the cut to the
victim) and every `_cineRetargetShot` are skipped for an owned sequence; High Noon owns its shot from the clock, To
the Moon from the fling (the stock cut used to yank the fly-by / sky watch back to a shoulder close-up — why the
capstone finishers read better with the action camera off). A new bespoke director that composes its own shots MUST
call it. Adding a finisher = set `sig` on the race's row + a director + a signature + the BUILT table in
finishers.test.js (14 tests). Unseen live (RULE #1c): all of it — FINISHER_PLAN §7 lists what to eyeball first.

## THE FINISHER ON THE CIRCUIT + THREE MORE EXECUTIONS (FINISHER_PLAN delivery 3) — 2026-09-19, local delivery
The user: "would still like to see the finishers and their animations in the party builder in the
spell tree somewhere." The forge's TECHNIQUES circuit ends in **THE FINISHER STRIP** (party-builder.js
`SpellTreePanel` → `finStrip()`, `.pb-fin` under the root's bus): ONE ☠ row — the race's execution off
data.js `FINISHERS` through **`pbFinisherDef(race)`** (= `getFinisherDefForRace`, the ONE read), in its
TYPE colour, BESPOKE (a pulsing ring) or TYPED EXECUTION (dashed); its node key is **`PB_FIN_KEY`**
('FIN'; `treeStepKey`: root ↓ = the strip, ↑ = the root), `pbTechInfo(..., finisher)` answers `st8:
'finisher'`, `TechniquePanel` hands it to **`FinisherPanel`** (type · name · tagline · brief · the price
chips · ▶ PREVIEW), and **`pbPreviewFinisher`** (hover debounced, click / ENTER / SPACE / ▶ at once) →
three-renderer.js **`EWCharViewer.previewFinisher(def)`** = the CHARGED CAST (`_castChainFor
('ultimate')`; `_cvSpellChain` takes `opts.chain` now) timed so its strike frame lands on the hit, the
frame pulled wide + tall, and **`VFX3D.stage.finisher(def, o)`** (three-vfx-effects.js, the FINISHER
PASS 2 section: `_FIN_STAGE[sig]` = the director's VFX beats on the stage frame — the hero at (0,0),
the dummy at (3,0), `P.at` = `_fxDelay`; `_FIN_STAGE_TYPE[type]` = the six apocalypse directors' beats on
one victim; `finisherTiming` = its clock). Never a slot, never a loadout write, never the relayed
`VFX3D.fire` (RULE #2). **RULE: a bespoke finisher = the director + the signature + a `_FIN_STAGE[sig]`
script** — finishers.test.js insists on all three. THREE MORE BUILT (nine of 99): homosapien **The
Haymaker** (`haymaker` / `_sigHaymaker3D` — the fist winds up, the body laps the world on a great
ring, back into the fist), cowboy **Boot Hill** (`bootHill` / `_sigBootHill3D` — the rope from the sky,
the coffin with the name plate, the lid, the cross, the tumbleweed), mad scientist **Shrink Ray**
(`shrinkRay` / `_sigShrinkRay3D` — the ring beam, the shrink, SIZE: 1/40, the ACME anvil). `npm test`
runs finishers.test.js (THE FORGE test). UNSEEN LIVE (RULE #1c): the strip under the lanes at the small
breakpoints, the wide stage frame on the monitor, each script's timing against the strike frame, the
fist's facing (`fistPivot.rotation.y`), the lid's swing, the anvil's read, the three directors' camera
paths on the real board.

## SIX MORE EXECUTIONS — Keelhauled · A Thousand Cuts · The Joust · The Trip · Neuralyzer · Mind over Matter (FINISHER_PLAN delivery 4) — 2026-09-19, local delivery
The next six `FINISHERS` rows in roster order are BUILT (fifteen of 99): pirate
`keelhaul` (`_sigKeelhaul3D` — the misc cache's `wreck` GLB sails the sky along
the line, the hook, the drag under the keel, the slam), swordfighter
`thousandCuts` (`_sigThousandCuts3D` — afterimages, slash planes at a rising
cadence, a tally SPRITE to 1000, the column into slabs), knight `joust`
(`_sigJoust3D` — a procedural charger + a lance the length of the line, the
carry to the far edge), shaman `theTrip` (`_sigTheTrip3D` — the fairy ring,
the breathing wireframe dome, the eye-motes, the library's kaleidoscope +
fractal tunnel + spectrum burst, the fold), men in black `neuralyzer`
(`_sigNeuralyzer3D` — the pen, the flash, the rewind, the darkened `cadillac`
clone that takes the body in its boot), telepath `mindOverMatter`
(`_sigMindOverMatter3D` — the eight tiles round the CASTER lifted as columns
in their own sheet via `getTerrainAt` / `TERRAIN_SPRITES`, orbited, slammed
one by one — VFX-only, the board keeps every tile). Each = a director in
battle.js `_FIN_DIRECTORS` (the first finishers to use `cineCrane`,
`cineDollyZoom` and `cineEyelids`), the signature in "THE FINISHER PASS 2"
(`_sigRunOwned` + `_fxDelay`, called inside the relayed cinematic — RULE #2),
a `_FIN_STAGE[sig]` script for the forge, a row in finishers.test.js's BUILT
table. RULE learnt: a text plane that must face the camera in that section is
a `THREE.Sprite` (`_sigDisposeGroup` keeps Sprite geometry; there is no camera
accessor in the VFX file). Smoke-tested in a scratch stub-THREE harness (every
tick of every signature; not a render). UNSEEN LIVE (RULE #1c): FINISHER_PLAN
§7's delivery-4 entry lists what to eyeball first — the wreck's heading, the
tally's size, the charger, the sedan's tint, the tile sheets, the six camera
paths.

## SIX MORE EXECUTIONS — Danger Close · Excommunicated · Abracadabra · The Tower · Fee Fi Fo Fum · The Changeling (FINISHER_PLAN delivery 5) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (twenty-one of 99):
marksman `dangerClose` (`_sigDangerClose3D` — the grid lattice + the grid
reference, the laser designator, the reticle, ONE shell straight down, the
fireball; the director is the first finisher to use `cineSniperPov`, released
by hand before the sky watch), priest `excommunicated` (`_sigExcommunicated3D`
— the cathedral rises on the 3×3, the bells toll, the doors slam, the whole
thing lifts into the sky with the victim inside), wizard `abracadabra`
(`_sigAbracadabra3D` — the house-sized top hat, the wand's three taps, the
lift on nothing, the reappearance sixteen tiles up), fortune teller
`theTower` (`_sigTheTower3D` — the building-sized card flips to XVI, burns,
a stone tower rises, six `_LT().bolt` strikes, the crown, the two figures,
the split), giant `feeFiFoFum` (`_sigFeeFiFoFum3D` — the hand, the grab, the
blinking eye, the two millstones rolling in, the flour, the loaf), fairy
`changeling` (`_sigChangeling3D` — the toadstool ring off the misc
`mushroom` / `mushroom2` clones, the dancing lights, the sun-and-moon
time-lapse, the clock, the ageing silhouette, 100 YEARS). Three shared
helpers joined the section: `_finBodyMesh` (the dark stand-in capsule),
`_finTextSprite` (a camera-facing text card — a Sprite, the section's rule),
`_finFireball`. Each = a director in battle.js `_FIN_DIRECTORS`, the signature
in "THE FINISHER PASS 2" (the DELIVERY 5 block; `_sigRunOwned` + `_fxDelay`,
called inside the relayed cinematic — RULE #2), a `_FIN_STAGE[sig]` script for
the forge, a row in finishers.test.js's BUILT table. Smoke-tested in a stub
THREE harness (every tick; not a render). UNSEEN LIVE (RULE #1c):
FINISHER_PLAN §7's delivery-5 entry lists what to eyeball first.

## SIX MORE EXECUTIONS — Ack Ack Ack · Ascension Denied · The Probe · Blurry Footage · Sleep Paralysis · The Unmasking (FINISHER_PLAN delivery 6) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (twenty-seven of 99):
martian `ackAckAck` (`_sigAckAckAck3D` — the seven-tile TRIPOD walks in along
the line, the heat ray sweeps onto the tile, the skeleton topples), nordic
`ascensionDenied` (`_sigAscensionDenied3D` — the column of light, the lift,
the stutter, the drop from orbit on a re-entry trail, the crater), grey
`theProbe` (`_sigTheProbe3D` — `_sigBuildUFO`'s saucer, the tractor beam,
the table, three jabs, the body back in three pieces in the wrong order),
bigfoot `blurryFootage` (`_sigBlurryFootage3D` — the pine treeline, the ● REC
card, the grain, the thing that walks through the tile; a witness shot with
hand-held kicks), shadow entity `sleepParalysis` (`_sigSleepParalysis3D` — the
black dome, the bed, the flickering lamp, the figure in the corner closer
each time, 3:33 AM, the grin; a face cam under the eyelids), reptilian
`unmasking` (`_sigUnmasking3D` — the skin peels at the caster, a 26-segment
serpent on a head trail (`_finChain`), the lunge, the swallow, the bulge, a
● LIVE card). Each = a director in battle.js `_FIN_DIRECTORS` (the DELIVERY 6
block), the signature in "THE FINISHER PASS 2" (the DELIVERY 6 block;
`_sigRunOwned` + `_fxDelay`, called inside the relayed cinematic — RULE #2),
a `_FIN_STAGE[sig]` script for the forge, a row in finishers.test.js's BUILT
table. Smoke-tested in a stub-THREE harness (every tick; not a render).
UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's delivery-6 entry lists what to
eyeball first — the tripod's scale, the dome's radius against the reverse
shot, the flat figure off-axis, the pines' scale, the serpent's jaws.

## SIX MORE EXECUTIONS — The Colony · The Bridge · The Last Verse · A Murder · Corrupted Save · The Dose (FINISHER_PLAN delivery 10) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (fifty-one of 99; 48
remain): antperson `theColony` (`_sigTheColony3D` — the anthill, eighty
ants in a column that becomes a tide, the climb, the body carried back to
the hole in six pieces), mothman `theBridge` (`_sigTheBridge3D` — the red
eyes, the Silver Bridge building itself under the victim, the eyebar snap,
the segments into the river, the victim's last), siren `theLastVerse`
(`_sigTheLastVerse3D` — the sea comes in, three `_finRockBody` rocks stand
up, the note-cards, the walk into the water, the tower-high wave), scarecrow
`aMurder` (`_sigAMurder3D` — one crow, then fifty-six, the heap, the CAW,
the flock lifting as one), glitch `corruptedSave` (`_sigCorruptedSave3D` —
the missing-texture checker on a canvas, the wireframe + drifting
triangles, the floppy stuck at 99 %, the missing tile, FILE NOT FOUND, 404;
the first director on the `terminal` insert kind), machine elves `theDose`
(`_sigTheDose3D` — the kaleidoscope chamber, six self-transforming elves
with glyph-cards, the hyper-object growing to fill the sky, the rainbow
burst, the shards). Each = a director in battle.js `_FIN_DIRECTORS` (the
DELIVERY 10 block), the signature in "THE FINISHER PASS 2" (the DELIVERY 10
block; `_sigRunOwned` + `_fxDelay`, called inside the relayed cinematic —
RULE #2), a `_FIN_STAGE[sig]` script for the forge, a row in
finishers.test.js's BUILT table. Smoke-tested in a stub-THREE harness (every
tick; not a render). UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's delivery-10
entry lists what to eyeball first — the ants' size, the bridge past the rim,
the sea's edge, the crows' flap, the checker's read, the gift's final scale.

## SIX MORE EXECUTIONS — Wearing You · Full Moon · Petrified · Three Wishes · Nine Lives · The Praying (FINISHER_PLAN delivery 9) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (forty-five of 99; 54
remain): skinwalker `wearingYou` (`_sigWearingYou3D` — the ring of eyes, the
stalker's lope on all fours, the mirror, the FACE peeled off the victim and
worn, the skin fluttering away), werewolf `fullMoon` (`_sigFullMoon3D` — the
misc `moon` GLB drops to hang over the board, the howl's rings, the change in
reverse (fur → man → smaller → a heap of clothes), the BLOOD MOON on the hit —
the GLB's materials tinted through `userData._finBase`), gargoyle `petrified`
(`_sigPetrified3D` — the stone + cracks + plinth, a CATHEDRAL rising beside the
tile with two stone gargoyles on its parapet, a live one that carries the
statue up, the pigeon, the tip and the shatter into ballistic chunks), djinn
`threeWishes` (`_sigThreeWishes3D` — the brass lamp, the smoke face, the coin
rain into a mound, the fling, the ⏸, the spiral into the spout, the lid),
catgirl `nineLives` (`_sigNineLives3D` — nine perches on a climbing spiral
ending at THE MOON, the cat, nine knocks with a LIVES card whose texture is
swapped per knock, the flat landing), mantid `thePraying` (`_sigThePraying3D`
— a building-sized mantis on jointed forelegs steps in, prays, bows, bites the
victim in half; the top half goes into the head, the bottom topples). Each = a
director in battle.js `_FIN_DIRECTORS` (the DELIVERY 9 block), the signature
in "THE FINISHER PASS 2" (the DELIVERY 9 block; `_sigRunOwned` + `_fxDelay`,
called inside the relayed cinematic — RULE #2), a `_FIN_STAGE[sig]` script for
the forge, a row in finishers.test.js's BUILT table. Smoke-tested in a
stub-THREE harness (every tick of every signature; not a render). UNSEEN LIVE
(RULE #1c): FINISHER_PLAN §7's delivery-9 entry lists what to eyeball first —
the moon's size, the cathedral's perch over the tile, the lamp's spout frame,
the perches against the rim, the mantis's head reaching the bow.

## SIX MORE EXECUTIONS — Compactor · Factory Reset · The Rapture, Party of One · Be Not Afraid · Into the Sun · The Contract (FINISHER_PLAN delivery 7) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (thirty-three of 99):
robot `compactor` (`_sigCompactor3D` — two steel walls on hydraulic rails
close on the victim along the PERPENDICULAR of the caster → victim line,
the press plate, the serial-stamped cube), android `factoryReset`
(`_sigFactoryReset3D` — the ⏻ power-down, the exploded PARTS DIAGRAM with
leader lines and a progress card, the THIS SIDE UP crate), angel `rapture`
(`_sigRapture3D` — the cloud ring, the trumpet, the gold column, the iris
that shuts and re-opens RED, the hand, the one scorched feather), seraphim
`beNotAfraid` (`_sigBeNotAfraid3D` — three rings within rings on three
axes with fourteen eyes a ring that all turn to the victim on the gaze
beat, the great eye's lid, the bleach), orb of light `intoTheSun`
(`_sigIntoTheSun3D` — a board-sized sun off the far edge, the fling down
the line, the collapse, the NOVA shell out to thirty tiles; the resolve's
whiteout is `sizeTiles: max(8, c.span)` — the whole board), demon
`contract` (`_sigContract3D` — a sky-sized parchment off two rollers
(`_finTextTex` with a `bg`), the quill signing the victim's own name in
fire, the seal, the pit, four `_finChain` chains, the burn). Each = a
director in battle.js `_FIN_DIRECTORS` (the DELIVERY 7 block), the
signature in "THE FINISHER PASS 2" (the DELIVERY 7 block; `_sigRunOwned` +
`_fxDelay`, called inside the relayed cinematic — RULE #2), a
`_FIN_STAGE[sig]` script for the forge, a row in finishers.test.js's BUILT
table. RULE learnt: a signature that spawns particles beside a moving piece
adds the piece's group-local offset to `tilePx`'s x / y directly — the
board's world units ARE its pixels (`c.x + px * gap`), never a tile
conversion. Smoke-tested in a stub-THREE harness (every tick; not a
render). UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's delivery-7 entry lists
what to eyeball first — the walls' facing, the sun's radius against the
dome, the parchment's legibility, the eyes' lag, the six camera paths.

## SIX MORE EXECUTIONS — Nobody · Orbital Drop · Dark Dominion · Lullaby · Devoured · The Fall (FINISHER_PLAN delivery 11) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (fifty-eight of 99; 41
remain): cyclops `nobody` (`_sigNobody3D` — the cave mouth heaves up behind
the giant with one eye in its dark, THE ROCK over the lintel (the misc
asteroid via `_finRockBody`) comes down on the victim ONCE, is lifted
higher, comes down again on the hit; WHO DID THIS → NOBODY), cyborg
`orbitalDrop` (`_sigOrbitalDrop3D` — the jetpack stand-in lifts off the
caster's tile on an exhaust column while the real model fades (`c.fade`),
the satellite card + the red DESIGNATOR on the victim, RE-ENTRY as a
`_finRockBody` meteor in a plasma shell, the crater, the cyborg standing in
it as the model fades back), demon prince `darkDominion`
(`_sigDarkDominion3D` — the crimson portal torus overhead with
`_LT().bolt` lightning and the `demon_statue` clone at its rim, fourteen
winged bodies diving one after another, the last carries the body up into
the disc and the ring snaps shut), demon princess `lullaby` (`_sigLullaby3D`
— the black cradle on rockers, the clawed hands rocking it slower, the skull
mobile, the notes, five candles guttering under a closing dark dome, the
ground opens under the crib, a stone reads zzz; the director's face cam
sits under slowly closing `cineEyelids`), dreameater `devoured`
(`_sigDevoured3D` — the dream bubble with the little scene inside, two
jaws of teeth take it in three bites, then the sleeper in three from the
crown down, the pillow is what is left), fallen angel `theFall`
(`_sigTheFall3D` — the column of light, the body carried ten tiles up past
`white_cloud` clones to the `pearly_gate` clone in a halo, the light snaps
off, black wings burn, the long tumble down beside an altimeter sprite whose
`_finTextTex` is swapped per step, the crater, black feathers). Each = a
director in battle.js `_FIN_DIRECTORS` (the DELIVERY 11 block), the
signature in "THE FINISHER PASS 2" (the DELIVERY 11 block; `_sigRunOwned` +
`_fxDelay`, called inside the relayed cinematic — RULE #2), a
`_FIN_STAGE[sig]` script for the forge, a row in finishers.test.js's BUILT
table. Smoke-tested in a stub-THREE harness (every tick; not a render).
UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's delivery-11 entry lists what to
eyeball first — the cave behind the caster, the rock's scale, the exhaust
column, the portal's height, the crib, the jaws, the gate's facing, the
altimeter.

## SIX MORE EXECUTIONS — Baphomet's Rite · Half Measures · The Wave · The Watchers' Verdict · The Drain · Event Horizon (FINISHER_PLAN delivery 12) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (sixty-four of 99; 35
remain): goatman `baphometsRite` (`_sigBaphometsRite3D` — the inverted
pentagram burns in, five black candles rise and light, seven hooded chanters
stand up out of the ground, the horned torch-crowned goat rises behind the
victim AS ABOVE / SO BELOW, the body lifted off the sigil into a column of
black-red fire, the candles snuffed one by one), halfdemon `halfMeasures`
(`_sigHalfMeasures3D` — the stand-in splits: the pale human half steps aside
and turns its back, the crimson other half grows horns + a wing, lunges, a
six-slash flurry at a rising cadence, the body slammed through the ground into
a fire pit, the halves walk back and rejoin; the real model is faded for the
beat), mermaid `theWave` (`_sigTheWave3D` — the tide in from the rim, the
mermaid on a rock singing, a LOFTED CURLING WAVE WALL — a hand-built
BufferGeometry, vertex colours deep → light → foam, nine tiles tall — rolls in
with spray off its lip and crashes on the tile; the water drains back off the
edge and leaves a puddle and a shell), nephilim `watchersVerdict`
(`_sigWatchersVerdict3D` — a dark dome, TWO HUNDRED EYES on one InstancedMesh
(`_finEyeTex`, a cached canvas almond) opening in sequence, each turned on the
victim by `Matrix4.lookAt`; 200 light threads converge on the gaze; six
`_LT().bolt`s out of six eyes, then every eye shuts at once), vampire
`theDrain` (`_sigTheDrain3D` — the bent cape the size of the night leaning
over the board lining-up, eighty bats on one InstancedMesh spiralling in and
biting, a wine glass round the victim filling red from the foot as the body
pales and shrinks, lifted on a pivot whose local +X is the caster and tipped,
drained, shattered into fourteen shards, the cape closing), voidweaver
`eventHorizon` (`_sigEventHorizon3D` — a violet seed from the hand opens into a
true black sphere in a photon ring under two accretion discs, the body a
`_finChain` of 26 beads on a corkscrew into the horizon swallowed head first,
the collapse to a point, ONE flash out — the director's `strike` freezes on the
`invert` grade and fires its ring / flash / slam 180 ms later through `c.at`).
Each = a director in battle.js `_FIN_DIRECTORS` (the DELIVERY 12 block), the
signature in "THE FINISHER PASS 2" (the DELIVERY 12 block; `_sigRunOwned` +
`_fxDelay`, called inside the relayed cinematic — RULE #2), a `_FIN_STAGE[sig]`
script for the forge, a row in finishers.test.js's BUILT table. Smoke-tested
in a stub-THREE harness (every tick; not a render). UNSEEN LIVE (RULE #1c):
FINISHER_PLAN §7's delivery-12 entry lists what to eyeball first — the goat's
silhouette, the split on a sprite vessel, the wave wall's colours under the
board's light, the eyes' scale on the dome, the glass's tilt direction, the
black sphere on a dark map, the six camera paths.

## SIX MORE EXECUTIONS — Heat Death · Up, Up and Away · Air Support · Decommissioned · No Mercy · Wake Up, Sheeple (FINISHER_PLAN delivery 13) — 2026-09-20, local delivery
The next six `FINISHERS` rows in roster order are BUILT (seventy of 99; 29
remain): cosmic wraith `heatDeath` (`_sigHeatDeath3D` — a dome of 360 stars
(Points) that recede and go out one by one to the universe's clock card, frost
and ice crystals climbing the body, the temperature card to 0 K, THE LAST STAR
guttering out on the hit, the body into sixteen frozen shards; the director's
dolly zoom recedes with the expansion), superhero `upUpAndAway`
(`_sigUpUpAndAway3D` — the caped stand-in streaks in, scoops the body, climbs
fourteen tiles through the clouds to THE CURVE OF THE EARTH (a globe + an
atmosphere rim under a black sky at the apex), lets go — the fall beside a
speed card to TERMINAL · 53 m/s, the crater, the one-knee landing; the real
model faded for the beat), general `airSupport` (`_sigAirSupport3D` — two
procedural jets (`_finJet`) low along the line on contrails, the lead's one
bomb a beat EARLY (SPLASH · ONE), the wingman coughing smoke and crashing on
the tile anyway = the hit, the tail fin in the wreck, the ejection seat under
a chute; the first finisher on `cineFlyBy`), droid `decommissioned`
(`_sigDecommissioned3D` — the conveyor out to a rising incinerator, the crate
folding shut, the arm's OBSOLETE stamp + the name-and-barcode label, the roll
into the furnace mouth, the door, the receipt END OF LIFE), antihero `noMercy`
(`_sigNoMercy3D` — the walk up, THE FRAME CUTS TO BLACK (an opaque dome + the
director's `cineEyelids`), closed-caption cards [WET SOUNDS] … [A ZIPPER] with
red spatter on the black while nine sound beats play in the dark, the lights
back on the antihero wiping their hands, a chalk outline, a body bag),
conspiracy theorist `wakeUpSheeple` (`_sigWakeUpSheeple3D` — pushpins at the
board's four corners + two edges (`state.boardHeights`; six tiles out on the
stage), RED STRING from every pin to the victim's head, cards flying in along
them, a corkboard rising behind the victim, the strings reeling the body in,
the two cork leaves snapping shut like a bear trap, IT WAS YOU ALL ALONG).
Each = a director in battle.js `_FIN_DIRECTORS` (the DELIVERY 13 block), the
signature in "THE FINISHER PASS 2" (the DELIVERY 13 block; `_sigRunOwned` +
`_fxDelay`, called inside the relayed cinematic — RULE #2), a `_FIN_STAGE[sig]`
script for the forge, a row in finishers.test.js's BUILT table. Smoke-tested
in a stub-THREE harness (every tick; not a render — it caught Heat Death
zeroing the stars' colours on tick one, fixed). UNSEEN LIVE (RULE #1c):
FINISHER_PLAN §7's delivery-13 entry lists what to eyeball first — the star
dome, the globe's scale from the apex, the jets' heading, the belt past the
rim, the black dome under the eyelids, the pins on a raised corner.

## EIGHT MORE EXECUTIONS — Cataclysm Decree · Prophecy Fulfilled · The Motion Carries · Poseidon's Wrath · Extinction Event · Hoard · Grave Robbery · Garden Variety (FINISHER_PLAN delivery 14) — 2026-09-20, local delivery
The next eight `FINISHERS` rows in roster order are BUILT (seventy-eight of 99;
21 remain): overlord `byOrderOf` (`_sigByOrderOf3D` — THE DECREE unrolls in
the sky on two rollers (`_finScroll`, a new shared helper: a parchment plane
wearing a `_finTextTex` card, `unroll(k)` / `setText`), the wax seal, the
red-black dome with a rift at its zenith, six lesser `_finRockBody` comets
round the tile then THE COMET out of the zenith), chosen one
`prophecyFulfilled` (`_sigProphecyFulfilled3D` — the scroll rises between
them and is written a line per beat, the caster's halo, THE STAR down a
column of light, …SHALL FALL., the body to motes), politician `motionCarries`
(`_sigMotionCarries3D` — the empty benches, fourteen AYE ballots stacking on
the podium, the tally card, THE GAVEL the size of a building down on the
hit, the body flattened, EXPELLED), atlantean `poseidonsWrath`
(`_sigPoseidonsWrath3D` — the sea to the knees behind a foam wave, THE
TRIDENT up through the floor lifting the body with lightning on the shaft,
the whirlpool drain), dinosaur `extinctionEvent` (`_sigExtinctionEvent3D` —
ferns, dusk, AIMED AT ONE UNIT, the dot that grows into the kit's rock on a
shallow entry line, the seven-tile impact, the ferns flattened, the ash, a
fossil plate), dragon `hoard` (`_sigHoard3D` — THE FULL SIZE: a
`_finChain` neck to a horned head, two wings, the inhale, a cone of fire
onto the body, the ash cone, forty coins into a heap, the neck curled over
it), ghoul `graveRobbery` (`_sigGraveRobbery3D` — the pit, the drop, the
ghoul stand-in shovelling in beats, the hand pulled back under, the
headstone cut with the name and TODAY'S date, the wreath, the crow), gnome
`gardenVariety` (`_sigGardenVariety3D` — painted ceramic, the lawn / fence /
flowers / the kit's mushrooms / a birdbath, THE LAWNMOWER through the gap
and the ornament, the shards, MULCHED). Each = a director in battle.js
`_FIN_DIRECTORS` (the DELIVERY 14 block), the signature in "THE FINISHER
PASS 2" (the DELIVERY 14 block; `_sigRunOwned` + `_fxDelay`, called inside
the relayed cinematic — RULE #2), a `_FIN_STAGE[sig]` script for the forge,
a row in finishers.test.js's BUILT + SIG_FN tables. Smoke-tested in a
stub-THREE harness (every tick from four placements, the caster on the
victim's tile included; not a render). UNSEEN LIVE (RULE #1c):
FINISHER_PLAN §7's delivery-14 entry lists what to eyeball first — the
decree's size, the comets' fall, the gavel from the crane, the flood's edge
on a raised board, the asteroid's heading, the dragon's silhouette, the
headstone's text, the mower's lane, the eight camera paths.

## EIGHT MORE EXECUTIONS — Release the Kraken · Nessie Surfaces · Avalanche · Space Disco · Assimilated · Eruption · Flash Frozen · Through the Wall (FINISHER_PLAN delivery 15) — 2026-09-20, local delivery
The next eight `FINISHERS` rows in roster order are BUILT (eighty-six of 99;
13 remain): kraken `releaseTheKraken` (`_sigReleaseTheKraken3D` — the sea
round the tile, eight arms up through it (the misc `tentacle` clones over
chain arms), the lift, THE BEAK out of the centre, the ink), loch ness
monster `nessieSurfaces` (`_sigNessieSurfaces3D` — the loch, three humps,
the neck under the tile, the flash, THE PHOTO (`_finPhotoTex`) out of the
water, the whip down), yeti `avalanche` (`_sigAvalanche3D` — the mountain
rises beyond the victim, the cap cracks, a wedge of masses races the line
and STOPS on the tile, the mound, the flag), barbarella `spaceDisco`
(`_sigSpaceDisco3D` — the moon-sized mirror ball on a cable, the dance
floor, four sweeping spots, the shells one by one then twelve at once, the
cable snaps, the ball on the one seat; the spawner has no delay — a shell's
burst is a `pending` row a later tick spends), black goo `assimilated`
(`_sigAssimilated3D` — the pools, the tendrils, the shell, the body taken
apart, nine goo figures wearing THE FACE (`_finMaskTex`)), golem `eruption`
(`_sigEruption3D` — the tile rises into a cone, the cracks, the column, the
`_finRockBody` lava bombs, the ash, the body into the crater, NO.), ice queen
`flashFrozen` (`_sigFlashFrozen3D` — the block, the pedestal, the velvet
rope, three lamps for the director's three cuts, the fingertip, the shards),
juggernaut `throughTheWall` (`_sigThroughTheWall3D` — eight brick walls
(`_finBrickTex`) along the line, the stand-in's accelerating charge through
every one, the body carried through the four ahead, the last wall's hole).
Each = a director in battle.js `_FIN_DIRECTORS` (the DELIVERY 15 block), the
signature in "THE FINISHER PASS 2" (the DELIVERY 15 block; `_sigRunOwned` +
`_fxDelay`, called inside the relayed cinematic — RULE #2), a
`_FIN_STAGE[sig]` script for the forge, a row in finishers.test.js's BUILT +
SIG_FN tables. Smoke-tested in a stub-THREE harness (every tick from four
placements; not a render). UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's
delivery-15 entry lists what to eyeball first — the tentacle GLBs' lean, the
mountain's distance, the ball's size, the cone under the real model, the
walls' spacing on a short line, the eight camera paths.

## THE LAST THIRTEEN — Spirit Bomb · Top of the Tower · The Labyrinth · Recruited · Sacred Geometry · The Hail Mary · Split the Arrow · Megazord · Bonded · Valhalla · Observed · Drive-By · Ruler (FINISHER_PLAN delivery 16) — 2026-09-21, local delivery
THE CATALOGUE IS COMPLETE: every one of the 99 `FINISHERS` rows wears a
bespoke `sig` + `built: true`; `sig: null` no longer exists in data.js
(the typed execution stays as the fallback for an unknown race). The last
thirteen in roster order: ki fighter `spiritBomb` (`_sigSpiritBomb3D` —
sixteen threads from the horizon into one ball over the caster, grown to
3.6 tiles, thrown down the line, compressed to a point on the hit), king
kong `topOfTheTower` (`_sigTopOfTheTower3D` — a ten-tile lit skyscraper
beside the tile, the ape's climb with the body, three `_finBiplane`s, one
swatted, the drop from the top), minotaur `theLabyrinth`
(`_sigTheLabyrinth3D` — a 7 × 7 stone maze from a fixed plan, the body
runs a waypoint route, the walls drop and the bull is behind it), necromancer
`recruited` (`_sigRecruited3D` — the bolt, the fall, the headstone, the
body stands back up green-eyed under YOU START MONDAY and shambles off the
board; `resolveMs` 3200), occulus `sacredGeometry` (`_sigSacredGeometry3D`
— a 4D tesseract projected down over the tile, a Metatron cube on the
ground, four folds, a point), quarterback `hailMary` (`_sigHailMary3D` —
yard lines to an end zone nine tiles out, the spiral, the catch, the
spike), robinhood `splitTheArrow` (`_sigSplitTheArrow3D` — the target,
three arrows each splitting the last, the fourth splits the body into two
half cylinders), super sentai `megazord` (`_sigMegazord3D` — five vehicles
lock into a six-tile silhouette behind the caster, the chest beam), symbiote
`bonded` (`_sigBonded3D` — the suit leaves the host as a blob swarm, wraps
the victim with `_finVenomTex`, comes home bigger), valkraye `valhalla`
(`_sigValhalla3D` — a `_finHorse` with wings down a spiral, Bifrost's six
bands up, the bolt, the burning fall), watcher `observed` (`_sigObserved3D`
— a seven-tile `_finEyeTex` eye between two lids, seven flickering copies,
a standing-wave ring, the collapse one by one), gangster `driveBy`
(`_sigDriveBy3D` — the cadillac clone on the lane beside the victim, a round
every 110 ms from four windows, casings, the chalk outline), nun `theRuler`
(`_sigTheRuler3D` — an eight-tile `_finRulerTex` ruler, three raps, up
edge-on and down, snapped in two, a halo). Each = a director in battle.js
`_FIN_DIRECTORS` (the DELIVERY 16 block), the signature in "THE FINISHER PASS
2" (the DELIVERY 16 block; `_sigRunOwned` + `_fxDelay`, called inside the
relayed cinematic — RULE #2), a `_FIN_STAGE[sig]` script for the forge, a row
in finishers.test.js's BUILT + SIG_FN tables. Smoke-tested in a stub-THREE
harness (every tick from four placements; the stage scripts' timers; not a
render). UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's delivery-16 entry lists
what to eyeball first — the ball's radius, the tower's height, the maze
cells, the tesseract at the game's pitch, the zord's scale, the cadillac's
yaw, the ruler's overhang, the thirteen camera paths.

## THE 2026-09-21 BATCH'S EXECUTIONS — Book 'Em · The Bloom · Ascension Day (FINISHER_PLAN delivery 17) + the jellyfish WALKS + no gun idle (2026-09-21, local delivery)
The three races that landed the same day with `sig: null` are BUILT — the catalogue is
102 of 102 and `sig: null` no longer exists in data.js `FINISHERS`: police officer
`bookEm` (`_sigBookEm3D` — THE CRUISER (the misc `copcar` clone, else a box) up the lane
beside the victim with the bar strobing red / blue and a spot on the tile, the officer
steps out, the rights card, the CUFFS with a glint, the walk to the rear door, the body
into the back; the hit is the DOOR SLAM; the cruiser leaves the board, an evidence tent
and a CITATION № 1954 flutter down; BOOKED), jellyfish `theBloom` (`_sigTheBloom3D` —
THE SEA COMES UP over the tile as a translucent column with caustic rings, 44 glowing
bells on rising spirals arrive one, then a dozen, then a bloom while the counter climbs
ONE OF US → A THOUSAND OF US and the swarm closes on the body; the hit is every bell
flashing at once; the water DRAINS and a wet PRINT is what is left), cult leader
`ascensionDay` (`_sigAscensionDay3D` — nine candles light one by one, THE FAMILY files in
from beyond the victim in a single line and takes the ring, the leader's CUP is passed
hand to hand round the circle and drunk; the hit is the COLUMN OF LIGHT — the body goes
up in motes, every robe steps back, and ONE MORE ROBE grows on the tile). Each = a
director in battle.js `_FIN_DIRECTORS` (the DELIVERY 17 block), the signature in "THE
FINISHER PASS 2" (the DELIVERY 17 block; `_sigRunOwned` + `_fxDelay`, called inside the
relayed cinematic — RULE #2), a `_FIN_STAGE[sig]` script for the forge, a row in
finishers.test.js's BUILT + SIG_FN tables (new-races.test.js now pins BUILT, not
designed). Smoke-tested in a stub-THREE harness (every tick from four placements; not a
render). **THE TWO CLIP RULES** (sprites.js): the jellyfish WALKS — its `Swim_Idle_Loop`
/ `Swim_Fwd_Loop` overrides are gone, the library's ordinary loops play (the user: "a
walking animation, not swimming"); and NO GUN-POSE IDLE — the four `Pistol_Idle_Loop`
idle overrides on the police officer + his three skins are gone (the 2026-08-09 rule
"nobody mimes holding a gun at rest" holds for every ranged race; the gun comes up for
the shot through castRanged). UNSEEN LIVE (RULE #1c): FINISHER_PLAN §7's delivery-17
entry lists what to eyeball first — the cruiser's yaw, the door's hinge on the real GLB,
the bells' size, the column's opacity, the file's spacing, the three camera paths.

## ⛓ THE CHAIN REACTION — one arrival resolver, every board object fires on contact (2026-09-21, local delivery)
The user: "if I place a bomb and a couple turns later displace a unit or ground a flyer on it, it should
explode right then; if that knocks them into a tornado, the tornado should fling them immediately; if
they land in a debuff zone I placed two rounds ago they get the debuff on the spot — modular, a chain
reaction, a Rube Goldberg machine, predictable." ROOT CAUSE: the board's reactions were split by HOW
the body arrived — the walk (`finishMoveAt`) read bombs / traps / mines / goo / fire / water; the shove
(`_applyKnockbackHazard`, called by every slide / pull / push) read only the liquids and the hidden
traps; a grounded flyer, a teleport, a swap, a dash, a throw and a drag read NOTHING; debuff zones and
the tornado bit only at the END OF THE ROUND. NOW: battle.js **`resolveTileArrival(unit, { via,
fxDelayMs })`** (the block "THE CHAIN REACTION", right before `_applyKnockbackHazard`; on `window` and
`GAME`) is THE ONE ARRIVAL RESOLVER, in ONE fixed order — **A THE SKY** (an airborne body meets only a
super-gravity field → `forceGroundUnit` re-enters on the deck; else it glides over everything) · **B THE
GROUND** (`_chainGround`: water soaks, lava / deep water bite on a shove — a walk keeps the terrain's
end-of-turn rule —, a burning tile burns, goo coats) · **C THE PICKUPS** (pixie dust, debris) · **D THE
FUSES** (`_chainFuses`: an enemy BOMB detonates, a hidden TRAP springs, a deployed `detonateOnStep`
mine fires) · **E THE ZONES** (`_chainZones`: every enemy debuff zone the tile lies in applies its
statuses NOW — under the nameplate through `applyStatusPayload` —, once per zone per round
(`unit._zoneEntryStamps`, a plain id → round map; the end-of-round tick still refreshes); the friendly
smoke cloak re-reads) · **F THE VORTEX** (`_chainVortex`: an active tornado / hurricane whose tiles
hold the body shreds it and FLINGS it now — `applyBlowback` × `displaceTiles` from the eye with
`noChain`, then `playVortexFlingFx` (relayed) — once per storm per round (`unit._vortexStamps`; state.js
`processHomingWeather` writes the same stamp before its own pushes and chains its landing)) · **G THE
RUNE** (a warp rune teleports; the landing re-enters). Every step re-reads `unit.x / y` and bails once
the body died or another step moved it; a reaction that moves a body calls the resolver again at
depth + 1 (`CHAIN_RULES.maxDepth` 8 — "the chain reaction runs out"); a nested landing floats
`⛓ CHAIN ×n`; the top of the chain logs the count, runs ONE `checkWin`, one render. **THE CALLERS**:
`finishMoveAt` (`via: 'move'` — its inline bomb / trap / mine / goo / fire / water / pixie / smoke /
gravity blocks are GONE; `getPathPickupEvent` still STOPS a walk on a bomb / trap; the objectives —
Keys, the Nexus tick, wards — stay walk-only in `completeMoveAlongPath`, a shoved body never claims
them), `_applyKnockbackHazard(unit, opts)` = the resolver with `via: 'displaced'` (every slide / pull /
magnet / ice slide / flood site keeps calling it), `resolveForcedSlide`'s tail hands the tween as
`fxDelayMs` (a bomb's blast VFX waits for the slide to land the body — `detonateBomb(bomb, text,
{ fxDelayMs })`; state never waits), `forceGroundUnit` (`'grounded'`), the teleport (`'teleport'` /
`'self'`; a grounded body's z is the destination's surface now), the swap (both), the escape, the
dash (the landing + the knocked-aside occupant), the sky throw (the landing + the collision push, both
inside `_applyThrowLanding`), the slam / dive strikers, the grapple's reel-in, the charges, the carry,
`_tetherFollow` (`'dragged'`), the descent knock-aside, and state.js `applyBlowback` (`'blown'`, both
landings; `opts.noChain` for a caller mid-fling). RULES: (1) a new "body lands on a tile" site calls
`resolveTileArrival` — never re-read `state.bombs` / `state.traps` / `_deployedObjects` /
`_activeZones` / the weather at a landing; (2) a new board OBJECT = a step in the resolver (the order
is the contract); (3) a reaction that MOVES a body re-enters the resolver at its landing and stamps
itself per round when it can fire again (the zone's / the vortex's rule); (4) RULE #2: host-only engine
work, the stamps are plain data, the VFX it fires ride their own relays. NOT built: the AI's foresight
(ai.js scores a push by the landing's terrain only — it does not see the bomb / zone / vortex the
target lands in; `_chainZonesAt` / `_chainVortexAt` are the reads a forecast would use), a push
preview that marks the object under the landing tile, a walk that stops at a zone or a vortex en
route (only the LANDING tile reacts). `npm test` runs `chain-reaction.test.js` (the resolver in a vm:
bomb → blast → tornado → fling → zone; the stamps; the sky; the cap; the owner rule; every site
source-guarded). UNSEEN LIVE (RULE #1c): the blast timed to the slide's landing, the fling arc taking
over a rig mid-shove, the ⛓ float's stacking, the zone's status badge landing under the nameplate on
contact.

## THE NEW-RACE VFX PASS — police officer · jellyfish · cult leader · popstar get their own kit, and the battle shows it (2026-09-22, local delivery)
The user: "I can see VFX in the party builder but not during actual battle; even those are too generic." WHY (read off the
code): the 2026-09-21/22 batch shipped on FAMILY ALIASES (`Object.assign({}, SPELL_MAP['<other race>'])`) and five of the
twenty never drew a thing in a battle — the alias carried the wrong INTENT for the row's KIND (the Taser copied a deploy's
`aura`, a damage row fires `impact`; Bloom copied a buff's `aura`, an aoe row fires `aoe`; Lockdown and Stadium Show copied
Shockwave Clap's `beam` + `impact`, and `resolveTravel` routes an aoe wearing a beam key to the BEAM handler) — and four
KIND BRANCHES in battle.js never fired a mapping at all (encore fired nothing; the debuff branch fired only the generic
corruption aura; the charge's strike fired nothing; so Encore! / the Kool-Aid / Spotlight / Stage Dive were invisible on
the board). The forge's stage fires every mapped intent at once, which is why the builder showed more than the board.
**THE RULE PER KIND** (battle.js `resolveTravel` + the kind branches): damage r≤2 physical → strikeLeap → `impact` · damage
magic → `bolt` (+ `impact` on landing) · aoe → `aoe` (a def with `impactTileEffect` + `impactCenterEffect` + `aoeRadius`) ·
warCry / selfHeal / summonUnit / encore → `aura` · debuff / steal / possess / tackle → `impact` · teleport → `teleport`.
**AN AURA DEF'S LOOK IS ITS `impactCenterEffect`** — `_fireAura` spawns the pillar, the geometry and the per-tile / centre
bursts and NEVER a def's bare `layers` (the Harbinger job's `encore_aura` had worn bare layers since it was authored and
drew nothing; it is `{ aoeRadius: 0, impactCenterEffect: 'encore_center' }` now). A candle is a `fire-glow` sprite — a
floor-anchored `flame` layer summons the ray-marched VOLUMETRIC fire per tile. **THE BLOCK**: three-vfx-effects.js "THE
NEW-RACE VFX PASS" (right after the door agent's geometry registry): twenty bespoke recipes (`race<Police|Jelly|Cult|Pop>*`
+ the bolts `_bolt_taser` / `_bolt_sting` / `_bolt_mic`), and eighteen 3D SIGNATURES registered under the spell ids —
`_sigBatonSwing3D` (the swing + the badge strobe) · `_sigTaserWires3D` (two crackling wires from the hand) ·
`_sigSprayCone3D` (the can's cone over the 3×3) · `_sigCuffs3D` · `_sigLockdown3D` (barricades rise on the rim, POLICE LINE
tape between them, the strobe bar, the cold spot) · `_sigStingTendril3D` · `_sigJellyBloom3D` (bells on spirals) ·
`_sigNematocystNet3D` (threads drop and cinch) · `_sigImmortalCycle3D` (the bell collapses to a polyp and grows back) ·
`_sigSermon3D` (candles on the ring, the word in dark rings) · `_sigKoolAid3D` (the cup pours) · `_sigTithe3D` (the plate,
the coins) · `_sigIndoctrinate3D` (the hood comes down) · `_sigGathering3D` (a member steps out of a dark doorway) ·
`_sigMicDrop3D` (the mic falls and bounces, a sonic ring per contact) · `_sigEncore3D` (the spot, the notes, the confetti,
the word) · `_sigStageDive3D` (the crowd's hands pass the body along) · `_sigStadiumShow3D` (the rig rises over the 5×5,
the beams sweep, twelve pyro jets in sequence, confetti over all); Spotlight reuses `_sigSpotlight3D`. The registry runs
from fire()'s impact / aoe / aura intents (the caster rides `params.fromX / fromY` where the site gives it, `_sigCasterPos`
else) — RULE #2 by construction. **battle.js**: the encore branch fires `aura`; the debuff branch fires the row's own
`impact` when mapped (the generic aura is the fallback); `_runChargeToTargetSpell` fires `impact` on arrival (every tackle /
charge row with a recipe shows now — Sky Tackle too). **THE POPSTAR'S SHEET**: `Races/popstar/popstar_female.png` is her
single-file 2D sheet (`_SINGLE_FILE_RACES`, `RACE_PATH_RULES` folder `popstar`, `RACE_SPRITES`) and stands in for the
portrait (`RACE_PORTRAITS.popstar.female`) — the user's call, for now. `npm test` runs `new-race-vfx.test.js` — its SMOKE
loads the real VFX file on a stub THREE with fake timers, fires every intent of every row and pumps a virtual clock through
every signature's life (no tick error, particles spawned, every group off the scene); reuse that harness for any VFX pass.
UNSEEN LIVE (RULE #1c): every look — the scale of the barricades / the rig / the mic on the board, the wires' sag, the
cup's pour, the confetti's fall, the taser bolt in flight, the bells' pulse, the two colours of the strobe.

## THE ELEMENT BOX + THE ELEMENT PRESS + THE TYPED BOMB (2026-09-23, local delivery)
The user's four. **THE ELEMENT BOX**: ONE two-row read of a unit's elemental affinities wherever its stats
show — the six COMBAT elements' icons over the unit's REACTION to each (data.js `ELEM_REACTION_UI`: `–`
neutral · `!` weak (the press's green) · `▼` resist · `∅` immune · `♥` absorb · `?` unknown). data.js (the
block after `unitElementAffinity`): **`elemAffinityKnown(race, el, opts)`** is THE ONE READ of the knowledge
rule — a vessel on your roster (`isUnitOwned`), a seat of THE PARTY (`hqPartyRecordRaw`), roster scope 'all'
(Online / Practice / the range), the viewer's LOCAL ledger (localStorage `ew_elem_seen_v1`) or the MATCH's
synced **`state._elemSeen`** (`{ 'race|el': 1 }`; state.js literal; synced by default — the guest's box reads
the host's hits, RULE #2); `opts.own` / `opts.all` force it; dev `window.EW_ELEM_KNOW_ALL`. **`elemSeenMark
(race, el)`** is THE ONE WRITE (battle.js `applyDamageToUnit` files every combat-element hit on both ledgers
— a burn tick counts; `startMatch` resets the field, `finalizeMatch` folds it — `elemSeenFold`); `elemAffinityBox
(race, opts)` = the six-cell model (`{ el, tier | null, known, sym, color, tip }` — an unknown cell never
leaks its tier), **`elemAffinityBoxHtml(race, { own, seen, all, size: sm|md|lg, label })`** the innerHTML
form. Readers: hud.js `_hrlgElemBox` (under `_hrlgQuickStats` — the clicked unit's readout returns a
Fragment now), the INFO card (`.ins-affin` holds the box; the old pills are gone), the codex / shop dossier
(`_codexBuildElementAffinity`: the box + the KNOWN tiers' rows + "n of 6 unknown"), the forge's
`PbElementRing` (the box; the ring markup is the no-helper fallback), the pause menu's party sheet
(`.hq-pp-elem`, `own: true`). CSS: styles-base.css "THE ELEMENT BOX" (`.ew-elem-box` / `-row` / `-cell` /
`-el` / `-rx.<tier>`; sizes). A new stat surface = one `elemAffinityBoxHtml` / `elemAffinityBox` call — never
draw an affinity any other way. **THE ELEMENT PRESS** (ELEMENTAL_TYPES_PLAN decision #5 REVERSED): battle.js
`_pressOutcomeForHit` ADDS the TYPE tier (+1 / −1 / 0, the SPELL's own type vs the target — the caster's types
only ever add STAB; `_collectPressHit` reads `opts.spellType`, a typeless basic attack the attacker's) and the
ELEMENT tier (`elemPressTier`: weak +1 · resist −1 · immune / absorb −2), clamped to ±1: a super effective
element presses a neutral spell, an ineffective type under a super effective element is neutral (and vice
versa), an immune / absorbed element never presses whatever the type; `_collectPressHit` records `elemAff`
off `opts.spellElement`, the combo press reads `getSpellElement(combo)`. **THE TYPED BOMB**: `detonateBomb`
was `applyDamageToUnit` with no source and no type — no matchup ever applied. It is a TYPED BLAST now: the
bomb record files the row's `spellType` (Place Bomb = tech) + `spellElement`; the blast passes them with the
placer as `sourceUnit` (the credit, STAB, the press collector on a contact bomb) and **`opts.noAtkBonus`**
(a new applyDamageToUnit opt: the placer's live ATK bonuses never ride a placed object's blast). `npm test`
runs `elements-press.test.js`. Ship data.js to R2 AND Render (server.js reads it). UNSEEN LIVE (RULE #1c): the
box under the Horologe's stats at the identity column's width, the ? cells' read, the codex row, the forge's
STATS column, the tech callout on a bomb blast, the +2 AP off a fire spell on a yeti.

## THE SPELL DIRECTOR — every spell directed, one owner per shot (SPELL_DIRECTOR_PLAN.md, Phase 1) — 2026-09-23, local delivery
**`SPELL_DIRECTOR_PLAN.md` is THE doc for spell presentation from now on.**
It holds:
- the measured diagnosis;
- the fever-dream look bible;
- the architecture;
- phases 1–7: the director, the body, the fever, the dual techs, the
  capstones, the juice, the new clips;
- THE 30 ANIMATIONS the user will create, and how to export them so they
  drop into a `MAL3_Sniper.glb`.

Read it before touching a spell's camera, clip or VFX, and append to its §10
every session. `SPELL_CINEMATICS.md` stays the catalogue of the 87 bespoke
sequences.

**THE RULE: every cast is run by exactly ONE director** (battle.js
`_cinePlaySpellSequence`), whichever rig it takes:
- the offensive two-beat (`_playCineActionShot`);
- the SELF hero shot (`_playSelfCastHeroShot`, `rig: 'self'`, the aura pop at
  640 ms is the payoff frame);
- the SUPPORT gift shot (`_playSupportCineShot`, `rig: 'support'`).

Before this the self and support rigs never consulted the director table.
The families for every non-offensive kind, and ~20 bespoke sequences (Howl,
Trick Room, Chivalry, Wish Granted, Reassemble, Eject, Awakening…), could
never play. The families that did run cut twice, 0–30 ms after the stock
beat 2.

Resolution order:
1. `SPELL_DIRECTOR_ROWS[id].family` (a per-spell remap);
2. `CINE_SEQUENCES[id]` (bespoke);
3. `SPELL_FAMILY_DIRECTORS[CINE_FAMILY_BY_KIND[kind]]`.

EVERY kind maps to a family; the five new ones are `deploy`, `summon`,
`control`, `transform` and `world`. `SpellDirector.resolve(id)` is never
null, and `spell-director.test.js` walks all 519 spells.

**OWNERSHIP is two permissions:**
- `cineOwnShot(seq)` (explicit): the stock beats yield AND VFX retargets are
  blocked. It also clears a lazy claim's retarget permission.
- `_cineClaimShot(seq)` (THE LAZY CLAIM): made by `_cineBeatMove` /
  `_cineHardCut` when a director is directing (`_cineDirecting`, set by
  `_cineAt` beats and around a bespoke sequence's synchronous call). The
  stock beats yield; retargets are kept.
- A family director owns at t = 0 (`c.own()`) and calls `c.allowRetargets()`
  only where the hero part moves (strike · dash · sky · displace · multiHit
  · an aoe that knocks back).
- The stock beat 2 is a callable on every rig: `camera._cineStockHit = { seq,
  run }`. A director replays it with `c.stockHit()`. Its timer waits
  `CINE_CLAIM_GRACE_MS` (40) past the cut, so a director beat on the cut
  frame claims first.

**Rules for new directors:**
- schedule with `c.at(ms, fn, label)`: a beat past the shot's window is
  DROPPED (`keep` only for the descent clock);
- ONE hard cut per beat (the harness fails two within 50 ms);
- pass `c.raw(ms)` to a kit shot that wraps its own duration in `actionMs()`
  (cineGodShot / cineGlamCam / cineLowTile); `c.left(ms)` is scaled;
- a new camera helper goes through `_cineBeatMove` / `_cineHardCut`, never
  a bare `camera.moveTo`, or the lazy claim cannot see it.

**`SPELL_DIRECTOR_ROWS`** (data, battle.js) is the per-spell tuning surface:
`family`, `payoff` (a CINE_SHOTS name), `grade` / `gradeMs`, `insert
[text, kind, ms]`, `void` (a palette), `slow [scale, ms]`, `freeze`,
`flavourAt`. `anim` / `vfx` are reserved for Phases 2 / 3. The test checks
every field and every id.

**Readout:** `window.SpellDirector.log` (the last 40 casts: director, rig,
owned / claimed, the beats that fired; `@late` = dropped). Read it FIRST on
any "the camera did something weird" report.

**Kill-switch:** `window.EW_DISABLE_SPELL_DIRECTOR = true` restores the
pre-director layering exactly (`_cineApplyFamilyLegacy`).

**RULE #2:** `_spellFocusCamera` returns the resolved `spellId`, and
online.js's `spell-focus-cam` relay reads it off the result.

**Tooling:**
- `node check-spell-presentation.js [--json] [--list <bucket>]` — THE
  CENSUS: directors, the clip spread, VFX identity, bare capstones.
- `playtest_spellcam.js` — `LEGACY=1` (the A/B), `CAST_AT=x,y` (a self /
  ally cast), a `DIRECTOR` line, and it defaults to the Stadium Δ (Nuketown
  is retired).

**NOT touched:** the CHARGE rig (`animateDashActionCamera`), the finishers,
the Entropy Strike, the combos (Phase 4).

**UNSEEN LIVE (RULE #1c):** the family directors' look with real art (the
plan's §10 entry lists the edits).

## THE NEW CLIPS — MAL3, twenty cast verbs, travelling clips, the victim's reactions (SPELL_DIRECTOR_PLAN Phase 8) — 2026-09-25, local delivery

**The library.** mondo's 31 new Meshy clips (exported from the male sniper,
some named `mage_soell_cast_N` — the "spell" typo is the real file name) are
consolidated into `Assets/Models/MAL3_Sniper.glb` (2.0 MB, animation-only,
`node build_mal2.js <dir> MAL3_Sniper.glb MAL1_Sniper.glb`; the repo copy is
`rigged_animations/Assets_Models_MAL3_Sniper.glb`). It is library **index 4**
in sprites.js `EW_ANIM_LIB_URLS`. Every new slot is `defer: true` (baked one
per idle tick after the load bake), so a cast in the first seconds plays the
old fallback slot.

**Contact sheets, not file names.** `node anim-sheets.js --dir=<clips>
[--follow]` renders every clip as a frame strip plus the hips path
(`--follow` keeps a travelling body in frame). The findings (source seconds)
are in each UAL_SLOTS row's comment: e.g. `mage_soell_cast_2` spins, raises
both arms at 1.0 and drives both hands to the ground at 1.35 (castSkyward),
`Headache_Relief` holds the temples then releases at 2.85 (castPsychic),
`Skill_03` is a leaping spin into a pointing lunge (castCurse).

**The verbs** (sprites.js `SPELL_ANIM_VERBS`, chains in three-renderer.js
`_castChainFor`): roar, skyward, hurl, nova, rise, curse, psychic, smash,
sweep, jab, rally, slash, doubleSlash, roundhouse, plus the travel verbs
thrust, upSlash, leapSlash, leapPunch, flyKick. The old `call` / `push`
verbs lead with castSkyward / castShove now. The census's most-played clip
is 7 % of spells (the cap is 15 %).

**Travelling clips (`travel: true`).** Five clips move the body themselves:
Thrust_Slash and Charged_Upward_Slash lunge out and come home; Jumping_Punch
(4.1 hips-heights) and Rising_Flying_Kick (2.8) leap one way; Sword_Judgment
jumps in place and walks forward late. The bake pins them in the ground
plane (like pinXZ) and records the source hips' progress along the clip's
own main direction as a 0→1 curve (`_libTravelCurve`, kept on the ACTION as
`_ew_travel` because r128's clip.clone() drops userData). `back` = the
curve ends near 0 (a lunge).
- `ThreeAnim.clipTravel(unit, tx, ty, opts)` (`startClipTravelTween`) waits
  for the travel one-shot to start, then moves the unit group along the
  curve sampled from the action's own time — board distance, animator's
  timing. No clip within `waitMs` → a plain eased move. It ends on the
  unit's rest spot. `opts`: fromX/fromY/fromZ, toZ, stopShort, targetId,
  oneWay, waitMs, fallbackMs.
- `ThreeAnim.castTravels(unit, kind)` → `{back, slot}` or null: the slot a
  cast of that kind would play right now. battle.js `_castClipTravel(unit,
  spell)` adds the strike ms.
- battle.js: the **strikeLeap** travel handler rides a `back` clip instead
  of the board leap (stopShort 0.62, the hit on the launch = the strike
  frame); **leapStrike** rides a one-way clip onto its landing tile instead
  of the throw arc, the hit at max(launch, strikeMs); a **charge**
  (`_runChargeToTargetSpell`) with a one-way clip releases the clip on the
  chase cut (`_releaseCastSprite(unit, windup + strikeMs)`) and lands the
  hit on its strike frame; other charges sprint on RunFast (`charge: true`
  → the renderer's `runCharge` want).
- online.js relays `clip-travel` (primitives, fog-gated like
  `strike-leap`) and the `charge` flag on `displace-anim`.

**The victim.** applyDamageToUnit picks the flinch for an ordinary physical
hit: from range `hitShot` (Gunshot_Reaction), up close under 30 damage
`hitSlap` (Slap_Reaction). A heavy (crit / super effective / ≥ 40) physical
killing blow from an adjacent source sets `state._deathStyleById[id] =
'launch'` (a plain id→string map; it rides state-sync), and the death tween
plays `hitLaunch` (BeHit_FlyUp) instead of the knock-down. `dodge` is now
MAL3 Stand_Dodge (the UAL roll is the fallback).

**Unused from the batch:** Archery_Shot_2 (a static hold), Archery_Shot_3,
Dive_Down_and_Land (starts ~5 high: no spell drops from that height yet),
Kung_Fu_Punch (7 s and drifting), Climb_Up_Rope / Fast_Ladder_Climb (for the
HQ climb, not wired).

**mondo's mapping (sent after the upload; follow-up delivery
ENTROPY_WARS_NEW_CLIPS_2, token 20260925-new-clips-02-cors):** castSkyward is
now mage_soell_cast_6 (Summon_Skyward), castRise is Skill_01 (Power_Up_Flex,
the roar's clip too), mage_soell_cast_2 is castKinetic (Telekinesis_Throw:
new `kinetic` verb — kinetic hurls, gravity wells, black holes),
mage_soell_cast_4 is castDrain (Drain_Pull: new `drain` verb — the life
drains left `channel`), `earth` (walls, ramparts, fissures) plays the
Charged_Spell_Cast push (Earth_Raise), beams lead with MAL1 mage_soell_cast_3
(castMagic — Beam_Channel), `nova` lost its clip (castAOE), tree chops lead
with castSmash (Heavy_Hammer_Swing), and a LIGHTNING hit plays hitShot
(Gunshot_Reaction = Electrocuted). The CI red after the first upload: the
GLB landed at the repo root, not rigged_animations/ — anim-strike.test.js
now finds a library in either place and skips one that is absent.

**Two old bugs found in the live check (both fixed here):**
- The kept-rig rebuild (every entry is rebuilt after a walk / spell and
  reuses the cached rig) dropped `_ew_libBaked` / `_ew_def`, so
  `castStrikeMs` answered -1 after a unit's first action and every clip
  went back to starting at the launch — the Phase 1-7 strike-frame timing
  only held for a unit's first move. The flags now ride the rig record.
- `startDisplaceTween` used `ts` without declaring it: every vault (a
  charge's leap, a slide between levels, a tackle carrying a flyer) threw
  and the slide never played.

**Live check (playtest_clips.js, a paused Playwright clock stepped 50 ms
at a time):** Valkyrie Spear — Thrust_Slash binds, the body lunges to 0.62
short of the victim, the hit lands on clip time 0.65 (the strike frame),
the body walks home with no pop. Sky Tackle over 3 tiles — the flying kick
carries the body onto the landing tile and the hit lands on clip time 0.50,
the moment it arrives. Both curves are measured from the clip's first frame
(Thrust_Slash opens a step off its rest pose), and a one-way clip's curve
reaches 1 ON its strike frame (the kick connects at half its glide).

**Tests:** new-clips.test.js (slot table → bake → tween → battle → relay,
plus the curve maths); spell-body.test.js (a verb's fallbacks need SOME eager
slot now); anim-strike.test.js pins the MAL3 clip names and durations.

## THE 3D LINE's VFX + FRACTAL STITCH — 2026-09-25, local delivery (token 20260925-bugfix-02-cors)
battle.js fires `beam` with `fromZ` (caster level) + `tx/ty/tz` (the aimed body). three-vfx-effects.js
`_fireBeamMapped` turns them into world points (`_worldTorsoAtLevel(tx, ty, level)`: the renderer's own surface
for the unit AT that level, so a flyer over a grounded unit is its own body) and extrapolates caster → aim to the
last cell; `_spawnLaserBeam3D` takes `opts.startW / opts.endW`, the muzzle / terminus / lights (`_crBeamExtras`
`o.mz / o.iz`) follow, and a beam ending in the air drops its ground ring and burn groove. The generic damage
`beam` travel passes `fromZ/tz` too. **Fractal Stitch** = `EFFECTS.raceFractalStitch_beam` (`beamZigzag`) →
`_sigFractalStitch3D`: one thin lit laser segment per hop (caster → each victim's body in line order → the end),
95 ms apart, arcane palette, the last hop shakes; no backdrop. battle.js sends `beamPath` [{x, y, z}]; online.js
relays it with z. The special renderers (breath, tsunami, boomerang, gatling, sword wave, bow) are unchanged.

## THE LOOK — the per-spell animation pick (2026-09-26, Spell Library Phase 2, token 20260926-spell-library-03-cors)
Three row fields pick the caster's clip, read FIRST by sprites.js `classifySpellAnimKind` (skipped by
`opts.rulesOnly` / `opts.noPick`): `animVerb` (a `SPELL_ANIM_KINDS` entry = a `_castChainFor` kind; an unknown verb is
ignored), `animSlot` (a raw `UAL_SLOTS` slot; the kind string becomes `'slot:<slot>/<autoKind>'`), `animClip:
{ name, lib }` (an unwired library clip → `'slot:clip:<name>/<autoKind>'`). Only the KIND STRING travels
(`state._castAnimKind`), so three-renderer.js `_castChainFor` decodes `slot:` to `[slot, ...chain(autoKind)]` — an
unknown slot simply falls down the chain (`_maybeStartModelAnim` walks it). `'clip:<name>'` is a SYNTHETIC slot:
data.js `stampSpellSchema()` (boot + every editor apply) calls sprites.js `registerSpellAnimClips(defs)`, which
writes `{ clip, lib, defer: true }` into `_UAL_CLIPS` and every per-race `libClips` copy; the bake key ignores
`clip:` keys so a late registration never re-bakes a model — `_libBakeSlotNow(modelEntry, def, slot, cb)` bakes the
one slot on demand (the board's cast site warms it through `_castClipWarm` before the play; the viewer through
`EWCharViewer.playClip(name, lib)`), and `_libDeferCbs` listeners now stay alive after the deferred queue drains so
every live rig wires the late clip. `clip:` slots play once like casts. `animStrikeMs` overrides the strike lead
in battle.js (`_releaseCastSprite`'s hold and `_castClipTravel`) and the viewer's `_cvStrikeMs`. Dev reads:
`ThreeRenderer.devLibClips(cb)` (every library's raw clip list), `ThreeRenderer.castChainFor(kind)`,
`EWCharViewer.slotInfo(slot)` (clip · lib · ts · trim · strikeAt · strikeMs · playedMs · travel · baked),
`EWCharViewer.libClips(cb)`; sprites.js exports `UAL_SLOTS`, `SPELL_ANIM_KINDS`, `EW_ANIM_LIB_URLS`,
`spellAnimLibName(i)`. check-spell-presentation.js reads the pick through the same classifier (a `slot:` kind
leads with its slot; a `clip:X` slot reports clip X). Online: the pick is a def field on the caster's def and both
peers classify locally — nothing to relay. Test: spell-anim-pick.test.js.

## THE MASK on the board (2026-09-26, Spell Library Phase 2)
`aoeMask` (`[[dx,dy],…]`, ±3, fixed on the board) wins over every radius / shape field at the engine sites of
SPELL_LIBRARY_PLAN.md §6.1: battle.js `_spellMaskOf` / `_spellMaskTiles` / `_spellAoeReach` (above
`getSpellAoeArea`; the reach = the mask's Chebyshev bound, else the radius fields — rings, cameras, terrain deform
and the real-time converter size by it), `getSpellAoeArea` / `getCrossArea` first line (so doSpell aoe / cross, the
glow tiles, `_selfNovaHasTarget`, `findAoeCastCenterForTarget` — which now also runs the centre picker for a HOLLOW
mask —, `_findSelfNovaApproachTile` inherit it), `_spellGlowTiles` (a generic first branch, so bombs / zones /
cleanse / aoePull / delayed light the mask), `previewSpellRange`, `_focusPlatesForAction` / `_focusPlatesForImpact`,
cleanseArea, aoePull, aoeShield, zoneDebuff / zoneHeal (the zone stores `aoeMask`; `_zoneTiles` / `_zoneCovers`
serve the round tick, gravity, smoke concealment and the chain zones), terrainCreate `squareFlood`, teleport
`aoeOnArrival`, skySlam and leapStrike splash loops, delayed strikes (`_delayedSpells` carries `aoeMask`; state.js
`_detonateDelayedSpell` reads it), deployed objects and `_newBomb` (`aoeMask` on the object; `detonateDeployedObject`
/ `detonateBomb` read it). three-vfx-effects.js `_maskTileOffsets` overrides the tile offsets of `_fireAoeMapped`,
`_fireDescent` and `_fireAura` from `params.aoeMask` (battle passes it) or the def. ai.js `getSpellAoeAreaAI` /
`_crossFootprintAI` / `_aoeTilesAI` / `_aoeSplashTestAI`; hud.js `_hrlgSpellShape` (X, ring, diamond, round now draw
their true cells), the rack's ring aim, `crossArmHits`; party-builder.js `pbAoeTiles` and map.js `_hqAoeTilesHtml`
draw the mask; data.js `_mfEffectiveTargets` prices it by tile count, `describeSpell` names the shape ("in a ring
area"), `stampSpellSchema` stamps `_aoeBound`. Test: aoe-mask.test.js. Everything rides the state snapshot as plain
data — never a function or a unit object on a zone / delayed / deployed entry.

## THE FREE `spell` (2026-09-26 bugfix, token 20260926-bugfix-03-cors)
Phase 2's `animStrikeMs` read `spell` inside battle.js `_releaseCastSprite(unit, holdMs)`, which has no `spell`. Every 3D cast released by the camera's source-hold threw a ReferenceError inside `_execAction` / the AI's `safeAction`: the VFX played, no damage landed, the AP was refunded and the AI stalled. `triggerCastAnim` now stores the row's strike ms in `state._castAnimStrikeMs[unitId]` and the release reads that. Test: spell-anim-pick.test.js runs both functions in a sandbox. The same sweep (eslint no-undef over the game scripts) fixed `getSpellPower` (never existed) in the teleport arrival blast and ui.js's bare `_hlCellMap` on keyboard Enter.

## THE COMBAT CLARITY PASS (2026-10-01, token 20261001-clarity-01-cors)
mondo: range and damage tiles were the same red; Eject / Nimble Dodge showed no landing; Gravity Well's preview was wrong; damage estimates were "nowhere close".
- **One forecast.** battle.js `forecastSpellPlan(caster, spell, x, y, z, {castFrom})` reads a cast the way doSpell resolves it (same targets, raw damage at mid / min / max of the roll, same hit options, same movement) and returns `{ handled, hits:[{unit,dmg,min,max,lethal,blocked,heal,tags}], moves:[{unit,fromX,fromY,x,y,mode}], tiles, byId }`. Each hit goes through `forecastHitOnUnit`, which is applyDamageToUnit's early-outs + `_hitDamageMath(live=false)`: the math block was extracted out of applyDamageToUnit, and every side effect in it is gated on `live`. `forecastBasicAttack` is the doAttack roll. Bodies are moved for the read and put back. Kinds not in `_FORECAST_KINDS` return `handled:false` and the old estimators answer.
- **Shared pickers.** doSpell and the preview call the same functions: `spellPowerOf`, `escapeLandingTile`, `chargeLandingTile`, `rallyPullPlan`, `dashShovePlan`. `resolveForcedSlide({simulate:true})` now records `simSlams` (wall/unit crash damage) and the bowling-pin `chain`.
- **UI.** ui.js `forecastOnUnit` feeds `predictDamageToUnit`, `_estimateSpellDamage`, `getPreviewEffect`, and `getPendingDamagePreview`. `getPendingDamagePreview` now returns `all`, so every nameplate the cast reaches blinks. The armed intent badges are `_renderForecastBadges` (−dmg with min–max, LETHAL, IMMUNE/ABSORBS, SLAM/ANCHORED/GROUNDED). `drawForecastMoves(plan, caster, overlay)` draws one arrow, hologram and landing plate per moved body. It is used by the armed preview ('spellLanding'), the quick-menu hover ('actionPlanShove', cast from the move tile) and the move-then-cast approach ('spellApproachShove').
- **Fixes.** Gravity Well / aoePull: one step toward the AoE centre; the hud fallback used to pull 3 toward the caster. Escape now shows its landing. Dash lands ON the tile; it used to be shown beside the target. Line footprints use `lineSpellHeadingTo` + `lineBeamPlan`. The bomb blast is the mask or radius 1, not blastRadius. The line kinds' 8 lanes now paint as reach.
- **Palette** (`window.EW_PREVIEW`):
  - reach is an amber lattice (0xffa040, fill ~0.12);
  - hit is a crimson solid plate (0xff2a2a, fill ~0.78) with the new static `uInset` inner frame (shader dial, no motion);
  - the caster's own move is blue;
  - any other moved body is purple.
  Focus dim is 0.28 (was 0.4) while 'aoe' / 'actionPlanAoe' / 'spellApproachTarget' / 'telegraph' is up. 'attack enemy' candidates and the actionPlanRange / spellRangeElem / infoRange overlays dim too.

## THE FRAME GUARD — the action camera never loses a body (2026-10-05)
mondo: "the action cam completely misses the target" (Call of the Deep on a flyer; widespread: AoEs, flyers, casters and
targets at different heights, AoEs hitting units other than the clicked one). Root causes found:
- Inside the TPS cine rig (`camera._cineTps`) the pivot is `ground under camera._tpsSubject + camera._tpsHeadLift`
  (three-camera.js sync). **`elevZ` passed to `_cineBeatMove` / `_cineHardCut` is IGNORED there** — every "lean the focal
  toward the caster's height" in the action shots was dead code. Height in the rig = `_tpsHeadLift` (or `liftPx`).
- Many callers pass a bare `{x, y}` tile as the target (terrainCreate = Call of the Deep, zones, sky drops). `_unitElevZ`
  of a bare tile is the ground, so every beat framed the floor under a flyer.
- The AoE wide cut fitted frameTiles only (no heights, enemies only, and only when the caller passed them).
- Director primitives anchor at tiles with ground lifts (`cineLowTile` liftPx 0.4 tile, god shots, side dollies...).
The fix:
- **three-camera.js `_frameGuardSolve`**: while `camera._frameGuard` is set, after the beat's eye/look target is composed
  and before damping, it finds the smallest slide (screen right/up) + dolly back (bisection; all constraints linear) that
  puts every guarded point inside the letterbox (|ndc x| ≤ 0.86, |ndc y| ≤ 0.70), eye kept over the rig floor; a gaze
  that can't (looking up, floor-bound) is levelled to a gentle down-look first. Already-framed shots are untouched.
  `ThreeCamera.frameGuardState()` = what it did last frame.
- **battle.js `_cineArmFrameGuard`** (after `_cineHardCut`): phases — `cast` (the caster, chest→crown, until the cut),
  `travel` (nothing: bullet rides / sky watches keep their freedom), `hit` (every hit unit, shins→HP bar top, from
  max(cut, impact − 280 ms) to the shot end), `all` (tactical pan: caster + hits). Points are the RENDERED bodies
  (`ThreeRenderer.getUnitWorldPos`, new). Hit list = cast-commit forecast (`_cineNoteCast` now runs `forecastSpellPlan`
  at doSpell's commit, first shot of the cast only) + the shot's target/extraTargets/frameTiles + **every unit a
  damage/heal/status number pops on during the shot** (`_cineGuardNoteHit`, called from the floating-text layer).
  Armed in the offensive shot (both branches), support rig, self hero shot, dash cam and detonation cinematic.
  The stock pair reverse cut + OTS drift set `keepCaster`.
- `playOffensiveActionCamera` resolves a bare tile with a visible unit on it to that unit (before anything else).
- The AoE wide cut frames all hit units with their real heights (pivot `liftPx` at the group's vertical middle).
- The pair reverse cut leans the TPS pivot (not elevZ) toward the caster's height; `cineLowTile` rises to a raised body.
- Online: `opts.frameUnitIds` (written back by the host) rides the `offensive` camera event; the guest's live hits come
  off the relayed floating numbers. Probe: `_ewFrameGuard()` in the console.

## THE MOVING LAVA (2026-10-05)
mondo: "the lava is not moving like the water or the poison tiles are". Cause: `_buildFluidTopMat` gave water and the
tinted bogs the caustic web / glints / swell on the shared fluid clock, but lava only the two scrolling wave sheets (sheet 1
is lava.png scrolled over lava.png, barely visible). On WebGPU the sheet offsets were per-object uniforms, which a static
render bundle never refreshes, so lava in a bundled room stood still. Fix: lava gets its own world-space flow on the clock
(`_EW_LAVA_GLSL` + the `D.lava` branch of `_ewNodeFluid`: warped glowing channels, crust, pulse, emissive), and the node
twin scrolls every liquid's sheets from `U.ftime` × `_FLUID_DRIFT_3D` instead of the per-object offset uniform.
Covers map lava (tile boxes, HQ room sheets) and spell lava (the field skins).
- **THE LAVA FROM ITS OWN SHEET (2026-11-02, PR replacing the PR #108 flow).** mondo: "When did magma get this blobby
  noise layer on it? It looks more suited for a lava lamp. Try to make it look more realistic or more like it was before".
  The blobs were the PR #108 sin pattern (glowing channels + crust cells) drawn over lava.png; on Hell's lake sheet it was
  all you saw (pale peach cells). Now `_EW_LAVA_GLSL` / the `D.lava` branch of `_ewNodeFluid` draw lava.png ITSELF in
  world space (0.5 sheet per tile) twice: copy B turned 90° at 0.37 sheet/tile slides the other way on the fluid clock;
  colour = copy A × (0.22 + 0.85 × B's brightness) (dark crust where B is dark), heat = A × (0.35 + 0.9 × B), emissive
  orange from smoothstep(0.45, 0.95, heat) × 0.7. The UV wave sheets (incl. the white waves_1) no longer show on lava.
  The node-side sheet scroll on the clock (bundled rooms) is kept. No rule touched. Screens: /mnt/project-files/lava-look/.

## THE STANDING STONES + THE SHOT CLOCK (2026-10-07, mondo)
- Rampart (and every `monument` wall spell) lifts units: `placeSpellMonument(mon, { liftUnits: true })` (map.js) no
  longer refuses a tile with a unit on it; the piece stands and the unit rides up to its top (`unit:moved` emitted).
  Objective tiles take a piece too (mondo: "we can change the terrain on objectives"); solid props, `wall` tiles and
  existing monuments still refuse. `canPlaceSpellMonumentAt(kind, x, y, rot,
  liftUnits)` is the same check; battle.js `predictTerrainSpellChanges` uses it so the terrain ghost shows only the
  pieces the cast will really stand (the "preview said 4, got 3" report: a unit on the 4th tile was skipped).
- Field battles: `_fieldStrataBuild` reads a monument tile at its recorded floor (`state._monumentTiles`), so the
  invisible collision voxels no longer draw a raised block with cliff-faced sides under the stone. `_buildMonumentObj`
  stands the piece on the field cell's real top.
- The `cliff` terrain key draws rocks_5.png (sprites.js); cliff.png is unreferenced. mondo: removed everywhere.
- THE SHOT CLOCK (battle.js `_spellFocusLastShot`): a kind branch that only calls `_spellFocusCamera` (Prism Mirror,
  field bombs, runes…) finished at the 600 ms floor while the support shot + deploy director were still moving the
  camera; the soft reset's pull-back settle saw the camera busy and gave up, leaving the view parked low on the target
  tile. doSpell now holds finishAction until that shot's `totalMs`.
- Tree chop (doAttack's tree branch) costs 1 AP (`spendAP(unit, 1)`), no longer ends the turn. A choppable tree under
  the cursor glows (three-renderer.js THE TREE HOVER: emissive lift on that tree's own materials, restored on leave).
- THE EARTHWORK (later 2026-10-07, mondo: "go back to it just raising the terrain like a cube"): Rampart drops its
  `monument` (menhir) and raises the ground again (`terrainType: 'mountain'`, `terrainDeform` centerDelta 2). Units on
  the line ride up (applyTerrainDeform), objective tiles raise too (only `fieldCellFixed` refuses), the line length is
  still `_terrainSpellTileCount`. Field battles: `_fieldStrataBuild` faces a raised cell a spell repainted with its new
  terrain's sheet (`paintedSide`: Rampart = mountain stone, Snow Fort = ice), not the room bed. Walls of Camelot and
  Pyramid Protocol keep their brick / sandstone monument GLBs. The Rampart hit's rising spikes (`_capSpikes`) are now
  textured (`o.tex`, default rocks_1; Rampart passes mountain).

## THE ACTION PREVIEW MOTION (2026-10-13, token 20261013-actprev-01-cors)
mondo: "when i hover over jump towards or move towards, i wanna see the character preview actually walking to that
tile, it can be on a loop ... for a dash spell i wanna see the preview be an actual dash".
- three-renderer.js `showGhostUnit(..., { motion })`: the hologram PERFORMS the action on a loop instead of standing
  on the landing tile. `motion = { wps, kind, apexY, castSpell, attack, faceTo, afterTag }`; `wps` are the route
  arrow's tile waypoints (an `apex: true` waypoint makes `[a, apex, b]` one jump; a walk leg that climbs/drops more
  than 0.6 tile hops). Kinds: walk / fly / dash (runCharge) / leap (jump arc) / blink (cast, vanish, appear) /
  shove (hit clip, no turn). `castSpell` / `attack` play the board's own cast / attack chain on arrival.
- Model ghosts get their own AnimationMixer on the clone, fed the live unit's wired slot clips (`_ghostSlotClip`);
  the old bone-sync to the live idle is off for a motion ghost. Sprite ghosts slide on the same timeline.
- One shared loop clock (`_ghostMotionT0`, period = the longest ghost) keeps a cast's bodies in step; `afterTag`
  starts a body once that ghost has arrived (shoves wait on the caster). The ring + warning badge stay on the landing.
- Wired: battle.js move/jump/takeoff/move-towards hover, spell approach (walks then casts), approach shove, sky-throw
  landing; hud.js tile-menu Move Towards, chained Move Towards, move-then-cast/attack, shove guess; ui.js
  `drawForecastMoves` (plan.spell picks dash / leap / blink / shove) and `_showDisplaceGhost`. Viewer-local hover UI,
  nothing relayed (guest runs its own hover).

## THE SIGHT LINE + THE BODY FRAME (2026-10-14, token 20261014-sightline-01-cors)
mondo: spell shots sat "just low enough that i can see through the ground" (not underground) into the empty space under
the stage; and "units just not being centered framed for their spell animations, especially tall and short units".
- Cause 1: the TPS cine rig's only floor is a flat plane at the subject's footing. A low lens behind a caster put its
  sight line through raised columns (a step, a ledge, the platform at its back) or parked the eye inside one; the
  occlusion fade then ghosted the WHOLE column down to the board's base, so the frame looked through the ground.
- Fix (three-camera.js `_sightLineFloor`, cinematic TPS only, not Strike Mode): the eye cranes up until it sits
  `clear` over the solid ground under it AND the line to the subject's body (pivot ground + 0.6 × lift) clears the solid
  ground on the way (samples every ⅓ tile from 25 % out). Capped at 3.5 tiles of lift. A craned eye aims through the
  pivot; the frame guard inherits the raised floor and its slide is re-checked against the ground. Ground = battle.js
  `window._camSolidGroundPx` (first solid run from the base; bridges/ceilings/upper storeys over an air gap are not
  ground — the canopy cutaway owns those).
- three-renderer.js `_occHitFadeable`: a terrain column fades only when it rises past the subject's BODY CENTRE, not
  just its feet (a shin-high step stays solid ground instead of opening a hole to the void).
- Cause 2: every unit pivoted at its SHOULDER (0.8 × height) on a boom in tiles. Now `_cineTpsAnchor` pivots a unit at
  `CINE_BODY_LIFT` (0.58) × its height (faceCam passes `liftFrac` 0.92 for the head) and sets `camera._tpsSizeK`
  (`_cineSizeK` = height / tile, clamped 0.7–2.4); ThreeCamera multiplies the cine boom by it. Bare-tile and
  `liftPx` anchors keep K = 1.
- Only syntax-checked; not seen in game. Tunables: CINE_BODY_LIFT, the K clamp, SIGHT_MAX_LIFT_TILES.

## THE LOWEST LENS (2026-10-15, token 20261015-lowlens-01-cors)
mondo: Call of the Deep "goes low and i can see under the map, it does it at the very end". Measured with
playtest_spellcam.js (stadium, caster 6,7 → target 8,7): the capstone's pay beat (`cineLowTile` at the flooded tile,
pivot 0.4 tile, tilt 88) held the eye 0.5 tile over the floor looking level, half a tile UNDER the board's raised tops
(lowest eye vs board top −0.50 tiles), for the beat and the ~1 s hold after it. three-camera.js: a cine TPS eye never
sits lower than `CINE_MIN_EYE_TILES` (1.15) over its subject's ground, and THE SIGHT LINE also runs to every body the
frame guard holds (each pair's middle), not only the pivot. After: eye 1.15 tiles up, gaze 15° down, lowest eye +0.15
over the board top. (The probe needs today's three/addons served from npm copies: jsdelivr is blocked in the sandbox,
and its menu steps reach battle through window.applyPartyBuild + window.startMatch once ThreeRenderer loads.)

## THE SPLIT PANES (2026-10-16, token 20261016-splitpanes-01-cors)
mondo: "the entropy strike will show the same unit in the split screen instead of the different units on my team ... check
the combo attacks for the same bug". WebGPU only (`?ew_gpu=webgpu`); WebGL drew every pane right. Cause: THE RENDER
BUNDLES (W6). The battle room's holders are bundle groups, and a bundle replayed inside a split-screen pane drew another
pane's camera view: the strike's top quarters repeated the bottom ones, the combo's two halves showed the same caster.
Fix (three-renderer.js): `_ssRenderFrame` sets `renderer._ew_paneRender` while its panes draw, and `_ewBunSetup`'s
`_projectObject` draws bundle groups the classic way under it (as it already did for `_ew_sideRender`). Checked on real
WebGPU in the sandbox (stadium, krampus / nephilim / zombie / annunaki): before, combo = nephilim twice, strike = top
row copies bottom row; after, every pane frames its own unit; WebGL unchanged. Off (`?ew_bundles=0`) also fixes it.

## THE DEATH CLOSE-UP (2026-10-17)
mondo: "can we make the camera more closeup and centered on a unit when they die to see their death animation? and if
multiple units die like a double or triple kill then make it split screen like the combo attacks and entropy strikes."
- map.js `defeatUnit` → battle.js `playDeathCloseup(unit)` (after `ThreeAnim.death`). It opens the combo / Entropy Strike
  split rig (`ThreeSplitscreen.show(..., { owner: 'death', death: true })`) on the dying unit ~90 ms after the killing
  hit (so deaths of one hit open together). Every later death while the shot is up joins as its own pane (2 = halves,
  3 = thirds, 4 = quarters, max 4) with the combo pane chrome (`_ssqShowChrome`, muted: frame + name + race). One pane
  = no chrome, and the combat numbers stay up, projected through the pane camera (`_ssFloatCam`).
- The shot holds while any of its bodies still has a death tween (`ThreeAnim.isDying`, rigged = MODEL_DEATH_MS 1600
  on the warped clock), min 1.1 s, cap 4.5 s after the last death. `_waitForAnimationsThen` and the stall watchdog
  wait on `_deathCamLive()`, so the turn moves on after the body is down.
- Pane framing (`_ssRenderFrame`, `p.death`): eye 0.58→0.74 of the body height, aim 0.55→0.33 following the fall
  (launch deaths keep the aim and add 0.6 tile of room), plus a sight-line floor over every column between lens and body.
  A death pane keeps tracking after `dead` flips at 800 ms, until the body dissolves. The stand-off scales with the
  body height (0.6x-1.9x of a standard unit), so a gnome gets a tight shot and big winged bodies still fit.
- Graves / bone piles now wait for the death tween too (they used to pop in at 800 ms under a rigged body whose clip
  still had 800 ms to run). `ThreeSplitscreen.extend(ms)` re-arms the rig's self-kill each tick while the shot holds.
- Skipped: Strike real-time, no-visuals sims, camera off, a 2D cinematic up, during an execution (`_dcFinisherUntil`, the
  finisher IS the kill shot), and per unit when `_shouldCameraFollowUnit` says no (fog / concealment). A combo's own
  panes are waited on (≤1.5 s); a combo / Entropy Strike that takes the screen ends the death shot.
- Online: online.js wraps `playDeathCloseup` → relay `death-cam {unitId, style}`; the guest starts the death tween +
  slow-mo itself (it never ran defeatUnit, so before this its units just vanished) and runs the shot under its own fog.
- `startDeathTween` ignores a second call for a unit already falling. Kill switch: `window.EW_NO_DEATH_CAM = true`.

## THE DEATH HANDOFF (2026-10-18, token 20261018-deathglide-01-cors)
mondo: "after the death animation the camera should move from the dead body to the next position/action in one
continuous motion, not cut back abruptly to a wide shot". The close-up was a split-screen pane camera; hiding it showed
the battle camera wherever it had been parked (the attack's shot or the board view), a hard cut.
- battle.js `_dcEnd` hides the rig with `ThreeSplitscreen.hide({ handoff: { easeS, crane, pane: 0 } })` (`DC_HANDOFF`:
  1.1 s × actionMs, bow 0.12, lookLead 1.15, follow 0.22). three-renderer.js `_ssHandoff` seeds `ThreeCamera.seedPose`
  with pane 0's last eye, gaze and lens (new seed field `wy` = an absolute world eye height), so the first board frame is
  the close-up's last frame and THE SWOOP glides to whatever the battle camera is aiming at, read live (the next unit's
  turn pan, the rest of a spell). A lost shot (a combo / Entropy Strike took the screen) does not hand off.
- three-camera.js: crane `follow` (s) = the swoop lands on a damped copy of the ideal, so a target that snaps mid-glide
  bends the move instead of jerking it; THE LEVEL HORIZON: world up while a swoop runs (the tilt/yaw up vector rolled the
  seeded frame onto its side), the same vector once the gaze is the board's own.
- Viewer-local: the guest runs its own close-up from the `death-cam` relay, so it hands off the same way. Old cut:
  `window.EW_DEATH_CAM_CUT = true`.
- Sandbox check: the camera drawn each frame (ThreePost.render / renderPanes wrapped) had 0.00 tiles between the last pane
  frame and the first board frame, lens 32 tweening to 45, then a smooth pull-back to the next unit (seed stretched ×12 to
  see it at SwiftShader's ~1 fps).

## THE CLOSE-UP LOOK (2026-10-18, token 20261018-closelook-01-cors)
**12-04, HOW THE PANES ARE DRAWN CHANGED (the look did not):** two panes or more are drawn inside the chain's own scene pass
by the battle's own camera, and the zodiac wheel is five meshes. See rendering-loading-perf.md "THE PANES IN THE FRAME'S
OWN PASS + THE WHEEL IN SIX DRAWS" before touching `_ssRenderFrame`, `renderPanes` or `_initZodiacWheel`. A change to what
the chain reads under the panes (its depth is the far plane, as it was off the old picture's quad) changes their look.
mondo asked why the death close-up looked crisper. It was the render path: `_ssRenderFrame` drew every pane through
`ThreePost.renderDirect` (the scene and a bare tone map), so the close-ups had no models' pixelation, no tilt shift, dither,
colour depth, mood grade, grain, CRT, vignette, AA or AO. On the node renderer they were also tone-mapped where the battle
frame is not. mondo: "i want it to match the rest of the battle ... it would get confusing having the closeups use
different settings".
- three-post.js `renderPanes(list, aim, mainCam)`: ONE pane (death, key) = the battle camera borrows the pane pose
  (`_camBorrow`/`_camGiveBack`) and `render()` draws a normal battle frame (same pipelines, AO, render objects, no new
  node pipeline). SEVERAL panes = each pane draws into its rect of a full-size half-float atlas (stencil kept for the
  team outlines), and the chain runs once on a quad of it in front of the borrowed camera (`_paneMode.composite`: model
  mask drawn per pane rect, `_ew_sideRender` so the quad's scene isn't the frame). The node atlas quad has flipped uvs.
- DoF band snaps to the screen centre (each pane aims at its subject); four-up widens the band to reach both rows.
- The bare scissored draw is kept only when there is no chain (post off, perf lens post off, chain loading) or
  `window.EW_BARE_PANES = true`.
- Sandbox checked WebGL (pmndrs) and WebGPU (node chain, pipelines stayed 1) with 1, 2 and 4 panes.

## THE TURN HANDOFF (2026-10-18, token 20261018-deathpace-01-cors)
mondo: "there is a pause after a death, like the camera will just stay on my unit while nothing happens before moving on
to the next unit's turn ... the closeup death animation fights the normal spell animation ... other spells where it feels
like there is empty space at the end". Watched in real VS-CPU battles with a timing probe (every _waitForAnimationsThen
poll logged with the gate holding it): after a kill the turn sat on (1) the death close-up until the body had FULLY
dissolved + 160 ms, then (2) on the decor tails, spell particles still fading, hit flashes, damage numbers and the
dissolving body (hasActiveAnims counted _floatTweens / _hitFxTweens / _deathTweens), then (3) a 160 ms settle, then (4) a
second wait in _continueBlitzWithUnit that hit the same tails again. The revealed main camera (the spell's last beat, or
the caster's overhead restore when AP is left) just sat there through (2)-(4).
- three-renderer.js: `hasBlockingAnims()` (walks, displacement, jumps, strikes, clip travel, projectiles, tethers) and
  `hasDecorAnims()` (numbers, impact fx, death dissolve); `deathTweenProgress(uid)` / `ThreeAnim.deathProgress(uid)`
  (0..1, -1 = not dying). hasActiveAnims is unchanged for other callers.
- battle.js `_waitForAnimationsThen` + `GAME.boardBusy`: blocking things hold as before; decor (`_decorLive`: hit/heal
  flash, hasDecorAnims, non-zone particles) may hold only `DECOR_TAIL_MS` 250 more (`_decorTailHolds`, one shared clock
  so the second wait does not restart it), then keeps fading while the next turn starts / the menu returns. Right after a
  death close-up there is no decor tail and no 160 ms settle (the close-up ends on its own beat). boardBusy now also
  holds the menu during the close-up (`_deathCamLive`), since the death dissolve no longer does.
- Death close-up: holds until every body is DOWN (`_DC_DOWN_T` 0.72 of its death tween, a rigged body lands at ~0.55
  and then fades), min 1.1 s, cap 4.5 s, then a 100 ms beat (was full dissolve + 160 ms). The dissolve finishes on the
  board view.
- Sandbox note: SwiftShader draws ~2 fps here, so absolute times in the probe are inflated (the VFX clock clamps dt to
  50 ms, the anim clock to 250 ms; the probe served un-clamped copies). The gate ORDER is what proves it.

## THE BODY ON THE FLOOR + THE CLOSE-UP LENS + THE KEY CLOSE-UP (2026-10-18, token 20261018-closeups-01-cors)
mondo, after THE TURN HANDOFF: "now the game cuts too fast away from the death animation, i want to see them laying on the
ground at least for half a second. also how closeup the death camera is, is how all closeup the camera should be for all
spells that have a closeup. also want a similar camera closeup for the finding a key animation".
- Body on the floor (three-renderer.js startDeathTween): a rigged death lasts its own knock-down clip (the death or
  hitLaunch action's clip length at its wired timeScale, clamped 450-2200 ms; else 880 ms), then the body lies still
  MODEL_DEATH_LIE_MS 650, then dissolves over MODEL_DEATH_FADE_MS 650 (tw.fadeAtMs). `deathShotDone(uid)` /
  `ThreeAnim.deathShotDone` = the dissolve has started. battle.js `_dcStillFalling` holds the death close-up until that
  is true for every body (min 1.1 s, cap 4.5 s, then a 100 ms beat), so the shot cuts as the body starts to fade.
- Close-up lens (battle.js): `CLOSEUP_LENS` {fov 32, dist0 2.6, dist1 1.85 tiles} is the death close-up's lens; the dual
  tech panes, the Entropy Strike team panes and the executioner cut-in now use it too, with `bodyScale` (stand-off by
  body height, as the death pane). The main rig's close-up beats use `CINE_CLOSEUP_DIST_TILES` (~1.54 tiles: the lens's
  mid-dolly distance × tan(16°)/tan(22.5°), same body size on screen through the 45° main lens, still × _cineSizeK):
  CINE_FACE_DIST_TILES (cast beat, self-cast hero shot, give beat, brace beat, lowHero), CINE_HIT_DIST_TILES (victim
  beat; pair shots still fit both), cineFaceCam, cineGlamCam. Wide framings keep their numbers: the over-the-shoulder
  cast two-shot (CINE_OTS_CAST_DIST_TILES 2.8), the 'sky' cast (2.8 + 1.6), the multi-victim wide (CINE_HIT_WIDE_TILES
  3.2), the charge chase (3.2 + 0.8). The frame guard still widens any shot whose bodies would not fit.
- Key close-up (battle.js `_playKeyCloseup`, from playKeySecuredFx, so the guest gets it off the 'key-fx' relay under
  its own fog): one full-screen ThreeSplitscreen pane, owner 'key', the close-up lens, `key: true` framing (frame height
  max(body, 1.3 tiles) so the key hovering at 1.05 tiles is in shot, lens a touch low looking up), for 2.15 s (the key's
  rise + hold). Turn loop, boardBusy and the watchdog wait on `_keyCamLive()`; a death that lands meanwhile takes the
  screen (_dcOpen treats 'key' like its own). Kill switch `EW_NO_KEY_CAM`.

## THE BANE FORECAST (2026-10-17, token 20261017-baneproj-01-cors)
mondo: "banes need to have a damage projection just like spells". battle.js `forecastBanePlan(thrower, itemKey, target,
{ castFrom })` reads a thrown bane (and the Entropy Grenade, which rides the bane throw) the doItem way through
forecastHitOnUnit: baseDmg + baneDmg on a type match (no roll), magic, no mark bonus, the bane's own `typeEffect`; the
grenade's splash hits every other body in the blast (allies and the thrower too, own team with no source). Same plan shape
as forecastSpellPlan; `baneForecastSpell(itemKey)` is the stand-in spell (kind 'bane') the UI reads. ui.js forecastOnUnit
routes kind 'bane' to it, so the HP-bar slice (getPendingDamagePreview, armed + quick-menu hover), the hover HUD
(getPreviewEffect), the board badges + crimson plates (updateAoePreview → _updateBanePreview, `baneThrowTarget` = doItem's
column pick + reach) and the hud.js item target drum / enemy quick menu bane rows all show the real number. Badges judge
SUPER EFFECTIVE from the bane's type (h.superEff), never the thrower's. `window._ewBaneThrowUntil` holds the preview off
while a throw animates (host doItem + guest online.js wrapper). Browser-checked: Tech Bane and grenade previews matched
the real HP lost exactly.
## THE RISE (2026-10-17, mondo: "it feels like the wall just instantly snaps there. its supposed to rise out of the ground smoothly")
Cause: terrain spells (Rampart's `terrainDeform`, battle.js `applyTerrainDeform`) change the height in one step and the
next `rebuildTerrain` drew the new block at full height; there was no tween. Fix (three-renderer.js, render-side only, so
host and guest both see it from the height change itself; RULE #2 needs no relay): `_riseDetect` (start of
`rebuildTerrain`) compares each cell's height to the last build; cells that came up (in battle, at most max(24, a third
of the board), so map loads and big reshapes don't animate) get a rise record `{id, lv, t0, dur 650 ms}`, eased out. The
rising parts start sunk by their new levels and climb back: tile boards move each new tile mesh (`_ew_riseBaseY`, kept
out of the merged terrain while it moves) and `_deltaPatchBuild` rising patches; field arenas build `_fieldStrataBuild`
tops/faces and `_fieldSkinBuild` painted sheets of rising cells into their own groups (faces of static neighbours use the
old heights so nothing pokes up early). `_riseTick` (every frame) moves them; a unit standing on a rising cell rides up
(`unitSurfaceY` subtracts the sink; units mid-walk/jump/strike are left alone). Lowered cells snap as before. Checked in
the sandbox: Fairy Forest arena (WebGL + WebGPU) and Göbekli Tepe tile board (WebGL), unit riding the wall. Off:
`window.EW_NO_TERRAIN_RISE = true`; `window.EW_RISE_MS` sets the duration.

### THE NUMBER IS THE HERO (2026-10-17, mondo: tags covered the damage number; corner total easy to miss)
- three-renderer.js `_layoutFloatTexts` runs every frame on the showing pops (screen space). Numbers (`_buildFloatTextCanvas`
  isNumber → `c._ewHero`) are placed first, newest keeps its spot, older ones cascade up; word tags (WEAK!, HIGH GROUND!,
  BACKSTAB!, SUPER EFFECTIVE!, every `label` kind) are lifted until their ink clears every number in their column, always
  ABOVE it. Lifts snap up, ease down. Collision uses the ink box (`c._ewMarginX/Top/Bot`), not the padded canvas.
- Numbers never wait; tags wait `FLOAT_TAG_LEAD_MS` (110, warp clock, so they land after the hitstop releases the number)
  plus the per-tile stagger. Numbers ×1.12 on screen and live ×1.25; tags ×0.8 (levelup/laststd/nexus/achieve keep full size).
  Floor: number ink ≥ 6.5% of screen height, tags ≥ 2.7%, number ≤ 15% (`FLOAT_MIN_*` / `FLOAT_MAX_HERO_H`).
- battle.js `_hitReadDress3D`: the CRIT stamp sits on the number's top-right shoulder (it used to cover the last digit).
- Action-cam TOTAL DMG (battle.js `AC_TALLY_HOLD_MS` 1400 per hit, `AC_TALLY_LINGER_MS` 1400 (was 1700; turn clock stays hidden until it fades) after the bars leave via
  `.dmg-linger`; settle pulse `.land`). CSS: bigger figure on a dark plate, label above. online.js: the guest rolls its own
  corner total from relayed `-N` hit pops (data.hit / dmgAmt) and `+N` heal pops.

### THE TRUE STRIKE AREA (2026-10-18, mondo: "tsunami only shows a single line for its damage even though it does damage to more tiles than that, please fix it and any other spells like it")
- Cause: battle.js `lineBeamPlan` returned only the spine `cells`; every preview (ui.js getSpellAoeFootprint, the cast glow
  `_spellGlowTiles`, forecastSpellPlan `plan.tiles` → hud quick menu) painted those, while `_applyLineDamage` also sweeps the
  side lanes (`getLineSpellLaneOffsets`). Now `lineBeamPlan` also returns `laneCells` + `tiles` (spine + lanes, deduped) and
  every preview paints `tiles`. Affects Tsunami (3 wide), Empty the Clip (3), Plasma Cannon (2). Browser-checked in the Spell
  Lab: live showed row 4 only while the dummy on row 3 took 294; fixed shows all 3 rows.
- battle.js `spellStrikeTiles(unit, spell, tx, ty)` = the hit tiles of kinds whose area is neither the aim tile nor a plain
  shape, read with the doSpell branch's rules: barrage (combatDist reach: a radius-1 nova is the full 3×3, not a plus;
  wet-only novae only the wet tiles), a dash that hurts (path, or Giant Stride's dashSweep swath), leapStrike/skySlam
  shockwave (Seismic Leap), teleport aoeOnArrival (Void Rush). Used by the aim footprint, the glow and plan.tiles.
- ui.js showSelfCastAoePreview: self-centred aoePull (Crowd Surge / Round Up drew nothing) and zoneDebuff/zoneHeal/aoeShield
  (Exhaust Cloud, Iron Dome: squares, the wash drew a diamond) use the true footprint. Glow: bomb = 3×3 (detonateBomb).
- hud.js quick menu paints `plan.tiles` whenever the forecast hits more than one tile. Drive-By's afterShot victim gets a plate.
- **How to apply:** a new multi-tile hit rule in doSpell needs its tiles in spellStrikeTiles (or lineBeamPlan for beams).

## THE GAME HAS THE BOARD — no tile highlights while the game plays out (2026-10-18, battle.js + three-renderer.js)
mondo: "when the game is taking over and user input does nothing, i do not want the attack range highlights to show on
hover ... i dont want to see any tile highlights during a spell animation, except for the gold anticipation highlight, but
even that should be gone right as the spell actually hits, i shouldnt still be seeing it during a death animation".
- battle.js `isGamePlayingOut()`: action executing, walk, a unit the viewer does not control acting (CPU / online
  opponent / autoPlayers; skipped in simul, strike RT, lockstep), cinematic, death / key close-up, a dying unit.
- three-renderer.js `_syncTakeoverHighlights()` (renderFrame, after `_syncSelectedTileMarker`): while playing out (above,
  or a walk/strike/projectile/shove/jump tween, or a live action glow) every highlightGroup child hides except
  `_ew_overlay` actionGlow / zone / weather. While the hover is not the player's (that, camera auto-move, centre banner,
  `_hoverCursorSuppressed`) and until a real mouse move / wheel (`_hoverWaitMove` latch), the cursor, the selected-tile
  brackets, the `enemyRange` wash and the unit hover ring hide. Visibility only (`_ew_ctlHid`), nothing relayed.
- Action glow: no actor (caster) tile any more; `actionGlowBurst` ends the glow (80 ms fade, no white-hot flash, no
  afterglow); a burst with no live glow lights nothing.
- Browser-proved (headless VS-CPU, mouse parked on units, frame sampler on highlightGroup): main showed the hovered
  unit's ring + range wash during the CPU turn, and range tiles, AoE, cursor, white caster tile and the gold glow through
  the death close-up; after: zero stray highlights in CPU turn / move / killing spell, hover back after a real move.

## THE TARGET STAYS — whole-screen spell layers never hide the target (2026-10-18)
mondo: "for spells whose vfx change the whole screen like lump of coal there shouldnt ever be a time where the target
becomes invisible and i just see nothing at all on the screen. the target is the main priority for a damage spell
animation ... lump of coal doesnt even need one, its just supposed to be santa clause throwing a lump of coal".
- Cause (browser-proved): VoidStage's `.void-veil` was one solid sheet of the palette at opacity 1 for the bloom in
  (~0.5 s) and out (~0.5 s) — a flat black frame on abyss / shadow / hearth / starfield. And `cineVoidEnter` hid every
  scene child but unitGroup + lights: the spell itself (projectileGroup, hitFxGroup, floatTextGroup, the fxBatch
  particles, every three-vfx-effects group) and the `unitLights` group vanished for the whole void.
- Lump of Coal: its `_voidBeat('hearth')` sequence is gone (the strike family shoots it); sprites.js SPELL_ANIM_VERBS
  `throw` += raceLumpOfCoal (castThrow OverhandThrow — Santa's basic-attack throw). The `hearth` palette stays (unused).
- The veil is a quarter-res 2D `<canvas>` now (same gradient), with a soft hole cut around every actor's body
  (battle.js `_cineBodyHoles` ← three-renderer.js `ThreeRenderer.unitScreenBox(uid)` = body centre + drawn height in
  client px), redrawn every frame while up (`_veilRun`), so the face cam cutting in under it keeps the target clear.
- `cineVoidEnter` keeps: projectileGroup, hitFxGroup, floatTextGroup, _laserBeamGroup, `_ew_fxBatch`, `_ew_fxPool`
  (three-vfx.js sprite/world/quad/glob pools + the quarks root), anything stamped `_ew_vfxAt` in the last 6 s
  (three-vfx-effects.js `_vfxAdd(parent, obj)` wraps every `scene.add`; three-lightning.js bolts) and light-only
  subtrees (`_voidLightsOnly`). Older effects (a burning tile, a zone) still leave with the world.
- Whiteout grade + the kill pop (`.acam-flash.pop`): white AROUND the target — `_cineStampFocusHole()` writes
  `--cine-hole-x/-y/-rx/-ry` on #game-viewport (CSS radial gradient, clear core). `_sigScreenFlash` (three-vfx-effects)
  reads `window._cineFocusScreen()` the same way. Focus = the unit on the cast's aimed tile (`_cineCastCtx.tx/ty`), then
  the forecast hits, then the unit under `camera._tpsSubject` (the guest path); none → the frame centre.

## THE SIDE LANE + THE HOVER SINK — beam height (2026-10-20, token 20261020-beamh-01-cors)
mondo: Plasma Cannon from a caster on a raised block at a flyer about the same height fired "at like a high angle
pointed up ... it needs to take the heights of both the caster and the target into account". Cause: Plasma Cannon is
2 wide; a flyer in its SIDE lane left the spine tile empty, so `_worldTorsoAtLevel(tx, ty, tz)` fell back to the raw
level — the flyer's logic z, 0.65 of a tile over where the renderer draws it (`_flyVisualY` hover sink). Block 1 high,
flyer 2 over the ground one tile out: 45° up (browser probe), now 19° = caster torso → the flyer's drawn torso.
Fix: battle.js passes `ax/ay` (the aimed body's tile; online.js relays them) and `_fireBeamMapped` takes the aim
height from that body; `_worldTorsoAtLevel`'s no-body fallback applies the same hover sink (1.35 floor, −0.65) to a
level in the air. Covers every 3D-line beam (spine aims were already body-to-body) and Fractal Stitch's air end point.

## THE GORE — blood + four ways to die (2026-10-20)
mondo: "make it more realistic and brutal and over the top like a mortal kombat finisher. and when a character dies
there should be lots of blood. Is there more than one death animation that can be used to spice things up?"
- DEATH CLIPS: the five library GLBs hold four clips that end on the floor: MAL1 `Dead` (the old `death` slot),
  MAL3 `BeHit_FlyUp` (`hitLaunch`, already the heavy close-up kill), UAL2 `Hit_Knockback` (new slot `deathKnock`,
  flung flat on the back, ts 0.75) and UAL1 `Death01` (new slot `deathCollapse`, knees go, ts 1.3). Both new slots
  are `defer` (baked after load); an unbaked slot falls back to Dead. MAL3 `Gunshot_Reaction` / `Slap_Reaction` and
  MAL1 `Fall3` do not end down (or start in the air) — not deaths. The per-character Meshy `Knock_Down` spares only
  play on their own rig, so they stay unwired.
- The pick: battle.js lethal hit → `state._deathStyleById[id]` = 'launch' (physical, adjacent, heavy, as before),
  else random 'knock' / 'collapse' / 'dead' (ranged physical weights knock ×2). Rides state-sync + the death-cam
  relay. three-renderer.js `_deathSlotFor(entry, style)` maps it (the 'death' state, startDeathTween's land time).
  `_wireSlot` treats every slot starting with 'death' as one-shot.
- BLOOD (three-vfx-effects.js `fireBlood`, rewritten): battle.js passes `fromX/fromY` (attacker tile) + `unitId`.
  Exit spray thrown AWAY from the attacker (±43°), gouts, a little back-spatter at the attacker, mist, chunks on
  crits, a splat (+ directional `blood-spatter` marks on big hits) under the body. Every glob carries
  `floorAt/onLand` (three-vfx.js): it ends where it hits the floor (tileZ per tile, cached per effect; off-board
  never lands) and leaves a splat there sized by the drop — the floor keeps the spray pattern 9 s (kills 15 s),
  `opHold` keeps it full strength till the last quarter. Kill = the finisher: burst + gouts + dark gibs, a 4-wave
  geyser from the head, an ARTERIAL PUMP (16 beats × 150 ms, weakening) read off the dying rig's own neck bone
  (`ThreeRenderer.unitBoneWorld` → `ThreeVFX.worldToVfx`; no rig = the tile, the wound sinking), spatter thrown
  along the blow, and a pool spreading under the hips (`sizeEaseOut`) once the body is down. A lethal DoT tick
  gets the kill blood too (no aim). EW_PERF_LOW thins counts ×0.55.
- PERF: batched mode draws the globs through 4 InstancedMeshes (one per lumpy variant, `_globFlush` in
  `_batchFlush`, instanceColor + the aEwOp opacity hook, `_ewNode fxop` for WebGPU) — pool 256 (was 64 plain
  meshes = 64 draws). EW_NO_FX_BATCH keeps the old 64 meshes. Particle records = 512 + 256 (the stains live in the
  world pool); stains are `decor`: a full pool recycles them first.

## THE BLOOD WHERE THE HIT LANDS — throws (2026-11-10)
mondo: "used infernal hurl to throw someone but their blood splatter was on the tile they were originally on, not the
tile they got thrown to". battle.js `_applyThrowLanding` (kind `skyThrow`: Infernal Hurl, Abduction Beam, Rocket Toss,
Dragon Toss) pays the damage on the impact frame one line BEFORE it writes the body's new tile, and applyDamageToUnit
fired the blood at `target.x/y` = the grab tile. Now the two throw hits (plain landing + the collision) pass
`bloodAt: { x, y }` (the landing) and applyDamageToUnit's two `_vfxBlood` calls use it. Display only; the damage maths
still runs from the old tile as before. Online: fireBlood is relayed with its tile, so the guest gets the landing too.
Audit of the rest of forced movement: resolveForcedSlide writes the tile before its slam damage; pushes / tackles hit
first and then slide (blood where it was hit); Sky Drop lands on its own tile; Trapdoor hits, then drops the body
through; the storm fling does no hit of its own. Proof /mnt/project-files/throw-blood-20261110/ (tools/throw.js).

## THE FALL FROM THE AIR — midair deaths (2026-10-22)
mondo: "if a unit dies in the air their blood splat stays floating in the air, please fix. Consider a separate death
animation and blood for units that die in the air since they would have to fall to the ground too". Display only: no
fall damage, no rule, no sound.
- The floating splat: three-vfx-effects.js fireBlood put every floor mark (the splat under the body, the spatter, the
  kill's pool) at `unitSurfaceZ`, the BODY's height: a flyer's / Levitating unit's hover, a climber on the face. That
  also floated the marks of every plain hit on a flyer. Now the wound stays at the body and the floor marks go on the
  floor: `unitGroundZ` (ThreeRenderer.unitGroundY = the surface the unit would stand on if set down, the floor of its
  own air pocket); a mark that lands on another tile uses that tile's floor (the stainer's floorAt). The no-rig pump
  sinks to the floor, not the hover.
- The fall: three-renderer.js `_deathFallArm` (from startDeathTween, or the first frame no walk / jump / throw / strike
  / clip-travel tween carries the body) compares the body's drawn height with the floor under it; more than 0.15 tile
  up = an AIR DEATH (`tw.fall`): the `fall` slot (MAL1 Fall3, the flail the knock-offs play) while gravity drops it
  (ease-in, AIR_DEATH.g 8.5 tiles/s², 320-1100 ms; a climber slides off the face to its tile centre), then on the floor
  the crumple `deathCollapse` (UAL1 Death01, the knees go; Dead while that slot is unbaked) whatever style battle.js
  picked, then the usual lie + dissolve. The tween's fadeAtMs / durationMs move by the drop, so the death close-up
  (which follows the group) rides the fall down and holds until the body has lain on the floor. Sprite units drop the
  same way, then flash and shrink where they landed.
- The blood where it lands: on touchdown the renderer calls ThreeVFXEffects.fireBloodLand(uid, x, groundY, z): a
  splash thrown low all round (heavier along the blow), the impact splat, spatter flung out from it, and the kill's
  pool spreading under the hips 450 ms later. fireBlood's own pool skips an air death (`ThreeRenderer.deathFallOf`).
  The landing splash only follows real kill blood (`_bloodKillAt`, set by the killing_blow fireBlood), so whatever
  gates the gore gates it too.
- Online: nothing new is relayed. The guest's own renderer runs the death tween (death-cam relay / state-sync), sees
  the same body height over the same floor and drops it the same way; its landing splash follows its fog-gated
  fireBlood replay. Kill switch: window.EW_NO_AIR_DEATH (the old in-place death; the floor-mark fix stays).

## THE GRAVES HOLD STILL (2026-10-21, token 20261021-graves-01-cors)
mondo: "gravestones and the bone stack dont show consistently or will disappear and then reappear within the same turn".
Display only; who gets a grave, where, and what raises/loots it are unchanged.
- Cause 1, the fog gate: graves were deployables keyed to their tile with no owner, so `_applyFogVisibility` showed them
  only while the tile sat in live vision. Vision is LOS over the whole board and is recomputed every time a unit moves,
  the blitz turn passes (a Blind/Jammed unit's solo vision), or the intro's all-tiles view ends, so graves blinked in and
  out. With the fog grid hidden (Video setting) there is no fog box to explain it. Repro (SwiftShader, Proving Grounds
  VS CPU, fog on): an enemy bone pile went shown -> hidden -> shown inside round 1; after the fix it shows once and stays.
  Now: your OWN fallen carry `_ew_depOwner` (always shown, like your own deployables); enemy remains carry
  `_ew_graveKey` ('<viewer>|<id>|<x>,<y>') and stay shown once that viewer's fog pass has seen the tile (`_graveSeen`,
  renderer-local, nothing synced; pruned in `rebuildDeployables` when the grave is gone: respawn, raised, new match).
  An enemy that dies out of sight still leaves no visible pile until you see the tile.
- Cause 2, the bone GLBs: a pile built before femur/ulna/skull streamed in is an empty marker (NO STAND-INS), and the
  load only flipped `_objectsDirty`, which rebuilds objects, never deployables, so the pile stayed empty until some other
  deployable changed. The load callback now clears `_lastDeployableSerial`, and `_buildBonePile3D` asks for all three
  files up front (a skull already cached by the unholy-wastes horizon skull used to skip the femur/ulna requests).
- The deployable serial also hashes `_dyingX/_dyingY` (the tile the grave is built on) and the grave/bones look per
  viewer (a hot-seat viewer swap now rebuilds it).
- Online: the guest runs its own fog pass, so its memory is its own; no relay or state field needed.

## THE WALL SPELLS' TILE COUNT (2026-10-21, mondo: "The combat log reading 0 tiles converted is a bug i already brought up about the ice queen ... find it, it is clearly a bug that exists")
- The hands-on playtest logged `Homosapien uses Pyramid Protocol! Converted 0 tiles to mountain.` while the blocks went
  up. Cause: battle.js terrainCreate, a `monument` row (Pyramid Protocol, Walls of Camelot) returns from
  `_paintSpellTile` before painting, so `convertedTiles` is always empty and the cast line (which still read
  `convertedTiles.length` for monuments after PR #385) always said 0. Reproduced in a browser on Mount Shasta Arena.
- Fix: for a monument row the cast line is written by the placer block, after `placeSpellMonument`, and counts the
  footprint tiles a piece of this wall's kind stands on (a recast on a standing wall still says 3, like ice recast to
  ice since PR #385). Ground spells (Flash Freeze, Permafrost, floods) keep the PR #385 count. Log order: the cast line
  now comes after the fire / reaction lines for a wall spell, right before the "🪨 N pieces of wall stand" line.
- Flash Freeze swept again in the browser (Mount Shasta, Haunted, North Pole arenas: fresh tiles, recasts, water,
  cliffs, three ways of passing the aim height): every count matched the board. Its 10-20 zero was the already-ice
  case PR #385 fixed.

## THE G-O SIGNATURES (2026-10-23, mondo: "think of each race as its own JRPG or Dark Souls boss" — the VFX pass on PR #433's families)
- Every race spell from Gargoyle to Overlord (ids `go*`) plus the four moved into race families (Fee Fi Fo Fum
  `raceTitanStep`, Atomic Breath, Labyrinth Roar, Excalibur Strike) has its own look: one block in three-vfx-effects.js,
  "THE G-O SIGNATURES", above THE SHEET WARM. All procedural (MeshBasic / Sprite / Line materials, the canvas glow + text
  sheets, the particle sheet), so both renderers draw it; no new art, no sound, no full-screen layer (the only flashes are
  `_sigScreenFlash`, which leaves the hole round the target). Spell rules untouched: the SPELL_MAP rows only pick tracers.
- How each look is reached (read off a real cast per kind):
  - `_GO_SIG[id]` — drawn on the staging `burst` beat (`_fireStage` → `_goStage`), which every kind fires at the real
    impact. The caster tile comes from the windup beat (`_goCast`), so a teleport / charge still aims from where it began.
  - `_GO_LAND[id]` — ranged spells with a bolt row (`_go_bolt_<id>`, `goBolt: true`, `boltGeometry`): the look draws where
    the bolt lands (`_goLandFn` in `_spell3DGeometry`), so random-target extra shots (Things That Go Bump, The Whole House
    Shakes, Stack Overflow, Every Eye at Once) each get one. A spell in both tables draws once per tile: `_goClaim` lets the
    first of burst / bolt own the tile for 3 s.
  - `_GO_THROWN[id]` — the bolt carries a real object (hatchet, atlatl spear, devil's coal, the gauntlet, the Noisy
    Cricket's gun + blast, the gem spray, the ghost's flying furniture, the eye-stalk eyes): `_goBolt`, hooked in
    `_fireBoltMapped` after High Noon. Skipped on `hideGunRig` and when the caster's tile is fogged.
  - `_GO_BEAM[id]` — line spells, hooked in `_fireBeamMapped` before the boomerang/breath branches: Rainspout, Tripod Sweep
    and Antimagic Gaze return 'own' (the look replaces the laser); Atomic Breath's hook charges the kaiju's dorsal plates
    and falls through to its breath cone.
  - aoe kinds get a `_go_aoe_<id>` row (a faint themed tile wash) in place of the generic aoe() burst; One Shot, One Kill
    keeps its bullet sprite and draws on its impact; Labyrinth Roar's aura geometry is now the maze floor + nostril steam
    + its old sonic rings. Excalibur Strike keeps `_sigExcalibur3D` (already Arthur's own sword).
- Fog (RULE #2): online.js relays fire(), and the guest's own fire() draws every look. A caster the viewer can't see is
  never drawn from: `_goCasterFor` falls back to the target's own tile (no direction or position leaks); thrown objects
  don't fly out of a fogged tile. online.js now relays `hideGunRig` too, so the guest also skips the gun / bow /
  thrown prop on a shot the host fog-clamped (Codex review on PR #445).
- Probe: `node --check`, then all 85 spells cast back to back in Chromium (SwiftShader) with no `[VFX] G-O` / `[SIG3D]`
  errors; before/after stills on WebGL in /mnt/project-files/g-o-vfx/. Real WebGPU (`?ew_gpu=webgpu`) booted and cast
  12 of them with no VFX errors, but headless SwiftShader WebGPU draws a black canvas (same on main), so the WebGPU
  renderer's stills were taken on its WebGL2 backend (`?ew_gpu=webgl2`, same node materials).
- Follow-up (same day, coordinator: redo the spells that went off camera): 27 spells had only had their beats fired in
  the first stills run. Seven were the probe's fault (the range-2 spells were aimed 3 tiles out; Grotesque Dive and Out
  of the Loch need the caster above the target, the existing leap rule), and 20 came after the gnome's Lawn Ornament
  left the caster in Stoneform. Reshot with the units staged on screen (leaps from the stadium's raised 0-1 columns).
- Solid props are no longer flat cut-outs: `_goM` marks its material `goSolid`, and `_goAdd` bakes a fixed light into
  vertex colours (`_goBake`: top lit, sides and underside darker). Still MeshBasic, so both renderers draw it the same.
- Underfoot's sole is now a hairy foot (an extruded footprint, five toes, a furred shin) and it fades to see-through
  160 ms after it lands, so the hit and the numbers under it show. Giant's Hand has a rounded palm, capsule fingers and
  a wrist; Clay Crush's slabs are rounded clay; Emet's plates are clay coils; Tissue Sample's probe and vial and the
  Cordyceps stalks are bigger so they read at board zoom.
- Real WebGPU does run here (team memory sandbox-webgpu): with the Vulkan / SwiftShader adapter flags and the
  `createView` swizzle strip it drew the whole battle with no device loss. Ten of the reshot spells have before/after
  stills on it in /mnt/project-files/g-o-vfx/webgpu-real/; that run is what showed Giant's Hand's wrist as a log end,
  so the forearm now runs up and back out of shot.

## THE A-F SIGNATURE VFX PASS (2026-10-23, mondo: "are we good to go ahead and start on the vfx pass?")
- Scope: the 66 A-F race signature spells (`sig*`, PR #432) and the 11 PR #423 spells (`race*`: Open Vein, Arterial
  Spray, Conduction, Thornlash, Overgrowth, Crosswind, Eye of the Storm, Mudslide, Tailwind, Far Sight, Rustle).
  Visuals only, no data.js row changed. G-O (`go*`) and P-Z (`pz*`) had their own threads on the same file.
- Where: three-vfx-effects.js, one block after `_crTagShards();` (search "THE A-F SIGNATURE VFX PASS"): the `_AF`
  palette, `_af*` helpers + canvas textures, an EFFECTS recipe for every row (tile / center / bolt / burst), the
  SPELL_MAP rows, a `_af*3D` piece per spell and one `Object.assign(_spell3DGeometry, …)` registry at the end.
- Which hook each kind fires (read off a browser probe of all 77 casts): damage → bolt + impact; physical r≤2,
  chargeToTarget, tackle, debuff → impact; aoe/cross → aoe (_fireAoeMapped already runs the piece with (tx, ty, aoeRadius): do NOT also set `geom3D: true`, fire() would build it twice);
  warCry/buff/self barrage/zoneDebuff → aura (its look = impactCenterEffect, piece gets (tx, ty, aoeRadius));
  line/linePush → beam; damage via a bolt def → the piece runs on arrival only with `boltGeometry: true` (no impact intent follows a bolt; the six-gun has its own `_bolt_af_bullet`); a chain hop def with `sigChainGeom` runs it on the first body (Twisted Wish), and a chain with nobody to jump to calls `<id>:solo` from battle.js; lifeDrain → drainHop + impact; terrainCreate → bolt + impact (do NOT map `wall`); pull → pull.
- Two new doors in three-vfx-effects.js: fire('pull') runs the registry like impact; a beam def with `sigLine` runs
  the piece with (fromX, fromY, hitTiles, params) before the laser, and `sigLineOwns` makes it the whole travel (the
  piece lands the per-tile recipe itself — Forged Thunderbolt, Crosswind, Mudslide).
- Kinds that fired nothing get visual-only doors in battle.js through `_sigVfxGeom(key, x, y, r, extra)` →
  fireGeometry (relayed by online.js, fog-gated on the guest): `<id>:swap` (Fireman's Carry, Infernal Waltz),
  `<id>:throw` (Fifty Times), `<id>:deploy` OWNER ONLY (Jack-in-the-Box, Hologram: a trap / decoy must not give itself
  away), `<id>:detonate` (detonateDeployedObject), `<id>:mark` OWNER ONLY (Orbital Strike, Extinction Event at cast)
  and `<id>:view` (Far Sight, falls back to the tarot card). A delayed row's end-of-round blast runs its plain id
  (state.js gives 1100 ms of arming before it lands). Pull now passes fromX/fromY; Rustle joins the lasso tether regex.
- Multi-hit rows (Six-Shooter, Thousand Stings, Piledriver, Organ, Engulf, Last Dance, Devour, Interrogation,
  Overrun) build their big piece once per cast (`_afOnce`), the small recipe on every hit.
- Fog: `_afFogHides` (same test as the G-O block): a caster the viewer can't see is never drawn at or from — `_afCaster`
  aims from the west of the target instead, caster-side pieces (six-gun, lure stalk, grapple steam, Last Light, the
  circlet, the tether radio rings, the love-ray laser) skip, owned lines land only their visible tile recipes, a swap
  skips a fogged spot, Soul Harvest's souls just rise.
- Nothing full-screen; big sprites stay additive and modest so the caster, target, hit and number read.
- Checked: all 77 cast in a browser sweep (no errors); 35 pieces shot close-up on WebGL, the WebGPU renderer's WebGL2
  backend and (12) real WebGPU; sheets in /mnt/project-files/signature-vfx-af/. The sandbox draws ~1 frame a second, so
  a `_sigRun` piece (opacity ramps from 0) gets one or two ticks before it ends: shoot with the clock slowed (a probe-only
  copy dividing `performance.now() - t0` by 10-20) and frame it with `playOffensiveActionCamera(caster, target)`.

## THE P-Z SIGNATURE VFX — each P-Z race's own spells get their own look (2026-10-23, mondo: "are we good to go ahead and start on the vfx pass?" after PR #429's families)
- three-vfx-effects.js, block after END THE CAPSTONES ("THE P-Z SIGNATURE VFX"). Every `pz*` row plus Heat Vision
  (raceLaserBeam, the superhero's since PR #429) has its own EFFECTS recipe and a 3D signature in `_PZ_SIGS`.
  Visuals only: no data.js row, rule, range, status or timing changed.
- THE HOOK, in fire() right after the def lookup: a def with `pzSig` runs `_PZ_SIGS[pzSig](params, spellId, intent,
  def)`; `pzOwn: true` returns after it (the signature owns the bolt / line travel: the coal, the vial, the pencil, the
  darts, the record, the trunk, the tendrils, the eye beams). `pzOwnTether` on a pull def: battle.js asks
  `ThreeVFXEffects.ownsPullTether(id)` and skips the rope / vine tether (the tongue, the field lines, the voice draw the
  line and follow the dragged body via ThreeRenderer.getUnitWorldPos). Quickdraw = geometry key `pzQuickdraw:dash`.
  Justice Is Served keeps the bullet bolt + revolver rig (`_SIG_GUN_FOR`) and adds the gavel (not owned).
- Per race: seraphim (live coal + tongs, six-winged seraph over three fire pillars), succubus (rose drain tube, the
  heart that breaks), skeleton (vertebra spines, the clock that strikes twelve + waltzing skulls), shadow entity (the
  hat man behind the victim, shadow people in the corner), reptilian (forked tongue, the mask peels off), skinwalker
  (whisper line + hex sigil, antlered skull + the peeled-off outline), siren (drowned ship's wheel, breaker on a reef),
  robot (horseshoe magnet + field lines, hydraulic hazard plates), swordfighter (hairline cut that opens red, 26 cuts
  in the air), shaman (hide drum + smoke spiral, robed elders that sweep in), telepath (TV-snow head, rings + vein
  sphere that bursts), priest (vial + gold cross, sign of the cross + light shaft + feathers), police (searchlights,
  light bar, laser dots, chalk ring; slam + cuffs + crack), popstar (ring of press cameras, gold record + equalizer),
  sharkman (jaws in a blood cloud, fin circling then two bites), sidekick (comic "!" burst + floor chevrons, comic
  hit bursts), tree person (roots into the soil, a whole tree falling down the lane), sheriff (WANTED poster nailed in
  the air + gold crosshair, gavel), starfish (tube feet, a five-armed starfish that curls and squeezes), professor
  (paper with a red X torn in two, a spear-size pencil + flying exam sheets), wizard (counter-sigil shatters the rune
  disc, curving arcane darts), superhero (a small sun that flares, twin heat-vision beams + scorch), yeti (blizzard
  rings + ice crystals, snow drift burst + icicles), santa (snow globe dome that frosts and breaks, chimney that
  blows apart in soot), symbiote (three writhing tendrils, goo strands + white eyes), valkraye (golden chain ring,
  Bifröst road + sweeping wings), watcher (the eye that opens + gold rays to seen enemies, the eye + light lance).
- Fog / RULE #2: everything rides fire() / fireGeometry() (relayed). Caster-side props (tongs, magnet, drum, mask,
  slit eyes, the Watcher's eye, the hero's sun, the sidekick's burst, the roots, the yeti's rings) draw only when the
  viewer sees the caster's tile (`_pzSeen` → window._isTileVisibleToViewer); the Watcher's rays only reach enemies the
  viewer can see. Basic materials only (MeshBasic / Sprite / LineBasic) so WebGPU draws the same.
- Big multi-hit signatures run once per cast (`_pzOnce`); per-hit pieces count hits (`_pzCount`).
- Screenshots: the cloud browser renders about 1 frame a second, so real-time shots miss every effect; the shots were
  taken on Playwright's fake clock (page.clock.install + fastForward per frame). Before/after on WebGL and WebGPU in
  /mnt/project-files/pz-vfx/.

## THE 2026-10-25 BATCH SIGNATURE VFX (chef, eagleman, flesheater, mime, mummy, swamp monster, undead)
The 21 signature spells of the seven races added 10-25 (PR #504 mm*/sm*/ud*, PR #505 nr*) each got their own look.
Visuals only, no rule changes, no new art (canvas textures + R2 terrain sprites). Code: three-vfx-effects.js block
"THE 2026-10-25 BATCH SIGNATURE VFX" right after the P-Z block, same hook (`pzSig` / `pzOwn` / `_pzDef`), helpers `_nb*`.
- Routes (which intent fires, probed in the browser): melee / physical r<=2 damage + debuffs = impact; magic r2/r3 damage
  = bolt (Flambé, Linen Bind, Embalm are pzOwn: the sig flies the bolt and spawns its own land); lifeDrain = impact +
  drainHop (Gnash, Eaten Alive); AoE = aoe (Curse of the Tomb, Swamp Gas, Death Rattle); single heal = aura on the ally
  (Taste Test, from battle.js _executeAllySpellAnimation).
- Stoop Dive (chargeToTarget) is mapped BOTH ways: the charge-first path (_runChargeToTargetSpell) fires impact, a cast
  from an adjacent tile fires bolt. Both are pzOwn.
- The impact intent arrives with the damage number, so melee pieces (pan, talons, jaws, punch, mud hand, claw) hit
  within ~100 ms of it. Marks/jaws/gloves offset toward the lens (`_nbCamDir`) so the body's depth doesn't hide them.
  Caster-side props (Flambé match, Eagle Eye glint) gate on `_pzSeen` (fog). No screen flashes anywhere.
- Proof: Spell Lab ✦ CAST for 20 spells; Taste Test can't be cast in the Lab (no ally), proved in a VS CPU match healing
  a hurt ally. Capture rig froze performance.now() at set delays after the intent. Stills: /mnt/project-files/new-races-vfx/.

## THE NATURE PASS (2026-10-25, mondo: "Can we make badass impressive vfx for nature spells like vines and stuff?")
Real vines, roots, thorns, leaves and flowers for the Nature Magic + Agriculture plant spells, plus the two new Nature
Magic rows (Vine Whip, Wrath of the Wild — rules in champions-combat.md "THE NATURE PASS"). Code: three-vfx-effects.js
block "THE NATURE PASS" just before THE SHEET WARM, helpers `_nv*`, same hook as the P-Z / 10-25 passes (`pzSig`).
- THE KIT: `_nvVine(parent, pts, o)` = a tapered TubeGeometry (`_nvTube` narrows each ring toward the tip) that grows along
  its curve with setDrawRange; thorns (cones) and leaves (canvas leaf planes) pop out as the growth passes them; optional
  sap-glow tip. `grow(k0, k1)` shows the stretch k0..k1 (k1 falling = pulls back from the tip, k0 rising = from the base).
  Roots wear R2 terrain/wood.png (`_nvBarkMat`), vines a canvas skin; light baked into vertex colours (`_nvBake`).
  Canvases: vine skin, leech skin, leaf, flower (pink / white / gold), druid sigil, torn-ground rupture.
- Routes (probed in the Spell Lab): Vine Whip = `pull` (pzOwnTether: it draws the line, battle.js skips the rope; the coil
  rides the dragged body via `_pzTrack(uid)`). Thornlash / Wrath / Leech Seed / Healing Seed = `bolt` (pzOwn). A pzOwn bolt
  skips _fireBoltMapped, which is what lands a bolt spell's impact recipe, so `_nvLand` lands the impact def (layers + its
  pzSig) at flyMs. Overgrowth / Entangling Roots / Bumper Crop = `aoe` (tiles from `_nvAoeTiles` = _buildTileOffsets +
  the cast's mask). Rejuvenation = `aura` on the caster (self-cast). Into the Green = `teleport` (pzOwn).
- Wrath of the Wild: the roots rise during the bolt's flight and crash at flyMs+50, so the crash lands with the number.
  If an impact ever fires without the bolt, `nvWrathHit` grows the roots itself (crash 300 ms late).
- THE TARGET STAYS: big roots/arches stand round or BEHIND the body (the side away from the lens, `_nbCamDir`; Wrath's
  roots between lens and body come down at the feet, thinner); coils are thin; no screen flash.
- Fog / RULE #2: everything rides fire() (relayed). Caster-end pieces gate on `_pzSeen`: Vine Whip's hand (a fogged
  caster's vine comes out of the ground at the sight line), Thornlash's racing brambles and Wrath's fissures (per tile),
  Into the Green's two thickets, Rejuvenation's runs to allies.
- Generic nature: `_THEME_MAP.nature` (leaf / vine-green) — nature had borrowed poison's bubbles. Staging got a `nature`
  archetype + grade (green, leaf motes, `noOrb: true` = no expanding orb shell on heavy nature hits; the roots are the hit).
  Without the archetype the staging fell through to the spellType (anomaly = pink dome).
- Old looks replaced: Thornlash's A-F brambles (`_afThornlash3D`, registry entry deleted), Overgrowth's A-F tile recipe,
  Into the Green's borrowed raceEject. Healing Seed keeps its heal aura recipe (+ a sapling), Leech Seed keeps its p3 impact
  recipe + capture cine (+ purple creepers that latch on). Trunk Throw and Herbal Remedy keep their own looks.
- Proof: Spell Lab ✦ CAST per spell, the capture rig freezes performance.now() at set delays after the intent.
  Stills: /mnt/project-files/nature-vfx/.
## THE EARTH PASS (2026-10-25, mondo: "can you do a similar thread on each element, giving them a consistent look or making them easily identifiable and making sure there's a nice amount of spells for each")
Every spell tagged earth (data.js `element: 'earth'`, 37 + Rockslide) shares one language. Code: three-vfx-effects.js block
"THE EARTH PASS" just before THE NATURE PASS, helpers `_ea*` (it borrows the nature kit's `_nvVine` / `_nvBake` / `_nvLeaves`).
- THE HOOK: `_fireStage` is wrapped (`_eaFireStage0`) so the windup / burst beats every spell kind fires run `_eaStage` after
  the stock beat — no SPELL_MAP row needed, the guest gets it off the relayed fire(). `_stageArchetype` is wrapped too: every
  earth spell stages as the new `earth` archetype (ochre, rock-debris motes, heavyLand dust skirt, noOrb) except dash /
  leapStrike / charge (kinetic slash stays) and the support kinds (gold aura stays). An explicit SPELL_STAGE_MAP / vfxArchetype
  override still wins; Calcify's override now says earth. `_THEME_MAP.earth` / `_ELEMENT_THEME.earth` = the generic fallback.
- THE TELL (windup, caster tile, only if the viewer sees it): amber fault lines open under the feet (`_eaCrackAt`, canvas
  `ea-crack` dark + `ea-crack-core` over-bright glow); a ranged spell lifts 4-7 rocks_5 stones round the knees (the ones
  between the lens and the caster hang low) that fly at the target on the release; a body spell (range <= 1, self-centred,
  dash kinds, self casts) kicks pebbles up instead.
- THE MARK (burst, `_eaMark`): fault lines on every struck tile (the windup's footprint tiles), stone spikes BEHIND the body
  (`_nbCamDir`, leaning out), stone shards, dust, a warm light; weight scales it (spikes 3/5/6/8, a shock ring on heavy+).
  No spikes when the spell's own look breaks the floor (`_EA_OWN`, the capstones' `_CAP_SIGS`) or it pushes / pulls the body;
  support kinds get the tell only.
- Stone: rocks_5 lifted with a colour over 1 (`[2.35, 2.0, 1.62]`, MeshBasic multiplies it into the dark sheet) = warm ochre
  grey; sand spells (id/name has sand / tomb) wear desert.png. Light baked into vertex colours (WebGPU draws the same).
- Own looks (`_EA_SIG`, burst): Tremor Stomp + Timber Stomp (a ring of stones heaves out from the caster), Ground Slam (two
  rings + a crater), Fissure (a molten seam races down the tiles, slabs slide into the gap the spell cuts, embers + lava light),
  Sandstone Tomb (sand swirl + five sandstone slabs: three tall behind, two low at the front corners), Quicksand (turning sand
  whirlpool, rings and grains drawn in), Petrify (three rings of grey spikes grow up the legs to the waist, then break),
  Rockslide (`_EA_CHARGE` raises a cliff behind the victim on the windup — `_eaCliff` holds until the burst calls crash();
  boulders tumble round the body, bounce, roll off). Earthen Grasp = `pull` `eaGrasp_pull` (pzOwnTether, battle.js skips the
  rope): five stone fingers ride the dragged body (`_pzTrack(uid)`), a ridge of stones heaves up behind it, the caster's fault
  line runs out to it. Timber Stomp borrows Tremor Stomp's tile dust row. Everything else keeps its own look + the language.
- Kill-switch: `window.EW_DISABLE_EARTH_PASS = true`.
- Proof: Spell Lab, the harness clock frozen at set delays after CAST. Stills: /mnt/project-files/earth-vfx/.



## THE ICE PASS (2026-10-25, mondo: "do a similar thread on each element, giving them a consistent look or making them easily identifiable and making sure there's a nice amount of spells for each")
Every ice-element spell now reads as ICE at a glance: a six-armed frost sigil on the ground, faceted crystal clusters that
grow and shatter, frost ferns, white glints and ice shards. Two new Ice Magic rows (Hailstorm, Glacier Break; rules in
champions-combat.md "THE ICE PASS"). Code: three-vfx-effects.js block "THE ICE PASS" right after END THE NATURE PASS,
helpers `_iv*`, same `pzSig` hook as the P-Z / nature passes.
- THE KIT: `_ivCrystalGeo` = a lathe crystal, flat facets (non-indexed), light baked into vertex colours (`_ivBake`), white
  additive edge lines + an additive back-face halo so the ice reads bright on any map; skin = R2 terrain/ice.png.
  `_ivRing` = a ring of crystals with lens-aware heights (crystals on the camera side stay short, `_nbCamDir`) so the
  victim stays visible. `_ivShards` = flat-shaded tetra shards with gravity + one bounce. `_ivDecal` = sigil / frost /
  crack canvases laid on the tile (renderOrder 160/161, above the team ground ring). `_ivMist`, `_ivGlints`.
- Signatures (8): Ice Spear (a real ice lance flies; ankle-grip crystals + frost on hit; the old iceSpear travel removed
  for it), Shatter (crystal shell round the target blows out at 210 ms), Flash Freeze + Permafrost (on their `wall`
  intent: crystals erupt per frozen tile, staggered like the tile conversion), Summon Blizzard (sigil + snow column),
  Diamond Dust (falling diamonds over the cross-diamond tiles), Hailstorm (hail crystals drop on every tile of the 3×3),
  Glacier Break (a crack races from the caster to the target, then great spikes tear up ROUND the body and shatter;
  impact is deduped so the bolt and impact never double it).
- THE ICE STAMP: every other ice spell (Frozen Punch, Freeze Breath, Absolute Zero, Snowball Volley, Grave Chill, Cold
  Spot, White Christmas, Blizzard Present, Avalanche Strike, Sleigh Dash, Ice Slide…) keeps its own look and gets the stamp
  on the staging `burst` beat: sigil + frost + a ring of 4+rank crystals that shatter (`_ivStamp`, rank = spell weight).
- Staging: the `ice` archetype now has `noOrb: true`, `glyph: false`, `iceSigil: true` — the windup draws the frost sigil
  and a growing gem toward the target (`_ivWindup`) instead of the glass orb, and the target telegraph drops its orb on ice.
  Non-physical ice rows whose kind fell to the rig/mind archetype are pinned to `ice` in SPELL_STAGE_MAP.
- Fog / RULE #2: all of it rides fire() intents (bolt / impact / wall / aoe / burst / windup), so the guest sees it.
  Glacier Break's racing crack is fog-gated per tile (`_pzSeen`).
- No screen flash, no full-screen layer: crystals stand round or behind the body, never over the number.
- Proof: Spell Lab ✦ CAST, capture rig freezes performance.now() + setTimeout at set delays after `burst`.
  Stills: /mnt/project-files/ice-vfx/ (ice_pass_overview.jpg). Console clean over every ice spell.

## THE FIRE PASS (2026-10-25, mondo: "do a similar thread on each element, giving them a consistent look or making them easily identifiable")
One fire look everywhere, plus signatures for the Fire Magic family and its two new rows (Flamethrower, Inferno — rules in
champions-combat.md "THE FIRE PASS"). Code: three-vfx-effects.js block "THE FIRE PASS" right after END THE NATURE PASS,
helpers `_fp*`, hooked from `_fireStage` (`_fpStage`) + the `pzSig` hook.
- THE FIRE MARK (`_fpMark`, on the staging BURST beat): every fire-element damage spell (`element: 'fire'`, `type: 'damage'`,
  any family / kind) scorches each tile it hits (char decal + glowing cracks + firelight), licks flame tongues up round the
  body (camera-facing additive planes, depth-tested; TALL on the side away from the lens, short in front, so body + number
  read), a second lower wave as the first blows out, embers and smoke. The tiles are the windup's footprint (`params.tiles`,
  cached by glowKey) — a line / aoe burns every tile it covers; a self-centred blast skips the caster's tile. One `_sigRun`
  per mark (the signature cap is 20), density drops past 3 / 9 tiles, 25 tiles max.
- THE CAST (`_fpWindup`, windup beat): fire-element MAGIC casts light a ring of small flames round the caster's feet and a
  fire gathering in the hand toward the target, embers drawn in. Physical fire (arrows, cannon, punches) skips it.
- The `fire` staging archetype is `noOrb` now: no glass orb on a fire cast / heavy hit; a heavy+ fire-archetype magic hit
  throws a ring of flame out across the ground instead (`bloom`; fire-named spells with no element get only that ring).
- Palette: kaiju atomic fire (raceAtomicBreath, goNuclearPulse) wears the same shapes in BLUE (`_FP_ATOMIC`). Skipped
  (`_FP_SKIP`): Lump of Coal (mondo: just Santa throwing coal), Morning Star (vfxElement light). Delayed artillery (Nuclear
  Option, Fire for Effect, Extinction Event) has no burst beat at cast, so it keeps its own landing.
- Signatures: Fireball = `bolt` pzOwn (a roiling ball: white heart, halo, six flame tongues streaming back, flame + smoke
  tail; `_fpBurst` at flyMs). Combust = `bolt` pzOwn (a heat thread, then `_fpCombust` at flyMs: a fire circle under the
  feet and a pillar of tall tongues at the back, embers fountaining off the top). Wall of Fire = the old wall recipe +
  pzSig `fpWallOfFire` (a 3D curtain ignites tile by tile along the wall, parts round a body standing in it, sits a little
  behind it from the lens). Flamethrower = `beam` pzOwn (a cone of crossed flame planes down the line from the hand + a
  stream of swelling fire blobs, smoke off the end). Inferno = `aoe` pzOwn (the fire circle burns out to the blast edge, a
  ring of fire races out, a firestorm spirals round the caster in a clear middle). Meteor keeps its rock + gets the mark.
- Fog / RULE #2: everything rides fire() / the staging beats (relayed; `tiles` is on the relay list); every mark tile and
  every caster-side piece gates on `_pzSeen`. No screen flash.
- Proof: Spell Lab ✦ CAST, capture rig freezes performance.now() at set delays after an intent. Stills: /mnt/project-files/fire-vfx/.
- THE GRASS FIRE (2026-10-26, mondo: "the flames that were added for the fire elemental vfx pass, like on wall of fire, they
  look worse than the flames that are already in the game like for grass tiles being on fire ... use that fire throughout
  fire spells"): the canvas flame tongues (`_fpFlameTex` / `_fpTongue`) are GONE. Every flame in the pass is now the
  burning-tile fire itself: the ray-marched volume `state.burningTiles` burns with (`_flameVolumeMat`, shared by
  `_buildFlameVolume`; `_fpVolMesh` / `_fpVol` / `_fpVolSet` build + drive one inside a signature's frame group, ignite /
  rage / squash out like `_tickFlameBursts`). The mark = one volume behind the body from the lens + a low one in front;
  the cast ring = 7 small volumes; Fireball = one volume tipped back along the flight; Combust = a tall volume pillar
  behind + a low one in front; Flamethrower = 4 volumes laid along the jet axis; Inferno = a ring of small volumes racing
  out + 6 volumes turning round the caster; the heavy-hit ring = 8-14 small volumes. Wall of Fire drops its curtain: the
  old wall recipe already stands the burning-tile volume on every wall tile (`_spawnEffect` -> `spawnFlameBurst3D`); the
  pass keeps only the embers. Atomic fire stays blue: the flame shader got `uBlue` (red/blue swap; GLSL + the WebGPU TSL
  twin), 0 on every burning tile. Everything else in the pass (char, cracks, sigils, embers, smoke, bursts) unchanged.
  FLAMETHROWER REVERTED (same day, mondo: "from the screenshots the flamethrower looked better before"): its jet is the
  PR #514 cone of canvas tongues again (`_fpFlameTex` + `_fpTongueGeo` kept for it alone); its hit tiles still get the
  grass-fire mark like every fire hit.

## THE PSYCHIC PASS (2026-10-25, mondo: "the nature spells look great now, can you do a similar thread on each element, giving them a consistent look or making them easily identifiable")
One look for every psychic spell (data.js element 'psychic', or vfxElement 'psychic' on a row with no element — 66 rows).
Code: three-vfx-effects.js block "THE PSYCHIC PASS", right after the TELEPATH P-Z signatures; helpers `_ps*`.
- THE SHARED LANGUAGE: the wind-up beat opens THE THIRD EYE over the caster's head (eye sprite with a black pupil,
  normal blend; brainwave rings ripple off the head; motes pulled into the eye; shuts at holdMs). Where the spell lands,
  THE MIND RINGS: three brainwave rings close round the head (hostile) or rise off it (a buff / shield / heal kind on an
  ally) and a small eye blinks over it. An aoe lays THE MIND SIGIL (eye in the triangle) first, rings on each body in it
  (enemies of the caster for a hostile cast, its allies for a buff). Utility rows with no damage (doors, teleports,
  Far Sight) get the eye only.
- HOOKS (no shared line touched): `fire`, `_stageArchetype` and `_beamColorFor` are closure bindings reassigned in the
  block (the export at the bottom reads `fire` after it runs). The rings key off the first LANDING intent (impact, bolt
  at flyMs, beam hitTiles, aoe/descent, pull with uid, chain, aura); the staging `burst` is only the fallback for a row
  that fired none (Psychosis's burst came ~1 s after its impact, so burst can't be the clock). One ring set per tile per
  700 ms. `_PS_OWN` = rows whose own signature draws the rings.
- COLOUR: `_THEME_MAP.psychic` / `_ELEMENT_THEME.psychic` (was 'anomaly'), `_BEAM_COLORS.psychic` wins over the row's
  spellType (alien rows had green beams), staging archetypes `psychic` / `psychicAid` (buff grammar) / `psychicHex`
  (debuff grammar), all `noOrb` (no glass orb on heavy hits), grades to match. A row with another vfxElement (Ascension
  Day = light), a vfxArchetype, a non-mind SPELL_STAGE_MAP archetype, or a heal stage keeps its own.
- SIGNATURES (Psychic Abilities family): Kinetic Hurl (bolt, pzOwn: rings race out, THE GRIP — three gyre rings — rides
  the thrown body, crash ring where it stops); Telekinetic Slam (pull, pzOwnTether: a beam out of the third eye, rings
  reel along it, grip + slam; battle.js skips the rope); Psychic Beam (beam, layered: `_psLance` pink lance + rings + mind
  rings on every body hit); Migraine (bolt, pzOwn: rings clamp the head, light cracks, three throbs, snap open); Mind
  Shatter (bolt, pzOwn: sigil, a great eye over the 3×3, the old `_sigMindShatter3D` cage on the centre, a glass shell that
  bursts into shards on every other enemy in it); Telepathic Link (aura, pzOwn: a thread from the third eye to each ally's
  head, an eye + rising rings on each); Mind Blank (new row; bolt, pzOwn: rings close, the eye goes white and shuts, a flat
  line, the rings hush out). pzOwn bolts land their impact recipe through the nature pass's `_nvLand`.
- Untouched looks (they get the shared eye + rings on top): every race signature (pz / sig / go / nr / door rows),
  Psychosis's brain, Psychic Barrier's dome, Far Sight's view.
- Proof: Spell Lab, the capture rig freezes performance.now() at set delays after an intent. Telepathic Link's threads
  were drawn by firing its aura with the dummy counted on the caster's side for one call (the Lab has no ally).
  Stills: /mnt/project-files/psychic-vfx/.

## THE METAL PASS (2026-10-25, mondo: "the nature spells look great now, can you do a similar thread on each element, giving them a consistent look or making them easily identifiable")
Metal rides 72 rows over 40-odd races (guns, blades, chains, hooks, machines), each with its own look already, so metal's
identity is a STAMP every metal cast wears on top of its own look. Code: three-vfx-effects.js block "THE METAL PASS" just
before THE NATURE PASS, helpers `_mtl*`. No rule or data change; no new rows (the spread was already healthy: 21 T1,
11 T2, 22 T3, 15 T4, setups and finishers on every tier).
- THE COG (`_mtlCog`): the ⚙ of the element badge, a brushed-steel gear (canvas, normal blend) + a lit rim (additive) on
  the ground that RATCHETS a tooth at a time. Small under the caster for the windup, under the target at the burst
  (as wide as an aoe's reach, `_mtlAoeR`). renderOrder 162/163 so it reads over the capstone sigil disc.
- THE HIT (`_mtlHit`, ONE signature run per hit, the 20-run cap counts runs): grinder sparks as real 3D streaks
  (additive rods along their velocity, stretched by speed, spawned on the lens side of the body, skip once off the floor),
  steel shards (R2 metal.png triangular plates, heavy+ only) that tumble, land and spark, and a small chrome glint star on
  the body's edge. Pool sprites were too small to read in stills, which is why the sparks are meshes.
- Hooks: `_fireStage` → `_mtlStage` (windup cog, burst stamp; a non-hostile cast — glowHostile 0 — gets cog + glint only);
  fire() impact intent → `_mtlSpit`; the bolt landing in the bolt tick → `_mtlSpit` (bolts never fire an impact intent),
  so every bullet / knife / hatchet that lands spits sparks. Throttled per tile (110 ms).
- Generic metal: `_THEME_MAP.metal`, `_ELEMENT_THEME.metal = 'metal'`, `_STAGE_ARCHETYPES.metal` (steel, noOrb, steel-spark
  motes) + `_STAGE_GRADES.metal` — metal used to stage as 'tech' (cyan plasma, read as lightning). All set from the
  METAL PASS block, not the tables, to keep sibling element threads' merges clean. Railgun keeps its own tech override.
- Fog / RULE #2: everything rides fire() (relayed); each end draws only where the viewer sees that tile (`_pzSeen`).
- THE TARGET STAYS: cog on the floor, small streaks flying off the body, glint at the edge (0.34-0.46 tile); no screen
  layer. Proof: Spell Lab casts frozen 200 ms after the burst; stills in /mnt/project-files/metal-vfx/.
- Seen while counting (NOT changed, flagged to mondo): Lockdown (T4) applies Rooted + Slowed, Cuffed (T3) applies Rooted,
  Dead Eye (T3) Marked, Shrink Ray (T3) Minimized — tier 3-4 rows that apply a status (none of them self-combo).

## THE WIND PASS (2026-10-25, mondo: "can you do a similar thread on each element, giving them a consistent look or making them easily identifiable")
Every wind-element spell (39 of them, data.js `element: 'wind'`) reads as wind; Wind Control's own spells get full looks,
plus the two new rows (Squall, Tornado — rules in champions-combat.md "THE WIND PASS"). Code: three-vfx-effects.js block
"THE WIND PASS" right after THE 2026-10-25 BATCH SIGNATURES, helpers `_wd*`, same `pzSig` hook as the P-Z / nature passes.
- THE KIT: `_wdRibbon(parent, pts, o)` = a flat strip along a curve wearing the streak canvas (`_wdStreakTex`: air lines,
  long fading tail, bright head), white-mint normal blend + an additive mint glow twin on the same geometry. A gust is a
  WINDOW sliding along it: `set(k0, k1)` = draw range + the streak's UVs stretched over that stretch (`_wdRun` runs it
  once). `op(v)` sets both materials. Widths ×1.7 inside the helper so the air reads at battle-camera distance. The
  ground sigil is `_wdSwirl` (four tapering spiral arms, glow twin child, opacity setter drives both).
- THE MARK (every wind spell, data-driven, so a new wind row gets it free): `_wdStage` rides `_fireStage` (the relayed
  windup / burst beats). Windup = `_wdGather` (two bands coil in round the caster, a small swirl under the feet; skipped
  for a delayed mark). Burst on a damage spell = `_wdMark` (three bands whip up round the body, the swirl spins out;
  an area adds four flat bands on the rim). `_WD_BURST` lists the spells whose own look owns the hit (false) or a
  custom burst (Updraft). Utility wind spells (Smoke Screen, Mist Form, Sprint…) carry the cast gather only.
- Routes (probed in the Spell Lab): Squall / Tornado = `bolt` (pzOwn; the hit lands on its own timer at flyMs). Gale /
  Crosswind = `beam` (pzOwn; route from `_wdRoute`, the same walk as _fireBeamMapped). Eye of the Storm / Vortex Slam =
  `aoe` (pzOwn; tiles from `_nvAoeTiles`). Tailwind = `aura` (pzSig on a copy of raceTailwind_aura, its tile recipe
  stays). Updraft has no intent: its column rides the burst beat.
- The looks: Squall = a spinning crescent blade of air, then grit whirling round the head (Blind). Gale = bands of air race
  down the lane, dust kicked up where the front passes. Crosswind = sand-laden bands crossing the lane in an X, a grit
  cloud left at head height. Tornado = a little whirl skims to the target and stands up into a twister (seven bands up a
  widening funnel, stone chips and dust going round), then lifts away. Eye of the Storm = a cyclone wall on the area's
  rim closing on a calm middle. Vortex Slam = bands spiral down out of the sky and slam flat into a ground gust ring
  (it wore the WATER whirlpool's tile recipe before). Updraft = a rising column. Tailwind = streamers running past the
  squad.
- Generic wind (no SPELL_MAP row) had borrowed the human theme (beige dust): `_THEME_MAP.wind`, `_ELEMENT_THEME.wind`,
  `_STAGE_ARCHETYPES.wind` (white-mint, crescents, `noOrb`) and `_STAGE_GRADES.wind` are set in the block (not inline in
  the tables, so the sibling element passes don't collide on those lines). SPELL_STAGE_MAP puts Gale, Crosswind, Eye,
  Squall, Tornado and Wing Attack on the wind archetype (their kinds sent them to kinetic / grapple).
- Old looks replaced: Crosswind's A-F flat ribbons (`_afCrosswind3D`) and Eye's A-F turning rings (`_afStorm3D`) — registry
  entries deleted; Vortex Slam's whirlpool tiles. Kept: Wing Attack's own aoe, Dust Devil's twister, Summon Sandstorm,
  the race signatures (Talon Rake, Stoop Dive, Ride to Valhalla, Host-Fetter, Twisted Wish), the arrows / balls / kicks —
  each now carries the wind gather + mark on top.
- Fog / RULE #2: everything rides fire() (relayed). The gather and the bolt flights draw only where the viewer sees the
  caster's tile; the lane gust starts at the first tile the viewer can see; the hit, the dust and the twister only on seen
  tiles. THE TARGET STAYS: no screen flash; the bands are thin and see-through, the twister narrows at the body.
- Proof: Spell Lab ✦ CAST per spell, capture rig freezes performance.now() at set delays after the intent. Stills:
  /mnt/project-files/wind-vfx/.
## THE WATER PASS (2026-10-25, mondo: "the nature spells look great now, can you do a similar thread on each element, giving them a consistent look or making them easily identifiable and making sure there's a nice amount of spells for each")
Every water spell (data.js `element: 'water'`, 39 with the two new rows) now reads as water. Code: three-vfx-effects.js
block "THE WATER PASS" after THE NATURE PASS, helpers `_wv*`, same hook as the P-Z / nature passes (`pzSig` / `pzOwn`).
- THE WATER STAGING (the look every water spell shares): `_STAGE_ARCHETYPES.water` + `_STAGE_GRADES.water` (blue,
  droplet motes, `noOrb`, `water: true`). `_stageArchetype` gives element 'water' the water archetype over the movement
  kinds (kinetic / grapple / rig / skyfall / mind: pushes, pulls, terrain spells); heals, buffs and hexes keep their own
  grammar. Before it, water spells staged as their kind or spellType (pink anomaly orbs + trip on heavies, gold grapple
  rings, purple rig glyphs). SPELL_STAGE_MAP.raceFlood went 'arcane' → 'water'.
  - Windup (magic casts): `_wvGather` — a wobbling ball of water with the water skin at the caster, droplets streaming
    in, a ring wheeling round it; bursts into spray at 72 % of holdMs (as the spell leaves the hand). Gated on `_pzSeen`.
  - Burst: `_wvMark` — THE WATER MARK on the target: a see-through crown sleeve with white tips at the feet, droplets
    thrown in arcs, two ripple rings and a dark wet patch. Every water hit ends on it, sized by the stage weight.
- THE KIT: canvases (water skin with a caustic net, wave face deep→white foam band, crown, ripple rings, whirlpool
  spiral); `_wvStream` = the `_nvVine` tube in the water skin; `_wvRunWave` = a curling sheet (`_WV_PROFILE`: back slope,
  crest, lip hanging forward) run down a lane, following the board height and hidden over tiles the viewer can't see;
  `_wvRingWave` = the same profile on a LatheGeometry; `_wvVortex` = spinning spiral disc + inner disc + a rim of water;
  `_wvGeyser` = an open column, skin running up, a foam cap throwing spray; `_wvDrip` = a soaked body dripping. The water
  skins share one clock (`_wvFlow`).
- Signatures (routes probed in the Spell Lab): Water Jet / Spout = `bolt` (pzOwn, Spout arcs high) + `impact` (drip);
  Maelstrom = `bolt` (whirlpool opens + 3 thin coils rise during the flight) + `impact` (coils close, a column rises
  BEHIND the body); Whirlpool (raceRiptide) = `aoe`; Water Pulse (sharedTidalSurge) = `beam` (the wave, waist high, 1 lane,
  see-through; it replaced the flat wave-1 sprite beam); Tidal Slam = `aoe` (ring wave out of the caster's feet); Call of the
  Deep = `wall` (dark whirl, black-water spikes behind the body, bubbles); Depth Charge = `aoe` (geysers per tile, the
  middle first, behind a body on an occupied tile); Poseidon's Wrath = `impact` (three columns behind the body like a
  trident's prongs, gold glints); Great Flood = NEW `wall` mapping (ring wave over the basin, a surge of spray on each
  flooded tile; the mapping makes battle.js skip its flat playAoeRing); Temporal Tide = its zone recipe + slow ripples
  and a lazy whirl (`wvTide`). Whirlpool / Tidal Slam / Depth Charge / Poseidon's Wrath / Call of the Deep replaced the
  generic `_water_impact_*` / halo-ring sprite recipes they wore.
- Untouched looks (they still get the water staging + mark): Tsunami (its own wall, _sigTsunami3D), the jellyfish, mermaid, siren, loch ness, starfish, deep sea
  fish, swamp monster, pirate, firefighter, gargoyle, priest, annunaki, atlantean signature spells, Constrict / Eightfold
  Lash / Tentacle Lash, Fluoride Water.
- THE TARGET STAYS: no screen flash of its own; crown low and see-through; columns / spikes / prongs stand on the far
  side of the body from the lens (`_nbCamDir`); coils thin.
- Proof: Spell Lab ✦ CAST per spell, performance.now() frozen at set delays after the cast. Stills: /mnt/project-files/water-vfx/.

## THE SONIC PASS (2026-10-25, mondo: "the nature spells look great now, can you do a similar thread on each element, giving them a consistent look or making them easily identifiable")
Every sonic-element spell (28 rows + Screech / Sonic Boom, rules in champions-combat.md "THE SONIC PASS") reads as sound
in one violet language. Code: three-vfx-effects.js block "THE SONIC PASS" right after END THE NATURE PASS, helpers `_sn*`.
- THE KIT: `_snRing` (a canvas ring over a dark ink rim, so it reads on a bright floor; `_snJagTex` = the thin zigzag of
  a LOUD sound), `_snCone` (rings leave A, travel to B and grow: the cone a voice makes), `_snRipple` (flat floor rings),
  `_snHum` (three rings round the body that shiver, can track a dragged body), `_snEq` (a crown of LED level meters
  BEHIND the body, one mesh per meter, the level = draw range). Pieces return tick(el); `_snRun` runs them in one
  _sigRunOwned. `_snLean` leans a lane's rings toward the lens: rings aimed straight down a lane that runs across the
  screen were edge-on slivers.
- THE STAMP (`_snStage`, called from _fireStage): the windup / burst staging beats fire for EVERY spell from its data,
  so all sonic rows get it with no per-spell wiring, on top of their own looks. Windup = rings out of the caster's mouth
  toward the target (a shout: hum + floor ring). Burst = rings through the body from the caster's side, floor + body
  hum, the meter on heavy / ultimate; self-origin rows (barrage, aoeOriginSelf, warCry) shout from the caster's tile.
  `_SN_FLAVOUR` per row: sung (notes), gentle (slow smooth rings), roar (jagged), discord (clash pink, broken notes).
- Generic sonic: `_THEME_MAP.sonic`, `_ELEMENT_THEME.sonic = 'sonic'` (was anomaly), `_STAGE_ARCHETYPES.sonic` (violet,
  noOrb, no glyph), `_STAGE_GRADES.sonic`, `_BEAM_COLORS.sonic`. `_stageArchetype` gives a sonic row 'sonic' whatever its
  kind, except support kinds (`_SN_SUPPORT_ARCH`: buffs stay gold aura, stat-downs stay the violet hex). Sonic
  Boomerang's SPELL_STAGE_MAP archetype kinetic → sonic (its grade kept).
- Own looks (routes probed in the Spell Lab): Discordance impact = two clashing jagged ring stacks (was the generic dark
  debuff); Siren Song = `pull` with pzOwnTether, a stream of rings + notes mouth → body for the whole drag (was the
  plain rope); Lullaby keeps its impact + slow rings settle over the head; Sonic Breaker beam (pzOwn, was a plain light
  band) and Shockwave Clap beam (its band kept) = `_snLane`: a ring tunnel down the whole reach + a jagged floor ripple
  per tile it crosses. A line beam sends fromX/fromY + dx/dy + range (no sx/sy). Crack the Whip / Screech / Sonic Boom /
  Requiem's per-target bolt = `snWave_bolt` (pzOwn: rings fly the path, `_nvLand` lands the impact recipe); Requiem's
  bolt was `_bolt_bullet`. Impacts: Crack the Whip + Screech = `snCrack` (a jagged ring snaps at head height), Sonic Boom
  = `snBoom` (jagged rings on three tilts + a floor slam). Barrage rows (Meow, Requiem, Shiver, Bellow) fire no
  aoe/impact intent: the stamp is their look.
- THE TARGET STAYS: thin rings, the meter behind the body, no screen flash. Fog / RULE #2: everything rides fire() /
  the staging beats (relayed); caster-end pieces gate on `_pzSeen(caster)`, hit pieces on `_pzSeen(hit)`; Siren
  Song's fogged siren sings from the sight line. MeshBasic / Sprite only.
- Proof: Spell Lab ✦ CAST per spell, capture rig froze performance.now() at set delays after the intent. Stills:
  /mnt/project-files/sonic-vfx/.

## THE POISON PASS (2026-10-25, mondo: "do a similar thread on each element, giving them a consistent look or making them easily identifiable")
Every poison-element spell lands the same mark: THE VENOM POOL. Code: three-vfx-effects.js block "THE POISON PASS", right
after THE NATURE PASS, helpers `_pv*`, same hook as the P-Z / nature passes (`pzSig` / `pzOwn`) plus its own `pvOwn`.
- THE MARK (`_pvSpill`): a lobed puddle of glowing venom with a violet rim (canvas `pv-pool`) spreads under each hit tile,
  bubbles (`pv-bubble` sprites) swell and pop (ring + droplets) again and again while it holds, fumes (violet smoke-soft +
  green poison-mist) curl off the FAR rim (`_nbCamDir`, never in front of the body), venom drips off a body standing on it.
  The black goo / ooze rows (`_pvIsGoo`: Goo status, ooze / blackoil / thebond families) lay it in black oil.
- WHERE IT RIDES: `_pvAuto` is called from fire() (impact / aoe / aura for self-origin barrages / beam = the line's tiles /
  chain / wall / pull = where the body lands, by `uid`, 420 ms later) and from the bolt pipeline's landing (`boltLand`), so
  spells with their own looks (bites, bees, tongue, gas, drains) keep them and gain the pool. Only element 'poison' rows of
  type damage / debuff. `_pvGate`: one pool per tile per 700 ms (multi-hits, bolt + impact). A def with `pvOwn` lays its own.
- THE HAZARD RING (`pv-sigil`): the three-lobed hazard mark inside a ring of drips and bubbles — Miasma (whole area) and
  Venom Burst (under the victim).
- Signatures: Miasma = `aoe` (ring, pools wave out over the 5x5, flat floor fog, plumes off the far edge); Rot = `impact`
  (rot patch, green veins via `_nvVine`, circling flies, pool 260 ms late); Acid Flask = `bolt` pzOwn (a lathe-glass flask
  lobbed end over end) + `impact` (glass, splash, steam, pool); Corrosive Splash = its old aoe recipe + globs raining onto
  each tile; Tendril Whip = `impact` (three symbiote tendrils behind the body); Venom Spit = `bolt` pzOwn (venom glob) +
  `impact` splat; Venom Burst = `bolt` pzOwn (dart) — the ring opens and the pool boils during the flight, six lathe venom
  jets erupt at flyMs+30 (the ones on the lens side, decided at the eruption, stay low and thin). Vivisection and Cadaver
  Claws got an empty `pvSeal_impact` mapping so the pool lands (Cadaver Claws keeps its G-O burst look).
- RULE #2: all via fire() (relayed) and the bolt landing the guest flies itself; every pool / glob / jet gates on `_pzSeen`.
- Proof: Spell Lab ✦ CAST + a capture rig that freezes performance.now() a set time after the first intent. Casts back to
  back with less than ~10 s between them sometimes come out in a wide "select a target" frame; space them out.
  Stills: /mnt/project-files/poison-vfx/ (before_after, new_spells, the_mark_on_other_spells + single frames).

## THE LIGHTNING PASS (2026-10-25, mondo: "the nature spells look great now, can you do a similar thread on each element, giving them a consistent look or making them easily identifiable and making sure there's a nice amount of spells for each")
One look for every lightning spell, plus two new Lightning Magic rows (Ball Lightning, Bolt from the Blue — rules in
champions-combat.md "THE LIGHTNING PASS"). Code: three-vfx-effects.js block "THE LIGHTNING PASS" right after END THE
NATURE PASS, helpers `_lz*`, same `pzSig` hook as the nature / P-Z passes.
- THE KIT (every piece is one stage run per cast, `_lzStage` → ONE `_sigRunOwned`, so a cast never eats more than one of
  the 20 run slots): `_lzBolt` = real 3D jagged bolts (TubeGeometry: a wide faint haze, a blue glow, a thin white-hot
  core; re-cut every few frames so they flicker), forks; `_lzCage` = arcs wrapping the body that was hit; `_lzScar` = a
  Lichtenberg flare (white veins in blue haze) that cools to a burn on the ground; `_lzCrawl` = arcs crawling out over the
  ground; `_lzStrike` = a channel from the sky + re-strikes; `_lzCloud` = a dark storm cloud lit from inside, kept 4.4+
  tiles up so it never covers a unit. Palette `_LZ` (white core, electric blue glow, cyan, violet for Static Shock).
- THE MARK (what makes any lightning hit identifiable): `fire()`'s `burst` beat calls `_lzBurstMark` — every lightning-
  element DAMAGE spell that isn't one of the six owned below gets a cage on each visible enemy it hit (max 6) and a scar
  sized to its footprint. That includes signature spells with their own looks (Firefly Swarm, Taser Bolt, Shock Prod,
  EMP Grenade, Tesla Trap…): their own look stays, the mark lands on top. For line kinds the `burst` beat comes ~1 s after
  the damage (the damage lands ~430 ms after `beam`), so the mark trails a line spell's hit.
- THE SIX OWNED (`_LZ_OWN`, the old MeshLine regex bolts skip them):
  Static Shock (bolt, pzOwn) = violet buzz at the hand, the snap arc, a violet cage + scrambled static halo (the Jammed look);
  Thunderbolt (`lzThunderbolt_descent`, the old sky rune + screen flash replaced) = cloud, 3-hit strike, scar, cage, ring;
  Chain Lightning (chain, pzOwn; `:solo` geometry too) = arcs hand → body → body with a cage + scar each;
  Tempest (`lzTempest_aoe`) = cloud over the area, a strike per tile, scars, cages, a ground net of arcs, hard shake;
  Ball Lightning (beam, pzOwn) = a plasma ball (deep-blue halo under it so it reads over the lit lane) rolls the line at
  chest height in ~420 ms, licks the ground, cages each body it passes, bursts with six arcs at the end;
  Bolt from the Blue (`lzBlue_descent`) = a cold star high above, rising sparks, St Elmo arcs, three stepped leaders, a
  streamer up off the body, the return stroke + 2 re-strikes, ion column, big scar, crawl.
- Fog / RULE #2: everything rides fire() (relayed). Hand pieces gate on `_pzSeen` (`_lzHand` returns null for a fogged
  caster), the ball shows per tile, cages/scars only on seen tiles.
- Staging archetype `lightning` untouched (its orb did not hide the hits in the stills).
- Proof: Spell Lab ✦ CAST per spell with the capture rig freezing performance.now() after the intent.
  Stills + contact sheet: /mnt/project-files/lightning-vfx/.

## THE BLOOD PASS (2026-10-25, mondo: "the nature spells look great now, can you do a similar thread on each element, giving them a consistent look or making them easily identifiable")
One look for every blood-element spell: wet crimson blood that gushes in glossy streams, a blood sigil that burns on the
floor, and gore globs that land and stain (THE GORE's `_bloodStainer`, same 'blood-glob' sprite). No new rows (the spread
is already full, champions-combat.md "THE BLOOD PASS"). Code: three-vfx-effects.js block "THE BLOOD PASS" right after
THE NATURE PASS, helpers `_bd*`, same `pzSig` hook.
- THE KIT: `_bdStream` = `_nvVine` with a wet crimson skin (`_bdSkinTex`, gloss stripe) and a glowing tip — thick at the
  source, thin at the end, `grow(k0, k1)` gushes it out and detaches it. `_bdSigil` = the blood sigil (canvas: rings of
  drops, drips, a downward triangle round a drop) drawn crimson (normal blend, reads on bright floors) + an additive glow
  copy + halo. `_bdGlobs` throws globs that stain, `_bdSplat` leaves a splat, `_bdPulse` = a crimson glow on a body.
  THE LENS CUT: `_bdLens` / `_bdGrowL` never draw the end runs of a stream that sit within 2 tiles of the camera or
  would be thicker than 5% of the frame (close or long-lens spell cameras); checked each tick.
- The signatures (all on the rows' existing routes, probed in the Spell Lab):
  - Open Vein (T1, `bolt` pzOwn): a spinning blood sickle flies out; a hot crescent cut, the sigil, two arterial jets
    spurt out of the far side (away from the cut, swung across the lens's view so an over-the-shoulder camera sees
    them), land and stain. The A-F slash (`_afOpenVein3D`) registry entry was deleted.
  - Hemorrhage (T2, `bolt` pzOwn): a taut blood thread from the caster's hand yanks; the sigil opens and seven streams
    burst out of the chest in every direction (the ones toward the lens short and low), splash and stain.
  - Life Sap (T3 lifeDrain): a glossy stream torn out of the victim arcs back into the caster with hot beads racing
    along it; the caster glows. The bolt is `bdBolt` (pzOwn, crimson bolt + `_bdLand`) because a plain bolt lands only
    its impact layers, never the impact's signature. The six drain hops drop blood off the line.
  - Exsanguinate (T4 lifeDrain): the sigil locks onto the victim during the flight (and a small one under a seen
    caster); with the hit seven blood-crystal spikes skewer up round it (lens side short), five thin streams spiral up
    tight round the body into an orb that swells over the victim, then the orb flies to the caster and bursts into the
    body (glow, globs, shock ring). The streams stay round the victim so they never cross the screen between the two.
  - Arterial Spray (T3 aoe): a big sigil over the area; every tile gushes two thick jets (behind / beside the body, away
    from the lens) that arc outward and splash, staggered outward from the centre.
  - Blood Ritual (buff, aura on the caster): a palm spurt, three streams spiral up round the body and close into a
    blood ring over the head that sinks through the body into the floor.
  - Summon Blood Rain (weather): the sigil and a column of blood shooting into the sky from the caster; the rain is the
    weather's own (`_RAIN_CFG.bloodRain`, untouched).
- Generic blood (every other blood spell, e.g. Death Roll / Maul / Claw Sweep): `_THEME_MAP.blood` (blood drop /
  streak / fleck, crimson glow), `_ELEMENT_THEME.blood = 'blood'` (was `unholy` = purple), `_BEAM_COLORS.blood`, a staging
  archetype + grade (crimson glyph, blood-drop motes, `noOrb: true` = no glass orb shell on heavy blood hits, it hid the
  target; noOrb now also skips the closing telegraph orb `_teleOrbOK` at the target, nature included), and `_bolt_blood`. Blood bolts that pointed at a purple bolt (`_bolt_unholy` / `_bolt_curse` / `_bolt_psi`) with
  no `vfxElement` now use `_bolt_blood` (Lifetap, Soul Drain). A spell whose element is blood themes crimson even when
  its `vfxElement` says otherwise (element wins in `_resolveTheme`, already the rule).
- THE TARGET STAYS: no full-screen layer; big pieces stand round / behind the body; the lens cut; numbers untouched.
- Fog / RULE #2: everything rides fire() (relayed). Caster-end pieces gate on `_bdSeen` = integer origin AND `_pzSeen`
  (battle.js moves a hidden shooter's origin 1.5 tiles off the victim, off the grid, which counts as unseen): the thread
  comes out of the dark a tile out, Life Sap's stream ends a tile out, Exsanguinate's orb comes apart over the victim,
  the sickle hides on fogged tiles.
- Proof: Spell Lab ✦ CAST (vampire caster, door agent dummy), slow-motion capture clock (performance.now() at 3% rate
  from a set delay after the signature, then stepped). Stills: /mnt/project-files/blood-vfx/.

### THE EARTH PASS — crack on the floor (fix 2026-10-25)
mondo: "the crack decal for earth spells is too high and is like floating in the air clipping through the units chests".
Cause: `_eaCrackAt` grew the crack with a UNIFORM scale (~ts·1.5-2.4), so the glow plane's tiny local lift (ts·0.004)
was multiplied up to most of a tile — chest height. Fix: cracks scale only in x/z (`_eaSize`), the glow sits 0.6 px over
the dark plane, and every earth floor piece stands on the GROUND: `_eaGroundY` (renderer `unitGroundY` under a body —
flyers, caves — else `tileZ`, the real top: room fields, roofs, natural terrain, stairs), `_eaFrame` / `_eaGOff` put the
mark, tell, stomps, Fissure seams, Tomb, Quicksand, Petrify and Rockslide on it, and `_eaSlopeN` tilts each crack to the
slope from its neighbours' tops (steps > ~half a tile count as cliffs, not slopes). Earthen Grasp keeps the body frame
(it rides the dragged body). Stills: /mnt/project-files/earth-vfx/crack_on_ground_battle.jpg (VS CPU, Mount Shasta).

### SPELL LOOK FIX FX-3 — nature / poison / blood / shadow (2026-10-26)
The spell VFX audit's batch FX-3 (findings V5 + V6, /mnt/project-files/spell-vfx-audit/; detail + before/after sheets in
fix/FX-3/). Looks only: no row, rule, number, status or engine timing changed. Camera and full-screen layers are FX-CAM /
FX-WASH's, not here. Props are in-game models or nothing; what the game lacks is in fix/MISSING_MODELS.md.
- Poison clouds stopped sharing the venom pool: `_PV_CLOUD_OWN` (Black Smoke, Pepper Spray, Spore Cloud, Swamp Gas, The Swarm) skip
  `_pvAuto`; each has its own cloud (black smoke, orange pepper cone, gold spores + the `mushroom`/`mushroom2` models,
  thick swamp gas). Red Weed grows red bramble clumps. Web Snare's web (`raceWebSnare_webOverlay`) holds full strength
  (`opHold`, now a layer option) and a second web wraps the body. Chemical Concoction is poison now (Acid Flask's flask
  bolt + a 3×3 acid burst; out of both lightning regexes and `_BOLT_WIRING`). Chemtrails: `_GO_BEAM.raceChemtrails`, the
  F-22 crosses the line leaving two white trails that sink as a green haze. Outbreak lays a blight on its 5×5.
- Goo (Black Ooze = swamp): the flowing slabs wore the slate Blue_06 sheet and read as stone; now `Liquid_Purple_01`
  darkened (#3c3c3c) with a violet glint (`_LIQUID_STYLES.swamp`). CALL: overrides PR #545's sheet pick.
- Props: Kool-Aid = the Christmas pack's cocoa mug; cult candles = the `candle` weapon model; Indoctrinate's cone robe
  removed; Treeline = `tree_5`/`tree_6` off the lens side; Trunk Throw = the board `pine` (fallback `fallen_log`;
  `_getMiscModelClone` and `_warmMiscModels` now resolve the foliage `rt:` keys, so `pine` exists and is warmed); Ammit = the textured `_sigJawsBite3D`;
  Wear Your Skin = the `skull` model + an additive outline; Venom Burst's dart is slim. Stand-ins removed: Draining
  Embrace's solid sheet (ribs now), Into the Sack's sphere, bee and ant spheres (sprites now: 70 bees in The Swarm,
  stingers with a bee behind each in Thousand Stings, 90 three-segment ants on six columns in Overrun).
- New looks for rows with none: Maul / Death Roll (jaws + flung blood), Claw Sweep (a rake on each side), No Mercy
  (three dark rakes), Scare Off (dark rings + feathers), Crow Storm (feather storm), Consuming Dark (dark 3×3, no cream
  flash), Evil Eye (`_capEye`), Broken Halo (a broken gold halo thrown like a discus), Needle Work (a needle of light),
  Devour Soul (the soul pulled across), Soul Bind (a chain between the two picks) / Voodoo (a red thread) — both picks'
  impacts land in the same tick, `_fx3LinkPick` pairs them.
- Blood buffs read crimson: `bloodAura` archetype for blood aura/heal rows, Indomitable Will's capstone recoloured,
  `pillarTint` (new `_fireAura` option), Underdog Spirit got an aura. Blood Rain drops thicker + every drop splashes.
- Timing: Naughty List's present lands at 1.05 s (`{ms, dropAt, scrollY}`), Terror Pounce's claws land on the impact
  (the stage's burst beat no longer redraws them), Hat Man re-places behind the victim from the live camera every frame.
  Gas clouds (`_sigGasCloud3D`) fade any puff the lens is inside (Toxic Nova filled the frame).
- RULE #2: all rides fire() / the registry; Trunk Throw's `spawnTrunkThrow3D` joined `_VFXX_ANCHORS` (was host-only).

### FX-WASH — full-screen layers + the WebGPU pillar (fix 2026-10-26, spell VFX audit causes 2 + 3)
mondo's rule: a full-screen layer never hides the caster, the target, the hit or the number. Brief:
/mnt/project-files/spell-vfx-audit/fix/BRIEF.md; before/after sheets + NOTES.md in fix/FX-WASH/.
- THE CLEAR BODIES (battle.js, beside `_cineFocusScreen`): `_cineMaskLayer(el)` stamps a CSS mask with one soft hole per
  body that matters (the cast's target + every hit unit + the caster, from `_cineCastCtx`, plus the TPS subject; up to 6),
  `_cineMaskWhile(el, ms)` re-stamps it each frame. Worn by `cineGrade` (whiteout / vignette / dim / scope / hue…), the
  kill-flare flash + speed lines, the VoidStage layer, `_sigScreenFlash` and `_sigSpeedLinesFx`. An element can add its
  own extra mask (`el._ewMaskCentre`, the kill speed lines keep the centre clear).
- THE CAPS: `_SIG_FLASH_MAX` 0.3 (screen flash; rush lines +0.05), `_STAGE_TIERS` heavy flash .22 / dim .30 / 14 lines /
  bloom .40, ultimate .28 / .40 / 20 / .55; whiteout tint .92 → .5; g-vignette clear to 46%, .6 black at the edge; the kill flash
  .85 → .55; `.void-veil.on` .7; post `spellGrade` dim ≤ `_GRADE_DIM_MAX` .4, `dramaDim` ≤ .45. The stage light pillar
  is thinner (outer .55 / aura .22 / core .26). The expanding orb fades as the camera gets inside it
  (`_sigCamNearK`), and so does every capstone `_capShell` (Mimicry's egg round the self-cam, Classified Weapon's ball,
  whose peak is also .95 → .6): the white glass bubble round a close camera is gone.
- VOID STAGES keep every body in the spell's footprint (`_voidCastBodies`: visible units within the AoE radius of the
  aim, min 1 for aoe/barrage, up to 7) — Baphomet's Rite, Heat Death etc. used to black out everyone but the caster.
- THE GREEN GRADE: the 'hue' grade (control family, Reality Pulse, Mimicry; CSS + `CINE_GRADE_POST`) was hue-rotate 150,
  which turns purple boards green; it is now a violet push (saturate 1.3, #a040ff overlay .3). The trip hue (Psychosis)
  swings only through magenta/violet (`uHue` -0.06 ± 0.06), not the whole wheel. Arcane plays the violet set
  (`_THEME_MAP.arcane`, `_ELEMENT_THEME.arcane = 'arcane'`), not the pink anomaly.
- WORD STAMPS (cineInsert k-stamp / signal / glitch / scripture / terminal: CLASSIFIED, LOCKDOWN, SIGNAL LOST) sit in
  the top band on the right (the spell name + TOTAL DMG hold the top left), a size smaller, off the bodies and numbers.
- THE NUMBERS WIN (`_acYieldWatch`): while the action-cam chrome is up, a floating number under the corner title /
  TOTAL DMG or a letterbox bar fades that piece to .18 / .3 until the number has gone. DOM-only, so the guest gets it too.
- THE WEBGPU PILLAR NOISE: blue/black blobs inside white light pillars (Judgment, Divine Smite, Crusade…) on
  `?ew_gpu=webgpu` only. Cause: the float frame holds broken pixels where additive shells stack (WGSL smoothstep with
  equal edges and pow(0,x) are undefined: an end-fade of 0 or 1 gave NaN), and the post grade's spotlight pools
  (`keep` = 1 → mix(lum, col, 1)) turned them into noise. Fixes: the energy / orb shell node twins guard the fade edges
  (≥ .001, ≤ .999), pow(max(n, 1e-4)) and clamp alpha; the cinematic node twin reads every sample through `SC` (0..16, a
  NaN sample = black) and the night grade's crush curve works on the clamped colour (past 1 it went negative). Crusade
  arms and the swell glow no longer use 0/1 fades. Classic WebGL never showed it (8-bit frame).
- CRUSADE: the cross arms were knee-high white slabs (.42 × .5 tile at .9) burying the bodies on the cross; now a low,
  thin bar of light along the floor (.16 × .3 tile at .55).
### THE SPELL LOOK FIX — FX-CAM, the camera (fix 2026-10-26)
mondo answered the spell look audit (`/mnt/project-files/spell-vfx-audit/findings/COMBINED.md`, causes 7, 8, 11):
"Make whatever other fixes you need". Camera only; no rule, damage or timing change. All in battle.js.
- THE BLINK SHOT (board-click casts with no cinematic: Door Dash, Far Sight, Instant Transmission, Mirror Blink…): the
  teleport branch soft-reset the camera 80 ms after `_spellFocusCamera` started the caster → landing shot, killing it.
  A self blink now lets the shot run out (finishAction's reset follows it, THE SHOT CLOCK). The board click and
  `GAME.doSpell` were always the same path; the click just casts on the hovered tile.
- THE FAR LOOK: Far Sight (remoteView + `inspectAt`) played at board zoom; it now plays `_spellFocusCamera` (caster →
  the searched tile, the recon director) like the scry branch, and `_inspectFootprintAt(…, { noCam })` skips the
  inspect's wide pan when a shot played. Plain Inspect is unchanged.
- THE ESCAPE SHOT (Shed Skin, Deep Dive, Abyssal Wings, Cryptid Vanish, Reassemble, Web Swing…): the escape's hero shot
  was cut by a 220 ms board glide. It now plays the two-beat support shot to the landing (read before the body moves:
  `escapeLandingFor` / `escapeLandingTile`, both deterministic) and the glide only runs when no shot played. THE REEL
  SHOT: Grapple toward a tile does the same. The stray "Target is no longer in range" line in the audit was the
  harness clicking the caster's own tile first (the CPU's aim for an escape), not a double click.
- THE FRONT ¾ (`cineGlamCam`, the self / receiver hero shot every buff, heal and Protect used): it took
  `getFollowCamYaw` (the yaw BEHIND the unit) + 38 → the back of the caster at tilt 92. Now +180 ± 38 (the side nearer
  the current heading), tilt 84, boom 1.5 close-ups. THE WIDE BODY: `_cineSizeK` also reads the model's drawn
  footprint (`ThreeRenderer.getUnitFootprint`), so a car / a gorilla backs the boom off like a tall body does.
- THE LAST CAST'S RETURN: a cast that ends the unit's turn (Protect, every damaging spell) only dropped the camera's
  bookkeeping and waited for the next unit's activation pan; when none came (a stalled turn, a fogged enemy) the close
  shot stayed parked. finishAction now arms `_armLevelSettle(… requirePre)`: it fires only while `_preCineView` is still
  pending (nothing brought the camera home), and levels in place once the turn belongs to another unit. Host-local.
- THE LEVEL LENS (`CINE_SHOT_TILT_MAX` 90, `_cineTiltCap` in `camera.moveTo` + `_cineHardCut`): while a spell shot owns
  the TPS rig no beat pitches past level (Probe 118, Eject! 116, Hallelujah, the mothman bolts, Summon Sandstorm /
  Blizzard, Predator Drop, Revive, Aurora Ray…). `cineSkyWatch` starts its pivot 2.4 tiles up the airspace and lowers
  it with the fall. Console `EW_CINE_SKY_TILT = true` = the old craned shots.
- Eject! stays on the mech (front ¾) instead of craning after a seat that is never drawn.
- THE SIDE-ON END CAP (`cineEndCapReverse`, every line / pierce spell and the finisher sequences): the stare back up the
  line swings 34° off its axis, tilt 78, boom 3.1 — the last victim stands beside the beam's path, not in front of it.
- THE PRINT (groundAoe family): the glide to the footprint waits 62% of the hold (was 42%, numbers still up), frames
  the footprint + 1 tile at tilt 54 (was + 2 tiles at tilt 22).
- THE SUMMON RISE: the rise is the summoned body's own front ¾ (`cineGlamCam`, the nearer side), no more ~290° whip.
- THE WINDUP DRIFT (`_playCineActionShot` beat 1): a cast close-up held more than ~0.6 s before the cut pushes in
  ×1.16 with a 12° orbit up to the cut. Every family director owns the shot from t = 0, so it reads the LIVE lens: it
  runs only when the camera is at rest with its focal within 1.2 tiles of the caster, and any later beat takes over.
  Console `EW_DISABLE_WINDUP_DRIFT = true` = the old held close-up.
- THE SIDE-ON IMPACT (`animateDashActionCamera`, every charge / dash): the landing swings 62° off the chase (the side
  with more board) and frames the charger + the tile in front (console `EW_CHARGE_CHASE_HOLD` = the old chase hold).
- THE BIG SHOULDER: the over-the-shoulder pair frame's swing grows with the caster's size (26° → up to 56°).
- RULE #2: the shots are the relayed `support-cine` / `spell-focus-cam` / director paths; the tilt cap, glam and
  end-cap changes are shared code. Sheets: /mnt/project-files/spell-vfx-audit/fix/FX-CAM/.
- FOLLOW-UP (mondo 2026-10-26: "online the host and guest experience needs to be equal"):
  · THE LAST CAST'S RETURN is relayed: finishAction calls `window._armActionCamSettle(…, { requirePre })`, online.js
    sends `cam-action-settle` with `pre`, the guest arms the same requirePre settle.
  · THE LANDING: `_spellFocusCamera(…, { landUnit })` (escape, self reel, teleport) aims the support shot at a tile
    carrying `_landUnit`; beat 2 and the blink director's `arrive` frame that mover's front ¾ ON the landing tile
    (`cineGlamCam` opts.at), sized to its body (Deep Dive). `support-cine` relays `landId` (nulled by the fog mask when
    the landing is hidden). Eject! hard-cuts to the whole mech; a `cineGlamCam` glide (cut: false) now starts its
    orbit drift only after the glide lands (the drift issued on the same frame turned the glide into a linear crawl).
  · THE COLLISION HOLD: a displacement that goes nowhere (wall, body, too heavy) no longer soft-resets to the board
    at impact while a shot is live (Kinetic Hurl, Body Check) — finishAction's return follows the shot.

### SPELL LOOK FIX FX-5 — plain support / board casts (2026-10-26)
Brief: /mnt/project-files/spell-vfx-audit/fix/BRIEF.md (V9 findings). Look pass only, no rule change. Notes + sheets:
/mnt/project-files/spell-vfx-audit/fix/FX-5/.
- War cries / scans / domes / Exhaust Cloud / Lunar Regeneration / Time Rewind heal / Hellfire Crown / Stone Skin: own
  `_CAP_SIGS` entries in three-vfx-effects.js's "FX-5" section (after the capstone registry). The gold statUp rings over
  buffed allies stay: they are the shared stat-change signifier. War Cry log names the spell + its real buff;
  `_applyTimedStatBonus` floats `+N MOV`; `_STAGE_STAT_LABELS` (INT reads M ATK).
- ESCAPES: `_ESC_LOOKS` (three-vfx-effects.js) gives each escape a body style + duration + draw fn; battle.js asks
  `ThreeVFXEffects.escapeLook(id)` and passes `escStyle`/`escHide` to animateDisplacement → renderer
  `startDisplaceTween` → `_escStyleAt` (fly / swing / eject / dive / blink: height arc, sink, hidden window). online.js
  relays both in 'displace-anim'. escHide (invisible escapes) hides the body from the enemy viewer once it goes under.
  Teleport-intent escapes (Abyssal Wings, Reassemble, Web Swing) map to `_fx5_escape` so `_fireTeleport` runs the look.
- Bipod: `_goBipod3D` sets the sniper GLB on the floor; SPELL_ANIM_VERBS deploy → kneel. No GLB = nothing (no stand-in).
- Renderer API `unitBodyWorld(uid)` (Eject's trail follows the body).

### THE LANDING ON THE SHOT — the hit waits for the camera (2026-10-26)
mondo: "stick up and plunder and any other spells that need timing fixes for the camera and damage landing". FX-CAM left
the steal number popping before the camera arrived. Timing only: same damage, same rules, same order of events.
- THE LANDING ON THE SHOT (battle.js `_spellShotLanding` + `_landOnShot`, `_supportShotTimes` = the support shot's own
  holds): a kind branch that plays `_spellFocusCamera` toward a target landed its hit on the cast frame, while beat 1
  was still on the caster. The hit now lands on `sourceHold + travelMs` (the glide reaching the target). With no shot
  on this screen (cinematics off, fogged) the same clock comes from the shot's formula, so host and guest agree; fast
  sims and self casts land at once. Moved: Stick-Up (grab, hit, theft), Plunder, Door Slam, Trapdoor (the gun fires on
  `lead` = beat 1's end, the trapdoor on the landing), the gun doors (Gust, Maw, Laser, Archers', Hell, Frost, Light:
  `doorGunPlace(…, { actOnLanding })` fires the comet on `lead` and runs the door's act after its unfold, so the
  pushes / pulls and their numbers start on screen), Outbreak's cast strike + its zone look, Void Rush's arrival blast,
  the erupting block (an enemy on the column), Revive (the ally rises with the pillar), Shatter the Lattice (Pulse
  Lattice's own 10-08 fix: after the self shot's sourceHold).
- THE HIT IS THE BURST (`_stageBurstOnHit`, called from applyDamageToUnit): the staging burst (capstone hit, metal
  stamp, heavy pillar) fired on its ESTIMATE when a kind never retimed it, up to ~1.8 s after the number (Terror Pounce,
  Out of the Dark, Drop In, the metal finishers, Underfoot). The caster's first hit during the cast, on / beside the burst
  tile or inside an area's footprint, now fires it. Hits in the first 250 ms (HP costs, slide crashes) don't count.
- THE PAYLOAD LANDS (three-vfx-effects.js `aoeLandMs`, read by `_setupAoeCameraAndTiming`): an aoe whose payload
  arrives after its intent — the geometry fn's `landMs` (Skyscraper Toss 240, Merkaba 1575 = its detonation) or
  `missiles.flyMs` (Snowball Volley) — lands the damage on the payload; the look keeps its beat (`timing.vfxDelay`),
  the target beat holds that much longer, the burst moves with the hit. Merkaba's burst tiles wait for the detonation too.
- THE LATE STRIKE (`hitLeadMs` = a signature fn's `hitMs`): Valkyrie Spear's impact signature plants its polearms
  710 ms after it starts (read in executeSpellAnimation for a strikeLeap cast, the number used to pop before any spear);
  Underfoot's burst signature brings the foot down 700 ms in (read in `_setupAoeCameraAndTiming`: the burst starts on the
  old impact beat, the damage waits for the foot; the hit-is-the-burst hook had made the foot start on the number).
- THE ROLLING WALL (`beamFrontMs`, the line branch): Tsunami's numbers popped with the wall still at the caster. The
  line hit lands when the wall's front reaches the NEAREST body (the farther ones are shoved by its surge).
- RULE #2: everything above runs on the host and reaches the guest through the existing relays (support-cine /
  spell-focus-cam, VFX3D.fire, _doorGeom, the floating text, state-sync); no new state field.
- THE CRASH ON THE HIT (mondo said yes to the call, same day): resolveForcedSlide's wall slam, bowling-pin crash and
  the auto attack land their HP + number + log line on the impact frame (`atMs`, the collision FX's beat) through
  `_slideHitAt`, like the slide's fall damage. The slide's decisions still read the hit at once: `_slideDown` counts a
  body whose pending slide damage reaches its HP as down, so the wall still wins, a dead pin starts no chain, a later
  slide in the same cast doesn't move it and it gets no landing chain. Instant when `_skipVisuals()`, buffered round
  events or `animate: false`. A lethal crash calls checkWin when it lands.

### THE FX-2 PASS — metal / lightning / sonic / psychic looks (spell VFX audit fix, 2026-10-26)
Batch FX-2 of /mnt/project-files/spell-vfx-audit/fix/BRIEF.md (findings V3 + V4). LOOK ONLY: no damage, status, range,
AP or rule change. Detail + before/after sheets: /mnt/project-files/spell-vfx-audit/fix/FX-2/NOTES.md.
- GUN IN THE HAND: `_sigGunRig3D` puts the GLB gun at the caster's RightHand bone (`_sigHandWorld` → renderer
  `unitBoneWorld(id, bones, anyVis=true)`: the void stage hides the caster's group, the bone still has a place) at hand
  size (`_SIG_GUN_HAND_LEN`), following the hand each frame; muzzle / laser / tracer start at the real muzzle. Per-spell
  `_SIG_GUN_OPTS` (`ray` beam colour, `shots`/`interval` bursts, `noScope`), `_SIG_LINE_GUN_FOR` (Choppa's rifle on
  the beam path). New `_SIG_GUN_FOR` rows: Shrink Ray / Disintegrator (plasma, ray), Empty the Clip (pistol). Noisy
  Cricket holds the pistol shrunk to a cricket.
- METAL HIT KINDS: `_mtlKind` (id + name): gun = no gear, ricochet sparks + grit puff; blade = two crossed steel
  crescents (yaw from the tile); line = a few sparks (the rope/chain is the look); cog = the old gear stamp. Area hits
  keep the gear. Only gear spells wind up the caster's gear.
- STAMP ON THE HIT: charge (`_runChargeToTargetSpell`) and pull kinds `_stageRetimeBurst` to the real impact tile/time
  (was 1.3 s late, and on the empty tile a pull left).
- TETHERS: `chain` (iron links) and `cable` (steel strands) canvas kinds in `_TETHER_SPRITES`; `_tetherKindForSpell`
  routes /chain/ and Grapple Arm / Tether Line / cable.
- Lightning archetype `noOrb` (the "glass bubble" on every lightning hit was the stage orb). Free Energy: battle.js fires
  the mana glow + `freeEnergy:restore` (arc from the hand) on every ally even at full MP. Tesla Coil: `raceTeslaTrap:
  detonate` arcs over the blast. Anchor: the misc `anchor` model drops on the target (`_mtlAnchorDrop`, added to
  `_SPELL_MISC_KEYS` + `_WPN_DRIP_MISC`). Rescue Line stages as `aura` (no hostile hit flash). Grapple's self-reel (camera = FX-CAM's
  reel shot) gets a visible 320 ms hook / 360 ms reel. To Be Continued's iai sword is sword-sized, yaw from the tile.
- PSYCHIC: `_sigSkull3D` (Possession / Psychosis / Bad Trip "stone ball") wears the skull GLB facing the lens when loaded.
  Probe's beam is pink. Air Mail / Door Slam: the doorGun travel fires the spell's door recipe as the shot lands (they
  never fired an impact intent). Whole House Shakes slams the door agent's real door rig; Things That Go Bump throws the
  HQ catalogue's folding chair / lamp / clock / mug (`_GO_HOUSE_CAT`, `_crCatKey(..., 'y')`). Deneuralizer: pen-light
  flash + beam (`_FX2_BURST`, on the staging burst).
- Placeholder geometry gone: Excessive Machine pipes are brass (gold.png), Counting Sheep's sphere sheep removed (sheep
  model missing), Jack-in-the-Box has a textured lid, a steel spring and a painted clown face, Dogpile is a dust brawl
  cloud, Ninefold Scratch's claws are spectral blades.
- Missing models appended to fix/MISSING_MODELS.md (sheep, tesla coil, grenade, knife, mic, trumpet, neuralyzer, piano).

### THE FX-1 LOOK FIXES (2026-10-26, spell VFX audit fix batch FX-1: fire / earth / water / ice / wind)
Look pass only, no rule changes. Source: /mnt/project-files/spell-vfx-audit/fix/BRIEF.md FX-1, findings V1 + V2; sheets + detail in
/mnt/project-files/spell-vfx-audit/fix/FX-1/ (NOTES.md). Most code sits in three-vfx-effects.js "THE FX-1 LOOK FIXES" block
(a `_fireStage` chain wrap, kill switch `window.EW_DISABLE_FX1`), the rest is edited in place.
- Chef T-pose: sprites.js chef def gets its own `lib` (Idle_Loop + castHurl = UAL2 OverhandThrow, strikeAt 0.46); the chef
  had no idle/cast clip mapped and fell back to bind pose.
- Props (in-game models only; nothing draws until loaded): Cannonball = the cannon weapon model standing at the pirate's right
  (`_cannonSide`, 0.5 tile right, so it never hides the caster); Cluster Rockets = Mortar Salvo's missile def; Lump of Coal =
  asteroid2 tinted coal; Decapitation Strike = Meshy jets + missile bombs; Dashed on the Rocks = asteroid rocks; Live Coal =
  asteroid2 coal (gold box tongs gone); Arrow Rain = 18 arrow models; Constrict = tentacle/tentacle2 misc GLBs.
- Placeholder geometry removed: Valkyrie Spear spears (now a thin light shaft + circle, no sphere round the body), Throne of Ashes box throne (ring stays, taller,
  embers), Tripod Sweep tripod (ray only, two additive cylinders), Underfoot foot (shade + slam), Long Neck spheres (water spout),
  Dragon Fist fist GLB (flame serpent), Mudslide sphere lumps (mud particles), plasma beam end orbs (`_sigOrbBurst3D shell:false`).
- Timing/feel: Tsunami wall charge 120 / roll 400 ms; Morning Star falls over 420 ms with embers; `_crExplosion` toned down
  (orange shells; a lite per-tile blast has NO sphere at all, neither shell nor white core: flame + smoke particles and a
  flash sprite); Chain Reaction blasts spread ring by ring; Scrap Mine detonation is a real blast;
  Freeze Breath / Simoom get wind lanes (frost mist / sand); Mist Form uses its own teleport def (grey mist out/in);
  Lamp Smoke is blue, cast and 2-round zone (the smoke-zone renderer tints a zone named 'Lamp Smoke' blue; all others
  stay grey); Timber Stomp throws wood splinters (`_CR_SHARD_KINDS.wood`) + leaves.
- ON THE HOLD: on many AoE spells the burst beat lands ~0.5-1 s after the numbers. FX-1 draws these from the windup's
  holdMs instead (`_fx1Stage` windup): Chain Reaction, Inferno / Burnout / Throne (`_fx1Firestorm`, fire on the caster),
  Simoom's baking square, Timber Stomp's splinters, Arrow Volley, Decapitation Strike (its `_GO_SIG` burst entry is a
  no-op while FX-1 is on; jet heading picked from tile coords).
- Water read as ice: `_wvWaveTex` ('wv-wave2') is a deep blue gradient with a thin foam line; `_wvCrownTex` ('wv-crown2') same.
- Football projectile 0.22 tiles (three-renderer.js `_PROJ_MODELS['proj-football']`).
- Missing models listed in fix/MISSING_MODELS.md (bomb, dynamite, neck/head, spear, tripod, foot, throne, tongs, landmine).

### THE FX-4 PASS — light / arcane + plain attacks and debuffs (2026-10-26, spell look audit fix batch FX-4)
A LOOK pass from the audit (findings V7-light-arcane + V8-plain-attacks); no data row, rule, range or timing changed.
Code: three-vfx-effects.js "THE FX-4 PASS" block (prefix `_f4`, before the module's `return {`), plus small edits.
- LIGHT HITS: the divine stage archetype is `noOrb` (no glass dome over every light hit), and the generic stage
  pillar, burst orb and tele orb skip a hit with its own look (`_f4OwnLook`: `_F4_OWN`, a `_geom3D`, or any mapped def with `pzSig`).
- OWN LOOKS (pzSig defs, ride fire()): Glitter Bomb (glitter cloud), Blue Beam (sky hologram + cone + scan grid),
  Purify (pillar over the 3×3), Stasis Beam (gold rings + clock, battle.js spiral now gold, its white column off: it
  hid the target), Merkaba (main's `_sigMerkaba3D` + `landMs` timing kept; FX-4 only adds gold glass faces inside the
  tube edges and drops its heaven pillar), Dead Man's
  Hand (tarot GLB cards), Web Shoot / Cocoon (silk), Strange Loop, Hall of Mirrors, Arcane Sigil (the X on the floor,
  its tiles flare from the sig: the aoe recipe only knows squares), Polymorph (poof), Hogtie (rope loops), Shatter the
  Lattice (battle.js `doShatterLattice` fires `impact` per prism), the beams (`_f4LineSig`: Ki Wave, Last Light,
  Fractal Stitch via `beamPath`, Entropic Beam, Blue Wave), Bone Lance (femur GLB javelin) / Bone Toss (ulna GLB) /
  Marrowstorm (bone GLB storm), Full Burst (missile GLBs from the caster, `p.cx`), Singularity (`_sigBlackHole3D`),
  Seismic Leap (`_eaMark`) + Dragonfear (`_fpMark` on the enemies in the 3×3) — both on the stage burst beat
  (`_f4Stage`: they have no intent of their own), Dark Lullaby, Ancient Magic (glyph
  bands), Flat Earth (the disc), Labyrinth Roar / Dread Aura / Harbinger, Ink Cloud, Pie in the Face (a thrown pie),
  Light Door (a shaft out of the door on open + act), Sacred Geometry (crystal clusters), Trick Room (the room flips).
- DARK not fire: `raceDarkDominion_impact_tile` lost its `flame` layer (any floor `flame` layer summons the orange
  volumetric flame — `_flameVolumeInfo`), so Dark Dominion's tiles and the `_zoneDebuff_dark_aura` users read dark.
  Dark Dominion's capstone keeps its "pentagram of hellfire" (meant: the spell's burn finisher).
- ZONE DEBUFFS: `fireZone(x, y, r, type, spellId)` — battle.js `_vfxZone` passes the id; `_f4ZoneDef` recolours the
  burst by `_resolveTheme(spellType, id, name)` (it was one pink psi burst for every element). The extra arg rides
  online.js's vfx3d-x relay (primitive), no online.js change.
- Smaller: Kneel violet, Ki Charge aura gold, Skull Crack skull head-sized + rests over the head + faces the camera,
  `_sigSkull3D` with no yaw faces the camera (Rigormortis), Pie lands on the front of the face, Prism Burst glass 0.42,
  Fallen Grace's descent def gets a real layer (it had a bare `_descent` and warned), the burning cross's flames bigger,
  Shambling Horde's box-limbed runners cut (placeholder; MISSING_MODELS.md).
- Kill-switch: `window.EW_DISABLE_FX4 = true`. Sheets + notes: /mnt/project-files/spell-vfx-audit/fix/FX-4/.

## THE OCEAN PACK spell looks (2026-10-27)
mondo: "Utilize the shark with sharkman spells and different fish with atlantean spells". Added on top of each spell's own
look (the built stand-in stays while a file streams), hit timing unchanged. Helpers in three-vfx-effects.js next to
`_xmasPiece`: `_oceanPiece` (ThreeRenderer.oceanClone), `_oceanAdd`/`_oceanRun` (a creature on a path, faced along it, its
clip ticked), `_oceanCircle3D`, `_oceanToss`. Warmed on the loading card (`_OCEAN_SPELL_MODELS`).
- Sharkman: Blood in the Water = the shark breaches over the victim at the bite; Feeding Frenzy = the shark swims the fin's
  circle then lunges (the built fin hides); JAWS finisher (`fin_sharkman`, shares `nessieSurfaces`) = `o.shark`: the shark
  circles where the humps rose and comes up under the victim where the neck did (battle.js stage + `_FIN_STAGE` via P.def).
- Atlantean / water: Tsunami = dolphins surf the wall and fish ride it; Whirlpool = a reef shoal spirals in and under;
  Temporal Tide = clownfish drift round; Great Flood = dolphins + fish ride the ring wave out; Poseidon's Wrath = the middle
  prong throws two fish; Depth Charge = the blast throws three.
- Pirate Walk the Plank = a shark circles the tile. Starfish Five-Armed Crush = the real starfish comes down.
- On-screen check (2026-10-27, HUD casts on the spell-audit board): all seven show their creatures; Blood in the Water's
  breach dove INSIDE the built jaws, so its arc now peaks at 2.1 tiles to clear them. Poseidon's Wrath needs enemies in water.

## THE JELLYFISH MODELS (2026-10-27)
mondo: "added these jellyfish, use them for the jellyfish spells". Looks only: no rule, damage or timing changed. three-vfx-effects.js
`_jellyPiece(kind, ts, size, o)` (kinds moon / box / glow (Bioluminescent) / pulse (Pulsing_Frames, its own clip, ticked by
`_jellyTick`)) through the ocean pack's `_oceanPiece`; warmed on the loading card (`_OCEAN_SPELL_MODELS`). A file still streaming =
the old built bell.
- `_nrvBell(ts, pink, kind)` wears the model instead of the built cap + tentacles (the glow stays): Bloom's 14 bells = moon / box /
  bioluminescent, Immortal Cycle's bell = the pulsing moon jelly.
- The Bloom (finisher, `_sigTheBloom3D`): its 44 bells are the three jellies; on the hit each one's glow swells.
- Nematocyst Net: the bioluminescent jelly (violet, like the net) comes down with the ring, bell over it, and squeezes as it cinches.
- Sting: a box jelly drifts across the victim's shoulder on the lash (its own 1.7 s run). FIXED on the on-screen check: the Sting's
  3D look (the tentacle lash, `_sigStingTendril3D`) never drew on a real cast — a staged bolt fires windup / bolt / burst / finish,
  never 'impact' — so raceJellySting joined `_GEOM_ON_BURST` (the lion whip's fix): it draws on the relayed burst now.
- On-screen check (sv-run + sv-ctl, the spell-audit board): Bloom, Net, Immortal Cycle, Sting, Ocean Current shot
  (/mnt/project-files/jelly-angler-proof/spell_*.jpg); The Bloom finisher counted 44 jelly models live and visible mid-run.
- Ocean Current (`_jellyCurrent3D`, called from `_fireTeleport` for raceJellyDrift): four small moon jellies ride the current from
  the tile it leaves to the one it opens on; each end drawn only where the viewer sees it (`_pzSeen`).
- THE ANGLERFISH (2026-10-27, mondo "sure" to the Deep Sea Fish's lure spell using it). Looks only. `_OCEAN_SPELL_MODELS` warms
  Anglerfish_Lure_Lit + Anglerfish_Jaws_Open. Lure (`sigLure`, `_afLure3D`, drawn on the relayed 'pull' beat): the lit anglerfish
  hangs before the caster, nose to the victim, and its own lure tip is the bulb the pull line runs from (the built stalk is hidden;
  the bulb + core follow the tip). Abyss Jaws (`sigAbyssJaws`, `_afJaws3D`, 'impact'): the open-jawed anglerfish comes up mouth-first
  out of the board under the victim inside the closing jaws and sinks back after they shut. A file still streaming = the old look.
  Proof: /mnt/project-files/jelly-angler-proof/lure_anglerfish.jpg, abyss_jaws_anglerfish.jpg.

## THE BATS (2026-10-27)
mondo's 3D bats (models-assets.md "THE BATS") fly the vampire's bat spells. Looks only: no rule, damage or timing changed.
three-vfx-effects.js "THE BATS" (`_batStage`, hooked in `_fireStage`, so it rides the relayed windup/burst beats and the
guest sees it):
- Bat Swarm (`raceBatSwarm`): windup = 32 bats pour out of the vampire and wheel up round it; they stream to the 3×3 in a
  lifted arc as the cast lands, whirl through it with red nips for 1.25 s, then break away up and out. The recipe's flat
  `bat-1..4` sprite layers (raceBatSwarm_impact_*) are skipped in the `_emitLayer` loop while the kit is ready. A fogged
  caster skips the windup flock; the burst then brings the bats down out of the sky onto a seen target.
- Predator Drop: 16 bats burst off the victim's tile on the burst (calls: added by me, not asked by name).
- The Drain (vampire finisher, `_sigTheDrain3D`): its 80 bats are the 3D bats (instanced), heading where they fly.
- The kit not loaded yet → the old look for that cast (the first vampire on the board warms it).

## THE TRAPS PACK spell looks (2026-10-27)
Looks only, no rule changed. Models: docs/notes/models-assets.md "THE TRAPS PACK".
- Spring Snare (raceLucidTrap): the laid deployable is an open bear trap (`_buildSpringSnare3D`, the dreamcatcher is the stand-in
  while the files stream). Snare (raceSnare, a placeTrap 'spike'): its owner-only sigil gets the open bear trap too.
- THE SNAP: `fire('spring', spellId, {tx, ty})` (three-vfx-effects.js `_trapsSpring3D`: jaws shut 120-230 ms, steel sparks, fade
  at 1350 ms). battle.js fires it where a trap springs: detonateOnStep, `_springTrap` 'spike', and a status snare thrown right
  onto an enemy. Relayed by online.js's fire wrap like every fire (fog-gated on tx/ty).
- Embalm (nbEmbalm): the plane lid is the real sarcophagus lid. Curse of the Tomb (nbTombCurse): a sarcophagus rises at the
  centre and its lid slides off (`_trapsTombOpens3D`). Mummify (sigMummify): the open sarcophagus stands upright behind the
  victim while the linen winds (`_trapsStandUp(S, lift)`: the case is centred on its length, lift = half of it or it stands
  half in the floor). Entombed (fin_mummy, the weighing director): a sarcophagus closes over the victim after the hit
  (`trapsEntomb3D`, battle.js director resolve + the stage viewer). Boot Hill (fin_cowboy): the falling coffin is the real
  wooden coffin, its lid slams shut on the landing.
- Proof shots: /mnt/project-files/traps-pack/.

## THE EMERGENCY VEHICLES (2026-10-27)
mondo: "for the firefighter, is there an ambulance or firetruck in the game we can use to add to his spells?" and "does the
police officer use the cop car in any of his spell animations? he should". Looks only, no rule changed. The vehicles are the
city's own Meshy GLBs (three-renderer.js `_MISC_GLB` firetruck / ambulance / copcar), now in `_SPELL_MISC_KEYS` (warmed and
pinned with the spell library). three-vfx-effects.js block "THE EMERGENCY VEHICLES" (`_evPark3D`: rolls in along its nose,
pulls up at a spot in the tile's frame with two strobing lamps + a ground wash, holds, drives on or fades; no file = no
vehicle). The action camera cuts round AFTER a vehicle parks, so `_evOccludes` thins it to a ghost (0.18) every frame its
body sits on the sight line from the lens to a `guards` point (the tile by default; Fire Hose also guards the line).
All three Meshy files are long on X, nose −X (measured on screen 2026-10-27): `rotation.y = π/2` turns the nose to +Z.
- Fire Hose (sigFireHose): the fire truck pulls up beside the firefighter, nose down the line, a yellow hose from its pump
  panel to his hands (`sigLine` on sigFireHose_beam → `_evFireHose3D`), parked on the side away from the lens at the cast.
  Fog: nothing if the caster's tile is fogged.
- Fireman's Carry (sigFiremansCarry:swap): the ambulance backs up to the tile the ally lands on, then drives off.
- Proof shots: /mnt/project-files/emergency-vehicles/.
- Hose Down (fin_firefighter, The Wave's script): the fire truck parked beside him, lights going, until the water lands —
  battle.js theWave director (`u.race === 'firefighter'` → `VFX.evFinEngine3D`, so the guest's replay draws it) + the stage viewer.
- Freeze! Police! (pzFreezePolice): a cruiser skids in broadside just behind the suspect, the far side from the officer
  (`_PZ_SIGS.freeze`).
- Lockdown (racePoliceLockdown): two cruisers nose to nose in a V outside the far side of the cordon (`_sigLockdown3D`).
- Book 'Em (police officer / time cop / sheriff finisher) already drove the cop car (`_sigBookEm3D`), untouched.
## THE SPIKE TRAP (2026-10-27, mondo: "let's add a spike trap spell, like rocky spikes from pokemon")
- data.js `raceSpikeTrap` "Spike Trap": Earth Abilities family, tier II, 50 MP, 1 AP, anomaly type, earth element, range 3.
  Existing rules only: kind placeTrap + Snare's trapType 'spike' (hidden from the enemy; the first enemy on a tile takes the
  trap's physical hit, dmg 40 + spell power = WEAK, and is Rooted 2 rounds) laid as a trapSize 2 footprint (the trapdoor's 2x2):
  four records, each tile springs once on its own. maxActivePerCaster 1 (a new patch replaces the old). Pays into the family's
  Rockslide (bonus vs Root). No new rule, no rule function changed.
- Look: mondo's Pit_Trap_Spikes (traps pack, `_TRAPS_SETS.spikes`, set(t) raises it out of the floor). Laid (owner's eyes only,
  on the sigil): each tile's stakes buried with their tips out (three-renderer.js `_trapsSpikesOnTile`, t 0.55). Sprung:
  `fire('spring', 'raceSpikeTrap')` → three-vfx-effects.js `_trapsSpikes3D`: the stakes burst up round the victim (rock debris +
  dust), stand, go back under. Online: the host keeps its own traps (online.js "HIDDEN TRAPS STAY ON THE HOST"); the spring
  reaches the guest through the fire relay.
- ONLINE GOTCHA (found in the two-seat check): the 'spring' relay beats the state-sync that moves the guest's unit onto the
  tile, so the guest's fog gate (online.js vfx3d, and `_pzSeen` in the effect) read the tile as fogged and dropped the snap for
  every trap. Every 'spring' now carries the victim's `uid`; the guest draws it when the victim is its own unit
  (`_trapsOwnVictim`). An enemy in the guest's fog still draws nothing (checked).

## THE SPACE PROPS — ASTRONAUT SPELLS (2026-10-27)
Four new Mission Control rows in RACE_ABILITIES.astronaut, looks in three-vfx-effects.js "THE SPACE PROPS" block (`_spc*`):
- SPACE LASER (T2, fire, magic 90, R6, Burn 2): descent def `sigSpaceLaser_descent`; the satellite slides into orbit dish
  down, charges and fires at 1000 ms. Altitude `_framedRise` ndcY 0.45, 2.4–3.2 tiles (higher went off the top of a close lens).
- LUNAR LANDER (T2, metal, dash 4, 80 per body, Stagger 1; was "Lunar Rover" on the Mars rover until mondo: "i meant the lunar
  lander"): the lander comes down, the astronaut stands on its porch, it hops him down the line and lifts off (`_RIDE_CASTS`
  vehicle mount, fly); `'sigLunarLander:dash'` = the exhaust blasting the dust off each tile, scorch at lift-off + touchdown.
- SPACE DEBRIS (T3, metal, physical 125, R5 3×3, ×1.5 vs Stagger): hull plates burn in, then a dead satellite lands on the
  middle at 1150 ms (`landMs` holds the damage till then).
- SHUTTLE LAUNCH (T4, fire, magic 160, self radius 1, ×1.5 vs Burn, cooldown 2): the shuttle stands behind the caster, ignites
  at 650 ms (`landMs`), climbs out of shot.
- ORBITAL STRIKE (look only): `_spcStationPass` flies the space station over the mark; the glint rides it. Altitude ndcY 0.62,
  1.8–6 tiles (4+ tiles was off the top of the battle camera).
Online: all ride fire()/fireGeometry and the relayed ride windup; checked host + guest on screen.

## THE KNOCK (2026-10-27, mondo: "is there like a falling backwards type animation ... instead of them just sliding")
Looks only. Every push / pull / fling still travels the same tiles at the same speed; the hit lands where it always did.
- One hook: battle.js `resolveForcedSlide` tags the ride `knock: 'push' | 'pull'` (pull = `stopBefore`, `toward` or the new
  `pull: true` opt, used by the gun door maw) and `'fling'` on arcThrow flights. `playSkyThrowFx` / `playVortexFlingFx` pass
  `knock: 'fling'` to `ThreeAnim.throwArc`. A self-move (`byUnit === target`, e.g. dashes) gets no knock.
- three-renderer.js `_knockBegin` / `_knockWant` own the body's clip for the whole ride (the old stagger was killed by the
  sprint/run clip on multi-tile shoves, which is why it looked like sliding):
  - FALL (fling, or a push of 2+ tiles / one that bounces off something): UAL2 `Hit_Knockback` (sprites.js slot
    `hitKnockdown`), time-scaled so the body is flat as it lands, lies 240 ms, then UAL2 `LayToIdle` (slot `hitGetUp`, ×1.3).
  - PULL: no forward-stumble clip exists in any library, so it is built: run/walk clip at ×1.45 with a 0.48 rad forward lean,
    body faces the way it is dragged, then a short catch on idle. Idle (not walk) during a rope/lasso wind-up.
  - STAGGER (1-tile clean push, flyers/airborne, rigs without the two clips): the existing `hitStagger`.
  - The body turns 4× faster to face the hit (back to the push, front to the pull). Any new walk order or death ends it.
- Online: `displace-anim` and `jump-anim` relays carry `knock`; throwArc flings replay through the relayed fx functions.
- Kill-switch: `window.EW_NO_KNOCK = true`.

## THE NEW PROPS (2026-10-28)
mondo's 21 requested props are in the spell looks (full list + facings: models-assets.md "THE NEW PROPS"). Spell-side hooks: `_npInst`
(an effect instance, null while streaming), `_npStage` on `_fireStage` (relayed beats: Shield Bash burst → `_sigShieldBash3D`, Monster
Serum burst → `_npSyringeInject`, biblestudy windup → `_npBible`), `_sigBuildShield` model-first, `_fx3LinkChain` hangs the voodoo doll on
the thread. Underfoot's foot now comes down at 700 ms (its `hitMs`), not 120. Looks only; the two data.js edits are projectile classes.

## THE DROP PICK (2026-10-28)
mondo: "for abduction beam, after i pick a target, the camera needs to go to an over the board view of the range i can drop them
so i can actually click a tile ... This goes for all similar spells". battle.js `_dropPickCamCheck` (called from state.js
renderIfDirty) frames the reach of a spell's SECOND click, once, when it opens, through `_frameSpellTilePick` (setTool's free-aim
tile-pick framing, now shared: TILE_PICK_TILT overhead + THE RANGE FIT + THE CLEAR FRAME refit). Covered: sky throw landing ring
(To the Moon, Abduction Beam, Dragon Toss, Infernal Hurl), Teleport's landing after its unit pick, the toss direction ring plus
where the body can end up (Horn Toss, Suplex, Fifty Times Its Weight). Viewer's own unit only, never CPU; a guest's grab arrives by
state-sync and frames on its own screen (nothing relayed). Re-arming the held throw from the list frames the ring again.
Camera only; the escape landing pick is a first pick and was already framed by setTool.

## THE REAL BODIES — finishers A–F (2026-10-28)
mondo: "why do a lot of the finishers still have really bad art or like bigger crappier versions of the unit? ... why not use
the actual juggernaut? ... Please fix all of the finishers visually or let me know which models are needed". Split in three
threads by race letter; this one owns the A–F races and every script they share with later races (weighing, changeling,
blurryFootage, rapture, orbitalDrop, theBloom, sleepParalysis, kissOfDeath, flashFrozen, upUpAndAway, theWave, shrinkRay).
- **three-renderer.js `unitDouble(uid, o)`** (`_unitDouble`): a skinned clone of the unit AS DRAWN (its gear rides along; a 2D
  race clones its sprite slab), own materials (transparent, fade-able), facing on an inner group, `play(slots)` on its own
  mixer from the unit's actions, `hideReal(on)` = `cineSetUnitFade(uid, 0/1)`. Also `raceActorReady(race)`,
  `cultMember(ts)` / `cultMemberReady()` (the Gathering's rig as an extra), `pyramidReady()` / `pyramidModel(h, o)`.
- **three-vfx-effects.js helpers** (after `_finBodyMesh`): `_finDouble(tx, ty, ts, o)` → a holder (feet at y 0 once the holder
  sits at ts*0.45; `o.slot`, `o.unit`, `o.hide` = take the real body off the board on the first tick); `_fdTick / _fdFade /
  _fdHide / _fdPlay / _fdTint / _fdFace / _fdOver / _fdWire / _fdHas`. The holder's `userData.onDispose` puts the real body
  back (`_sigDisposeGroup` calls it), so a cut-short cinematic never leaves a unit invisible. On the forge stage (no board
  units) the victim's double is a plain homosapien (`raceActor`), the hero's spot gets nothing (the stage draws the hero).
- `_finProp(key, h)` (weapon library / HQ catalogue model, feet on the origin), `_finLit(sheet, o)` (MeshLambert on a
  TERRAIN_SPRITES sheet — no flat colours), `_finUV` (tile a sheet), `_finTex`. `_FIN_WARM[race]` lists each executioner's
  props (`misc:`, `animal:`, `race:`, `wing:`, `cult:member`, `pyramid`, or a weapon/catalogue key); `_wpnDrip` warms them for
  the races on the board and `ThreeVFXEffects.finWarmPending(race)` says how many still stream.
- No `_finBodyMesh` capsule is left in an A–F script. Callers changed in battle.js: Shrink Ray fades the victim to 0 (its
  1/8 double stands in) and Sleep Paralysis passes `cx / cy` (the thing in the corner is the caster's own model).
- **MODELS STILL MISSING** (built from lit board sheets until mondo uploads one): body bag (No Mercy), trident (Poseidon's
  Wrath), beehive (The Swarm), scales of Ma'at + a heart (The Weighing), anvil + ray gun (Shrink Ray / Order Up), lasso
  loop (Boot Hill — the `rope` prop is a coil), crib (Lullaby), mirror ball (Space Disco, Last Call), brass oil lamp + coin
  pile (Three Wishes), corkboard + push pins (Wake Up, Sheeple), conveyor + robot arm + incinerator (Decommissioned),
  jetpack (Orbital Drop), goblet (Ascension Day), ice block + velvet-rope stanchions (Shatter), the Tower card + stone tower
  (The Tower), contract scroll (The Contract), dance floor (Last Call).
- **After the browser pass:** a double never carries the unit's x-ray twin (`_unitDouble` copies the engine flags
  `_ew_silhouette` / `_ew_shadowProxy` / `_ew_pickPillar` onto the clone node for node, because a clone drops them, then
  hides those nodes); before that a double standing in a crate, on a pedestal or behind the cork board drew its red
  see-through outline through the prop; and `cineSetUnitFade` (three-renderer.js) now hides a faded unit's own x-ray twin
  (restores it at 1), since that ghost shader ignores opacity. `_fdWire` is normal-blended (additive summed a dense mesh to a white blob). Shrink
  Ray's anvil fades over the last 700 ms as the victim fades back. Sleep Paralysis puts the corner behind the victim's back
  (from the double's yaw), where the face cam looks. Two inserts that sat on the body moved: Nine Lives' nine names are the
  'signal' console line, The Changeling's A HUNDRED YEARS is 'scripture' (top band).
- Before/after sheets: /mnt/project-files/finisher-visuals/af/ (one per race, 8 matched frames, live game vs this pass).

## THE REAL BODIES — finishers G–O (2026-10-28)
mondo: "why do a lot of the finishers still have really bad art or like bigger crappier versions of the unit? ... Please fix all
of the finishers visually or let me know which models are needed". Split across three threads (A–F, G–O, P–Z); this is G–O's 40.
Visuals only: no damage, timing (hitAt) or rule changed.
- Engine (three-renderer.js `_raceActor`): `tint(col, {map})` swaps every sheet for one terrain sheet (a statue / ceramic / a
  missing-texture checker) without a shader rebuild; `clip(plane | [planes])` cuts the model along world planes (the elevator
  doors' clip) — one plane = a half, two = a slice. `ride(on)` = the mounted straddle.
- three-vfx-effects.js "THE REAL BODIES" block: `_finRealBody(unit, ts, o)` (o.race/o.def = an extra that hides nobody, o.copy =
  a copy that keeps the uid), `_finCasterBody`, `_finRaceBody(race)`, `_finCopyBody('caster'|'victim')`, `_finCat(catalogueKey,
  size, {axis,tint})` for DOOR_HQ catalogue pieces, `_finTexBox/_finTexMat/_finTexUv/_finTexMesh/_finUvBox` for terrain-sheet
  solids. A pale, unsaturated tint on a real body = the body in rock.png (holder.userData.stone picks another sheet; o.noStone off).
  Each prop build keeps its old geometry as the fallback while the model streams.
- Per finisher (G–O): Through the Wall = juggernaut's own model through bricks_3 walls · World Cleave sword wpn · Kaiju Stomp = the
  kaiju model ×5 coming down · Haymaker fist wpn + earth model · Joust = the knight copy mounted on the horse, victim impaled ·
  The Trip = catalogue mushrooms + astral eyes · Neuralyzer = victim ghosts · Compactor metal/gunmetal · Danger Close / Ordnance
  missile wpn · Air Support ejection seat · Ack Ack Ack = Triangle UFO hood on gunmetal legs + the skeleton race · Top of the
  Tower = King Kong copy climbs · The Labyrinth rock_wall_1 maze + minotaur copy · The Bridge = mothman copy · Recruited rock
  headstone · Sacred Geometry real ghost · Naughty List wood rods + coal asteroid · Kraken copy in deep_water · Nessie = the
  loch ness model swims/rises · The Dose = machine elves copies · The Praying = mantid ×5, the victim cut in two (clip planes) ·
  Petrified = bricks_2 tower + stone gargoyles · Grave Robbery = ghoul copy digging, victim copy's hand, xmas wreath · Fee Fi Fo
  Fum = fist wpn + xmas loaf · Garden Variety = victim turned ceramic gnome (enamel) + gnome copy mowing · Baphomet's Rite = cult1
  chanters + goatman ×3 · Pile On = the caster race horde (24 real, 40 stand-in, for weak PCs) · Eruption mountain/obsidian cone ·
  The Probe metal table + the victim sliced in three (two clip planes per piece) · Half Measures = the halfdemon's own model cut
  down the middle, the demon half red with horns/wing · Possessed Photo = victim + ghost models pressed flat into the print ·
  Corrupted Save = the victim model in the checker, then in cyan wireframe · Drive-By = the gangster leaning out of the cadillac ·
  By Order Of wood rollers / wax seal · Hit and Run lit airbag + tyre · Spirit Bomb's LEND ME card off the fighter's body.
- GOTCHA: the export `finSetCast` must be on the ThreeVFXEffects API or every real body silently falls back (the first capture
  pass showed only stand-ins). A fake `.material` on a Group needs `dispose(){}` or _sigDisposeGroup throws at the end.
- MISSING MODELS listed for mondo (never generated): tripod fighting machine, lawnmower, parachute, shovel, pigeon, open hand,
  skyscraper, headstone. Also in /mnt/project-files/spell-vfx-audit/fix/MISSING_MODELS.md.
- Captures: /mnt/project-files/finisher-visuals/ (before/after sheets, harness /mnt/project-files/spell-vfx-audit/).

## THE FINISHER LOOK, PASS 2 — P–Z (2026-10-28)
mondo: "why are there those cheap looking rectangular light rays when this game has actual light rays and vfx ... these finishers
are supposed to be the ultimate moves ... and why does hail mary use the homosapien model?"
- The cheap rays were the finisher banner's flat CSS backdrop (`.ews-fx`, a rotating repeating-conic-gradient per type).
  styles-cinematic.css `.ews-overlay.ews-fin .ews-fx { display: none; }` — off for EVERY finisher (A–Z share the banner).
  three-vfx-effects.js `_sigSpeedLinesFx` (the flat 2D rush-line canvas) also returns while a finisher banner is up.
- The real rays: three-post.js `ThreePost.rayBeat({x,y,z,color,strength,inMs,holdMs,outMs,ifIdle})` → `{move(x,y,z), stop()}`
  aims the screen-space Light Rays pass at a world point for a beat (stronger of beat/slider wins, capped 1.5; WebGL + WebGPU
  share the uniforms). three-vfx-effects.js `_finRays` / `_finRaysAt(tx,ty,o)` (export `finRaysAt`) / `_finLight` (ThreeVFX.flashLight).
- battle.js `_FIN_RAYS` (after `_finPlayCinematic`): per-sig rays during the strike (Be Not Afraid, Valhalla, Observed, Full
  Moon, The Ruler, Farewell Tour, Book 'Em) + a short burst on the hit for every finisher the viewer can see. `_FIN_RAYS_OWN`
  = scripts that drive their own (Excommunicated). Strengths are scene-dependent: 0.25–0.45 keeps the frame from washing.
- `_finShaftMat(color, o)`: the energy shader (`_sigEnergyMat`) as a drop-in for a flat MeshBasic cone (opacity setter, colour
  synced). Used for: Be Not Afraid beam, Full Moon moonbeam, Megazord beam, Valhalla bifrost bands + bolt, Observed gaze,
  Book 'Em spot, Farewell Tour cone, Excommunicated column + core.
- Excommunicated: rays from the church's rose window during the rite, a warm door light, then a white light, a ray burst and
  `_sigLightPillar3D` on the hit; the rays ride the church as it lifts.
- Split the Arrow: the halves are two `_finCopyBody('victim')` copies, each behind a material clip plane that rides with its
  half (`ThreeRenderer.useLocalClipping()` turns on renderer.localClippingEnabled). Half-capsules only as the fallback.
- Hail Mary: the homo sapien referee is gone (`REF_RACE = null`, an empty stand-in keeps the script's arm refs). No referee
  model exists; mondo was asked to pick one (police officer / mime) or supply one.
- Captures: /mnt/project-files/finisher-visuals/pz2/.

## THE FANGS (2026-10-28)
mondo uploaded `Assets/animals/top_fangs.glb` ("a top row of teeth and gums to replace the current jaw for bite
animations/spells ... flip it to make the bottom one and animate them separately"). It is `_WPN_MODELS.fangs` (axis
'flat', matte bake: the Meshy export is metallic 1; tex cap 1024) and `_fangsMouth(w, op)` in three-vfx-effects.js builds
one mouth: the top set as authored (front teeth +Z, teeth down) and the same file flipped (scale.y -1, 0.92 size so it
shuts inside the top one), each on its own hinge at the back. `M.set(gap, openUp, openLo)` parts and swings the two jaws
separately; `M.fade(f)`. Wearers: `_sigJawsBite3D` (Bite, Pounce, Feral Dive, Blood Frenzy, Savage Rend, Infectious /
Ghoulish / Love Bite, Venom Fang, Jurassic Jaw, Apex Pounce, Maul, Death Roll, Blood in the Water, Feeding Frenzy, Ammit
Devours), Gnash (`nrGnash`, faces the lens), Abyss Jaws, Ghoul's
Supper + Devour Mankind (`_goJaws`, rows carry `userData.hinge`), the Anubis finisher (The Weighing's Ammit) and the
Dreameater finisher's maw. The built jaws stay only while the file streams (the battle's library warm loads it).
The model keeps its own colours (the per-spell gum/tooth tints only reach the built stand-in); each spell's colour
still rides on its circle, maw glow, flash and sparks.

## SEE THE TARGET GET HIT (2026-10-29, the 10-28 VS CPU playtest shots 7, 8, 9, 10 + bug 2)
mondo: "need to see target getting hit", "not sure how to make it pick the best angle or avoid stuff that covers the
screen", "how do we make the floating text stay on screen? Is that a floating text issue or a camera framing issue or both?"
Answer: both. Camera + looks only, no rule changes. Kill switch for the angle: `window.EW_NO_CLEAR_ANGLE = true`.
- **THE CLEAR ANGLE** (three-camera.js `_clearAngle`, probe `ThreeCamera.clearAngleState()`): during a spell shot that is
  ABOUT its subjects (pivot near them, tilt ≥ 45°) the rig tries yaw offsets 0, ±30, ±55, ±80, ±110, ±145, 180 and keeps
  the cheapest: a subject's screen box covered by a nearer body (the caster's own back was the Big Kick "wrong enemy"),
  two sight lines (45% / 85% of the body) blocked by ground/walls, the eye inside ground or a model, plus a small cost per
  degree away from the director's angle. Re-checked every 400 ms, switches only if clearly better, eases 0.22 s, lands at
  once on a hard cut; a new shot starts from the director's own angle. Subjects/bodies come from battle.js
  `_cineArmFrameGuard` (`G.api.subjects()` = caster in the cast phase, else up to 4 hit victims, first one weighted 1.5;
  `G.api.bodies()` = every visible unit's {x, z, foot, top, r}). Fog: hidden units are left out (`_cineActorVisible`), so
  host and guest can pick slightly different angles under fog; the angle never uses a fogged unit, so nothing leaks.
- **THE HEAD ROOM** (`_cineGuardUnitPts` + `_frameGuardSolve` per-point windows `{t, b, h}` in NDC): the primary victim's
  head must sit below 36% from the top and its feet above the bottom 26%, inside the middle 62% across; other victims keep
  the head room only. It used to frame the victim high, right under the letterbox and the score plate.
- **THE SAFE FRAME** (battle.js `window._ewFloatSafeRect`, three-renderer.js `_floatStep`): every floating pop (numbers,
  BROKEN / RESIST / tags) is kept inside the screen, below the action-cam letterbox bar and under the score plate; pops in one
  column move together so stacks stay stacked. The spell preview's own clamp (`ctx.keepIn`) is untouched.
- **THE HUD WALLS** (2026-11-07, zones/traps playtest: "⛰ HIGH GROUND! ×1.2" / "🜃 IN THE AIR ×1.25" over a flyer in the
  top-right corner sat under the P2 bar, the match info line and the achievement toast; the HUD draws OVER
  `#floatTextOverlay`, so it read as cut off). `_ewFloatSafeRect` now returns `walls` (padded boxes of `.ew-scoreboard`
  whole, `.ew-matchmeta`, `.ew-ap-press`, `.ew-turn-col`, `.ew-clog`, `.achieve-toast`, each only while shown) in place of
  the score-plate-only ceiling. `_floatStep` takes one unit's stack (one box round all its pops) and steps it the shortest
  way clear of every wall (down / up / left / right / a corner, inside the frame); last frame's step wins a near tie so a
  rising stack does not flip sides. Covers every pop kind (all the ×N words, numbers, statuses), not only the terrain ones.
- **THE LINEN** (three-vfx-effects.js `_afWraps3D`, Mummify, shot 9): it was not a loading issue: the wraps were 42 flat
  code-drawn rectangles. Now ONE continuous lit bandage (a helix ribbon, 7 overlapping turns shaped feet→chest→neck→head)
  in the creator's canvas fabric sheet from R2 (`getFabricTextureUrl('canvas')`), sized from the victim's drawn height and
  footprint, the turn being laid stands off the body and pulls in. The sarcophagus now turns with the camera every frame
  (it was placed once from the cast close-up's eye, so the hit shot looked into its back and saw no victim). Same timing.
- Big Kick's push worked in the repro (5,5 → 5,3); the playtest's "never pushed" was not reproduced.
- Before/after sheets: /mnt/project-files/spell-camera-hit/.

## THE BLIGBLOG + THE SPY SIGNATURES (2026-10-29)
- three-vfx-effects.js block "THE BLIGBLOG + THE SPY SIGNATURES": Goop Ray = the plasma gun in hand, a wobbling goo ball,
  goo shell + puddle + bubbles; Gibberish = BLIG!/BLOG? speech bubbles and spirals over each head, lavender floor rings;
  Zap Zap Zap = plasma gun 3 shots, three zigzag tube bolts (the last fat) + shock ring; Lipstick Pistol = a gold/red
  lipstick, the bullet model + red streak, a 💋 on hit; Spiked Martini = a martini glass to the lips, the gin turns green,
  the glass smashes, stars orbit; Garrote Watch = the pocket watch model behind the shoulder, the wire loop at the neck.
  All through fire() (the guest sees them).
- Return to Sender (`_sigReturnToSender3D`, director `returnToSender` in battle.js): the spaceship misc model comes in
  over the caster and hovers (hull ts*0.45 high, hover ts*2.8), an energy-shader tractor beam lifts the victim's own
  model aboard, the ship shakes, ejects them from the stern as a shooting star into a crater; ship leaves along its nose.
  Camera: god shot → crane up the beam → god shot → crater crane → end cap; all fog-gated (a fogged victim keeps the
  board camera). Proof sheets: /mnt/project-files/bligblog-spy-signatures/.

## TRICK OR TREAT GETS THE PACK CANDY (2026-10-29)
Jack o' Lantern's Trick or Treat (`goTrickOrTreat`, rule unchanged: warCry, +1 stage of one random stat to every ally within 3)
now draws mondo's Halloween pack (models-assets.md "THE HALLOWEEN PACK"): the candy bowl heaped with sweets rises in front of
Jack, tips toward the team, and his real sweets (`_HW_SWEETS`, 12 pieces) arc out — two to every ally the rule reaches (the
caster's team, Manhattan ≤ the aura, FFA = Jack only), three spilled at Jack's feet. An ally on a fogged tile gets no candy
drawn (no position leak to the guest). The grin over Jack is the pack lantern (see THE PUMPKINS below).
Pack off / still streaming: `_goTrickOrTreatRing`, the old procedural wrapped sweets. Proof: /mnt/project-files/trick-or-treat/.

## THE PUMPKINS (2026-10-29, mondo: "i want the pumpkins to be used a lot in the jack o lantern's spells and animations with custom animations")
Looks only, no rule / number / status change. The Halloween pack's carved jack-o'-lanterns (`_PK_LANTERNS`: Pumpkin_03001 the evil
grin, Pumpkin001, Pumpkin_01001, Pumpkin_02001, each with its `…002` lid) and whole pumpkins (`_PK_WHOLE`), cut by
ThreeRenderer.halloweenClone and warmed on the loading card (`_PK_NODES`). three-vfx-effects.js "THE PUMPKINS":
- `_pkLantern(h, o)`: grin turned onto +Z (the file carves on +X), the lid on its own hinge at its back edge (seated: the file hovers
  it over the opening), `L.open(rad)` / `L.lift(dy)` / `L.light(k, el)` (candle flicker) / `L.set(fade)`. The candle = the shell's
  INNER skin (the shell is modelled thick; `_pkSplitGeo` puts the inward faces in group 0, drawn first in the candle's colour), so
  the carved face and the open top glow and the outside stays the pack's pumpkin. A glow sprite over it washed it yellow: don't.
- THE LANTERN: every Jack o' Lantern windup (`_pkStage` on the relayed stage beat, so the guest draws it; fog-gated by the caster
  tile) holds a lantern at his shoulder, lens side, lid tipping open, candle in the spell's element colour (`_PK_TINT`), embers.
  Trick or Treat skips it (its own big lantern).
- THE PUMPKIN SHOT: a Jack bolt (Fireball and any other bolt but Devil's Coal) carries a small lit lantern along its tracer
  (`_pkBolt` in _fireBoltMapped; not when the shooter is fog-hidden).
- Up the Apple Tree: three whole pumpkins push up out of the ground round the target with the roots, rock, sink with the tree.
- Trick or Treat: the grin over Jack is the evil-grin lantern; its lid blows off and flips back as the treats come out
  (`_pkGrinTick`, both the candy-bowl path and the ring fallback).
- Devil's Coal: the coal rides in the lantern (green candle) and the lantern bursts on the target (`_pkSmash`: lid flies, shell
  slumps, orange chunks + seeds).
- Meteor cast by a Jack o' Lantern: the rock is a giant burning lantern (`_spawnMeteorSphere3D`, caster via _sigCasterPos, fog-gated).
- His finisher Trick or Treat (graveRobbery stage, `jack: true` only for fin_jack_o_lantern; the ghoul's and undead's are untouched):
  four lanterns climb out at the plot's corners and flare on the hit, the evil grin drops at the headstone's foot.
- The party builder stage knows the hero now (`VFX3D.stage.enter({ race: fn })`, three-renderer.js `_cvStageRace`), so the preview
  shows all of it. Proof: /mnt/project-files/pumpkins/.
### TRICK OR TREAT v2: HURTS ENEMIES, HEALS ALLIES (2026-10-29, same thread)
mondo: "i think trick or treat should be an aoe that heals allies AND damages enemies. the pales can be used in the spell"; he
picked the FLAT heal (not a drain) on the card. Row: kind 'aoe', aoeOriginSelf, aoeRadius 2 (5×5, Cataclysm Stomp's tier-2 size),
dmg 70 magic, NEW key `aoeAllyHeal: 70` — battle.js _applyAoeDamage heals every ally on the area's tiles (the caster too; FFA = the
caster only) the healAll way (aoeAllyHealAlliesOf / aoeAllyHealAmountFor: heal power + hourglass, capped at missing HP), whether or
not an enemy was hit; forecast (_forecastSpellInto aoe branch, `helped` now declared at the top), ai.js area score (+ heal value;
castable for the heal alone), data.js spell power (×2.4 like a heal zone), spellHasHeal, the 'heal' upgrade fit, auto desc, POWER_FIELDS.
The random stat buff is gone. Look: the trick-or-treat pails (_HW_PAILS: pumpkin / black / pink in turn) drop upside down over
every enemy in the area onto the hit (_GO_SIG.goTrickOrTreat.hitMs = 650, the damage + heal wait for it), the sweets land on the
allies at the same beat. Known: a flying enemy's pail lands at ground-unit head height. Proof: /mnt/project-files/trick-or-treat/
trick_or_treat_v2_heal_and_damage.jpg (VS CPU: forecast +23/+70/+4 heal, −147/−276; log Bigfoot 289, Mech 133 + 96 shield).
## THE HALLOWEEN COFFINS (2026-10-29)
mondo: "There's a coffin_01 that can be used for mummy spells and coffin that can be used for a vampire spell animation (it has
a cross on it). There's body and body_01 that are like wrapped up bodies that could be used for mummy spells." Looks only, no
rule / timing changes. three-vfx-effects.js block "THE HALLOWEEN COFFINS" (`_hwc*`, on the shared loader
ThreeRenderer.halloweenClone, models-assets.md "THE HALLOWEEN PACK"; warmed on the loading card via `_HWC_NODES`).
- `_HWC_BOX` = each piece's box in the file (cm). Lengths run along Z with the head at −Z; a coffin's open top is +Y; the lid
  sits on its box at the file's own place. `_hwcCoffin(kind, len, {deep, lift})` stands a coffin on its foot (head up, open side
  to +Z) with its lid on a hinge down the right edge (`lid(t)` 0 shut .. 1 open). `_hwcBody(which, len)` = lying body, feet at
  the origin; `sit(true)` swaps in the file's own sitting piece (Body001 / Body_01001).
- EMBALM (mummy): Coffin_01 + Coffin_Top_01 stand up round the victim (depth stretched to the drawn body's footprint, turned with
  the camera every frame), lid swings shut at the seal (e+700), sinks with the victim sealed in. Replaces the sarcophagus LID
  only in Embalm (that lid stays the stand-in while the file streams); the sarcophagus stays in Curse of the Tomb, ENTOMBED and
  Mummify.
- CURSE OF THE TOMB (mummy): Body + Body_01 lie either side of the opened sarcophagus (from the eye), feet toward the eye, and
  sit bolt upright at 520 / 690 ms; down with the tomb.
- MIST FORM (vampire, raceMistForm only, from _fireTeleport): Coffin + Coffin_Top (the cross) comes up on her OLD tile, open,
  the cross lid shuts at 520-670 ms (the escape shot holds that tile ~1 s), sinks. Gated on `_pzSeen(old tile)`, so a fogged
  guest sees nothing and the landing is never shown.
Proof: /mnt/project-files/halloween-coffins/.

## THE SEVERED PARTS (2026-10-29)
mondo (the Halloween pack): "There are severed body parts that i want to be used for gory spells and necromancer and zombie and
undead and ghoul etc. Custom animations and blood for those." Looks only: no row, rule, number or timing changed.
three-vfx-effects.js block "THE SEVERED PARTS" (`_bp*`), on the shared loader ThreeRenderer.halloweenClone (models-assets.md
"THE HALLOWEEN PACK"); the ten `Body_part*` nodes are warmed on the loading card (`_BP_WARM`).
- Pieces: `_BP_NODES` head/skull/arm/leg/heart/meat/guts(4), sized by `_BP_SIZE` (longest side in tiles). `_bpPiece` scales +
  centres a clone; `up` turns the dense end (hand, foot) to +Y via the cached principal axis `_bpAxis`.
- `_bpTumble` = the one physics: ballistic + drag in REAL time (sub-steps, so a slow frame never slows the fall), a blood-glob
  trail, one bounce with a splat (`_bdSplat` / `_bdGlobs` / THE GORE's `_bloodStainer`), lies ~4.5-5.5 s, sinks + fades.
  Off-board pieces just fade.
- Hook: fire('burst', id, {tx, ty, sx, sy}) → `_BP_ON_BURST[id]` (the staging beat battle.js fires on the hit; online.js relays
  it, so the guest sees the same parts). Fog: nothing is drawn on a tile `_pzSeen` says the viewer can't see.
  · TEAR (`_bpTear`, from the victim's DRAWN body via getUnitWorldPos, away from the caster): Ghoul's Supper, Cadaver Claws,
    Rotting Claw, Gnash, Eaten Alive (5 pieces); the shared rows Ghoulish Bite, Frenzy, Terror Pounce, Infectious Bite tear
    ONLY when the caster is one of `_BP_DEAD` (zombie, ghoul, undead, necromancer, flesheater) — `_bpDeadAt` falls back to the
    acting unit when a charge moved the caster off its cast tile.
  · HANDS (`_bpHands`, arms rise hand-first out of the floor, clutch, sink): Grab (1), Grave Grip (2), Rigormortis (4 in the 3×3).
  · FEAST (`_bpFeast`, pieces arc out of the remains into the eater's mouth): Cannibalize, Carrion Feast.
  · RAISE (`_bpRaise`, 8 pieces climb, circle, slam together): Raise the Dead.
  · STREW (`_bpStrew`): Plaguefield rains pieces; Shambling Horde kicks limbs away from the caster.
- Finishers (wrapped sig functions, only for the dead races, never on the stage preview): The Pile-On (zombie, a big tear),
  Feeding Time (flesheater, the devoured staging), Grave Robbery / Six Feet Under (ghoul / undead, a hand left out of the filled grave), Recruited
  (necromancer).
- Pack off (EW_NO_HALLOWEEN_PACK) or a piece still streaming: nothing drawn, the spell's own look + blood stay.
Proof: /mnt/project-files/severed-parts/ (Plaguefield rain, Grab hand, Terror Pounce tear).

## THE OIL BOMB (2026-10-29, mondo: "make the explosion for casting fire on goo/ooze/oil look better more like a bomb explosion")
Look only: battle.js `_reactFireOil` (fire / lightning on goo, ooze or oil) keeps its damage, burn, scorch, burning tiles and
timing. Its old look (a heavy shake + playAoeRing r2) is now the shake + `VFX3D.fire('oilBlast', spell.id, {tx, ty, hitTiles})`,
three-vfx-effects.js `_oilBlast3D`: Place Bomb's own recipes (`placeBomb_impact_tile` on every slick tile, the big
`placeBomb_impact_center` on the lit tile and on every sixth tile of a long slick, three extra at most), each tile going off
40 + 70 ms per step (Manhattan) after the spark, plus the opt-in quarks fire burst the bomb gets. Rides VFX3D.fire, so online.js
relays it (hitTiles are fog anchors); a tile the viewer can't see draws nothing. Proof: /mnt/project-files/oil-bomb/.

## THE TRAP SPRING — Tesla Coil (2026-11-01)
mondo: "I feel like the tesla coil doesnt go off or get triggered or maybe there is just no lightning animation. It needs
to be really obvious when a trap goes off and have vfx on par with other spells, as well as spell camera. Start with tesla
coil". Checked in a real browser (spell-vfx-audit harness): it NEVER went off on a step, for two reasons, both fixed:
- data.js `raceTeslaTrap` had no `blocksMovement: false`, and battle.js deployObject defaults every deployed object to
  blocking its tile, so no enemy could ever step onto the coil ("Invalid move."). Now `blocksMovement: false` (like Spring
  Snare). Scrap Mine and Jack-in-the-Box have the same gap (not changed: mondo said Tesla first).
- battle.js `_chainFuses` set `trap._detonated = true` before calling `detonateDeployedObject`, whose own first line
  returns on `_detonated` — so a stepped-on blast trap logged "triggers" and did nothing (no damage, no look, the coil
  stayed). The blast branch now lets detonateDeployedObject mark it; the status-snare branch still marks it itself.
- `detonateDeployedObject(obj, src, fx)`: fx = { fxDelayMs, victimId, noCam }. A step's walk tween still carrying the body
  (`_walkTweenLeftMs`) delays the look, the camera and the victims' numbers (`_floatHoldUntil[unitId]`, read in
  showFloatingTextForUnit so the deferred pop still relays). The damage itself lands at once, as before. A contact throw
  delays its look to beat 2 of the throw's own support shot (`_spellFocusCamera` result) and takes no extra shot.
- `springCam: true` on a row = `playTrapSpringShot(x, y, {victimId, spellId, name})`: letterbox + name, a hard cut to a
  low 3/4 angle in front of the body on the trap (`cineLowTile`), slow push, restore after ~1.7 s; a heavy shake on the
  discharge. online.js relays it ('trap-spring-cam'); each screen's own fog / concealment gate decides.
- three-vfx-effects.js `raceTeslaTrap:detonate` rebuilt: mondo's tesla coil GLB (`_wpnInstance('teslaCoil')`) stands on
  the tile through the discharge, its crown charges (~280 ms corona + glow + ground crawl), then a thick channel into
  every body in the blast (re-strikes, flash, cage, scar), thinner arcs to empty tiles, a shock ring, overload sparks,
  the coil fades. No full-screen layer.
- mondo 11-01 "the coil should match place bomb": row flag `sparesOwnTeam` (Tesla Coil only) — detonateDeployedObject, the
  forecast and the discharge look (fireGeometry extra.own) skip the owner's team, like Place Bomb.
- mondo 11-01 "yes they should match too": Scrap Mine + Jack-in-the-Box rows get `blocksMovement: false, springCam: true,
  sparesOwnTeam: true` (both had the same blocked-tile bug: no enemy could step on them).
  - `raceScrapMine:detonate`: the landmine GLB back on the tile for a 180 ms click (hop + red blinking lamp), then the
    fireball, a lite burst on each foe in the 3×3 (extra.own skipped), and steel plates + nails flung out tumbling and
    bouncing on the floor.
  - `_afJackPop3D` (THE SPRING, mondo: "make a spring shape and stretch and compress it"): the coil is a TubeGeometry helix
    whose vertices are moved per frame along their own centreline point (wire keeps its thickness; a squashed coil bunches
    its turns). Wind-up 200 ms (crank spins, box shivers), pop from squashed on an underdamped spring (ζ 0.16, ω 15/s:
    overshoot ~1.6× rest, recoil ~0.6×, bobs to rest) with a lagging sway, sinks back at 1750 ms. The box sits off the
    victim's side (its facing) so the body doesn't hide the coil in the spell shot. The old pop shadowed the coil mesh with
    a number (`var spring = …`), so it never stretched.
  - three-renderer.js `_buildJackBox3D`: the painted box + crank on the board (it was the red trap marker quad).

## THE FLIPBOOKS — the Blender pilot on Fireball + Meteor (2026-11-03)
mondo asked how Blender could give the spells AAA detail; research doc (Claude Doc "Blender for Entropy Wars spell VFX")
found every smoke/fire/dust/explosion particle is ONE canvas-painted still. He picked "Pilot on Fireball + Meteor".
- **The sheet:** `bake-vfx.py` (repo root) runs a Mantaflow fire + smoke sim in the FULL Blender 5.2.3 build (pip's `bpy`
  module crashes in Mantaflow: `LevelsetGrid has no attribute setConst`) and Cycles renders 64 transparent frames; the
  sheet keeps 60 (8 x 8 cells of 128 px, 1024 px, ~0.5 MB). Repo copy `Assets/Sprites/vfx/fb_explosion.png`, R2
  `Assets/Sprites/vfx/fb_explosion.png` (NOT picked up by sync-zip.js: add it to the zip by hand at that path).
- **three-vfx.js THE FLIPBOOKS:** `_FLIPBOOKS` lists sheets (cols, frames, cell, blend, `lift` = how far below the cell
  centre the blast sits, 0.32 here). `_fbLoadAll` (at atlas build) cuts the sheet into one CanvasTexture per frame
  (`_hiResTextures['fb-explosion#N']`), so a flipbook particle is a plain pool particle whose sprite key steps through the
  frames over its life (tick: `p._fb`, `fbFrom`/`fbTo` = the slice of the sheet). No shader: the instanced batch groups by
  frame texture, the per-particle path swaps `material.map`; both renderers draw it (checked WebGPU-on-WebGL2 + classic).
  Not ready / failed / `window.EW_NO_FLIPBOOKS = true` → spawn() returns null and the caller keeps the old look.
  API: `ThreeVFX.flipbookReady(key)`, `ThreeVFX.flipbookInfo(key)`.
- **three-vfx-effects.js THE FLIPBOOK PILOT** (end of module): `_fbBlast(F, o)` puts one blast in a frame, a little
  BEHIND the body from the lens (`_nbCamDir`) so the victim draws over it. Fireball: `_fpBurst(..., fb)` (only spell id
  fire1) plays frames 0-60% at 2.3 tiles and drops the painted explosion-orange blobs + `_fpSmoke` puffs. Meteor:
  `_spell3DGeometry.meteor` wrapped: one 3-tile blast at the centre (full sheet, 2.1 s) + up to 4 smaller ones on seen
  tiles of the strike; `fbMeteor_descent` / `fbMeteor_impact_tile` clones (meteor_impact_tile itself is shared) tag the
  painted smoke layers `ifNoFb: 'fb-explosion'` (`_spawnEffect` skips a layer whose flipbook is ready).
- Online: both live inside the relayed fire() intents, so the guest plays them; `_pzSeen` keeps fogged tiles empty.
- Proof sheets: /mnt/project-files/blender-vfx/ (fireball_before_after.jpg, meteor_before_after.jpg).
- **THE SHARED KINDS (2026-11-03, same day; mondo: "the shared smoke, dust, and embers are still there so the fireball
  and meteor mostly look the same. Go ahead and give them the same treatment"):** read as game-wide. Two more sheets from
  `bake-vfx.py` presets: `PRESET=smoke` (a SMOKE-only Mantaflow puff, grey volume, sheet `SHEET=whiten` stretches the lit
  side to white) → `fb_smoke.png` (16 frames, 4 x 4 of 128 px), `PRESET=fire` (a steady flame, volume EMISSION on black,
  `SHEET=glow` turns brightness into alpha) → `fb_ember.png` (16 frames, 4 x 4 of 64 px). three-vfx.js `_FB_KINDS`: every
  sprite-pool spawn of `smoke`, `smoke-soft`, `dust-puff` (→ fb-smoke, tinted by the kind's `_spriteMap` colour, which is
  the colour the painted texture carried; opts.tint is multiplied by it) and `ember` (→ fb-ember, its own colours) plays
  the sheet; `op` = the painted texture's peak alpha, `grow` = size so the puff fills like the billow, `jit` = random
  start frame. Thinning/tumble/blend stay keyed on the kind. World decals + w0/h0 quads keep the painted still. Same
  kill-switch `EW_NO_FLIPBOOKS`. Both PNGs go into the sync zip by hand (Assets/Sprites/vfx/).
- **THE SMOKE FADE (same day; mondo: "the smoke kinda just disappears and doesnt fade away properly"):** the first
  fb_smoke sheet stopped at sim frame 32, while the puff was still dense, so the particle's linear opacity fade read as a
  dense puff blinking out. The sheet now runs to sim frame 47 (step 3), ending on the sim's own dissolve, with a ROUND
  vignette (`_edge_fade`, full inside 0.6 of the half-width) instead of the square edge fade, so a puff that reached the
  sim box thins into a soft round rim. `_opAt` gives shared-kind particles (`p._fbSoft`) a smoothstep fade, flat at both
  ends. The sheet URLs carry `?r=2`: R2 asset URLs have no ?v= token, so bump r on every re-bake.
- **THE SMOKE DISSIPATES (2026-11-05; mondo: the Blender smoke "cuts off abruptly at the end", "start all over"):** the
  real pop was the Fireball / Meteor BLAST (`_fbBlast`), which #830 never touched: fb_explosion's last frames are still a
  solid cloud and the blast was let go at 85 % (Meteor 70 %) opacity right there; fb_smoke's last frame is also still
  217/255. No re-bake (the Fireball/Meteor thread owns new explosion sheets): three-vfx.js now gives a flipbook particle a
  TAIL (`opts.fbTail` = share of the life after the sheet; `_FB_TAIL_KIND` 'fb-smoke' 0.35 for the shared kinds; `_fbBlast`
  `o.tail` 0.45). The sheet plays over the life before it; in the tail the last frame reached steps through 8 dissolve
  textures (`_fbDisKey` 'fb-x#N~L', made from that frame's pixels + a fixed 3-octave value noise: the fringe and thin wisps
  go first, holes open, the core goes last, a growing blur), it rises (`opts.fbRise`) and its opacity eases to exactly 0.
  `_FB_DIS_WARM` builds the usual end frames' steps after the sheet is cut (one per 30 ms). Sheet def `feather` (fb-explosion
  0.1) softens the cell border so a cloud that touched the render box has no straight edge. `_fbBlast`'s o.ml / o.grow /
  o.op1 still describe the sheet's part (same speed, size and opacity at the sheet's end); the tail is added on top
  (Meteor's big blast 2.1 s -> 3.8 s). Before/after strips: /mnt/project-files/smoke-fade/.
- **THE SPELL SIMS (2026-11-05; mondo 11-03: "we're using the same fire flipbook for a fireball and a meteor? ... make new
  blender vfx for fireball and meteor"):** the 11-03 thread that started this lost everything with its machine (nothing was
  pushed); redone from scratch, know-how in docs/BLENDER_VFX_GUIDE.md. Four sims of their own (`bake-vfx.py sim`, presets
  `fbhit` `mblast` `fbfly` `mtail`), each rendered in TWO passes of one cached sim: `-smoke` (lit smoke, normal blend) and
  `-glow` (the fire's emission on black, brightness -> alpha, ADDITIVE, a hair nearer the lens). `sheet2` cuts them; the
  one-shots END EMPTY (short log dissolve in the sim + an alpha ease over the last quarter; it prints the last cell's max
  alpha, 0), so they play to the end with `fbTail: 0`. Sheets on R2 `Assets/fx/sprites/fb_<sim>_{smoke,glow}.png` (repo
  copies Assets/Sprites/vfx/), three-vfx.js `_FLIPBOOKS` `fb-<sim>-<pass>`; `ThreeVFX.flipbookFrame(key, i)` hands one cut
  frame to a sprite. three-vfx-effects.js THE FLIPBOOK PILOT: `_fbSim(F, key, o)` (one blast, both passes), `_fbTrail`
  (a looping sim on two sprites riding a body: `center` = the sheet's `head`, `material.rotation` = the flight's direction
  on screen, eased), `_fbMeteorTail`.
  - Fireball (fire1): FLIGHT = `fbfly` (a flame ball in a head wind, flames licking back) replaces the halo + the painted
    grass-fire stream + the flame particles (the white heart stays, smaller; fewer smoke puffs). HIT = `fbhit` (a lumpy
    yellow-orange ball that balloons, licks out and rolls up into light grey smoke) in place of fb-explosion.
  - Meteor: the falling rock gets the `mtail` tail (a burning rock in a strong wind: red flames + thick dark smoke,
    ~4.6 tiles long, pointing back up its path); the landing = `mblast` (a wide red dome on the floor, a brown dust ring
    rolling out along the ground, a fire stem rising into a column) at the centre + up to 4 smaller ones on seen tiles.
  - fb_explosion.png (the pilot sheet) is no longer loaded; the file stays on R2. `_fbBlast` + its tail stay for any
    future caller. Online: all of it runs inside the relayed fire() intents (`_pzSeen` keeps fogged tiles empty).
  - Two traps found baking: changing the domain's materials after a REPLAY bake frees the cache (passes switch the view
    layer's `material_override`); Mantaflow's `color` grid renders near-black in Cycles 5.2 (one smoke colour per sim).
- Next (only on mondo's say): flame, explosion-orange, element noise set for `_sigEnergyMat`, VFX mesh kit, baked noise
  for the burning-tile raymarch.

## THE PROPS IN THE HAND + THE WHIP CRACK + THE GEAR ON THE BODY (2026-11-03, character-models-plan.md row 24)
mondo: "how do we put these models both in the character creator and in the game for spells (like whip crack)". The Meshy pieces
#47-72 (made through the Meshy API, row 15) are on R2 `Assets/props/<name>.glb` — each is the optimize-assets.js `--size 512` output
(meshopt + WebP) shipped under the plain name (no original beside it; every GLTFLoader decodes meshopt).
- **_WPN_MODELS** (three-vfx-effects.js): potionFlask, scalpel, wrench, blowpipe, phone, handMirror, camera, milkCookies, cup, halo,
  wand, staff (matte bake) + `whip` (`rigged`: cloned with SkeletonUtils). The battle's loading card warms them with the rest.
- **_HELD_PROPS** (spell id -> { key, m metres, grip }) + `_HELD_BY_RACE.wizard` (the wand on every non-finisher cast). On the windup
  beat (`_heldStart`, fire('windup') carries `uid` + `holdMs`) the prop is cloned at `m` metres (ThreeRenderer.unitPropMetre) and
  handed to **ThreeRenderer.unitHoldProp(uid, obj, { grip })**: parented to RightHand (LeftHand when the right already holds the
  def's own prop), seated by THE GRIP (`_gripFrame`: closed fist on a creator body — the fingers curl for the cast via
  `_gripHandTemp` and open again — or the palm read off the skin on a Meshy hand). Grip `c` / `down` / `barrel` are GLB coords.
  It pops in, stays to holdMs + 520 ms and fades; `thrown` props hide on the spell's bolt (`_heldThrown`) and the bolt flies the
  same model (`_propFlyBody`: Acid Flask's pvFlaskFly, Broken Halo's fx3HaloFly; the built stand-ins stay while a file streams).
  The phone's blank screen gets a lit plane (`_heldScreen`, no scene light); the camera flashes in the hand 380 ms before the hit.
- **THE WHIP CRACK** (`_whipSetup` / `_whipPose`): the lash bones are set in WORLD terms every frame in the vertical plane caster ->
  target (angle 0 = at the target, 90 = up, 180 = back), whatever the arm clip does: hang (-95°) -> drawn back over the shoulder
  (base -240°, tip -165°, a lagging wave) by Tc/2 -> the throw turns each bone over the top in turn (start/end times grow with the
  bone's index ^1.5 / ^1.15 so the loop speeds up toward the tip, a sideways bow mid-turn) -> the tip snaps 22° past at Tc (Tc =
  holdMs - 300, the sound wave's launch): `_whipCrackFx` = white flash + sparks at the tip + a soft shake -> it drops (-62..-88°) in a
  dying wave and fades at Tc + 900. The lion (THE ANIMALS) still bounds in on the burst.
- Dev still: `window.EW_HELD_T = ms` pins every held prop at that moment of its cast. Off: `window.EW_NO_HELD_PROPS`.
- **THE GEAR** (three-renderer.js `UNIT_GEAR_WEAR`, `_unitGearSync` on a fresh build and when a kept rig's gear changes): the twelve
  6c pieces on the body while `unit.equipment.accessory1/2` names them. Placement is read off the bone's own skin (`_boneSkinPts`, the
  vertices weighted >= 0.45 to it, in the body frame: +Z front, +X the body's left) in the bind pose: `side` back / front / left /
  right sits it on that face of the skin, pushed out by the prop's own depth; `arm` puts it on the bone's axis (`ring`: sized to the
  arm's 80th-percentile radius x 2.25 — the Echo Band). `map` turns the GLB onto the body. The censer swings (onBeforeRender). Off:
  `window.EW_NO_GEAR_WEAR`. Online: equipment is on the synced unit, so the guest builds the same gear.
- Not in this pass: the 6a weapons that still float beside the caster (the guns already ride the hand, FX-2); the staff has no spell.

## THE GOLD SHEET IS OUT (2026-11-03)
mondo: "Barbarella uses a spell called excessive machine that has these gold rods. I previously requested that that gold texture be
removed from the game, and those rods should have shown up in the model list as needing to be replaced."
- The 2026-09-21 swap (sprites.js TERRAIN_SPRITES `gold` = aluminium tinted by TERRAIN_BASE_TINT) never reached the 17 spell / trap
  pieces that loaded `Assets/Sprites/terrain/gold.png` by file name. Now nothing loads it: three-vfx-effects.js `_SIG_GOLD_TEX`
  ('aluminium.png') + `_SIG_GILT` (0xe0b048, the boards' gilt) next to `_sigTerrainTex` (which also redirects a stray 'gold.png'),
  three-renderer.js `_getTeslaTex` redirects it, battle.js's loading warm dropped it. White-tinted gold pieces (the fist plates'
  default, Excalibur's stand-in blade, the judgment blades) take `_SIG_GILT`. To change the gold look, change `_SIG_GOLD_TEX`.
- Excessive Machine's nine pipes are the Meshy organ pipe (`_WPN_MODELS.organPipe`, R2 `Assets/decor/organ_pipe_white.glb`,
  meshopt + WebP via optimize-assets.js, 178 KB). Each rises from its foot, mouth toward the victim; no stand-in while it loads.
  A brass version was made too (project files gold-texture/models/).
- The other 16 pieces are listed in MODEL_LIST.md §10G as needing a model. Gold texture candidates (ambientCG CC0, regraded to gold
  for flat lighting): project files gold-texture/.
- THE GILT (2026-11-03, mondo: "Option D, metal007"): every gold key (sprites.js TERRAIN_SPRITES gold / gold_2 / gold_3) and the
  spell / trap gold (`_SIG_GOLD_TEX`, `_getTeslaTex`, the deployables) is R2 `Assets/Sprites/terrain/gilt.png` = ambientCG Metal007
  (CC0) regraded to a gold ramp at 128 px (source + candidates in project files gold-texture/). `_SIG_GILT` is white now (the sheet
  is already gold); TERRAIN_BASE_TINT keeps gold_2 / gold_3 a touch deeper. Screenshot: gold-texture/excessive_machine_ingame.jpg.
- THE ULTIMATE STAND-INS (2026-11-03, mondo: "replace the ones with confirmed stand ins", after the ultimate props audit doc
  https://claude.ai/artifact/KFwXoLmigSgHjr2sdkE8ZB). Round 1, models already in the game:
  - The Gathering `_sigGathering3D`: the member stepping out of the door is the cult member rig (getCastModel('cult1'), the
    summon's own) on its walk clip via `_finRealBody`; the `_nrvRobe` cone + ball is gone from it. Nothing while it streams.
  - Raise the Dead / Plaguefield `_sigFleshMound3D`: a heap of the Halloween pack severed parts (`_bpPiece` meat, guts, hearts,
    heads, skull, a few limbs), like the `_hzFleshMound` horizon; the sphere lobes, sphere eyes and cone fangs are gone.
  - Drop In `_sigDoorDropIn3D`: the body out of the door is a double of the caster's own model on its jump clip
    (`_finRealBody(unit, ts, { copy, noHide })`; `noHide` = new opt, the engine already fades the real one for the fall);
    the `_doorBody` cylinder + box visor is gone from it (`_doorBody` still serves the old door recipes).
  Round 2 (mondo's picks "A A B A A A"; concepts + originals in project files meshy/ultimates/). New Meshy pieces on R2
  Assets/props/ (meshopt + WebP .opt content uploaded under the plain name), `_WPN_MODELS` keys, all matte:
  - Lockdown `_sigLockdown3D`: the 8 barricades are `policeBarricade` (police_barricade.glb, U01a); the box sawhorses + canvas
    stripe are gone. No free pack had one (Pizza Doggy PSX Mega Pack II has them, not bought).
  - Stadium Show `_sigStadiumShow3D`: the 4 masts are the EXISTING decor `floodMast` (Assets/decor/flood_mast.glb, D04c);
    steel cylinders + box truss gone. Masts stand at the sides + back of the camera bearing (`_npCamDir`), never in front,
    so they never cover a body or a number.
  - Flat Earth `_PZ_SIGS.f4FlatEarth`: the falling disc is `flatEarth` (flat_earth.glb, U03b, axis 'flat'); the cylinder +
    painted canvas are gone.
  - Weigh the Heart (new `_sigWeighHeart3D`): `heartScales` (heart_scales.glb, U04a) rises beside the target, the Halloween
    pack heart (`_bpPiece('heart')` = Body_part_04) drops on one pan, `maatFeather` (maat_feather.glb, U06a) drifts onto the
    other; 2 s, fades out from 1.6 s. It is a bolt spell with no 'impact' intent, so it is in `_GEOM_ON_BURST` (runs on the
    relayed 'burst' beat; online guests replay the same fire call).
  LESSON: grep MODEL_LIST.md with synonyms (flood / light / lamp / mast) before proposing a new model; I proposed a truss when
  flood_mast was already listed. MODEL_LIST rows: list-models.js labels the 4 as "ultimate prop".

## THE DODGE READS (2026-11-03, PR "Fix Nimble Dodge landing and camera")
mondo on the Catgirl showcase video: Nimble Dodge landed floating far above the street, slid backwards, the camera zoomed
in on her empty start tile, swung 180° onto her back at the landing, went back to the start tile AGAIN, then cut to her front.
Root causes (reproduced in the cloud rig, Cyberpunk City Arena, landing (3,5)):
- LANDING: escape / teleport landings read `canOccupy`, which never asked battle.js `fieldCellRock`. A room arena's rock
  cell ('#' in field.cells: a sign's / lamp's / wall's hidden column, rockTile levels tall, nothing drawn on top) was a
  legal landing: she stood at level 10 over a level-5 street. canOccupy, canOccupy3D, canOccupyIgnoringUnits and
  _escapeOpenIgnoringBody now refuse it (the existing SOLID WALL rule: no body stands there). Covers every blink/escape/teleport.
- ORDER: the escape branch played the two-beat support shot (beat 1 on the caster, beat 2 on the landing) and moved the
  body on the same frame (220 ms slide). Beat 1 framed a tile she had left; the frame guard (cast phase = the caster)
  dragged and swung the lens after her body; when the guard's window closed the lens fell back to beat 1's framing on the
  empty start tile; then the `blink` family's hard cut (cut + 150 ms) jumped to her front at the landing. The family's
  'vanish' fade also fired mid-run.
- NO TURN: an escape never set the facing, so the body slid with its back to where it went.
Fix (battle.js escape branch, `_playSupportCineShot`, `blink` family, three-renderer.js, online.js):
- she faces the landing (`setUnitFacing`, the facing every move takes) before the shot; beat 1 holds on her there;
- the slide waits for the shot's cut (`delayMs` = sourceHold; state, status and facing change at once as before) and runs
  `_escRunMs` = max(look ms, 150 ms a tile); the teleport VFX fires on the cut too; completionDelay covers it;
- a SELF-moving shot (`_selfLand`: target._landUnit is the caster — every escape, a self teleport, the self grapple reel):
  beat 1 stands BEHIND the caster looking the way it goes, wide enough to hold the landing (she turns and runs into the
  frame; the old in-front angle sat on the landing's side and met the wall beside it, so the sight line craned the lens
  over her head = the top-down crash zoom). Beat 2 rides along behind her to the landing in the run's time
  (`opts.travelMs`), then CUTS to her front ¾ (cineGlamCam) once she stands there (an eased swing round to the front
  orbited through the wall beside the landing: a frame inside the building). A landing on another
  unit (teleportAnyUnit) keeps the old glam glide, now `travelMs` long when given;
- `blink` family: an escape whose body travels (no look, or fly / swing / eject) gets no vanish and no early hard cut —
  it plays the rig's own beat 2 (`c.stockHit()`) on the cut. blink / dive looks keep the vanish + cut;
- the frame guard keeps the mover a subject after the cut (`keepCaster` when target._landUnit is the caster), so the clear
  angle swings off a wall beside the landing;
- an escape ending Invisible runs SOLID for its own side and ghosts as it lands (the displace tween's `escHide`); the
  opponent loses it the moment it leaves (plain runs had no hide at all, only looks did);
- online: the support-cine relay carries `travelMs` + the start tile's z; the guest frames beat 1 on the host's start tile
  even when state-sync already moved its copy.
SAME RISK, NOT CHANGED HERE: the `teleport` kind (Cathedral Perch, Void Rush, Ocean Current, Door Dash, Mirror Blink,
Shadow Step, Phase Walk, Gravity Boots, Icky Surprise, Instant Transmission, Web Swing) still moves the body on the cast
frame under the same support shot, and the self grapple reel moves it 320 ms into beat 1.
ALSO SEEN, NOT CHANGED: the generic return after ANY spell shot (camera.softResetToUnit: 650-800 ms moveTo back to the
player's pre-shot yaw/tilt/zoom) swings up to 180° when the shot ended on a front ¾, and the sight-line raise lifts it over
any roof on the way (a short top-down pass over a building). Shared by every spell; left for mondo's call.
Capture rig (videos/tools/unit_show.js): cast() now latches `_actionExecuting` + clears the pick previews like the board's
confirm click; without it the HUD read the shot's camera as idle and the action menu showed mid-shot (a recording artifact,
not the game). Proof: videos/units/fixes/CATGIRL_NIMBLE_DODGE_BEFORE_AFTER_1080p30.mp4.

## THE BLINK READS + THE CLEAN RETURN (2026-11-03, mondo: "yes please" to fixing the flagged spells the Nimble Dodge way)
Follow-up to THE DODGE READS. Looks and timing only, no rules.
- TELEPORT kind, self casts (battle.js teleport branch): the caster faces the landing, the shot (caster -> landing,
  `travelMs` = the body's own time) is played BEFORE any look, and the body goes on the shot's cut (`_tpLeave` =
  sourceHold): the teleport VFX, the leap's jump arc (three-renderer startJumpTween `delayMs`, relayed in jump-anim),
  Web Swing's swing path and Door Dash's doors + fade all wait for it. A plain blink keeps its body on the tile through
  beat 1 with a short `escStyle: 'blink'` displace tween (`TP_BLINK_MS` 150) so it vanishes with the blink family's fade
  and stands on the landing for the family's hard cut. The Door Dash gun shot still fires in beat 1.
- blink family: a self teleport that TRAVELS (spell.leap: Land on Your Feet, Cathedral Perch; a swing / fly look: Web
  Swing) rides like a running escape (c.stockHit on the cut); plain blinks (Shadow Step, Phase Walk, Mirror Blink,
  Rabbit Hole, Ocean Current, Gravity Boots, Icky Surprise, Door Dash) keep vanish + cut.
- Directors of self-moving shots get `_cineHeldAt(unit)` as ctx.caster (x/y/z frozen at the cast over the real unit), so
  a beat before the cut (Void Rush's face cam, Instant Transmission's face cam) frames the body where it still stands;
  c.live() finds the real unit after the cut.
- Teleport landings refuse field rock cells too (getTeleportLandingReach + the teleport landing gate) — the same hidden
  column Nimble Dodge landed on.
- GRAPPLE self reel: faces the rope, the hook flies in beat 1, the reel starts on the cut (`_grReelAt` =
  max(hook + 60, sourceHold)) and the shot's travel = the reel time, so raceGrapple's rope cam rides with the body.
- THE CLEAN RETURN (camera._returnCut): the return home after a spell shot (softResetToUnit both branches, the level
  settle's pull-back with a pending pre-shot view) CUTS when it would turn more than RETURN_CUT_YAW_DEG (60°); smaller
  turns keep the glide. The 180° swing home went over roofs (sight-line raise) and through walls.
Capture gotcha: never re-run H.freeze on a frozen capture page (`globalThis.__frozen=false`): it empties the rAF shim's
queue and the game's render loop dies (the picture freezes, no error).
Proof: /mnt/project-files/videos/units/fixes/CATGIRL_TELEPORTS_GRAPPLE_RETURN_1080p30.mp4.
## THE HIT STOP REV 2 + THE HIT BLINK + THE JUICE HIT (2026-11-04)
mondo: "like pokemon or fire emblem where they flash all white a couple times", "im talking about the 3d models, i cant even
tell if there is hit stop", "shouldnt p2 have the same freeze as p1?", "light attacks need one the same as any other spell",
"make the hit stops impactful, add drama, and enhance the tactile feel of attacks". Looks only, no rule reads any of it.
- **What was wrong:** the freeze was a 5% crawl of 0-150 ms (light spells and basic attacks under 30 damage got none); the hit
  flash rode the same frozen clock, so the victim was never white DURING its own freeze; on models "white" was only the
  texture × 1.6 (dark fur stayed dark); `VFX3D.juiceHit` (Phase 7's kill confirm / flinch / guest freeze) was called by
  battle.js but never written, so Player 2 got no per-hit freeze at all.
- **The table (battle.js THE JUICE PASS, `EW_JUICE`):** spells light 90 · standard 90 · heavy 130 · ultimate 180 ms; basic
  attacks 60 (`basicWeak`) · 90 from 30 dmg · 115 from 50 · 140 from 80; crit +40, kill +80, cap 300. A hit within 300 ms of
  the last stop (a multi-hit's rapid hits) freezes at 40% (`rapid`), so a nine-hit cast doesn't stall its own animation.
- **A true stop:** `ThreeAnim.hitstop` = `setTimeWarp(0, ms)` (was 0.05; `setTimeWarp` used to read 0 as 1 via `|| 1`). The
  same warp asked twice keeps the later end (the host's freeze + the juice call never cut each other short).
- **THE HIT BLINK (three-renderer `hitBlink` / `ThreeAnim.hitBlink`):** REAL clock. Solid white for the whole freeze with a
  side-to-side hit-lag jitter, then off 70 / on 60 twice more (a kill: three times). White = the material's emissive pushed
  past 1 (emissive map × 60, or plain white emissive on an untextured material): every lit pixel clips white on WebGL and
  WebGPU with no program change. Runs last in `_updateAnimations` (after the self glow). The old colour flash keeps its
  burn/poison/stun/drown/heal/block colours; on a white hit it stays plain while the blink owns the body. Tune:
  `EW_JUICE.blinkOn / blinkOff / blinks / blinkShake`.
- **THE JUICE HIT (three-vfx-effects `juiceHit(tx, ty, w, freezeMs, kill, unitId)`):** the freeze + the blink + the screen
  kick as time resumes (light/standard 'light', heavy 'normal', ultimate 'heavy'; a kill 'heavy'/'hard'). online.js relays it
  as `vfx3d-x` (anchor = the victim's tile, fog-gated), so the guest gets the SAME freeze, blink and kick. The host skips the
  blink/kick for a tile its own fog hides. Off: `window.EW_DISABLE_JUICE` (the old damage-band freeze, no blink).
- Proof frame: /mnt/project-files/hit-stop/hit_blink_before_after.png (Bigfoot, brown fur → solid white during the freeze).

### THE HIT BLINK STREAKS FIX (2026-11-05, mondo: "the hit flash is causing these long streaks of light")
- Cause: the node renderer's post chain (?ew_gpu=webgpu / webgl2, three-post.js `_ngBuild`) renders the scene into a HALF FLOAT
  target and nothing clamped it before the frame's 0..16. THE HIT BLINK's white (emissive x 60 on a textured body) reached the
  tilt-shift DoF at ~60, so even the 1.6%-weight far taps were full white and the H + V blur passes smeared the body into long
  stripes (bloom / rays would too). The classic chain's scene target is 8-bit, so it never streaked.
- Fix: `ldrIn` in `_ngBuild` clamps the light to 0..1 (a NaN pixel = black) before SMAA / DoF / frame and on the bloom input,
  the same light the classic chain reads. The blink itself is unchanged (still x 60, still solid white).
- Proof: /mnt/project-files/hit-flash-streaks/hit_flash_streaks_before_after.jpg (same seeded match, ?ew_gpu=webgl2). PR: see git log.

## THE IMPACT HOLD — the camera stays on the hit (2026-11-05)
mondo: "the action camera for meteor cuts back to my character right as the meteor is hitting and i dont even get to see
the impact, what the actual fuck. Fix this for all spells."
- Cause: an action shot lasted sourceHold + travel + targetHold + reset, and only the travel stood for the payload. A
  descent (Meteor, every sky drop: telegraph 800 + fall 700) lands ~1.5 s after launch, so for Meteor the shot ended ON the
  impact (2612 vs 2600 ms) and the cast's finish (`max(impact + 200, cam.totalMs + 120)`) brought the camera home 0.2 s
  after the rock landed: the crater god shot, the flash and the numbers played off screen. Same for the hidden-caster fog
  shot (a fixed 1.6 s look at the victim, shorter than any heavy cast's impact).
- Fix (battle.js, all camera, no rules): `CINE_IMPACT_AFTERMATH_MS` = 1200. `_cineHoldShotToImpact` stretches every
  cinematic shot's target beat so it ends no sooner than 1.2 s past its real impact (`_cineShotImpactMs`: the descent clock,
  else launch + travel); every caller that waits on `cam.totalMs` (the aoe setup, the travel handlers) finishes later with
  it. `camera._impactHoldUntil` holds the camera that long after the shot's impact AND after every non-DoT hit that lands
  while a shot is live (applyDamageToUnit, after `_juiceHitFx`; covers spells whose own clock lands the hit later than
  the shot thought). While it holds: `camera.isBusy()` is true (the turn loop / the next activation wait), and
  `softResetToUnit`, `restore` and `_armLevelSettle` wait it out (a new action shot, an executing action, a walk or an
  armed target pick drops the waiting return).
- Effect: Meteor's cast now finishes at 3.9 s (was 2.8 s); Fireball +50 ms; a light spell at most +250 ms. Kill switch:
  `window.EW_NO_IMPACT_HOLD = true`. Probe: `window._cineImpactHoldLeft()`.
- Online: the guest re-runs playOffensiveActionCamera with the same opts (descentCam relayed), so its shot stretches the
  same way; the host's return (and its relayed settle) waits for the hold.

## THE SHOT HOLD — marked shots and end-of-round volleys (2026-11-07)
Timing/counters playtest D1 (mondo: "Go ahead and start those fixes"): "a marked shot lands before the camera gets there,
and the camera leaves half a second later".
- Cause: state.js `processDelayedSpellDetonations` sends a marked shot (Take Aim, To Be Continued: `ds.markedUnitId`) and any
  blast with no cinematic (the Action Cam off, the cine ineligible) through a 380 ms `eorFocusCamera` glide with an impact
  delay of 0 and a 500 ms dwell. THE IMPACT HOLD never armed (no action shot). Turret / summon / zombie volleys
  (battle.js `processTurretVolleys`) dwelt 680 ms. Online the guest's camera never moved for any of these (host-only loop).
- Fix (camera only, no rules):
  - battle.js `playEorShotFocus(x, y, opts)`: the end-of-round dive onto such a shot (eorFocusCamera underneath), returns the
    glide ms. online.js wraps it and relays `eor-shot-focus` {x, y, duration}; the guest replays it on its own fog
    (also in the per-viewer fog filter and the replay CAMERA_RELAY list). `opts.local === false` = relay only (online, the
    host can't see the tile).
  - `window._cineHoldImpactAftermath(extraMs)` arms `_cineHoldImpactFor(extra + CINE_IMPACT_AFTERMATH_MS)`.
  - state.js: the shot waits for the glide (impact >= 420 ms), arms the hold BEFORE the hit (so the hit's freeze adds via
    applyDamageToUnit), and the next beat waits `max(500 ms, _cineImpactHoldLeft())`. Online it always waits.
  - `cineFreezeFrame` during a live hold extends it by the freeze (To Be Continued's 900 ms sepia stop).
  - Turret volleys: the focus beats go through playEorShotFocus; the hold arms before `applyShot`; the next shot waits
    `max(680 ms, hold left)`.
- Audit (the report's other counters): overwatch (`_holdTrapBeat`), Riposte / follow-ups and the Overfit replay (hits inside
  a live shot extend THE IMPACT HOLD) and the cinematic detonations (`afterMs` 1300) already held. DoT / weather ticks are
  not shots (the hold skips DoT by design).
- Proof (real VS CPU match, recorder every 50 ms): Take Aim on Kraken, the glide centred Kraken by 442 ms when the hit
  landed, the camera left 3.08 s later (Cinematic tempo). /mnt/project-files/marked-shot-hold/.

## THE TRAP'S BEAT — the camera stays on a sprung trap (2026-11-07)
mondo: "I was playing a battle and Deathtrap went off but the camera panned to my next unit's turn before the spell
animation finished so i didnt even see what happened".
- Cause: a sprung trap is no cast, so it never armed THE IMPACT HOLD. The turn hand-off (`_waitForAnimationsThen`) waits
  for walks, the camera (`camera.isBusy()`), blocking anims and projectiles, and none of those cover the trap's look: the
  turn passed at 1.45 s while Deathtrap's nine doors (`_doorGeom('raceTrapdoor')`, 80 + i·90 ms staggers, 790 ms each) ran
  to 1.5 s, and the camera was gone by 1.65 s. Worse, `_springTrap` played the look AT THE START of the walk that sprang it:
  the doors and the damage numbers went off while the body was still walking onto the tile.
- Fix (battle.js, camera + timing of looks only, no rules): `_trapBeatDelayMs(unit, opts)` = `opts.fxDelayMs` or the
  walker's tween left (`_walkTweenLeftMs`), the rule the deployed mines already had (THE TRAP SPRING). `_holdTrapBeat(x, y,
  unit, delayMs, lookMs)` arms `_cineHoldImpactFor(delay + look + CINE_IMPACT_AFTERMATH_MS)`, so the hand-off, the AI's next
  action, softResetToUnit and the menu wait. Fog: a beat the viewer can't see holds nothing; online it always holds.
- Where (the audit of every trap / reactive hit outside a cast):
  - `_springTrap` (every placeTrap: Snare/spike, Frost Mine, Tremor Charge, Magnet Mine, Trapdoor, Deathtrap): the shake,
    sfx, snap VFX and doors wait `_beatMs`; every victim's numbers wait (`_floatHoldUntil`); Magnet's drag slide waits
    (`delayMs`); hold = the look (trapdoor: last door's swing; others TRAP_BEAT_LOOK_MS 700) + 1.2 s.
  - Deathtrap / any placeTrap laid UNDER an enemy: the trap goes off as the support shot's beat 2 reaches the tile
    (`sourceHold + travelMs`, the contact-mine rule), not on the caster beat (it used to play while the lens was on the
    caster). No extra hold there (`opts.inShot`): the doors end inside the shot, which brings the camera home itself.
    Holding past the shot's end (tried: a hold, then a longer completionDelay) parks the TPS close-up over the sunk 3×3
    and the lens drops under the board (white frame) — a parked close-up over a 2-level pit is a separate camera bug.
  - `_chainFuses` step-on bomb (now waits for the walk like the mines; `detonateBomb` holds its victims' numbers while
    `fxDelayMs`), deployed blast mines (springCam rows keep their own shot) and status snares: hold.
  - `_fireOverwatchShot`: the reaction shot lands on its own timers (320 + 260/400 ms) after the walk: hold.
  - Not changed: counters ride the attack's own shot; end-of-round effects (DoT, delayed detonations, turrets, celestial)
    have the end-of-round sequence's own pacing and `_bufferingRoundEvents` skips the hold; seeds and warp runes have no look.
- Still the case: the floor DEFORM (state) lands at once, so the 3×3 sinks while the walker is still on its way in.
- Proof: /mnt/project-files/deathtrap-camera/ (frame-stepped with Playwright's clock, main vs fix, same staging). Walk onto
  Deathtrap: turn passed 1.45 s → 3.75 s, camera left at 1.65 s → 3.9 s, doors end ~1.9 s. Probe `window._cineImpactHoldLeft()`.

## THE LENS FOOTPRINT — the camera never sinks into a pit's rim (2026-11-07)
Found by THE TRAP'S BEAT thread: a cast that ends the turn left the close-up parked on a victim standing in a 2-level pit
(Deathtrap laid under an enemy sinks the 3x3) and for about a second the lens sat under the board, the frame mostly white.
- Reproduced on main (WebGL2 backend, real R2 assets, frame-stepped with Playwright's clock): Deathtrap under an enemy at
  the stadium's edge row; from 1.2 s to 3.0 s the eye hung 0.55 squares BELOW the rim top, a hair from the rim column and
  just past the board edge; the frame showed the pit wall and the ghosted columns (white).
- Cause (three-camera.js): every eye floor (THE SIGHT LINE, THE CLEAR BOARD, the frame guard's re-check, THE CLEAR ANGLE's
  "eye inside a wall" cost) read only the ONE square under the eye's centre. A pit square's ground is the pit floor, so a
  lens 0.1 squares from a two-level wall "cleared the ground"; off the board the lookup stretches the edge square out, so
  a pit on the edge row let the lens sink beside the rim. The glides between poses had no floor at all.
- Fix (three-camera.js, camera only, no rules): `_eyeFloorWorld(wx, wz)` = the highest solid ground under the lens's
  footprint (a ring LENS_FOOT_TILES 0.4 round it on the board, LENS_FOOT_OFF_TILES 1.0 past the edge). All four eye floors
  use it, and the drawn lens (after the damping / swoop) is held LENS_FLOOR_CLEAR_TILES 0.2 over it on the battle board
  (gaze point kept, so the subject keeps its place). Not the first-person eye, not Strike Mode's own boom collision.
  Kill switch `window.EW_NO_LENS_FLOOR = true`; probe `ThreeCamera.lensFloorHits()` (frames the last guard had to lift).
- Covers every spell that lowers squares (Ground Slam / Meteor / crater -1/-2 rows, Fissure's toBed cut, Flat Earth's
  flatten, the trapdoors) because it is the lens's own floor, not a per-spell rule. Camera rules kept: the impact hold,
  the clear angle, the frame guard and the menu framing still compose the shot; this only lifts a lens that would be
  inside the ground. Each viewer's camera is its own (host and guest both run it, nothing relayed).
- Proof: /mnt/project-files/pit-camera/ (main vs fix, same staging, eye-vs-footprint numbers per frame).

## THE LANDING GATE — the turn waits for a thrown body to land (2026-11-07)
Playtest H3 (/mnt/project-files/playtest-mechanics-20261107/forced-movement/, shot r3d.jpg): after To the Moon killed the
Halfdemon the camera sat low in the gore while Mermaid's menu was up. Same root as E6 (CPU moves logged between the grab and
the throw result).
- Cause: a body flung on the 3D arc (ThreeRenderer startThrowArcTween) lands on the ANIMATION clock, which slow-mo, freeze
  frames and slow frames hold back (dt capped at 250 ms per frame), while doSpell's finishAction ran on a wall-clock timer
  (completionDelay). When the clock fell behind, the turn passed mid-flight: the kill, its PRESS / kill refund and the death
  close-up all landed after the next unit was up, so the close-up (and its glide back) played over the next unit's menu.
  hasBlockingAnims also left _throwTweens out, so the turn handoff never waited for a body in the air.
- Fix (battle.js doSpell, no rule change): `_landingGate()` holds THE HIT GATE (_pendingSpellHits, 4 s cap) until the arc's
  onImpact has paid out, released at once when no arc plays. Wired into every arc in doSpell: the sky throw's throw phase
  (To the Moon, Abduction Beam, Dragon Toss, Infernal Hurl, every skyThrow row), the sky drop (Stone Drop etc.), the sky
  slam and the leap dive. three-renderer.js hasBlockingAnims / hasActiveAnims count _throwTweens (storm hurls too);
  _clearAnimations clears them. At full speed the body already lands before completionDelay, so nothing changes there.
- Camera rules kept (PR #945/#952/#986): the death close-up now plays inside the cast and hands off to the next unit's menu
  framing as before. Host runs doSpell; the guest mirrors the turn through state-sync (nothing new to relay).
- Proof: /mnt/project-files/moon-camera/to_the_moon_kill_before_after.jpg (main vs fix, VS CPU, harness at ~2 fps where the
  clock falls behind; a frame-stepped 60 fps run on main showed the camera already returning correctly).

## THE BODY LENS — playtest group C, spell shot framing (2026-11-06)
Source: /mnt/project-files/playtest-battles-20261105/PLAYTEST_BUGS_20261105.md C1-C8. Before/after sheets:
/mnt/project-files/spell-shot-framing/ (filmed frame by frame with a slowed clock, main vs this branch, same staging).
Root cause of most of it: 2× EVERYWHERE (bodies = half a square, ThreeRenderer.bodyScale 0.5) left several
"in squares" sizes that are really "in bodies":
- **C8 / C1 / C3 THE BODY LENS** (three-camera.js `_camBodyK`): the TPS lowest lens CINE_MIN_EYE_TILES is × bodyScale.
  1.15 squares = 2.3 bodies over the floor with a body-sized boom → every caster / victim close-up stared down at a head.
- **THE CROWN** (battle.js `_cineGuardUnitPts`): the caster's guard top is h × 1.15 so a near-level close-up keeps the crown.
- **THE BODY'S HEAD ROOM** (same fn): the victim's HP-bar gap is ts·0.35 × bodyScale; unscaled, THE HEAD ROOM window backed
  every hit shot off until the victim was a small figure (the Absolute Zero void face cam was ~3.4 squares out).
- **THE BODY SPRITE** (three-renderer.js `_nativeScale` ×2): a race drawn as its map sprite is one body tall, not one square.
- **THE BODY'S MOUNT / C5** (three-renderer.js `_updateUnitMount`): the riding horse / vehicle / lance are rider-sized. The
  playtest "Camelot horse" in the Lasso shot was the Cowboy's own horse_brown at twice the rider's scale.
- **Windups (audit)** three-vfx-effects.js: THE CROWN GEM (`_ivWindup`, every ice cast) grows over the head, a little forward,
  body-sized (it sat in front of the face, half a body tall); `_wvGather` (water ball) and the windup `_sigMagicOrb3D` are × _bodyK().
- **C2 THE DRY WITNESS** (battle.js `_cineFindWitness`): no witness lens from a unit on a water tile, half a level or more below
  the victim, or with terrain between it and the victim.
- **C6** (battle.js `hideActionCamChrome`): THE BARS HOLD WITH THE LENS — the bars wait out THE IMPACT HOLD, then stay while
  the lens is still on the TPS close-up (camera._cineTps, no menu shot) for at most AC_BARS_CAM_WAIT_MS (1600). The
  `_acYieldWatch` pop test uses each pop's INK rect (canvas minus its _ewMargin*), not the canvas: a margin grazing the top bar
  faded it. The void veil (styles-cinematic.css .void-veil) is z 93, under the chrome (94): it greyed both bars.
- **C1 THE BONE WASH**: CINE_GRADE_POST.bone gray .45 / bri 1.1 / con 1 (was .55 / 1.35 / .92), .g-bone DOM grade the same,
  tint .18; the Absolute Zero director grades 'desat' over its white void (no bone on bone); the cage struts × 0.6 opacity.
- **C7 THE SKIP BEAT** (battle.js `maybeAdvanceTurn` → `_turnSkipBeat` / `showTurnSkipCam`): when the next activation skips
  a frozen / stunned unit (state.js getNextBlitzUnit sets `_skippedTurn` + the log line), the camera goes to the first one
  the viewer can see (fog-gated) with a "TURN SKIPPED" pop for TURN_SKIP_BEAT_MS (1150), then the next unit's turn.
  Online: online.js wraps `showTurnSkipCam` → relay `turn-skip` {unitId}; the guest runs it under `_ewMirrorView()`.

## THE TARGET TILE TAKES THE POUR (2026-11-07, elements playtest B1) — battle.js
Great Flood / Enlil's Deluge (`elevationFlood`) aimed at a Cube's tile said "Converted 0 tiles to water", hit nobody, and
still spent the MP and the turn. Cause: `_tileCanFlood` refused objective tiles, and `computeElevationFloodTiles` refused
its own START tile, so the pour started nowhere. Fix: the objective guard is gone (mondo 2026-10-07 "we can change the
terrain on objectives"; the Cube floats over its tile), and the aimed tile always takes the pour unless it is a wall or an
open sky hole (`void` / `cloud_gap` / `sky_open`): lava there hardens into stone (the usual water + lava rule) and the
flood spreads on; a solid prop there stays dry and the water runs round it (`holds`). Checked in the browser on Proving
Grounds: Cube tile 0 → 12 tiles + the enemy beside the Cube hit; lava tile 0 → stone + 11 water. Other terrain spells
(the BFS / squareFlood / line paints) never had the Cube guard; placeBlock / buildStructure / dig refuse the Cube on
purpose and the target list already greys those.

## THE GUARD'S HAND-OFF (2026-11-07, mondo: "Healing potion action camera zooms in towards the ground at the end on the unit being healed") — three-camera.js
Cause (measured in a real VS CPU match, real R2 models, Playwright clock stepped 50 ms): THE FRAME GUARD only corrects the
frame while its shot is live (`_cineGuardLive`: shot id + `until`), but a shot's framing often outlives it. The heal
two-shot's beat 2 (`_playSupportCineShot`, the push-in to zoom ×1.07) sits its bare boom 0.85 squares off the healed body;
the guard was dollying it back to 1.73. When the CPU's potion shot ended (softResetToUnit's auto branch clears the shot id,
the settle waits 600 ms) the guard let go and the lens dived in at the unit's feet (eye 1.08 → 0.58 squares over the
ground, feet 531 → 602 px) until the settle cut home. The same drop hit any parked shot (press-turn hold, a guard whose
`until` ran out before the return) and the start of every glide home (the rig drops to the board orbit at the shot's zoom).
Fix: `_fgCarry` keeps the guard's last solve (slide + dolly). While the same cine rig stays on the same subject and the
controller's target zoom / pitch / heading are unchanged, the correction is carried in full along the live gaze; once the
rig moves on (glide home, next unit's pan) the last world offset eases out over GUARD_CARRY_FADE_S (0.6 s, the glide's
length); a cut (`snapImmediate`, `_returnCut`) drops it; a frame the guard found already framed carries nothing; hand
pans drop it. It lives in the one camera rig every guarded shot uses (the potions' heal + mana two-shot and self hero
shot, every `_spellFocusCamera` support shot, every damage shot), not in the potion branch. Guest: same code runs on its
relayed shots.
Kill switch `window.EW_NO_GUARD_CARRY = true`; probe `ThreeCamera.guardCarryState()` ({mode:'hold'|'fade', w}).
Proof: /mnt/project-files/potion-camera/.
Follow-up PR (same day, review finding): the fade's world offsets were only filled by a hold frame, so a shot whose
return glide started on the very next frame (the player's own potion, a small turn home) dropped the correction.
`_frameGuardSolve` now stores them (`_fgCarry.last`) with each solve. Checked in the browser: the own-turn glide home
reports `{mode:'fade'}` from its first frame and the eye pulls out 1.93 → 6.1 squares with no dip.

## THE FLIGHT HEIGHT — sniper scope, bullet ride and end cap on flyers (2026-11-08, mondo: "Dead eye spell camera zoom in doesnt account for flyers") — battle.js
Recorded in real VS CPU matches (my jetpack Cowboy with Dead Eye vs the CPU's Jellyfish / Valkraye / Vampire, Action
Cam ON), per drawn frame, with `ThreeRenderer.unitScreenBox` on the target:
- THE SCOPE (`cineSniperPov`, shared by Dead Eye, Take Aim, Precision Shot, Kneecap Shot, Railgun): three faults.
  (1) a flying shooter's hover was added twice (cPx already holds it, eyePx added it again) so the aim sloped down;
  (2) it aimed at the target's logic height, not the drawn body; (3) THE LEVEL LENS (`_cineTiltCap`, CINE_SHOT_TILT_MAX
  90) clamps any look UP to dead level, so a grounded shooter's scope on a hovering Valkraye stared level under it
  (target centre at y −371…−961 on a 720 screen). Now the eye = the shooter's drawn feet + 92 % height, the aim = the
  target's drawn feet + 72 %, and when the aim is above the eye the eye RISES to the aim (level look across), so the
  level-lens rule holds. Before/after, same match, flying Cowboy → flying Vampire: target centre y −8 (head cut) →
  y 399-407 (dead centre). Higher-ground grounded targets get the same rise.
- THE BULLET RIDE (`cineBulletCam`): the TPS pivot is the ground under the subject + `_tpsHeadLift`, so elevZ never
  moved it — the ride sat at a standing shoulder under any flyer. The lift now starts at the shooter's hover and tweens
  to the target's over the travel (own rAF, stops when another beat re-anchors). Grounded pairs unchanged.
- THE END CAP (`cineEndCapReverse`, Railgun + every beam end cap): pivot lifted by the victim's hover; slopeBack reads
  hover heights.
- Helpers `_cineFeetPx` (unitElevationZ / tile ground) and `_cineDrawnFeetPx` (rendered feet). Kill switch:
  `window.EW_NO_FLYER_AIM = true` (the old maths, used for the before shots).
- Harness lesson: after a page reload the playtest harness is back in draw-on-demand, so an in-page canvas grab is
  black until `ph draw always`. Proof /mnt/project-files/dead-eye-flyer-camera/.

## THE BLENDER FIRE + SMOKE REVERTED (2026-11-08)
mondo 11-08, with Riot's VFX style guide (League of Legends, 2017; p.28 "Shape language"): the guide's INACCURATE example
(photographic / simulated explosion textures with superfluous detail) "is the exact type of fire and smoke you tried to make
in blender. So ditch the blender fire+smoke, go back to what the game had before."
- Removed every Blender flipbook from the game: three-vfx.js THE FLIPBOOKS (sheet table, `_FB_KINDS` shared smoke /
  smoke-soft / dust-puff / ember swap, THE SMOKE DISSIPATES dissolve tail, `flipbookReady/Info/Frame`, `EW_NO_FLIPBOOKS`)
  and three-vfx-effects.js THE FLIPBOOK PILOT + THE SPELL SIMS (`_fbBlast`, `_fbSim`, `_fbTrail`, `_fbMeteorTail`, the
  Meteor `fbMeteor_*` wrappers, the `ifNoFb` layer skip, Fireball's `fb` / `SIM` branches). PRs undone: #823, #828, #830,
  #906, #919. three-vfx.js is byte-identical to its pre-#823 copy; Fireball's `_fpBurst` + flight and Meteor are the
  pre-Blender code again (painted flame / explosion-orange blobs, painted smoke + embers, the original meteor tiles).
- Kept, unused: the sheets on R2 (Assets/fx/sprites/fb_*.png, never delete R2 objects) and their repo copies,
  bake-vfx.py and docs/BLENDER_VFX_GUIDE.md (both marked RETIRED for spell VFX). Do NOT bring back sim-baked fire/smoke.
- What replaces it: the Riot-guide VFX plan in this thread (readability, value/colour hierarchy, shape, timing), done in
  code with the existing painted sprites, no Blender.

## THE RIOT PASS, phase A (2026-11-08)
mondo 11-08 sent Riot's League VFX style guide and approved the plan (https://claude.ai/artifact/Y9TyT9NUqMHnyjXYcbmZGQ,
phases A-D). Phase A = principles 1 (importance), 2 (primary vs secondary), 3 (value) and 6 (timing), all in code, no new
art. Kill switch `window.EW_NO_RIOT_VFX = true` (or localStorage `ew_riotvfx` = `off`): the next spawn is the old look
(the before shots use it in the same match).
- WHO IS SPAWNING (three-vfx-effects.js `_rvCtx`): `fire()` runs as its spell (`stageInfo` weight + the stage palette's
  `flash` colour; windup / burst / finish as `staged`, already tier-scaled), `projectile` / `beam` / `aoe` as the spell
  they name, `fireBoltDirect` as its caller's spell or else a basic attack's shot (`light`). `_fxDelay` and `_fxSchedule`
  carry it, so delayed and per-frame spawns keep it. three-vfx.js reads it through `ThreeVFXEffects._rvCtxNow`. Raw
  `window.setTimeout` spawns, the module's own tick (zones, statuses, weather) and three-renderer / three-lightning spawns
  outside a spell run without one: no importance, but roles / value / timing still apply.
- three-vfx.js `_rvApply` (called in `spawn()` before the first write), table `_RV_W`:
  light ×0.55 size / ×0.82 opacity / sat 0.78 / value 0.88 / linger cap 0.6 s; standard ×0.8 / ×0.92 / 0.9 / 0.95 / 0.9 s;
  heavy ×1.05 / 1 / 1 / 1 / 1.3 s; ultimate ×1.35 / 1 / sat 1.12 / 1 / 1.8 s. Size + opacity on billboards only (sprite
  pool); a ground decal's size is the area and stays. An ultimate's growth fades out for billboards over 1-2 tiles wide.
- ROLES: `_RV_SEC_BIG` (smoke, smoke-soft, dust-puff, poison/void/frost-mist, shadow-wisp) opacity cap 0.35, sat ×0.7,
  value ×0.85; `_RV_SEC_SMALL` (ember, sparkle, divine-sparkle) cap 0.6, sat ×0.7, value ×0.9. Both step back in depth
  (`_rvBack`, batched path only): moved along the camera ray and scaled by the same ratio, so the screen picture is the same
  but a body in front hides it; never further than the particle stands above its floor (`_rvFloorAt` = tileZ, memo 250 ms).
- VALUE: `_RV_FLASH` (flash, muzzle-flash, holy-light, flame-hot) take the spell's light colour when untinted and their
  brightest channel caps at 0.92; `_batchFlush` sums the flashes per 0.75-tile cell and scales a cell over 1.15 down
  (`_RV_STACK`), so stacked flashes can't burn to flat white.
- TIMING: size eases out (`_szPow` 2 unless `sizeEaseOut`), opacity holds 20 % of the life then smoothsteps away (`opHold`
  wins), a flash pops and drops (ease-out fade), a fade-in smoothsteps. `_pColor`: past 45 % of the life the colour slides
  darker (to 60 %) and greyer (35 %); fire sprites (`_RV_FIRE`) also lose green / blue, so they go yellow, orange, red.
- Left alone: kept / zone / decor / trail / seek / orbit / descent / onComplete / floorAt / onLand particles, gore
  (`blood*`), globs, quads (beams, slashes, speed lines), ground marks (`_RV_MARKS`: scorch, inkblot, spiderweb-1), wave
  frames' colour. Non-batched fallback (`EW_NO_FX_BATCH`): everything but the depth step and the flash budget.
- Online: every client spawns its own particles from the relayed calls (fire, the vfx3d-x siblings, the basic shot), so the
  guest computes the same weights. Looks only.
- Proof: /mnt/project-files/riot-vfx/phase-a/ (same VS-CPU match, `EW_NO_RIOT_VFX` on for the before shots).

## THE RIOT PASS, phase B: the painted puffs + the streaks (2026-11-08, three-vfx.js)

mondo said "go" on phase B of the plan (guide p.28-30: hand-painted shapes, concise detail, soft and sharp edges, a
clear silhouette; fast bits get motion-blur shapes).

- THE PUFFS: the 7 soft billows (`_drawBillow` piles of radial blobs + speckled erosion holes) are painted by `_RV_PAINT`
  instead: `_rvPuff` = 3 flat value bands, each a scalloped `_rvLobed` outline (n scallops, each its own height, sharp
  valleys), filled opaque, then ONE flat alpha for the whole puff (`destination-in`). smoke + dust-puff: light band
  offset toward the top, soft underside (`under`), and `_RV_LIT` holds their spin to ±30° start / ±18°/s so the light
  stays up (other auto-tumble sprites keep the full turn). smoke-soft: a soft rim (`rim` 0.28) so a Smoke Screen bank
  still merges. poison-mist keeps its bubble rings, void-mist its dark core, shadow-wisp has a lit rim round a dark
  centre. explosion-orange (the approved mock-up panel 1): dark-red rim, orange, yellow, a warm core under 92 % and 6
  sharp shards, and it now draws NORMAL blend (`p._blend = 'nrm'` in spawn) so the rim and bands read and stacked
  blasts don't add to flat white; the flashes beside it stay the glow.
- Same canvas sizes (160/144/192) and colour families, so tints and blends behave the same. These 7 textures use
  mipmaps (`LinearMipmapLinearFilter`, both painted states: the filter can't change after the first upload) so a far,
  spinning crisp edge doesn't shimmer.
- THE STREAKS: `_RV_STREAK` (ember 3.5, water-splash 3.5, sand-particle 3, ice-shard 3, debris / rock-debris /
  mud-chunk 2.2 = the longest streak in widths) join THE CRAFT's velocity sparks as `_velSpark = 2` with their own cap
  `p._vsMax`; below VS_DEADZONE they stay round. `_rvStreakRot` blends a tumbling chunk from its tumble onto its path as
  it speeds up and back as it slows (no snap at the top of an arc). Kept / zone / decor / trail / floorAt / onLand
  particles are left alone. Batched and fallback paths both.
- SWITCH: `window.EW_NO_RIOT_VFX_B = true` (or localStorage `ew_riotvfx_b` = `off`) = the old billows, full tumble, no new
  streaks; `EW_NO_RIOT_VFX` turns phases A and B off. Live: spawn() sees the flag flip and `_rvRepaintShapes` repaints the
  7 canvases in place (`needsUpdate`).
- Online: textures and spawn-time choices are each client's own, from the same relayed calls. Looks only.
- Proof: /mnt/project-files/riot-vfx/phase-b/ (close-up puff sheet + same VS-CPU match, `EW_NO_RIOT_VFX_B` on for the
  before rows).

## THE RIOT PASS, phase C: the palette audit + the team rims (2026-11-08, three-vfx.js + three-renderer.js)

mondo: "continue phase c" (guide p.19-21: analogous colours inside a spell, a complementary one only as the quiet
secondary; p.24-25: tell allies from enemies at a glance, ally cyan to blue, enemy pink-red to orange).

- THE PALETTE AUDIT: every element's stage palette (three-vfx-effects.js `_STAGE_ARCHETYPES`) and the shared painted
  sprites were checked against the guide's families. All sit inside one analogous family except ONE: `psi-pulse` (the
  psychic / mind mote, 95 uses) painted mint green and magenta at the same strength (the guide's Lulu "don't"). Now
  pink + violet (THE PSYCHIC PASS colours) with the mint kept as one faint ring (`_RV_PAINT_C` in three-vfx.js, live
  repaint like phase B). In game the sprite's violet tint already greyed the mint, so the visible change is small: the
  muddy blue-grey core and ring are gone. Kept on purpose: arcane stays violet (tech, mana and the ally rim own
  cyan-blue), divine cream stays apart from aura gold, fire keeps red-orange-yellow, ice white-cyan, poison green.
- THE TEAM RIMS (three-renderer.js): board marks show whose they are, from the VIEWER's seat. The fill keeps the spell's
  colour; only the border changes. Ally `_RV_RIM_ALLY` cyan 1deeff -> blue 1d63ff -> violet 6023fc, enemy
  `_RV_RIM_ENEMY` pink fd1674 -> red fc0f2b -> orange f9590f, laid round the mark by angle from its middle
  (`_rvRimAt`, so a corner shows two of the three stops and a mark never reads as one flat line).
  - zones (`state._activeZones`, ownerPlayer) and delayed blasts (`state._delayedSpells`, sourcePlayer):
    `_renderZoneBorderGroup(info, color, { rim })` colours the line, halo (0.22) and cliff skirt; with a rim the line is
    0.05 of a tile (was 0.035) and draws over the tile icons / red danger plates (line renderOrder 8, halo 7, the plates
    are 6), otherwise a blast whose every tile carries a red plate hid it. The overlay key carries the viewer + owner.
  - traps (`state.traps`, owner): `_rvTrapRim` = 4 draped edge ribbons round the trap's square beside its sigil, a
    deployable like the sigil (the deployables hash carries the viewer). Only traps the viewer can see are drawn at
    all (own + spotted), so a rim never gives a hidden trap away.
  - `_rvTeamRim(owner)` -> null when there's no owner (weather, neutral marks keep their old border), else ally when
    owner === `_viewerPlayerNum()` (online `_NET.myPlayer`; hot-seat both local -> the active player; else P1).
- Online: no relay. Zones / blasts arrive in the snapshot, traps through `_guestTrapFilter`; each client works out its
  own sides, so the guest sees its own marks cyan and the host's pink. Checked by switching the seat in a real match
  (controllers both local, activePlayer 2); a real two-player game was not run.
- SWITCH: `window.EW_NO_RIOT_VFX_C = true` (or localStorage `ew_riotvfx_c` = `off`) = old mote + no team rims (live);
  `EW_NO_RIOT_VFX` turns A, B and C off.
- Proof: /mnt/project-files/riot-vfx/phase-c/phaseC_team_rims_real_match.jpg (zones, delayed blasts, own trap, spotted
  enemy trap: before / your side / P2's seat) + phaseC_psychic_mote_before_after.png.

## THE RIOT PASS, phase D: the true area + the delayed-blast timer + the Fire pass (2026-11-08, three-renderer.js + three-vfx-effects.js + three-vfx.js + state.js)

mondo: "go" (plan phase D: guide p.36-38 "the visual is never bigger than the real area", p.40 Sion Q style timer,
mock-up panels 2 + 7; then per-element passes, Fire first: Fireball, Meteor, Combust, Wall of Fire, Inferno).

- THE TRUE-AREA LINE (three-renderer.js `_rvEdgeRing`): on an area spell's hit frame (actionGlowBurst, the relayed
  burst beat, and every delayed detonation's tileGlow) a thin line in the spell's palette colour runs round the OUTER
  edge of the real footprint (rec.entries = battle.js `_spellGlowTiles`, already fog-filtered), over a dark band so it
  reads on fire scorch too. Weight by the spell's staging tier (`_rvEdgeOpts`: palette.ring, else flash; tier 0..3 ->
  thicker + 400/480/580/700 ms). Starts warm-white, settles to the spell colour, fades by ~0.7 s. Only on footprints of
  2+ squares, never on a staggered glow. Not a tile highlight: the 2026-10-18 "anticipation only" rule still holds
  (gold glow before, gone at the hit); this is a VFX line at the hit, then gone.
- THE AREA CLAMP (three-vfx-effects.js `_rvAreaFor` / `_rvAreaCap`, three-vfx.js `_rvAreaClamp`): the riot context now
  carries the spell's area round the aim tile (reach = radius / mask bound + 0.5, kinds in `_RV_AREA_SKIP` and
  aoeOriginSelf left out, radius >= 1 only). A shock ring, magic circle or pooled ground-ring sprite CENTRED on that
  middle stops at the area's edge. Single-target spells are untouched by the generic clamp. `fireGeometry` (the
  battle.js signature registry: marks, detonations, dashes) now runs inside its spell's context too. Meteor's landing
  ring used a bare window.setTimeout (lost the context, rang 2.4 squares out); now `_fxDelay`, stops at the 3x3.
- THE COUNTDOWN RING (three-renderer.js `_rvDelayRing` / `_rvDelayFill`): each delayed blast gets a flat ring over its
  middle that fills clockwise from 12 o'clock as the rounds run down: whole rounds gone + the share of living units in
  the turn order that have finished this round (ap <= 0), out of the blast's total (sp.delayTurns / markDelayRounds).
  Dark track + orange arc, gold from 75%. Drawn with the zone borders (no blink). Marked-unit blasts follow the unit
  like before. The blast's border now follows its real mask (`_zoneMaskTiles`) instead of the full square, so a
  cross / ring blast shows its true shape.
- THE FIRE PASS: Fireball's ground ring stops at the target's own square (was 0.95 x k of a tile, read as a splash);
  Combust's fire circle 1.0 tile (was 1.6) and its ring 0.5 (was 1.1); the fire-bloom ring of fire stays inside the
  footprint (`_fpStage` reach, `_fpMark` opts.reach); Meteor's rings held to its 3x3. Inferno (reach R + 0.45) and Wall
  of Fire (one piece per wall square) already matched their areas: unchanged.
- Online: no new relay. The line rides the relayed burst beat and the detonation tileGlow (state.js now passes the
  blast's spellId for its colour); the countdown reads `state._delayedSpells` + `_blitzTurnOrderIds` from the snapshot;
  each client draws its own. A real two-player game was not run.
- SWITCH: `window.EW_NO_RIOT_VFX_D = true` (or localStorage `ew_riotvfx_d` = `off`) = no line, no clamp, no countdown,
  old Fire sizes (live for new casts); `EW_NO_RIOT_VFX` turns A, B, C and D off.
- Proof: /mnt/project-files/riot-vfx/phase-d/phaseD_true_area_real_match.jpg (Meteor falling + landing, Hailstorm,
  before / after) + phaseD_countdown_ring_real_match.jpg (Orbital Strike: before / 1 of 8 units done / half / full).

## THE STEADY BOARD (2026-11-08, three-camera.js + battle.js)

mondo: "enemy used stasis beam on one of my units. The camera did this random motion where it lifted upwards and back
down, after the attack landed." The shipped setup has the Action Cam OFF, so this first fix covered the tactical pan;
he then said "but my action cam is on": the spell-shot side is THE STEADY CRANE below.

- Cause (recorded per frame in a real VS CPU match, CPU Nordic-style caster forced onto Stasis Beam, zoom 2.2-2.3):
  THE CLEAR BOARD's body half (THE NEAR BODY: crane the board lens over a unit standing on the line to the focal) was
  judged again every frame on the live pose and the live drawn bodies. Half way through the attack's pan to the
  midpoint a body crossed the line and the lens rose ~3.5 squares (pitch -50 to -68) and sank again within a second.
  The footprint test turned with the model, so a unit turning to face the hit or bobbing on its idle flipped it too;
  zoomed in, the 2.5-square "near the lens" reach covered the whole boom, down to the subject's own neighbours.
- Fix: the ground half (walls, steps, tall props) stays live. The body half is decided on the pose each camera move
  is heading to and reached on that move's own clock (one glide, never a second bob); at rest it only changes when the
  new answer holds STEADY_HOLD_MS 700 (then eases STEADY_EASE_MS 600); a hand drag/orbit keeps the live answer. Only
  bodies on the lens half of the line count (min(2.5 squares, half the boom)). battle.js `_camBodyTopPx(..., steady)`
  reads the footprint as the circle round its longest half axis (facing never changes it).
- Covers every spell, attack, item, move and turn pan on the board rig, own and CPU turns, host and guest (camera
  only, each viewer's own). Cine (Action Cam ON) shots never used the clear board (`_cineShotId`), so they are unchanged.
- Kill switch `window.EW_NO_STEADY_BOARD = true` (old behaviour exactly). Probe `ThreeCamera.steadyBoardState()`.
- Proof: /mnt/project-files/stasis-beam-camera/stasis_camera_before_after.jpg (before: pitch dips to -68 on a CPU
  Stasis Beam; after: three casts flat at -50; parked pair at one spot: old craned ~6 squares, new keeps the angle).

## THE STEADY CRANE (2026-11-08, three-camera.js)

mondo, after THE STEADY BOARD: "but my action cam is on". Same complaint (enemy Stasis Beam, the camera lifted up and back
down after the attack landed), on the cinematic spell shot.

- Recorded every frame on CPU Stasis Beams in a real VS CPU match with the Action Cam on (caster forced onto the beam,
  14 casts from 4 casters, a flying target included). Two faults, both on every spell shot:
  1. The shot's lens was lifted off the ground by rules judged again every frame on the live, gliding pose: THE SIGHT
     LINE (lines to the pivot and every guarded body, plus THE LENS FOOTPRINT's 0.4-square ring round the lens) and the
     frame guard's post-slide "never inside the ground" ring (+0.45 square). On the face cam or the victim beat, the
     caster's high ground passing under the ring's edge lifted the lens ~2 squares and dropped it within half a second,
     with no camera call (3 of 8 old casts).
  2. When the shot ended, THE CLEAR ANGLE reset (`newShot` on id -> null) and the lens swung ~0.7-1 square round the
     target in one frame while the frame still held (5 of 8 old casts).
- Fix: the crane (sight lines + footprint ring, judged at the frame guard's last offset) is decided on the beat's TARGET
  pose (target pivot/zoom/tilt + the clear angle's want) and rides the controller's own eased progress
  (`cam._ease`); a cut, or a move within 150 ms of one, lands on it at once; at rest a change must hold 700 ms then
  eases 600 ms; once the shot is over the held frame keeps it. Frame by frame the shot's lens (guard clamp and the last
  LENS FOOTPRINT clamp) only uses a 0.15-square ring + 0.2 square (`LENS_HARD_FOOT_TILES`). A finished shot keeps its
  clear angle while its frame holds (`_caHold`, keyed like the guard carry), eases it home over GUARD_CARRY_FADE_S when
  the rig moves on, drops it on a cut home. CINE_MIN_EYE_TILES stays live.
- After the fix: 0 of 7 casts bobbed or swung. Camera only, each viewer's own (host and guest run the same rig).
- Kill switch `window.EW_NO_STEADY_CRANE = true` (all of it, old behaviour). Probe `ThreeCamera.steadyCraneState()`.
- Proof: /mnt/project-files/stasis-beam-camera/stasis_action_cam_before_after.jpg.
- Harness: wrap GAME.doSpell (the AI calls it through window.GAME) to force the beam, block GAME.doMove for the forced
  caster, teleport with u.x/u.y + ThreeRenderer.invalidateUnits(); a temporary `window.__ewCam = camera` line in battle.js
  (never commit). Freezing the clock with a performance.now hack cancels the shot: record per frame instead.

## THE CLEAR DROP (2026-11-08)
mondo (Infernal Hurl on the Hell arena, the landing pick up): "for infernal hurl and other spells like it, the camera zooms out
way too much and is too far over to the left", with a second shot framed by hand (caster, held body and landing squares close
in, just right of the ability list). Two causes, measured in a real VS CPU match (Fallen Angel, Action Cam on, 1728x905):
1. THE CLICKABLE PICK squeezed the whole landing ring into the strip right of the WIDEST panel (the low target/CANCEL panel), as if
   it ran top to bottom, and filled 86% of that strip: the ring came out small at the far right.
2. THE CLEAR BOARD (three-camera.js) craned the lens ~6 squares up over the arena's rock spires (gaze held on the focal): the
   real view sat at 12.7° from vertical and 1.55x the eye distance the fit solved (asked 20°).
Fix, battle.js `_clearDropFrame` (used by `_frameSpellTilePick` when opts.clearDrop, i.e. every THE DROP PICK frame: the sky throws
To the Moon / Abduction Beam / Dragon Toss / Infernal Hurl, Teleport's landing, the tosses Horn Toss / Suplex / Fifty Times Its
Weight): reads what really covers the screen panel by panel (`_clearDropCover`: the hrlg menus incl. the faded list, turn clock,
scoreboard, match meta, prompt bar, desc bar, minimap) and searches the slide (cx -0.3..0.8, cy -0.25..0.35) and eye distance
for the CLOSEST view with every lit square's corners on screen (CLEAR_DROP_EDGE 0.94) and each square's middle and inner face
(CLEAR_DROP_FACE) out from under the panels (CLEAR_DROP_PAD_PX 10), head-room words on screen, never tighter than ±3 squares.
Of views within CLEAR_DROP_NEAR (4%) of the closest it keeps the one with the most room round the lit squares (8 px steps), then
the most centred. A toss's far ends are frame-only (`frameOnly`, shown, not required clear of panels). It then asks
`ThreeCamera.boardLiftAt(cx, cy, fy, dist, tilt, yaw)` (new, read-only: THE CLEAR BOARD ground + steady body lift for a pose)
and, while the crane would lift, solves again at the steeper tilt the lift lands on (up to 4 times), so the screen shows the
fit. The slide rides `camera._clearFit.slide` and `_ewMenuSlide` uses it; the tilt rides the frame into moveTo and the refit.
Result (same match, same panels): Infernal Hurl ring 45% → ~68% of the screen height, clear of the list / BACK / CANCEL, like
his shot; Horn Toss zoom 0.56 → 0.93. Kill switch `window.EW_NO_CLEAR_DROP = true` (back to THE CLICKABLE PICK). Probe
`window._clearDropState()`. Viewer-local camera, nothing relayed (a guest frames its own drop pick from state-sync).
Proof /mnt/project-files/throw-camera/ (infernal_hurl_before_after.jpg, horn_toss_before_after.jpg). Teleport shares the sky
path (solid) and was not driven on screen.

## THE SHOT GRAMMAR — every spell shot cuts or moves, never both (2026-11-10, battle.js + three-camera.js)
mondo: "a lot of times the camera spins around/pans when a cut would be better, or vice versa ... spazzing out bc its trying
to zoom in/out and spin/rotate/pan at the same time but then it cuts to a different angle anyway ... it will cut too early
away from the spell landing or the person taking damage ... completely rethink these spell animation camera shots".
The grammar (approved by mondo 11-10, memory `spell-camera-grammar-20261110`): four shots (CAST, HIT, FOLLOW, REVEAL); cut
OR move, never both; no move a cut throws away; the shot opens with a cut; cut on the release, land on the impact; hold the
hit >= 1 s; a kill keeps the close-up; cuts >= 0.5 s apart, no jump cuts; auto helpers decide AT the cut; one cut home.

What the recordings showed (every spell recorded with Action Cam on, the real HUD cast, every drawn frame logged; tools
/mnt/project-files/spell-camera-20261110/tools, table /mnt/project-files/spell-camera-20261110/):
1. ENTRY SWOOP: every rig's opening beat was a 380-560 ms glide from the board view to the caster that turned up to 180°,
   zoomed x3-15, tilted and panned at once, then the shot cut away anyway.
2. The windup drift orbited 12° while it pushed in (turn + zoom).
3. AUTO TURN: THE CLEAR ANGLE re-picked from the director's heading on every sig change (a push-in, a refit, a new body) and
   eased the lens 50-160° round on its own, mid-beat, a moment after a cut. Its pick for a cut also came a frame late (the
   cut is consumed by the sync camera._apply() runs, before the rig arms the frame guard): a second cut 16-110 ms later.
4. The groundAoe 'print' pull-back turned + zoomed + tilted after the hit, then the return cut threw it away.
5. The kill confirm cut from the dying body back to the caster.
6. multiHit alternated ±60° re-angle cuts every 180 ms.
7. The return home glided (turn + tilt + zoom + pan) when it turned less than 60°.

The fix lives under every shot (rigs, family directors, bespoke sequences, kit shots, VFX retargets all move through
_cineBeatMove / _cineHardCut), nothing per spell:
- battle.js `_shotGrammarMove` (in _cineBeatMove): a glide that turns > SHOT_GRAMMAR_TURN (40°) together with a zoom / pan /
  tilt, turns > 75° alone, crash-zooms across the board, or is the shot's opening reframe, is a CUT to its end frame. A
  FOLLOW (`_sgFollow`: `_cineRetargetShot` riding a thrown / dashing body) stays a glide. A reframing glide that cannot land
  before the shot ends is not started.
- `_shotGrammarCut` (in _cineHardCut): a cut that barely changes the frame is a 300 ms glide; a cut the shot ends within
  SHOT_GRAMMAR_MIN_CUT_MS (500) of is dropped; a cut within 500 ms of the last waits (a cut in the same frame replaces it).
- HOLD THE HIT `_shotGNoteRead` (from the floating-number layer, so the guest runs it off the relayed numbers): a number on a
  body that is not the caster locks it for SHOT_GRAMMAR_READ_MS (1 s) and holds the way home (`_cineHoldImpactFor`). A beat
  that looks away or pulls out wide waits for the read (`_shotGDefer`, with the beats issued in the same turn; a newer beat
  replaces it); a beat that only re-angles the body being read is dropped (multiHit's flurry now holds one angle).
- The self-cast's opening (`_cineOpenBeat`, a camera.moveTo the beat layer never saw) cuts when it reframes (`_shotGOpenIsCut`).
- The windup drift is a push-in only; `_spellDirKillConfirm` no longer cuts off a death.
- `_shotGAdvanceGuard`: a cut within 250 ms before the frame guard's own cast -> travel -> hit switch moves the guard on with
  the cut; `_cineArmFrameGuard` re-syncs (camera._apply) when the rig cut in the same task, so the clear angle picks the
  cut's angle for the right bodies before the cut is drawn.
- `camera._returnIsBusy`: a return home that turns > 25° with a pan / tilt / zoom, or pans > 2 squares with a crane, cuts.
- three-camera.js THE CLEAR ANGLE: picks at a cut (pending until the first pick with bodies in the SAME drawn frame,
  `_caFrameNo` / `_caCutFrame`), lands with it (the smoother snaps); later picks are mid-beat: only for a blocked view
  (0.8 better), at most CA_MIDBEAT_MAX (30°) from the cut's own angle, eased over CA_EASE_GRAMMAR_S (0.55 s).
Viewer-local camera code; host and guest run the same rigs on the relayed shot, the read lock comes off the numbers both
draw, nothing new is relayed (RULE #2). Kill switch `window.EW_NO_SHOT_GRAMMAR = true` (the old behaviour, both files).
Probe `window._shotGrammarState()` (seq, beats, cuts, the read lock, the shot's end, the last 20 decisions);
`ThreeCamera.clearAngleState()` now carries cut / heels / dt.
Known leftovers (not the grammar): a knocked-back SECOND body can slide out at the frame edge while the frame guard follows
(AUTO MOVE / CUT AWAY on Big Kick, Wing Attack, Tsunami); party buffs pop their numbers at the cast, before the party shot.

### THE SHOT GRAMMAR, pass 2 (2026-11-10, from the after run of all 885 spells)
Before the grammar 120 of 877 recorded casts were clean, after PR #1094 770 of 876, with pass 2 807 of 876 (per-spell table:
/mnt/project-files/spell-camera-20261110/SPELL_CAMERA_TABLE.md; the 105 flagged + 30 clean spells re-recorded on pass 2:
43 of the flagged now clean, 1 of the 30 clean picked up a small guard drift). Pass 2 fixes the shared causes of the leftovers:
- THE NUMBER WAITS FOR THE LENS (`_shotGNumberWaits` / `_shotGWaitTick`, in `_realShowFloatingTextAtTile_impl` before the
  guard note): a NON-damage number (buff, heal, shield, status, MP...) on a body outside the live shot's letterbox waits until
  the lens shows that body (also past the shot's end: its last frame can hold ~1 s before the cut home) or
  SHOT_GRAMMAR_NUMBER_WAIT_MS (3 s) passes, then pops with its guard note and read. It
  was: the shot opens on the caster, the party buff / shield numbers popped on the allies at the cast to an empty frame (War
  Cry, Rally Command, Iron Bulwark, Shield Bash, Astral Barrier...), the frame guard then backed the lens off the caster on
  its own and the read lock held the party shot back; a drain's heal on the caster popped while the lens was on the victim.
  Damage numbers never wait. Viewer-local (the guest's relayed numbers run the same layer). Kill switch
  `window.EW_NO_NUMBER_WAIT = true`. The in-frame test projects the middle of the drawn body
  (`ThreeRenderer.unitScreenBox`, after `cam.updateMatrixWorld()` so a cut in the same tick counts) inside 3-97% x 11-89%
  of the canvas.
- A reframing glide must land and hold SHOT_GRAMMAR_LAND_HOLD_MS (400) before the shot ends, or it is not started (the
  debuff family's god-shot pull-out landed 60-200 ms before the cut home).
- A drift kept as a glide turns at most SHOT_GRAMMAR_DRIFT_MAX (24°), same way round (the windup orbits `_capOrbit` turned
  40-50° while they zoomed, then the hit cut threw the arc away).
- `camera._returnCut` measures the turn home from the DRAWN heading (logical yaw + `ThreeCamera.clearAngleState().delta`):
  the held clear-angle offset easing out made a "17°" glide home swing 39° while it craned out and zoomed out ×8.
Still left: the frame guard's own correction eases in over ~0.4 s after a hit (AUTO MOVE, ~45 spells, about 1 square; the
next step would land it with the cut), the clear angle's 30° unblock nudge on shield casts, drop / leap attacks land the
victim just under the bottom letterbox bar (Descending Wrath, Predator Drop, Divine Swoop, Feral Dive), a knocked-back
second body slides out while the guard follows the first (Tsunami, Gale, Body Check). Recorder limits, not the camera:
two-step casts (Horn Toss, Fifty Times Its Weight, Swing Door, Suplex) and remains / high-ground / chess spells need a setup
the recorder does not make. Recorder + analyser: /mnt/project-files/spell-camera-20261110/tools (sc-an.js skips a held
number's first call and judges a number on the first frame drawn after it pops).

### THE SHOT GRAMMAR, pass 3: the frame guard decides at the cut (2026-11-10)
The leftover of pass 2: the lens slid about a square on its own after a hit on ~50 spells (AUTO MOVE). Instrumented runs
(`_ewFrameGuard().solve` + FOV per frame) found four shared causes, all fixed in the shared camera code:
- THE LENS COMES BACK ON THE CUT (three-camera.js `setFOVAtCut` / `fovAtCut` / `_fovAtCutTick`, battle.js
  `cineDollyZoomRelease`): the control family's Vertigo push (`cineDollyZoom(-11, …)`) and the executions' lens tricks gave
  the lens back on a 220 ms timer: FOV 34° → 45° in one frame while the shot still held the victim, then the frame guard
  (which had dollied back for the narrow lens) let go and the eye slid 1.1 squares in (Cordyceps, Brainwash, Eyes Go Black,
  Into The Sack). The release now names the lens to come back to; the next cut (`snapImmediate`) restores it on its own
  frame, a shot that ends on a glide eases it back over 0.45 s, 8 s without a cut eases it too, the battle ending restores
  it at once. While a restore waits, `setFOV` sets its destination (like the swoop's rule) and the next lens trick takes it
  as its base. The sniper POV's first-person lens still goes back at once (`{ now: true }`). A release stops the running
  tween (`_cineDzGen`). Kill switch `window.EW_NO_LENS_AT_CUT = true`.
- THE GUARD HOLDS ITS FRAME (three-camera.js `_fgSolve(…, H)`, `_fgHold`, `_fgBeatKey` = the hand-off key + a cut
  counter): within one beat (one rig on one subject aimed one way, since the last cut) the correction only grows; the slide
  stays put unless a body needs it moved. It used to re-solve from scratch every frame and relax the moment a body's need
  shrank (a lens widening, a number's body leaving, a push-in ending). Probe: `frameGuardState().held`. Kill switch
  `window.EW_NO_GUARD_HOLD = true`.
- THE LANDING IN THE HIT FRAME (battle.js `_cineGuardLandingPts`, `_cineCastCtx.moves` from `forecastSpellPlan`'s
  `plan.moves`, `G.moves`): a pushed / pulled / thrown victim keeps its landing tile in frame from the hit on (the forecast
  landing, or its logical tile once the logic moved it, so chained knocks count), and a body lifted more than half a square
  off its ground (`unitElevationZ`) keeps that ground in frame. It was: the hit cut framed the body where it stood and
  ~600 ms later the guard slid 1-2 squares after it (Gale, Fire Hose, Tsunami, Sonic Breaker, Wing Gust, Body Check, Stone
  Drop). Kill switch `window.EW_NO_GUARD_LANDING = true`.
- THE GUARD CUTS (three-camera.js `_guardStepCheck`, battle.js `camera._guardMayCut`): a correction that jumps 1.6+
  squares inside 0.15 s (the hit beginning while the lens held the travel or the caster, with no cut of its own: Probe,
  High Noon, Chivalry, Stone Drop's lift) lands as a cut on the same angle when the grammar allows a cut (half a second from
  the last cut and from the shot's end; it counts as the shot's cut and logs "guard cut"). Smaller jumps still ease in (a
  cut that small on the same angle is a jump cut). `snapImmediate({ guard: true })` keeps the hold and skips the clear
  angle's re-pick (it already ran for that frame). Kill switch `window.EW_NO_GUARD_CUT = true`. Probe
  `ThreeCamera.guardCutState()` ({ at, sq, cut: false = refused }).
- THE CUT'S OWN FRAME (three-camera.js `_snapFrame`, battle.js `_cineGuardNoteHit`): a cut is drawn on the next render, so
  every sync in the rAF frame of the cut snaps again (`camera._apply()` runs `sync` at once and the render then skips its
  own), and a number popping in the same task as the cut re-syncs: the party shield numbers that pop with the self-cast
  hero shot's cut are framed by the cut instead of the guard sliding back two squares a frame later.
- A body noted by a number mid-shot is never the frame's subject (`G.armed`): only a body the shot was armed with gets the
  primary windows (CINE_GUARD_HIT_HIGH / LOW), so the first ally number of a party buff no longer pulls the hero shot round
  to centre that ally.
Viewer-local camera state; the guest runs the same guard on its relayed shots and numbers (it has no cast forecast, so its
landing comes from the logical tile once the state sync moves it). Nothing new is relayed (RULE #2).
Recorded: the 58 spells still flagged after pass 2 (whose cast went off) plus 28 clean ones re-recorded on pass 3: 25 of the
flagged are now clean (AUTO MOVE 45 -> 25, CUT AWAY 10 -> 0, HIT UNSEEN 5 -> 1), 1 of the 28 clean picked up a 1-square
guard growth (Marrowstorm: its fourth body's number lands late). Whole game: 832 of 876 clean casts (807 after pass 2, 120
before the grammar); table /mnt/project-files/spell-camera-20261110/SPELL_CAMERA_TABLE.md. Still left: leap / drop attacks
ride the caster's jump (Divine Swoop, Feral Dive, Descending Wrath), the clear angle's 20-30° nudge round a blocking body
(Space Disco, Round Up), guard steps under 1.6 squares (strike family ~1 square: the eye's floor under a push-in), short
re-framing glides right after some opening cuts, and the board camera still easing from the target preview when a bespoke
shot opens late (Colossal Crush, Crop Circle, Headshot).

## THE HIT SIDE — who hit whom reads at the hit (2026-11-11, PvP demo list item 3 "readability under pressure"; plan https://claude.ai/artifact/W2nQT5ZYg5h3jCRPk7F7eT, mondo: "Build 1-4")
The two-seat check found every side cue buried at the hit: the victim's ring under the impact circles and danger plates, the
body white (his hit blink: KEPT as it is), the number in the element colour on both seats, a fire ultimate a flat white wall on
the victim's screen for about a second. Looks only, shared code for every attack and spell; no rule reads any of it.
- **1 THE FLARE** (three-renderer.js `hitSide` / `_updateHitSides`): on the hit frame a ring in the VICTIM's side colour
  (the team ring's own rule and colours: `_isAllyPlayer`, `TEAM_RING_ALLY_COLOR` cyan-blue = yours, `TEAM_RING_ENEMY_COLOR`
  pink-red = theirs) pops a little wider than the unit's ring (peak 1.24 + 0.04 per weight step), holds the freeze, settles
  back onto the ring over ~0.6 s. Canvas texture on a `MeshBasicMaterial` (no custom shader, so WebGPU needs no node
  program), normal blending over a dark keyline, `renderOrder` `_HS_ORDER` 400: after every VFX layer (particle batches
  99-103, signature meshes 150-218), before the floating text and plates (5000+). At 170 the firestorm shells (205-212)
  washed the near half out. Depth-tested with the team ring's polygonOffset, so walls and bodies still hide it.
- **2 THE ATTACKER TELL**: the attacker's ring pings once in ITS side colour (0.46 s, one ping per volley) and an arrowhead
  in that colour sits just outside the victim's flare, pointing at the attacker. Only when this seat may see the attacker
  (`_hitSideSees`: the concealment rule + the fog renderer's visible set): a hit out of the dark never points home.
  THE ROOF FIX (same day, the review on PR #1106): the tile set alone was not enough. An enemy in a roofed room stands on
  a LIT square with its body hidden (`_unitLosSeen`, the Z-exact unit fog), and the arrowhead still pointed at it. Now
  `_hitSideSees(unit, entry)` = the body is drawn on this screen (`entry.group.visible`: held, other realm, fogged,
  concealed) AND not concealed AND, under fog, square lit AND `_unitLosSeen`; `_updateHitSides` asks again every frame
  for the arrowhead, so an attacker that leaves sight takes its arrowhead with it. Probe: tools/roof_probe.js in
  /mnt/project-files/hit-readability-20261111/ (stubs the 3D sight probe over one enemy on a lit square).
- **3 THE NUMBER EDGE** (battle.js `_hitReadSideEdge` in `_hitReadDress3D`; 2D board `_hitReadDressDom`): the number keeps
  its element fill and the thin black line next to the digits; the outer dark band and a small rim outside it take the
  victim's side colour. Runs on the finished canvas, so the UI Maker Floating text look still applies underneath.
  three-renderer.js `_buildFloatTextCanvas` hands over the outline width (`c._ewLineW`).
- **4 THE STEP BACK + THE TAME FIRE** (three-vfx-effects.js `_hsNote` / `_hsBackAt` / `_hsTame`, three-vfx.js `_batchFlush`):
  for 0.4 s after a hit lands on a square, see-through signature meshes centred on it and the flash / ground-ring
  particles on it draw at half strength, easing back over 0.16 s. A FIRE spell (the Riot context's new `fire` flag, from
  the spell's element) gets its shells' colours clamped (no white heart: g ≤ 0.84, b ≤ 0.34 of the max), gain ≤ 1.2 and
  half strength, so stacked additive shells stay red-orange-yellow; on a hit with no area the firestorm column is cut to
  1.5 squares and narrowed with it (`_hsFireH`; Dragonfire's was 3.4 × its breath scale and 4 squares wide at the top) and
  `spawnFlameBurst3D` is capped the same; big fire meshes and billboards fade inside ~2 squares of the lens (per mesh /
  per particle, no shader change). The capstone bloom's thin light column keeps its height (it is the ultimate's stamp,
  not fire) at the stepped-back strength.
- **Hook + relay**: battle.js `_juiceHitFx(target, w, hs, kill, source)` -> `VFX3D.juiceHit(tx, ty, w, hsMs, kill, unitId,
  srcId)` -> `ThreeAnim.hitBlink` + `ThreeAnim.hitSide`. online.js already relays juiceHit (`_VFXX_ANCHORS.juiceHit`), the
  attacker rides as an ID (RULE #2, never the unit). The floating-text relay's `hit` gains `s` (the victim's player) and
  `wt` (the hit weight, which was never relayed: the guest's numbers were always weight 0). Each seat works its own sides
  out from its own `_isAllyPlayer`, so host and guest see opposite colours on the same hit.
- **Off switches** (console, live): `window.EW_NO_HIT_SIDE = true` (all), `EW_NO_HIT_SIDE_A` (flare), `_B` (attacker
  tell), `_C` (number edge), `_D` (step back + fire). Over reloads: localStorage `ew_hitside` / `ew_hitside_a` … `_d` = `off`.
- Probes: `window._ewHitSideOn(part)`, `window._ewHitSideAlly(player)`, `ThreeVFXEffects._hsLive()`.

## THE QUARKS LAYER ON WEBGPU (2026-11-11)
mondo: "Do we want the spell particle layer to run on webgpu? Can it?" (WebGPU became the default that day, PR #1124). The
Spell FX Layer (three.quarks fire column + embers + smoke on fire / explosion spells, his setup ships it ON) never drew on
the node renderer: the library draws through its own GLSL ShaderMaterial. three-vfx.js now keeps the SIMULATION (the same
three emitter definitions, `ParticleSystem.update(dt)` without a BatchedRenderer) and draws the particles itself there:
`_qkNDraw` writes every live particle (position, colour, alpha, size, rotation) into one InstancedMesh per sprite
(`fxQuarksNode:flame|ember|smoke-soft`, `_batchMaterial` = the batched particles' material with aEwOp, cap 2048 each),
billboarded on the CPU, same blending and renderOrder. The classic path is untouched. index.html no longer forces
EW_QUARKS = false on the node modes and the Settings row shows there again. Off live: `window.EW_NO_QUARKS_NODE = true`.
Proof (node renderer on its WebGL 2 backend vs classic, same fight): /mnt/project-files/webgpu-default-20261111/spell_layer_*.jpg.
Not seen on a true WebGPU device (headless). Online: the layer rides `fire()` as before, the guest draws it from the relayed event.


## THE LAST STAND OUTLINE AURA — Last Stand + Flow State as an anime aura on the silhouette (2026-11-12)
mondo: "can we redesign the last stand aura? ... more like an dbz or one piece or demon slayer anime esque aura, around
the perimeter of the unit? Maybe we can use the red and blue outlines that are already drawn around enemy and friendly
units, as a starting point"; then "yes i want to fix flow state too"; chose "Spikier flames first" over the first round
lobes; OK'd mock-up 4 ("okay yeah that's better"). three-renderer.js only, block "THE LAST STAND OUTLINE AURA".
- A unit with `_lastStandTriggered` or `_killStreak >= 3` no longer gets the round shroud (shells, ground ring, glow,
  streaks, crackles, point light). Model units: 6 inverted hulls + a solid core band on the body's own meshes, the team
  outline's per-unit stencil mask (only outside the silhouette), each shell further out and further up, each cut by the
  same upright triangle-wave columns (narrower per shell) = pointed tongues peaking over the head. Stepped 12x a second.
  Flat bands, normal blending. Sprite units (9 races with no model, a failed model): one plane behind the billboard,
  `_LS_SPR_FRAG` does the same shells by sampling the art's alpha.
- Colours `LS_AURA_PAL`: Last Stand = viewer's side (own cyan/blue, enemy pink-red), Flow State = gold on both sides.
  Last Stand wins over Flow State; a spell's power-up burst (`EWPowerAura.burst`) still draws the shroud and hides the
  outline aura while it lasts.
- State-driven like before (`_updateUnitAuras` → `_lsAuraWear` / `_lsAuraTick`): no relay, host/guest/replay alike;
  the shells carry `_ew_teamOutline`, so cloak, the cine gate and sprite-sheet play hide them with the outline.
- Node twins: 'last stand aura', 'last stand aura sprite'. Seen on classic WebGL, the node renderer's WebGL 2 backend
  and real (SwiftShader) WebGPU: /mnt/project-files/last-stand-aura-20261112/05-07. Lesson: the stripe coordinate must be
  taken at the PUSHED vertex; at the body point the classic renderer drew round lobes.
- Off (old shroud everywhere): `window.EW_NO_LS_OUTLINE_AURA = true`. Tune: `window.EW_LS_AURA_TUNE = { width, lift, time }`
  (`time` freezes the tongues: compare variants at the same instant, never free-running stills).
- Not seen: a real 2-player online match, a boss-size unit, his Mac. Top-down play camera shows the tongues short
  (they point at the lens).

## THE NOISE PACKS: the wash on every hit square (2026-11-12)
mondo: "Uploaded 4 folders of noise and texture packs ... making tile effects when spells hit ... show me examples first",
then of the examples "Yeah looks good, go ahead". The packs are Screaming Brain Studios' (CC0, 512 seamless 128 px sheets:
Abstract Noise, Abstract Texture, Noise Texture (18 families), Seamless Abstract). His upload is in R2 `dirtymondo`
`inbox/SBS .../`; the sheets the game uses are on `ewmusicsfx` `Assets/fx/noise/sbs/<family>_<nn>.png` (`absn_NNN`,
`abst_NNN`, `seam_NN` for the three other packs).
- three-vfx-effects.js THE NOISE PACKS (after THE FIRE PASS): `_nzStage` rides `_fireStage` (the relayed beats, so the guest
  draws it). On the burst of a `type: 'damage'` spell whose `vfxElement || element` is in `_NZ`, `_nzWash` lays one splat on
  each square of the windup's footprint (a self-centred blast skips the caster's square; at most 25 squares).
- The splat: a disc (radius 0.6 square) with vertex alpha 1.7 in the middle and 0.1 at the rim, two sheets from `_NZ`
  (the bright one added, the second a flat-colour stain so it reads on a pale floor), `alphaMap` = the noise and
  `alphaTest` climbing: it grows in from its brightest lines and is eaten from the rim and the dim parts. Plain
  MeshBasicMaterial (vertex alpha + alphaMap + alphaTest draw the same on the node renderer; no TSL twin).
- `_NZ`: element -> [sheet, colour, second sheet, its colour, turn rad / s] for psychic, ice, lightning, poison, water, fire,
  wind, earth, nature, sonic, metal, blood, shadow.
- Off switch: `window.EW_NO_NOISE_WASH`. Console: `EW_NZ_WASH(tiles, element, rank, { life, freeze })` (freeze 0..1 holds one
  point of the life for a still), `EW_NZ_GROUND(tiles, o)` (the examples' overlay sheet, console only).
- Seen: direct calls + the stage beats on the node renderer's WebGL 2 backend. Not seen: real WebGPU, classic WebGL, online
  guest, frame cost on a weak PC.

## THE SPIRIT LOOK + THE CORD (2026-11-12, astral build 1) — three-renderer.js
`_astralLook(entry, on, now)` runs per frame on a unit with `status.projecting`: material colour 0xe6f4ff, emissiveMap nulled +
emissive 0x9cc8ee at 0.62 (the per-frame grey / self-glow pass would repaint it otherwise), depthWrite off, opacity 0.78, a hover
lift of 0.16 square with a slow bob; everything restored when the status ends. `_astralCordsUpdate` draws one TubeGeometry cord from
the body to the spirit, own 0x4fd8ff / enemy 0xff7a5c (the RIOT colours), only while both pieces are drawn for the viewer (fog safe).
Rules: champions-combat.md "THE ASTRAL BODY".


## THE AP TALLY (2026-11-13, mondo: "underneath the damage number ... a tally of how much AP you will or wont get back")
- THE NAME RIDES THE BAR: the heavy action-cam chrome writes the spell name inside its top letterbox bar (`.acam-bar-name`,
  shrunk to fit, never cut); the corner TOTAL DMG sits where the name was. The light chrome (no bars) keeps the corner name.
  The name leaves with the bars; the total + the tally linger.
- THE TALLY (battle.js `_apTallyBegin` / `_apTallyNote` / `_apTallyBuild`, the draw `_acApTallyPre` + `_acApTallyShow`;
  styles-cinematic.css `.acam-ap-*`): two beats. 1) with the hit, each word the press judges lands under the total with its
  multiplier (SUPER EFFECTIVE, <EL> WEAK, STATUS COMBO, RESISTED, <EL> RESISTED, IMMUNE) in place of popping over the target;
  2) when the press resolves (`_showPressFeedback`) each line gets its AP worth stamped on (+2 AP, -1 AP, entropy points),
  then the sum line lands (AP BACK / AP LOST / TO ENTROPY / NO AP BACK / NO PRESS). CRITICAL HIT, COUNTERED, DODGED and
  EARLIER FUMBLE are lines too. The "+2 AP!", ENTROPY!, WASTED!, NO PRESS pops over the caster only fire when no tally shows.
- Numbers are what happened, never a forecast: AP from the press result, entropy from the gauge's own before/after (a full
  gauge reads GAUGE FULL). Own cast cyan-blue, enemy pink-orange, loss red, entropy violet. Existing sounds only
  (uiCursorMove per line, uiBack on a loss line, buff / uiError / manaRegen on the sum).
- A hit only files its words in the tally while its press is being judged (the caster's own spell hits with the collector
  armed; a basic attack's type matchup). Slams (`noPress`), DoTs, summons, traps, late barrage hits keep their pops.
- No shot chrome (Action Cam off, a counter): the tally shows alone in the same corner (`.ap-solo`) and clears itself.
- Online: host relays `ap-tally-pre` (beat 1) and the lines inside `press-feedback` (`tally`); the guest colours them by its
  own seat and asks its own fog. Fog: an enemy's tally shows only if `_shouldCameraFollowUnit`.
- Off switch: `window.EW_NO_AP_TALLY = true` (the old pops come back).
- THE RULE THAT CAME WITH IT (his pick on the card, "extras pay Entropy"): champions-combat.md "EVERY EXTRA SOURCE".
- Seen on screen (real casts, Grave Chill): super effective, super effective + combo, combo on a resisted type, resisted
  only. Built but NOT seen on screen: basic attack crit, counter, the guest's view, Action Cam off, multi-target spells.

## THE LIFEGUARD (2026-11-16, three-vfx-effects.js, before "THE SPACE PROPS")
Her red-and-white ring is the Beach pack's lifebuoy (data.js catalogue `beach_life_ring`; three-renderer.js `_SPELL_CAT_KEYS` +
the spell warm list `_SPELL_MISC_KEYS`); a striped torus in the same colours stands in while the file streams. Rings that tell the
side follow THE RIOT PASS from the viewer's seat (cyan-blue yours, pink-red theirs); the buoy stays red and white.
- Rescue Tube (`pull` intent, the battle.js rope stays): the buoy is thrown on an arc, drops over the ally's waist and rides in
  with the body (it eases to the ally's board square from the yank on; the model group stays on the old square during a
  displacement tween, so getUnitWorldPos left it behind); a splash at the bite.
- On Duty (`aura`): three whistle rings at head height, the buoy held up, then the watch ring runs out to 4 squares.
- CPR (`aura`): a red heart pumps three times on the chest (a ring each), the breath ring, then the green heal.
- The save + every Three Whistles haul: `fireGeometry('nrOnDuty:save', x, y, 0, { fromX, fromY, owner, delay })` (relayed to the
  guest by online.js): the buoy drops over the saved ally, a splash + side ring, one whistle ring from her.
- Inservice (warCry `aura`, radius 2): two whistle rings, a ring on every square of the drill zone, the side ring to its edge.
- Three Whistles: `fireGeometry('nrThreeWhistles:blow', …, radius)`: three big whistle rings + three floor rings to her reach.

## THE SAMURAI SLUG (2026-11-17, three-vfx-effects.js, right after THE LIFEGUARD)
Thread "Polish Samurai Slug spells and VFX". Two tones for the slime (the black ooze 0x23261c, its green sheen 0xa8e04a) and the
blade's white; rings that tell the side follow THE RIOT PASS from the viewer's seat. Helpers `_sl*`; kill-switch `EW_NO_SLUG_VFX`.
- Slime Slash (`impact`): a green-sheen crescent then a thin white edge through the body; the ooze splats on its square.
- Salt-Proof Stance (`aura`): six shell plates in the side's colours rise round him, salt grains fall and bounce, a side ring;
  `fireGeometry('nrSaltProof:ring', x, y, 1, { owner })` (battle.js, relayed): the 4 squares round him splat with ooze in turn.
- Iai Draw (`impact`, on the charge's arrival): no wind-up, one hairline white cut across the body, the flash a beat after, a flat
  white crescent; `fireGeometry('nrIaiDraw:lane', landX, landY, 0, { fromX, fromY, owner })` (both charge paths in battle.js): a
  strip of the side's colour along the lane, then each square splats over.
- Ronin's Wake (`aoe` with `geom3D`): a side ring to his reach + a sheen ring, then every enemy in the ooze within reach (fog-gated)
  is cut in turn, nearest first, 110 ms apart: the slime spits up, a white crescent, a green root ring.
Probe: /mnt/project-files/samurai-slug-polish/probe_slug.js (real VS-CPU TDM; `SLUG_CPU=1` also lets a CPU slug play 3 rounds).

## THE MAGICIAN (2026-11-16, the new races; mondo: "work on their spell pools and spell vfx")
Code: three-vfx-effects.js block "MAGICIAN" right after the Mime rows (same `pzSig` / `_pzDef` hook, helpers `_mg*`). Canvas
textures (the stage deck's back, the ace of spades, a dove in two wing frames, the saw blade) + R2 terrain sheets (leather hat,
wood crate, the better gold via `gold.png`). No screen flash. Every ring's colour = the Magician's SIDE from the viewer's seat
(`_mgSide`: yours `#1deeff`, theirs `#fd1674`; gold with EW_NO_RIOT_VFX(_C)); the spell keeps stage purple / red / white / gold.
- **Sleight of Hand** (aura on him): a white glove fans five face-down cards beside his shoulder, closes to one, turns it face down and
  it goes up his sleeve; ring at 980 ms. The SAME look for every trick (the other side must not read the trick off the VFX).
- **Pick a Card** (impact): a fan of face-down cards opens over the victim's head, one rises, turns over to the A♠ and comes down onto its chest.
- **Saw in Half** (impact, the number): the cabinet's gold frame snaps up round the victim (panels 14 % so the body stays in
  sight), the blade crosses at the waist from his side and passes the middle at 120 ms, a white cut line opens, the top slides.
- The tricks springing (battle.js `_magicianFx` → `VFX3D.fire('impact', '_magic*', {tx, ty, owner})`, relayed as vfx3d and fog
  gated on the guest by the square): `_magicDoves` (puff + nine flapping doves + feathers on the aimed square), `_magicVanishOut`
  (puff + his top hat hanging in the air, spinning down, pop) / `_magicVanishIn` (sparkle column on the beat he reappears,
  380 ms), `_magicBox` (a wood crate with gold edges takes the blow, shakes, its sides fall open on him) / `_magicPoof` (the
  ally's side of the swap).

## THE BANKER SIGNATURES (2026-11-16, thread "Polish Banker spells and VFX")
mondo: "Work on their spell pools and spell vfx". three-vfx-effects.js block "THE BANKER SIGNATURES" (after the bligblog/spy
block), the `pzSig` hook, helpers `_bk*`. Visuals only.
- Line of Credit `aura` (the ally, as the loan lands): a gold IOU seal on the floor (reads upright from the lens), stacks of
  dollar bills flutter down round the ally, green-gold sparks.
- Short Sell `impact` (fires on the release, debuff path): a solid red stock chart draws itself over the foe's head (above the
  nameplate) with a "▼ SHORT" tag, crashes, and an orange arrow drops into the body as Shorted lands (~600 ms). Solid, not
  additive: additive red washed pale over grass.
- Foreclose `bolt` (pzOwn, timed on flyMs): a gavel (wood + gilt sheets, no gavel model exists: MODEL_LIST §10 G11) rises up
  and out to the SIDE of the victim across the lens (behind it, a high camera lost the raise), swings down on the hit, rests
  40 ms, gone by +380 ms so the number reads; a red FORECLOSED stamp on the floor; bills fly out; a Shorted victim also spills
  gold coins + a second red ring (the combo reads).
- The settling, fired by the engine through ThreeVFXEffects.fire (relayed to the guest): `collect` (data.js debt onRemove: coins
  hop borrower → banker, green-gold glow), `badLoan` (the borrower went down: bills fall round the banker and burn to ash),
  `payout` (battle.js _settleBankOnDeath: a coin fountain + green arrow at the short-seller). Each draws only the ends the
  viewer sees (_pzSeen).
- Models: `bank_cash` = PSX Mega Pack `cash_1.glb` (three-renderer _MISC_GLB, warmed in _SPELL_MISC_KEYS; colour lifted ×1.6,
  the dollar sheet is dark under the grade). The pack's coin_mp_1 is a dark bronze cut of the money sheet (read black): coins
  are discs in the gilt sheet (`_bkCoin`).
- Proof: shots in /mnt/project-files/banker-pass/ (a close camera with performance.now frozen at set delays, + a real VS CPU
  cast of each spell). Probe scripts in the same folder.

## THE DELIVERY BOY (2026-11-17, three-vfx-effects.js "THE DELIVERY BOY", after the Skater's Board Slam)
The Delivery family had only the generic looks. Now, on the P-Z hook (`pzSig`), side rings from the viewer's seat (yours
`#1deeff`, theirs `#fd1674`, `_dbSide`), the props in their own colours (kraft box, his red print, white steam). Kill switch
`window.EW_NO_DELIVERY_VFX`.
- Hot and Fresh (`bolt`, pzOwn, timed on flyMs = the heal's projectile): a pizza box (canvas: kraft lid, red slice logo,
  HOT & FRESH) tumbles to the ally, lands at its feet toward him, the lid flips up, steam curls out, side ring; the `aura`
  on arrival = green heal motes.
  THE PACK BOX (11-17, mondo "is there pizza from the model list or asset pack you can use?"): the box is now the Pizzeria
  PSX pack's (Elbolilloduro, CC0), `Assets/world/packs/elbolilloduro/ebd_pizzeria_pizza_box.glb` (`_WPN_MODELS.pizzaBox`,
  `_dbPackBox`): nodes `tray`, `lid` (pivot on the back hinge) and `pizza` (the pack's pepperoni pizza, shown when it lands
  and opens). Cut from Pizzeria_Props.glb (nodes Pizza_box.001 = lid, .002 = tray with the parent's 2.66 scale baked,
  Pizza_Peperoni) with gltf-transform: /mnt/project-files/delivery-boy-polish/cut-pizza-box.mjs. The canvas box stands in
  until the GLB has loaded (warmed in the background lane at boot). Kill switch `window.EW_NO_PACK_PIZZA`. The pack also
  has 11 more pizzas (cheese, ham, mushroom, olive, pepper, pineapple, basil, slices) and a closed box (Pizza_box.003).
- Hop On (`aura` on the ally; `fireGeometry('nrHopOn')` per ally from Thirty Minutes or Less): two horn-beep rings at his
  head, a side ring under each, a chevron over the ally pointing at him.
- The drop (`fireGeometry('nrHopOn:drop', x, y, 0, { fromX, fromY, owner, delay })`): dust, side ring, one bell ring.
- Doorstep Dash (`impact`): ding-dong (two bell rings at shoulder height), wood splinters, side-coloured speed streaks down
  his lane, shock ring.
- Thirty Minutes or Less (`aura` on him): a 30 MIN timer face over his head, its red hand sweeps one turn in 400 ms, then
  the side ring.
- The ride itself is three-renderer.js THE RIDE-ALONG (champions-combat.md "THE DELIVERY BOY POLISH").

## THE TECH CEO (2026-11-16, the new races' polish thread cmsg_01XWpxyTn3nnw98znVzKdFjsFPgcTzJantoqmq4McVhjZG)
Acquisition, Disrupt and Layoffs had no look, only a floating word. three-vfx-effects.js "THE TECH CEO" (`_PZ_SIGS.ceoAcquire / ceoDisrupt /
ceoLayoffs`, SPELL_MAP aura rows, `pzOwn`); battle.js `_ceoCast` fires one 'aura' a cast with `sx/sy` (the CEO) and `tiles`.
- SIDE COLOURS from the viewer's own seat (Riot guide): his side cyan-blue, the other side pink-orange (`_ceoSides`: the CEO's side = the
  body at sx, sy, so the guest works it out from the relayed params). What the enemy loses reads pink to them.
- Acquisition: a paper contract (canvas card, ACQUIRED + a gold seal) flies end over end from him to the square; the old side's square
  ring breathes, snaps shut on the landing, his side's ring opens with a short column + floor flash.
- Disrupt: every square of the 3×3 glitches between the two colours on a stepped clock (55 ms), a white scan bar sweeps it, small cubes
  spit up, then it settles in his colour with a rim on each square.
- Layoffs: each scrapped asset pops a ring and becomes a cardboard box (canvas texture) that flies to his chest (under the floating
  words), blue MP motes rise off him, then his side's ring.
- Every piece gates on `_pzSeen` (fog). Proof: /mnt/project-files/tech-ceo-polish/.

## THE FLORIDA MAN (2026-11-17, the new races' polish thread "Polish Florida Man spells and VFX")
Gator Toss, Bath Salts and Hurricane Party had only the stock looks. three-vfx-effects.js block "THE FLORIDA MAN" (after the Banker
block; `_PZ_SIGS.fmGatorToss / fmBathSalts / fmHurricane`, SPELL_MAP bolt / aura / aoe rows, all `pzOwn`), helpers `_fm*`. Visuals only.
- THE BROADCAST (mondo 11-17: "convert [the letterbox bars] to the breaking news lower third, like an actual broadcast"; it
  replaced a spinning newspaper sprite): battle.js `_AC_NEWS` / `_acNewsFor` set `.news` on the action-cam chrome for Gator Toss,
  Bath Salts, Hurricane Party and the finisher Breaking News (keyed on the shot's name, so the guest's relayed shot dresses the
  same). Top bar = navy with a red LIVE bug + the spell name (still hides the scoreboard); bottom bar = a lower third that slides in
  from the left: red BREAKING NEWS tab, the headline on white, a navy ticker of his other headlines (text written twice, looped).
  Bath Salts' light chrome shows the bars too. CSS: styles-cinematic.css "THE BROADCAST".
- Gator Toss `bolt` (timed on flyMs: the jaws close as the number lands): a code alligator (leather sheet, the Sewer Gator's
  `_gtSnout`, tail, scutes, legs, about one square long) hurled end over end, lands nose down and snaps; blood + dust, his side's
  ring; a Wet victim (the x1.5) also throws a splash crown + a water ring.
- Bath Salts `aura`: white salt puff off his face + crystals, then red-orange rage streaks climb his body (SOLID, not additive: an
  additive red washed pale over grass), red eye glints, speed lines blow back away from the lens, green Regen motes, his side's ring.
- Hurricane Party `aoe` (fires with the damage, so the splash is at 120 ms): a squat storm-grey twister (`_wdFunnel` now takes
  `o.color / o.color2`, default unchanged) with rain, the Meshy `flamingo` + `traffic_cone` (warmed in _SPELL_MISC_KEYS), beer cans
  and confetti going round; a splash on every square of the 3x3 (Wet), his side's rim round the area.
- Probe note: the CSS floating numbers run on real time, so a slowed `performance.now` probe shows them before the 3D hit.
  Proof + probes: /mnt/project-files/florida-man-polish/.


## THE TELEVANGELIST (2026-11-17, thread "Polish Televangelist spells and VFX"; mondo: "flesh out their unique spells and spell animations/vfx and make sure that any new mechanics are tested out and work as intended")
Prosperity Gospel's three casts used the family's generic heal / buff looks. three-vfx-effects.js "THE TELEVANGELIST" (after the
Tech CEO block; `_PZ_SIGS.tvLay / tvPlate / tvSkim / tvPour / tvMiracle`, helpers `_tv*`, reuses the Banker's `_bkCoin`/`_bkFloor`
and the CEO's `_ceoSides`/`_ceoTileRing`). Visuals only; the rule (battle.js THE TITHE) is unchanged.
- Laying On of Hands `aura`: a gold palm presses in beside the ally's head from the side AWAY from the caster in the picture (on his
  side it covered his body; over the head it would cover the number), a gold sunburst on the floor, motes up the body.
- Collection Plate `aura` (self): two studio spotlights (purple + gold), the gold plate (gilt bowl, purple velvet with a cross)
  rises out of his hand to shoulder height beside him (over the head it sat on the nameplate), and every square within 3 (the
  plate's reach) ripples out from him with a rim in his side's colour from the viewer's seat (cyan-blue / pink-orange).
- THE SKIM `skim` (battle.js _titheSkim fires it, relayed): gold coins hop from the healed body into his plate (one coin a 12 HP,
  2-6), a gold ring on him; the floating text now reads `🙌 PLATE <total>` (the plate had no other read-out).
- Miracle `payout` (fired at the cast by the heal kind when `spendPlate` and the plate is not empty: one coin a 15 HP, 3-16, timed
  to land on the ally as the heal does; on himself they go up out of the plate and come down on him) + `aura`: a beam of light
  down from the sky (a gradient sheet that fades going up: a solid column from a high camera lay over the caster), falling rays,
  a sunburst; bigger with a bigger plate (read from the Televangelist within 4 before the heal empties it).
- `_tvCoin` = the Banker's gilt disc + a deep-gold glint sprite (a bare 13 px disc was lost on grass at board zoom).
- Tested in a VS CPU match (probe /mnt/project-files/televangelist-pass/probe/tv.js): Laying On of Hands 30% (402 on 1340), the skim
  takes 15% of an ally's heal and of an ENEMY's heal within 3 (36 of 240, 28 of 192), the self-heal is never skimmed, Miracle =
  15% + the whole plate (201 + 28 = 229; self 226 + 120 = 346) and empties it; the Miracle forecast includes the plate.
  Showcase pictures: show.js / rt.js in the same folder (a slow clock, `__setK(0.1)`, is the way to catch the flying coins; a
  frozen clock + real setTimeouts loses them).
- THE PLATE CHIP (hud.js `_hrlgStatusChips`, `key: 'plate'`): `PLATE <n>` while the plate holds anything (both sides read it; unit._plate
  rides the state sync), title = what Miracle adds.
- CPU (ai.js): Miracle's heal value counts the plate (`spendPlate`); Collection Plate (`tithe`) scores 25 + 45 a healer (own team or a
  foe it sees) + 15 a hurt ally within 4, and 0 when nobody near can heal or the plate is already out. Ranked in a staged board
  (`window._aiRankCandidates`): healers near, plate empty = Laying On of Hands 193 > Collection Plate 93 > Miracle 31; plate 220 +
  an ally at 30% = Laying On of Hands 271 ≈ Miracle 262; plate out = no Collection Plate. In a 4-round CPU match the AI healed with
  Laying On of Hands and used a potion; with no healer standing near it never passed the plate (as scored).
- TAX EXEMPT (2026-11-17, mondo in the thread: "a spell called tax exempt ... that halves his mana ... cast an ally"): data.js
  `nrTaxExempt` (prosperity, tier 2, 30 MP, range 3, self or an ally, cooldown 3) gives the status `taxExempt` (2 rounds,
  STATUS_DEFS `mpCostMult: 0.5`); battle.js getSpellMpCostFor multiplies the whole bill (Picked a Card's +40 included) by every
  active status's mpCostMult, min 1. Tested: a Catgirl's 25 / 50 / 25 MP spells cost 13 / 25 / 13. CPU (ai.js): worth half its two
  dearest spells (×1.5 when it cannot afford its best), 0 when already exempt or it has no MP spells. Look (`_PZ_SIGS.tvExempt`):
  a green TAX EXEMPT stamp slams onto the floor, a receipt rises on the side away from the caster and tears in two, blue mana motes.
## THE BOLTZMANN BRAIN (2026-11-17, the Boltzmann Brain pass)
three-vfx-effects.js block "THE BOLTZMANN BRAIN" (after THE TECH CEO, helpers `_bb*`, `pzSig` hook). Violet thought + the black of an
empty universe; every ring that says whose it is uses the Riot side colours from the viewer's seat (`_bbSide`).
- Thought Spike (`bolt`, pzOwn, on flyMs): a needle grows at the brain and flies to the head, the thought line behind it; on the hit a
  ring round the head, violet + white shards, a side ring on the floor.
- Vacuum Collapse (`bolt`, pzOwn): a side-colour line marks the victim, a thin false-vacuum shell (8 % fill, two turning rims) swells
  round the body over a starry floor disc and collapses into a point on the hit; violet + side floor rings.
- Existential Dread (`aoe`, pzOwn): each square of the 3x3 goes starry black with a side-colour rim (rippling out from the middle);
  an eye opens 2 squares over the middle, its pupil narrows, it shuts.
- Observer Effect (`aura`): a smaller eye over the brain, a side-colour frame drops from 2.2x onto its square, four posts: pinned.
- The jump (fireGeometry, relayed): `nrFluctuation:out` motes sucked into a point that blinks out, `:in` a point that bursts into
  a shell + motes, `:hold` the eye blinks once over the frame. Each end gates on `_pzSeen`.

## THE REFEREE (2026-11-17, thread "Polish Referee spells and VFX"; mondo: "flesh out their unique spells and spell animations/vfx")
Officiating had only the generic looks. three-vfx-effects.js "THE REFEREE" (right after THE TECH CEO; `_PZ_SIGS.rf*`, helpers `_rf*`).
Cards keep their own colours (solid yellow / red, read on grass); rings and floor marks are the Referee's SIDE from the viewer's seat
(`_rfSides`: `owner`, else the body at fromX/cx; yours `_CEO_ALLY` cyan-blue, theirs `_CEO_ENEMY` pink-orange). Cards are held BESIDE
the head across the lens toward his side (`_rfCardAnchor`), never over the body or its number. Every piece gates on `_pzSeen`.
- Card `impact`: two whistle rings at him (`_rfWhistle`), the yellow card snaps up beside the foe's head (~1.25 squares) and is held 1.25 s.
- THE RED CARD `redCard` (battle.js `_refereeRedCard` → ThreeVFXEffects.fire, relayed): the red card comes up a hand in front of the
  yellow one 320 ms later, a red floor flash + short column, red + side rings. `backOn` (`_doorExitReturn`'s sent-off branch): a ring
  and a short column on its square.
- Penalty (on the hit's `burst` beat via `_BUG_ON_BURST`: a close strike fires no bolt or impact): three whistle rings, a yellow penalty flag (canvas, with its weighted knot) thrown onto the foe's
  feet; on the hit three chevrons slide out on the floor the way it is marched back.
- Timeout `aoe`: the T hand signal high over the middle, a stopwatch face on the 3×3 whose hand sweeps once and stops dead (white
  ring), a rim on every square.
- OFF THE FIELD (three-renderer.js, before the realm branch): any `exited` unit (red card or the DOOR Gun's EXIT) is drawn as a
  shade (`OFF_FIELD_OPACITY` 0.3, outline off) for both sides, fog still rules an enemy's. It still holds its square (unitAt).
Proof: /mnt/project-files/referee-polish/.

## THE INFLUENCER (2026-11-17, thread "Polish Influencer spells and VFX")
three-vfx-effects.js "THE INFLUENCER" (after THE LIFEGUARD; geometry `_inf*`). Rings / corners in the caster's SIDE colour (`_lgSide`).
- Selfie Flash: a white flash star at her phone height + viewfinder corners on the target (the phone prop `item_smartphone`, in
  `_SPELL_MISC_KEYS`, shows when loaded; never a stand-in).
- Go Viral: hearts + share arcs burst off the target, a ring. THE SHARE (`nrGoViral:share`, battle.js `_viralShare`, first share hit
  per mate only): a link line from the hit unit to each mate, small hearts, a ring; Ratio's spread fires it with `spread:1`.
- Sponsored: a gold #AD badge over the ally + aura. Filter / the swap (`nrFilter:swap`): a camera-facing ring light on the ally and
  two glints that trade places between the pair.
- Ratio'd: speech bubbles piling down onto the target + a ring.
Proof sheets: /mnt/project-files/influencer-polish/vfx_sheet_*.jpg.

## THE CICADA BROOD (2026-11-17, three-vfx-effects.js block "THE CICADA BROOD", before "THE SPACE PROPS")
Shell green over black + red eyes; the area rings in the side colour from the viewer's seat (THE RIOT PASS). No screen flash.
- Dig In (`aura`): clods + dust burst up, an earth ring, a dark burrow mouth opens under it and closes (1.9 s), a thin side ring.
- The Brood pulse (`fireGeometry('nrDigIn:pulse', x, y, stacks, { onlyPlayer: owner })` from battle.js `_cicadaBrood`): one green
  ring per stack out of the ground + a small red one; only its own side sees it (the enemy must not learn where it waits).
- Buzz (`aoe` 3x3): six fast thin rings tremble over the area at mixed heights, dust shivers off each square, the side ring.
- Chorus (`aoe` r 2 round it): 2 green rings of sound at head height (thin rings; one faint plate: stacked additive plates washed the caster out white at Brood 3) + 1 red one per Brood stack spent, the side ring on the floor;
  with stacks, 4 grasshoppers a stack leap out of the ground (mondo's insects, THE INSECTS `_bugRun`). The stack count is read
  at the cast (battle.js `_fireAoeVfx` puts `brood` in the relayed fire() params; `_fireAoeMapped` hands the params to a
  geometry that sets `wantsParams`).

## THE KARATE FROG (2026-11-17, thread "Polish Karate Frog spells and VFX")
His three spells had no look of their own (generic family recipes). three-vfx-effects.js block "THE KARATE FROG" (after the Skater's
looks), helpers `_frog*`, kill-switch `window.EW_NO_FROG_VFX`. One language: a KICK STAR (canvas six-point star, solid not additive,
popped on the caster's side of the body and gone in ~300 ms so the victim and its number read), POND WATER (water-splash droplets,
ripple rings), SPEED in the viewer's side colours (own cyan-blue, other side pink-orange).
- Leapfrog: `impact` + `_spell3DGeometry.nrLeapfrog` (star + splash + ring); the vault = `_ESC_LOOKS.nrLeapfrog` (style 'frogleap'),
  drawn by `_spell3DGeometry['nrLeapfrog:leap']` which battle.js _frogLeapOver fires with fireGeometry (relayed, fog-gated on the
  landing). NOT a SPELL_MAP teleport row: resolveTravel would stage the strike as a teleport. Take-off splash + ring, a dotted arc of
  side-colour dots that light as he passes, water dripping off his body, a landing splash + two ripple rings.
- Tongue Lash: `pull` def with `pzOwnTether` → `_PZ_SIGS.frogTongue`: thick pink tongue with a sticky round tip out in 130 ms from
  his mouth, a pink splat star where it sticks (fades so the number reads), rides the victim through the drag (_pzPullRig), snaps back.
- Flying Kick: `impact` + `_spell3DGeometry.nrFlyingKick`: side-colour speed lines down the lane behind him, a big star, a pond
  splash, three streaks off the far side of the victim pointing where the kick sends it.
- Proof: /mnt/project-files/karate-frog-pass/ (frog_show.js = close camera with performance.now frozen at set delays; frog_probe.js =
  real VS CPU casts; frog_ai_probe.js = two CPU frogs in training tempo). On the cloud's software renderer the cast clips run slow
  (the mixer's per-frame step), so the Flying Kick's star can show before his foot there; on a real GPU they should agree
  (the same clip path as Sky Tackle; not measured on a GPU here).


## THE NINJA'S LOOKS (2026-11-17)
three-vfx-effects.js "THE NINJA" (after the Samurai Slug); kill-switch window.EW_NO_NINJA_VFX; every look through fireGeometry
(relayed to the guest, fog-gated by the square). No blade: steel stars, ink-violet smoke (0x2a2238 / 0xb9a8ff), a log, his own body.
Side colours from the viewer's seat (Riot pass). 'nrShuriken:hit' = a spinning four-point star (ShapeGeometry) hand -> body with
a side-coloured streak, steel sparks. Kawarimi aura = leaves + lilac ring; 'nrKawarimi:swap' = smoke + the pack's `fallen_log`
stood on end where the blow landed, it tips over and fades (the status' onApply warms the model); a puff + side ring where he steps
out. 'nrShadowStep:blink' = an ink-tinted body double (_finDouble) fading where he stood, a side-coloured floor line, smoke at both
ends; its impact = a white + side-coloured crescent chop. 'nrCloneJutsu:hit' = one clone a hit: his own model (_finDouble, the
caster as `o.unit`, a kick / punch slot played once, tinted 32 % ink) pops out of smoke on a ring round the target, lunges in, the
hit flashes, it fades; a side ring on the first. Proof /mnt/project-files/ninja-race/.
## THE HAUNTED DOLL (2026-11-17, three-vfx-effects.js block "THE HAUNTED DOLL", after THE SAMURAI SLUG)
Old-lace pink 0xe8a0b4, porcelain white, thread red; the side reads from the viewer's seat (own cyan-blue, enemy pink-orange).
Small and quick on the body. Kill-switch window.EW_NO_DOLL_VFX.
- Pin Prick (impact + geom): a silver needle flies the line in 180 ms, a thin side-coloured thread hangs doll -> victim ~1 s
  (the Voodoo tie), a pin flash + two drops.
- Play With Me ('nrPlayWithMe:swap', the swap branch's own geometry key): TV static (a canvas noise plane, flickering, facing the
  camera) on both squares + a side ring.
- Pull My String (geom on the cast: the string pulls out of her back and snaps back; then 'nrPullString:<line>' from
  _dollPullString): play = pink sparkles + a green ring; friend = pink petals + a pink spark on the friend; hug = a side thread
  from the doll to the dragged enemy; kill = two red eye glints, a red ring, a red ring on the victim.
- Look Behind You (impact + geom): a black half-dome round the victim goes dark, flickers, dark again (never past 0.7 so the body
  and the number stay readable), two red eye glints on the doll's side, then one pink crescent + the side ring.
- Nobody's Looking ('hdCreep', round end): faint dark footprint rings on the squares it crept over, one after another.


## THE RACE LOOKS (2026-11-17, mondo; thread "Find races that need a unique spell overlay")
After the Florida Man's BREAKING NEWS chrome he asked which other races should present their spells in their own way (how the
cast is shown, not its projectile). Picked after mock-ups + his notes: Influencer (phone story: progress bars, @handle LIVE +
the spell as caption, hearts, comments; no sticker), Televangelist (satellite telethon, blue/white/red, 1-800 number, pledges
rolling up; no purple/gold), Magician (curtains, valance, Limelight marquee, "Ta-da!"), Quarterback (slim scorebug + PLAY CALL
tab + play diagram), Chess Piece (eval bar from the real team HP, clocks, the move with its grade), Bigfoot + Mothman (trail
cam, black and white), Cowboy (wide bars, sepia, Rye title, a film-title tagline), Swordfighter (anime on every spell: episode
in Japanese, the spell's Japanese title, the line in Japanese with an English fansub, the ending's staff roll up the right side;
Sad Backstory = flashback), Karate Frog (badly dubbed 70s kung fu: poster title, ENGLISH DUBBED, a late subtitle + "[mouth keeps
moving]"), Cursed TV (the screen becomes the set: bezel, scanlines, green OSD channel + volume; race key 'cursed tv', its kit
was not merged yet, so it switches on when that race lands). Dropped by him: Referee VAR, Tech CEO keynote, AI chat. Delivery Boy (added the same day, his "yes"): a food delivery app card, the headline per spell, the steps, the ETA counting down (`data-clock-from`), the driver note, tip chips.
To Be Continued was SCRAPPED from the Swordfighter (his words: "i lowkey kinda hate that spell"); its RACE_TREE rung 3 = Blessed
Blade. Its VFX handlers are left in place, unused.
- Code: battle.js `_AC_LOOK_RACES` / `_AC_LOOK_TEXT` / `_acLookFor` / `_acLookHtml` / `_acApplyLook`, called from
  showActionCamChrome (the self + support shots pass `castBy`). Slots: `.acam-lk-top` / `.acam-lk-bot` inside the bars (the
  number-yield logic keeps reading the bars' rects), `.acam-look` over the frame. CSS: styles-cinematic.css "THE RACE LOOKS".
  Grades (`_AC_LOOK_GRADE`) go through cineGrade → the 3D frame's shader, so the DOM numbers keep their colour.
- Spells only: the shot's name must be one of the race's RACE_ABILITIES names or a key in its text table.
- Online: rides the relayed shot (the guest's own showActionCamChrome dresses the same). Kill switch `window.EW_NO_RACE_LOOKS`.
- Proof: /mnt/project-files/spell-overlays/race_looks_proof.jpg; probe /mnt/project-files/spell-overlays/probe/looks.js
  (`TIMES=900,1700 node looks.js [race_key,...]`, `WAIT0=12000` waits out the match intro).


## THE VFX CLEANUP, B0 + B1: the generic white off the shared layers + the cast rune (2026-11-17, three-vfx-effects.js)
mondo: "take out all of these generic basic white vfx that crowd the screen and the animations", "I am very specifically
talking about the white vfx that are spammed on all the spells, not just anything that is white", "can you not just trace
which white vfx are spammed a lot? ... it should just be in the code", and the runes: "a simple healing spell doesnt need a
god damn satanic green rune underneath it. that should be preserved for magic spells where it makes sense. and it also
clashes with the abstact/noise textures that get drawn on damaging tiles". Plan + per-spell table:
docs/plans/vfx-cleanup/ (section 10 = what was built and what he changed). Looks only, no rule reads any of it.
- **Off switch:** `window.EW_NO_VFX_CLEANUP = true` (live; `stageInfo`'s cache is per state).
- **THE HIT BLINK is not touched** (the body flashing white is the hit). Nor the numbers, the rims, the tile glow.
- **A spell with its own look** (`_vcOwn`: an A-F geometry, a G-O / P-Z / FX-2 signature, an FX-4 own look; 615 spells):
  `_stageBurst` draws only the grade, the shake and the element's own mark (frost stamp, water mark, snow, the sky-drop
  dust). No screen flash, rush lines, shock ring, capstone bloom, crescent, sparks, glass orb, speed burst, aftershock, pillar.
- **A spell with none** keeps the burst as its look: the screen flash on heavy + ultimate only, rush lines on an ultimate
  or a `ki` spell only, the speed burst on `ki` / `kinetic` only.
- **The colours** (`_vcPal`, inside `stageInfo`): each damage archetype's ring / flash / rush-line / orb / mote tint with
  its saturation raised to a floor (0.40-0.55) and its value capped at 92 %; a grey takes the orb's hue (metal = steel blue,
  lightning's `0xffffff` ring = blue, wind = mint, divine = gold). The support palettes are kept. Because three-vfx.js
  tints every untinted flash particle from the palette's `flash` (the riot context's `light`), those follow.
- **Near-white handed to a shared helper** (`_vcCol`: `_sigScreenFlash`, `_sigShockRing3D`, `_sigSpeedBurst3D`,
  `_sigCrescentSlash3D`) draws in the casting spell's colour; with no spell casting it is drawn as given. The crescent's
  tip glint takes the arc's colour (`noGlint: true` = none). `_sigSlashCombo3D`'s heavy finisher: its flash, speed burst
  and third cut in the combo's colour, rush lines on an ultimate only.
- **Every hit square flashes** (mondo 11-17, the same day: "that is the whole point of the flash to show where the damage
  hits"). B1 first drew an area's outer squares without their flash layers; that was taken back. Never strip the
  per-square flash.
- **The noise wash:** every sheet's bright colour at a mid tone (`_nzWash`); a blade spell (`_crIsBlade`) gets no wash and
  no wind gather / mark: its scar is its mark.
- **THE CAST RUNE:** `_stageWindup`'s circle under the caster was on every non-physical spell of a `glyph` archetype (377
  spells). Now only `_VC_RUNE` (arcane, unholy, hex, psychicHex, blood, divine: 147), and never when one of the cast's
  squares is on or beside the caster. `_sigMagicCircle3D` itself draws nothing while a heal / mana / buff spell is
  casting (`_VC_NO_RUNE`; the riot context now carries `arch`), so Heal's green circle (its whole A-F "signature") is gone.
  A spell whose circle IS its look passes `keepRune: true`.
- Not done here: the element stamps' own pale colours (metal glints, wind gather, sonic rings: with their sweep, B7), the
  generic laser (B3), white inside a spell's own signature shapes (the per-spell batches).
- Online: every layer rides `fire()` / the stage beats, which are relayed; nothing new on `state`.


## THE VFX CLEANUP, B2: the blades (2026-11-17, three-vfx-effects.js)
mondo's three examples + the other sword combos. All behind `EW_NO_VFX_CLEANUP` like B1.
- **Blade Waltz** (`_sigBladeWaltz3D`): the third cut in the blades' colour with no tip glint (it was white); the end
  beat is the shake only (the ring, the white speed burst and the blue screen flash covered the cuts).
- **`_sigSlashCombo3D`** (Dragon Slash, Brave Charge, Cross Slash, Sneak Slash, Red Slash, Synthetic Blade, Blessed
  Blade): no summon circle behind the sword, no opening screen flash; the heavy finisher = the cut + its ring + its scar
  (no screen flash, no speed burst, no rush lines). Dragon Slash's orange is unchanged.
- **Sword Beam** (`_sigSwordWave3D`, mondo: "match the sword cuts"): wave `0xff5a2a`, core `0xffa060`, embers + a red
  `_crSlashScar` on each square as the wave passes, no end speed burst; `_fireBeamMapped` skips the generic laser and the
  white charge flash for it (`_vcSB`). The wave still takes 0.24 s to cross: the capture frames (0.45 s apart) do not
  catch it; its real beam is B3.
- Frames: docs/plans/vfx-cleanup/img/b2_*.jpg.

## THE OWN LOOKS, L1 (2026-11-17, docs/plans/vfx-cleanup/OWN_LOOK_BRIEF.md; list `own-look/L1.txt`, 49 spells)
mondo 11-17: "any spells that dont have a look of their own need one". Thread L1 = ground and growth (earth, nature, poison,
water, ice). The block is "THE OWN LOOKS, L1" at the end of three-vfx-effects.js (`_l1*`, `_L1*`).
- **How a look is wired:** `_l1Def(id, fn(p, P0, id), windupFn?)` puts the look in `_FX2_BURST[id]` (the relayed burst beat),
  so `_vcOwn(id)` is true and the generic stage burst stops by itself. The burst beat carries no tiles, so a wrapper round
  `_fireStage` keeps the WINDUP's `{ sx, sy, tx, ty, tiles, hold }` per spell (`P0`: the footprint, and where a charge
  started from). An optional third argument draws on the windup (Land Ho's wave).
- **The shared pieces of the block:** `_l1Flash(F, tiles, colour)` = every hit square lights once in the spell's colour;
  `_l1Area(p, P0, r)` = the squares hit; `_l1Dir(F, p, P0)` = the way the blow travels + its side; `_l1Body(F, tx, ty)` =
  where the body that stood on the square is NOW (a pull drags the look along; `_pzTrack` could not find a pulled body by
  its square on the burst beat); snow = `_l1SnowMat` / `_l1Lump` / `_l1SplatTex` / `_l1Powder`.
- **Off:** `window.EW_DISABLE_OWN_LOOKS_L1 = true`.
- **Capture note:** a tile-cast spell (Snow Fort) is sometimes caught late by the harness ("hud-tile", 6 frames); a second
  run takes the "direct" path and shows the cast.

### part 1 (12 spells: the ice + water rows). After frames: `docs/plans/vfx-cleanup/img/own-look/L1_part1.jpg`
- **Avalanche Strike** (yeti): lumps of packed snow tumble down the lane past both sides of the victim, a drift is left at its feet.
- **Dark Justice** (antihero): two black strokes with a red edge cross the victim out (an X), one after the other; a red square under it.
- **Frozen Punch** (yeti): a fist of ice (four crystal knuckles on a slab) drives in from his side, holds, bursts into shards.
- **Glacial Slam**: a crown of glacier plates breaks out of the eight squares round the caster, leaning out (lens side low), then shatters.
- **Grave Chill** (skeleton): the game's skull model, cold blue, lifts out of the body and fades upward; grave mist spills low.
- **Snow Fort**: bricks of packed snow drop course by course onto the top of the rising wall (they ride its live height), then powder.
- **Snowball Volley** (santa): nine snowballs come down out of the lob one after another, each bursts into a white splat on its square.
- **Eightfold Lash**: eight thin whips of water rise in a ring and crack in on the body one after another.
- **Fluoride Water** (conspiracy theorist): a thin stream pours down on the middle square, a mint-green ring runs out over the 3×3, mint bubbles fizz.
- **Land Ho** (pirate): a bow wave runs down the lane with the charge (windup, as long as the charge takes), a V of spray on the hit.
- **Tentacle Lash** (kraken): a dark pool opens beside the victim, the tentacle model comes up, hooks over the body and rides the pull.
- **Watering Can**: a fine shower falls in a cone on the one square, the soil goes dark and wet, two small rings. (A big tan ring that is
  NOT this look still draws on the cast, before and after this PR; it is not in three-vfx-effects.js' stage burst: for the cleanup thread.)

### part 2 (13 spells: earth, the blows and the ground-breakers). After frames: `docs/plans/vfx-cleanup/img/own-look/L1_part2.jpg`
Ten of these already had an earth-pass look (`_EA_SIG`) that `_vcOwn` cannot see, so the generic burst still drew over it. They are
named in `_FX2_BURST` now (the burst stops) and every square they hit flashes in their colour (`_l1FlashOnly`).
- **Big Kick** (bigfoot): the sole of a huge foot stamped on the victim in amber, clods of turf fly down the two squares of the kick.
  (The clods show in the frames; the stamp is shorter than the harness' frame gap and is NOT confirmed by a picture.)
- **Boulder Hurl** (golem): the boulder breaks on the body, two big halves and chunks fall to both sides and lie round it.
- **Stone Throw** (cyclops): one stone glances off and skips on twice down the line of the throw, dust at every bounce.
- **Stonefall** (gargoyle): a run of grey stones comes straight down on the victim one after another and bounces off.
- **Calcify** (gargoyle): a cap of grey stone closes over the head from the crown to the brow, cracks and flakes away.
- **Petrify**: the climbing spikes (`_eaPetrify`) + a square plinth of grey stone under the feet for as long as the stone holds.
- **Ground Slam**: a slab of paving tilts up out of each of the eight squares, hinged on its inner edge, and drops back (over `_eaStomp`).
- **Tremor Stomp** (bigfoot): his huge dark footprint, five toes, pressed into the ground under him (over `_eaStomp`).
- **Timber Stomp**, **Cave-In**, **Erupt**, **Fissure**, **Rockslide**: named + the flash (wood brown / amber / lava orange); their
  earth-pass looks are unchanged.
- `_l1Stones(F, mat)` = loose stones with gravity that bounce once and lie where they stop (the kit of this part).
- A decal on a square the earth noise wash covers is hidden by the wash: put a hit square's own piece above the ground.
- The capture harness' frames are about 0.9 s apart round the hit: a piece shorter than that may not be in any frame.

### part 3 (12 spells: the chess pieces, the walls, the sand, the ball). After frames: `docs/plans/vfx-cleanup/img/own-look/L1_part3.jpg`
- **Pawn, Knight, Bishop, Rook, Queen, King** (chess piece; one function, `_l1Chess(piece)`): the MOVE is drawn on the board, the squares
  the piece crossed light one after another as chess squares (ivory / walnut: a file for the rook, a diagonal for the bishop, the L
  for the knight, one step for king and pawn), and the capture is written beside the taken body the way a score sheet writes it
  (R×, B×, N×, Q×, K×, a bare × for the pawn). The caster already wears the piece's model, so no second piece is drawn (tried: two
  white pieces read as a bug). Bishop and Knight could not be cast by the harness (no target on a diagonal / an L on its board): same code, no picture.
- **Rampart** (`sharedRampart`): squared stone blocks knock down onto the top of the rising wall, two merlons a square, mason's dust.
  `_l1Courses` (the Snow Fort's bricks, shared). NOT confirmed by a picture: the harness casts the class spell `rampart` under the same name.
- **Pyramid Protocol** (annunaki): a square of gold light climbs each of the three blocks as it rises and holds on the cap. NOT confirmed
  by a picture (tile-cast, caught late twice).
- **Spike the Ball** (quarterback): the football model is driven nose-first into the middle square, kicks back up end over end, turf
  jumps off every square; the 3×3 flashes pigskin brown.
- **Spike Trap**: hidden, so nothing marks where it lies: the look is the laying of it at the CASTER's feet (stone tips pushed into
  the dirt, the dirt patted flat). The spring keeps the traps pack's snap.
- **Quicksand**, **Sandstone Tomb**: named + the sand-gold flash; `_eaQuicksand` / `_eaTomb` unchanged.
- The harness picks a spell by its NAME in the HUD: two spells with one name (Rampart) = it may cast the other one.

### part 4 (12 spells: nature + poison). After frames: `docs/plans/vfx-cleanup/img/own-look/L1_part4.jpg`. THE LIST IS DONE (49 of 49).
- **Pollinate**: a slow double spiral of gold pollen winds down onto the square and a gold flower opens flat on it. (No picture: the
  harness' bee queen has no pollen to spend.)
- **Sacrifice** (shaman): two strands wind round the body the opposite way, a red one climbing off it and a green one coming down.
  (No picture: the harness cannot make the two-ally pick.)
- **Tail Whip** (dinosaur): the tail's sweep, a thick green wedge low over the ground, swings round his side through the victim.
- **Trunk Throw**: the trunk breaks on the body, long splinters of the same wood fly end over end and lie, leaves come down after.
- **Web Snare** (voidweaver): a wide web of void silk drops flat over the 3×3 at knee height, sags, four threads pin its corners.
- **Cannibalize** (zombie): the feast on the remains (`_bpFeast`) stays; sick green motes rise off them to his mouth. (No picture: no corpse on the harness board.)
- **Goo Shot** (black goo): ropes of black goo stretch from the body to the floor round it, sag and let go one by one.
- **Kiss of Decay** (demon princess): a print of lips on the victim, rose, turning the green of rot and running; rose motes drift back to her.
- **Poison Dart**: green veins branch out over the body from the prick and pulse (+ the dart itself: see "the three fixes").
- **Poison Seed**: the seed drops in, the soil closes in a mound, one purple shoot curls up with a bead of venom on its tip.
- **Splash** (black goo): one low ring of tar jumps off the caster, runs out over the 3×3 and falls flat; every square flashes violet.
- **Vivisection**: a dotted teal line is ruled across the body, then the cut runs along it, one thin red line, and beads.
- `_l1Plate(F, tex, w, h, x, y, z, glow)` = an upright picture turned to the lens (the marks on a body: lips, veins, the cut, the chess score).

### the three fixes (mondo 11-17: "why dont you fix these issues then"). Frames: `docs/plans/vfx-cleanup/img/own-look/L1_fixes.jpg`
- **Watering Can's tan ring**: it was battle.js `playAoeRing` -> `ThreeVFXEffects.aoe()`, the generic detonation every area spell with no
  `aoe` recipe gets (a wide ring, a shockwave, a glass orb, a shock ring in the spellType's colour; tan for 'human'). `playAoeRing`
  passes NO spell id, so it cannot be skipped by id. Fix: Watering Can and Pollinate carry an empty `aoe` recipe (`l1Quiet_aoe`), so
  battle.js fires their `aoe` intent (draws nothing) in place of the ring. `aoe()` itself also drops a call that names an L1 spell.
  For the cleanup thread: every OTHER area spell with no `aoe` recipe still gets that detonation.
- **Poison Dart has its dart**: I was wrong that the game has none. The traps pack's `Trap_Hole_Dart` (the dart its trap hole fires) is
  cloned through `_trapsSet('dart')` with the hole hidden; it stands in the victim on the blowpipe's side, quivers and fades, the
  veins (smaller) spread from it. While the pack streams: the veins alone.
- **Spike Trap is seen being laid**: on the caster's side's screen (`_l1ViewerOwns`: the caster's player against
  `window.getViewerPlayer()`) the trap's own spikes (the traps pack's set, the one that springs) stand half up on each square of the
  patch, sink under and the soil closes. The other side still sees only the stone tips at the caster's feet, so the patch stays hidden.

## THE OWN LOOKS, L4, part 1: the blessings and the heals (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L4")

Thread L4 of the own-looks job (`docs/plans/vfx-cleanup/OWN_LOOK_BRIEF.md`, list `own-look/L4.txt`). mondo: "any spells that
dont have a look of their own need one".

- **The wiring (`_l4Wire(id, intent, fn)`):** the signature is a `_PZ_SIGS` entry on a new def `l4<Id>_<intent>` with
  `pzOwn`, put in `SPELL_MAP[id]` on the intent the battle already fires. The shared recipe the spell borrowed (the white
  pillar, the pale flash layers, the ring) no longer draws, and `_vcOwn(id)` is true by itself, so its generic stage burst stops.
- **Nothing on the floor** for a heal or a buff (no rune, no circle).
- **THE NAMEPLATE RULE (found on the first frames):** a unit's plate sits right over its head and covers anything drawn
  there. A look lives ON and ROUND the body (feet to head) and to its sides, never above the head.
- **The caster** on an `aura` beat (it only carries the target's tile) = `_l4Caster()`, the unit whose turn it is.
- Checking a look: the batch harness is far out (a body is about 40 px). For a close read: `bash /tmp/sv/start.sh`, then a
  real cast with `SV.prep(id, { target })` + `SV.cast()` on the paused clock and a crop round the target, 150 ms apart.

| Spell | What it draws now |
|---|---|
| Blessing `raceBlessing` | a gold cross signed over the chest sinks into it; three drops of gold run down the body |
| Prayer `racePrayer` | a vault of light: six gold ribs rise round the ally and meet over the head, the shell shows once, the keystone glints |
| Protect `protect1` | three pale gold kite shields swing in round the ally, close ranks and lock, facing out |
| Inner Peace `cleanse` | a lotus opens at the heart and rises away; the dark that clung to the body lifts off and thins out |
| Heal All `healAll` | the healer throws the light: a string of green beads arcs to every ally and bursts into rising crosses |
| Pink Healing `sentaiPinkHeal` | a pink ribbon winds up the body, a heart pops on the chest and beats twice, small hearts float off |
| Repair `repair` | a field weld: two weld points crawl over the plating spitting orange sparks; a hex nut turns home in three clicks, green light |
| Séance `raceSpiritChannel` | three pale spirits circle down and pass into the ally, each leaving its light in the body |
| Tidal Blessing `raceTidalBlessing` | two bands of sea water wind up from the feet with bubbles; a pearl breaks into drops on the head |
| Adrenaline Rush `raceAdrenalineRush` | a red heart line across the chest, the heart thumps lub-dub twice, the blood races up the body |
| Wish Granted `raceWishGranted` | lamp smoke coils up round the ally and closes at the head, where the wish star turns once and sheds gold |
| Awakening `raceAwakening` | the dark shell bursts off the body in shards, a turning sunburst of gold opens behind it, a halo rights itself over the head |

After frames: `docs/plans/vfx-cleanup/img/own-look/L4_part1.jpg`.

## THE VFX CLEANUP, B3 part 1: THE BEAM KIT (2026-11-17, three-vfx-effects.js)
mondo: "We need better beams and lasers, think epic anime ki blast or scifi laser blasters or harry potter spell duels."
- **`_VC_BEAM`** = which spell wears the kit and how (`style` ki / blaster / wand, `thick`, `rings`, `col`, `head`). Ten
  today: railgun, raceHeatRay, raceLaserBeam (Heat Vision), racePlasmaCannon, sigOrichalcumRay, raceKiWave,
  racePsychicBeam, raceEntropicBeam, raceBalefulGaze, raceJudgmentBeam. To put another line spell on it: one row.
  The styles are starting looks, not boxes (mondo 11-17); a spell that fits none gets its own.
- **`_beamKitCharge(tx, ty, holdMs, spellId)`**, called by `_stageWindup` (so it rides the relayed windup beat): a ball
  growing at the caster's torso with a dark pinch in its middle, three rings closing on it, motes pulled in. It lasts the
  whole windup (`holdMs`, about 2 s in a real cast). The glass orb is not drawn for a kit spell. The beat can arrive twice
  for one cast: the second within 0.4 s on the same square is dropped (`_beamKitChargeAt`).
- **`_beamKit3D(fromTx, fromTy, toTx, toTy, { kit, glow, beamMs, thickness, startW, endW })`**, called by
  `_fireBeamMapped` in place of `_spawnLaserBeam3D` (same line, same clock, so battle.js is untouched): glow cylinder
  (additive, low), the energy sheath, a DARK edge and a hot core (both NORMAL blending: the stack cannot add up to white),
  rings riding the line, a front ball, a muzzle bloom; it thins as it dies. Colours = `_beamKitCols` from the spell's
  beam palette (`_crBeamPalette`) or the row's `col`. Impact at the lance's end: `_sigShockRing3D` flat on the floor +
  sparks thrown back toward the caster; a `wand` sheds sparks down its length.
- **The old laser** (`_spawnLaserBeam3D`, the 14 line spells still on it): core = the spell's colour, hot, normal
  blending; `_fireBeamMapped`'s charge blink tinted. Not removed: several of those spells would be left with nothing.
- **THE CAPSTONE BLOOM** (`_sigCapstoneBloom3D`): the sigil disc only for `_VC_RUNE` archetypes, the column only for
  divine and in the orb colour (it was a rune + a white-cored pillar on every capstone's hit).
- Capture: `sv-run.js --dense` = a frame every tick for the first 3 s; `--w 1920 --h 1080` + a crop to see a line spell
  (the line camera stands far off). Frames: docs/plans/vfx-cleanup/img/b3_*.jpg.
- Open: the sight lasers + the turret blast (three-renderer.js), the clash (B4), Sword Beam onto the kit if wanted.
## THE OWN LOOKS, L4, part 2: the divine hits and the hexes (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L4")

- **An area spell (`_l4WireArea`)** gets an `aoe` def of its own: `impactTileEffect` = the spell's own tile recipe (one flash in
  the spell's colour on EVERY hit square) and a `pzSig` with no `pzOwn`, so the per-square flash still runs under the look.
- **Photon Scatter** is a `barrage`: the battle fires only `bolt` beats for it, never `impact`. Its look rides the bolt beat
  (`l4RacePhotonScatter_bolt` = the holy bolt with `radiant` off, so the white column it burst into on every enemy is gone)
  and goes off `flyMs` later at the landing tile.
- **Horn Light / Unicorn Charge** had no `SPELL_MAP` row at all (the stage burst was their whole look): theirs are `_FX2_BURST`
  entries on the stage's burst beat.
- **Anchor** already dropped the anchor model (the metal pass, `_mtlAnchorDrop`), but `_vcOwn` did not know: the chain is new and
  the generic toss recipe is off. **Implant** keeps its UFO (the G-O pass); the chip, the red light and the pings are new.
- Other threads' layers that still show on these: the metal pass's floor cog on metal-element casts (Repair, Implant, Anchor),
  the riot target rings, the stat rings of a stage change. Not L4's to change.

| Spell | What it draws now |
|---|---|
| Glitterburst `raceGlitterburst` | the wand pops: a wheel of pink, gold and mint flakes shoots out flat to the edge of the 3×3, hangs twinkling, flutters down; every square flashes pink |
| Supernova `raceSupernova` | the orb falls in to a point, then a shell of gold fire blows out to the edge with eight turning spikes of light and an ember ring; every square flashes gold; no screen flash |
| Photon Scatter `racePhotonScatter` | where each ray lands the light splits into six colours that fan out through the body, away from the orb |
| Horn Light `uniHornLight` | a twist of pearl and violet light winds from the horn to the enemy's eyes and goes off in one hard star |
| Unicorn Charge `uniUnicornCharge` | a gold horn of light drives through the enemy along the gallop; the gallop's rainbow hangs in the lane behind |
| Anchor `raceAnchor` | (the anchor model drops, as before) a chain runs taut from the anchor to the body and pulls tight twice |
| Implant `raceImplant` | a green chip snaps to the back of the head, its red light blinks three times, the tracking signal pings out both sides |
| Iron Grip `ironGrip` | four iron fingers and a thumb swing shut round the body and squeeze once; rust sparks where they close |
| Red Eyes `raceRedEyes` | a patch of dark behind the shoulders, two red eyes open in it, stare, blink, narrow shut |
| Smoke Screen `sharedSmokeScreen` | a grey bank boils out of the middle square and rolls over all nine, thick at the floor |
| Spellsteal `raceSpellsteal` | a lit page lifts out of the enemy's head, tumbles to the wizard on a violet trail and is gone into his hand |
| Steal from the Rich `raceStealFromRich` | the purse is cut: gold coins fly in a string from the enemy to Robin Hood |

After frames: `docs/plans/vfx-cleanup/img/own-look/L4_part2.jpg`.



## THE OWN LOOKS, L3, part 1: the grapples + the human spells (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L3")
mondo: "any spells that dont have a look of their own need one" (docs/plans/vfx-cleanup/OWN_LOOK_BRIEF.md, list `own-look/L3.txt`).
Each look is a `_GO_SIG[id]` function (the staging `burst` beat, relayed by `fire()`; the caster's square comes from the
windup beat), so `_vcOwn(id)` is true and the shared stage burst stops for it. Nothing on `state`, no rule touched.
- **The kit** (L3's own, in the block): `_l3Track` (the live body a pull / shove moves), `_l3Side` (the caster's hand + the
  line to him; `far` false when he is fogged), `_l3Rope` / `_l3Loop` (a rope / a lariat of straight pieces, one thickness
  at any length), `_l3Area` (the squares the row hits: battle.js `getSpellAoeArea`, else the square), `_l3Flash` (EVERY
  hit square flashes once in the spell's colour), `_l3Ink` (a flat colour with no depth write: ropes, chalk, prints).
- **Learned on the frames:** a tile is about 75 px across at the battle zoom, so a prop under 0.05 tile thick is one dark
  pixel (the outline pass eats it). Props are drawn about twice "real" size and ropes get `_l3Ink`, not a solid.
  By the burst beat a PULL has already moved the body (it is beside the caster): the look rides the body from there.
- Harvest Hook: a big rust-edged sickle swings in round the body on a straw rope, straw flies. Horn Hook: two bone horns
  come in low either side and lift, two furrows + dust along the drag. Infernal Conscription: an iron collar snaps shut on
  the neck, a chain of links to his hand with a red pulse running down it. Lasso: the lariat turns over the head, drops and
  cinches, rope to the hand. Round Up: one great loop opens over the cowboy, lands at the edge of the area and is drawn in;
  every square flashes rope-amber. Rustle: a thin rope snags the belt and a KEY (the catalogue's `key` model) flies to the
  rustler's hand, only when he really took one (he carries a Key at the hit; the take happens at the cast).
- Artillery Strike: three olive shells down the gun line, earth fountains, every square flashes shell-orange (its fireballs
  were already its own recipe). Cosmic Slam: a disc of indigo night sky with stars opens under him, violet cracks, stars
  knocked up, every square flashes violet. Executive Order: the signed page drops in over the area, the gold seal is
  stamped on it, every square flashes gold under a shower of gold stars. Lance: a steel point drives through along the
  charge, the shaft bursts into long splinters, the pennant is torn off. Pressure Point: the body's line of jade points
  lights, two needle jabs, the points go dark from the head down. Roll Credits: a strip of film whips across the body, a
  burn ring opens at the chest, the credits roll up over the head to THE END. Team Strike: five strikes in the five
  rangers' colours from five sides, a five-colour pinwheel on the last (a later hit of the same cast adds one ranger).
- Penalty already had the referee's look (`_BUG_ON_BURST`); it is named in `_GO_SIG` only so `_vcOwn` knows.
- Not mine, seen on the frames: Round Up's metal-element stamp is a giant pale cog under the loop (THE METAL PASS, the
  cleanup thread's B7); Cosmic Slam's old pink ring (`fire()`'s own special case) still draws over the caster.
- Frames: docs/plans/vfx-cleanup/img/own-look/l3_*.jpg. Capture tip: the batch runner's frames are 450 ms apart and it
  misses tile-aimed dashes; `/tmp/sv/start.sh` + `SV.prep(id)` / `SV.cast()` through `e.sh`, a shot every 150 ms, shows them.
## THE OWN LOOKS, L4, part 3: the team buffs and the wards (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L4")

- **A team buff fires ONE `aura` beat, at the caster, with `aoeRadius`** (Anthem, Apex Roar, Audible, Fairy Dust, Tin Foil Hat;
  Firewall Protocol at its target tile). The allies it reaches are read off the board both screens hold (`_l4Allies` /
  `_l4Spots`: same side as the unit on the fired tile, within the radius, on tiles the viewer sees).
- These beats land early (0 to 400 ms after the cast), single-target buffs about 900 ms in.
- Sonic casts (Anthem, Apex Roar, Audible) still wear the sonic pass's rings: that pass is not L4's.
- Sparkle fires `impact` at the ally (its `aoe` row is never fired and is left as it was).

| Spell | What it draws now |
|---|---|
| Anthem `warCry` | a line of gold notes runs out from the singer to every ally on a wave; each chest takes the beat twice |
| Apex Roar `raceApexRoar` | a toothed maw opens across the dinosaur and snaps; every ally in reach takes three amber claw strokes down the chest |
| Audible `raceAudible` | "HUT! HUT!" at the quarterback's side, then a spiral pass to every ally in reach, caught on the chest |
| Fairy Dust `raceFairyDust` | gold and pink dust sifts down over each ally, then streams up from under the feet as they lift |
| Tin Foil Hat `raceTinFoilHat` | a crumpled foil cone drops onto every head and is pressed tight; it glints; a violet mind ray comes in and skips off |
| Firewall Protocol `raceFirewallProtocol` | a round wall of burning orange brickwork builds course by course round each ally, holds, thins |
| Light Shield `racePleiadianShield` | an eight-sided crystal of aurora green closes round the ally and turns, violet along its edges |
| Black Guard `sentaiBlackGuard` | two black plates with a gold edge slam shut in front of the ranger, spark gold at the seam, then part and thin |
| Sparkle `raceSparkle` | a coil of gold dust settles down the body head to foot; six points on it keep blinking |
| Pep Talk `jackOfAll` | a "YOU GOT THIS!" speech bubble at the shoulder; six yellow arrows go up round the body |
| Black Budget `raceBlackBudget` | redacted green bills flutter down round the ally; a red CLASSIFIED stamp lands across the chest |

After frames: `docs/plans/vfx-cleanup/img/own-look/L4_part3.jpg`.


## THE OWN LOOKS, L2, part 1: the guns (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L2")
mondo: "any spells that dont have a look of their own need one". Thread L2's list is `own-look/L2.txt` (48 spells: metal,
tech, rig, lightning). Looks only: no rule, no data, nothing on `state`. Each look is a function registered with `_o2Reg(id, fn)`
= a `_FX2_BURST` row, so it rides the relayed staging 'burst' beat (the guest draws it) and `_vcOwn(id)` is true by
itself: the generic stage burst (ring, flash, sparks, speed burst) no longer draws for these. The metal stamp
(`_mtlStage`, the cleanup thread's) still draws on top; an area still gets its gear.
- **The kit** (`_o2*`): `_o2Tex` = a shape drawn once in white on a canvas and tinted by its material; `_o2Spr` = a shape
  that faces the lens; `_o2Rod` + `_o2Slide` = a straight streak drawn as a window sliding down its line (a tracer, a
  needle, a shaft); `_o2Squares(list, colour)` = EVERY hit square's flash in the spell's colour, one signature run for
  the whole list (the 20-run cap counts runs); `_o2From` / `_o2Base` = the hit's frame and the shot's line, aimed from
  the target's own square when the viewer cannot see the caster (no direction leaks).
- **Learned on the way (read before writing a look):** at battle camera distance a tile is about 55 px. A line under
  0.03 tile thick or a shape under 1 tile across does not read in a still; canvas line widths are 9 px and up at 256.
  The damage number and the name cards are DOM, over the head: a piece above the head sits BEHIND them (High Noon's
  clock moved to the floor for that). Capture frames are 0.45 s apart: a look shorter than 0.6 s can be missed.
  Real beat times (probe: wrap `VFX3D.fire`): a random-target spell's burst lands on its FIRST victim's square;
  a delayed mark (Take Aim) bursts at the cast, when the laser paints; Fan the Hammer bursts at 0.72 s, its hits land at 1.8 s.
- **The looks:**
  - Dead Eye: an amber eye opens on the body, squints to a slit as its iris tightens on one point; that point flares.
  - Precision Shot: a lime rifle cross with mil dots dials in (turns, tightens), then one needle goes through and out the far side.
  - Take Aim: a red scope ring with its posts clicks in three steps down onto the head, the red dot beats there (the shot is still to come).
  - Kneecap Shot: the round goes through at knee height, a break cracks open there, two chevrons drop from hip to floor.
  - Double Pump: two cones of shot out of one point, one after the other; two rings of pocks stay on the body; powder smoke.
  - Crossfire: tracers run both ways down each diagonal, one diagonal a beat after the other; every square of the X flashes brass; the crossing stays scored on the floor.
  - Long Rifle: the long straight line of black powder smoke from the muzzle to the mark, a bloom at the muzzle, a lead ring at the strike.
  - Slap Leather: a flat shot from the hip and a tin star punched onto the chest, the hole already through it, spinning to a stop.
  - Fan the Hammer: the revolver's cylinder on the floor under the cowboy turns a chamber a shot; six tracers fan round him; each square next to him flashes as the fan passes.
  - High Noon: a brass clock face ringed with sun rays on the floor round the body, the long hand ticks to twelve, a shaft of noon light drops down the body. (The ricochet flight was already there.)
  - Scatter Shot: rust-hot pellets fly off the shooter at every angle and length; grit kicks up where each dies. Angles are read off the square (both screens match).
  - Stick-Up: brass chevrons jump up beside the victim's shoulders (hands up); bundles of bills (the banker's `bank_cash` model, only when it is in memory) arc off them to the gangster.
- Colours: brass / amber / lime / scope red / rust / powder grey, all mid tones; no team cyan-blue or pink-orange.
- Proof: docs/plans/vfx-cleanup/img/own-look/L2_part1_after.jpg (real casts through the HUD on the audit board).
## THE OWN LOOKS, L4, part 4: the self buffs (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L4"). L4 is done: 46 of 46.

- A self buff fires `aura` on the caster's own tile, about 900 ms into the cast. The caster's plate is over its head, so
  these sit on the body and at its side (the lens's right: `_l4Right()`).
- `overclock` (the robot's row) and `raceOverclock` (the Engineer school's row) are the same spell under two ids: one look.
- Monster Serum keeps its syringe prop (`_npStage`); the swelling is new.

| Spell | What it draws now |
|---|---|
| Go Ape `raceApeFury` | he beats his chest: four thumps, left fist, right fist, each a burst on the chest and a jolt, hotter every time |
| Incendiary Rounds `raceIncendiaryRounds` | five brass rounds stand up in a row at his side, their tips light one by one, the row drops home with embers |
| Monster Serum `raceMonsterSerum` | (the syringe, as before) the body's green outline swells in three lurches and the serum boils off in bubbles |
| Nitro Boost `raceNitroBoost` | the rev needle swings round its dial into the red at his side; two jets of violet nitrous flame stand out behind |
| Overcalculate `raceOvercalculate` | three columns of amber digits pour up round the body, twice over, and close on "= OK" at the chest |
| Overclock `overclock` / `raceOverclock` | a ring of tick marks at the waist spins up faster and faster, yellow arcs jump off, every tick flares at full speed |
| Phase Shift `racePhaseShift` | the body's image splits into five upright violet slivers that slide apart, shiver and go out one by one |
| Siege Mode `raceSiegeMode` | four hazard-yellow struts swing out and slam into the floor, dust jumps, a targeting bracket opens wide and locks |
| Stoneform `raceStoneform` | five courses of grey rock close round the body feet to head with grit, set hard, then thin to show him again |
| Thick Hide `raceThickHide` | brown scutes thud on over the body in two rows all the way round; their edges catch the light as they set |

After frames: `docs/plans/vfx-cleanup/img/own-look/L4_part4.jpg`.

## THE OWN LOOKS, L5, part 1: blood and flesh (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L5")
Thread L5 of the own-looks job (docs/plans/vfx-cleanup/OWN_LOOK_BRIEF.md; list `own-look/L5.txt`, 41 spells: psychic, unholy,
arcane, anomaly, blood, mind). Every look is a `_GO_SIG[id]` drawn on the relayed staging burst (so `_vcOwn(id)` is true and
the generic stage burst stops; the guest draws it too), built on the G-O kit, wrapped by `_l5()` (nothing on a square the
viewer cannot see; off: `window.EW_DISABLE_OWN_LOOKS_L5 = true`). The block's own pieces: `_l5Frame` (the hit square + the
line back to the caster), `_l5Squares` (every square of an area flashes in the spell's colour), `_l5Jag` (a jagged floor
strip: cracks, skid marks), `_l5Arc` / `_l5Tube` (a cord between two bodies), `_l5Face` / `_l5Cut` (flat marks across a body).
- **Bat Swarm** (`_l5BatFeed3D`): the 3D bats were its only own piece; now the nine bitten squares flash arterial red and beads of blood fly back to the vampire.
- **Brutal Slam** (`_l5BrutalSlam3D`): eight bleeding cracks split the floor round the juggernaut; each of the eight squares flashes and spits blood.
- **Curb Stomp** (`_l5CurbStomp3D`): a boot print stamped in blood past the body (tread and heel), teeth skittering off.
- **Gore Charge** (`_l5GoreCharge3D`): two horn gouges toss up through the body, bone at the tips, the blood going up with them.
- **Lifetap** (`_l5Lifetap3D`): two fang holes at the neck and a red vein to the vampire's mouth with blood pulsing along it.
- **Symbiotic Drain** (`_l5SymbioticDrain3D`): three black tendrils whip out of the host into the wound and swallow lumps back.
- **Absorb** (`_l5Absorb3D`): an oil-black pool with a violet-green sheen opens under the feet, pseudopods climb the legs, a blob slides home.
- **Carrion Feast** (`_l5CarrionFlies3D`): the pieces already fly to the ghoul (`_BP_ON_BURST`); flies lift off the remains and the stink rises. No rune (a heal).
- **Frenzy** (`_l5Frenzy3D`): three fast claw rakes, each from a new side.
- **Grab** (`_l5GraveGrip3D`): the hand already comes up (`_BP_ON_BURST`); the grave floor cracks open under the feet, rot-green in the cracks.
- **Mandible Strike** (`_l5Mandibles3D`): the mantid's jaws, a pair of toothed green sickles, shear shut on the body three times.
- Frames: docs/plans/vfx-cleanup/img/own-look/L5_part1.jpg.

## THE OWN LOOKS, L5, part 2: glass and arcana (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L5")
New pieces: `_l5Shard` (a shard of mirror), `_l5Glint` (the light off glass).
- **Annihilation** (`_l5Annihilation3D`): six ward plates crack off the body and fly out, then a small black point opens at the heart, a violet ring falls into it, and it shuts (kept small and short: it never covers the body).
- **Hocus Pocus** (`_l5HocusPocus3D`): the two words themselves, green and violet, swing in from the sides and meet on the victim in a puff of stars.
- **Jackpot** (`_l5Jackpot3D`): three sevens lock in an open gold frame over the area and coins rain on all nine squares; each square flashes gold.
- **Mirror Shard** (`_l5MirrorShard3D`): one sliver of glass stands in the body, its glint, and a chip flies on (the bounce).
- **Seven Years** (`_l5SevenYears3D`): a mirror cracks across over them and seven shards stand in the floor round their feet, a hex wisp off each.
- **Shattered Mirror** (`_l5ShatteredMirror3D`): a shard drops into every square and glints at eye height (the blind); each square flashes glass-lilac.
- **Prism Mirror** (`_l5PrismFold3D`): three faces of light (red, green, violet) lie on the floor, fold up on their hinges and close into the prism.
- **Pulse Lattice** (`_l5PulseLattice3D`): square waves run out from the elf along the rows and columns (the lattice is a grid, so nothing round).
- **Tune Frequency** (`_l5TuneFrequency3D`): the three bands he can pick, long red, violet, tight green waves, turn round him like a dial.
- **Rangefinder** (`_l5Rangefinder3D`): brackets close on the glassed square, a reticle settles, the count of squares reads out.
- The capture harness starts its frames about 3 s late on a tile-click cast (Prism Mirror, Rangefinder, Far Sight): shoot those with `--opts` and a `pre` that repeats `VFX3D.fire('burst', id, {tx, ty, sx, sy})`.
- Frames: docs/plans/vfx-cleanup/img/own-look/L5_part2.jpg.

## THE OWN LOOKS, L5, part 3: the mind (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L5")
New pieces: `_l5Eye` (a flat dark eye with an iris of light; the lid opens, the iris looks about), `_l5Crescent` (a moon), `_l5WobbleRing`.
- **Boo** (`_l5Boo3D`): a wailing sheet-ghost bursts out of them (pale because it is a ghost, kept see-through) with the word.
- **Cut the Cord** (`_l5CutTheCord3D`): the silver cord over the head is snipped: two blades close, a glint, the top whips away, the stump drops.
- **Dosed** (`_l5Dosed3D`): three acid-coloured floor rings melt and turn against each other under the feet, a dizzy spiral over the head, bubbles.
- **Dream Siphon** (`_l5DreamSiphon3D`): a ribbon of sleep from the head to the dreameater, little moons riding it.
- **Eternal Slumber** (`_l5EternalSlumber3D`): a crescent moon sinks over the area; all 25 squares flash night-blue and a Z lifts off each.
- **Far Sight** (`_l5FarSight3D`): a violet eye opens over the square, looks about, shuts; a thread of sight runs back to the seer.
- **Nightmare Pulse** (`_l5NightmarePulse3D`): a ring of fangs comes up round the nine squares and shuts; the squares flash and the dream is drunk back in beads.
- **Probe** (`_l5Probe3D`): a needle of light on the head and a scan ring that reads the body down and back up, ticking.
- **Hypnotic Pulse** (`_l5HypnoticPulse3D`): a great spiral turns over the area and a small one over every square; the squares flash.
- **Death Gaze** (`_l5DeathGaze3D`): a red slit eye opens over the victim, its ray pins them to a black disc, and it shuts.
- Frames: docs/plans/vfx-cleanup/img/own-look/L5_part3.jpg.
## THE OWN LOOKS, L6, part 1: sound + wind (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L6")
mondo 11-17: "any spells that dont have a look of their own need one". Brief: docs/plans/vfx-cleanup/OWN_LOOK_BRIEF.md,
list `own-look/L6.txt`. Each spell is one function in `_FX2_BURST` (the staging hit, relayed), so `_vcOwn` is true and
its generic stage burst stops. Looks only.
- **The kit (`_l6*`, this block only):** `_l6Area` (the squares an area spell hits), `_l6Flash` (EVERY hit square flashes
  in the spell's colour, staggered by a `delay(tile)`), `_l6Stroke` (a gust stroke flat on the ground), `_l6Go` (one
  `_sigRun` a spell), `_l6From` (the caster's tile, null when fogged). Colours: `_L6`.
- **The element pass is the base (the brief's correction, 11-17):** part 1 first switched the wind mark off on the eight
  wind ids (`_WD_BURST[id] = false`) and laid an earth sheet over Simoom's wind wash. Both taken back the same day: the
  wind gust + swirl + wash draw on all eight, and each look is only the piece on top. Frames: `L6_part1_wind_*.jpg`.
- Cataclysm Stomp: a star of cracks races out from the foot over the 5x5, lit violet from below; each ring of squares
  flashes, throws rock and dust as the shock passes it.
- Meow: pink paw prints pad out over every square in reach, toes pointing away, each pressing in with a bounce. No flash (no damage).
- Hail Mary: a leather-gold streak drops on the target out of the sky, the ball's spin unwinds up in a double spiral, turf jumps.
- Long Bomb: the play as drawn up: a dashed chalk route from his arm over the cover to the mark, wiping from his end, and a chalk X on the square.
- Heroic Leap: the jump hangs behind him as one high arc of air with the cape's red in it; a flat star of air where he lands, inside the square.
- Sky Tackle: twin vapour trails along his run in; three thin vapour rings break open at the contact, facing down the carry line.
- Roundhouse Kick: one flat blade of air whips once round him at kick height, the heel a hot point at its head; each of the 8 squares flashes as the heel passes.
- Simoom: flat sheets of ochre sand drive across the 3x3 from the caster's side, over the wind wash; the squares flash sand as the front crosses; grit hangs after.
- Splitting Arrow: two arrows (the game's arrow model) fork away past the body on threads of fletching-green air; splinters fly.
- Wing Attack (`raceWingGust`): a pale wing sweeps round each side of her from behind to before (`_pzWingTex`), feathers shaken loose; each square is struck outward by its gust as the wing passes.
- Online: every layer rides the relayed `burst` beat; nothing on `state`; drawn only where the viewer sees the square.
- Checked on screen: each spell fired on the audit board and through real casts (frames in `docs/plans/vfx-cleanup/img/own-look/L6_*.jpg`).


## THE OWN LOOKS, L3, part 2: the kinetic runs (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L3")
Twelve of the kinetic spells. A dash draws its LANE on battle.js's `<id>:dash` beat (`fireGeometry`, relayed; `_l3Lane`:
the frame on the launch square, +Z down the run, drawn only when the viewer sees both ends) and is named in `_GO_SIG` so
`_vcOwn` is true.
- **Learned on the frames:** a dash's staging `burst` beat fires about a second AFTER the run has landed, and a charge
  lands ON its target's square (the body is shoved aside). So a dash's hit piece is fired by its own `:dash` beat when
  the run arrives, on the landing square (`_l3DashHit`), and the late burst beat is told it is done (`_l3Late`, a
  2.6 s `_pzOnce`); a dash that makes no run still gets the piece from the burst beat. A flat mark on the ground needs
  y 4 + a polygon offset (`_l3Ink`, `_l3Mark`) or the lane's tile glow covers it.
- Blitz: the play in chalk (an O where he lined up, the dashed route, the arrowhead), an X chalked on the man he hit, turf
  flies. Body Check: a six-sided plate of riveted gunmetal slams in from his side, the rivets shear off, two heel skids to
  where the body stops. Dark Feather: a black cut hangs from where he stood to the body, small black feathers burst, one
  long feather falls slowly. Drive-By: brass casings down the lane and the ground stitched two strikes a square as the car
  passes. Giant Stride: one footprint as long as a square at mid-stride and one where he lands, every square on or beside
  the path flashes dust-gold. Horn Toss: the horns come up under the body in one swing, a column of dust. Ice Slide: a
  strip of ice runs out under him, snow off both edges, standing shards where he stops. Ram Charge: two black tyre lines
  in smoke, headlights flare at the bumper, amber and red lens bits. Rampage: a rust-red wake opens square after square,
  the hit comes apart in scrap under two crossed blows. Ride-By: horseshoe prints in pairs, clods, one big shoe stamped
  hot under the last body. Shadow Infiltration: dark shapes of him left standing down the lane, a violet needle, the
  shadow at his feet closes. Sprint: a rabbit's tracks, dust and grass, nothing more.
- Not mine, seen on the frames: every dash also draws the shared pale crescent of battle.js `_vfxDash`; Sprint wears the
  wind element's swirl.
- Frames: docs/plans/vfx-cleanup/img/own-look/l3_part2_*.jpg, l3_raceIceSlide.jpg, l3_raceRideBy.jpg.
## THE OWN LOOKS, L5, part 4: the dark and the strange (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L5"; the list is done)
New pieces: `_l5Star` (a burst of rays that faces the camera), `_l5Bracket`.
- **Chest Pound** (`_l5ChestPound3D`): three beats; each throws thump waves out from his chest and every square in reach shakes khaki.
- **Eyewitness** (`_l5Eyewitness3D`): viewfinder corners close on the area, the flashbulb goes off (pale because it is a bulb), afterimages hang at eye height.
- **Sucker Punch** (`_l5SuckerPunch3D`): a spiked bruise-and-mustard burst on the blind side of the head, stars circling it. No fist sprite.
- **Car Toss** (`_l5CarToss3D`): the car itself already flies (the city's model); where it lands the windscreen goes and two skid marks burn on past the body.
- **Clone Jutsu** (`_l5CloneInk3D`): the eight clones are its look already (`nrCloneJutsu:hit`, the ninja pass); the cast adds an ink ring with a blot where each steps out, and the generic burst stops.
- **Consuming Dark** (`_l5ConsumingDark3D`): the nine squares go black from the rim inward, a thin violet edge on each.
- **Infernal Decree** (`_l5InfernalDecree3D`): the court's seal (a horned crown in a ring) burns in the air over the area and a column of dark fire stands on every square. The seal hangs in the air: nothing is drawn on the hit floor.
- **Out of the Dark** (`_l5OutOfTheDark3D`): the last photo: a frame snaps round them, the bulb, three claws go through it and the frame falls in two.
- **Sleep Paralysis** (`_l5SleepParalysis3D`): a hunched shadow with two red eyes settles over them and presses down.
- **Soul Suck** (`_l5SoulSuck3D`): a kiss mark of rouge and the pale soul drawn out along a ribbon to her.
- Seen in the frames, not mine to change (the cleanup thread's shared layers): Jackpot and Shattered Mirror (arcane, heavy, area) still get a glass orb + a wide ring about 0.45 s after the hit although `_vcOwn` is true for them.
- Frames: docs/plans/vfx-cleanup/img/own-look/L5_part4.jpg.

## THE VFX CLEANUP, B3 part 2: THE SIGHT LASERS (2026-11-17, three-renderer.js + three-vfx-effects.js)
mondo 11-17: "those are lasers too"; own / friendly cyan-blue, enemy red-pink, from the viewer's seat.
- `_updateLaserSightBeams` (the turret's sight from `_updateTurretAim`, Take Aim's from `state._delayedSpells`): each
  wanted line now carries `own` (owner / source player === `_viewerPlayerNum()`) and `tgt`. Colour `0x35c8ff` own,
  `0xff3358` enemy. A dark sleeve cylinder (`entry.edge`, normal blending) round the core; the line is 0.45x as thick.
- THE LOCK: when `tgt` changes the entry's clock restarts: for 0.55 s the far end sweeps round the target (the amplitude
  dies as a square) and the dot is wide, then steady, and the dot ticks once (0.17 s). Per client, from what it already
  draws: nothing relayed, the fog checks above it are unchanged.
- `EW_NO_VFX_CLEANUP` = the old red rod.
- The turret blast: every untinted `flash` / `muzzle-flash` layer of the `_turretBlast*` recipes is tinted `0xff6a2a`.
- Seen: Take Aim, own side (docs/plans/vfx-cleanup/img/b3_sight_after.jpg). Not seen: enemy colour, a turret, the sweep,
  online from the guest's seat. Open: the gun rig's sniper line (`_sigGunRig3D`), a charge at the barrel.
## THE OWN LOOKS, L6, part 2: the fire spells (2026-11-17, same block; the list is done, 17 of 17)
The fire pass already burns each hit square (the fire mark, kept); each spell adds what it IS on top, in `_FX2_BURST`.
- **Two borrowed blasts replaced:** Dynamite had `raceChassisSlam_aoe` (a robot's slam: rings + electric sparks) and Bomb
  Arrow nine of Fireball's `fire1_impact`. Each has a plain square of its own now (`l6Dynamite_aoe`, `l6BombArrow_aoe`:
  the scorch and what it throws, no ring, no flash layer); the square flash is `_l6Flash`.
- Dynamite: the ground goes up in one tan column over the centre, a dust skirt rolls out, rock is thrown far, and the stick's red paper comes down in scraps.
- Bomb Arrow: the fuse's star of yellow sparks, one ring of grey powder smoke opening, the shaft in splinters.
- Chain Reaction: the reaction hops square to square in a spiral out from the middle of the 5x5, each square popping acid green as a thread of light reaches it from the last.
- Cluster Rockets: nine thin smoke trails slant down from his side, one into each square, one after another, and hang (its mortar-path rockets are kept).
- Fire Arrow: simple: the arrow (the game's model) stands in the target, still alight, quivering.
- Lump of Coal: it stays just Santa throwing coal: the lump breaks into black pieces (the rock model, charred) with fire still in them, and a puff of soot.
- Baphomet's Rite: his blood runs to the square in a line of drops and two great horns of dark fire (solid tapered tubes, standing across the lens) curl up over the 3x3. No rune on the hit squares.
- Seen on screen: frames `docs/plans/vfx-cleanup/img/own-look/L6_part2_*.jpg`. Under the fire mark's flames the fire area spells' own pieces are the quieter layer; Dynamite's column is the weakest read of the 17.


## THE OWN LOOKS, L2, part 2: steel in the hand + the current (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L2")
Fourteen more of `own-look/L2.txt`, same wiring as part 1 (`_o2Reg` = a `_FX2_BURST` row on the relayed burst beat).
New kit pieces: `_o2Flat` (a shape lying on the square, on its own pivot), `_o2Area` (a square area's squares with a
delay each, for `_o2Squares`), `_o2Carry` (small things lifted off the victim and carried down the line to the caster).
Several of these already had a piece the audit did not count (the ninja's stars, the saucer fleet from battle.js, the
shield model's ram, the grapple's rope): those stay, the look adds what was missing and turns the generic burst off.
- Knife Throw: a leaf of steel stands in the body along the throw, shivering to a stop; a thin red line where it went in.
- Shuriken: the three stars stay pinned where they struck (high, low, middle), each finishing its turn.
- Shield Bash: the shield's outline slams up under the chin and tips back; the clang rings off both sides in arcs.
- Elbow Grease: no light at all: a thick smear of brown shop grease wiped across the body, drops off its end, sweat off the worker.
- Swipe: a violet hand-line brushes past; three gold buff arrows lift off the victim and run down the line to the thief.
- Plunder: a red X scored on the floor under the victim; gold coins (the banker's gilt coin) arc off into the pirate's hand.
- Grapple: a steel grapnel drops its flukes into the landing square, turns and sets; grit and a bite ring.
- Kill Mode: red target corners snap shut on the robot, a red radar hand turns once round him, each square of the 5x5 flashes red as it passes.
- War of the Worlds: every square of the 5x5 flashes heat-ray orange, row after row (the saucers were already there).
- Disintegrator: acid-green bands round the body break up from the feet and blow away upward with green ash.
- EMP Burst: two violet rings run out over the floor from the engineer, each square goes violet as the first crosses it, static where it passed.
- EMP Grenade: a violet wire dome swells over the 3x3 and snaps off; every square flashes violet; static jitters after.
- Taser Bolt: two wires to two darts in the chest; yellow current crawls over the body in fits while they hold.
- Yellow Thunder: a yellow thunderbolt on every square of the 3x3, the middle first; each square flashes yellow under its bolt.
- Every area spell here flashes EVERY square it hits in its own colour (`_o2Squares`), one run for the whole area.
- Proof: docs/plans/vfx-cleanup/img/own-look/L2_part2_after.jpg (the burst beat fired on the audit board, two frames a
  spell: the real-cast frames are 0.45 s apart and miss most of these; real casts were run too, no errors).


## THE OWN LOOKS, L3, part 3: the last kinetic spells + the skyfall (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L3")
The list (`own-look/L3.txt`, 39 spells) is done with this part.
- Stampede (`raceApexCharge`): three-toed prints as wide as a square down the lane (`:dash`), ferns + earth from each;
  where it stops the tail sweeps round low in moss green. Titan Drop: a crown of grey stone slabs is driven up round the
  square one after another, a dust column, the slabs sink back. Vault: the jump stays drawn in the air (a spring-green
  arc from the take-off to the body), two long hind-foot prints flash, dust.
- Descending Wrath: a shaft of dark violet where he came down, two burnt wings scorched on the ground either side with
  ember edges, charred feathers fall. Dragon Toss: three talon rakes torn across the square, two crescents of wing-beat
  dust. Infernal Hurl: the square splits in a web of cracks that glow like coals, black smoke and cinders. Place Bomb: a
  red light blinks three times over the charge and three red chevrons close on the square (the blast keeps its own
  recipes; `<id>:detonate` is NOT defined here: a geometry that returns true would replace the blast). To the Moon: a
  ring of exhaust rolls out flat, a blue-white flame with shock diamonds, a scorched pad.
- Named only (they already had looks on other beats, written after the audit table): Fifty Times Its Weight
  (`sigFiftyTimes:throw`), Lunar Lander (`sigLunarLander:dash`), Popemobile (the car + `nrPopemobile:glass`), Quickdraw
  (`pzQuickdraw:dash`), Sleigh Dash (`raceSleighDash:dash`). `_vcOwn` is now true for them, so the shared burst stops.
- **Not seen on a frame:** Dragon Toss, Infernal Hurl and To the Moon. A sky throw is two picks and the harness shoots
  only the grab, with the camera up in the sky; their pieces ran with no error in the page log, but nobody has looked at
  them on the ground yet. Horn Toss (part 2) is the same: its second pick (the throw's direction) is not cast by the probe.
- Frames: docs/plans/vfx-cleanup/img/own-look/l3_part3_*.jpg, l3_raceApexCharge.jpg.

## THE VFX CLEANUP, B4 part 1: the ray guns + the kit blasts (2026-11-17, three-vfx-effects.js)
- `_sigGunRig3D` `opts.ray`: the ray's core = `_beamKitCols(opts.ray).hot` (it was `0xffffff` in a coloured sleeve).
- `_vcRuneOK`: no cast rune for a spell in `_SIG_GUN_FOR` / `_SIG_LINE_GUN_FOR` / `_isGunSpell` (Shrink Ray's hex rune
  under the shooter). `_VC_NO_RUNE` gains `ki`.
- `_VC_BEAM` rows with `blast: true` are thrown spells, not lines (`_fireBeamMapped` ignores them): `_stageWindup` still
  draws the kit charge at the hand; `_beamKitBlast(spellId, p)` is their `_FX2_BURST` piece (so `_vcOwn` is true).
  `chargeOnly` = a power-up (Ki Charge). Rows: raceKiBlast (Ki Volley), raceSpiritBomb, raceKiCharge.
- Open: the clash; the projectile itself; see the plan's section 10 for the two leftovers (Ki Charge's disc, Love Ray's
  circle) and L5's untraced orb + ring on Jackpot / Shattered Mirror.

## THE OWN LOOKS, L2, part 3: the rigs (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L2")
The fifteen things set down on a square (`own-look/L2.txt`, stage look `rig`). Same wiring (`_o2Reg`, the burst beat,
which a deploy fires on the CLICKED square). New kit pieces: `_o2Bubbles` (thin rings that climb or swell) and
**`_o2OwnCast(p)`**: a HIDDEN thing (Deathtrap, Snare, Spring Snare, Scrap Mine, Jack-in-the-Box) draws its look only on
the screen of the side that laid it. The burst beat is relayed to the other side whenever it can see the square, so a
trap-shaped look would have told them what was hidden and on which squares; they now see no look at all there.
- 5G Tower: the four signal bars over the mast, broadcast arcs leaving it both ways, a sour lime.
- Chivalry: a gold line from the knight to the ally, a gold shield stands itself up in front of them on the knight's side.
- Cloning Machine: an amber print head sweeps up the square and leaves a rung of the body at each pass, feet to head.
- Deathtrap (own side only): a hazard-yellow trapdoor frame over the whole 3x3, its split and hinges; it drops a hand's width as it sets.
- Deploy Turret: three legs fold out flat, a spark at each foot, the red sight line swings once round.
- Federation Beacon: a thin shaft of pale gold starlight, rings climbing it, one wide soft ring rolling out to its reach (4).
- Hologram: a cone of sea-green light opens from a point on the floor, scan lines run up it, the picture tears twice.
- Jack-in-the-Box (own side only): a spring pressed down coil by coil, two notes of the tune off the crank.
- Ooze Trail: a black slick with a violet sheen splats and creeps wider; fat drops thrown up.
- Poison Swamp: a yellow-green pool wells up; bubbles rise through it and burst, each spitting drops.
- Scrap Mine (own side only): a ring of nails pulls in toward the middle as it arms; one red lamp blinks three times.
- Snare (own side only): a pale wire loop draws itself down tight round a peg; a glint runs round it.
- Spring Snare (own side only): two lilac arcs of teeth are cranked open tooth by tooth; leaves drift over them.
- Stuffed Double: straw bursts up off the square and falls back; two stitched crosses where its eyes are.
- Tunnel Network: a dark mouth with a ring of dirt in both squares, dashes burrowing across the floor between them.
- Proof: docs/plans/vfx-cleanup/img/own-look/L2_part3_after.jpg (burst beat on the audit board; real casts of all 15 ran with no errors).

## THE OWN LOOKS, L2, part 4: the machines + the list is done (2026-11-17, three-vfx-effects.js block "THE OWN LOOKS, L2")
The last seven of `own-look/L2.txt` (stage look `tech`). All 48 of L2's spells now have a look of their own
(`_vcOwn(id)` is true for each; the generic stage burst no longer draws for any of them).
- Crash Loop: an amber reload arrow turns three quarters round the body, jerks back to the start under a red cross, three times.
- Recursive Loop: lilac square frames one inside the other, each turned a little further, the whole stack falling inward.
- System Crash: every square of the 3x3 flashes terminal green, columns of green blocks come down and stop dead half way, a green cross stamps the middle.
- Hydraulic Punch: a thick chrome barrel shoots out along the punch, a thinner rod drives out of its end a beat later, steam off both sides of the joint.
- Rocket Fist: the jet line it rode in on still burns from the robot to the body and gutters out from the far end; smoke hangs along it; a hot ring at the landing.
- Mortar Salvo: every square of the 3x3 flashes shell orange in the order the salvo walks it, each keeps a scorched ring (the lobbed shells were already there).
- Transform: six body panels swing out from the chassis, turn over and lock back; the hazard lights blink amber twice.
- Proof: docs/plans/vfx-cleanup/img/own-look/L2_part4_after.jpg (burst beat on the audit board; real casts of all 7 ran with no errors).
- Left for whoever comes next (not done, by choice): the shared metal gear (`_mtlStage`) still draws its big grey cog
  under every metal AREA (Fan the Hammer, Kill Mode, War of the Worlds) and sits over part of those looks; it is the
  cleanup thread's (plan batch B7). The lightning areas (EMP Burst, EMP Grenade, Yellow Thunder) keep their old
  white arc webs and EMP Burst its white dome from their own aoe recipes; the own looks draw with them. Fan the Hammer's
  burst beat fires 1.1 s before its hits land (battle.js timing, not a look).

## THE VFX CLEANUP, B5 part 1: THE PORTAL KIT (2026-11-17, three-vfx-effects.js)
mondo: "the portal from the cutscene ... i like the look of that portal and that technique or look should be incorporated
into more vfx"; and 11-17: only where something really comes through from somewhere else.
- **`_portalKit3D(tx, ty, { ms, scale, col, col2, hostile, flat, smoke, lift })`**: THE AIR DOOR's technique without the
  door (`_sigAirDoor3D` itself is untouched). Sprites (so it faces the camera; the rings turn through
  `material.rotation`) or, with `flat`, planes on the floor: glow, ring 1, ring 2 the other way, a NORMAL-blended dark
  centre `0x07040d`. Opens 240 ms (ease-out-back), stands `ms`, closes 280 ms. Smoke (`smoke-soft`, dark) falls out of it,
  sparks of its colour crawl round the rim.
- **`_VC_PORTAL`** = the spells; `_vcPortalStage(phase, spellId, p)` in `_fireStage`: `windup` = a portal at the caster's
  square for the hold, `burst` = one at `p.tx, p.ty` when that is another square. Both ends gated by `_pzSeen` (fog).
  Colour: the row's `col` / `col2`, else `_vcPortalHostile` (the unit on the caster's square is not the viewer's) picks
  the bruise `0xc23aff` / `0xff5ab8` over teal `_DOOR_FX.teal` / `_DOOR_FX.light`.
- A `_VC_PORTAL` spell counts as having its own look (`_vcOwn`) and gets no cast rune.
- Seen only by firing the stage by hand (the runner's `--opts` pre hook, a `setInterval` of
  `ThreeVFXEffects.fire('windup', id, {...})`): a real teleport cast is over before the runner's first frame.
- Open: `teleport` (moves another unit), the air door on the kit, doors / summons / rifts.


## THE VFX SWEEP, B7a, part 1: the metal leads + the ice / metal / sonic list (2026-11-17, three-vfx-effects.js; list `batches/B7a.txt`, 74 spells)
Brief: docs/plans/vfx-cleanup/SWEEP_BRIEF.md. Everything behind `_vcOn()` (`EW_NO_VFX_CLEANUP = true` = the old look). Looks only; rides `fire()` / the stage beats.
All 74 spells were shot once (one real cast each) and looked at; the changed ones were shot again. Before / after: `docs/plans/vfx-cleanup/img/sweep/b7a_part1_before_after.jpg`.
- **WHY A "MID TONE" SHEET STILL READ WHITE (for every sweep):** the bright noise sheet, a `_pzGlow` ring, a torus that grows: all are ADDED light, and the
  floor under them is mid grey, so a pale or even a mid colour sums to white. Only a DEEP colour (low red, the value in one channel) keeps its hue. That is
  what was done to metal's sheet, Frost Howl and Absolute Zero below; a recolour to a "mid tone" does nothing.
- **THE METAL LEADS (reach every metal spell):**
  - the noise sheet on hit squares (`_NZ.metal`): `_NZ_VC.metal` = deep steel blue circuit lines `0x0c2a58` over a gunmetal stain `0x1a2230` (it was a pale
    grey-blue stain under a bright sheet = a white tile; seen on Railgun, Precision Shot). `_NZ_VC[el] = [sheet, stain]` is open to any element.
  - the cog (`_mtlCog`): its steel plate was untinted white, the big white disc under every "cog" metal hit (Hydraulic Crush); now `_MTL_VC.cog` `0x8296ae`.
  - the glint, the cog's rim flare: steel blue (`_MTL_VC.glint / rim`); ONE glint a hit (the heavy + blade extras are off).
  - the hot sparks (one in three) and the body flash on the hit: the grinder's amber (`_MTL_VC.hot`), not warm white. The flash itself stays.
- **THE GENERIC AREA DETONATION, the "glass orb + wide ring, source not found" of the brief:** it is `aoe()` (three-vfx-effects.js line ~565), battle.js'
  `playAoeRing` fallback for an area spell with no `aoe` recipe: 8 flashes, a theme ring, a cream `shockwave`, `_sigMagicOrb3D` (the glass orb) and a 2.2-tile
  `_sigShockRing3D` in the spellType's colour (tan for `human`, purple for `unholy`). playAoeRing names no spell, so the last windup's spell is remembered for
  6 s (`_vcCastLast`, set in a `_fireStage` wrapper; the beats are relayed, both screens drop the same call) and a spell in `_VC_NO_AOE` gets none.
  In it now: Crossfire (two tan rings round the X), Glacial Slam (a purple ring round an ice slam), Buzz. **Other sweeps: add your spell's id to `_VC_NO_AOE`**
  (Jackpot, Shattered Mirror; the L1 thread already stopped it for the L1 spells its own way).
- **A recipe's white-tinted hit flash:** `_emitLayer` reads `layer.vcTint` (null = untinted = the casting spell's own light). Set by the table in the block
  "THE VFX SWEEP, B7a": Cuffed, Lockdown (centre), Nightstick, Piledriver Arm, Thousand Cuts, Halligan Breach, Grapple -> the spell's light; Through the
  Wall -> brick dust `0xd8a078`; Destiny Fulfilled -> its gold `0xffd76a`; Garrote Watch's white steel sparks -> the steel spark's own colour. Every flash stays.
- **Frost Howl:** its four scream rings grow into thick bands and its frost sheet covered the whole reach: together a solid white disc two tiles wide. Rings
  deep ice blue (`0x2f7fd0 / 0x1f5aa8`, opacity 0.5), sheet `0x2f6cb4`. The snow, the seat-colour edge ring and the frost on the squares stay.
- **Absolute Zero:** the opening `_sigWhiteout3D` (white screen, rush lines, speed burst, two rings: the generic mega-flash) is off, its frost sparks and
  shake kept; at the break no screen flash, one ice-blue ring (`0x3f9be0`) in place of a pale one + a white one. The storm, the grade, the cage, its flying
  bars and the frost are the spell.
- **Kill Mode:** no screen flashes (two), no gold speed burst; the laser cores `0xff8a92` / `0x8af0dc` (were white / near-white).
- **Hydraulic Crush, Compactor, Blizzard Present:** the screen flash on the hit is off (hard limit 3). Nothing else.
- **Buzz:** its pale ring in cicada green. Its thick white rings are THE SONIC PASS's (`_snShout`): B7b's lead, not touched here.
- **Left as it is, and why:** every ICE spell's white floor (Ice Spear, Shatter, Grave Chill, Diamond Dust, Permafrost, Blizzard Present, Snow Queen's
  Kiss, Sapphire Frost, Avalanche Strike, Frozen Punch ...) is the ice pass's frost / the frozen squares, checked with `EW_NO_NOISE_WASH` (still there):
  frost and snow are the thing itself and the ice pass is not a sweep's to change. Ninefold Scratch's white claws are the claws; its finisher burst + rush
  lines are `_sigClawCombo3D`'s own body (the cleanup thread's). Silent Treatment's white is the mime. Steel edges, teeth, bricks, bullets, the patrol cars.
- **Checked, needed nothing of their own (the metal leads reach the metal ones):** Dark Justice, Diamond Dust, Flash Freeze, Frozen Punch, Glacier Break,
  Grave Chill, Hailstorm, Ice Spear, Permafrost, Sapphire Frost, Shatter, Snow Fort, Snow Globe, Snow Queen's Kiss, Snowball Volley, Whiteout Roar,
  Avalanche Strike, Ankle Biter, Atlatl, Dead Eye, Dogpile, Double Pump, Elbow Grease, Fan the Hammer, Garden Shears, Hatchet Throw, High Noon, Honour Blow,
  Justice Is Served, Kill Mode (`raceChassisSlan`), Kneecap Shot, Knife Throw, Lipstick Pistol, Long Rifle, Lovers' Lane, Ninefold Scratch, One Shot One
  Kill, Plunder, Precision Shot, Run Them Down, Scatter Shot, Shield Bash, Shuriken, Silent Treatment, Six-Shooter, Slap Leather, Space Debris, Stick-Up,
  Swipe, Take Aim, Termination Protocol, War of the Worlds, Cataclysm Stomp, Chorus, Crack the Whip.
- **Not seen / open:** the recoloured hit flashes are too short for a 450 ms frame grid (seen only as "no white blob"); the guest's seat; Flash Freeze,
  Snow Fort, Take Aim, Shuriken and Grapple gave only early frames (fast or two-step casts). Kill Mode's and Space Debris' 13 squares of blue sheet +
  cog are a lot of blue: metal's own colour, but mondo may want the sheet thinner on big areas. No line spell of the brief's 14 is on this list.

## THE VFX SWEEP, B8b, part 1 (2026-11-17, three-vfx-effects.js; list `docs/plans/vfx-cleanup/batches/B8b.txt`: fire, nature, poison, 82 spells)
The generic white left inside each spell's OWN effect, traced in the code (SWEEP_BRIEF.md). All behind `EW_NO_VFX_CLEANUP`.
Edits sit where each spell is written (grep "THE VFX SWEEP B8b"); recipe layers are repainted from the block
"THE VFX SWEEP, B8b" (after the L1 block): `_b8bTint(effect, layer, sprite, tint)` and `_b8bMap(spell, intent, recipe)`
are getters, so the old look comes back live with the switch.
- **Three shared helpers took an opt-in knob** (nothing else in them changed; any sweep thread may pass it):
  `_sigJawsBite3D` + `_sigClawCombo3D` `plain: true` = no summon circle under the bite, no screen flash, no speed burst
  (the jaws / claws, their ring, their cuts and the flecks stay); `_sigGasCloud3D` `noPool: true` = no magic circle
  under the cloud.
- **The bites** (Pounce, Infectious Bite, Ghoulish Bite, Venom Fang): `plain`. **Unmasked**: its claw combo `plain`.
- **Toxic Nova**: `noPool` (the circle sat under the poison noise wash); its ground ring green (it was the pale
  untinted ring). **Plandemic**, **Splash**: the same green ring; Plandemic also loses the sigil under the scientist and
  the one under the cloud, and its virus bodies' core is green.
- **Burnout**: no screen flash, the second ring orange. **Nuclear Pulse**: no screen flash (the blue dome + ring are it).
- **Extinction Event**, **Morning Star**: the fire column's core in fire / gold (they were white); Morning Star's landing
  flash gold. The falling star itself stays white: it is the star.
- **Shuttle Launch**: the pale second ring off (the exhaust rolling out over the ground is the piece).
- **Nuclear Option**: no red rune on the target (the warning lights + the drop's own target ring stay); the blast ring
  orange. The white-out stays: it is the bomb.
- **Fireball**, **Cluster Rockets** (+ Mortar Salvo, same recipe): the ground ring burns orange.
- **Fae Ring**: no screen flash. Its circle stays: the ring IS the spell.
- **Wrath of the Wild**: the fissures' core green. **Ruler Smack**: the smack's crack in the ruler's wood colour.
- **Ape Fury**: the two chest-beat rings + the smash ring in the dust's tan (near-white before).
- **Leech Seed**: no sigil under the caster or the victim; the drain line's core green.
- **From the Treeline**, **Overrun**: the hit flash in leaf green / ant amber. **Web Snare**: the ring under the web in
  void silk. **Acid Flask**, **Chemical Concoction**: the break's flash acid green.
- **Tail Whip** wore the robot's Hydraulic Punch on the hit (two white flashes, steam, steel sparks): its own recipe now
  (`b8bTailWhip_impact`: dirt, dust, leaves; L1's look flashes the square). **Cannibalize** wore Raise Dead's burst (a pale
  halo ring, a flash, a holy pillar): `b8bCannibalize_burst` keeps the dark flame, mist and blood only.
- **Left on purpose:** the families' own ground rings (the druid ring under Overgrowth / Bumper Crop / Wrath of the Wild,
  the fire circle under Combust / Inferno, the hazard ring under Venom Burst / Miasma): coloured, drawn for those spells.
  Solar Flare's screen flash (the flare is the spell), Nuclear Option's white-out, Morning Star's white star, Web Snare's
  white silk, Shuttle Launch's white exhaust, Hot Pan's steam, the bites' teeth, the flask's glass.
- Frames (looked at): `docs/plans/vfx-cleanup/img/sweep/B8b_part1_1.jpg`, `_2.jpg` (the hit frame of each of the 28).
  Cannibalize's frame shows no cast (no corpse on the harness board): not seen.

## THE VFX CLEANUP, B4 part 2: THE CLASH + white that is the thing (2026-11-17, three-vfx-effects.js)
- **THE CLASH** (mondo: "that is worth building then, bc that stuff actually happens"): `_beamKitClashAt(fromX, fromY, dx,
  dy, range, hitTiles)` returns `{ kind, x, y, col2, edge }` or null: `prism` = a live `state.mirrors` entry on a hit
  square; `wall` = `hitTiles.length < range` and the next square is inside the board and holds an object
  (`getObjectAt`) or stands 2+ levels higher (`getHeightAt`); `shield` = the first body on the line with the status
  `shield` (cyan) or `guarding` (gold). `_fireBeamMapped` passes it to `_beamKit3D` as `o.clash`;
  `_beamKitClash3D(pt, C, col2, ms, ts, thick)` draws a dark seam, a glow in the other side's colour, two rings turning
  against each other and sparks of both colours, at that point ON the beam's line, from the front's arrival to 120 ms
  after the beam. Looks only; deterministic from relayed params + synced state.
- **`_VC_WHITE_OK`**: spells whose flash IS a camera / flashbulb / pen-light keep it white: the riot context carries
  `keepWhite` and `_vcCol` leaves near-white alone for them (a sweep thread found Sasquatch Smash's flashbulb recoloured).
- The kit beam: `thick` capped (1.9 ki, 1.4 others), the hot core nearer its colour, the glow and sheath lower.
- `_fireBeamMapped` is entered twice for one cast in the capture runner (two log lines per cast); not traced: if that is
  also true in a real match every beam is drawn twice.

## THE VFX SWEEP, B6b: divine, heal, mana, lightning (2026-11-17, three-vfx-effects.js; list `docs/plans/vfx-cleanup/batches/B6b.txt`, 95 spells)
Brief: docs/plans/vfx-cleanup/SWEEP_BRIEF.md. All 95 spells were read in the code (signature, helpers, recipes); 31 changed.
Everything is behind `_vcOn()` (`window.EW_NO_VFX_CLEANUP = true` = the old look). Looks only; nothing on `state`.
- **The tools** (block "THE VFX SWEEP, B6b", just before THE LIGHTNING PASS):
  `_b6bFlash(color, ms, peak)` = a signature's full-screen flash, not drawn under the cleanup (plan rule 3);
  `_b6bCore(colour, old)` = the core colour a spell hands `_sigLightPillar3D` / `_capColumn` (the helper's default core is
  `0xffffff`): the column's own colour, pale, at 92 %; `_b6bLayers(rows)` = recipe layers recoloured (`vcTint`) or
  dropped (`vcOff`). `_spawnEffect` skips a `vcOff` layer and `_emitLayer` reads `vcTint` first: any sweep thread may
  set those two fields on a recipe layer.
- **What was already right:** `_vcCol` draws a near-white screen flash / ring / speed burst / crescent in the spell's
  colour, and the untinted `shockwave` / `halo-ring` / holy sprites are cream-gold in the atlas, not white. So the holy
  rings and lights of the divine and heal spells were left: they are the thing itself.
- **Part 1, divine (34 on the list, 18 changed):**
  Chooser of the Slain: the whiteout finisher (screen flash + rush lines + speed burst + two rings) is off; her column
  is steel blue `0xbcd8ff`, not `0xf2f6ff`. Divine Smite, Wrath of the Watchers, Fallen Grace (the cross's landing),
  Excalibur Strike (two), Crusade, Merkaba, Revive: the full-screen flash is off. Prism Burst, Judgment, Divine Judgment:
  the white screen flash is off through the helper's own `flashPeak`. Excalibur Strike: the white speed burst and the
  white second cut are off (the gold cut + scar, the two circles and the column stay). Star Decree: the whiteout on the
  star's landing is off (column, ring, crystal shards, light and a shake stay). Column cores in the column's colour:
  Divine Smite, Wrath (centre + arms), Exorcism, Knights of Round, Excalibur, Judgment, Divine Judgment, Crusade, Revive,
  Star Decree; Purify's white core cylinder is gold. Crusade: its column was 7 squares tall and half a square wide and
  lay across the caster as flat white slabs under the battle camera: 3.2 tall, 0.3 wide, a deeper gold. Recipe flashes
  in the spell's colour: Glitter Bomb (pop + ring pink), Excommunication (gold), Crusade (every square of the cross,
  gold), Ratio (pink).
  Needed nothing: Coil, Glint (a white glint is the spell), Glitterburst, Horn Light, Inner Peace, Last Rites,
  Morning Star, Neuralyzer and Paparazzi Flash (the flash IS the spell), Nothing Unseen, Obsidian Blade, Penance,
  Photon Scatter, Smite, Supernova, Unicorn Charge.
- **Part 2, heal + mana (39 on the list, 5 changed):** the pale flash in the middle of Heal, Absolution and Sanctuary is
  heal green `0x6fe8a0`; Immortal Cycle's white flash is the jelly's cyan; Absolution, Sanctuary and Hallelujah's column
  cores are gold. Needed nothing: the other 34 (16 have no look of their own and no recipe: the stage's gentle heal
  beat is all they draw; the rest draw props, leaves, coins, water in their own colours).
- **Part 3, lightning (22 on the list, 8 changed), THE LEAD:** a white bolt out of the sky on every square was given BY
  NAME to any spell called emp / thunder (`_LT().strikeFromSky`, two call sites). `_B6B_NO_SKY` stands it down for EMP
  Burst (`raceEmpPulse`), EMP Grenade, Yellow Thunder and the robot's EMP Burst (`empBurst`): each has its own look.
  Under them the cream ring / blue blink takes the look's colour (violet for the EMPs, yellow for Yellow Thunder, whose
  squares still flash, yellow). The robot's EMP Burst: its dome was a white-hot ball at .85 opacity that hid every body
  and number under it: static blue at .32; its screen flash is off. Classified Weapon: screen flash off. Orbital
  Strike: column core in the beam's blue. Conduction, Crystal Resonator: the near-white hit flash in the spell's blue /
  teal. Needed nothing: Bolt from the Blue, Chain Lightning, Static Shock, Tempest, Thunderbolt (the lightning kit: a
  white-hot channel is lightning itself), Disintegrator, Lag Spike, Noisy Cricket, Shock Prod, Stack Overflow, Static
  Burst (white TV static is the spell), Taser, Taser Bolt, Topaz Jolt.
- **For the cleanup thread (shared helpers, not touched here):** `_sigLightPillar3D`'s energy shells still burn to
  near-white whatever colour they are handed (Divine Smite, Knights of Round, Hallelujah read as white columns; a holy
  column may be right, but it is the helper's call). `_sigStandSword3D` (Judgment, Divine Judgment) still fires its
  summon flash, speed burst and second crescent with no option to turn them off (they draw gold through `_vcCol`).
  `_sigCauldron3D` (Herbal Remedy) keeps a faint green screen flash for the same reason.
- Proof: `docs/plans/vfx-cleanup/img/sweep/b6b_*.jpg`.
- Rows of the proof sheets (three frames a spell, top to bottom): `b6b_divine_1` Chooser of the Slain, Divine Smite, Wrath
  of the Watchers, Exorcism, Knights of Round, Excalibur Strike; `b6b_divine_2` Crusade (before the last fix), Merkaba,
  Prism Burst, Fallen Grace, Judgment, Divine Judgment; `b6b_divine_3` Star Decree, Revive, Purify, Glitter Bomb,
  Excommunication, Ratio; `b6b_heal_emp` Crusade (mid fix), Absolution, Sanctuary, Hallelujah, Heal, Immortal Cycle, the
  robot's EMP Burst with the old white dome; `b6b_lightning` EMP Burst (engineer, old dome), EMP Grenade, Yellow Thunder,
  Classified Weapon, Orbital Strike, Conduction, Crystal Resonator; `b6b_crusade_emp_after` Crusade and both EMP Bursts
  after the dome fix. The engineer's EMP Burst draws the same dome as the robot's (both changed with the one edit).
- NOT seen on a frame: Chooser of the Slain's hit, Star Decree's landing and Revive's hit (the runner cast them by the
  direct path and its frames missed the beat); Crusade's arms after their last dimming (gain .55, opacity .32: the one
  frame caught was after the cross had faded); the guest's seat; anything with `EW_NO_VFX_CLEANUP` on.


## THE VFX SWEEP, B6a, part 1 (2026-11-17, three-vfx-effects.js; list `docs/plans/vfx-cleanup/batches/B6a.txt`: 93 aura buffs, wards and blessings + 3 divine)
The generic white left inside each spell's OWN effect, traced in the code (SWEEP_BRIEF.md). All behind `EW_NO_VFX_CLEANUP`.
- **What the white was here.** These are support spells: the stage burst draws nothing for them and their palette is the
  kept `aura` one. What was left is the OLD shared buff recipe still drawing under a spell that has its own look since:
  an untinted `flash` (three-vfx.js paints it the aura palette's cream), a pale gold `halo-ring` under a ward of another
  colour, a holy pillar under a spell that is not holy; plus a few near-white colours in a spell's own signature.
- **The block "THE VFX SWEEP, B6a"** (end of the file): `_s6a(spell, 'aura', { drop, tint, max, noPillar })` makes a COPY of
  the spell's recipe (`s6a_<spell>_<recipe>`, centre + per-square recipes too) and `_fireAura` draws the copy while the
  cleanup is on (`_s6aFx`). The old recipes are not edited (other spells share them), so the switch gives the old look
  back live. A per-square `flash` is never dropped by the helper, only tinted. `_S6A_AURA` = a power shroud
  (`_POWER_AURA_SPELLS`) in the spell's colour. The rest is one line at each spell (grep "THE VFX SWEEP, B6a").
- **`gentle: true` on `_sigSonicBoom3D`** (an opt that was already there) = the rings without the screen flash, the WHITE
  speed burst, the shake and the sparks. Howl and Swarm Signal pass it and add their own shake (Howl its sparks too).

| Spell | What changed |
|---|---|
| Iron Bulwark `raceIronBulwark` | the wide shout ring is steel blue `0x6f8fb8` (it was a wide WHITE ring, `0xc9d3de`); no cream flash at the general (the shield rings are the look) |
| Iron Dome `shieldBash` | the dome reads as iron: wire `0x8aa2c0` at 0.36, inner `0x7f93ab`, outer `0x5f7088` (it was a white wire cage, `0xdce6f0` at 0.5, over the whole squad) |
| Howl `raceHowl` | rings moon blue `0x86b4ff` (were `0xbbddff`), no screen flash, no white speed burst; recipe flash + both rings moon blue; the power shroud is handed `0x6f9cf0` (was `0xbfd4e8`), but it still reads as a pale pool under the wolf on the frames: the shroud is three-renderer.js EWPowerAura's, not changed here |
| Swarm Signal `raceSwarmSignal` | the amber rings without the screen flash and the white speed burst; its flash amber `0xffc05a` |
| Sheltering Wings `sigShelteringWings` | the light pillar's core warm gold `0xffe2a0`, not pure white (the wings, the halo and the pillar stay: it is an angel) |
| Hop On `nrHopOn` | the two horn "beep" rings are his red (`_DB.red`), they were two white rings |
| Tarot Draw `raceTarotDraw` | no screen flash when the card bursts (`noFlash` on `_sigTarotDraw3D`, which only this spell and one capstone call); one violet flash `0xb890ff` in place of three pastel ones |
| Plot Armor `racePlotArmor` | the three sacred rings are off (they drew white whatever colour they were handed and hid the body); the shields + the pink burst are the look; its flash pink `0xff9ae0` |
| Mimicry `raceMimicry` | the shell is violet and thinner (`0xa860f0`, hot `0xc890ff`, opacity 0.3; it was white-hot at 0.55 and covered the caster for half a second). The rainbow burst round it (`_sigSpectrumBurst3D`, a shared helper with a white-hot core) is unchanged and is still bright |
| Fortify `fortify` | no holy pillar and no cream flash under the shield wall; its ring and light motes are the shields' blue `0x88bbff` |
| Holy Bulwark `raceHolyBulwark`, Luminous Shield `raceLuminousShield` | no cream flash at the centre (the gold dome, the holy light and the gold rings stay) |
| Shield Maiden `raceShieldMaiden` | no cream flash; the floor ring is her shields' blue `0x8fb4f0` |
| Hellfire Crown `raceHellfireCrown`, Royal Decree `raceRoyalDecree` | no cream flash under the crown |
| Ayahuasca Retreat `raceAyahuascaRetreat` | no cream flash; the floor ring is the brew's violet `0xbb66ff` |
| Stone Skin `raceStoneSkin` | the pale gold ring is off (the signature has its own stone ring) |
| Astral Barrier `raceAstralBarrier`, Pupil Shield `racePupilShield` | the floor ring in the dome's own colour (`0xb894ff`, `0x8a9cff`), it was the pale gold one |
| Rally Command `raceRallyCommand` | every square keeps its flash, in the order's orange `0xff9a4a`; the light motes orange |
| Oath of Valor `raceOathOfValor` | its flash gold `0xffd870` (was near white `0xfff0c0`) |
| Inservice `nrInservice` | the ring on every square of the diamond is her red `0xff8a8a` (was near white `0xffe6e0`) |
| Tailwind `raceTailwind` | the centre ring mint `0x8fe0cc` (was near white `0xd8f0ff`) |

- **White that stays because it is the thing:** Blurry Photo's camera flash; Salt-Proof Stance's salt; Death Pact's skull;
  Rapture's sacred rings and holy pillar (a seraph's own light); Called by Name's gold light; the lifeguard's whistle rings
  (On Duty, Inservice: her white and red); Grind's grinding sparks; Lawn Ornament's glint and flowers; Sleight of Hand's
  glove and cards; Crystal Coffin's star glint; Overtinker's steel gear.
- **Checked, nothing to change (code traced; all but the L4 ones also on a baseline sheet):** the 27 with an L4 own look written
  today (Anthem, Apex Roar, Audible, Awakening, Black Budget, Black Guard, Blessing, Fairy Dust, Firewall Protocol, Go
  Ape, Incendiary Rounds, Light Shield, Monster Serum, Nitro Boost, Overcalculate, both Overclocks, Pep Talk, Phase
  Shift, Prayer, Protect, Siege Mode, Sparkle, Stoneform, Thick Hide, Tin Foil Hat, Wish Granted: their looks were read
  in the L4 block: no shared white helper, no pale colour except the white base of a painted picture; not reshot here,
  the L4 thread shot them); Azazel's Forge, Bath Salts, Bipod, Blurry Photo, Called by Name, Camouflage,
  Can't Stop Me, Collection Plate, Crystal Coffin, Death Pact, Dig In, Double Down, Emet, Encore, Everybody Up, Extended
  Clips, Feathered Serpent, Filter, Forward March, Grind, Invulnerable, Kawarimi, Lawn Ornament, Mantra, On Duty, Orchid
  Disguise, Overtinker, Premonition, Prophecy Fulfilled, Rapture, Rescue Line, Saddle Up, Salt-Proof Stance, Scabbard of
  Excalibur, Sermon, Sleight of Hand, Sponsored, Submerge, Take Root, Tax Exempt, Thirty Minutes or Less, Three Whistles,
  Updraft, Ancient Magic, Blue Beam, Celibacy.
- **Seen on these spells but shared, so not touched (for the cleanup thread):** (1) on every buffed ally, a stack of pale
  gold rings round the body and a cream square under it (the buff rings + the tile glow); (2) the gold swirl disc under
  every caster in the windup; (3) `_sigSonicBoom3D`'s speed burst is hard `0xffffff` and `_vcCol` passes near-white
  through when the casting spell's palette is a support one (its `light` is cream), so `_sigScreenFlash` /
  `_sigShockRing3D` / `_sigSpeedBurst3D` handed white still draw white on any aura / heal / mana spell;
  (4) `_sigSacredRings3D` draws its three rings white whatever `color` it is handed (Rapture, Plot Armor before this);
  (5) `_sigSpectrumBurst3D` has a white-hot core (Mimicry's remaining bright centre); (6) Howl's teal screen wash + violet
  rings are the sonic pass's roar, Updraft's white twist is the wind pass (`_wdUpdraft`): B7's; (7) the recipes name a
  `buff-aura` pillar sprite that three-vfx.js does not define.
- Frames: `docs/plans/vfx-cleanup/img/sweep/b6a_part1_before_after.jpg` + `b6a_part1_after.jpg` (llvmpipe, 1920 x 1080
  crops, frames 300 ms apart). NOT seen: anything shorter than 300 ms between two frames (the dropped flashes are 220 ms:
  their absence is read from the recipe copies, not from a frame), the guest's seat, `EW_NO_VFX_CLEANUP` on.
## THE VFX SWEEP, B8a, part 1: blood + earth (2026-11-17, three-vfx-effects.js block "THE VFX SWEEP, B8a"; list `batches/B8a.txt`, 83 spells)
Thread B8a of the sweeps (docs/plans/vfx-cleanup/SWEEP_BRIEF.md). All 83 already had a look of their own (`_vcOwn`), so the
stage burst was already the grade + shake for every one; what was left was white inside each spell's OWN recipe / signature.
All 83 were traced in the code and shot once; 26 changed, 57 needed nothing. Everything is behind `_vcOn()`
(`window.EW_NO_VFX_CLEANUP = true` = the old look) except Cave-In's quiet `aoe` row (like L1's Watering Can). Looks only.
- **The bites and the claws** (Bite, Blood Frenzy, Blood in the Water, Death Roll, Feeding Frenzy, Jurassic Jaw, Love Bite,
  Maul, Claw Sweep): their callers pass `vcQuiet: true` to `_sigJawsBite3D` / `_sigClawCombo3D`: no rune circle under a bite
  (a bite is not rune magic), no screen flash, no speed burst. The jaws, the ring in the spell's colour, the blood flecks,
  the rakes and the shake stay. Rush lines only with `vcLines` (the two ultimates: Jurassic Jaw, Blood Frenzy's last bite).
  B8b added `plain` to the same two helpers the same hour (the same thing, not switchable): both are kept, `_vcQ` reads either.
- **White floor rings in the spell's colour** (`_b8Tint` sets the layer's `vcTint`): Quake + Spike the Ball
  (`raceQuake_impact_center`, tan), Fee Fi Fo Fum, Tremor Stomp + Timber Stomp, Boulder Hurl, Big Kick (it was pale cream),
  Walls of Camelot (its floor ring, the shields' steel blue). **Brutal Slam** wore the Quake's white ring: it has its own
  copy now (`b8BrutalSlam_center`, arterial red; `_b8Centre`).
- **Near-white hit flashes in the spell's colour** (the flash is kept, recoloured): Curb Stomp, Open Vein, Interrogation
  (blows one and three), Diamond Lance (pure white -> the crystal's blue), Indomitable Will (its ring + three flashes were
  cream-gold: THE BLOOD BUFFS had missed them; its column's core was near-white pink, now `0xff7a88`).
- **Colossal Crush**: the dome's white-hot core takes a warm sand colour. **Stone Drop**: its pale ring is stone dust.
- **Cave-In**: it got battle.js' generic area detonation (a violet ring + orb round the cave-in; `playAoeRing`, see L1 "the
  three fixes"). It carries an empty `aoe` recipe (`b8Quiet_aoe`) so the cave-in is its look. Seen gone in the frames.
- **Needed nothing** (57): Arterial Spray, Bat Swarm, Devil's Due, Devour Mankind, Draining Embrace, Eaten Alive,
  Exsanguinate, Feast, Ghoul's Supper, Giant's Hand, Gnash, Gore Charge, Grave Grip, Hemorrhage, Last Dance, Life Drain,
  Life Sap, Lifetap, Rotting Claw, Soul Harvest (its pale wisps are the souls), Symbiotic Drain, Tendril Snare, Wear Your
  Skin, Adrenaline Rush, Blood Ritual, Let It Out, Underdog Spirit, Bishop, Calcify, Clay Crush, Clay Grip, Earthen Grasp,
  Erupt, Fissure, Ground Slam, King, Knight, Pawn, Petrify, Piledriver (the white is the ring's canvas and ropes), Pocket
  Sand, Pyramid Protocol, Queen, Quicksand, Rampart (both), Rockslide, Rook, Sandstone Tomb, Sasquatch Smash, Shardstorm,
  Spike Trap, Stone Throw, Stonefall, Tail Sweep, Underfoot, Baphomet's Rite. The blood sigil under the Blood Magic casts
  stays (it is rune magic).
- **For the cleanup thread:** Sasquatch Smash's flashbulb (`_sigScreenFlash('#ffffff')`, "the photo") is a camera flash that
  IS the spell, but `_vcCol` turns any near-white screen flash into the spell's colour, so it pops tan. Not changed here
  (the helper is held): it wants a way to say "this white is the thing itself".
- **Not seen in a frame** (shorter than the harness' frame gap): Diamond Lance's flash, Walls of Camelot's ring, Curb
  Stomp's and Open Vein's flash colour, Colossal Crush's dome, Jurassic Jaw's snap, the Sasquatch flashbulb. Seen: the
  bites + Claw Sweep, the tan rings (Quake, Fee Fi Fo Fum), Brutal Slam, Stone Drop, Indomitable Will, Cave-In.
- No line spell and no single-spell lead of the brief is on this list (they are B8b's and B6-B10's).
- Frames: docs/plans/vfx-cleanup/img/sweep/B8a_part1.jpg. Online: every piece rides `fire()` / the stage beats; nothing on `state`.


## THE VFX SWEEP, B8b, part 2 (2026-11-17, three-vfx-effects.js): the last two + the list is done (82 of 82)
The 54 spells the code trace left alone were shot too, to catch what a trace misses. It caught one thing:
- **Chain Reaction**, **Cluster Rockets** (+ Mortar Salvo, the same recipe): every square's blast drew its own pale shock
  ring (the explosion kit's, `_crExplosion`), nine or more rings in a lattice over the area. The kit took an opt-in knob,
  `noRing: true`; the centre blast keeps its ring, a square's own blast goes up without one. Place Bomb, Missile Barrage
  and the other per-square blasts still draw theirs: for their own sweeps (pass `noRing`, or the recipe's `_crBoom.noRing`).
- **Checked, nothing to change (53):** Bomb Arrow, Cannonball, Combust, Decapitation Strike, Devil's Coal, Dynamite, Fire
  Arrow, Fire for Effect, Flambe, Holy Holy Holy, Hot Pan, Inferno, Live Coal, Lump of Coal, Ruby Spark, Solar Flare,
  Throne of Ashes, Trick or Treat, Usurp, Birch Switch, Bumper Crop, Crop Circle, Entangling Roots, Make Love Not War,
  Overgrowth, Pollinate, Raptorial Strike, Red Weed, Sacrifice, Thornlash, Trunk Throw, Up the Apple Tree, A Thousand
  Stings, Black Smoke, Cadaver Claws, Corrosive Splash, Engulf, Goo Shot, Kiss of Decay, Miasma, Pepper Spray, Poison
  Dart, Poison Seed, Rot, Slime Slash, Spore Cloud, Swamp Gas, Tendril Strike, Tendril Whip, The Swarm, Venom Burst,
  Venom Spit, Vivisection. (The batch is 82 = 29 changed + 53; Cluster Rockets was already one of part 1's 28.)
- **Not seen on a frame:** Sacrifice (two-ally pick), Pollinate (no pollen), Cannibalize (no corpse): the harness cannot
  cast them. Fire for Effect, Extinction Event and Nuclear Option land a round or two later: only the cast was shot.
- None of the 14 old-laser line spells and none of the single-spell leads of the brief are on this list.
- Frames: `docs/plans/vfx-cleanup/img/sweep/B8b_part2_changed.jpg` (the two, after), `B8b_part2_nochange_1..4.jpg`.

## THE VFX SWEEP, B7b, part 1: the wind + sonic leads, the 19 sonic spells, the 19 wind spells (2026-11-17, three-vfx-effects.js)
Thread B7b (list `docs/plans/vfx-cleanup/batches/B7b.txt`: sonic 19, water 36, wind 19; no ice or metal on it, and none of
the 14 old-laser line spells). Everything behind `_vcOn()`. Before / after: `docs/plans/vfx-cleanup/img/sweep/B7b_part1.jpg`.
- **THE WIND LEAD (every wind spell):** `_wdGather` (the swirl + coils round the caster) and `_wdMark` (the gust + swirl on
  the hit) drew in white air over a pale mint glow. They draw in a mid mint now (`_WDC`: air `0x7fe3bd`, glow `0x35b88a`,
  motes `0x9fe8cc`). The family's own looks (the lane gust, the twister, the eye wall, Squall's blade) keep their white
  air: that is the wind itself.
- **THE SONIC LEAD (every sonic spell):** `_snRing` (every ring of the stamp, the cast, the hit, the shout, the lane) was
  an additive pale lavender `0xc4a6ff` that added up to white: a full violet `0x8a55ff` (`_SNC`, `_snWaveC()`); the level
  meter's top cells `0xb08cff` (were `0xf2ecff`). Notes, the ink rim and the clash pink are as they were.
- **The wind + sonic noise sheets** (`_nzWash`, table `_NZ_VC` beside it): at the cleanup's mid tone the bright sheet still
  read white (nine white static squares under Roundhouse Kick, the same on Arrow Volley, Simoom, Host-Fetter). Wind
  `0x22a070`, sonic `0x8e4ae6`. Every hit square still wears its sheet. It is an added sheet on a lit floor, so it is
  still light, but it is mint / violet now, not white.
- **Changed spells (7):**
  - Crowd Surge (`raceSpaceDisco`): the spectrum burst's white-hot core + three lights at 2.6 covered the dance floor in
    white: lights at 1.5, the burst is two rings in the disco's pink + blue, sparkles pink.
  - Requiem: rings a full violet, no screen flash, the column thinner and violet through (its core was near white).
  - Polyphemus Bellow (`sigBellow`): four cream-white rings over the area -> three, in the eye's amber.
  - Resonance Pulse: was a white bloom (pale rings + screen flash + a second ring + a rune under the noise sheet): its
    rings a full blue, no screen flash, no second ring, no rune.
  - Deafening Wail: no screen flash (it hazed the whole screen pale blue); the rings are the scream.
  - Lullaby: no rune circle under a song; the hush rings stay.
  - Valkyrie Spear: the seal circle read as a white disc a square and a half wide under the body for 0.7 s: gone; the
    planted spear, its thin light (a full blue) and one ring off the plant are the seal.
- **Checked, nothing of their own to change (30; the leads above reach all of them):** Emergency Broadcast, Excessive
  Machine, Gibberish, Lure of the Deep, Meow, Mic Drop, Screech, Shiver Down the Spine, Siren Song, Sonic Boom, Stadium
  Show (its flash is the stage lights coming on, already in the spell's pink through `_vcCol`), Stage Dive, The Last
  Trumpet · Arrow Volley, Eye of the Storm, Hail Mary, Heroic Leap, Host-Fetter, Long Bomb, Ride to Valhalla, Roundhouse
  Kick, Simoom, Sky Tackle, Splitting Arrow, Squall, Stoop Dive, Talon Rake, Tornado (white funnel = the wind), Twisted
  Wish, Wing Attack.
- **Could not judge:** Hurricane Party (the harness cannot cast it: its spell row is not found).
- Not seen: any of this from the guest's seat (all of it rides `fire()` / the stage beats, nothing on `state`); frames
  are 450 ms apart, so a piece shorter than that between two frames was not seen.
## THE VFX SWEEP, B9b, part 1: the psychic half (2026-11-17, three-vfx-effects.js; list `docs/plans/vfx-cleanup/batches/B9b.txt` lines 1-51)
Brief: docs/plans/vfx-cleanup/SWEEP_BRIEF.md. The white was traced in the code (each spell's signature + its particle
recipes), then the changed spells were shot before and after. All behind `EW_NO_VFX_CLEANUP`; looks only. The two tables
live in the block "THE VFX SWEEP, B9b" (after THE OWN LOOKS, L5): `_VC_RUNE_NOT_B9B` (read by `_vcRuneOK`: a spell of a
rune school that is not rune magic gets no circle under the caster) and `_B9B_TINT` (a white ring or flash layer of a
spell's own recipe, in the spell's colour, read live). In-place edits carry a "B9b" comment.
**Changed (15):**
- **Ego Death** (`_sigEgoDeath3D`): the imploding and the bursting shell were a white ball over the target and its number
  (opacity 0.85 / 0.9); now the trip's pink `0xff7ae4` at 0.45 / 0.4, so the body and the number show through. No white
  screen flash (its own, and the spectrum burst's: `flashPeak: 0` passed). The spectrum burst's white core is in the
  shared helper `_sigSpectrumBurst3D` and stays.
- **Mind Shatter** (`_sigMindShatter3D`): no pale lilac screen flash, no speed burst; the cage, the shards and the ring stay.
- **Paradox** (`_sigTimeRewind3D`): no pale screen flash; the bursting shell in the clock's blue (was `0xbfefff`). The
  circle stays: it is the clock face.
- **The Oath Broken**: no screen flash on the lance's landing.
- **Missing Time**: no mint screen flash when the beam blinks; no cast rune.
- **Late Fee, Thought Spike, Shush**: their white sparks in the spell's own colour (the stamp's / the side's).
- **Vacuum Collapse**: the point the room falls into is the void's violet (it was a white flare that grew to 1.4 squares).
- **Uncanny Smile**: the ring round the android in its eye red (it was bone white). **Pin Prick**: the pin's glint in lace pink.
- **No cast rune** (psychicHex is a rune school, these are not rune magic): Debunked, Missing Time, Ratio'd, Scrape, Shhh!.
**Checked, nothing to change (36):** Dream Siphon, Eternal Slumber, Every Eye at Once, Existential Dread, Familiar Voice,
Far Sight, Final Exam, Jewelled Toys, Kinetic Hurl, Look Behind You, Mental Static, Migraine, Mind Blank (the blank is the
spell), Nightmare Pulse, Overfit, Probe, Psychosis (its flash is its own purple), Rewind, Telekinetic Slam, The Sermon,
The Whole House Shakes, Things That Go Bump, Tissue Sample, Visible Language, Contact High, Fast Forward, Nordic Accord,
Observer Effect, Psychic Barrier, Pull My String, Sad Backstory, Spirit Guide, Telepathic Link, Deneuralizer (the white
flash IS the spell), Doomscroll, Invisible Box (glass).
- Frames (before on top, after under): `docs/plans/vfx-cleanup/img/sweep/b9b_p1_*.jpg`. Seen: Ego Death, Mind Shatter,
  Paradox (the screen wash gone), Ratio'd / Missing Time / Scrape (no rune). NOT seen on a frame, the change is too
  short or too small for frames 0.45 s apart: the Oath's and Missing Time's screen flash, the three spells' sparks, the
  Vacuum point, the Smile's ring, the pin's glint; Debunked and Shhh! showed no rune in the before frames either.
- Not on this list although the thread's order named them: Jackpot, Shattered Mirror (B9a), Love Ray (B4). Left alone.
- For the cleanup thread (shared helpers, not touched): `_sigSpectrumBurst3D`'s white core; `_sigGasCloud3D` lays a
  `_sigMagicCircle3D` under every gas cloud (Heat Death, Shambling Horde) on squares the noise wash also covers.

## THE VFX SWEEP, B7b, part 2: the 36 water spells; the list is done (2026-11-17, three-vfx-effects.js)
Before / after: `docs/plans/vfx-cleanup/img/sweep/B7b_part2.jpg`. Part 1 = the section above (wind + sonic).
- **The water noise sheet** (`_NZ_VC.water = 0x2a86e0`, beside `_nzWash`): at the cleanup's mid tone it read ice-white over
  the bodies on every water area (Bloom, Whirlpool, Depth Charge, Tail Sweep, Tsunami's lane). A full water blue now;
  every hit square still wears its sheet.
- **Changed spell (1):** Tidal Slam: the geyser was a white-cored column 0.7 squares wide over the caster and its ring
  near white: the column narrower with a water-blue core, the ring a full blue. Its top still blooms pale (two added
  cylinders): it is the foam of the geyser, left.
- **Checked, nothing to change (33):** Abyss Jaws, Bloom, Call of the Deep, Dashed on the Rocks, Depth Charge, Eightfold
  Lash, Enlil's Deluge (the pale flash is the storm cloud's lightning), Fire Hose (white = the jet's foam; the grey disc
  is the truck's parking shadow), Five-Armed Crush, Fluoride Water, Great Flood (see below), Holy Water, Into the Bog,
  Land Ho, Long Neck, Maelstrom, Muck Grab, Nematocyst Net, Pull Them Under, Rescue Tube, Sailor's Lure, Spout, Sting,
  Tail Sweep, Tentacle Lash, Tongue Lash, Tsunami (white = the wave's foam), Tube Feet, Walk the Plank, Water Jet,
  Watering Can, Whirlpool. What is pale on them is water (foam, spray, the crown splash + ripples of `_wvMark`, the
  element's base) or the sheet above.
- **Could not judge (3):** Out of the Loch ("must be above the target"), Poseidon's Wrath ("no enemies are standing in
  water"), Drag Under ("no water close enough"): the audit board has no water / height, the cast never lands.
- **Leads, not closed:**
  - Great Flood: about 0.3 s after the hit a hard-edged WHITE DISC a square wide sits in the middle of the flood for
    about 0.6 s and the flooded squares turn white with it. It is not the spell's recipe (`raceFlood_aura` emptied: still
    there), not the noise sheet (recoloured: still white) and not the ring wave's shape. Not traced further; likely the
    new water squares themselves (the terrain change), outside this file's spell code.
  - Watering Can's "big tan ring" (the brief): not found on a frame every 300 ms. What shows is the caster's own gold
    active ring pulsing, L1's small shower + two small ripples, and the water mark's ripples (`_wvMark` from
    `_stageBurst`, about a square wide, pale blue): that mark on a quiet utility cast is the cleanup thread's call.

## THE VFX SWEEP, B10, part 1: bodies and tech (2026-11-17, three-vfx-effects.js block "THE VFX SWEEP, B10" + marked lines)
List `docs/plans/vfx-cleanup/batches/B10.txt` (112 spells: human, kinetic, grapple, skyfall, rig, tech, alien). All 112 were
traced in the code (each one's recipes, its own look, every near-white literal in them) and shot once at 0.45 s a frame.
All 112 have a look of their own today (`_vcOwn`), so the shared stage burst was already off for every one of them: what
was left is small. Everything is behind `_vcOn()` (`window.EW_NO_VFX_CLEANUP = true` = the old look). Looks only.
- **The recipe layers** (`_B10_LAYERS`: recipe -> [sprite, old tint, new tint | 'skip']; it writes the same `vcTint` /
  `vcOff` layer tags B8a's `_b8Tint` writes, read by the emitter). A near-white hit flash takes the spell's colour, it is
  never removed; a second flash on the same spot is dropped. Hydraulic Punch (steam blue; its second, pure white flash
  off; Tail Whip shares the recipe), Grapple Arm (steel blue), Place Bomb (every square's flash + the ring in the blast's
  orange, they drew cream; the middle's second flash off), Executive Order (the seal's gold), Saw in Half (spark gold),
  Feral Dive (leaf green flash + ring), Drive-By (muzzle yellow), Stampede (dust amber: the hit, the six streaks, the
  ring), Chivalry (the shield's blue), Spring Snare (steel), Stuffed Double (straw), Predator Drop (a vampire's rake is
  blood red; it was pale green).
- **Divine Swoop** (`_spell3DGeometry.raceDivineSwoop`): the pale speed burst and the screen flash are off; the silver cut
  (a shade deeper) and its ring are the swoop.
- **Meteor**: no pale speed burst and no screen flash on the landing; the rock, the fire, the ring and the circle stay
  (the circle is the Black Mage's own cast and the mark of where it lands).
- **Nebula** (`_sigSupernova3D`, its only spell): the white-out of the board is a short gold blink (0.6 -> 0.2), the shell
  is half as solid so the bodies read through it, the white second ring and the white pillar are star gold.
- **Megazord Blast** (`_CAP_SIGS`): each lance's hot core is its ranger's colour made light and the lances no longer burn
  out to white (gain 1.8 -> 0.95), the charge is red, the blast light gold, the white screen flash off.
- **Checked, nothing to change (95):** every other spell on the list. Their whites are the thing itself (paper, a contract,
  a library card, chalk, snow, ice, a pie's cream, a referee's lines, feathers, steam, a lure's bulb, a saw blade) or go
  through `_vcCol` already (Flat Earth's, Gator Toss's and Timeout's rings).
- **Ice Slide (the brief's lead):** the flat white slab in the frames is the ICE TERRAIN the spell leaves
  (`leaveTerrain: 'ice'`, three-renderer.js), not a VFX; L3's strip lies on it for about a second. Left alone.
- **Could not judge on frames, code only:** the self-centred dashes and rig casts resolve before the runner's first frame
  (Blitz, Body Check, Bull Rush, Dark Feather, Drive-By, Giant Stride, Lunar Lander, Popemobile, Quickdraw, Ram Charge,
  both Rampages, Ride-By, Shadow Infiltration, Sleigh Dash, Sprint, Stampede, Vault, Fifty Times, Suplex, Horn Toss, the
  traps and deploys). The recoloured flashes last about 0.1 s and are not in a frame either.
- **Seen, not mine (for the threads that hold them):** the METAL noise wash is still white static on every square (Runaway
  Train about 14 discs, Tether Line, Grapple Arm, Electromagnet, Shoulder Through, Quickdraw) and the metal stamp puts a
  giant pale cog under Lasso / Round Up (B7's leads); the WIND wash on Dust Devil (white-mint blobs on every square; sand
  would suit it); the explosion kit's cream ring on every blast (Place Bomb, Mortar Salvo, Artillery Strike, Rocket Fist);
  a white light column on the lifted body at the start of the three sky throws (Dragon Toss, Infernal Hurl, To the Moon)
  and a cream crescent where a leap lands (Abominable Ambush, Grotesque Dive): source not found in this file's spell code
  (three-renderer.js's carry / leap?); Transform's gold halo is the shared buff burst (`_buff_div_burst_center`).
- No line spell of the brief's list is on B10 (Piercing Arrow, Bullet Pass, Shockwave Clap and Ki Charge are on B3's list).
- Frames: docs/plans/vfx-cleanup/img/sweep/b10_p1_*.jpg. Online: every piece rides `fire()` / the stage beats; nothing on `state`.

## THE VFX SWEEP, B9b, part 2: the unholy half + the list is done (2026-11-17, three-vfx-effects.js; `batches/B9b.txt` lines 52-108)
Same method and the same two tables as part 1 (block "THE VFX SWEEP, B9b"). All behind `EW_NO_VFX_CLEANUP`; looks only.
**Changed (28):**
- **No cast rune** (`_VC_RUNE_NOT_B9B`; unholy is a rune school, these are a body, a bite, a breath, a kiss, a thrown
  thing, a song, a flock): Absorb, Bone Barrage, Broken Halo, Carrion Feast, Crow Storm, Death Rattle, Dragonfear, Embalm,
  Last Kiss, Sleep Paralysis, Soul Suck, Stolen Vitality, Rigormortis, Dark Lullaby, Heat Death.
  **The rune stays** (rune magic): Ammit Devours, Weigh the Heart, Curse of the Tomb (the Egyptian rites), Cataclysm
  Decree, Infernal Decree, Dark Dominion, Consuming Dark, Family Curse, Needle Work, Voodoo, Soul Bind, Shadow Crush, The Reaping.
- **The cream-white floor ring in the spell's colour** (`_B9B_TINT`; an untinted `shockwave` / `halo-ring` layer of the
  spell's own recipe): Bone Barrage (violet), Dark Dominion (violet), Demonic Roar (its red), Labyrinth Roar (its amber,
  + Demonic Roar's ring it borrows), Dread Aura, Shadow Crush, Infernal Decree + Cataclysm Decree (fire orange), Carrion Feast.
- **A white / pale flash in the spell's colour:** Shadow Step (a square-sized pure white flash, now shadow violet),
  Family Curse (three pale-blue flashes, now the curse's violet), Soul Bind + Voodoo (bone white, now the ink's gold;
  the recipe `raceContract_impact` is shared with Contract on B9a's list, which gets the same gold).
- **No pale screen flash:** Danse Macabre (the bell's toll), Zombie Rush.
**Checked, nothing to change (29):** Ammit Devours, Bone Toss, Car Toss, Clone Jutsu, Consuming Dark, Corner of Your Eye,
Curse of the Tomb, Demonic Claw, Evil Eye, Fear, Frenzy, Grab, Grave Whisper, KNEEL, Linen Bind (linen), Marrowstorm
(bone), Needle Work, No Mercy, Out of the Dark, Rend, Scare Off, Shambling Horde, Skull Crack (bone), Skyscraper Toss,
Terror Pounce, The Reaping, Tithe, Treeline Scream, Weigh the Heart. Their white helper calls (the jaws', the claw
combo's and the sonic boom's speed burst and third cut) are already drawn in the spell's colour by `_vcCol` (B1).
- Frames (before on top, after under): `docs/plans/vfx-cleanup/img/sweep/b9b_p2_*.jpg`. Seen: the rune gone on Broken
  Halo, Carrion Feast, Dragonfear, Embalm, Sleep Paralysis, Soul Suck, Stolen Vitality; the roars' rings red / amber.
  NOT seen on a frame (0.45 s apart misses them, or the before frame had no rune at that tick either): the other eight
  runes, the other rings, the four flashes, the two screen flashes. Those rest on the code trace.
- B9b is done: 108 of 108 (43 changed, 65 nothing). Open for the cleanup thread: see part 1's last line.

## THE VFX SWEEP, B10, part 2: the last check: basic attacks, items, combos (2026-11-17, battle.js)
Not in any table; one of each was fired by hand on the audit board (`doAttack`, `doItem` healPotion, `doComboAttack`
Combined Arms) and shot every 0.12 s.
- **Basic attack (melee):** the action shot, THE HIT BLINK, the number, blood. No ring, no flash, no speed burst. Its hit
  spark is the `hit04` sprite sheet (three-anim). Nothing to change. A RANGED basic attack was not shot (its round is the
  tracer kit, `fireBoltDirect`).
- **Item (Heal Potion):** a thin green ring + the number (`_itemHealPotion_burst`, the heal palette). Nothing to change.
  The Mana Potion's recipe is the same shape in blue (code only). Thrown items (grenade, bane) were not shot.
- **Combo (Combined Arms):** the slash combo + two cream sonic rings + a `#fff2cc` flash of the whole screen. The combo
  finishers (`_COMBO_IMPACT_FX`, 16 screen flashes) are mostly in the combo's own colour; the three near-white ones
  (Combined Arms `#fff2cc`, Celestial Chorus `#e8dcff`, Purifying Pulse `#ffffff`) are off while the cleanup is on
  (`_vcComboFlash`; `EW_NO_VFX_CLEANUP = true` = as before). The guest runs the same table through the `combo-cine`
  relay, so both seats match. NOT seen: the flash is 0.22 s and fell between frames before and after.
- **Reported, not changed:** the other 13 combo flashes are coloured but still screen-wide at 0.30-0.35 (mondo's call:
  a combo is a finisher); four combo pillars have a white core (`coreColor: 0xffffff`), Purifying Pulse's ring is pure
  white (a purify light: the thing itself?); the KILL finisher of an action shot (`_actionCamKillFlare`) flashes the
  whole screen white at 0.5 with a ring, by design ("the full JRPG treatment"); the Entropy Strike presentations
  (battle.js 19000-24800) draw white-cored pillars on every charge.
- Frames: docs/plans/vfx-cleanup/img/sweep/b10_p2_attack_item_combo.jpg (in it the caster is a black card: the harness
  board's raider sprite did not load; not a game fault I traced).
- **B10 is done:** 112 spells traced, 17 changed, 95 no change; list of what belongs to other threads in part 1.

## THE VFX SWEEP, B9a, part 1: anomaly + arcane, and the three leads (2026-11-17, three-vfx-effects.js; list `docs/plans/vfx-cleanup/batches/B9a.txt`)
Thread B9a, 109 spells (arcane, hex, anomaly, mind, half the psychic), in four parts. All behind `EW_NO_VFX_CLEANUP`; looks only, nothing on
`state`, every piece rides `fire()` / the stage beats. Edits sit where each spell is written (grep "THE VFX SWEEP B9a"). Method: a static
trace of every spell's own code for white (its signature, the helpers it calls, its recipes), a capture of all 109 before, then the changed
ones again after. The capture frames are 0.45 s apart, so a hit that is over in 0.2 s is judged from the code, not from a frame.
- **THE CAST RUNE, spell by spell** (`_VC_SPELL_NO_RUNE`, read by `_vcRuneOK`; one hook line beside B9b's `_VC_RUNE_NOT_B9B`): B1 kept the
  purple circle under the caster for every spell of a rune school. Inside those schools a spell that is not rune magic now draws none.
  Arcane, off: Cocoon (silk), Dead Man's Hand (cards), Hall of Mirrors, Mirror Shard, Seven Years, Shattered Mirror, Prism Mirror (glass),
  Jackpot (a slot machine), Kneel (the winged disk is its mark), Strange Loop, Web Shoot. **Kept (rune magic):** Annihilation, Arcane Sigil,
  Crystal Ball, Hocus Pocus. The thin ring that still closes round a caster is the charge, not the rune.
- **The lead, Jackpot + Shattered Mirror (the glass orb + the wide ring 0.45 s after the hit): FOUND.** It is `aoe()`, the FALLBACK
  detonation battle.js fires for an area spell that has no `aoe` recipe and no A-F geometry (battle.js `_vfxAoe` path): eight white
  flashes, 70 sparks, a ring, a shockwave, `_sigMagicOrb3D` and a 2.2-square `_sigShockRing3D`. An L-thread look sits in `_GO_SIG`, which
  that path does not know, so both drew. `aoe()` now returns for a spell with a look of its own (`_vcOwn`). The same fix reaches
  Eyewitness and Hypnotic Pulse (same path) and any other batch's area spell in that state. Each of these looks flashes its own squares.
- **The lead, Love Ray's purple circle under the shooter:** it was the cast rune (psychicHex is a rune school; `_afLoveRay3D` is not in
  the gun tables B4 reads). Love Ray is in `_VC_SPELL_NO_RUNE`; its laser core is the ray's pink, not white.
- **The target telegraph** (`_stageWindup`): the glass orb that implodes on the victim before a heavy / ultimate magic hit no longer
  draws for a spell with a look of its own (B1's rule for the burst's orb, one condition added to `_teleOrbOK`); the closing ring stays.
  Seen on Annihilation, Hocus Pocus, Death Gaze. It reaches every batch's own-look heavy magic spell.
- **Kneel** (`_afKneel3D`): the three pressing rings are gold (`0xd89a2a`, the comment always said gold) at 0.42, they were lilac at 0.7 and
  drew near-white over the 3 x 3.
- **Reality Pulse**: the rainbow burst (`_sigSpectrumBurst3D`: seven stacked rings, a white core, a white screen flash) drew as one white
  disc over the three bodies; it is off for this spell, a second violet ring takes its beat; the eye, the glass and the light are the spell.
- **Borrowed Claw**: `plain` (B8b's option on `_sigClawCombo3D`): the claws + their marks, no screen flash, speed burst, end ring, rush lines.
- **Hall of Mirrors**: no pale ring over the area when the mirrors break (the shards are the hit). **Strange Loop**: the ribbon's core violet.
- **Checked, nothing to change (17):** Chest Pound, Cocktail Hour (its ice is ice), Death Gaze, Eyewitness (the bulb is a bulb), Flying Kick,
  Harbinger, Leapfrog, Prophecy of Disaster, Sucker Punch, Annihilation, Arcane Sigil, Crystal Ball, Dead Man's Hand, Hocus Pocus, Mirror
  Shard, Seven Years, Prism Mirror (the last four beyond the rune / the telegraph above). **Not mine to change:** Iai Draw and Ronin's Wake
  (the Samurai Slug's VFX are held by the polish thread, claims.md; Iai Draw's hit flash is pure white `0xffffff` in `nrIaiDraw_impact`).
- **Seen, left for the cleanup thread:** the support burst's pale ring on a hex victim; Arcane Sigil's cross reads pale lilac (it is the sigil);
  Love Ray shows a very wide pale arc across the screen about 1.2 s in (not traced).
- **Not seen:** Prism Mirror's fold, Mirror Shard's and Borrowed Claw's hit frames (too fast for the frames), an enemy's cast, online.
- Frames (before left, after right): docs/plans/vfx-cleanup/img/sweep/B9a_part1_hits.jpg, B9a_part1_runes.jpg, B9a_part1_loveRay.jpg (after only).

## THE VFX SWEEP, B9a, part 2: hex, the first 30 (2026-11-17, three-vfx-effects.js; Anchor ... Memory Leak in `batches/B9a.txt`)
Same method and switch as part 1. A hex draws no noise wash and its stage beat is the support burst, so nearly all the generic layer on
these was ONE thing: the purple cast rune under the caster, on a referee's card and a tailpipe alike.
- **The cast rune off (`_VC_SPELL_NO_RUNE`, 26):** Anchor, Blue Screen, Call Out, Campaign Promise, Card, Charm, Cold Spot, Constrict,
  Designate Target, Discordance, Eagle Eye, Exhaust Cloud, Filibuster, Flower in the Barrel, Freeze! Police!, Go Viral, Gravity Crush,
  Haunt, Hogtie, Implant, Ink Cloud, Iron Grip, Lamp Smoke, Low Gravity, Mean Mug, Memory Leak. **Kept (rune magic): Contract** (a demon's
  contract), **Forsaken, Hex of Agony** (its candles, circle and skull are the rite), **Mark of the Beast**.
- **Call Out** (`provoke`): no screen flash (`flashPeak: 0` passed to `_sigSonicBoom3D`); the shout is its orange jagged rings.
- **Discordance**: its two rune circles on the victim are off (a sour chord is not rune magic); the jagged pink rings and the broken notes
  are the spell. No screen flash.
- **Cold Spot**: the rune circle on the zone's own squares is off, and the pool under the fog (`noPool`, B8b's option); the fog is cold
  blue (`0x6fb4d8` / core `0x8fc4e6`), its core was near-white `0xdff4ff`.
- **Ink Cloud**: `noPool` (no circle of light under ink).
- **Checked beyond the rune, nothing to change:** every one of the 30. What is pale in them is the thing: the referee's card, Freeze!
  Police!'s searchlights and red / blue lamps, Flower in the Barrel's petals, Implant's chip, the exhaust.
- **Seen, not mine:** the pale squares over an area during the windup are the aim tiles (the tile glow), not a spell layer.
- **Not seen:** Campaign Promise, Mean Mug and Constrict have no look of their own (the support burst only); an enemy's cast; online.
- Frames (before left, after right): docs/plans/vfx-cleanup/img/sweep/B9a_part2_a.jpg, B9a_part2_b.jpg.

## THE VFX SWEEP, B9a, part 3: hex, the other 31 (2026-11-17, three-vfx-effects.js; Mirror Splinter ... Wither Starlight in `batches/B9a.txt`)
Same method and switch as parts 1 and 2.
- **The cast rune off (`_VC_SPELL_NO_RUNE`, 27):** Mirror Splinter, Misdirection, Naughty List, Outbreak, Pick a Card, Pixie Prank,
  Predictive Model, Red Eyes, Selfie Flash, Short Sell, Showdown, Smoke Screen, Spiked Martini, Spotlight, Stacked Deck, Stasis Beam,
  Steal from the Rich, Stutter, Surveillance, System Analysis, The Hat Man, The Kool-Aid, Throw Down the Gauntlet, Vow of Silence,
  Wanted Poster, White Christmas, Wither Starlight. **Kept (rune magic): Mummify** (Anubis' rite), **Polymorph, Spellsteal** (the
  wizard's), **Star Crossed** (the fortune teller's tarot; its own circle under the card stays too).
- **Star Crossed** (`_sigTarotReversed3D`): no screen flash when the card turns over.
- **Checked beyond the rune, nothing to change:** all 31. What is pale in them is the thing itself: Selfie Flash (the flash IS the
  spell), Spotlight (a spotlight), Mummify's linen, Pick a Card's cards, Wanted Poster's paper, Spiked Martini's glass, Mirror Splinter's
  glass, Smoke Screen's smoke, Naughty List's scroll.
- **Seen, not mine:** Stasis Beam's beam is a near-white dotted line from battle.js's spiral projectile (the f4 look calls it "gold-white",
  the Nordic's light); it is not in three-vfx-effects.js and was left.
- **Not seen:** Predictive Model's after frames (the run caught the boot screen; its only change is the rune table row); Misdirection,
  Stacked Deck, Stutter, Surveillance have no look of their own (the support burst only); an enemy's cast; online.
- Frames (before left, after right): docs/plans/vfx-cleanup/img/sweep/B9a_part3_a.jpg, B9a_part3_b.jpg.

## THE VFX SWEEP, B9a, part 4: mind + psychic, and the list is done (2026-11-17, three-vfx-effects.js; the last 20 of `batches/B9a.txt`)
Same method and switch. Neither school is a rune school, so no cast rune was in play here; the white was inside the looks.
- **Bad Trip** (`_sigBadTrip3D`): no pink screen flash (0.24); the skulls, the neon grid and the kaleidoscope are the trip.
- **Call the Ancestors**: no pale screen flash (0.3) when the elders strike; the ring in spirit blue `0x5fc4e8` (was `0xbfeaff`). The
  elders stay pale: they are ghosts.
- **Ascension Day**: the light is the spell and stays; only its core is warm `0xffe2a0`, not pure white.
- **Air Mail**: the landing keeps its dust ring; the 1.4-square pale ring over it is off.
- **Shatter the Lattice**: its ring in the lattice's violet `0x8a5cf0` (was pale lilac `0xe0c8ff`).
- **Hypnotic Pulse**: the fallback detonation no longer fires under its spiral (part 1's `aoe()` fix; it has an `impact` row but no `aoe` row).
- **Aneurysm, Boo, Crushing Will, Devour the Dream**: no imploding telegraph orb before the hit (part 1's change), nothing else.
- **Checked, nothing to change (10):** Cosmic Sight, Omni-Vision (the eye's sigil under the seer is the scan itself), Pulse Lattice,
  Rangefinder, Trick Room (the checkered room), Tune Frequency, Amethyst Lull, Counting Sheep, Cut the Cord (the cord is silver), Dosed.
- **Seen, left (the psychic element pass is not a sweep's to touch):** a pink clock-like sigil lies on the hit squares of Counting Sheep and
  Ascension Day, under the psychic noise wash: the rune-under-the-wash clash mondo named, for the cleanup thread. Ascension Day's column is
  one square wide and covers the three bodies for about a second; left because the light is the spell: his call.
- **Could not judge:** Shatter the Lattice, Pulse Lattice and Tune Frequency did not cast on the audit board (no lattice up), so the
  Shatter ring's new colour is from the code only. Rangefinder and Prism Mirror cast on a tile click, before the first frame.
- **THE LIST IS DONE: 109 of 109** (parts 1-4) + the Love Ray lead. For the cleanup thread, the three one-line changes in shared code are
  listed in claims.md (the B9a row) and in part 1 above.
- Frames (before left, after right): docs/plans/vfx-cleanup/img/sweep/B9a_part4.jpg.


## COLOUR-TRUE: a thing handed a colour draws in that colour (2026-11-17, three-vfx-effects.js)
mondo: "why are things white when they are given a color. That is not right. Fix it." (the sweeps had reported the light
pillar, the sacred rings and the support rings as white whatever colour they were handed).
- **Why:** `_SIG_ENERGY_FS` / `_SIG_ORB_FS` draw `mix(uColor, uHot, n^2.2) * uGain`, and `opts.hot` defaulted to
  `0xffffff` with `gain` 1.6 (`_sigEnergyMat`, `_sigOrbShellMat`); `_sigLightPillar3D`'s `coreColor` defaulted to white,
  `_sigSacredRings3D`'s to `0xfff2c8`; additive layers of a pale colour sum to white on each other and on a lit floor;
  `_vcCol` returned white unchanged when the casting spell's palette was pale (heal, mana, aura).
- **`_vcTrueOn()`** = the cleanup is on and the casting spell is not in `_VC_WHITE_OK`. **`_vcTrue(col, sMin)`** = the
  colour at no less than `sMin` saturation, value capped 92 %. **`_vcHot(col, k)`** = its own lighter tone.
- `_sigEnergyMat`: colour `_vcTrue(.., 0.72)`, `hot` = `_vcHot(colour, 0.2)` when not given or near-white, gain capped
  1.25. `_sigOrbShellMat`: the same at 0.6 / 0.25.
- `_sigLightPillar3D`: colour toned, the core = `_vcHot` and NORMAL blending (`_vcCore`).
- `_sigSacredRings3D`: the rings and the core NORMAL blending in the toned colour.
- `_sigShockRing3D`: its colour `_vcTrue(.., 0.62)`.
- `_fireAuraMapped`'s sprite column (`pillarSprite`): untinted = the casting spell's colour.
- `_vcCol`: a pale palette is toned, not skipped.
- Off with the rest: `EW_NO_VFX_CLEANUP`. Seen before / after: docs/plans/vfx-cleanup/img/colour_true_*.jpg.
- Not done: `_capRing` (Hallelujah's first beat still reads pale), `_sigSpectrumBurst3D`'s white core (a spectrum is
  white light: left), `_sigMat` itself (it also carries textured props, where white means "the texture as it is").


## THE VFX CLEANUP, leftovers (2026-11-18, three-vfx-effects.js)
- **No double draw.** `sv-run.js` records console errors in `pageErrs` AND `SA.errs` and prints both, so a debug line per
  call shows twice with identical timestamps. `_fireBeamMapped`, `_stageWindup` and `_stageBurst` run once per cast.
- **`_VC_PORTAL`, B5 part 2:** `teleport: { mover: true }` (windup: the portal opens at the unit `state._teleportingUnitId`
  names, else the caster's square), and three `at: 'target'` rows (one portal at `p.tx, p.ty` on the burst beat, 700 ms):
  raceSummonCreation, raceRaiseDead (`flat`, violet / green), raceDimensionalWeb. Seen fired by hand
  (docs/plans/vfx-cleanup/img/b5_portals_part2_and_hallelujah.jpg); not seen in a real cast.
- **`_sigLightPillar3D`** with the cleanup on: `O_OUT` 0.36, `O_AURA` 0.13 (were 0.55 / 0.22).


## THE WHITE FALLBACK: undefined sprite names + the support palettes (2026-11-18, three-vfx.js + three-vfx-effects.js)
- three-vfx.js `_spriteColor(key)` returns `{ r: 1, g: 1, b: 1, blend: 'add' }` for a name missing from `_spriteMap`.
  A headless pass over every recipe (layers, `pillarSprite`, the bolt parts) found: `buff-aura` (41, all as
  `pillarSprite`), `spark` (12), `star` (2), `sparkle` (51), + `blood-glob` and `wave-anim`, which have their own code
  paths. Defined now: `buff-aura` `1.00 / 0.80 / 0.36`, `spark` `1.00 / 0.84 / 0.42`, `star` `1.00 / 0.90 / 0.55`.
  `sparkle` left white (a glint). To re-run the check: load three-vfx-effects.js in a vm (tools/audit.js shows how) and
  compare every sprite name against the keys of `_spriteMap`.
- `_vcPal`: a support palette is toned as well (ring 0.5, flash 0.38, line 0.35 saturation floors); it was returned as is.
- Seen: Heal, Overclock, Protect, Hallelujah (docs/plans/vfx-cleanup/img/white_fallback_after.jpg).


## COLOUR-TRUE, the last white default cores (2026-11-18, three-vfx-effects.js)
A scan for `core / hot ... : 0xffffff` defaults in shared helpers found ten. Eight were already covered (`_sigEnergyMat`,
`_sigOrbShellMat`, `_sigLightPillar3D`, and `_capShell` / `_capLance` / `_capColumn` / `_finShaftMat` /
`_spawnLaserBeam3D`, which hand their white to those). The other two now take their own colour's hot tone with the
cleanup on: `_sigSpiralBeam3D`'s `coreColor`, `_f4Beam`'s `core`. Seen: Blue Beam (its hologram is pale blue by design).
Stasis Beam's shot still reads white: it is the old ice bolt recipe (`_bolt_ice`), not these helpers; left.



## THE VFX CLEANUP, B11: the final pass in real play (2026-11-18, three-vfx-effects.js + online.js + the capture runner)
The plan's last batch: look at the whole cleanup in real play and from the guest's seat, see what the capture harness never
showed, close the open single items. Everything behind `_vcOn()` (`window.EW_NO_VFX_CLEANUP`). The switch and the old paths
are NOT deleted: mondo's call. Pictures: `docs/plans/vfx-cleanup/img/b11/`.

**How it was looked at**
- Two real VS-CPU matches as Player 1 (the menus, a real CPU, 9 rounds each, 0 page errors): the first with the party the
  game dealt, the second with both sides holding the beam / portal / turret / Take Aim spells so the CPU cast them too
  (Railgun, Orichalcum Ray, Entropic Beam, Consuming Dark, Nightmare Pulse, Hypnotic Pulse, Luminous Shield, two turrets).
  A real match on the cloud's software GPU draws about one frame a second: good for "is anything broken or white", too
  slow to judge a 0.4 s effect.
- So every detail was judged on the capture harness at a frame every 100 ms of game time: `sv-run.js --fine [--fineMs
  4000]` (new) for a list, and `sv-ctl.js`'s new `/fine?dir=&n=&step=` for one cast on a board set up by hand.
- Online: two seats (host + guest, a friendly room), 19 casts from both sides, every public `ThreeVFXEffects` call
  logged on both pages and compared, plus paired pictures.

**Fixed**
- **Stasis Beam was still WHITE in a real cast.** Not the ice bolt: battle.js draws its lance with `sigSpiralBeam3D`, whose
  core, glow, two strands and three rings were all additive in pale gold and summed to white. With the cleanup on the
  colour gets its hue (`_vcTrue 0.68`), the core / strands / rings are normal-blended, the glow is lower, the charge blink is
  tinted. Seen: gold.
- **Stasis Beam's lance did not exist for the guest**: battle.js calls `sigSpiralBeam3D` directly and it was not on
  online.js's sibling relay list (`_VFXX_ANCHORS`). Added. Seen in the two-seat log: one call on each seat.
- **Teleport's portals (the known risk, confirmed).** The leaving portal read `state._teleportingUnitId` on the windup beat:
  host `'1-1'`, guest `null` (both seats logged), so the guest's opened under the caster. Also the FIRST pick fires a windup,
  which opened a portal under the caster while the player was still choosing. A `mover` row now draws nothing on the stage
  beats; `_vcPortalMove` opens both portals from the relayed `'teleport'` beat, which names both squares
  (`fromX, fromY, toX, toY`). No state is read.
- **A teleport's arriving portal came 1.2 s late** (timed: `windup` + `teleport` at 0, `burst` at 1.22 s; the unit is out at
  once). `_vcPortalArrive` opens it on the `'teleport'` beat; the hit beat then draws none (a cast with no `'teleport'`
  beat keeps the hit beat's). Seen: Shadow Step, both ends from 0.3 s.
- **A summon's / rift's portal came after the thing** (`at: 'target'` rows: Summon Creation's hit beat is 1.6 s after the
  cast). It opens on the windup beat at the target square, for the hold. Seen: Summon Creation, Dimensional Web.
- **The old blue teleport ring under a kit portal** (`_spawnPortalRing3D`: two additive blue rings that read white on a
  pale floor, seen on Mount Olympus online) is not drawn at either end for a `_VC_PORTAL` spell.
- **The rune under the psychic noise wash** (Ascension Day, Counting Sheep, Nightmare Pulse, Eternal Slumber): `_psAoeOn`
  no longer lays the mind sigil on a psychic DAMAGE area (those squares get the wash). A stun-only or support area
  (Hypnotic Pulse) keeps it.

**Seen working, nothing to change**
- Real match: Dragon Slash, Railgun (both sides), Ki Wave, Judgment, Divine Smite, Hallelujah, Sword Beam, Ki Volley,
  Shadow Step, Take Aim, Baleful Gaze, Psychic Beam, Plasma Cannon, Consuming Dark, Nightmare Pulse, turrets on both sides.
  No white stage burst, no white pillar, no rune under a heal.
- COLOUR-TRUE: Judgment, Divine Smite, Hallelujah read gold / cream, not white and not oversaturated; Ascension Day's
  column is warm cream.
- The beam kit in real casts: Railgun (teal), Ki Wave (gold), Psychic Beam (pink): charge, lance, ring.
- The sight lasers: a turret's own (cyan, and its lock sweep), the enemy colour (red-pink; a turret whose owner was flipped
  on the test board), Take Aim's. Online: P1's Take Aim is cyan on the host and red-pink on the guest, and the reverse.
- The clash: the knot draws at a shielded body, at a prism on the line and at the wall case. In its real colours it is
  small and hard to tell from Railgun's own impact ring at match distance.
- The four "possibly too busy" spells: Consuming Dark and Hypnotic Pulse are clean. Nightmare Pulse is its spikes + the
  wash. Eternal Slumber is the heaviest: purple puffs on all 25 squares for about a second over the bodies; the numbers
  stay readable. Its own colour, not generic: left, mondo's call.

**The spells nobody could cast before, now cast and looked at** (board set up by hand in the `pre` hook)
- Cannibalize (a corpse: `applyDamageToUnit(E[0], 99999)`), Sacrifice (both picks: two `doSpell` calls), Pollinate
  (`c.pollen = 3` + a seed pushed into `state.plantedSeeds`), Hurricane Party (the round stepped until
  `_floridaHeadline(c)` is its headline), Pulse Lattice / Tune Frequency / Shatter the Lattice (three prisms pushed into
  `state.mirrors`, two of them in a column through the enemies), Out of the Loch (the caster's square raised 2), Poseidon's
  Wrath (`setTerrainAt(enemy, 'water')`), Dragon Toss / Infernal Hurl / To the Moon (the grab, 1.8 s, then the drop square),
  Horn Toss (the body, then the direction square), Raise the Dead (a corpse). None draws generic white. Pulse Lattice's
  own grid (pale lilac squares, 3.7 squares wide) lands about a second after the hit.

**Left on purpose (mondo's call)**
- Ki Charge: a gold ring on the floor for about 0.4 s and a pale cream glow on the caster's square under it. Gold reads as
  ki; not removed.
- `sparkle` (51 recipes) is still an undefined sprite name and draws white. Nothing in the two matches or the captures
  made it stand out; left.
- Eternal Slumber's puffs (above). Pulse Lattice's grid timing.

**Host vs guest**
- Every relayed beat arrived with the same parameters on both seats for all 19 casts (Railgun, Ki Wave, Psychic Beam at a
  shield, Teleport from both sides, Shadow Step from both sides, Summon Creation, turrets from both sides, Take Aim from
  both sides, Divine Smite, Hallelujah, Blade Waltz, Sword Beam, Ki Volley, Stun Ray).
- Differences found: Teleport's leaving portal (fixed), Stasis Beam's lance (fixed). By the code, battle.js still calls
  other signatures directly that are not on the relay list (`sigLightPillar3D`, `sigCalcify3D`, `sigUFO3D`): not checked
  here, each would be host-only if so.
- The guest's board is mirrored and its fog hides far units: that is by design.

**Could NOT see**
- The fixed Teleport / Shadow Step portals from the guest's seat in a picture: two software-drawn pages give 1-2 frames a
  second, and a portal lives half a second. The fix reads only the relayed beat, and the beat log is the same on both seats.
- The beam visibly stopping at a wall (the test board's raised square did not rebuild the ground mesh).
- An enemy turret's sight in a real match at a readable size (seen on the test board by flipping the turret's owner).
- Ascension Day's sigil BEFORE the fix in this thread's own frames (B9a's sheet shows it; after: none).

**The capture runner**: `--fine` + `/fine` (above); recipes for the hand-set boards are in this section.

## THE WEAPON IN THE SPELL (2026-11-22, sprites.js + battle.js + three-renderer.js + three-vfx-effects.js)
mondo 11-22: "start the threads to incorporate them holding and using their weapons in their spells". Builds on THE WEAPONS IN THE
HANDS (character-models-plan.md 6e: `RACE_CREATOR_LOOK_DEFS[race].hold`). The 20 holders: swordfighter, shogun, knight, king arthur,
gladiator, pirate (blades); sheriff, marksman, gangster, spy, barbarella, men in black, time cop, cowboy (guns); police officer
(nightstick), ninja (star), robinhood (bow), wizard (staff), popstar (mic), scarecrow (sickle). Pass 1, this block:
- THE AUDIT: every active spell of every holder's pool (about 380 rows) run through `classifySpellAnimKind` and read one by one.
  Print it again: `load-data.js` + sprites.js in the same vm, `weaponSpellAnimKind(race, SPELL_BY_ID[id], classifySpellAnimKind(...))`.
- THE BODY (sprites.js `weaponSpellAnimKind`, `EW_WEAPON_STYLE`, `EW_WEAPON_KIND`; battle.js triggerCastAnim + _castClipTravel):
  the cast kind a bare-handed caster would play is turned into the holder's. BY RACE, not by look: the Meshy default model and the
  MPFB look play the same clip, and the host and guest agree (the kind rides `state._castAnimKind` as before). Blades: Sword Beam
  = `slash` (it played the gun quick-draw), Vault = `heavySlash`, Sword Lunge = `dash` (the lunging stab), Shield Bash = `push`
  (the shield shove), boasts / banners / orders / called volleys (Rally Command, Arrow Rain, Artillery Strike, Cannonball, Yo Ho,
  Knights of Round) = `rally` (the blade up, Sword_Shout), arms-folded buffs = `guard` (folded arms put the blade through the chest),
  magic kinds = `slash` / `heavySlash`. Sickle: Thornlash / Vine Whip = `slash`. Bow: every bullet spell = `arrow`. A spell made
  with a named weapon (below) plays that weapon's kind: a gun `ranged`, the nightstick `smash`, the spray can and the
  deneuralizer `lantern` (held out at arm's length), the Synthetic Blade `slash`. NEVER touched: a row's own `animVerb` / `animSlot`
  / `animClip`, and the move kinds (dash, tackle, leaps, thrust, throw, deploy, plant, consume, stealth).
- THE SWITCH (sprites.js `EW_WEAPONS` + `EW_SPELL_WEAPON` + `ewSpellWeaponKey`; three-renderer.js `unitHeldUse` / `unitHeldInfo`):
  mondo on the Time Cop: "his weapon should switch depending ... which spell he uses". A spell names the weapon it is made with
  (Dead Eye / High Noon / Fan the Hammer = revolver; Double Pump / Scatter Shot = shotgun; Long Rifle / Take Aim / Precision Shot /
  Kneecap Shot / Choppa / Railgun = the rifle; Empty the Clip = pistol; Classified Weapon / Stun Ray / Shrink Ray / Heat Ray /
  Disintegrator / Plasma Cannon = the ray gun; Nightstick; Taser + Taser Bolt = `wp_taser`; Pepper Spray = `wp_pepper_spray`;
  Deneuralizer + Neuralyzer = `wp_deneuralizer`; Synthetic Blade = `kt_katana`; `'gun'` = any firearm: the one in the hand, else
  a pistol). When a unit whose def HOLDS a weapon casts it, the renderer hides the def's own weapon and seats the spell's in the
  same closed fist (THE GRIP, the handle frames in `EW_WEAPONS`) for the cast, then puts the own one back (`_heldSwapTick`, one
  small map, no scene read). Fired at cast start from `state._castAnimSpell[unitId]` (NEW, set by triggerCastAnim, rides the
  snapshot: the guest switches too). A unit with no `hold` (every other race, every Meshy default) is untouched: it keeps THE GUN
  IN THE HAND's conjured gun. Kill switch `window.EW_NO_WEAPON_SWITCH`.
- THE SHOT LEAVES THE WEAPON: `unitHeldInfo(uid).tip()` = the world point the held weapon ends at (a gun's muzzle: out along
  `grip.barrel` to the GLB box's end, 72 % up from the handle to the barrel's line; anything else: the far end from the pommel;
  `hold.tip` in GLB coordinates overrides). (1) three-vfx-effects.js `_sigGunRig3D` (every `_SIG_GUN_FOR` spell + the Choppa):
  when the shooter's fist holds that gun the rig builds NO second gun, and its flash, smoke, shells, laser and tracer sit on the
  real muzzle, following the arm through the clip. (2) three-renderer.js `startProjectileTween`: a plain projectile from a unit
  mid-cast / mid-attack with a gun or the staff in its fist starts at the muzzle / the staff's head (`_heldShooterTip`), not the
  square's middle; blades keep the middle (the point swings). (3) the wizard's cast wand (`_HELD_BY_RACE`) is not conjured when
  his look holds the staff. Kill switch `window.EW_NO_HELD_WEAPON_FX`.
- ONE BODY (three-renderer.js, where `_spriteOverride` picks `overrideForms`): the Time Cop's casts set a look override (sheriff /
  cop / future cop bodies). His MPFB look has no such bodies, and an override a creator def did not map dropped him to the FLAT 2D
  SPRITE for the cast. A creator-body def that holds a weapon now keeps its body; the weapon switch is its look switch.
- SEEN (11-22, HEAD 313f750 + this change, the remade looks on, a real VS-CPU board): Time Cop Long Rifle (the rifle in the fist,
  shells and the tracer from its muzzle), Taser, Classified Weapon (the ray gun, the flash at its muzzle); Swordfighter Sword Beam
  (`castSlash` with the katana), Plot Armor (`castGuard`). Proof `/mnt/project-files/weapon-spells/shots/proof_weapon_in_spell.jpg`.
  Not seen: the other 17 holders, the guest's screen, the Meshy default models.
- PROBE: `/mnt/project-files/weapon-spells/scripts/cast.js` (`RACE='time cop' SPELLS=raceQuickDraw,racePoliceTaser node cast.js`:
  a real VS-CPU board, the remade look on, a paused clock stepped through each cast, a close picture every third step).
- PASS 2 (2026-11-22, mondo: "do the next pass"):
  - THE LONG GUN IN BOTH HANDS, TRIED AND DROPPED: MAL5 `Side_Shot` (the library's only rifle clip) is a lunge that fires
    to the body's SIDE (filmed on the Time Cop: the barrel ends ~90 degrees off the target). Slots have no facing offset, so
    it is not wired; the long guns keep the quick-draw (the rifle comes up to the shoulder in it). A real two-hand rifle clip
    = a Meshy pull, or a `turn` on the slot bake. EW_WEAPONS `anim` that starts with `cast` is read as a SLOT
    (weaponSpellAnimKind answers `slot:<slot>/ranged`) for when one exists.
  - THE ARCHER'S OWN BOW (three-vfx-effects.js `_wpnOwnBowAt`): a `bow` race on a look with `ownBow` gets no spectral longbow;
    `_sigBowShot3D` hides its limb / string / glow, nocks the arrow at the bow hand (ThreeRenderer.unitShotOrigin(uid, 'arrow')),
    follows the hand through the draw and looses from there. His aimed shots (Headshot, Precision Shot, Kneecap Shot: gun
    spells for everyone else) are loosed the same way, no conjured rifle (`_fireBoltMapped`).
  - THE THROWN STAR: `_njShuriken3D` starts each star at the hand that holds `wp_shuriken` and hides the held star for 700 ms
    (ThreeRenderer.unitHideHeldFor). A `star` holder who throws something else (a knife, a bomb, a smoke pot: kind throw /
    hurl / pour) has the star out of the hand for the throw (three-renderer.js cast start).
  - THE STAFF, TRIED AND DROPPED: `rally` (Sword_Shout) for the sky spells: the staff is gripped upright, not like a blade,
    so the raise leaves its head pointing 40 degrees DOWN (cast.js `aim` readout). The wizard keeps his casts until the staff
    animations (mondo: "we will do the animations later").
  - THE PROBE (cast.js): `page.clock.install` goes BEFORE page.goto (installed mid-battle it restarts performance.now, the
    battle camera's smoothing gets a negative step and goes NaN: a sky-only picture). No screenshot while the fake clock runs
    free (it times out); a zoom over ~3 looks at the sky: film at the default zoom with DSF=3 + CLIP. Each frame prints `aim` =
    the held weapon's angle off the target (across / up, degrees).
- NOT DONE (next passes): the bespoke gun looks outside `_sigGunRig3D` (Fan the Hammer, Slap Leather, Crossfire, Six-Shooter,
  the Taser's arc, the spray's cloud) still start where they did; no second holds (the Gladiator's net and shield, the Knight's
  shield), so Net Toss still makes its net from nothing; the popstar has no singing-into-the-mic clip; the Shogun's War Fan
  Strike swings the sword arm, not the fan's; no two-hand long-gun clip; the staff casts.

### THE BOW SHOT (2026-11-22, same day, pass 3)
mondo: "robin's hood bow and arrow looks messed up. wasnt there already several meshy animations for shooting a bow?"
- WHAT WAS WRONG (measured bone by bone, `/mnt/project-files/weapon-spells/scripts/bow.js` SCAN): `castArrow` played only
  `Archery_Shot_1`. The Meshy bow set is THREE clips: `_1` (lib 2, 1.07 s) takes an arrow from the quiver and raises the bow,
  `_2` (lib 4, 3.8 s) only holds the aim, `_3` (lib 4, 0.73 s) draws and looses (hands 0.42 -> 0.70 apart at 0.4 s). So the
  archer never drew. And the whole set aims along the body's LEFT (a side-on stance, bow arm yaw 90): the shot left 90
  degrees off the target. The MAL5 clips (`Archery_Shot` 5 s, `Draw_and_Shoot_from_Back` 7.8 s, `Draw_and_Shoot_Left` 5.3 s)
  draw weakly (0.45) and are far too long for a cast.
- TWO NEW SLOT OPTIONS (sprites.js UAL_SLOTS -> `_ualClipRef` -> three-renderer.js `_libBakeClips`), usable by any slot:
  `then: { clip, lib, trim }` (or a list) bakes more clips on the end as ONE clip; `strikeAt` counts on the joined clip from
  the first clip's source start. `turn: degrees` turns the whole body about the up axis in the bake, eased in over the first
  0.3 s and out over the last 0.25 s. (`turn` is also how a sideways rifle clip could be made to face the target.)
- `castArrow` = `_1` trimmed [0.25, 0.95] then `_3`, turn -92, ts 1.8, strikeAt 1.37. KEEP THE STRIKE UNDER ~700 ms: battle.js
  can only start a clip early by the cast's hold (740 ms here); a longer wind-up looses the arrow before the string is back.
- THE ARROW (worn bow only, `ownBow`): three-vfx-effects.js `bowNock(uid, fromMs, toMs)` (exported) lays the real arrow GLB
  from the string hand across the bow hand from the slot's `nockAt` until the strike; three-renderer.js `_bowNockStart`
  starts it at a cast and at a basic attack. `_sigBowShot3D` on a worn bow takes that arrow over and looses at once (no 360 ms
  ghost draw). The arrow is two arms long and half as thick as the model (a thick fantasy shaft).
- NOT DONE: the bow's string is part of the bow's mesh and stays straight at full draw; the Meshy (default) Robin Hood still
  gets the spectral longbow, which draws 360 ms after his own release; in his idle the bow hangs level at the hip.


## THE RAT KING'S LOOKS (2026-11-23, three-vfx-effects.js "THE RAT KING'S LOOKS"; rules in champions-combat.md "THE RAT KING")
Gnaw / Plague Bite = `_sigJawsBite3D` (+ green plague puffs and flies on Plague Bite); Scurry + Carried by the Court = `_ESC_LOOKS`
styles `scurry` (low zig-zag dash) and `court` (carried on a wave of rats); Mischief of Rats = `_PZ_SIGS.ratGrate` (a drain grate
bursts open, rats pour out); `nrRatCrown` (rats spiral up into the crown), `nrRatCrown:fall` (they scatter), `nrLongLiveKing`
(rings out + a grate burst under every bitten enemy). All rats are the R2 prop rat; own cyan, enemy pink-orange. Kill-switch `EW_NO_RAT_VFX`.

## THE MESHY CASTS (2026-11-24, thread "Use Meshy's animation library for spell casts")
mondo: "For the influencer's go viral spell, is there not like a dancing or flirty animation we can use? Didn't we download all of
meshy's animation library? ... utilize that as much possible to give the characters more variety for their spell animations, especially
the last 20 or so units". ANSWER: no, the 11-11 pull took 130 of Meshy's ~680 biped clips and none of the 33 dances.
- THE PULL: 46 more through the Meshy API (`meshy-anim-pull.json` set `spell`; the old rig task had expired, so a new rig + the `calib`
  set again: 168 credits in all, balance 1,325 -> 1,157; action 464 Leap_and_Punch is gone from Meshy). Packed with
  `python3 -I build-mal.py MAL6_Sniper.glb spell_*.glb --rest calib_0.glb MAL1_Sniper.glb Idle_5,Regular_Jump` = **lib 9,
  `Assets/characters/animations/MAL6_Sniper.glb`** (3.3 MB). Clips: FunnyDancing_01/02/03, Gangnam_Groove, Love_You_Pop_Dance,
  Shake_It_Off_Dance, Superlove_Pop_Dance, Boom_Dance, Magic_Genie, Hip_Hop_Dance, ymca_dance, jazz_danc (travels 1.6 m), Dont_You_Dare,
  OMG_Groove, Big_Heart_Gesture, Call_Gesture, Jazz_Hands_inplace, Joyful_Dance_with_Hand_Sway, Happy_Sway_Standing, Breakdance_1990
  (BROKEN: 0.5 s, hips under the floor), Punch_Pose, Relax_arms_then_strike_battle_pose, Head_Hold_in_Pain, 360_Power_Spin_Jump (travels),
  Half_Squat_with_Thumb_Up, Mirror_Viewing, Hop_with_Arms_Raised, Big_Wave_Hello, Phone_Call_Gesture, Talk_Passionately,
  Talk_with_Hands_Open, Stand_Talking_Angry (20 s), Cheer_with_Both_Hands_Up, Motivational_Cheer, Personalized_Gesture, Checkout_Gesture,
  Stand_and_Drink, Talk_with_Left_Hand_Raised, Listening_Gesture, Angry_Ground_Stomp, Step_Forward_and_Push (travels), Standing_Reload,
  Jumping_Head_Scissor_Takedown (travels 5.8 m), Arise (from lying down), Look_Around_Dumbfounded, Kick_a_Soccer_Ball.
  Frame sheets: `node anim-sheets.js <out> --dir=<pull dir> --only=spell --multi` (new `--multi`: a many-clip batch with its mesh);
  project files `meshy-casts/sheets/`.
- THE ROW PICK: `animClip: { name, lib: 9, ts, trim: [from, to], strikeAt }` on a spell row. sprites.js registerSpellAnimClips now
  copies `strikeAt` / `trim` / `pinXZ` / `pinHips` / `turn` onto the synthetic `clip:<name>` slot (before it dropped them, so a row
  clip had no strike frame: the VFX fired at the old launch time). One setting per clip name: the first row naming a clip sets it.
  THE 1400 MS CAP: three-renderer.js _maybeStartModelAnim plays any board cast clip for at most 1.4 s (a cast never holds a turn), so a
  row's window is `(trim[1] - trim[0]) / ts <= ~1.45 s`: trim a ~2 s slice of a long dance and play it at ts 1.3-1.5, strikeAt on its
  biggest pose (the first film played Dont_You_Dare's 3 s window and was cut half way). data.js validator takes lib 0-9.
- BATCH 1 (24 spells, mechanics untouched): Influencer Go Viral = Gangnam_Groove, Sponsored = Talk_with_Hands_Open, Filter = Jazz_Hands,
  Ratio = Dont_You_Dare; Streamer Rage Quit = Angry_Ground_Stomp, Raid = Motivational_Cheer, Donation Goal = Hop_with_Arms_Raised; E-Girl
  Uwu = Big_Heart_Gesture, Gifted Sub = Cheer_with_Both_Hands_Up; V-Tuber Lo-Fi Loop = Happy_Sway_Standing, Collab Stream =
  Love_You_Pop_Dance; Gambler High Roller = FunnyDancing_01; Mechanic Labor Fee = Checkout_Gesture; Trucker Air Horn = Call_Gesture,
  Breaker Breaker = Phone_Call_Gesture; Gladiator Come At Me = Relax_arms_then_strike_battle_pose; Farmer Harvest Moon =
  Joyful_Dance_with_Hand_Sway; Monarch Pendulum = Talk_with_Left_Hand_Raised, Kaleidoscope Wings = Magic_Genie, Trigger Word =
  Personalized_Gesture; Butterfly Girl Eyespots = ymca_dance, Butterfly Effect = Superlove_Pop_Dance; Plastic Surgeon Makeover =
  Talk_Passionately; Cameraman Say Cheese = Big_Wave_Hello; News Anchor Top Story + Prime Time = Talk_Passionately, Exclusive
  Interview + Fake News = Talk_with_Hands_Open; Weatherman Cold Front + Storm Tracker = Checkout_Gesture (presenting his map), Severe
  Weather Warning = Cheer_with_Both_Hands_Up, Storm of the Century = Motivational_Cheer (his thread asked). Grep `THE MESHY CASTS (11-24)` in data.js for every row.
- LEFT ALONE: the parts-built units (Virus, Abomination, Hollow, Cursed TV, Jellyfish UFO: no biped rig) and
  Skinwalker / Nordic (their own threads were active 11-24: batch 2), held-weapon spells (the held weapon stays the cast).
- BATCH 2 (same day, mondo: "Feel free to download any more animations you think would fit"): 35 more clips (105 credits, same rig, the
  pull6 calib reused) -> **lib 10, `MAL7_Sniper.glb`** (a new file: MAL6 is long-cached at its name, so a re-pack would not reach players).
  Clips: Sit_Cross_Legged_on_Floor, Sit_and_Doze_Off, sleep, Kneel_on_One_Knee_and_Stand, Side_jumps_in_horse_stance (travels), Wave_for_Help,
  Rightward_Spin (falls over), Female_Crouch_Pick_Up_Place_Side, Female_Crouch_Pick_Throw_Forward, Pull_Radish, Collect_Object,
  Indoor_Play (travels 3 m), Jump_Rope, Happy_jump_f, Texting_Walk, Walking_with_Phone, Swim_Idle, Kneeling_Reload, Gun_Hold_Left_Turn,
  Forward_Roll_and_Fire, Run_and_Shoot (travels), Bubble_Dance, Cherish_Pop_Dance, Pod_Baby_Groove, You_Groove, Arm_Circle_Shuffle,
  Bass_Beats, Fast_Lightning, Hip_Hop_Dance_2, Step_Hip_Hop_Dance, Angry_To_Tantrum_Sit, Stand_Clap_and_Sit_Down, Lower_Weapon_Look_Raise,
  Torch_Look_Around, Backflip_inplace. Sheets: project files `meshy-casts/sheets2/`.
  18 more rows: Skinwalker Familiar Voice = Wave_for_Help; Mimicry (shared: Skinwalker, Bunny Girl, Mime, Magician) =
  Kneel_on_One_Knee_and_Stand; Nordic Federation Beacon = Collect_Object, Nordic Accord = Formal_Bow (lib 8); Mechanic Jury Rig =
  Collect_Object; Janitor Wet Floor Sign = Female_Crouch_Pick_Up_Place_Side; Monk Meditate = Sit_Cross_Legged_on_Floor; Bear Hibernate =
  Sit_and_Doze_Off; Haunted Doll Play With Me = Happy_jump_f; Gambler Let It Ride = Scheming_Hand_Rub (lib 7); Televangelist Tax Exempt =
  Shrug, Miracle = Victory_Cheer (lib 8), Collection Plate = Checkout_Gesture; Wendigo Frost Howl = Zombie_Scream (lib 8); Florida Man Bath
  Salts = Show_Both_Arm_Muscles (lib 8), Gator Toss = Female_Crouch_Pick_Throw_Forward; Stadium Show (shared: Popstar, Ringmaster, Mime) =
  Pod_Baby_Groove; Hippie Make Love Not War = Arm_Circle_Shuffle. Not on a row yet (free picks): the reloads + gun clips, the other dances,
  Texting/Phone walks, Jump_Rope, Pull_Radish, Torch_Look_Around, Stand_Clap_and_Sit_Down, Angry_To_Tantrum_Sit, Backflip_inplace.
- BATCH 3, THE GUN UNITS (same day, mondo: "sure continue with the gun units"): 6 more clips (18 credits) -> **lib 11, `MAL8_Sniper.glb`**:
  Walk_Forward_While_Shooting_inplace, Walk_Backward_While_Shooting_inplace, Prone_Reload, Forward_Reload_Subtle (travels 3.6 m),
  Rifle_Charge_inplace (0.5 s loop), Gesture_with_Hand_on_Gun (it is SEATED, hips at 0.53: not a standing cast). Sheets: `meshy-casts/sheets3/`.
  7 rows (mechanics unchanged; the MPFB held gun still shows, the gun races' Meshy defaults keep their own): Suppressive Fire (Marksman,
  also Politician) + Empty the Clip (Gangster) = Walk_Forward_While_Shooting; Choppa (Gangster) + Fan the Hammer (Cowboy, Sheriff) =
  Walk_Backward_While_Shooting; Incendiary Rounds (Marksman) + Extended Clips (Gangster) = Standing_Reload (lib 9); Bipod (Marksman) =
  Kneeling_Reload (lib 10). The single-shot gun spells keep castRanged (the trimmed quick draw): it already is a gun shot. Fire for Effect
  stays the phone kind (Mech + General share it).

## THE CLOSE VIEW (2026-11-26, three-camera.js + battle.js + three-renderer.js)
mondo: "i cant zoom in close behind my player like for a normal third person view without the camera getting forced to an
over the top view ... getting snapped to a bird's eye view". Measured in a browser battle (Mount Shasta, Bigfoot beside a pine,
real wheel to 4.5x and a right-drag to pitch 80): the lens stood 3 to 6 squares up at every heading. Four causes, all fixed:
1. **THE CLEAR BOARD craned a close lens to its cap.** Its lift is the blocker's height divided by how far along the boom it
   stands, so with a 2-square boom or a near-level lens one step, wall, prop or body by the unit asked for the whole 6 squares.
   A close or low board view (boom <= `CLOSE_VIEW_DIST_TILES` 4.5, or within `CLOSE_VIEW_PITCH_DEG` 25 of level, never a menu
   two-shot or a fitted frame) now goes through `_closeViewEye`: a little crane (the look at most ~15 degrees steeper), then a
   third-person boom that DOLLIES IN along its own line to clear air in front of the blocker, then the lens footprint. The wide
   tactical view keeps the crane.
2. **A tree counted as a tower as wide as its crown** (THE TALL SCENERY's boxes), so a unit under a pine was "inside a wall".
   `ThreeRenderer.tallSceneryTopAt(wx, wz, noTrees)`: boxes carry an isTree flag (6 numbers a box); the close view and the
   lens floor's last word leave trees out (THE TREE FADE opens them). Buildings still block.
3. **THE SKY-GAZE LIFT fired on the player's own pitch.** Its ramp starts at pitch ~70; a hand pitch was "hand held" only while
   the button was down, so on release the lens rose a square or more. `camera._handTilt` (set by snap() with a tilt, cleared by
   a moveTo that names one) switches it off, and the ramp never starts below the resting pitch.
4. **The view was not kept.** `REST_TILT_MAX` 62 -> 80 (the remembered pitch every turn start and return lands on),
   `TURN_FRAME_MIN_DIST` 3.0 -> 1.5 squares (the body-fit rule still caps it), and `_ownViewReturn()` (the end of the local
   player's walk) brings the camera back from the Move pick's overhead read to the player's own view when they set one (a wheel
   zoom, or a resting pitch past `OWN_VIEW_TILT` 62). Before, the overhead stayed until the next unit's turn.
NOT changed: arming Move / Jump / Build / a free-aim spell still lifts to the overhead tile read (`TILE_PICK_TILT`), his earlier
design; asked him whether a close view should keep its angle there too.
Kill switch: `window.EW_NO_CLOSE_VIEW = true`. Probe: `ThreeCamera.closeViewState()` -> { crane px, boom 0..1 }.
Camera only, each viewer's own (host and guest run the same rig). Checked with real mouse input over a move and three turns:
zoom 4.53 / pitch 80 held, lens 0.3 to 0.5 squares over the focal each time.


## THE CLEAR SHOT (2026-11-26, mondo: "still getting a lot of moments in battle when something is covering up the action or the units ... let the camera be aware of the units ... objects or props or terrain or deployed objects ... and always choose a [spot] that has a clear view")
THE CLEAR ANGLE (10-29, above) already turned a spell shot to the nearest heading that sees its body. Its gaps, read in the code
and measured (`playtest_cover.js`, real VS CPU fights, real rays from the lens to each body at three heights):
it knew only the solid columns, props a square wide and 1.5 squares tall, and the unit bodies; two points a body; it could only
turn; past the board's edge it skipped the sight line; and it judged only the ONE side the beat is about (the caster through the
cast, the hit bodies from the cut), so a caster's own back hid its target for the whole cast.
- **THE BLOCKER BOXES** (three-renderer.js `_shotBlockers`, `ThreeRenderer.shotBlockers()`): flat `[x0, x1, y0, y1, z0, z1, isTree]`
  of every piece that stands up in or round the board, any size, grounded or floating. The room's pieces come out of THE TALL
  SCENERY's own read (`_tallSceneryRead` -> `all`, no second pass; pieces over 8 squares wide are left out: a shell, a ground
  sheet, a merged batch); the board's own objects (objectGroup: deployed things, turrets, monuments, map objects) are read when a
  pick asks, at most once a second. Never per frame (RULE #1e).
- **THE PICK** (three-camera.js `_clearAngle` / `_caOccl`, `_csLine`): each body at three heights against the boxes (exact
  segment-box test; a piece the body stands in or under, or one met only at the body's own square, does not count; a tree is
  soft, `CS_SOFT` 0.12: its box is its whole crown and the tree fade opens it, so it only breaks a tie), the middle of the path
  between the bodies, the lens inside a prop (+3), and off the board the room's ground + tall props on the line.
- **THE LENS MAY RISE**: every heading is tried at the beat's own pitch and 14 / 28 degrees steeper (`CS_TILTS`, never past
  `CS_MIN_TILT` 34), a rise costing like a turn. Picked with the heading at the cut, held and eased with it (`_caWantT` /
  `_caDeltaT`, the steady crane's target pose and beat key carry it). Mid-beat the pitch never moves.
- **THE OTHER PARTY**: the shot's caster / target (`cam._cineShotUnitId`, `_cineShotTarget.id`) that the beat is NOT about joins
  the subjects at weight 0.6 while its box is inside the frame (`sec`), from the frame guard's own visible bodies (fog-safe).
- Measured, old (3 fights, 70 shots, 1,518 sight points) vs new (2 fights, 46 shots, 1,009): room / prop cover 1.25 % -> 0.30 %
  (Fairy Forest: 0), another body in front 0.99 % -> 1.39 % (no change: crowded squares and a Giant, mostly one point of three),
  shots with a body two thirds covered for a moment 7 of 70 -> 2 of 46. The lens turned in about half the shots before and
  after; it now also rises in some (12 of 22 on Downtown, 2 of 18 in the forest).
- NOT fixed here, seen in the same captures: the spell effects themselves, the floating numbers, name plates and banners over a
  small body cover more of the action than scenery does; overhead beats (pitch under 45) and bullet rides are not judged
  (`about`); a story fight in a walked room was not measured (the probe's FIELD mode does not start one yet).
- Switch: `window.EW_NO_CLEAR_SHOT = true` (THE CLEAR ANGLE as it was). Probe: `ThreeCamera.clearShotState()` ->
  { boxes, yaw, tilt, cost, own (the director's own frame's cost), shot }. Camera only, each viewer's own (RULE #2: host and
  guest run the same rig on the same relayed shot).

## THE CLEAN READ (2026-11-27, mondo: "fix the text and affect clutter. Give them AAA polish and attention to detail, easy to read and also keep the action easy to read")
What still covered the action after THE CLEAR SHOT, from real VS CPU spell shots (`playtest_clutter.js`): the hit's number and
its words drawn on the body (often on ANOTHER body: Big Kick's -312 on the Mothman behind Bigfoot), every nearby plate (name,
level, race tags, status row) over the frame, the caster's own plate over the target, LAST STAND! at full size beside the
number, the score plate and the match line peeking under the top bar, an achievement toast and the "Auto Attack!" banner in
the middle of the frame while the last hit was still read, a word cut by the screen's edge at its pop-in swell, the corner
total reading 0 on a slow frame rate, and see-through spell meshes (Air Mail's eye, the rings) between the lens and the body.
Every rule below holds in a live spell shot AND while its chrome lingers on the last hit (`body.ew-spell-shot`).
- **THE BODIES ARE WALLS** (three-renderer.js `_floatShotBodies` / `_floatBodyBox`, in THE SAFE FRAME's step): the shot's
  caster, target and every body a pop rides are SOFT walls for the pop stacks: a stack steps the shortest way to a spot clear
  of every body (beside it, never on the head or the chest); with none, the spot over the least of them. A body step goes at
  most `FLOAT_BODY_REACH` (24 %) of the frame (or 1.2 stack widths), so the pops stay on their unit. The HUD walls stay hard.
  The live shot's caster / target are kept through the linger (`_floatShotKeep`).
- **THE CORNER IS A WALL** (battle.js `_ewFloatSafeRect`): each line of `.acam-title` (TOTAL DMG, the AP lines) is a hard wall,
  read at any opacity, so a number steps round the total instead of fading it (THE NUMBERS WIN stays the fallback).
- **A WORD IS A CAPTION IN A SHOT**: the "whole moment" kinds (LAST STAND!, level up) take the caption's size cap there.
- **THE PLATES** (three-renderer.js `_updatePlateVisibility`, `tp-shot`): the caster's plate goes (a self-cast keeps it), a hit
  body's plate keeps only its bars (no name, level, race tags, status row); the shot's focus set is kept through the linger.
- **THE SCREEN STEPS OUT** (`body.ew-shot-clean`, hud.js): the score plate, the match line and a toast fade for the shot;
  map.js `_drainCenterBannerQueue` holds a centre banner until the chrome leaves.
- **THE SWELL COUNTS** in THE SAFE FRAME (a pop at its 1.6× pop-in stays inside the screen). **THE ROLL RUNS ON THE CLOCK**
  (`_acRollDamageNum`: ~0.45 s at any frame rate; the same speed as before at 60 fps).
- **THE EFFECTS** (three-vfx-effects.js `_clrFrame` / `_clrFrontK`, in `_hsTame`): every see-through signature mesh fades within two
  squares of the lens (was fire only), and one between the lens and the shot's caster or target, over that body on screen,
  draws at `_CLR_FRONT_K` 0.4 (an aura on the body itself stays). Per signature group, never a scene walk (RULE #1e).
- Each seat lays out its own (looks only; the shot is relayed, RULE #2). Switch: `window.EW_NO_CLEAN_READ = true` (all of it
  except the swell and the roll). Probe: `FLAGS=EW_NO_CLEAN_READ MAP=<id> TAG=A node playtest_clutter.js` vs `TAG=B`.

## THE BIG READ (2026-11-27, mondo: units drawn tiny in wide shots; he picked "Build it as planned")
- Measured first (playtest_clutter.js, Downtown VS CPU): the body a spell hit is about filled ~22 % of the screen height (12 %
  with four hit). Causes: the frame guard backed every hit off for the number's head room, a hit on several bodies dollied out
  until all fit, and wide beats.
- **The push-in** (three-camera.js `_fgSolve` `BIG`, battle.js `_cineGuardPoints` -> `G.big`, api `big(pts)`): while a spell's
  hit is guarded, the guard pushes in along the gaze until the body the hit is about (the first armed victim) stands near enough
  to fill `CINE_BIG_READ_FRAC` 0.40 of the screen height (mondo 11-27: "push in even closer"; was 0.30) (its world height over its depth, so a steep look is not over-pushed).
  Every guarded body still fits if it can; if not, the main body (+ its landing) wins and the others sit at the edge. Never
  wider than the shot was; never nearer than zMin. A look more than ~45° down (the security-cam beats) keeps its distance. The push stops a body width + 1.2 squares short of any other body, and short of a body standing between the lens and the hit. The feet may sit lower at 40 % (`CINE_GUARD_HIT_LOW_BR` b -0.64).
- **The head room**: with THE CLEAN READ on, a victim's HP bar may ride up to NDC 0.52 (was 0.36): the numbers step beside
  the body now, so the frame no longer backs off for the column over the head (`CINE_GUARD_*_BR`).
- Shared code under every beat (no per-spell numbers). Looks only, each seat frames its own (RULE #2). Probe:
  `ThreeCamera.frameGuardState().big` = `{f, want, D, dropped}`. Switch: `window.EW_NO_BIG_READ = true` (also off with
  `EW_NO_CLEAN_READ`).
- Measured after (same map, real fights): hit target median 22 % (19 hits) -> 31 % at 0.30 (17) -> 34 % at 0.40 (10). Bigger bodies leave less free screen, so text over a body rose a little at 0.40.
## THE DEMIURGE'S CATACLYSMS (2026-11-27, mondo: "the VFX and spell animations for the demiurge ... the final epic boss ... impactful and apocalyptic ... cinematography, vfx, animations, sky events, background changing ... modern final fantasy esque")
His eight spells each have their own set piece, camera row, pace and sky, and so has the finisher "Unmade".
- THE SET PIECES (three-vfx-effects.js "THE DEMIURGE'S CATACLYSMS", names `_dx*` / `_DX*`): `_DX_SPELLS[id] = { charge(L), hit(L) }`, run by
  `_dxStage` from `_fireStage`'s windup and burst (both already relayed, so the guest draws them: RULE #2). L = caster square, target
  square, footprint tiles, the charge's length. A charge builds on its OWN clock (at most 1.5 s) and reads the real hit time
  (`he`): the kind of spell and the machine change how long the charge is, so nothing is keyed to an estimate.
  Armoured: Serpent Strike (two serpents rise behind him and dive, an ouroboros shuts on the target), Compass Sweep (a
  compass stands over him and scribes the circle), Cornerstone (a wire cube and its stone fall from the sky), Golden Spiral (the
  golden rectangles draw from above, then the pillar). Cosmic: Void Gaze (the eye, a beam along the line), Fractal Bloom (a seed
  that multiplies into the flower of life), As Above So Below (a seal in the sky and its twin on the floor, a column between),
  Tesseract (a real 4D hypercube, turned in four dimensions and projected, comes down on the footprint; black stone stands up).
- COLOUR-TRUE: a sheet lying on the floor is PAINT (`_dxFloor(..., false)`, deep tones `_DX_PAINT`) and an edge is `_pzSolid`;
  only the soft glow round them is additive. Pale additive gold on a sunlit floor read white (seen on the Stadium).
- Fog: every piece gates on `_pzSeen`; nothing stands on a square a body is on (`_dxTaken`); pieces ride `_sigRunOwned`, so THE
  CLEAN READ fades them near the lens. No scene walks (RULE #1e). Switch: `window.EW_NO_DEMI_VFX = true`. `__dmxStat()` = counts.
- THE CAMERA (battle.js `DEMI_DIRECTOR_SHOTS` + `_demiSeq`, registered in `CINE_SEQUENCES`): one row a spell on the capstones'
  pattern, with its own beat times: up at the cube before it falls (`cineSkyWatch`), straight down on the spiral (`cineGodShot`),
  far above for Tesseract's drop. Never a shot that ends inside the piece (two were cut for that). Slow-mo and freeze =
  `SPELL_DIRECTOR_ROWS`. Switch: `window.EW_NO_DEMI_DIRECTOR = true`.
- THE PACE (data.js `stagePace` on a spell row; battle.js `_stagePaceOf` + `playOffensiveActionCamera`): a boss charge is longer.
  The holds are stretched ONCE in the shot (`opts._ewPaced`); online.js marks the guest's replay so it is not stretched twice.
- THE SPELL SKY (three-renderer.js `_spSky`, `ThreeRenderer.spellSky(type, ms, { night })`): a spell calls a blood moon or an
  eclipse for its length; eased on the clock, not per frame. Outdoor maps only show it. Switch: `window.EW_NO_SPELL_SKY = true`.
- THE FINISHER, UNMADE (11-27, mondo: "Go ahead and do the finisher"): its own sig `unmade` (data.js RACE_FINISHERS; battle.js
  `_FIN_DIRECTORS.unmade`; three-vfx-effects.js `_sigUnmade3D` + `_FIN_STAGE.unmade`). The eclipse; the black cube comes down; a
  gold cage draws round the victim edge by edge, cut to the body's height; three folds, a half each (the victim's double folds
  with it and turns to black stone); what is left rises into the cube as it opens; the cube shuts on the hit and folds away.
  Camera: the maker, up at the cube, the cage and folds from the SIDE (a face shot of the victim looks past the maker, and a
  boss stands in front of the cage), then the lens at the cube's height for the shut. One caption, the end stamp.
  Checked in the cloud at 2 fps: a whole execution cannot keep step there (the page's text runs ahead of the held frame), so
  the folds and the lift were checked alone (`PIECE=1`), the camera in the real execution (`UNMADE=1`).
- NOT DONE: a void stage (background swap); new sound (the finisher uses stock sounds). Frame rate measured only on the cloud's software renderer
  (no difference on / off there), not on a Mac in WebGPU.
- Probe: `MAP=prebuilt_holosim SPELLS=all TIMES=c1400,h150,h700 TAG=x node playtest_demiurge.js` (a real VS CPU match, both forms
  on P1; `cN` = N ms after the cast, `hN` = N ms after the real hit, held in the page). `FLAGS=EW_NO_DEMI_VFX` for an A/B.
  The finisher: `SPELLS=none UNMADE=1 TIMES=u2600,u4800,u6400` (the real doFinisher; `uN` = N ms into the set piece) or `PIECE=1` (the piece alone).

## THE NEW RACES 5 VFX (2026-11-27, the Leopard Girl, the Draconian, the Flower Girl)
three-vfx-effects.js "THE NEW RACES 5" (before THE ABOMINATION; kill switch `EW_NO_NR5_VFX`). Own hues: leopard amber + rosettes,
Draconian green-gold scales + a slit-pupil eye + a crown, flower pink petals + yellow pollen; the side colour (own cyan-blue, other
side pink-orange, `_brSeatOf`) on every rim and ring. Spell looks = SPELL_MAP `pzSig` defs (`_PZ_SIGS.lgRake` …): Rake / Talon Rend
= tinted claw streaks (the Bear's claw canvas); Pounce = an X of claws + rosettes thrown off; Drag the Kill / Throat Hold / Killing
Bite / Royal Blood = fang rows that snap shut (`_n5Jaws`), Throat Hold's squeezing ring, Royal Blood's blood stream to him; Tail Sweep
= an arc once round him at shin height; Reptile Eye = a gold eye over the victim whose slit narrows; Kneel = a crown lifts then the
ring slams out; Petal Dart = a flower burst; Bouquet = a ring of flowers at the ally's feet; Hay Fever = a pollen cloud over the 3x3;
Sweet Perfume = scent rings + petals circling out; Spring Awakening = three rings of flowers opening round her. Rule looks =
fireGeometry keys from battle.js: `nr5Rosettes`, `nr5Ambush`, `nr5Drag`, `nr5Cowed` (a small crown dips over the head), `nr5Pollen`,
`nr5PollenHeal` (motes to the healed ally + the soft heal), `nr5Vines` (three vines curl up round the rooted enemy).

## THE OCTOPUS GIRL (2026-11-28, her spells' looks and sounds; rules in champions-combat.md "THE OCTOPUS GIRL, THE FULL KIT")
three-vfx-effects.js "THE OCTOPUS GIRL" (after THE NEW RACES 5; kill switch `EW_NO_OCTO_VFX`).
- THE TENTACLE (`_ocTent(parent, ts, {r0, r1, segs, sides, rep})` + `_ocPath`): a tapered tube in her hair's own skin (a canvas:
  dark back, purple sides, a lilac belly strip with suckers), rings laid along a path and redrawn every frame; `T.draw(P, np, k,
  swell)` draws the first k of the path, so it shoots out and whips back. A path arcs from her head to the body and, with `turns`,
  winds round it. Any other tentacle unit can use the pair (a new skin = a new canvas).
- Hair Lash = three thin ones whip out 85 ms apart, each cracks (a flash in the seat colour, spray). Reel In (`pull` intent,
  `pzOwnTether`) = a thick one winds round the body and stays on it the whole drag (`_pzTrack`), a thin second beside it. Sucker
  Punch = one fat arm with a fist, a star + ring in the seat colour. Ink Cloud = a jet of ink blobs from her to the square, then
  the Kraken's ink-smoke (`_PZ_SIGS.f4Ink`) over the 3x3. Eight-Armed Embrace = eight fan out, wind round at eight heights,
  squeeze three times (coils tighten, a seat-colour ring beats), lilac motes run back to her. Rule looks (fireGeometry):
  `ocSucker` (suckers pop onto the body facing the lens), `ocPop` (they fly off). Finisher: `_sigHairDay3D`.
- THE HAIR AT THE SAME MOMENT: `_OC_SPELL_ACTS` + `_ocWindup` on the windup beat start her real hair's act (three-renderer.js THE
  LIVING HAIR) late enough that its strike meets the hit (`holdMs` minus the act's strike time).
- SOUNDS: audio.js `ewOctoCue(kind, gain)`, made in code, no file: whip, reel, punch, ink, squeeze, pop, rise. The looks call it,
  so a relayed look plays it on the guest too.

- **THE PROBE'S SLOW CLOCK (11-28):** `playtest_octo.js` takes `SLOW=0.2` (the page's `performance.now` runs at a fifth and STOPS while a frame is held). The cloud draws 1-2 frames a second, so without it a look under ~1.5 s is never photographed mid-way and reads as "not drawing" (it cost this thread an hour). `ACTS=vfx:<spellId>` fires a look alone; real casts are `ACTS=<spellId>` / `FIN`. WebGPU proof: `EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu GPU=webgpu SLOW=0.03 xvfb-run -a node playtest_octo.js` with `ACTS=vfx:ocEmbrace MARKS=700,1000` drew the bodies and the tentacles (11-28).
- First tuning from the battle pictures: the Embrace is six arms (eight read as a cage and hid the body), the Sucker Punch arm bends and its fist is smaller, the lash and the punch stay out longer (920 / 980 ms).

## THE CASTER'S OWN BLADE (2026-11-27)
mondo: "For origami girl her swordmanship abilities should use the paper sword instead of the normal sword model for those spell
animations. Same thing with shogun and samurai slugs, use the katana model for their swordsman spell animations."
- three-vfx-effects.js `_sigBladeKey` picks the blade by the caster (the unit whose turn it is, `state._blitzActiveUnitId`; the
  party builder stage: `_VS.race()`): `_SIG_BLADE_BY_RACE` = origami girl -> 'paper', shogun / samurai slug -> 'katana', else
  'sword' (the master sword). `_sigBladeInst(key, L)` gives each in the master sword's instance frame (tip up, centred, L long).
- Used by `_sigSwordMeshy` (every slash combo: Cross Slash, Dragon Slash, Blessed Blade...; Blade Waltz; parry; the stand /
  judgment sword) and `_sigIaiCut3D`. Excalibur keeps the master sword.
- 'paper' = three-renderer.js `ThreeRenderer.oriSword()` (her THE ORIGAMI sheet, folded to the sword, the fight's paper look);
  paper ignores the hologram blend (stays paper). 'katana' = `_WPN_MODELS.katana` = kt_katana (Assets/world/props/meshy/katana/
  katana.glb, 0.96 long on x, grip +x), stood tip up; the match drip streams it first when one of them is on the board.
- A blade still streaming = no blade that cast (NO STAND-INS), never the master sword in its place.
- Checked: VS CPU fight, Origami Girl Cross Slash, Shogun + Samurai Slug Dragon Slash, 0 errors; the four blades rendered side
  by side through `ThreeVFXEffects.sigBuildSword` with each race as the caster (proof /mnt/project-files/sword-swap/).
- THE STAGE WARM (11-27, mondo: "it needs to load earlier so that they appear in the party builder when i hover over the spells
  ... all weapons"): `VFX3D.stage.enter` starts the hero's blade + the master sword at once and every `_WPN_MODELS` file through
  the background lane. Measured: katana + sword ready ~10 s after the stage opens (cloud).

## THE HAND ORBIT (2026-11-27, three-camera.js + three-renderer.js + battle.js)
mondo: "the camera will just randomly snap to different places and angles ... I just want to be able to rotate the camera around my
character like a normal third person view and if something is in the way then it just goes invisible and the camera is able to
phase through stuff so the angle is always good and nothing is obscured. None of this snapping up and down ... zooming in and out
and changing angles and going to an overhead view then back to on the ground." He picked "In battles" (the walking camera is not
touched).
- THE AUDIT (playtest_handcam.js, real wheel + right-drags, Mount Shasta, the Ninja, 4.5x and 2x at pitch 78 and 60): the lens
  stood 0.17x to 1.93x the distance the zoom asked for, up to 64 degrees off the hand's pitch, lifted up to 5.5 squares, with
  one-frame moves of up to 1.1 boom lengths. At 4.5x / pitch 78 one heading had the lens on the ground behind the unit and the
  other three had it overhead. Four rules moved the board rig's lens by themselves, each a fix for an older complaint:
  THE CLEAR BOARD's crane (10-22, up to six squares), THE CLOSE VIEW's dolly along the boom (11-26), THE STEADY BOARD's lift over a
  body (11-08), THE LENS FOOTPRINT's last word (11-07, a lift over every raised square under the lens).
- THE RULE NOW: outside a spell shot the board rig is a PLAIN ORBIT (`ThreeCamera.sync`, `handOrbit`): the lens stands where the
  pitch, the heading and the zoom put it, `baseDist / zoom` from the focal. No crane, no dolly, no body lift, no footprint lift;
  `boardLiftAt` answers 0, so a range fit lands where it solved. Two floors are left, both smooth: the flat floor at the focal's
  own footing, and the room's drawn GROUND (`_handOrbitLift`: `ThreeRenderer.roomGroundAt` read as a soft patch 0.7 squares
  round the lens, 0.3 squares of air; on a board of columns only past the board's edge, eased in over one square; a true-ground
  field everywhere). The ground is the one thing that cannot fade, so the lens rides over it.
- THE HAND ORBIT'S FADE (three-renderer.js `_occComputeBlockers` `handAny`, `_occHandEye`, `_occHandUnits`): outside a shot the
  sight lines to the ACTIVE unit (and the hand's focal while it pans, and a menu two-shot's target, `camera._menuShot.tgtId`)
  read the board's columns and edge walls too and fade any on-grid piece on them. Whatever the lens stands in fades (columns
  under its footprint that rise past it, a board object or a field piece whose box holds it), and a body the lens stands in
  or one within 2.5 squares of the lens on the line to the active unit is ghosted. THE FADE RULES (10-14) still hold for every
  other subject: other units keep their holograms, the board lattice opens only off-grid scenery.
- NOT CHANGED: spell shots (their own sight line, crane, clear shot), Strike Mode, the first-person eye, the Move / Jump / Build
  overhead read (TILE_PICK_TILT, his 11-26 choice), the turn-start frame, THE SHOT KEEPS ITS LENS (no hand input while an action
  shot plays; the first drag after it starts from the home view), the menu slide. The walking camera.
- KNOWN LIMITS: the ground cannot fade, so a rise between the lens and the unit hides its legs (the hologram shows them) until
  the hand turns or lifts; a field fight's merged pieces (ground, textured buildings, instanced batches) are never raycast and
  never fade.
  (12-05: no longer so. The merged pieces wear THE GROUND WINDOW's see-through look where they stand in front of a fighter:
  docs/notes/seamless-field-encounter.md "THE WINDOWED BLOCKERS".)
- Kill switch: `window.EW_NO_HAND_ORBIT = true` (the old crane, close view, body lift, footprint and fade rules come back).
  Probe: `ThreeCamera.handOrbitState()`; playtest_handcam.js (PLAYTEST_NOTES "THE HAND CAMERA PROBE").
- MEASURED, the same unit on the same square, old rig (`FLAGS=EW_NO_HAND_ORBIT`) against new, through a full turn at one zoom
  and pitch: Mount Shasta (Bigfoot on the board's high edge, 4.5x, pitch 78) old boom 0.36x-1.39x, pitch off up to 39 degrees,
  lift 2.1 squares, one-frame move 0.92 booms; new boom 1.00x, pitch off 0.0, lift 0. Downtown (3x, pitch 72) old boom
  0.26x-1.06x (the close view pulled the lens into the unit's legs when two bodies stood on the boom), pitch off 9; new 1.00x,
  0.0. The Training Room (indoors, new only): 1.00x, 0.0, the room's walls fade as before. Wheel and pan: 1.00x on all three.
  Body hidden (real rays): 0-5 % new, 0-2 % old. Proof sheets: /mnt/project-files/handcam/. Viewer-local (camera + fade):
  nothing to relay online.

## THE HARPY + THE MOTH QUEEN VFX (2026-11-28, thread "Make Harpy and Moth Queen spells")
three-vfx-effects.js "THE HARPY + THE MOTH QUEEN" (after the Leprechaun / Medic block; kill switches `EW_NO_HM_VFX`, the wing moves
`EW_NO_HM_WINGS`). FIRST PASS. `_hmStage` rides fire()'s windup (the caster's wing move `_HM_WING` -> ThreeRenderer.wingAct, and the
travels `_HM_ON_WINDUP`) and its burst (`_PZ_SIGS[spellId]`); the impact / aoe / aura intents of the ten rows go to `lmxQuiet_fx` so
the plain element hit does not draw over them. The rule looks are fireGeometry keys sent by battle.js. All relayed (RULE #2).
- Harpy (tawny feathers `_hmFeathers`, bone-white talon rakes with a red line `_hmRakes`, storm teal): Snatch = three rakes;
  Shriek = four jagged rings tearing out along the floor from her + rings rising off her mouth; Quill Storm = quills arc from her on
  the windup (`_hmQuillFly`), then come down point first across the 3x3 and stick; Carry Off = two talon sets close, feathers, and
  the drop `hmCarry` (an arc of wind from where it stood, feathers, a dust ring on landing); Feeding Frenzy = six fast rakes from
  both sides, blood, red motes back to her. `hmSnatch` = the stolen MP as blue motes from the victim into her.
- Moth Queen (moon silver, lilac, glowing dust, night blue): Scale Dust = a drift of dust off her wings on the windup
  (`_hmDustFly`), it settles and a crescent hangs over the head (`_hmMoonMark`, the Moonstruck mark); Moth-Eaten = small moths
  circle the body and dark holes open on it; Royal Silk = threads wind up into a pale cocoon; Porch Light `hmPorch` = a bulb
  flickers on over her, a cone of light and a pool with the side's rim; `hmDrawn` = a thread of moonlight from the pulled unit to her
  + the crescent; Total Eclipse = a moon over her, a dark disc slides across it, at totality the halo flares, the floor within her
  reach goes night-dark and shafts of moonlight come down.
- No words on cards (THE CLEAN READ). No sound.


**THE WING SPELL PROBE (11-28):** `MAP=prebuilt_training RACE="moth queen" ACTS=<spell ids> FX=burst:<id>,self:<id>,windup:<id>,geom:<key> POSE=<wing move>@<yaw> FYAW=270 FLAGS=NOCINE TAG=x node playtest_wingspells.js` (repo root, needs `npm start`) sets a winged unit on a real VS CPU board with a foe and a friend, casts each spell through doSpell (ACTS), fires one look alone (FX) or one wing move alone (POSE), and pictures each with its own close camera. Use the flat Training Room (`MAP=prebuilt_training`): on a random map a tree stands in the view. `QUERY='?ew_gpu=webgpu' EW_PROBE_GL=webgpu` runs it on WebGPU, but in the cloud container the device is lost at boot, so that run proves the casts, not the picture.

## THE SPELL POLISH CLIPS (2026-11-28, thread "Bring weak spells up to par"; plan: Claude Doc "Spell Polish Audit and Plan")
mondo: "also reference the meshy animation library we have downloaded, and what else is on meshy for animation that would be useful", then "ok i topped it off".
- THE AUDIT: 623 of 1,218 castable spells play one of seven stock casts (magic, support, melee, ranged, aoe, heal, ultimate). Of the 220 clips
  already pulled (libs 7-11), 131 are named by no spell row or slot: use those FIRST (list in the plan doc, section "Cast animations").
- MESHY'S LIST is 805 clips now (678 on 11-11): the new ones include four-legged animal rigs (horse 26, leopard 29, wolf 16, dog, cat, rabbit,
  fawn, cattle, fox, deer, turtle), which only play on a model rigged as that animal on Meshy. Not tested.
- THE PULL: spec set `spell3`, 51 clips (153 credits) + a new rig (the old task had expired) + its `calib` (9), balance 2,995 before. 30 clips of
  the first wish list were ALREADY in the hand-made libs 0-2 under the same names (the mage casts, Charged_Slash, Kung_Fu_Punch, Roundhouse_Kick...):
  check sprites.js for a clip's name before paying for it. Packed with
  `python3 -I build-mal.py MAL9_Sniper.glb spell3_*.glb --rest calib_0.glb MAL1_Sniper.glb Idle_5,Regular_Jump` = **lib 13,
  `Assets/characters/animations/MAL9_Sniper.glb`** (3.0 MB; lib 12 is the basketball pack). data.js validator takes lib 0-13.
- THE CLIPS (duration; "travels" = root motion left in, trim or pin it): Punch_Combo_1 2.2s, Punch_Combo_2 5.0s (travels 1.7 m), Punch_Combo_3 3.3s, Punch_Combo_4 3.8s (travels 0.7 m), Boxing_Guard_Step_Knee_Strike 2.5s, Step_in_High_Kick 1.3s, Backflip_Sweep_Kick_inplace 4.8s, Backflip_and_Hooks 5.8s (travels 0.5 m), Archery_Shot_2 3.7s, Archery_Aim_with_Lateral_Scan 5.0s, Draw_and_Shoot_from_Back_1 7.8s, Draw_and_Shoot_from_Back_2 5.0s, Handstand_Flip 3.3s (travels 1.1 m), Wall_Flip 2.0s (travels 1.3 m), Backflip_and_Rise 2.7s (travels 1.6 m), Thomas_Flair_to_Jump_Up 2.5s, Ground_Flip_and_Sweep_Up 4.0s (travels 4.9 m), Sprint_Roll_and_Flip 2.7s (travels 7.8 m), Leap_of_Faith 5.4s (travels 16.2 m), Dive_Down_and_Land 1.6s (travels 4.8 m), golf_drive 3.1s, kettlebell_swing 5.8s, Push_Forward_and_Stop 2.6s (travels 0.8 m), Crouch_and_Push_Forward 3.7s, open_door 5.2s, open_door_1 5.2s, open_door_2 9.7s (travels 2.3 m), open_door_3 10.8s (travels 2.5 m), open_door_4 8.1s (travels 3.6 m), Male_Bend_Over_Pick_Up 7.2s, Swing_on_Rope_to_Ground 4.3s (travels 4.4 m), Phone_Conversation 4.8s, Talk_with_Left_Hand_on_Hip 5.2s, Cheer_with_One_Hand_Up 1.7s, Sleep_Normally 1.7s, Wake_Up_and_Look_Up 3.5s, Jazz_Hands 2.7s (travels 1.7 m), Clapping_Run 13.7s, All_Night_Dance 8.2s, Crystal_Beads 6.2s, Cardio_Dance 4.3s, Denim_Pop_Dance 16.0s, Indoor_Swing 8.0s, Not_Your_Mom 7.0s, Pop_Dance_LSA2 11.0s, Hip_Hop_Dance_1 3.3s, Hip_Hop_Dance_3 4.7s, Hip_Hop_Dance_4 4.9s (travels 1.4 m), BeHit_FlyUp_inplace 1.5s, Shot_in_the_Back_and_Fall 4.7s (travels 1.3 m), Left_Hand_Bitten_Step_Back 4.1s (travels 2.3 m).
- Frame sheets with hand / foot peak times (a first guess at strikeAt): project files `meshy-casts/sheets4/` (+ `pack_report.json`).
- Nothing plays them yet: the spell polish threads pick them per spell with `animClip: { name, lib: 13, ts, trim, strikeAt }` (THE 1400 MS CAP applies).
- RULINGS for every spell polish thread (mondo 11-28): no code-generated sounds; the seven 2D-only races (android, cyclops, demon prince, droid,
  chosen one, super sentai, watcher) are out of the job.

## THE FIGHTERS' SPELL POLISH (2026-11-28, spell polish thread 2 "Polish the fighters' spells"; plan: Claude Doc "Spell Polish Audit and Plan")
mondo: "bring them up to par with the rest of the spells with unique animations and fleshed out vfx ... dont make any code generated sounds".
The 22 spells of the Gladiator, Shogun, Centaur, Monk and Point Guard. Code: three-vfx-effects.js block "⚔ THE FIGHTERS' SPELL POLISH"
(just before THE ORIGAMI GIRL). (The Point Guard's ball, hoop and dunk since 12-24: champions-combat.md "THE POINT GUARD ON REAL HANDS".) Kill switch `window.EW_NO_FT_VFX` (the Point Guard's three old looks come back with it).
- WIRING (no edit to fire()): the hits register in `_CHPG_ON_BURST[id]` (fire()'s burst), the travels in `_BUG_ON_WINDUP[id]` (its windup,
  timed by holdMs). Both ride the relayed staging beats (online.js keeps tx ty sx sy uid holdMs), so the guest draws the same (RULE #2).
  The plain element hit is quieted per spell (`lmxQuiet_fx`, only where SPELL_MAP had no row). No sound cue anywhere (mondo 11-28).
- THE HIT IS THE BURST: holdMs is an estimate and the real hit can fire the burst early. A travel keeps a beat (`_ftBeat(sx, sy, H)`),
  the burst writes the true time into it (`_ftBeatHit`), and the net, the arrows of Arrow Rain and the herd land on that, not on holdMs.
- PROPS (models, matte bake, `_WPN_MODELS` keys `ft*`): the net, the shield (`shield`), gladius, laurel wreath, war fan, torii gate, taiko
  drum, real `arrow`s, THE HORSES (`horse`, `horse_brown`, `horse_black`), lotus, stone Buddha (tinted gold), the basketball, and TWO NEW
  MESHY PROPS: `wp_mala_string` (`Assets/world/props/meshy/weapons/mala_string.glb`, 1.9 m along X, tassel on +X; Mala Snap lays copies end
  to end and waves them) and `wp_basketball_hoop` (`.../weapons/basketball_hoop.glb`, 1.9 high centred, the rim at (0, 0.555, 0.25) of the
  file, 0.13 across; `_ftHoop` stands it with its board away from the lens). Both optimized (.opt.glb) and in ASSET_MANIFEST.json.
  A race on the board streams its props first (`_FT_RACE_PROPS` -> the match drip); a prop still streaming draws nothing (NO STAND-INS).
  Dark Meshy bakes are lifted for the stage (`_ftLit`, the arrow x2.2). Drawn sheets (canvas, white, the material colours them): palm
  print, horseshoe, clan crest (three commas), fan wind, star, the archer in the stars, mandala, bead ring, sneaker skid, court lines,
  backboard light. No words on any card: the old ALLEY-OOP / 0.0 / SLAM! cards and the code-built hoop are gone (THE CLEAN READ).
- THE CASTS (data.js `animClip`, all lib 8 MAL5 unless said): Net Toss `baseball_pitching`, Sword Lunge `Counterstrike`, Shield Bash
  `Left_Jab_from_Guard`, Crowd Pleaser `Axe_Spin_Attack`, War Fan `Left_Hook_from_Guard`, Clan Banner `Victory_Fist_Pump`, Arrow Rain
  `Draw_and_Shoot_Left`, Bushido Edict `Shouting_Angrily`, Call of the Herd `Wave_One_Hand`, Sagittarius `Archery_Shot` (turn -75), Open
  Palm `Punch_Pose` (lib 9), Mala Snap `Left_Slash`, Nirvana Palm `Punch_Forward_with_Both_Fists`. Kept: Come At Me, Meditate, the five
  basketball clips, Hoof Stomp + Parthian Shot (the centaur's by-rule slam / bow, the horse rears or bucks under them). Picks were made
  from stick-figure sheets of each clip's arm and foot timing (strikeAt = the arm's peak).
- THE LOOKS, one line each: Net Toss = the net flies from his hand, spins open, drops over the body, lead weights scatter. Sword Lunge =
  the gladius driven two squares, a thin steel streak, blood off both squares. Shield Bash = the shield on his left hand for the cast,
  then punched through the square with a bronze star of sparks. Come At Me = the shield on his arm, the sword beats on it twice (flash +
  sparks), the dare rolls out and chevrons on the floor point every enemy at him. Crowd Pleaser = two blade arcs round him, arena sand,
  roses rain and a gold laurel wreath comes down on his head. War Fan = the iron fan snaps open across the face, its ribs of wind carry
  on. Clan Banner = the crest burns into the floor under the planted pole, paper flies. Arrow Rain = 18 real arrows fall at a slant, bite
  the floor and quiver. Bushido Edict = a torii gate drops in behind him, a taiko drum beside it beats on the cast and on the word, the
  crest opens under him and rolls out to the line. Hoof Stomp = two burnt horseshoe prints in cracked floor, stone thrown up. Parthian
  Shot = the arrow stands in the body humming, feathers, dust where the hooves pushed off. Call of the Herd = five real horses gallop out
  of the dust down the line (the lead one reaches the first foe on the hit), shoe prints left behind. Sagittarius = the archer drawn in
  stars over the 3x3 looses one great starlit arrow, starlight breaks on the floor. Open Palm = a saffron palm print on the chest, rings
  of wind go through. Meditate = a lotus opens under him, a small wheel of light turns behind his head, breath rings, rising motes.
  Mala Snap = the prayer beads run out of his hand like a whip, crack three times, close round the ankles. Nirvana Palm = the stone Buddha
  rises gold behind him with a halo, a giant golden palm goes through the body, petals. Chest Pass = the smack on the chest + court lines.
  Crossover = rubber skid marks between where he was and where he is. Alley-Oop / Slam Dunk / Buzzer Beater = the Meshy hoop drops in
  over the target (Alley-Oop: the ball drops through the net to the ally; Slam Dunk: the rim rocks, the board flashes white; Buzzer
  Beater: the shot drops clean through, the board's edge light strobes red), then lifts away.
- PROOF: before / after strips + guest replays in project files `spell-polish/fighters/` (probe `playtest_fighters.js`: a paused page
  clock stepped 50 ms at a time, its own camera; `GUEST=1` replays only the relayed beats on a fresh board = what Player 2 sees).
  WebGPU: the Playwright clock never presents a WebGPU frame (the screenshot times out), so `SLOW=0.1` drops it for the slowed
  `performance.now` + frame hold (`EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu QUERY='?ew_gpu=webgpu' SLOW=0.1 xvfb-run -a node playtest_fighters.js`);
  marks are loose there (timers are not slowed). 11-28: Net Toss + Crowd Pleaser drew on WebGPU (bodies, clip, wreath, cog, sparks), 0 errors.
  The probe re-confirms its map on a restart (a restart once dropped it onto a random map).
## THE SHOWBIZ AND VICE POLISH (2026-11-28, spell polish thread 3: Gambler, Hacker, Princess, Music Producer, 19 spells)
mondo: "see which spells only use generic vfx+animations ... and bring them up to par with the rest of the spells with unique animations and
fleshed out vfx", then "go for it ... dont make any code generated sounds". All 19 were "generic only" in the audit. No rule or number changed.
- WHERE: three-vfx-effects.js block "THE SHOWBIZ AND VICE POLISH" (right after the Music Producer's first pass). Kill switch
  `window.EW_NO_SHOWBIZ_VFX = true`. Out of the block: ONE look-only line in battle.js `_diceRollNow` (sends the roll), `animClip` on 13 data.js rows.
- HOW A LOOK RIDES (use this for any spell, no edit to `fire()`): `_BUG_ON_WINDUP[spellId] = function (sx, sy, p)` draws the travel / the prop
  on the cast's windup beat (`p.holdMs` = ms to the hit, `p.tx, p.ty`; skipped for a delayed row's mark), `_CHPG_ON_BURST[spellId] = function (p)`
  draws the hit. Both ride `fire()`, which online.js relays, so the guest draws the same. The row's mapped intents go to a quiet def
  (`SPELL_MAP[id] = { impact, aoe, aura: 'svQuiet_fx' }`, `pzOwn`): the stage burst is trimmed (`_vcOwn`) and the element default does not draw.
  A DELAYED row stages no burst: its cast look is the geometry key `<id>:mark` (`_spell3DGeometry['mpBassDrop:mark']`), battle.js fires it.
- THE PROPS: `_SV_FILES` -> `_WPN_MODELS.sv_*` (so the loading card warms them with every spell prop). `_svProp(key, size, { fit, foot, color })`
  = an UNLIT clone in its own sheet (a lit Meshy bake reads near black under the battle grade; a basic material draws the same on WebGL and
  WebGPU), every material its own so the cast fades it. Six NEW Meshy props (R2 `Assets/world/props/meshy/spells/ew_sp_*.glb`, 1024 px, 0.3-1.1 MB;
  originals + concepts + the tools in project files `spell-polish/thread3/`): chips, cards (a fanned royal flush), die, wheel (spinning wheel),
  tiara, turntable. 234 credits (9 a concept, 30 a model on `latest`). Already in the game and used by no spell before: wifi router, PSX padlock,
  floppy disc, PC monitor, magic wand, internet heart icon, drum kit, guitar amp, PA speaker, mirror ball, piano, + the `ins_*` instruments.
- THE DIE SHOWS THE ROLL: Meshy's die came with wrong faces (four fives, a nine). `_svDieGeom` keeps its rounded shape, cuts its triangles
  by face normal into six groups with flat UVs, and `_svDieTex(n)` draws the pips; `_svDie(size, face)` rests with `face` up (`D.set(n)`).
  battle.js sends `fireGeometry('svDice', x, y, 0, { a, b, coin })` (coin 1 heads, 2 tails; relayed) and the windup looks read it as the dice
  leave the hand (`_svRoll`), so the board never disagrees with the log.
- THE LOOKS. Gambler: Craps Shot = the two dice thrown on an arc, bounce and rest by the victim on a felt mat; Let It Ride = three chip stacks
  rise, three dice turn over his palm and line up; Double or Nothing = a drawn gold coin flips high, heads lands on the victim with chips
  flying, tails comes back on him with a red ring; High Roller = the card fan opens and is thrown, a chip stack slams every square of the 3x3,
  cards flutter down. Hacker: Ping = router at his side, the floppy packet down the line with its bits behind, the echo ring comes back;
  Doxx = a monitor with the victim's file, a scan line, a red map pin drops on it; DDoS = a ring of packets comes down at once, every square a
  red grid, warning signs over the bodies, the router choking over the middle; Crypto Locker = the padlock drops and snaps, a cage of running
  code, the key flies to the hacker. Princess: Wishing Star = wand up, a gold star falls on a tail of sparkles; True Love's Kiss = the kiss
  floats to the ally, a heart swells and beats, hearts rise; Spindle Curse = the spinning wheel rises by the victim, its thread drawn to the
  hand, a red prick, the moon and stars turn over the head; Happily Ever After = the tiara comes down on her in a gold shaft, the ring runs
  three squares, a small crown for every friend inside, fireworks. Music Producer (the word cards of the first pass are gone; `_svDeck` = the
  turntable in front of him): Lay It Down = the deck + the laid track's instrument (kit / piano / amp + guitar / violin; read off `unit._song`
  as it changes, so the guest shows it after its snapshot); Beat Switch = a scratch, two PA speakers pump at the new tempo; Add Chord = the
  piano + three notes stacked; Melody Style = violin / guitar / harp by the style; Slap Bass = the amp slams down, three low waves run the
  floor to the victim; Drum Fill = the kit, four stick hits, a crash; Bass Drop = the mirror ball and climbing level bars on the cast, four PA
  stacks, the ball and a pounding floor when it lands.
- THE CASTS (all clips no row named before): Craps Shot `baseball_pitching` (8), Double or Nothing `Half_Squat_with_Thumb_Up` (9), Ping
  `Texting_Walk` (10, pinXZ), Doxx `Phone_Conversation` (13), DDoS `Charged_Spell_Cast_1` (8), Crypto Locker `Neck_Slashing_Gesture` (8), Lay It
  Down `Hip_Hop_Dance` (9), Beat Switch `Step_Hip_Hop_Dance` (10), Add Chord `Bass_Beats` (10), Melody Style `You_Groove` (10), Slap Bass
  `FunnyDancing_03` (9), Drum Fill `Boxing_Warmup` (7), Bass Drop `Fast_Lightning` (10). Let It Ride, High Roller and the Princess' four keep
  their 11-24 Meshy casts. Stick-figure sheets of any clip: `spell-polish/thread3/tools/sticks.js`.
- No words on cards (THE CLEAN READ). No sound (mondo's ruling).

**THE SPELL POLISH PROBE (11-28):** `MAP=prebuilt_training RACE=<race> GENDER=<g> ACTS=<spell ids> MARKS=150,500,900,1400 SLOW=0.2 FLAGS=NOCINE TAG=<tag> node playtest_spellpolish.js`
casts each spell for real on a staged board and writes `shots/spellpolish/<TAG>_<spell>_<ms>.png` (marks = ms after the cast on the slowed
clock) + a `FIRE` line listing every effect beat the cast fired. The Music Producer gets a full song (`PICK=<value>` = the picker's choice).
`FX=burst:<id>,windup:<id>,geom:<key>` fires a beat alone. A sheet of a run: `python3 spell-polish/thread3/tools/sheet.py shots/spellpolish <tag> out.jpg`.
## THE HUMANS, GUNS AND TECH POLISH (2026-12-03, spell polish thread 7; plan: Claude Doc "Spell Polish Audit and Plan")
mondo 11-28: "go for it, dont worry about the seven 2d only races at all and dont make any code generated sounds".
The 42 weak spells of the Gangster, Marksman, Quarterback, Homosapien, Ki Fighter, Mad Scientist, AI, Politician, Conspiracy Theorist,
Ninja, Cheerleader, Barbarella, Glitch, Bunny Girl and V-Tuber. Code: three-vfx-effects.js block "THE HUMANS, GUNS AND TECH POLISH"
(right after THE SHOWBIZ AND VICE POLISH). Kill switch `window.EW_NO_HGT_VFX` (the old looks come back). No rule or number changed, no sound.
- WIRING (no edit to fire()): `_HG_BURST` (spell -> `_PZ_SIGS.hg*`) wraps `_CHPG_ON_BURST[id]`, `_HG_WINDUP` wraps `_BUG_ON_WINDUP[id]`;
  an older look on the same id is kept and runs when the switch is on. Both ride the relayed windup / burst (online.js), so the guest
  draws the same (RULE #2). The plain ring / element hit goes quiet (`svQuiet_fx`) for every row but three whose old hit is part of
  the look: Drive-By (the car), Clone Jutsu (the clones), Flat Earth (the flattened ground). Travels (bolt, beam, teleport, ride) stay.
- NAMES: the block's helpers are `_hg*` beside the HOURGLASS block's (`_HG_FORM`, `_hgOff`): its kill-switch test is `_hgtOff`, never
  `_hgOff` (a second `function _hgOff` in the same scope silently replaced the hourglass one; caught before shipping).
- PROPS, all models already in the game (`_HG_FILES` -> `_WPN_MODELS.hg_*`, warmed for a race on the board by `_HG_RACE_PROPS`):
  pistol casing, ammo box, magazines (PizzaDoggy), binoculars, the VHS shop chalkboard (the Audible's play), operating table, cryo tube
  (the Cloning Machine: `vat_resurrection` is a statue, not a vat), battery, CPU fan, church podium + microphone (Filibuster), document
  icon, metal suitcase + cash (Black Budget), fallen log (Kawarimi), megaphone (Ready? OK!), retro ray gun (Stun Ray), meal tray,
  bottle; plus `bullet`, `football`, `spear`, `fist`, `teslaCoil`, `syringe`, `sv_monitor`, `sv_chips`, `sv_cards`, `sv_heart`.
  NO Meshy order. The tin foil hat is a crumpled cone in a drawn foil sheet (a real model would be a later ask).
- DRAWN SHEETS: `_hgTex(k)` (crack, boot print, bullet hole, EKG, X / O / arrows of a play, yard line, reticle, flame, bolt, pixel
  heart, scan lines, static, loop, grid, digits, the long shadow, tape, BSOD, flat earth, foil, page, bill). A sheet used as a dark
  shape goes in as `alphaMap` (as `map` with a black colour it drew a black box: the Underdog's shadow).
- CAST CLIPS (data.js `animClip`, comment "THE HUMANS, GUNS AND TECH POLISH (12-03)", 25 rows, libs 7 to 13, the strike on the hit):
  Curb Stomp Angry_Stomp, Rangefinder Torch_Look_Around, QB Sneak Crouch_and_Push_Forward, Audible Cheer_with_One_Hand_Up, Adrenaline
  Rush Chest_Pound_Taunt, Underdog Spirit Arise, Pep Talk Talk_with_Left_Hand_on_Hip, Indomitable Will Axe_Stance, Flurry Punch_Combo_1,
  Ki Charge Skill_02, Instant Transmission Head_Hold_in_Pain, Free Energy mage_soell_cast_5, Monster Serum Right_Uppercut_from_Guard,
  Overcalculate Agree_Gesture, Recursive Loop mage_soell_cast_8, Filibuster Stand_Talking_Angry, Black Budget Walking_with_Phone, Tin
  Foil Hat Look_Around_Dumbfounded, Kawarimi Block4 (its `animVerb: 'stealth'` came off: a verb beats a clip), Gravity Boots
  Thomas_Flair_to_Jump_Up, Plasma Whip Weapon_Combo, Cut Off High_Kick, Double Down Push_Forward_and_Stop, Kawaii Beam
  Cherish_Pop_Dance, Scene Change Jazz_Hands. The other 17 keep the cast they had (own clip already, or a gun / move cast by rule).
- THE PROBE: `playtest_spellpolish.js` (a ranged buff now aims at the friend, not the foe). Its `FX=` mode does NOT draw this block's
  looks (not found why): check them with real casts (`ACTS=`). Scene Change needs a projector: `ACTS=nrHoloProjector,nrSceneChange`.
  Sheets before / after: project files `spell-polish/thread7/`.
- LATER PASSES STILL DRAW: the L4 / L5 passes further down the file are wired AFTER this block and also own a look for Curb Stomp,
  Drive-By, Blitz, Rangefinder, Incendiary Rounds, Audible, Adrenaline Rush, Pep Talk, Monster Serum, Cloning Machine, Overcalculate,
  Recursive Loop, Black Budget, Flat Earth and Clone Jutsu: both draw, and the sheets show the two together. Only Tin Foil Hat's L4
  cone is switched off (a second, oversized hat), by a `setTimeout(0)` at the block's end, because that pass is wired later.
- OPEN: mondo's look. Rangefinder still shows the rule's rune circle under the new range ticks; Pep Talk and Monster Serum land on a
  friend the cast camera may not frame.

## THE TRADES (2026-11-28, spell polish thread 1, "Polish the trades' spells")
mondo 11-28: bring every spell that only had the generic element hit + stock cast up to par. This pass: the MECHANIC, JANITOR,
TRUCKER, FARMER and CAMERAMAN, 24 spells, all "generic only" in the audit (project files `spell-polish/spell_audit.csv`).
- THE BLOCK: three-vfx-effects.js "THE TRADES" (before THE ORIGAMI GIRL), prefix `_td`. One hook in fire() next to `_hmStage`:
  `_tdStage(intent, spellId, params)` rides `windup` (the travel, timed by `holdMs` to land on the hit) and `burst` (the hit look,
  `_PZ_SIGS[id]`, once per 300 ms). Both are relayed by online.js, so the guest sees them (RULE #2). The windup's params (uid, sx,
  sy, holdMs, tiles, plants, On Camera faces) are kept in `_TD_LAST[id]` and merged into the burst. The plain element hit is
  silenced (`SPELL_MAP[id]` -> `lmxQuiet_fx`). Kill switch `window.EW_NO_TRADES_VFX`. No sound cues (mondo 11-28).
- THE PROPS load only when one of the five is in the fight: `_tdScan()` (from `_spellLibWarm` and any windup, at most every 4 s)
  registers that race's `_TD_PROPS` rows in `_WPN_MODELS` and loads them. `_tdProp(key, size, {fit:'h', foot})` clones one on
  UNLIT basic materials (its own bake, `_TD_GAIN` lifts the dark Meshy bakes): a lit clone in the effects scene drew near black.
  Four new Meshy props for this pass (R2 `Assets/fx/spell_props/trades/{oil_can,bleach_bottle,semi_cab,air_horn}.glb`, sources
  + concepts in project files `spell-polish/thread1/`); the rest are props already on R2 that no spell used (tire stack, tool
  chest, mop bucket, wet floor sign, container, cardboard box, field radio, pitchfork, hay bale, corn, clapperboard, studio camera,
  plus misc `bank_cash` and `moon`). The wrench rides in the hand on the windup (`_HELD_PROPS.nrWrenchThrow`).
- SCALE: a square is 3.5 m, a body about half of it. `_tdBs(uid, x, y)` = the unit's height in world units (renderer's metre x
  1.7): held, thrown and worn things are sized by it; floor work (puddles, tape, furrows) by the square.
- CAST CLIPS: 16 rows got `animClip` (data.js comment `THE TRADES (11-28)`), e.g. Wrench Throw baseball_pitching, Mop Swing
  Left_Slash, Mop Up Axe_Spin_Attack, Cleanup on Aisle 4 Jump_and_Slam_Back_Down, Pitchfork Jab Punch_Forward_with_Both_Fists,
  Zoom In Lower_Weapon_Look_Raise, Photographic Evidence Mirror_Viewing; the seven that already had one kept it; Jackknife is a dash.
- THE PROBE: `playtest_trades.js` (TAG, ACTS, MARKS, ZOOM, SLOW, GPU, FLAGS, TILT/YAW; four races a run, the party is 4); sheets
  with project files `spell-polish/thread1/sheet.py`; before / after sheets in `spell-polish/thread1/{before,after}/`.
- Open: the Meshy semi cab's front is guessed (`_TD_SEMI_YAW`), the horn's too (`_TD_HORN_YAW`); turn them if a capture shows
  one driving backwards.

## THE GENERAL'S JETS — the military pack's F-15 and F-22 in his air strikes (2026-11-30)
mondo 11-30: "add these military vehicles ... and also for the general's spell". three-vfx-effects.js `_WPN_MODELS.milF15` / `milF22` =
BitSoft's jets (the files on Area 51's hangar apron, nose on +Z, no tweak). `_finJetMeshy(ts, color, key)`: a strike that names a key flies
that jet once it has streamed, the Meshy F-22 (`jet`) until then. Decapitation Strike (`_goDecapitation3D`) = a pair of F-15s; Air Support
(`_sigAirSupport3D`, his finisher) = the lead F-15 drops, the wingman F-22 comes down. Nothing else changed: the same paths, heights,
bombs, burners, timings and relays (the host already relays both); every other race's flyover keeps the Meshy F-22. A General on the board
moves the two files to the front of the match's drip warm. Not seen in a browser cast (the change is which model the same holder wears);
the two files are seen on screen in Area 51.

## THE ROCK SPIRES (2026-12-01)
mondo (on the Golem's builder sheet, the Quake tile): "see these spiky rock triangle things? can we ... replace those for all
earth spells that use them? They dont look good visually compared to the other rock effects."
- The two builders that raised five-sided cones are rocks now: `_eaSpikes` (the earth pass: every earth spell's burst behind the
  body, Rockslide's cliff, Petrify's crust, Spike Trap's caster tell + fallback) and `_capSpikes` (the capstone spikes: Quake,
  Rampart, Stone Drop, Colossal Crush, Giant Smash, Primal Smash).
- The rock: `_eaSpire(sand, v)` merges the model's meshes into one geometry in the cone's unit frame (base y 0, 1 tall, radius 1),
  three turns of it so a ring is not one rock repeated, shared (`_ew_shared`). Stone = Meshy granite `edge_rock_gran_b`
  (`_WPN_MODELS.rockSpire`), sand spells = PSX desert sandstone `wdes_rock_3` (`rockSpireSand`); both in their own texture.
  `_eaSpikes` keeps its MeshBasic + baked light (colour lift 1.22), opacity follows the caller's stone material; `_capSpikes` keeps
  its lit MeshStandard, glow included.
- Warm: both keys sit in `_WPN_DRIP_FIRST`, and every earth windup calls `_eaSpireWarm()`. Until a file lands the spike is the kit's
  stretched stone (`_eaSpikeGeo`, a dodecahedron), never a cone.
- Proof: `/mnt/project-files/earth-rock-spires/earth_spikes_before_after.jpg` (playtest_golem_stage.js).

## THE REAL WATER (2026-12-01, three-vfx.js + three-vfx-effects.js)
mondo: "compared to fire, earth, and electricity, water has the least realistic and least impressive looking visuals of the
elements. Sure it follows all those riot vfx guidelines, but i still think it can be made to look more realistic and better vfx."
The audit (57 spells with `element: 'water'`): two shared things made every one of them look fake.
- **The drops were stars.** `water-splash` (every water spell throws it, 100+ calls) was an ADDED blue blob with a crown of
  spikes: a spray of them read as sparkles / snow, a glow, not water. Now (three-vfx.js `_wrDrop`) it is a bead of water drawn
  normally, small (r 0.2 of the cell): a clear centre, a darker rim, a refracted crescent, a hard sun glint (a big flat bead read as a
  pale disc on the builder stage); the streak still pulls it into a falling streak.
- **The spray was frost.** Water's spray borrowed the ice pass's added `frost-mist`. New sprite `water-mist` (`_wrMist`): a painted
  spray puff (three blue-to-white lobed bands, soft rim, a sprinkle of fine drops), drawn normally, kept see-through (alpha 0.38)
  so a stack never hides a body. three-vfx-effects.js `_WVM` names it: `_wvMist`, the water theme's trail, the water layers
  (tint `0xd8f2ff` / `_WV.spray` / `0x5fb8f0`), Deluge, Jelly Sting, the capstone splashes.
- **The water was flat paint.** Every body of water THE WATER PASS kit builds (`_wvWaterMat`: the stream, the wave, the ring wave,
  the whirlpool rim, the geysers, the gathered ball; the splash crown of `_wvMark`) is now `_wvGlossMat`: a lit MeshStandard
  surface with a mirrored sky (`_wvEnvTex`, equirect canvas: sky, sun, dark sea), a moving ripple normal sheet (`_wvNormTex`,
  scrolled by `_wvFlow`) for running glints, a skin with soft flow streaks + foam flecks (`_wvWaterTexReal`, no cartoon net) and a
  wave face whose crest is lacy foam (`_wvWaveTexReal`; the back slope fades to see-through so a ring wave is a crest, not a
  disc; the ring profile is 0.22 wide, was 0.32). LIGHT BUDGET: a white lit sheet washed to white under the battle lights
  from above (Tidal Slam's ring went white, the Tsunami wall a pale slab), so the diffuse is dark (`0x46648c`) and most of the
  colour is the sheet lighting itself (emissive 0.62); the gloss puts the glints on top. `_wvGlossTint` = the same for a mesh with
  its own vertex colours (the Tsunami wall: deep blue up the face, foam only on the crest, its churn glow at 0.16).
- **Signatures:** Water Jet / Spout: a fuller jet (r 0.085), no glowing white ball on its head, a veil of spray off it, a burst of
  drops + spray where it lands. Geysers (Maelstrom, Depth Charge, Poseidon's Wrath, Call of the Deep): the top is spray breaking off
  the column, not a white glow ball. Tsunami: the wall + swell are glossy water.
- Rules kept: nothing new over the body (the mist is see-through; crown, columns, spikes where they were), team colours untouched
  (they are the hit marks, not the water), no bloom, online = the same fire() calls (RULE #2), no spell removed.
- SWITCH: `window.EW_NO_REAL_WATER = true` (or localStorage `ew_realwater` = `off`) = the old water (materials live on new
  casts; the drop / spray sheets and `_WVM` at load).
- Proof: `/mnt/project-files/water-realism/` (same spell audit board through the HUD, camera closer in, before = main `adbae7d`).
  Harness: `docs/plans/vfx-cleanup/tools/harness/` with `--opts '{"<id>":{"pre":"state.userZoomScale=2.6"}}' --dense` (the zoom
  pre brings the camera in; the batch default 0.46 is too far to judge a look). Builder stage: `playtest_water_stage.js`.

## THE DUAL TECH SET PIECES (2026-12-02, mondo: "crusader's charge combo attack still uses code generated spears ... you never touch the combo attacks? why?? please improve all of the combo attacks ... demiurge and entropy strikes are the standard" + "for a combo attack, they go by way too fast")
- WHY EVERY PASS MISSED THEM: a combo is not a spell. The 21 rows of data.js `COMBO_REGISTRY` fire through battle.js `doComboAttack` →
  `_comboPlayPresentation` (relayed `combo-cine`), never `doSpell`, `VFX3D.fire`, `_fireStage` or `SPELL_MAP`. The VFX sweep's spell table
  (986 castable spells), the element passes (hooks on `_fireStage`) and the spell probes all walk the spell list, so no pass ever met
  one. Their looks were stock `sig*` shapes in the TYPE colour (Crusader's Charge = `_sigSpearPrison3D` without `model: true`: the
  code-drawn spears). Fixed for the future: the READ FIRST line at the top of this file, owner-rules.md §3, the CLAUDE.md index row.
- THE PIECES (three-vfx-effects.js "THE DUAL TECH SET PIECES", `COMBO_PIECES[name](L, F)`, props per piece `COMBO_PIECES_PROPS`): one
  group on ONE clock from the launch (el 0) through the hit (`L.dt`) and its tail; beats on that clock (`_cbAt`), so the landing keeps
  step with the piece. Every piece is made of mondo's R2 props through `_npInst` (`_WPN_MODELS`): Celestial Chorus 4 trumpets · Abyssal
  Pact 5 candles + 3 skulls on a pentagram (blood moon) · Reality Fracture 9 crystal shards · System Override 2 tesla coils + arcs ·
  Combined Arms 2 revolvers + bullets + the master sword · Cosmic Convergence 2 UFOs + beams (lunar eclipse) · Twilight Reckoning 2
  great swords (solar eclipse) · Purifying Pulse the cross + the bible + the tide · Holy Ordnance 3 missiles on painted marks ·
  Crusader's Charge 6 of mondo's spears + the lance (the spear FBX) · Astral Judgment a constellation, its stars fall as the asteroids
  (lunar eclipse) · Chaos Eruption 6 granite spires (blood moon) · Dark Protocol the skull + 3 syringes · Blood Pact 2 swords (blood
  moon) · Void Rift the black blob out of a rift (lunar eclipse) · Glitch Bomb the grenade · Primal Surge the fangs + spires · Dimensional
  Tear 2 portals + an asteroid · Tactical Strike the F-15 + its missile + the partner's laser · Plasma Cascade 2 plasma guns · Hybrid
  Assault 4 throwing knives, one a hit, + the sword on the last. A prop still streaming is left out (NO STAND-INS); `comboWarm` at the
  cut-in page and the match drip (`_cbWarmBoard`, the board's pairs first) load them.
- SIDE COLOUR: every glow, ring, beam, arc, trail and the casters' seals (`comboCasterSeal`, was the type colour + a white-core pillar)
  are the initiator's seat colour as this screen sees it (own cyan-blue `0x1deeff`, other side pink `0xfd1674` / orange `0xff7a2a`);
  the props keep their own textures. Hybrid Assault's per-hit crescents too. No screen-wide flash (the old recipes' are off with them).
- THE PACE (battle.js `_comboPaced`, host-decided, relayed): page 1750 → 2200 ms, launch → hit = `travelMs` 1300 (was 260-600 by
  distance), the look at the aftermath 1150 → 1500, the flurry gap 420 → 560 (`_comboHitGap`, the director's row reads it too). The camera
  relay now carries `travelMs` (online.js). The director rows (`COMBO_DIRECTOR_SHOTS`) scale with the longer span by themselves.
- Online: the piece runs inside `_comboPlayPresentation` (the guest gets it through `combo-cine`, each screen its own fog and colour).
- Off (the old looks AND the old pace): `window.EW_NO_COMBO_PIECES = true`. Read-out `window.__cbStat()` (launch, hit, props drawn / missing).
- Probe: `SLOW=0.2 COMBOS=all TIMES=l900,h120 TAG=x node playtest_combos.js` (a real VS CPU match; `lN` = N ms after the launch, `hN`
  after the hit, on the page's own clock; `SLOW` is needed in the cloud: at 1-2 fps the timers run ahead of the frames).

## SHOW IT, DON'T SAY IT — THE FINISHER TEXT PASS (2026-12-02)
mondo: "a lot of them have a lot of unnecessary text on the screen, like catgirl's nine lives listing every way she died ... would
rather we show it, not say it ... the only one i have actually liked is 'No Witnesses' for the sedan's finisher, keep that."
- battle.js `_finKeepText(def, html)`: every finisher's screen caption (`c.insert` in `_FIN_DIRECTORS`, 599 of them) is OFF; the one
  kept is the Sedan's (`fin_honda_civic`) NO WITNESSES. `window.EW_FIN_TEXT = true` = every old caption + the old banner.
- THE SLANTED BARS (mondo 12-02, his design): a finisher has no centre banner; its letterbox bars are tilted 1.8 deg (deepest at
  the bottom left) and the kicker + name sit in the bottom bar's left, never over the board (styles-cinematic.css "THE SLANTED
  BARS", battle.js `_ewsShowBanner` `.ews-fin-name`). The cut-in name slam stays. Entropy Strikes are untouched.
- NO CODE-MADE 3D MODELS in the pass (mondo 12-02: "not trying to replace text slop with 3d slop"): replace words with particles,
  light, the camera, or R2 pack props textured from the packs. A floating word is cut with three-vfx-effects.js `_finMute()`.
- Kept as symbols, not words: music notes (♪), sleep zzz, the machine elves' glyphs.
- The floating 3D words (`_finTextSprite` / `_finTextTex` in the `_sig*3D` set pieces) go batch by batch, each replaced by VFX that
  shows the moment; the list + batches = `docs/plans/finisher-text/AUDIT.md`. Side colour for a finisher's own effects:
  three-vfx-effects.js `_finSideCol(cx, cy)` (viewer's side cyan-blue, the other pink-orange).
- Nine Lives: the "9 LIVES" counter is now nine soul flames round the tile, one snuffing out per fall. Three Wishes: each wish
  is a wisp of light from the victim to the djinn's snap; the third holds the victim in a still ring of motes (no ⏸).
- BATCH 2 done 12-02: the floating words of Three Wishes, The Bridge, Corrupted Save (the bar alone, magenta at 99 %), The Dose,
  Nobody, Orbital Drop, The Fall, Baphomet's Rite, Half Measures, The Wave, The Watchers' Verdict are cut.
- A NEW finisher: no captions, no floating words; show it. Florida Man's news chrome on his SPELLS is a different system (stays).
- Probe: `RACE=catgirl TIMES=3500,6000 [FLAGS=EW_FIN_TEXT] TAG=x node playtest_finishers.js` -> shots/finishers/.
- BATCH 1 (12-02, worldCleave … wearingYou, 46 set pieces): every floating word in it is gone. The kit, all canvas-drawn and
  letter-free (three-vfx-effects.js under `_finTextTex`): `_finPicTex(key,w,h,draw)` (cached), `_finScribbleTex` (illegible pen rows:
  the Naughty List with one row ringed red, the gift tag, the Boot Hill coffin plate, the Contract's fine print + its burning
  signature scrawl), `_finHeartTex` (Kiss of Death), `_finLipsTex` (Femme Fatale), `_finEyeGlyphTex` (Pyramid Scheme's faces),
  `_finLockTex` (Ordnance's lock-on brackets), `_finTowerCardTex` (The Tower's face: a painted tower struck by lightning).
  Beats that replace words: Shrink Ray = the anvil's shadow spreads on the tile + a green pop (no SIZE / ACME); Thousand Cuts = each
  cut leaves a scar line, a thickening cage that flares at the click (no tally); Danger Close = a red smoke flare on the painted
  tile; Abracadabra = gold burst + spotlight + sparkle confetti (no TA-DA); Fee Fi Fo Fum = four ground booms widening; Factory
  Reset = a dying cyan power light, glowing call-out nodes, a loading RING filling on the grid; Bone Rattle = music notes off the
  chorus; Blurry Footage / Unmasking / Sleep Paralysis = a red record / on-air / alarm-clock light; Ack Ack Ack = the howls seen
  (eye flares, red rings out of the hood). Changeling / Be Not Afraid / Compactor / Possessed Photo / Pile-On / the pyramids' card:
  the words simply went (the set piece already shows it). mondo 12-02: NO new code-built 3D models in finishers unless textured
  from the packs and sure to look good; use R2 props, particles, light and camera.
- BATCH 3 (theDrain → avalanche): the 3D words are gone from 15 set pieces. What shows it now: The Drain = the last drop falls
  alone and splashes (side-colour ring); Event Horizon = one side-colour spark left where the hole was, shrinking out; Heat
  Death = frost glitter creeping out from the feet, a side-colour ring when it is full; Up Up And Away = a side-colour burst
  at the let-go, air streaks rushing up past the faller, a vapour ring at terminal speed; Air Support = a side-colour MARKER
  SMOKE on the target (danger close); Decommissioned = a red reject stamp in ink on the lid + a barcode label flat on the
  crate, the flue coughs side colour; No Mercy = the CC cards are a strobe (three side-colour flashes light the silhouettes,
  the fourth beat is stillness); Wake Up Sheeple = wordless evidence (photo, clipping, circled index card, map with an X),
  the verdict is the victim's photo circled in red slammed onto the shut board; Motion Carries = ticked ballots, a side-
  colour flare when the last lands (no tally, no EXPELLED); Extinction = the reticle is the aim, the plate is a real fossil;
  Hoard = the gold gleams once + a side-colour ring; Garden Variety = clippings spray; Avalanche = the flag; Nessie = the
  photo with no words on it. Kept as real objects: the Grave Robbery headstone, the By Order Of decree and the Prophecy
  scroll. The paper props are three-vfx-effects.js `_finMarkTex(kind)`. mondo 12-02: NO code-made 3D shapes as a
  replacement ("not trying to replace text slop with 3d slop"): particles, rings, light, camera, or R2 pack props.
- BATCH 4 (spaceDisco → farewellTour, 22 set pieces): every floating word replaced, NO new code-made 3D shapes (mondo 12-02: "not
  trying to replace text slop with 3d slop"); the beats are side-colour light, particles and rings only. Kept: Recruited's headstone
  engraving and Book 'Em's evidence-tent number (words on a real object), Farewell Tour's ♪ notes (the song, not words). What shows
  each moment now: WE ARE MANY = the nine masks' eyes flare as one + a ring; Eruption's NO. = a last roar out of the crater; the
  gallery plaque = a glint across the plinth; AND THE NEXT ONE = three more walls burst further down the line; LEND ME YOUR ENERGY
  = the fighter's hands + a ground ring glow; IT WAS BEAUTY = a pale moon behind the summit; NO THREAD = a red thread spooled behind
  the runner SNAPS halfway; YOU START MONDAY = a side-colour leash from the risen body to the necromancer; THE ANGLES ARE WRONG = a
  side-colour frame that folds the other way; TOUCHDOWN = confetti; THEN THE ARROW THAT SPLIT IT = the gold flashes per split;
  MORPHIN TIME = five colour beams; WE ARE VENOM = two heartbeats; CHOSEN = a glow riding with the body; ψ → 0 = a glow squeezed to
  a point; THE WHOLE CLIP = the last flash + brass spray; HOLD OUT YOUR HAND = a glint down the ruler; DETENTION = a closing ring;
  the rights = a ring pinning the victim, BOOKED = two mugshot flashes (the citation slip is gone); the Bloom's counter = a wider ring
  per growth; THE FAMILY IS WAITING = a ring joining the seats, ONE MORE ROBE = a glow at the new robe; Farewell Tour = a pink glow
  in place of the banner, a ring when the spot finds the victim, the spot's pool irises out in place of SOLD OUT.

## THE STAGE UNIT: EVERY SPELL ON THE PARTY BUILDER STAGE AS IN BATTLE (2026-12-03)
mondo 12-03: "every single character, their abilities need to display properly when i hover over their spells in the party builder.
That means for units like time cop he needs to change to the sheriff and the cop. Just like in battle."
WHY THEY WERE MISSING: the builder's hover plays `EWCharViewer.previewSpell` (three-renderer.js `_cvPreviewSpell`) on the viewer's own
model. It fired the spell's VFX intents, but (1) the form swaps live in battle.js `UNIT_ANIM_OVERRIDES` (castSprite → the def's
`overrideForms`), which only the board read; (2) every race's body work (`ThreeRenderer.shapeAct / nsAct / tgAct / wingAct / demiAct /
hairAct / ckAct / oriAct / bkAct ...` and the ticks after the clip) looks a unit up by uid in `unitEntries`, and the stage params had
no uid and the stage frame ran none of the ticks; (3) some race moves are fired by battle.js itself at a cast (`_nsBeginCast`,
`_ckAct`, `_ogAct`), never by the spell's VFX. Only the Origami fold, the Actor's costumes and the Golem's pieces had stage copies.
THE FIX, one shared path, no per-unit stage copies:
- THE STAGE'S FORMS: battle.js `window.ewStageCastLook(race, gender, cur, stance, spell)` asks the same `UNIT_ANIM_OVERRIDES` row
  (castSprite, applyTo, revertAfter, formSprites + the transform rows' stance carriers); `_cvPreviewSpell` swaps the hero to
  `overrideForms[look]` first (`_cvFormSwap`, the Actor's path made general), then plays the beat in that body. The form stays on (no
  revertAfter = until a cast of another form), a revertAfter race goes back after the beat. The form's model loads on its first
  hover (its own GLB, cached after). Covers the Time Cop, Chess Piece, Topiary, Hourglass, Actor, every alien ship, the Sentai, the
  Sedan's robot.
- THE STAGE UNIT: the hero is a unit entry (`v.ent`: model, group = the stage, modelDef, mixer, actions, `_ew_curAnim` = the playing
  slot, `_ew_ts` = the stage's square, `_ew_cam` = the stage camera) answering to uid `CV_STAGE_UID` ('__cvStage') through `_ue(id)` /
  `_ueHas(id)` (every `unitEntries.get/has` in three-renderer.js goes through them) and `_findUnit` (its unit `v.unit`: alive, its
  statuses). It is never in `unitEntries`: no board loop, fog, cull or pick sees it. The stage params carry `uid: CV_STAGE_UID`, so
  every body act the VFX already fires lands on the hero.
- THE BODY TICKS: the board's per-race ticks after the clip are one function pair, `_unitBodyTicksA/B(entry, uid, dt, now)`, run by
  `_updateUnitModels` for each unit and by `_cvFrame` for the hero; the moves beside a body (`_unitWorldTicks`: the sign tube, the
  folds, the cuts) tick from the stage only while no board ticks them. The stage also moves the anim clock (`_tickAnimClock`).
- THE STAGE'S HELD LOOKS + CAST ACTS: battle.js `window.ewStageCastStatus(race, spell)` = the statuses a cast leaves on its caster that
  its body shows (self `statusEffects`, `selfStatusAfter`, the Tangram's shapes), put on `v.unit` at the hit and held 1.8 s past the
  beat; `window.ewStageCastActs(race, spell)` = the race moves battle fires at a cast (the Neon Sign Girl's tube shapes, the Claymation
  Kid's Hand + hops, Pick a Number's roll), fired on the hero at 'cast' / 'hit'. A new race that fires its own `VFX3D.fire('xxact')`
  from battle.js at a cast adds its line to `ewStageCastActs`.
- Sizes + places on the stage: a body act sizes off `_entTs(e)` (not `CONFIG.tileSize`), turns to `_entCam(e)`, and a tile of the
  stage is `(tx * ts, 0, ty * ts)` (`_nsTileAt(x, y, e)`). Ported so far: the sign tube, the Claymation Kid's height + Hand, the
  Tangram, the Hollow's masks, the Origami's fight shapes. The board's own Origami act stands down on the stage while the stage's
  own fold runs (`_oriAct`).
- Dispose: the stage unit's recs end with the model (`_cvEntEnd`: shape keys, the sign tube, the folds); parts a tick hangs on the
  model go with it.
Probes (repo-only): `playtest_stage_forms.js` (one race, every spell shot at marks), `playtest_stage_audit.js` (every race, every spell,
errors + no-preview listed to shots/stage/audit-<w>.json, WORKERS=3).

## THE BEASTS AND THE UNDEAD (2026-12-03, spell polish thread 5 "Polish beast and undead spells"; plan: Claude Doc "Spell Polish Audit and Plan")
mondo: "go for it, dont worry about the seven 2d only races at all and dont make any code generated sounds".
The weak rows of the Werewolf, Vampire, Zombie, Ghoul, Catgirl, King Kong, Dinosaur, Rat and Antperson. Code: three-vfx-effects.js block
"🐺🧛🧟 THE BEASTS AND THE UNDEAD" (right after THE VFX SWEEP B8a). Kill switch `window.EW_NO_BU_VFX` (every old look comes back with it).
- WIRING (no edit to fire()): travels in `_BUG_ON_WINDUP[id]` (`_BU_WIND`, timed by holdMs), hits in `_CHPG_ON_BURST[id]` (`_BU_HIT`; Ninefold
  Scratch draws on every one of its nine hits, `_BU_MULTI`), the two escapes in `_ESC_LOOKS` (Corpse Crawl, Nimble Dodge), the Stampede's
  prints on `raceApexCharge:dash`, Fifty Times' landing on `sigFiftyTimes:throw`. All of these ride the relayed staging beats (RULE #2).
  No sound cue anywhere (mondo 11-28).
- THE MUTES (`_BU_MUTE`): the older shared look of each replaced row draws nothing while the pass is on: its `_spell3DGeometry` /
  `_GO_SIG` / `_GO_LAND` entry (the one pair of giant red jaws `_sigJawsBite3D` that six of these rows wore, the bracket overlays) and its
  mapped element hit (`lmxQuiet_fx`). Howl, Apex Roar and Chest Pound also skip THE SONIC PASS (`_snStage` is wrapped: the stacked white
  rings and the music note), and Howl + Go Ape left `_POWER_AURA_SPELLS` (the plain aura column). Bolts, beams, drain hops and the
  teleport of a row are kept.
- PROPS (models already on R2, `_WPN_MODELS` keys, matte): the moon (`buMoon`, Meshy realistic moon), pine coffin + its lid (`buCoffin`,
  `buLid`, traps pack), three tombstones + a grave (`buTomb1-3`, `buGrave`), meat and a heart (`buMeat`, `buHeart`), mondo's `fangs`
  (every jaw: sized and coloured per biter, hinged at the back of the mouth, `_buJaws`), `femur` / `ulna` / `skull`, the smoke canister
  (`grenade`), and the rigged animals `_animal('wolf' | 'rat' | 'crow')` + `_bug('ant')`. A race on the board streams its props first
  (`_BU_RACE_PROPS` / `_BU_RACE_ANIMALS` -> `_wpnDrip`); a prop still streaming draws nothing (NO STAND-INS). NO NEW MESHY MODEL, no
  credits spent. Drawn sheets (canvas, white, the material colours them): claw rakes (3 / 4 / 5 claws), the wolf's and the cat's paw
  print, the three-toed print, puncture pair, kiss, howl crescent, veins, floor stain, cracks, incisors, mandible, bat wing, thread, gash,
  leaf, fur tuft.
- THE CASTS (data.js `animClip`; lib 8 = MAL5 unless said; strikeAt = the arm's or head's peak on the clip's stick sheet; all under THE
  1400 MS CAP): Pounce `Attack`, Howl `victory` (head thrown back), Bite `Crouch_and_Push_Forward` (13), Blood Frenzy
  `Triple_Combo_Attack`, Mist Form `Rightward_Spin` (10), Bat Swarm `Cheer_with_One_Hand_Up` (13), Thrall Bite `Gentlemans_Bow`, Zombie
  Rush `Weapon_Combo`, Infect `Step_Forward_and_Push` (9), Outbreak `Head_Hold_in_Pain` (9), Ghoulish Bite `Push_Forward_and_Stop` (13),
  Frenzy `Double_Combo_Attack`, Corpse Crawl `Male_Bend_Over_Pick_Up` (13), Love Bite `Punch_Combo_3` (13), Ninefold Scratch
  `Punch_Combo_1` (13), Nimble Dodge `Quick_Step_and_Spin_Dodge`, Chest Pound `Chest_Pound_Taunt`, Go Ape `Side_jumps_in_horse_stance`
  (10), Car Toss `Crouch_Charge_and_Throw`, Apex Roar `Angry_Stomp`, Jurassic Jaw `Charged_Axe_Chop`, Gnaw `Elbow_Strike`, Plague Bite
  `Weapon_Combo_2`, Infectious Bite `Right_Uppercut_from_Guard`, Formic Acid `mage_soell_cast_8`, Fifty Times `Over_Shoulder_Throw`.
  Kept (their by-rule verb already fits): Lifetap, Smoke Screen, Feral Dive, Stampede, the three breaths.
- THE LOOKS, one line each. WEREWOLF: Pounce = his paw prints stamped down the run, both forepaws rake the body, fur and blood. Howl =
  the moon rises behind him, the howl goes up in crescents, a pale wolf answers beside every friend it reached. Bite = wolf jaws from his
  side, clamp and worry twice. Feral Dive = both sets of claws straight down, the floor cracks. Blood Frenzy = a red moon, the scent of
  the weakest laid in drops, three rakes. VAMPIRE: Lifetap = two punctures, the blood leaves in a thread of drops to his mouth. Smoke
  Screen = a real canister lobbed, spins on the floor, smoke banks out over the 3x3. Mist Form = he comes apart into bats and mist. Bat
  Swarm = bats pour from the cloak, wheel over the 3x3, drop on each body, go home red. Thrall Bite = the punctures, then four red threads
  from the victim's limbs up to a bat that holds them. ZOMBIE: Zombie Rush = a mouthful torn off, meat, bile, flies. Infect = green veins
  climb the body, boils, flies. Outbreak = patient zero comes down in a pine box, it breaks, the lid spins off, the rot creeps over the
  5x5 and tombstones heave up. GHOUL: Ghoulish Bite = grey-green jaws and a long bone comes out with them. Frenzy = four tearing swipes,
  flesh thrown, the wound left open. Corpse Crawl = down into a grave, a furrow under the floor, up out of another. CATGIRL: Love Bite =
  the kiss, then the two little holes through it, hearts. Ninefold Scratch = one rake a life, a paw lit over the head for each, the
  ninth is both paws. Nimble Dodge = her prints dabbed down the way she went. KING KONG: Chest Pound = a ring off the chest every beat,
  leaves come down, the crows leave. Go Ape = both fists into the floor, it splits, steam. DINOSAUR: Apex Roar = widening crescents from
  the mouth, stones jump, a three-toed print under every friend. Jurassic Jaw = a mouth the size of the square, top row out of the air,
  bottom row up through the floor. Stampede = its prints pressed down the whole run. RAT: Gnaw = yellow incisors chatter on the shin
  five times. Plague Bite = one deep bite, three rats ring the feet, flies, green in the blood. ANTPERSON: Infectious Bite = mandibles
  shut on the waist, ants climb the body in a spiral. Formic Acid = a hard yellow jet the whole line long, sizzling pools left. Fifty
  Times = workers come up in a ring under the lift, the floor cracks where it lands.
- THE PROBE: `playtest_beasts.js` (four races a run: `RACE="werewolf,vampire,zombie,ghoul" ACTS="werewolf:racePounce,..." MARKS=auto
  STEP=200 TAG=a node playtest_beasts.js`; about 5 min to load and 2 min a spell). `MARKS=auto` = eight pictures round the hit, read off
  the cast's own length. It hands its own camera to `ThreeCamera.getCamera`, so a prop a look hangs "behind the body" is behind it in the
  picture too. It clears `_activeZones` between casts (a Smoke Screen left standing put the next target out of sight) and lifts the
  werewolf two levels for Feral Dive (the rule wants height). `GUEST=1` = the guest's screen (only the relayed beats replayed).
## THE ODD BODIES' SPELL POLISH (2026-12-03, spell polish thread 4)
mondo 11-28: "go for it, dont worry about the seven 2d only races at all and dont make any code generated sounds". Thread 4 of the
spell polish plan: the Jellyfish UFO, the Pharaoh, the Deep Sea Diver, the Voidweaver, the Chess Piece, the Honda Civic, the Door Agent
(28 rows of `spell-polish/spell_audit.csv`). The capture sheet came first (project files `spell-polish/thread4/before/`):
- **Left as they are (7):** the Voidweaver's Venom Fang / Dimensional Web / Dimensional Fold (the 11-28 remake gave them the jaws, the
  drawn web, the portal and the clips vwBite / vwWeave / vwFold) and the Door Agent's four (the Door Gun shot and real door models).
- **New look + own cast move (21):** block "THE ODD BODIES' SPELL POLISH" in three-vfx-effects.js (after the showbiz block; kill switch
  `window.EW_NO_OB_VFX`). Travels ride the windup beat (`_OB_WINDUP` -> `_BUG_ON_WINDUP`), hits ride the burst (`_OB_BURST` ->
  `_CHPG_ON_BURST` -> `_PZ_SIGS.ob*`); online.js relays both beats, so the guest sees the same. No sound cues at all.

| Spell | Look | Cast move |
|---|---|---|
| Asp's Kiss | the cobra model rises out of the sand beside the victim, sways, strikes; fang holes + venom | `Gentlemans_Bow` (lib 8) |
| Prepare the Tomb | the gold ankh (new Meshy prop) in his hand, a ring of temple signs, the four canopic jars | `Cheer_with_One_Hand_Up` (lib 13) |
| Eye of Ra | a drawn sun disc with the Eye opens over him, the beam scorches the lane | `Skill_02` (lib 8) |
| Harpoon Gun | the harpoon gun model in her hand, the barbed bolt on a cable, reeled in | `Side_Shot` (lib 8) |
| Depth Charge | the depth charge drum (new Meshy prop) lobbed from her hands; a column of water, a ring wave | `Over_Shoulder_Throw` (lib 8) |
| Pressure Wave | water gathers at her, a wall of water runs the lane with pressure rings | `Crouch_and_Push_Forward` (lib 13) |
| Pincer Claw | a jointed arm with a two-jaw pincer shoots out, shuts, reels | pose `jufClaw` |
| Bioelectric Lash | a whip of lightning from the bell, lichtenberg burn; EVERY JUMP drawn (see below) | pose `jufLash` |
| Jet Pulse | drawn puff rings down the lane, a water jet; a ring wave at the hit | pose `jufJet` |
| Venom Injector | the syringe model raised, levelled, pushed in | pose `jufInject` |
| Abyssal Overload | the bell charges with arcs, then forked bolts to the squares round it | pose `jufOverload` |
| Pawn / Knight / Bishop / Rook / Queen / King | the piece's own attack squares lit as board squares on the windup, its drawn mark and take on the hit | poses `chPawn` … `chKing` |
| Ram Charge | the rev (lamps on the road, back wheels smoking); traffic cones fly off its nose | none (a car) |
| Exhaust Cloud | fat drawn soot puffs roll out of the pipe over the nine squares | none |
| Nitro Boost | two blue flames with shock diamonds at the pipe | none |
| Vehicular Manslaughter | full beam rev; barrels + cones thrown, a chalk outline left on the road | none |

- **The cast moves.** Rigged bodies (Pharaoh, Diver): data.js `animClip`. Boneless bodies: `animSlot` + `animStrikeMs` naming a pose in
  three-renderer.js `_JF_POSES` (jufClaw, jufLash, jufJet, jufInject, jufOverload) and `_CHESS_POSES` (chPawn … chKing: each piece takes
  the way that piece takes). The Civic is a still car model: its "move" is the rev drawn round it.
- **The Lash's jumps.** battle.js fires ONE `chain` beat with the list of bodies only when the spell has a chain mapping: the block
  gives nrBioLash a quiet hop def with `sigChainGeom` (`obLashHop_fx`) and reads the list in `_spell3DGeometry.nrBioLash`.
- **Pulls and dashes.** A pull's burst carries the LANDING square (the windup has the first one: the claw keeps it on the beat,
  `bt.tx`). A dash's burst has sx = tx (the caster has moved): the Civic notes its way on the windup (`_obCarNote`), and its
  self-casts read the facing off the unit (`_obFacing`).
- **Props.** New (Meshy, approved): `Assets/world/props/meshy/spells/ew_sp_ankh.glb`, `ew_sp_depth_charge.glb` (78 credits; sources,
  concepts, tools, before/after sheets in project files `spell-polish/thread4/`). Reused: cobra, canopic_jars, harpoon_gun, syringe,
  traffic cone, traffic barrel. A dark Meshy bake needs `lift` 2+ on the unlit copy (the cobra, the drum).
- **Probe.** `playtest_spellpolish.js` gained `SPOTS` (JSON: per spell `foe` offsets, `tgt` offset, `pre` script) and sends the spare
  units to the far corner. The bishop needs a foe on a free diagonal.
## THE HELL, MIND AND ALIEN POLISH (2026-12-03, spell polish thread 6 "Polish hell, mind and alien spells"; plan: Claude Doc "Spell Polish Audit and Plan")

The weak spells of the Demon, Succubus, Halfdemon, Dreameater, Ghost, Machine Elves, Grey, Martian, Occulus, Telepath and Monarch
(37 rows in `spell-polish/spell_audit.csv`). Code: three-vfx-effects.js block "😈🧠👽 THE HELL, MIND AND ALIEN POLISH" (the last
block before the module's `return {`, so it wins over older registrations). Kill switch `window.EW_NO_HELLMIND_VFX`. No sound was added
(mondo: no code-generated sounds). No rule or number changed. No Meshy order: every prop was already in MODEL_LIST.md.

**The capture sheet decided.** The audit counted L5 looks as 183 characters of code and called them weak; on the sheet some are strong.
KEPT as they are: Hypnotic Pulse (the spiral), Prism Mirror, Pulse Lattice, Probe, Implant (the triangle craft), Trigger Word,
Sleeper Cell (hidden from the enemy: a louder look would give it away). Sheets before and after: project files
`spell-polish/hell-mind-alien/`.

**How a look rides (no edit to `fire()`).** `_hxReg(id, fn, opts)`: ONE function a spell, started on the WINDUP beat
(`_BUG_ON_WINDUP`, `p.holdMs` = the estimate to the hit); the BURST beat (`_CHPG_ON_BURST`) writes the true hit time into the look's
beat (`_hxBeat`: `B.el()`, `B.H()`), so the look's strike lands on the real hit. A burst with no windup plays the look from its hit.
The row's own intents go to the quiet def (`_hxQuiet`; `keep: ['beam']` leaves one). Both beats ride `fire()`, which online.js relays,
so the guest draws the same. A caster the viewer cannot see is never aimed from (`V.blind`). `_hxAlso(id, fn)` lays a look OVER the
one a spell has (its old windup hook still runs): Shadow Infiltration, Tune Frequency, Metamorphosis. Two-beat blinks are wired by hand
(a windup at home, a burst at the far end): Shadow Step (`_hxInkPool`), Mirror Blink (`_hxMirrorPane`).

**The kit.** `_hxStrip` (a drawn band between two points, face to the lens: chain, cord, ray, ribbon), `_hxCard`, `_hxBand` (a sheet
wrapped round a body), `_hxFloor` / `_hxProp` / `_hxSpray` (thread 3's `_sv*`), drawn sheets `_hx*Tex` (parchment, seal, chain,
pentagram, soul wisp, fangs, hand, ink blot, eyes, crack, flame, spiral, eye + lid, brain wave, cloud, frost fern, handprint, sheet
ghost, ray, lamp cone, radar, arrow, bubble, brain, silk, monarch wing, claw, suit shadow, hag, puppeteer's cross, mirror pane, dial,
sheep, Z). Props in `_WPN_MODELS` as `hx_*` (warmed with the other spell props): tombstone, scissors, pillow, moon, saucer, CRT,
chrysalis, soap, anvil, skull, handcuffs, two desert stones; `rockSpire` and `sv_heart` are reused.

**The looks.** Demon: Contract (deed unrolls, signed in blood, wax seal on the hit, chain to his hand), Devour Soul (soul ribbon into
jaws that snap), Hellmouth (each square of the line opens as a throat ringed by stone fangs that shut on the hit; the beam stays),
Shadow Realm (ink pools, eyes, hands that drag down). Succubus: Soul Suck (the kiss flies, a lip print, hearts pour back), Charm (a
heart-headed arrow, a beating heart), Sleep Paralysis (the hag behind the victim, a pillow), Enthrall (puppeteer's cross, strings,
handcuffs). Halfdemon: Demonic Claw (a taloned hand, three burning gashes), Shadow Step (down into ink, up out of ink), Shadow
Infiltration (suit shadows left along the way, one red cut). Dreameater: Dream Siphon (the dream as a cloud with a sheep, drawn in and
swallowed), Cut the Cord (silver cord, scissors shut on the hit), Nightmare Pulse (a cloud with eyes, jaws over the nine squares),
Eternal Slumber (the moon comes down, a pillow, lids close). Ghost: Haunt (a headstone rises, the wisp goes into the back), Cold Spot
(frost ferns square by square, handprints), Boo (a sheet ghost twice a man's height; the victim's soul jumps out and back). Machine
Elves: Mirror Blink (a mirror at each end, broken behind it), Tune Frequency (the spectrum dial under it). Grey: Low Gravity (stones
and dust hang over the patch), Gravity Crush (rings come down, an anvil, cracks). Martian: Heat Ray (sight line, then the ray, a
scorch), Shrink Ray (a tunnel of narrowing rings, hoops close down the body), War of the Worlds (three saucers hold over the zone
with lamps). Occulus: Pupil Shield (a great eye that blinks shut round the ally), Death Gaze (a black ray, a skull). Telepath: Psychic
Barrier (bands of brain wave, a brain over the head), Brainwash (a television with a spiral, the brain washed with soap). Monarch:
Metamorphosis (silk bands, a real chrysalis, monarchs).

**Cast clips** (data.js `animClip`, all unused before, libs 8 to 13): 20 rows tagged `THE HELL, MIND AND ALIEN POLISH (12-03)`.
None on the shared rows (Low Gravity, Gravity Crush, Shrink Ray: other races cast them), none on the Grey (its body is a saucer, no
arms) or the Occulus (its own slots). The strike of each is set to the clip's own hit frame from a stick sheet.
- PROOF (12-04): before / after sheets + the guest sheet + the WebGPU sheet in project files `spell-polish/beasts/`. ONLINE: `GUEST=1` replayed
  only the relayed beats of Howl, Pounce, Corpse Crawl, Bat Swarm and Smoke Screen: the guest's screen drew the same look as the host's.
  WEBGPU (headful, `SLOW=0.05`): the moon, the howl's crescents, the rakes and prints and the bats draw; the Jurassic Jaw pictures came
  after the jaws had gone. That run logged "Destroyed texture 128x128 used in a submit" from the first staging on, before any of these
  spells was cast (the first WebGPU run, same code, logged none): not traced.
- SMALL CHANGES ONLY: Bat Swarm, Mist Form and Lifetap already had a look of their own (bats, coffins, a drain thread); they gained a
  cast clip and details, the picture is close to the old one. Dragon Breath, Dragonfire, Atomic Breath and Car Toss were strong on the
  capture sheet and were left alone.

## THE LONG TAIL (2026-12-04, spell polish thread 9 "the long tail"; plan: Claude Doc "Spell Polish Audit and Plan")

Every race with one or two below-par spells that no other polish thread holds, and the units added after the audit sheet was made
(mondo 12-04: "we have added more units since then"). The audit was run again on the day's code (161 weak rows in 80 races); the
shape-shifters with their own wiring (Black Goo, Claymation, Glass Saint, Hourglass Girl, Neon Sign Girl, Tangram, Topiary) and the
seven 2D-only races are left out. Code: three-vfx-effects.js block "🗡🦖🦣 THE LONG TAIL" (after THE HELL, MIND AND ALIEN POLISH, before
the module's `return {`), one named sub-block a batch. Kill switch `window.EW_NO_LONGTAIL_VFX`. No sound was added (mondo: no
code-generated sounds). No rule or number changed. No Meshy order: every prop was already in MODEL_LIST.md.

**How a look rides.** `_ltReg(id, fn, opts)` is thread 6's `_hxReg` under this block's own switch: ONE function a spell, started on the
WINDUP beat (`_BUG_ON_WINDUP`), told the true hit by the BURST beat (`_CHPG_ON_BURST`); both ride `fire()`, which online.js relays, so
the guest sees the same look. `moved: 1` = a dash: the burst arrives from the square the caster ran to, so it takes any live beat of
that spell. `fn(sx, sy, p, B, V)`; `V.blind` = the caster is in fog (draw only what stands at the target). The kit: `_ltFrame` (the
group at the target + `FT` a square, `u` a body, `A` the caster, `f` / `n` the line and its side), `_ltGo(F, B, tail, ticks, onHit, each)`
(every piece is `tick(el, e, H)`; `e` = ms since the hit), `_ltDecal` / `_ltStand` / `_ltPop` / `_ltSpray` (+ `_ltBlood`, `_ltDust`,
`_ltRocks`, `_ltFeathers`, `_ltFlames`, `_ltPrints`), each with a `when` = ms from the hit or `{ w: share of the wind-up }`.
Props are real files hung on `_WPN_MODELS` (`_LT_FILES`: the Amazon's spear and shield, the greatsword, the icicles) and warmed by
race (`_LT_RACE_PROPS`, `window.EW_LT_WARM`). Measured: the spear lies along X, tip at +X; the greatsword along Y, tip at -Y; the
icicles' tips at -Y (flipped for ground spikes).

**Batch 1, Hyperbolea (20 spells).** Amazon: Spear Thrust (bronze streak down the line, a gash a square), Shield Wall (five real
shields rise in an arc), Javelin (the real spear thrown, left quivering in the floor), Charge of the Steppe (the shield ahead on a dust
wake). Barbarian: Cleave (a steel half-ring over the 3x3), Leap (the greatsword falls point first and stays stuck in a crack), Blood Up
(red crescents, veins, skulls over the provoked), Whirlwind (the real blade orbits twice). Rider: Pounce (prints + two sickle claws),
Tail Sweep, Run Down (prints and dust banks, a hit a body passed), Pack Roar (six raptor heads at the edge), and the four ON-FOOT rows:
Bolas (three rocks on cords, a band shut on the legs), Quick Step (an escape look, `_ESC_LOOKS`), Avenge (a pale raptor head bites
with the blow), Last Stand (crack ring, feather spiral, red pillar). Mammoth: Tusk Toss (two tusks up under the body), Stampede (round
prints, cracks), Trumpet (a wall of blown snow), Quake (white cracks, real icicles up a square).
Cast moves: Charge of the Steppe = slot `castShove`; Bolas = Over_Shoulder_Throw, Quick Step = Roll_Dodge, Avenge = Lunge_Spin_Kick,
Last Stand = Two_Handed_Parry (lib 8). The Mammoth and the mounted Rider keep their own body clips.

**Batch 2, the gate, the witch's kitchen and the helpers (21 spells).** Cherub: Flaming Sword (a burning arc + flame up the body),
Turned Every Way (a wheel of fire, each of the eight squares left burning as it passes), No Admittance (two real swords come down
crossed and stand burning, a gold ring shut round the feet), Four Faces (man, lion, ox, eagle: a gold face a blow, `_ltFaceTex`),
East of Eden (fire down the whole line, one long burn scar). Seraph: Unclean Lips (the live coal laid on the mouth, a brand left),
With Twain He Covered (two wings of light close over it), The Posts of the Door (two stone posts stand up and shake), Purged (the coal
comes down, the dark burns off upward), The Burning One (a face of fire opens over the nine squares). Witch: Familiar (soot and black
feathers), Cauldron (her real pot drops in and boils over a green pool), Hocus Pocus (a band of script tightens three times, green
fire). Wizard: The Last Page (every page wheels round the target and shuts on it), Spellsteal (a lit page pulled out of the head on a
violet thread). Beast Tamer: Call the Lion (long grass parts, prints come out), Sic 'Em (a red paw stamped under it, claws both
sides). Unicorn: Healing Horn. Starfish: Soothe. Bee Queen: Brood (a cell's wax cap bursts). Firefighter: Fireman's Carry (smoke and
hazard tape at both ends).
Cast moves (thread 10 named four of these clips the same morning: a clip has ONE setting, the first row's, so these rows carry
thread 10's trim and strike, copied word for word): Turned Every Way = Double_Blade_Spin, No Admittance = Block1 (lib 8); Four Faces =
Punch_Combo_4, East of Eden = golf_drive, Cauldron = kettlebell_swing, Spellsteal = open_door, Sic 'Em =
Archery_Aim_with_Lateral_Scan (lib 13). The Seraph keeps its own body clips.

**Batch 3, the blessings, the shields and the plain buffs of the older races (20 spells).** Each rode a shared aura (a gold glow, a
blue ring: the same for a priest as for a pirate). Djinn: Wish Granted (lamp smoke round the ally, three stars over the head, one goes
off). Fairy: Sparkle (gold dust shaken over the ally, left twinkling round the feet). Gargoyle: Stoneform (grey courses close up the
body, a crack ring). Juggernaut: Thick Hide (three dark plates from the ground up). Fortune Teller: Seance (pale hands come up in a
ring, blue candle flames). Mermaid: Tidal Blessing (a sleeve of water climbs the ally and breaks over the head). Nephilim: Holy Bulwark
(pillars of gold light round the nine squares, a shield mark a square). Nordic: Light Shield (the seven sisters, a pale lattice drawn
down). Orb of Light: Luminous Shield (red, green and blue rings settle on every ally's square). Pirate: Yo Ho (a rum-gold wave across
the deck). Priest: Blessing (a gold cross drawn stroke by stroke), Prayer (two hands of light laid together, gold bars shut under
them), Absolution (water thrown in three casts, the dark comes off in flakes, white feathers). Seraphim: Rapture (a shaft of light,
rings and feathers go UP). Shadow Entity: Phase Shift (the dark draws in, the eyes go last). Superhero: Invulnerable (a gold star
breaks on the chest, bands of the colours). Robin Hood: Steal from the Rich (coins run from the victim to him), Piercing Arrow (one
green-fletched streak the whole line). Santa: White Christmas (a squall of snow over the nine squares). Virus: Self-Replicate (one
ring pinched into two, the copy pulled across on a thread).
`F.Ht` is the square's top, well over a short body's head: a thing meant to stand AT the head goes at `h * 0.8`, not `h + u * x`
(the cross, the hands and the seven stars first drew a body's height too high).
Written, captured and DROPPED because the look already there was as good or better: Siege Mode (Mech: braces + hazard corners),
Red Eyes (Mothman: two red orbs), Heat Death (Cosmic Wraith: the dome + hazard floor), Summon Sandstorm (a shared row with a twister).

**Batch 4, what the before sheets of the older tail showed (4 spells).** Artist: Self-Portrait (the unveiling: a gilt frame flashes
round the picture, the red cloth drops, flashbulbs). Flower Girl: Hay Fever (a yellow pollen cloud rolls over the 3x3 and settles on
every body). Fairy: Fairy Dust (a glittering ring three squares wide, every friend in it drawn up in a spiral of stars). Haunted Doll:
Play With Me (musical chairs: a ring of notes round both squares stops dead at the swap).
**What the capture sheet decided for the rest.** The audit's 161 weak rows overcount: it reads the row's main look and misses looks
that ride a sub-beat (`:dash`, `:swap`, the L4 / L5 wires). Captured before any work, these already had a look of their own and were
LEFT: No Mercy, Shackle, Cup of Forgetting, Lunar Lander, Tsunami, Balloon Dog, Phase Walk, Whistle, Plasma Cannon, Infernal Waltz,
Gore Charge, the Hydra's three, Brutal Slam, Sedative, Agent Vanish, Porch Light, Resonance Pulse, Prism Burst, Pick a Number,
Infernal Decree, Anchor. So: capture first, build only what the sheet shows weak.

**The probe.** `playtest_longtail.js` (playtest_beasts.js with a plan a spell): `RACE="a,b" ACTS="race:spellId,…" PLAN='{"spell":["self"|"foe"|"pal"|"tile", gap, tileDx]}'
MARKS=auto STEP=200 TAG=x node playtest_longtail.js`; `GUEST=1` replays only the relayed beats; it prints a `BEATS` line a spell.
Speed (12-04): viewport 960x540 (`VIEW_W` / `VIEW_H`) and THE FRAME DIVIDER (`FRAMEDIV`, default 3) = 1 to 2 minutes a spell; two browsers at once at most (a third is killed for memory); never edit a game script while a probe is loading its page (CODE MISMATCH); a checkout over 60 min behind main serves the STALE page and the probe dies at `_goToVsCpu`: merge main first. The friend stands a square north-east (in range 2); a heal needs `["pal", gap]` in PLAN.
A probe takes its scripts from ITS OWN folder, so an honest "before" is the probe run from a second worktree of the unchanged commit
with its own server (`git worktree add ../ew_before HEAD`, `PORT=3001`). Two browsers at once is this container's limit (a third is
killed for memory). Sheets before and after: project files `spell-polish/longtail/`.

## THE STRONG SPELLS' CASTS (2026-12-04, spell polish thread 10 "Give strong spells their own cast clips"; plan: Claude Doc "Spell Polish Audit and Plan")
mondo: "okay do the last 3 batches" + "also we have added more units since then, check the project handoff in the repo".
Cast clips ONLY: no look, no rule, no number changes. A spell whose look is strong or ok but whose cast was one of the seven stock casts
gets its own cast as DATA on its data.js row (`animClip` or `animVerb`); every such row carries the comment `THE STRONG SPELLS' CASTS (12-04)`.
- THE SCOPE (audit rerun on 12-04's code, so the units added since 11-28 are in): 1334 rows, 665 on a stock cast, 509 of those with a
  strong / ok look. Left out: the races threads 1-7 polished, the seven 2D-only races, bodies with no biped rig (no library clips),
  held-weapon spells whose weapon cast fits (the gun rows). In scope: 376 rows. Shipped in batches of 40-60 rows a PR.
- NO NEW CLIPS WERE BOUGHT (0 Meshy credits). Of the downloaded clips no spell used, about 45 read as a cast on the stick sheets; the
  rest of the scope reuses clips other spells already wear (same settings, the first row's settings rule) or a verb.
- NOT USABLE as casts (looked at on the stick sheets, do not try again): Leg_Sweep (weak), Draw_and_Shoot_from_Back, Listening_Gesture,
  Archery_Shot_2 (a T-pose), kettlebell_swing, open_door, Wake_Up_and_Look_Up, Backflip_and_Rise, BeHit_FlyUp_inplace,
  Angry_To_Tantrum_Sit, Indoor_Play, Indoor_Swing, All_Night_Dance, Headache_Relief, Climb_Up_Rope.
- THE PROBE: `playtest_casts.js` (repo-only): `RACE=race/gender,… ACTS=race:spellId,… TAG=x OUT=dir node playtest_casts.js`, four races a
  run. For every cast it prints `CLIP <spell> OK|SHORT|MISSING` (did the row's own clip play, for how long), `SNAP` (the cast kind as it
  rides the state snapshot to the online guest, RULE #2) and writes a two-picture strip (half way, the strike). It steps the paused clock
  with `page.clock.fastForward(100)` (about 13 s a cast; `runFor` drew every frame: 3 min a cast). WebGPU: `EW_PROBE_HEADFUL=1
  EW_PROBE_GL=webgpu QUERY='?ew_gpu=webgpu' SLOW=0.1 xvfb-run -a node playtest_casts.js`.
- THE GUEST: nothing new to relay. battle.js `triggerCastAnim` writes the kind string to `state._castAnimKind[unit.id]`, the snapshot
  carries it, the guest resolves the same slot from its own data.js. The probe's SNAP line shows the string after a JSON round trip.
- DROPPED AFTER THE PROOF (stay on their stock cast): Submerge (the cast never fires in the training room), Kickflip (the skater's body
  is not on screen during the flip), the Pirate's Grapple (a move spell: the run cuts the clip after 0.3 s).

### Batch 1 (49 rows): wrestlers, mimes, police, cooks, singers, flyers, leapers
NEW CLIP SETTINGS (first use here; a later row naming the clip must repeat them):
| clip | lib | ts | trim (s) | strikeAt | pinXZ |
|---|---|---|---|---|---|
| Lunge_Spin_Kick | 8 | 1.15 | whole | 1.19 | yes |
| Double_kick_forward | 8 | 1.2 | 0.5-2.1 | 1.3 | yes |
| Flying_Fist_Kick | 8 | 1.3 | 0.9-2.7 | 1.94 | yes |
| Double_Blade_Spin | 8 | 1.3 | 0.4-2.2 | 1.26 | yes |
| Block1 | 8 | 1.2 | 0.6-2.2 | 1.23 |  |
| Two_Handed_Parry | 8 | 1 | whole | 0.3 |  |
| Roll_Dodge | 8 | 1.3 | whole | 1 | yes |
| Electrocution_Reaction | 8 | 1.3 | 1.5-3.3 | 2.2 |  |
| FunnyDancing_02 | 9 | 1.4 | 5.5-7.4 | 6.23 |  |
| Boom_Dance | 9 | 1.3 | 3.2-5 | 4.09 |  |
| jazz_danc | 9 | 1.3 | 0.5-2.3 | 1.41 | yes |
| Jumping_Head_Scissor_Takedown | 9 | 1.4 | 0.3-2.2 | 1.65 | yes |
| Shake_It_Off_Dance | 9 | 1.4 | 2.5-4.4 | 3.4 |  |
| OMG_Groove | 9 | 1.4 | 10.5-12.4 | 11.3 |  |
| Forward_Roll_and_Fire | 10 | 1.45 | 0.5-2.5 | 2.1 | yes |
| Bubble_Dance | 10 | 1.4 | 2.6-4.5 | 3.41 |  |
| Gesture_with_Hand_on_Gun | 11 | 1.4 | 0.6-2.5 | 2.02 |  |
| Punch_Combo_2 | 13 | 1.1 | 2.3-3.8 | 3.11 | yes |
| Punch_Combo_4 | 13 | 1.25 | 0.7-2.4 | 1.81 | yes |
| Boxing_Guard_Step_Knee_Strike | 13 | 1.2 | 0.1-1.7 | 0.92 |  |
| Step_in_High_Kick | 13 | 1 | whole | 0.65 |  |
| Backflip_and_Hooks | 13 | 1.3 | 3.2-5 | 4.09 | yes |
| Handstand_Flip | 13 | 1.4 | 0.5-2.5 | 1.77 | yes |
| Wall_Flip | 13 | 1.25 | 0.2-1.9 | 1.1 | yes |
| golf_drive | 13 | 1.3 | 0.4-2.2 | 1.25 |  |
| Swing_on_Rope_to_Ground | 13 | 1.4 | 1-2.9 | 2.3 | yes |
| Cardio_Dance | 13 | 1.4 | 1.5-3.4 | 2.49 |  |
| Denim_Pop_Dance | 13 | 1.3 | 2.9-4.7 | 3.75 |  |
| Pop_Dance_LSA2 | 13 | 1.3 | 6.2-8 | 7.29 |  |
| Sword_Judgment | 4 | 1.4 | 0.3-2.2 | 1.39 | yes |
| Heavy_Hammer_Swing | 4 | 1.3 | whole | 1.5 |  |
| Shield_Push_Left | 4 | 1.3 | 0.4-2.2 | 1.3 |  |
| Punch_Combo_5 | 3 | 1.3 | 0.6-2.4 | 1.54 |  |
THE ROWS, by clip: Over_Shoulder_Throw: goSuplex; Jumping_Head_Scissor_Takedown: goPiledriver; Push_Forward_and_Stop: nrInvisibleBox; Finger_Wag_No: nrShhh; Punch_Combo_4: nrSilentTreatment; Female_Crouch_Pick_Throw_Forward: goPocketSand; Punch_Combo_5: goDogpile; Wave_for_Help: pzOverHere; Punch_Combo_2: pzDynamicDuo; Gesture_with_Hand_on_Gun: pzFreezePolice, sigShowdown; Grip_and_Throw_Down: pzFelonyTakedown; Heavy_Hammer_Swing: nrHotPan, sigHalligan; Stand_and_Drink: nrTasteTest; Jazz_Hands_inplace: nrFlambe; golf_drive: lpShillelagh; jazz_danc: lpRainbowRoad; Pop_Dance_LSA2: pzPaparazziFlash; Denim_Pop_Dance: pzChartTopper; Boom_Dance: racePopMicDrop; OMG_Groove: sigLastDance; Bubble_Dance: raceDarkLullaby; FunnyDancing_02: bbGibberish; Cardio_Dance: nrInservice; Kneel_on_One_Knee_and_Stand: nrCPR; Torch_Look_Around: nrOnDuty; Lunge_Spin_Kick: nrTailSweep, dcTailSweep; Roll_Dodge: nrDeathRoll; Shield_Push_Left: goShoulderThrough; Show_Both_Arm_Muscles: goCantStopMe; Boxing_Guard_Step_Knee_Strike: sigInterrogation; Forward_Roll_and_Fire: spyLipstickPistol; Sword_Judgment: raceCrusade; Double_Blade_Spin: nrRoninsWake; Two_Handed_Parry: nrSaltProof; Electrocution_Reaction: goNuclearPulse; Shake_It_Off_Dance: nrHurricaneParty; Flying_Fist_Kick: acStuntDouble; Step_in_High_Kick: hpSnatch; Double_kick_forward: nrStoopDive; Backflip_and_Hooks: goRaptorialStrike; Handstand_Flip: raceVault; Wall_Flip: goCathedralPerch; Swing_on_Rope_to_Ground: raceWebSwing; Cheer_with_One_Hand_Up: nrCard; Block1: nrTimeout; Angry_Ground_Stomp: goUnderfoot.

### Batch 2 (57 rows): priests, angels, the undead, wizards, the office
NEW CLIP SETTINGS (first use here):
| clip | lib | ts | trim (s) | strikeAt | pinXZ |
|---|---|---|---|---|---|
| Dodge_and_Counter | 8 | 1.25 | 3.9-5.6 | 4.9 | yes |
| Block2 | 8 | 1.15 | whole | 0.45 |  |
| Mummy_Stagger | 7 | 1.4 | 2.9-4.8 | 3.87 |  |
DROPPED AFTER THE PROOF (the clip did not play, or a move cut it short; they stay on the stock cast): raceSacrifice, raceWingsOfMercy, sigKneel, nrOverdue.
THE ROWS, by clip: Wave_One_Hand: pzHolyWater; Talk_with_Left_Hand_Raised: pzLastRites, nrPickACard; Cheer_with_Both_Hands_Up: raceDivineLight; Left_Slash: goRulerSmack; Finger_Wag_No: goVowOfSilence, pzCounterspell, nrShush; Dont_You_Dare: goPenance, goKneel; Bass_Beats: pzSpiritAnimal; Arm_Circle_Shuffle: pzCallTheAncestors; Female_Crouch_Pick_Up_Place_Side: raceHerbalRemedy; Sit_Cross_Legged_on_Floor: raceAyahuascaRetreat; Cheer_with_One_Hand_Up: raceSmite; Left_Hook_from_Guard: goGiantsHand; Heavy_Hammer_Swing: goAzazelsForge; Crouch_and_Push_Forward: goDevourMankind; Shouting_Angrily: raceWrathOfTheWatchers; Block2: sigShelteringWings; Stand_and_Drink: sigLastTrumpet; Zombie_Scream: raceFallenGrace; Neck_Slashing_Gesture: sigForsaken, nrForeclose; Jump_and_Slam_Back_Down: sigMorningStar; Talk_Passionately: sigSermon; Motivational_Cheer: sigAscensionDay; Formal_Bow: nrThoughtsAndPrayers; Stand_Talking_Angry: nrExcommunication; Step_Forward_and_Push: nrLayingOnHands; Rightward_Spin: sigMummify; Call_Gesture: sigAmmit; Crouch_Charge_and_Throw: mmLinenBind; Mummy_Stagger: mmTombCurse; Collect_Object: mmEmbalm, nrAcquisition; Phone_Call_Gesture: goGraveWhisper; Reaping_Swing: goSoulHarvest; Arise: raceRigormortis; Pull_Radish: racePlaguefield; Gentlemans_Bow: pzHatMan; Dodge_and_Counter: pzCornerOfYourEye; Crouch_Pull_and_Throw: raceShadowBind; Personalized_Gesture: sigWitherStarlight; Punch_Forward_with_Both_Fists: sigLastLight; Scheming_Hand_Rub: goCrushingWill, nrSleightOfHand; Punch_Combo_1: pzMagicMissile; Magic_Genie: raceArcaneBlast; Shrug: pzDebunked, nrLayoffs; Talk_with_Left_Hand_on_Hip: pzFinalExam; Checkout_Gesture: nrLateFee; Agree_Gesture: nrLineOfCredit; Phone_Conversation: nrShortSell; Talk_with_Hands_Open: nrDisrupt; Weapon_Combo: nrSawInHalf.

### Batch 3 (67 rows): the shared library spells
NOT GIVEN A CAST (the clip did not play, a move cut it short, or the row is an old many-line row; they stay on the stock cast): guardSlash, revive1, thunder1, pollinate, wateringCan, lullaby, poisonDart.
THE ROWS, by clip: the verb `roar`: raceScreech, raceScareOff; Zombie_Scream: raceSonicBoom, raceSpout, raceVenomSpit; the verb `hook`: raceCrackTheWhip, raceThornlash; Rightward_Spin: raceCocoon, raceEyeOfTheStorm; the verb `jab`: raceNeedleWork, racePressurePoint; Neck_Slashing_Gesture: raceHemorrhage; the verb `drain`: raceExsanguinate; Triple_Combo_Attack: raceEightfoldLash; baseball_pitching: raceAcidFlask; Personalized_Gesture: raceChainReaction; Angry_Ground_Stomp: raceSystemCrash; Push_Forward_and_Stop: raceWaterJet; Arm_Circle_Shuffle: raceMaelstrom; Kneel_on_One_Knee_and_Stand: raceQuicksand; the verb `push`: raceSimoom; Crouch_Charge_and_Throw: raceBrokenHalo, raceVineWhip; Skill_02: raceCombust; Relax_arms_then_strike_battle_pose: raceInferno; the verb `psychic`: raceStrangeLoop, raceMindBlank; the verb `lantern`: raceBlueBeam; Crouch_and_Push_Forward: raceHornHook; the verb `thrust`: raceLance; Left_Jab_from_Guard: raceShatter; the verb `skyward`: raceHailstorm, raceTornado; the verb `rise`: raceGlacierBreak, raceLunarRegeneration; Shield_Push_Left: raceShieldBash; Punch_Pose: raceStaticShock; Wave_for_Help: raceChainLightning; Cheer_with_Both_Hands_Up: raceTempest; Mirror_Viewing: raceHallOfMirrors; Dont_You_Dare: raceHarbinger; Talk_with_Hands_Open: raceMiasma; the verb `curse`: raceVenomBurst, raceEvilEye; Female_Crouch_Pick_Up_Place_Side: raceHogtie; Left_Slash: raceTendrilWhip, raceCrosswind; Motivational_Cheer: raceEverybodyUp; Double_Combo_Attack: raceVivisection; Step_Forward_and_Push: raceGale; Arise: raceUpdraft; Crouch_Pull_and_Throw: raceGrab, raceRustle; Joyful_Dance_with_Hand_Sway: raceRejuvenation; Female_Crouch_Pick_Throw_Forward: raceBumperCrop; Call_Gesture: raceRoundUp; Collect_Object: raceSwipe; Male_Bend_Over_Pick_Up: raceSnowFort; the verb `slash`: raceOpenVein; the verb `kinetic`: raceArterialSpray; the verb `touch`: raceConduction; Kick_a_Soccer_Ball: raceBallLightning; Cheer_with_One_Hand_Up: raceBoltFromTheBlue; Pull_Radish: raceOvergrowth; Jump_and_Slam_Back_Down: raceWrathOfTheWild; Wave_One_Hand: raceSquall; the verb `cheer`: raceTailwind.

### Batch 4 (55 rows): ice, fairies, monsters, machines, the crews
NEW CLIP SETTINGS (first use here):
| clip | lib | ts | trim (s) | strikeAt | pinXZ |
|---|---|---|---|---|---|
| Stand_Dodge_1 | 8 | 1 | whole | 0.6 | yes |
| Jump_Rope | 10 | 1.4 | 6.5-8.4 | 6.86 |  |
NOT GIVEN A CAST (the clip did not play, a move cut it short, or the row is an old many-line row; they stay on the stock cast): raceSkinSwap, sigOrbitalStrike, sigSpaceLaser, sigShuttleLaunch, raceChassisSlan.
THE ROWS, by clip: Kneel_on_One_Knee_and_Stand: sharedFlashFreeze; Personalized_Gesture: goMirrorSplinter; Love_You_Pop_Dance: goSnowQueensKiss; the verb `hurl`: raceIceSpear; Jazz_Hands_inplace: raceDiamondDust, raceGlitterburst; Charged_Spell_Cast_1: raceAbsoluteZero; Zombie_Scream: goRainspout, pzTongueLash, nrEatenAlive, udDeathRattle; Jump_and_Slam_Back_Down: goGrotesqueDive; Rightward_Spin: raceTrickRoom; Arm_Circle_Shuffle: raceFaeRing; Skill_02: sigPixiePrank; Talk_with_Hands_Open: sigFireflySwarm, smSwampGas; Head_Hold_in_Pain: pzUnmasked; Crouch_Pull_and_Throw: pzWearYourSkin, spyGarroteWatch, goKrampusChains, udGraveGrip; Female_Crouch_Pick_Up_Place_Side: raceStuffedDouble, sigJackInTheBox; Pull_Radish: raceEntanglingRoots; Stand_Dodge_1: sigBlurryPhoto; the verb `smash`: sigFromTheTreeline; Call_Gesture: pzLureOfTheDeep; Grip_and_Throw_Down: pzDashedOnTheRocks, smIntoTheBog; Backflip_inplace: raceEject; the verb `reap`: pzElectromagnet; Punch_Forward_with_Both_Fists: pzCompactor; Relax_arms_then_strike_battle_pose: raceChassisSlam; Dont_You_Dare: raceCannonball; Triple_Combo_Attack: pzThousandCuts; the verb `heavySlash`: goHonourBlow; Jump_Rope: raceLasso; Cheer_with_One_Hand_Up: goNeuralyzer; Side_Shot: goNoisyCricket, bbGoopRay, racePoliceTaser; Punch_Combo_1: bbZapZapZap; Crouch_Charge_and_Throw: sigTetherLine; the verb `skyward`: sigSpaceDebris; the verb `hook`: goBirchSwitch; Over_Shoulder_Throw: goIntoTheSack; Push_Forward_and_Stop: sigFireHose; the verb `touch`: goFlowerInTheBarrel; Torch_Look_Around: nrEagleEye; Crouch_and_Push_Forward: nrGnash, pzBloodInTheWater; Male_Bend_Over_Pick_Up: smMuckGrab; baseball_pitching: sigPieInTheFace; Punch_Combo_3: pzFeedingFrenzy.

### Batch 5 (52 rows): crystals, plants, swarms, djinn, soldiers, the newer units
NOT GIVEN A CAST (the clip did not play, a move cut it short, or the row is an old many-line row; they stay on the stock cast): nrCoil.
THE ROWS, by clip: the verb `curse`: racePetrify, goUpTheAppleTree, raceRot; Cheer_with_One_Hand_Up: sigGlint, nrMorningStar; the verb `guard`: sigCrystalCoffin; baseball_pitching: sigShardstorm; Skill_02: sigRubySpark; Push_Forward_and_Stop: sigSapphireFrost; Punch_Pose: sigTopazJolt, sigPiledriver; Bubble_Dance: sigAmethystLull; Big_Heart_Gesture: sigEmeraldHeart; the verb `thrust`: sigDiamondLance; Hop_with_Arms_Raised: goTrickOrTreat; the verb `hurl`: goDevilsCoal; Happy_Sway_Standing: goSporeCloud; Call_Gesture: goCordyceps, goSailorsLure; Angry_Ground_Stomp: pzTakeRoot, nrCaveIn; the verb `smash`: pzTimber; Talk_with_Left_Hand_Raised: pzWantedPoster; Crouch_Pull_and_Throw: pzTubeFeet; Punch_Combo_3: pzFiveArmedCrush; Cheer_with_Both_Hands_Up: sigTheSwarm; Punch_Combo_1: sigThousandStings; the verb `skyward`: sigEnlilsDeluge; the verb `stealth`: goOrchidDisguise; Rightward_Spin: raceDustDevil; Magic_Genie: sigLampSmoke; Shrug: sigTwistedWish; Kneel_on_One_Knee_and_Stand: raceClusterRockets, nrHopOn; Left_Jab_from_Guard: sigGrappleArm; Zombie_Scream: goTreelineScream; Charged_Axe_Chop: goLoversLane; Pull_Radish: goPullThemUnder; Relax_arms_then_strike_battle_pose: pzSolarFlare; Dont_You_Dare: goDesignateTarget; Wave_One_Hand: goForwardMarch; Phone_Call_Gesture: goDecapitationStrike; the verb `tackle`: sigThroughTheWall, nrDoorstepDash; Side_jumps_in_horse_stance: nrGrind; Crouch_and_Push_Forward: nrBurrow; Arise: nrErupt; the verb `rise`: nrFeatheredSerpent; the verb `slash`: nrObsidianBlade; the verb `open`: nrHotAndFresh; the verb `cheer`: nrThirtyMinutes; Mirror_Viewing: nrSelfieFlash.

### Batch 6 (52 rows): beasts, doctors, sea things, snow things, the last of the list
THE ROWS, by clip: the verb `claw`: nrRend, lgRake; Crouch_and_Push_Forward: nrFeast, lgThroatHold, dcRoyalBlood, goAnkleBiter, goLongNeck; the verb `slash`: nrSlimeSlash; Counterstrike: nrIaiDraw; the verb `stealth`: nrDigIn; Electrocution_Reaction: nrBuzz; the verb `roar`: nrScreech, pzWhiteoutRoar; Skill_02: mdReflexTest; the verb `leap`: lgPounce; Crouch_Pull_and_Throw: lgDragKill, brBearHug; Personalized_Gesture: fgPetalDart, nrPullString; Over_Shoulder_Throw: hpCarryOff; Punch_Combo_3: hpFeedingFrenzy; Half_Squat_with_Thumb_Up: nrClipIt, goLawnOrnament; Left_Hook_from_Guard: brPawSwipe; the verb `tackle`: brBearDown, goRunaway; Left_Jab_from_Guard: psBotox, raceWebLaunch; Pull_Radish: psLiposuction; Talk_with_Left_Hand_Raised: psAnesthesia; Weapon_Combo_2: psFullProcedure; Happy_Sway_Standing: nrFlutter; the verb `jab`: nrPinPrick; Quick_Step_and_Spin_Dodge: nrLookBehindYou; baseball_pitching: nrRescueTube, raceSnowballVolley; Arm_Circle_Shuffle: raceRiptide; Punch_Forward_with_Both_Fists: sigOrichalcumRay, goGardenShears, pzBlackTendrils; Cheer_with_One_Hand_Up: sigCrystalResonator; Talk_with_Hands_Open: raceInkCloud; Female_Crouch_Pick_Throw_Forward: raceDepthCharge; Jump_and_Slam_Back_Down: goOutOfTheLoch, pzAbominableAmbush, pzDownTheChimney, pzFromTheCeiling; the verb `rally`: goScabbard; the verb `smash`: goTribute; Crouch_Charge_and_Throw: pzHostFetter; the verb `thrust`: pzRideToValhalla; Arise: raceChooserOfSlain.

## THE SHARED SPELLS AND THE CODE SHAPES (2026-12-04, spell polish thread 8 "Polish shared spells and code-shape looks"; plan: Claude Doc "Spell Polish Audit and Plan")

Scope: the 76 below-par SHARED library spells and the 41 looks the audit marked "code shapes, no texture" (`/mnt/project-files/spell-polish/spell_audit.csv`). No rule or balance row changed. No sound added (mondo: no code-generated sounds). No Meshy prop made: every model is one already on R2 (MODEL_LIST.md).

**The capture sheet came first.** Every spell in scope was cast once on the old build and looked at. Left as they are, because the capture showed a look that already reads: gunShutDoor and the door-gun doors (a real door model), raceRideBy, cleanse, raceMirrorShard, raceSevenYears, raceShatteredMirror, raceFarSight, raceClawSweep, wallOfFire, voidRush, raceConsumingDark, raceAstralProjection, raceConstrict, raceGiantStride, rampage / raceRampage, railgun, teleport. Not judged, own looks kept: raceDeathRoll, raceMaul, raceShatterLattice.

**The block.** three-vfx-effects.js, "THE SHARED SPELLS AND THE CODE SHAPES", just before the file's `return {`. `window.EW_NO_SHARED_VFX = true` (before the page loads its scripts) gives every old look back: the before-pictures are made this way.
- `_SH_FILES`: `sh_*` key -> a model already on R2 (registered in `_WPN_MODELS`). `_shNeeds(spellId, keys)` puts the files on the spell's preload list.
- `_shIn(parent, key, size, o)` hangs a model in a group; it returns null while the file streams, so a look ALWAYS keeps a shape fallback and never chains on the result. `o`: `x y z rx ry rz`, `fit: 'h'` (size = height), `foot` (stand on y 0), `color` + `plain` (flat tint, for a model whose texture is black), `lift` (multiply the texture's brightness: the statue, throne and binoculars are near black without it), `hide: [meshes]` (the code shapes the model replaces), `ride: mesh` (fade with that mesh's material: a carrier with `ride` never sets its own opacity).
- `_shLook(id, build(C), { tail, props, keep })` registers a look on the spell's wind-up and burst beats (the beats online.js already relays, so the guest sees the same look). `keep` is an ARRAY of SPELL_MAP intents the look leaves in place (`['impact', 'aoe', 'aura', 'bolt', 'beam', 'drainHop']`); a bare `1` throws at load and takes every effect in the game with it. `C` carries the caster, target, sizes, hand / head / chest / feet points, `on(fn)` (every frame) and `hit(fn)` (at the strike).
- Presets: `_shProp _shToss _shDrop _shRise _shHold _shCard _shSpr _shDecal _shBand _shSpray _shBurst _shRingOf _shArea _shNear`. `window.EW_SH_SHOW('<sh key>')` stands a prop at the active unit (the prop sheet).
- How each prop lies in its file (read off the prop sheet, so the next thread does not guess): crowbar, hammer (head +X), wrench (jaw +X), neuralyzer, scabbard, sword (tip -X), shell (tip -X), train (nose -X), cuffs, icicles lie along X; greatsword stands point DOWN; hatchet stands head up; sickle and broom stand; banner, bell, chain, wand, lyre, tombstone, statue, throne, mirror, phone, tv, slot machine, clock, camera, binoculars, megaphone, shield, skull, ram skull, eye, dish face +Z. `sh_appletree` is an apple (the fruit); the tree is `sh_tree` (olive tree).

**The 47 shared looks** (each: a model the spell is about, a strike on the hit beat, the spell's own colours): repair (wrench + hammer), raceHawk (the hawk stoops), raceSurveillance (dish + eye), racePleiadianTouch, raceDoomscroll (phone), raceDeepBreath, raceMeanMug, raceMisdirection (card), raceSuckerPunch (fist), raceTagIn (gloves), appleSeed (apple + sapling), raceWolfPack, raceShakeItOff, raceAntidote (flask), raceEmberHeart, raceStackedDeck (cards), raceSaddleUp (saddle), racePremonition (eye), raceCampaignPromise (megaphone + banner), raceStutter, raceCatNap (pillow), raceMantra (lotus + gong), raceContactHigh, raceRescueLine (life ring), raceElephant, raceAnnihilation, raceRabbitHole, raceLandOnYourFeet, raceSpiritGuide, protect1 (shield), thunderstorm, overclock + raceOverclock (clock), provoke, encore (lyre + notes), ironGrip, swordBeam (sword), raceJackpot (slot machine + coins), raceMilkAndCookies, warCry (horn + banner), healAll, heal1, camouflage (bush), raceRatiod (the like), raceEyewitness + raceOutOfTheDark (box camera + the photograph), raceDosed (cup).

**The 27 code-shape swaps** (each line tagged `/* THE CODE SHAPES (12-04) */` inside the race's own look, the look itself untouched; the shape stays as the fallback while the model streams): Harvest Hook sickle, Horn Hook / Horn Toss ram skull, Lasso rope texture, To the Moon moon, Halligan crowbar, Rainspout statue, Designate Target binoculars, Artillery Strike shells, Hatchet Throw hatchet, Tissue Sample flask, Mirror Splinter mirror, Up the Apple Tree tree + apples, Lag Spike static on the bars, Body Check shield, Runaway Train train, Scabbard of Excalibur scabbard, Honour Blow greatsword, Birch Switch broom, Krampus Chains bells + cuffs, Neuralyzer pen, Cordyceps mushrooms, Grave Whisper tombstone, Giant's Hand fist, Azazel's Forge anvil + hammer, Kneel throne, Crushing Will fist.

**Still code shapes, and why**: Pie in the Face (no pie model), Throw Down the Gauntlet (no knight's gauntlet), Garden Shears (the scissors model would lose the snip), Snow Queen's Kiss, Ankle Biter, Nuclear Pulse, Suplex, Visible Language / Jewelled Toys gems, Raptorial Strike, Sailor's Lure, Thought Spike, Brain Probe, Hat Man. A Meshy short list for the first three waits mondo's yes.

**The cast clips**: 41 rows in data.js carry `animClip … /* THE SHARED SPELLS (12-04) */`. A clip another row already names is COPIED from that row word for word (one setting per clip name: the first row naming a clip sets it). Nine unused clips got their own settings: Archery_Aim_with_Lateral_Scan, Long_Breathe_and_Look_Around, Punch_Combo_2, Shake_It_Off_Dance, Wake_Up_and_Look_Up, Bubble_Dance, Dive_Down_and_Land (pinXZ), Block2, jazz_danc. Their strike frames were picked from the clip lengths, not all watched: a look at each is owed.

**The probe**: `playtest_shared.js` (playtest_beasts.js with a plan file). `RACE=<races> ACTS=<race:spell,…> MARKS=auto PLANF=<json {spellId: [target, gap, dx]}> node playtest_shared.js`; `FLAGS=EW_NO_SHARED_VFX` = the before-pictures; `GUEST=1` = the guest's screen; WebGPU: `EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu QUERY='?ew_gpu=webgpu' SLOW=0.05 xvfb-run -a node playtest_shared.js` (one at a time). A spell whose foe stands out of the caster's sight is refused ("Out of sight"): give it a shorter gap in the plan.

**What was proven (12-04)**: WebGL, every look cast once and read on a sheet (not seen cast: repair, Horn Toss, Dosed: the probe's board refused the cast; Pleiadian Touch, Antidote, Premonition drew off the picture's edge). Online guest (`GUEST=1`): 9 looks replayed from the relayed beats, all draw. WebGPU (headful, slow clock): throne, slot machine, lotus + gong, bush drew; then the probe's picture went black with "Destroyed texture 128x128 used in a submit". The same error comes with `EW_NO_SHARED_VFX` BEFORE any cast (room materials, `MeshLambertMaterial` / `ew_node_prog`), and Apple Seed + Hawk alone run clean, so it is not this block; it is an open WebGPU fault of the probe room (or of SwiftShader) for the renderer thread. Proof sheets: `/mnt/project-files/spell-polish/shared/proof_shared_0..5.jpg`, `proof_shapes_0..2.jpg`.

## THE LIGHTNING GETTER'S NAME (2026-12-04, the steady 60 thread)
three-vfx-effects.js is one scope. `function _LT()` at its top is the lightning module's getter (27 callers: every sky bolt, chain
bolt and arc). The long tail's colour table was declared `var _LT = {…}` 94,000 lines below: from then on `_LT` was the table
and every `_LT()` threw, ending that spell's look. The colours now hang on the function (`Object.assign(_LT, {…})`), so both
read. Before declaring a top-level name in that file, grep it (`grep -n "function _NAME\|var _NAME" three-vfx-effects.js`).

## THE SHOT SOLVER (2026-12-05, thread "Fix spell camera framing with a shot solver")
mondo 12-05: "Some of these the action is not well framed at all. Really gotta fix the shitty camera angles and cuts and framing.
How can we ensure the best view of the spell no matter who it hits or how many people or what is on the board? Like the camera
needs to avoid things that would block the view of the action, but that is going to change game to game and round to round ...
The game just feels so wonky because of the camera angles." He picked the plan: a framing solver + a scored check, proof by
before / after videos, a kill switch.

**What it was.** A spell shot was a director's pose (a heading, a pitch, a boom round a tile) corrected by four stacked layers:
THE CLEAR ANGLE turned it, the sight-line crane lifted it, THE FRAME GUARD slid it and backed it off, THE BIG READ pushed it in
again. Each fixed one complaint; none of them COMPOSED the frame. Measured on the old camera (THE SHOT CHECK below): every spell cast for real, paired with the solver in the same match (764 pairs, Training Room + Shasta slopes): mean score 89.8, 50 % of casts clean, the hit body seen in 89.5 % of hit frames, the main body 23 % of the screen height, the lens drifting 7.9 degrees a cast off its cuts.

**What it is now** (three-camera.js, the block before `sync`: `_ssFrame` / `_ssSolve` / `_ssPose` / `_ssCarry`; battle.js
`_cineGuardShot` = the frame guard's `shot()` brief). At every cut of a spell shot, and when the bodies the frame is about change:
1. **The brief** (battle.js): `must` = the bodies the frame has to show (the caster through the cast; from the hit on the hit
   bodies, the first = the one it is about; a mover the shot follows to its landing goes first; a director's two-actor reverse
   cut sets `G.pair` and is about the VICTIM), `also` = the other party, `extra` = a body a splash reached that the shot was not
   armed with, each hit body's landing, the caster -> target line, how many bodies the shot was armed with. A cast with no hit
   body (a grapple to a foe, a link to an ally: no number pops) takes the unit on the square the cast was committed at
   (`_cineAimCtx`, set in doSpell, cleared when the cast is over; `G.aimId`) as its hit body.
   **The director's own subject**: in the cast phase, when the beat points at a body that is not the caster and the caster
   stands over 1.2 squares from the beat's pivot (a ghost coming up behind its victim, the target before the hit), that body is
   the frame's (`own`), and it stays the frame's until the next cut.
   **The wide cast**: a cast beat that stood far back on purpose (the caster under half its floor: a party buff, a link, a
   spell over the whole board) keeps its width: the bodies the beat's frame held become must bodies, fitted as close as holds
   them all; with none the caster reads at the beat's own size, never under a tenth of the screen.
   **The near target** (`SS_NEAR_TILES` 3.2): a cast at a body within 3.2 squares that the beat's own frame holds (a blow, a
   grab, a short charge, a step behind it) is a PAIR frame from the wind-up on. The blow often lands before the director's hit
   beat (the lens was still on the caster alone: Shadow Infiltration, Rook, Queen), and the cut to the hit is one cut less. The
   pair once framed stays the frame while the caster closes in (up to 6 squares).
   **The aimed square**: a cast at an EMPTY square (a summon, a thing set down, a door opened there, a dash to it; found from
   `_cineAimCtx` when no body is hit and none stands there) gives the brief a stand-in body on that square (`sq`, a square wide
   and 0.9 tall, id `sq:x,y`). Through the cast it is an `extra` (in the frame while that costs little); at the hit beat, with
   no body hit, it is what the frame is about. Before, the lens stayed tight on the caster and the familiar / the beacon came
   up outside the picture.
2. **The poses**: 24 headings (15 degrees) x 6 pitches round the director's own heading and pitch (144; pitch kept 36..87
   degrees, 0 = straight down). For each one the bodies are FITTED in closed form: the lens stands where every must body sits
   in its window with head room for its number, the body the frame is about in the middle band and as tall as the beat asked
   inside a floor and a ceiling (lone caster 44..88 % of the screen height, lone victim 34..46, two bodies 27..44, three 21..40,
   more 17..36). A body so far off that the group would read under 20 / 14 / 10 % (2 / 3 / 4+ bodies) is left where it falls,
   farthest first. `also` and `extra` bodies come in one by one, nearest first, while the frame gets at most 1.25x wider
   (1.45x for a pair shot).
3. **The score, on the live board**: cheap terms first (how far from the director's angle, smaller than asked, a body left out,
   another body standing big in the frame or cut by its edge, the wrong side of the caster -> target line, a jump cut; a body
   of the frame that LOOMS at the lens, over 1.7x the main body's size and over half the screen; the lens ON THE LINE through
   two bodies of the frame, within `SS_ONLINE_DEG` 28 degrees of it and flat: straight behind a charge one body covers the
   other the moment either moves, so a three-quarter or profile view wins; a body the frame is not about right at the lens, a
   shoulder across the corner of the picture), then
   REAL sight lines for the 28 cheapest poses (five points a body against the ground and walls, the props and deployed things,
   every other drawn body; a tree counts a third: its crown fades). A body still hidden from all of those gets 60 more poses,
   then the lens from 40 and 52 degrees higher (a body in a pit). The cheapest pose is the shot. One solve is about 1 ms (cloud).
4. **The hold**: the lens and its gaze are fixed in the world until the next cut. A director's drift / orbit / re-angle inside a
   beat does nothing; its push-in is a short dolly along the gaze (0.85..1.25, never past the fit); a frame about a point rides
   the director's pan (a flight); a body that leaves the outer window is followed on the same angle: fast (0.09 s) while it is
   past its window, gently (0.22 s) once back inside; the push-in lets go while a body is followed, and the camera's own
   smoothing does not add a second lag (`SSV.fast`). A body another body has hidden for half a second (checked every 0.25 s,
   the frame at least 0.6 s old) is solved for again.
   **The follow and the ground**: the slide never takes the lens INTO a rise (the lens floor's last word threw it over the top
   and back down in four frames, a jolt). Over a low rise (up to `SS_CRANE_TILES` 0.7 squares over its own height) the lens
   goes up first, as high as the way there asks, crosses and comes down behind it (`h.lift`: up in 0.07 s, down in 0.35 s; the
   look point stays, so the gaze tips down). Over anything higher the slide WAITS on its side; a body that stays out of the
   frame 0.35 s is solved for again (`why: 'ground'`) and the fresh frame lands as a cut where the shot grammar allows one,
   else the held frame stays and is tried again 0.3 s later. An EASED move (bodies changed, no cut allowed yet) whose straight
   path dips into a rise also waits for its cut, up to 0.6 s.
5. **Bodies that change with no cut**: the frame stays when it shows them. Else it is solved again and lands as a cut where the
   shot grammar allows one (`camera._guardMayCut`). Within 0.18 s of a cut the new frame is that SAME cut set again (`settle`:
   the number pops a few frames after the cut; not counted as a cut). Under 0.5 s from a cut the frame waits for the half second.
   With the shot's end too near to cut, the held angle slides and eases.
6. **The wave**: the guard keeps every body's HP as it is armed (`G.hp0`); the first number of a wave brings every body hurt
   since then into the frame at once (one cut, not one a number).
7. **After the shot** the last frame is carried until the rig moves, then eases out over 0.6 s (a cut home drops it). A number
   that pops in that time (a self-cast's wave landing as the shot ends: `_cineGuardLateHit` -> `ThreeCamera.shotSolverLate`)
   brings the hurt bodies in: a cut when the last cut is half a second old, the same cut set again within 0.18 s.
8. **What is still in the way fades**: three-renderer.js `_updateActionCamOcclusion` adds `ThreeCamera.shotSolverSubjects()` to
   the bodies whose sight lines fade props.

**THE REAL TOP** (three-renderer.js `_tallFineBuild` / `_tallFineTop`, read by `tallSceneryTopAt`): the lens floor took a
tall room piece as solid to its roof over its WHOLE BOX (THE TALL SCENERY). Right for a tower; wrong for a wide piece that is
not a box. In Shasta's slopes the snow mound the board is cut from is one piece 9 squares across: its box stood 2 squares over
fighters on its flat skirt, every low pose was refused as "inside the ground" (158 of 168) and the solver stood down for the
whole room: one far top-down frame, main body 6 % of the screen. Now a piece 2.5 squares wide or more is read by its real top a
half square: its triangles are laid once on a grid over its box (each cell keeps the highest thing that touches it, by the
triangle's own plane so a ramp is not its top end everywhere; a cell nothing touches is open), the first time a lens asks about
a point inside the box, and kept on the piece (`_ew_tallFine`). Never higher than the box. A skinned or batched piece, one over
150,000 triangles, and trees keep their box; at most 4 ms of grids are laid in a tenth of a second (a lens that asks sooner
reads the box). It serves every lens floor (the old spell camera too). Kill switch `window.EW_NO_TALL_FINE = true`; probe
`ThreeRenderer.tallFineStats()` (grids built, boxes kept, ms). Measured in that room, 10 poor casts: main body 6 % -> 29 % of the
screen, score 86.3 -> 91.3.

While the solver holds a frame THE CLEAR ANGLE, the sight-line crane, THE FRAME GUARD's slide and THE BIG READ do not run
(`SSV.own` in `sync`). It stands down (the old path runs) for: the hand-held camera, the seed ease, a beat that looks past the
horizon (`rawTilt > 92`, a sky watch), no live guard, outside a battle. `clearAngleState()` answers for the solver too, so
battle.js `_returnCut`, `_cineOpenBeat` and `_cineLensYaw` read the solved heading.

**Kill switch**: `window.EW_NO_SHOT_SOLVER = true` = the camera as it was. **Probe**: `ThreeCamera.shotSolverState()` (mode
hold / ease / follow / carry / fade, the last solve); `window.EW_SS_DEBUG = true` logs every solve to `window.__ssLog` with
every pose tried (`poses`: why each was refused, `low` / `floor` / `box`) and the ten cheapest with what each cost (`top`:
turn, pitch, distance, bodies left out, loom, size, cost before and after its sight lines), and
`ThreeCamera.shotSolverBench(n)` runs the last one n times for a stopwatch. A room where the solver finds NO pose
(`none: true`, every pose `floor`) is a lens-floor problem, not a solver one: `TALLDBG=1 node playtest_shots.js` prints what
the floor reads round the staging spot and which room pieces' boxes cover it.

**Online (RULE #2)**: camera only, each viewer's own. Host and guest arm the same guard from the same relayed shot and solve
their own lens; the hit bodies come off the numbers both sides draw and each side's own `state.units` HP. Nothing new is relayed.
A body the viewer cannot see is never in the brief (`_cineActorVisible`).

**Measured** (THE SHOT CHECK, every spell cast for real, score 0..100 a cast): first full paired pass (the build of 05:00, 764 pairs): mean 89.8 -> 96.3, clean 50 % -> 79 %, hit seen 89.5 % -> 96.6 %, main body 23 % -> 33 % of the screen, lens drift 7.9 -> 0.4 degrees a cast; 384 casts better, 53 worse, 327 the same. The worse ones were fixed (THE REAL TOP, the near target, off the line, the follow's crane, the aimed square). Final build, first 57 pairs in Downtown + Fairy Forest: 89.2 -> 96.6, clean 25 % -> 75 %, main body 14 % -> 33 %; 43 better, 2 worse (Mortar Salvo and Dread Aura there; both 99 / 100 when cast again). Still worse than the old camera: Fifty Times Its Weight and Suplex (thrown allies; the check measures a carried body far off the picture, unproven), Descending Wrath stays poor with both (a sky watch, the solver stands down).

**Found, not done**:
- A big effect (a wall of fire, a summoned prop) is not a blocker for the sight lines; only bodies, props, deployed things and
  the ground are.
- Damage the rules deal the moment the cast is committed (a trap placed under a body: Deathtrap, Jack-in-the-Box, Trapdoor)
  pops before the picture shows it. That is the spell's own timing, not the lens (the check flags it EARLY_HIT).
- A room's shell walls are not in THE CLEAR SHOT's boxes: in a walled room the lens can still pick a spot a wall covers; the
  overhead fade and THE CUT hide most of it.
- The first-person aim shot (Take Aim) and other rigs that own the lens (`_fpEye`, the shooter camera) are not solved.

**THE SHOT CHECK** (repo-only): `playtest_shots.js` + `playtest_shots_report.js`. How to run it, what it costs and its lessons:
PLAYTEST_NOTES.md "THE SHOT CHECK".

**THE THREE PROPS (12-05, mondo said yes to the short list):** three Meshy models (text-to-3d preview + refine, `Assets/world/props/meshy/spells/sp_*.glb`, optimized copies in `Assets/opt/`; job script and tasks in project files `spell-polish/shared/meshy/`): `sh_pie` = a cream pie in its tin (Pie in the Face: the flying pie `_PZ_SIGS.f4Pie` and the splat `_afPie3D`), `sh_glove` = a knight's plate gauntlet (Throw Down the Gauntlet: `_goGauntlet`, thrown and lying), `sh_shears` = ONE garden-shears half (blade at -X, handle at +X, pivot near -0.2 of its length) hung on each of `_goShears3D`'s two halves, the second mirrored (`sz: -1`), so the pair still snips. The first shears try came out a letter opener; the remake asks for "a BROAD flat steel blade ... joined at a round bolted pivot plate". `find-unoptimized.js --keys` takes keys SPACE-separated and now lists only their folders (the whole-bucket listing stopped short of a file uploaded minutes before). `list-models.js` reads `_SH_FILES`.

### THE SHOT UNDER THE CROWNS (2026-12-05, same thread)
mondo: "how come in battle in story mode, it feels like everything is a top down view ... like love bite is completely a
top down view". His beacons put him in a Bohemian Grove fight (`site_prebuilt_fairy_forest_ow_ritual`). Measured there
(walked-room fight probe, casts in one page): the spell shot asked for a pitch of about 14 degrees down, but every rule that
lifts a lens (THE STEADY CRANE's sight lines, THE LENS FOOTPRINT, the guard's ring) read tree crowns as towers
(`tallSceneryTopAt(.., noTrees=false)`), so in a wood the lens rose over the canopy: 66 to 71 degrees down, a map view. The
solver itself already solved among the trees (they fade), then the footprint floor yanked its lens up too.
- Fix (three-camera.js `_shotUnderCrowns`, read in `_tallTopWorld`): while a spell shot plays (`camera._cineTps`, not
  Strike Mode / first person) a tree is no tower for any lens rule; trees round the shot fade (THE HAND ORBIT's rule). The
  footprint floor also skips trees while the solver's frame fades home. Every mode (story, VS CPU, PvP), each viewer's own.
- Result, same casts, same page: Judgment Beam 71 to 14 degrees down, Love Bite 66 to 6-14. Proof:
  /mnt/project-files/shot-solver/grove_before_after.jpg. Kill switch: `window.EW_NO_SHOT_UNDER_CROWNS = true`.
- Not a story-only bug: any room with trees round the board (PvP arenas cut from wooded rooms too). The flat Training Room
  the shot check uses has no trees, so it never showed.
- Readouts added: `ThreeCamera.shotSolverState().off` (why the solver stood down: switch, hand, phase, seed, seedClock,
  noShot, tilt, noBrief) and `.eye` (the held frame's lens). Probe: playtest_perf.js `--fight=dinosaur --fightsteps=<file>`
  in `site_prebuilt_fairy_forest_ow_ritual` (draws in about 4 minutes; the Clearing needs `--nodraw`).
- Found, not done: the shipped setup (index.html SHIPPED-KEYS) has `ew_cinematicActionCam: "0"`, so a new player starts with
  the Action Cam OFF (no spell shots at all), against owner-rules "The action camera is ON by default". mondo's own is on.

### THE SCENERY IS NO FLOOR (2026-12-05, the camera lift audit)
mondo, after THE SHOT UNDER THE CROWNS: "why was that ever a thing ... any other retarded stuff like that in the game i should
know about???" An audit of every battle camera rule that moves the lens to dodge something instead of letting it fade.
What lifted the lens, before this:
- THE TALL SCENERY as a lens FLOOR (three-camera.js `_solidGroundYWorld` read `tallSceneryTopAt`): every house, shop, rock,
  statue, column prop and tree round the board was a solid tower to its roof for THE LENS FOOTPRINT (the last word on every
  drawn frame that is not the plain hand orbit, glides home included), the spell shots' sight-line crane (THE STEADY CRANE),
  the frame guard's ring, and the shot solver's floor test (a pose "in the floor" was pushed back up to 3x its distance).
  The crowns fix took the trees out for spell shots only. Now NO tall piece is a lens floor in battle; the floors read the
  ground only (the board's columns, the room's drawn ground). Picking an angle still reads them: THE CLEAR ANGLE's cost and the
  shot solver's sight-line cost call `_solidGroundYWorld(x, z, true)`, so a clear view is still preferred; it is just never
  bought by lifting the lens.
- THE CLEAR BOARD crane (up to 6 squares) + THE CLOSE VIEW dolly + THE STEADY BOARD body lift on HELD ACTION FRAMES: the hand
  orbit (11-27) only covered the board rig with no shot id, so a basic attack's held frame (Action Cam off: every new player,
  see "found, not done" above), a detonation or a menu two-shot still craned over a wall. They are the plain orbit now
  (`handOrbit` no longer needs `_cineShotId == null`). THE CLEAR DROP already solved its fits for an uncraned lens.
- The fade that replaces them (three-renderer.js): `_occHandEye` (what the lens stands in: board objects, field pieces) now
  also runs in spell shots (with the caster as the unit whose footing never fades), and `_occEyeInTall` (new) fades any piece
  of THE TALL SCENERY's list whose real top is over the lens, outside and inside shots. No room walk: the list is the one the
  floors read.
- Kill switch: `window.EW_SCENERY_FLOOR = true` (the tall pieces lift the lens again, the held frames crane, no new eye fade).
What is left that still moves a lens, on purpose or owned elsewhere:
- The GROUND: the board's own columns and the room's drawn ground (a hill) still lift the lens (they cannot fade): the hills
  fade thread (12-05) owns that.
- Strike Mode's shoulder rig (`_tpsCollide`) dollies in front of a wall, like every third-person shooter; the WALKING camera
  (three-renderer.js `_hqCamBlocked`) pulls the boom in at room walls and doorways. Not battle; not changed.
- Authored cinematic cranes (`cineCrane` in spell scripts, the intro's map-name crane), the Move / Jump / Build overhead (his
  11-26 choice), turn-start framing.
- THE FADE RULES (10-14, his rule): outside a shot, on-grid pieces in front of units OTHER than the active one stay solid and
  those units show as holograms.
Check: the paired shot check with `ABFLAG=EW_SCENERY_FLOOR` (PvP arena cuts, `SPOT=clutter`, 7 casts each): Bohemian Grove 7 of
7 the same, Downtown 6 the same, 1 worse (Tail Whip 92 to 87, a hit body partly behind a faded piece). Both deals landed on the
Shasta slope cut (the tool's `MAP` deal), so the walked-room story fights were not measured: the cloud's walked-room fight probe
(`playtest_perf.js --fight`) stayed in `setup` on 12-05 afternoon in three rooms (and Disaster City's full room crashes the
page), so that is open.
### THE SPREAD (2026-12-27, thread "Fix camera framing on spells and turns"; three-camera.js `_ssStack`, `_shotSpreadOn`)
A playtest list (mondo 12-27): Vehicular Manslaughter looked straight down the lane (three targets behind each other, an idle
Bigfoot filling the foreground), Entangling Roots and Depth Charge squeezed their targets into one column, Depth Charge left the
caster cut in half at the left edge. The solver had no idea that several targets share one place on the screen: it only asked
"is each one inside and seen". Two costs, for every spell shot, no row per spell:
- **Targets stand apart.** `_ssStack` = how much the bodies being HIT share the same screen columns, pair by pair (each body's
  width counted at least 0.26 of its height; a pair one over the other still counts 45 %, because the numbers, statuses and bars
  stack in that column); half the worst pair + half the mean. Weight `SS_SPREAD_K` 7. One target = no change at all.
- **Nobody idle in front.** The old cost of an uninvolved body went by the share of the frame it covers; now an onlooker NEARER
  than the focus counts `SS_FRONT_K` 2.5x, plus a little when it stands taller than 1.25 of the frame. The caster is no onlooker.
Measured by the shot check (`LAYOUT=lane` / `LAYOUT=square`, paired, `ABFLAG=EW_NO_SHOT_SPREAD`): the `pile` number in the report.
Kill switch: `window.EW_NO_SHOT_SPREAD = true`. Viewer-local (every client solves its own shot): nothing to relay.
Judge it only with real bodies: a server on a port the CDN refuses (CORS: anything but 3000) draws cards with other sizes.
### LOVE BITE KEEPS ITS JAWS + THE SIGNATURES KEPT (2026-12-05)
mondo: "why does love bite not have the jaw/teeth biting down anymore???" THE BEASTS AND THE UNDEAD (PR #2904) put 24 rows in
`_BU_MUTE`, which switched off each row's whole old look (geometry, `_GO_SIG`, and the impact/aura set to the pzOwn quiet def: a pzOwn
def returns before `_geom3D` runs, so un-muting a table alone does nothing). The piece a spell was known by went with it.
`_BU_SIGS` (three-vfx-effects.js, just above the wiring) plays it again on the hit beside the new look: the old jaws geometry
(kept in `_BU_OLD_GEO` before the mute) for Pounce, Feral Dive, Blood Frenzy (claws + jaws), Infectious Bite, Love Bite, Gnaw,
Plague Bite; one swing of the pink 3D claws a life on Ninefold Scratch. The new looks stay whole, the 3D piece is ADDED (mondo: "the lips can stay i just want the fucking jaws back"); Love Bite's
lips/holes/hearts start after the snap. Apex Roar's old maw
was a flat card: not brought back. Checked and NOT lost: Bite, Ghoulish Bite, Jurassic Jaw
(new look has the fangs), Lifetap, Frenzy, Chest Pound, Thrall Bite, Bat Swarm (same piece drawn anew), Howl, Zombie Rush, Infect,
Outbreak, Go Ape, Smoke Screen, Formic Acid (old look was shared rings / dust / a different idea). The other polish passes (threads
4, 6-10) keep the jaws/claw pieces: Demonic Claw's new look is a claw hand. Lesson: a polish pass that replaces a look keeps the
signature piece (jaws of a bite, claws of a scratch) and adds to it.

## THE GROUND WINDOW (2026-12-05, thread "Make hills fade in battle"; three-renderer.js `_gwInject` / `_gwTick` / `_ewNodeGw`)
mondo: "why the fuck can hills not fade???" (THE HAND ORBIT's known limit: a rise between the lens and a unit hid its legs, hologram
showed). The ground cannot fade as a piece (one merged field mesh), so its own shader opens a WINDOW: per fragment, the ray from the
lens is tested against every seen fighter's upright body (feet to top, radius 0.42 x height, at least 0.32 squares); a fragment IN
FRONT of a body on that ray is discarded with a dithered edge. Ground at a fighter's own feet (inside 1.5 radii of its upright line)
opens only where it rises over the feet; farther ground opens at any height (a lens below a fighter, looking up a slope).
- Shared uniforms (uGwOn, uGwEye, uGwU[8] = x, z, feetY, topY) filled once a frame by `_gwTick` from the occlusion tick: up to 8
  fighters, the active one first, fog-gated (`_occSubjectViewerVisible`). Off outside a battle. Viewer-local: nothing to relay.
- Worn by `_hqTerrainMat` (the field, its painted sheets, roads drawn as the field, the merged batches that share the look), the field
  strata / mound looks and their patch-fade clones. `_gwWinMat(src)` = a cached windowed clone (the merged-scenery thread swaps it on
  merged / instanced pieces crossing a sight line, PR #2955; its `_ew_occSrc` keeps WebGPU shadows whole).
- WebGPU: `_ewNodeDress` reads the layer `{ k: 'gwin' }`, `_ewNodeGw` discards in setupDiffuseColor (render-group uniforms: bundles follow).
- Kill switch `window.EW_NO_GROUND_WINDOW = true` (live). Readout `ThreeRenderer.groundWindow()`; `ThreeRenderer.gwTickNow(cam)` fills it
  for a frame drawn by hand; `window.EW_GW_EXTRA = [[x, z, feetY, topY]]` adds a probe body.
- Probe: playtest_handover.js `--gw` (+ `--gwhide=<tilt> --gwzoom=<notches> --gwforce --gwstage`). Learned: the hand camera rides 0.3
  squares over the ground (`_handOrbitLift`), so on Shasta it never sat low enough for a rise to hide the active unit; `--gwforce`
  (a body set under the ground) shows the window opening; WebGPU draws the windowed field (no plain fallback). On the Shasta lodge
  board a unit on row 0 stood 3.6 m over the drawn ground (seating, not looked into).

## THE KEPT ZOOM (2026-12-08)
mondo, Dust Devil (Anubis) on the Threshold: "clicked on dust devil and it zoomed the map out an absurd amount? why do spells do this? ...
then i have to spend time zooming back in even though i was already zoomed in". Cause: arming a spell ran the range fit (battle.js
`_tilePickFrame` / `_clearDropFrame`), which must hold every lit square and the forecast's words clear of the battle panel; with the panel
over the lower half of the screen the fit stood 3x further out than the view he was in (measured on the Threshold, 1728x900: zoom 2.39 or
a wheel zoom of 2.8 -> 0.84). Now ARMING A SPELL NEVER CHANGES THE ZOOM: `_frameSpellTilePick` (free aim, THE CONFIRM FRAME, the quick-menu
placement, THE DROP PICK) and THE PICK IN FRAME in `setTool` keep `_pickKeptZoom()` (the live zoom; the view a menu two-shot or a target shot
left), pitch to `_pickTilt()` and slide the focal half the way to the picked tile, capped so the caster stays in frame (`_pickKeptFocus`).
Every spell, every board. The Move / Build pick keeps its range fit (his 10-14 ask); the action camera's shots are untouched. Viewer-local
camera, nothing relayed. Kill switch `window.EW_NO_PICK_KEEP_ZOOM` (the old fits). Proof: `/mnt/project-files/spell-pick-zoom/`.

## THE CAST IN VIEW (2026-12-24)
mondo, Overdue (a 3x3) picked from the Halfdemon's quick menu on Atlantis: "for aoe spells, the camera zooms out to show more of the map, which is
correct, but then when confirming the spell, it zooms back into a closeup of the caster, which is wrong. How am i supposed to confirm what
I cant see anymore?" Cause: THE KEPT ZOOM (above) sent the CONFIRM step back to the zoom he plays at; a close one held only the caster.
- battle.js `_castWideFrame`: a spell waiting on its CONFIRM (quick menu, a self-cast area, the Abilities pre-pick) keeps the caster, the whole
  footprint and the picked unit on screen, over the battle panel. The kept view stays when it already shows all of that; else the view stands
  back just far enough (`_tilePickFrame` over those tiles, never the spell's whole reach) and never closer than the two-shot he came from.
- `_aimWide` remembers his own zoom: it comes back on cancel (`_ewMenuCamHome`), after the cast (`_captureCineReturnView`, `camera.save`) and on
  the next spell. Any other camera move (his wheel) forgets it.
- `_castViewSoon`: the fit waits (100-600 ms) for the menus to settle; at the click both panels cover the screen and the fit stood 3x too far out,
  then bounced back. Meanwhile the quick menu's two-shot holds (`window._ewQuickArm`), so it is one move.
- Right-click to place it yourself keeps this view. Free aim with nothing picked keeps THE KEPT ZOOM. Viewer-local camera, nothing relayed.
- Kill switch `window.EW_NO_CAST_IN_VIEW`. Proof: `/mnt/project-files/aoe-confirm-view/`.

## THE DROP VIEW (2026-12-26)
mondo: "on To the Moon and other spells like it, where you have to select where to throw an enemy, make the camera zoom out and show a tactical
view of the board, right now it just stays closeup and i have to manually zoom out to see where i throw them". Cause: THE KEPT ZOOM (above)
held the second pick (THE DROP PICK) at his playing zoom too. Arming a spell still keeps his zoom; only the LANDING pick stands back.
- battle.js `_dropWideFrame` (opts.drop from `_dropPickCamCheck`): THE CLEAR DROP's fit (every landing square, the caster, over the panel), a fixed
  head room, never closer than he already was. Spells: To the Moon, Abduction Beam, Dragon Toss, Infernal Hurl, Horn Toss, Suplex, Fifty Times Its
  Weight, Teleport's landing (+ every other `teleportAnyUnit`). A new skyThrow / throwAnyDirection / teleportAnyUnit row gets it by itself.
- `_dropViewSoon` waits for the menus to settle (one move). `_aimWide` keeps his own zoom: back after the throw or a back-out (`_dropViewHome`).
- `_tpsTargetShot` never takes a landing pick back to the close two-shot. Viewer-local camera, nothing relayed (a guest frames its own pick).
- Kill switches: `EW_NO_PICK_KEEP_ZOOM` / `EW_NO_CAST_IN_VIEW`. Proof `/mnt/project-files/throw-camera/`.

## THE IDLE BATCH LEAVES (2026-12-20, master plan job 03)
three-vfx.js `_batchGroup` makes one InstancedMesh per (pool, blend, effect picture) and kept each for the whole match: mondo's PC rows 324-328 counted 8 -> 57 groups in four minutes, nearly all empty (another match: about 170). `_batchFlush` now stamps a group when it goes empty (`idleAt`) and after 20 s takes it out of the scene, disposes its material, its own attributes (the shared plane's are taken off the geometry first) and the mesh (the 'dispose' event frees three's draw record), and forgets its key; the next particle of that picture builds it again. `_batchStat.freed` counts them. Off: `window.EW_FX_KEEP_BATCHES`. Cloud: 37 groups left after every spell cast twice -> 10.

## NO DRAWN MOUTHS: THE 3D JAWS ON EVERY BITE (2026-12-26)
mondo: "for a spell like devour soul, there is a bad looking 2d mouth and teeth, can we completely remove that from all spells that use it? We have 3d upper
and lower jaw/teeth we can use". Never draw a mouth or a row of teeth on a flat card again: a bite is `_fangsMouth` / `_buJaws` / `_sigJawsBite3D` (THE FANGS).
- The four drawn sheets are deleted: `hx-fangs` (Devour Soul, Nightmare Pulse), `n5Fang` (Drag the Kill, Throat Hold, Killing Bite, Royal Blood),
  `bu-incisor` (Gnaw, Plague Bite), `l4jaw` (Apex Roar's old maw, only seen with `EW_NO_BU_VFX`).
- `_fangsBite(el, openAt, shutAt)` = the bite over time (1 open, 0 shut): gape, slam, two grinds. `_n5Jaws` comes in from the biter's side, with a seat-colour ring.
  Devour Soul: the jaws hang three quarters of a square in front of the demon's face, bite the soul on the hit, chew, and the gulp goes down his throat. Nightmare Pulse: one mouth over
  the nine squares. Gnaw: five small quick bites (its extra big jaws of THE SIGNATURES KEPT left). Plague Bite: its one `_sigJawsBite3D`.
- `_BU_FANG_FAMS`: a race with a bite family streams the model first; while it streams no mouth is drawn.
- Still drawn on purpose: puncture marks, ant mandibles, the lips of a kiss, the Spring Snare trap, the skull of Death Rattle, the raptor heads.

## EACH UNIT ITS OWN STACK (2026-12-27)
mondo (a playtest list): Hybrid Assault's five numbers lay all over Bigfoot, Entangling Roots' four targets could not be told apart, "Will probably
need to make the default floating numbers size smaller", and the central Nexus counter lay on the active character.
Causes: every pop on screen shared ONE pile; the pops of one unit were moved clear of the bodies one by one (their own jittered spots), so five hits
spread over a third of the screen; a hit's swell came after the Biggest number limit.
- THE SMALLER NUMBERS (three-renderer.js `FLOAT_NUM_K` .65, `FLOAT_WORD_K` .75, floors `FLOAT_READ_NUM` 3.4 % / `FLOAT_READ_WORD` 2 % of the screen height).
  They multiply his UI Maker sizes, whose sliders still work. The swell (battle.js `_ewSwell`) now counts under Biggest number.
- `_layoutOwnStacks`: one stack a unit: the newest number full size at the bottom, its earlier hits small (`FLOAT_PAST_K` .6), two a row, above it; words over
  them, the same word once. `_floatPlaceBlocks` moves the stack WHOLE, nearest its own unit, clear of the bodies, plates, other stacks and the HUD.
- Only the 'stack' layout; `side` / `scatter` are as before. Viewer-local, each player lays out his own screen; only units this viewer can see count.
- THE COUNTER CLEARS THE BODIES (`_nexusLift`): the Nexus counter goes up, or down when there is no room above, off the acting unit, a spell's two and
  whoever stands in the zone, and their plates. A free place under the HUD's box is the second choice (it fades there, as before).
- Kill switches: `EW_OLD_NUMBERS`, `EW_NEXUS_LOW`. Probe: `playtest_numbers.js`. Read-out: `ThreeRenderer.nexusPlates()`.
- Measured at 1280x720, WebGL: Hybrid Assault's numbers 9 % of the screen height each -> newest 5.8 %, earlier 3.4 %; four foes in a file 7 overlaps -> 0;
  the counter on a unit just behind the zone covered 74 % of the body -> 0. NOT checked: WebGPU, an online guest, the UI Maker preview.
  Left: with the lens very close on four in a file one overlap can remain.

## THE STRIKE ON THE HIT (2026-12-29, performance plan job 08)
Many attacks wind up inside their own hit look: Dragon Slash's heavy cut fell about 0.8 s after its damage and its number. Timing only: no look, damage, cost or rule changed.
- **One table** (three-vfx-effects.js `_STRIKE_MS`): how long each hit look takes from its start to its own blow, for the 24 single-target attacks where that is 190 ms or more. battle.js `_fireImpactOnHit` starts the look that much early
  (`part: 'sig'`, `strikeIn` = the time left) and leaves the flash, the shake and the sparks on the damage (`part: 'rest'`). Used by the strike leap, the flying shot's arrival and a charge (a charge's look starts inside the run, never before it).
  A look with less time than it needs is quickened (`_sigSlashCombo3D`, `_sigClawCombo3D`).
- **Area spells** (`_AREA_STRIKE_MS`, read by battle.js `_setupAoeCameraAndTiming`): Call the Ancestors, Paparazzi Flash, Host Fetter, Morning Star, Tempest, Nebula. The look starts early, up to the camera's travel to the target, and the damage waits only for what is left.
- **A new spell whose hit look winds up** adds its row. Find the time with `playtest_attack.js` (`CLOCK=1`, word `sweep_impact` or `sweep_aoe`): it fires every mapped look alone and lists when each shakes the board.
- The first hit of a multi-hit strike leap drew its look twice; once now. Both parts ride the usual relay, so the second player sees the same timing.
- **Combos** were already on the hit's clock (THE DUAL TECH SET PIECES). One gap closed: with the effect pool full, a set piece was refused and nothing at all was drawn; the plain streams fly now.
- Left alone on purpose: looks with their own bolt (Mind Shatter, Shared Ego Death, Time Rewind, Absolute Zero), Black Hole's long pull, Feeding Frenzy, Air Mail, Trapdoor.
- Kill switch: `window.EW_NO_STRIKE_LEAD = true`. Probe: `playtest_attack.js` (any spell id; `dragonSlash:EW_NO_STRIKE_LEAD` = the old way in the same match; `combo_all`).

## KI WAVE, THE ANIME BLAST (2026-12-29)
mondo: "that ki wave needs to look a lot better, that doesnt look like an anime fighter blast at all, just a flat boring cylinder of light." He picked
the mock-up (blue for yours, pink-orange for the enemy's). Looks only: path, wall stop, slope and `arriveMs` are job 07's (champions-combat.md
"ONE ATTACK, START TO FINISH"), and the damage and number land when they did. Clip + pictures: project files `ki-wave-anime/`.
- **The look is drawn ink, not glow:** three flat tones (`_KI_PAL` deep / mid / hot) with hard torn edges, on ribbons that turn to the lens
  (`_kiRibbon`), flame shapes redrawn every ~60 ms while the motion stays smooth. Only canvas pictures, basic materials and sprites, so
  WebGL and WebGPU draw the same. No model, no shader, no bloom.
- **The parts** (three-vfx-effects.js, block "KI WAVE, THE ANIME BLAST"): `_kiCharge` = the ball between the hands (both hand bones, `_kiHands`),
  held until the wave's first tick takes it; `_PZ_SIGS.f4KiWave` = nose, body, two coils, three bolts, muzzle, floor light; `_kiTorn` = dust and
  chips square by square; `_kiHit` = the star behind the struck body, two rings, spokes.
- **Never hides the hit:** past the struck body the wave runs behind it (`back()`); a lens looking down the beam thins it (`seeThru`).
  `entry.clean = true` on a run keeps THE CLEAN READ (`_hsTame`) from fading it to glass: it does its own clearing.
- **The side colour** is the viewer's (`_kiPal` -> `_rfSides`), and the stage under the cast wears it too (`_kiStagePal`).
- **The pose:** data.js `raceKiWave.animClip` = Push_Forward_and_Stop, both palms out. A clip's settings are shared: the first row that names it wins.
- Gone: the gold tile rings (`raceKiWave_impact_tile` is empty) and the round head sprite. Freeze Breath and Entropic Beam are not touched.
- Off (the old gold line): `window.EW_NO_KI_ANIME = true`; the gold tile rings do not come back with it.
- Probe: `playtest_attack.js` `LIVE=1 CLOCK=1 LANE=long`, then `pics_ki`; `EW_PROBE_GL=firefox FLAGS=EW_PROBE_NO_DRAW` = his browser (draw only for the
  picture, or the software GPU falls minutes behind). Stonehenge crashes the cloud tab; Area 51 works.
