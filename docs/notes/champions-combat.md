# Notes: champions-combat

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Battle rules, champ rework, races, Nexus/Arena, targeting, badges.
Append new notes for this system at the end of this file.

## ⇄ RESERVES — the bench in the respawn modes (2026-09-14, local delivery)
Match-select CONFIG → **RESERVES: Off / ⇄ Bench** (match-select.js, sticky
localStorage `ew_reserves`, offered only when the mode has `respawns` and is
not Clash / FFA; mirrored into map.js `_msReserves` → `_msConfirm` sets
`state.reserves` and sizes the party like Gauntlet: `CONFIG.teamSize` =
`RESERVE_RULES.roster` (8 — the Team Archive's cap), `CONFIG.gauntletDeploy`
= `RESERVE_RULES.deploy` (4, the chosen team size caps it lower), SPAWNS
sliced to the deploy). Constants: data.js `RESERVE_RULES` (on `window`).
The Gauntlet plumbing (battle.js `state.bench`, `doSwitch`,
`_gauntletPartitionBench`, the replacement modal) is shared through ONE gate,
**`_benchOn()`** (= Gauntlet OR `_isReservesMatch()` = `state.reserves`, which
SYNCS — never gate on CONFIG there); every site that read `_isGauntlet` for
the bench reads it now (partition, wipeout counts, spawn zones, the SWITCH
blade, the party dock strip, the AI retreat). The reserves-only rules read
`_isReservesMatch()`: **(1) the bench is a rotation, not a hospital** — a
switch keeps HP / MP / lingering statuses (stat stages + shield reset, as in
Gauntlet), nothing heals on the bench; **(2) death owes the ladder, the
ladder follows the seat** — map.js `defeatUnit` keeps `_respawnIn` and calls
`_reserveQueueSeat(fallen)`: the human picks at the death (the Gauntlet modal
with `seat: true`, `fallenId`, `rounds`; WAIT keeps the fallen unit; hud.js
`GauntletReplaceModal` → `_reserveSeatPick(player, reserveId|null, slot,
resume)`), the AI takes its healthiest free reserve above `seatMinHpPct`;
the promise is `fallen._seatFillId` / `reserve._seatFor` (a promised reserve
leaves the FREE list — `_gauntletReserves(player, { free: true })`, the
switch verb's read); NOTHING moves until `processRespawns` revives the
fallen unit on the clock at a zone the team holds (the Nexus spawn lockout
applies), then its tail calls `_reserveTakeSeat(unit)` — the reserve stands
where the fallen unit respawned (its own HP, Spawn Guard) and the fallen
unit revives ON THE BENCH: one body per death, on the ladder's clock; **(3)
switching costs the turn, not a spawn** — `switchApCost` 2, the incoming
unit acts with the leftover AP, and `_switchesLeft(player)` caps voluntary
switches at `switchesPerRound` (1) per team per round (`state.
_switchesThisRound`, reset at the round transition + match start; Gauntlet
stays uncapped). **THE COUNTER-PICK CHIP**: hud.js `_hrlgReserveMatchup(r,
st)` = ▲ enemies the reserve hits WEAK / ▼ enemies that hit it WEAK, the
same `getTypeDamageMultiplier` read as the damage roll, gated by
`_isUnitVisibleToViewer` (screen-true, RULE #2); it rides the switch blade's
`note` (`noteColor`) and the seat modal's rows. **ONLINE (RULE #2)**:
`doSwitch`, `_gauntletDeployReserve` and `_reserveSeatPick` are wrapped in
online.js (the `bench` game-action — not `engine`: a seat pick names a DEAD
seat during anyone's turn); the host validates by the SENDER (`remoteP`
owns the switching unit AND it is the active unit; the pending replacement
is the sender's). A human seat is LOCAL **or REMOTE** (`_benchSeatIsHuman`)
so the host waits for the guest's pick; the guest's modal reads the synced
`_gauntletPendingReplace`. This also fixes Gauntlet's switch, which was
host-only. NOT BUILT: the online LOBBY has no RESERVES toggle (its friendly
config carries mode / map / teamSize / rounds only) — a reserves match is a
VS-CPU launch today; the engine + relay are ready for it. `npm test` runs
`reserves.test.js`. Unseen live (RULE #1c): the seat modal over a paused
enemy turn, the chip's colours on the blade, the dock's 🪑 tag.

## TRAINING MATCH (instant CPU turns vs a human) — added 2026-09-07
Match-select → CONFIG column → **CPU TEMPO: Cinematic / ⚡ Training**
(match-select.js, sticky via localStorage `ew_training_match`; mirrored into
map.js `_msTraining` → `_msConfirm` sets `state.trainingMatch`). The human
plays P1 normally; whenever a CPU-controlled unit becomes the active blitz
unit, battle.js `_syncTrainingTurbo` (called from `_continueBlitzWithUnit_impl`)
flips `state._aiTurbo` on: `_skipVisuals()` → true, camera + animations
forced off (restored from `_preTurboVisualPrefs`), `getDevSimSpeedMultiplier`
→ `TRAINING_TURBO_MULT` (64), `_waitForAnimationsThen` tight poll, AI
telegraph/activation delays zeroed, SFX muted (audio.js). It's cleared for
the human's units, at the end-of-round sequence, in `finalizeMatch` and at
match start. Floating damage numbers are NOT visual-gated so the CPU's hits
still pop. Other launch paths (campaign, MD, spell lab, `_selectMode` labs)
reset `state.trainingMatch = false`; online never turbos (skip-listed in
online.js). Renderer/VFX gates that used to read only
`devAutoSim && !_devSimShowAnims` now also honour `state._aiTurbo`
(three-renderer.js `actionGlowStart`, three-vfx-effects.js timers, state.js
storm lightning). Blitz-turn modes only — Simul has no per-side turn.
**Imitation (same session):** in a training match the CPU LEARNS from the
human. At each human doMove/doAttack/doSpell/doGuard, battle.js
`_imitObserve` calls ai.js `window.aiScoreMargin(unit, action)` — which
runs the CPU's own ranking (`rankCandidates`, now shared with `aiTakeTurn`)
for that unit, finds the human's action among the candidates (a move the
scorer never proposed is scored synthetically: joint move×action value −
tile danger) and returns human − CPU-best score margin. On a disagreement
a random subset of `AI_WEIGHT_DEFAULTS` keys is probed by finite
differences (`_aiWeightProbe` override in `getAIWeight`) and each key that
closes the gap steps 2% of its range, clamped, into `_aiTrainedWeights`
(the same champion table the A/B lab tunes; persisted via saveAIWeights).
Match-end log line summarises; `window._ewImitationSnapshot()` for numbers;
`EW_AI_DEBUG` logs each disagreement; kill-switch `EW_NO_IMITATION`.
Stats key `ai-imitation-stats-v<schema>`. Reset = Training panel → Reset.
The match-end REPORT is a persistent panel (`#imitReportPanel`, created by
battle.js `_imitShowReport`, z-index above the result overlay) with Export
JSON / Copy / Close; it hides on `hideResultOverlay` and at the next match
start; `window._ewImitationReport()` reopens the last one. (Also fixed
2026-09-07: the Arena victory tally zipped P1/P2 detail rows by index and
crashed `showResultOverlay` when only one side had a Bounties row.)

## ENTROPY STRIKE — THE SIX APOCALYPSES (typed team attack) — added 2026-09-07
The full-gauge team attack is no longer typeless: the ⚛ ENTROPY row on the
bezel now OPENS a picker (hud.js `_hrlgEntropyBlades`, `actionMenuView ===
'entropy'`, gated in ui.js `chooseActionMenu`) with one row per damage
type — **For All Mankind** (human) · **Invasion Day** (alien) ·
**Revelations** (divine) · **Hell on Earth** (unholy) · **Robot Uprising**
(tech) · **Reality Shift** (anomaly). Catalogue: data.js
`ENTROPY_STRIKE_TYPES` / `ENTROPY_STRIKE_TYPE_ORDER` (also on `window`);
read it through battle.js `getEntropyStrikeType(id)`. Damage: `doEntropyStrike
(unit, strikeType)` passes the type as `spellType` to applyDamageToUnit, so the
TYPE_CHART judges every victim (weak ×1.30 / resist ×0.75 + the trigger's
STAB) — no element layer. `getEntropyStrikeForecast(unit, type)` (weak /
resist / neutral counts, avg mult, stab) feeds the picker's intel chips and
`getEntropyStrikeBestType(unit)` (the AI's pick, ai.js `scoreEntropyStrike`
→ `strikeType` on the candidate; also the default for any caller that omits
the type). Presentation: `_ewsPlayCinematic` is a shared skeleton (typed
banner `.ews-t-<id>` in styles-cinematic.css, splitscreen charge, crane,
per-enemy camera beats, restore) that delegates every beat to the type's
DIRECTOR in `_EWS_DIRECTORS` (siren / pane / world / enemyCam / lead /
strike / resolve + FIXED chargeMs/staggerMs/resolveMs). Directors use the
CineFX kit (cineGrade, cineInsert — new kinds k-stamp / k-signal /
k-scripture / k-terminal / k-glitch — cineFreezeFrame, cineSlowMo,
cineDollyZoom, the named shots) and the VoidStage (`opts.maxMs` added so
the ultimate holds the void through every strike; scarcity gate bypassed
on purpose). RELAY RULE: VFX that online.js relays by itself
(sigUFOFleet3D, spawnProbeDescent3D, tileGlow) fire only when
`!ctx.relayed`; the DOOR synth kit (`playDoorSfx`) is NOT relayed so both
screens voice it. Online: `strikeType` rides the `doEntropyStrike`
game-action and the `entropy-cine` relay; Simul plan steps carry it too.
`npm test` runs `entropy-strike.test.js` (catalogue ↔ directors ↔ CSS).

## NEXUS REWORK — Arena's zones are the economy — added 2026-09-12
data.js `NEXUS_CAPTURE_THRESHOLD` is **4** (was 6) + `NEXUS_HOLD_HEAL_PCT`
(0.15) / `NEXUS_HOSTILE_DMG_PCT` (0.25) / `NEXUS_CUBE_DMG_PER_ZONE` (0.5,
cap `NEXUS_CUBE_DMG_MAX_MULT` 2). ONE tick engine — ui.js
`_nexusApplyTicks(nex, section, team, ticks, creditUnit)` — fed by three
sources: `channelNexus` (1 AP, +1), **`nexusOnUnitArrive(unit)`** (the
step-on tick: +1 per unit per zone per round, `unit._nexusStepStamp`;
called from battle.js `completeMoveAlongPath` next to `checkFlagPickup` —
four bodies on a fresh 2×2 zone flip it on the spot; an enemy already
standing there = CONTESTED, no tick) and `processNexusIncome` (round
transition, +1 / +2). A tick against an OWNED zone drains the owner's
pips first; the zone goes neutral when they hit 0 (the enemy loses it
right there), then your own pips build. **No instant Nexus-Dominance win
any more** — the prize is the **SPAWN LOCKOUT**: map.js
`getRespawnZoneFor(player)` → the home spawn nexus while you hold it,
else the nearest other zone you hold (the centre, their spawn), else
`{ locked: true }` and `processRespawns` parks the unit (`_respawnIn` 0,
`_spawnLocked`) until the team reclaims a zone; `_respawnTileSafe` skips a
zone tile that was dug into lava / flooded / walled (zones are BUILDABLE:
battle.js `isObjectiveTile` now guards the Cube tiles ONLY — reshape /
dig / flood / block / terrainCreate all work on nexus and spawn tiles;
zone membership is by coordinate, never by terrain key). Zone perks
(battle.js end-of-round block, was spawn-only): every unit standing in a
zone reads the NEXUS owner first (`getNexusAtUnit`) — ally of the owner
heals HP + MP + cleanse, enemy of the owner burns `NEXUS_HOSTILE_DMG_PCT`
(the paced scorch beat); map.js `getSpawnZoneOwnerAt` answers the spawn
nexus's owner in Arena (0 while neutral), the home team elsewhere. Cube
siege: ui.js `getCubeDamageMult(player)` = 1 + 0.5 per held zone that is
not your own spawn, applied in doAttack's Cube branch (both paths, `⬡
SIEGE ×1.5` float). Presentation goes through ONE door — ui.js
`_nexusFx({ kind: tick|contested|neutral|capture|lockout|restored, section,
player, x, y, prog, thr })` (floats at the zone centre in the new `nexus`
float kind, the `_nexusProgress/_nexusChannel` auras, banners, SFX,
shake) — routed through `window._nexusFx` so online.js's wrapper relays it
(`nexus-fx`; the guest replays with `relayed = true` = banner / SFX /
shake only, the floats + VFX ride their own relays). Renderer:
`rebuildNexusWalls` draws EVERY zone (spawn nexuses included — the
sanctuary curtain / spawn wash skip them in Arena) as a terrain-hugging
perimeter: per-tile owner wash on that tile's top, rim line + halo on each
exposed edge at `tileTopY`, gradient SKIRTS down cliff faces where the
ground steps across an edge or between two zone tiles, a short additive
curtain; `_computeNexusSerial` folds `_terrainVersion / _heightVersion /
_voxelVersion` in so building on a zone redraws it that frame. The zone
meter is PIPS (`.nb-pips`, one per tick, `nb-pop` on change, `⛔ Pn LOCKED
OUT` under a stolen spawn). HUD: CHANNEL row shows `⬡ n/4` (+ `ONE MORE`),
the scoreboard's `⛔ Pn SPAWN LOCKED`, dead turn chips say NO SPAWN POINT.
AI: `scoreNexusChannel` / the Arena macro goals score the lockout (we
hold nothing → +200 / sprint; their last zone or spawn → lock them). Legacy
`nexus_dominance` labels stay for old records. `npm test` runs
`nexus-rework.test.js` (source guards for all of the above).

## ARENA RULES — fixed Key pool + round safety cap — added 2026-09-07
Arena (state.js `MULTIPLAYER_MODES.arena`) scatters a FIXED pool of
`keySpawnCount` (5) Keys and wins THRESHOLD STABILIZED when one team CARRIES
`keysToWin` (3) at once; `roundLimit` is 100 — a safety cap only (composite
Arena score, then Sudden Death), because a match must end on a real win
condition (AI training / balancing wants every objective live, comebacks
included; a tighter cap returns later). Read the numbers ONLY through
battle.js `getArenaKeyRules(mp)` / `getKeysToWin(mp)` — modes without the
two fields keep the legacy "carry every Key on the board" rule and the map's
`CONFIG.winHourglasses`. A fixed pool never restocks (the round-10
`spawnPeriodicHourglasses` top-up is skipped). `state.hourglassTarget` is set
at spawn for ai.js `assessWinCondition` and syncs to the guest. HUD tower
block shows `🗝 held/needed`. See PLAYTEST_NOTES "ARENA RULES PASS".

## THE PASSIVE BATCH (CHAMP_REWORK_PLAN Phase 3) — added 2026-09-07
Every §5.2 passive is a `PASSIVE_DEFS` row (data.js) whose HOOK FIELDS the
engine reads through `unitPassiveValue(unit, key)` — never the race. The
header comment above `PASSIVE_DEFS` lists every field and its consumer; plan
§5.7 has the per-passive table. Rules that came with it: `getEffectiveRange
(unit, opts)` — pass `{ item: true }` for thrown-item reach (Longshot is
basic-attack only); `applyStatStageBoost(…, { perm: true })` makes a
permanent ledger entry (`statStageMods[i].perm`, skipped by the tick, the
badge timer and buff purges; death resets it); `unitCryptidHiddenFrom` rides
`isUnitConcealedFrom` (renderer + AI + nameplate eye) and is gated again in
`doAttack` / unit-targeted `doSpell`; `_applyRoundStartPassives()` runs
before EVERY `buildBlitzTurnOrder()` (Lycanthropy's `wolfForm` carrier, Mad
Genius); `buildBlitzTurnOrder` tiers by `getEffectiveSpd` (stages reorder
initiative) and Quickdraw heads its tier. New status fields: `healTakenMult`
(applyHealingToUnit), `magicDamageTakenMult` (applyDamageToUnit, magic only).
Adding a passive = one `PASSIVE_DEFS` row + one `RACE_PASSIVES` id + a
`PASSIVE_VALUE` price in check-grades.js; `npm test` (champ-rework.test.js)
fails on a missing def, a slot overflow (flying counts), an unpriced id, or a
`PLANNED_PASSIVE_ALLOWANCE` row for a race that already wears its passive.

## THE STATUS BATCH (CHAMP_REWORK_PLAN Phase 4) — added 2026-09-07
Every §5.1 status is a `STATUS_DEFS` row (data.js, the Phase 4 block after
`wolfForm`; its header comment lists every hook field → consumer). The
engine reads FIELDS, never ids: `countsAs` (bonusStatusMatches — Corroded
is Burn AND Poison), `blockSpells` (`unitSpellsBlocked` — the ONLY
silence gate; never call `unitHasStatus(u,'silence')` at a cast site),
`rangeDelta` (getEffectiveRange, generic), `basicAttackStatus`
(Incendiary), `hpMaxMult` + `onApply`/`onRemove` (Monstrous; the hooks
fire from applyStatusPayload / clearStatus — `onRemove` runs BEFORE the key
is deleted), `grantsFlight` (map.js canFly + `levitateUnit` /
forceGroundUnit), `shedMotes` (finishMoveAt → dropPixieDust, blind on
step), `linkEcho` (`_procLinks` after every damage application; partner
ids ride the PAYLOAD: `partnerId` / `allyId`), `dragDamagePerTile`
(`_tetherFollow` in finishMoveAt), `fear` (`_fearFleeMove` at the
victim's activation), `realm` (`isUnitRealmShieldedFrom` — target /
damage / heal / status gates). state.js `getNextBlitzUnit` skips ANY
status with blockMove + blockAction (stun, frozen, Stoneform). Adding a
status = one row + `STATUS_LIBRARY_DESCS` + `_STATUS_EFFECT_IDS` +
`_HRLG_SB_COLORS` (+ ai.js `HARD_CC` / data.js `_MF_*` if it denies
turns); champ-rework.test.js fails on a missing registry. §5.6 RULE: a
non-capstone `statStageBoost` is ±1 (ring-3 capstones ±2; Calcify −2) —
the test enforces it. Possessed / Infected are rows only until the
`possess` kind (Phase 5 wave B) wires `getControllingPlayer`.

## TWIN NODES (race-tree nodes that hold two spells) — added 2026-09-07
CHAMP_REWORK_PLAN §4 / §4.6 (Phase 2). A `RACE_TREE` entry (data.js) may be
a 2-id array: the node holds two ALTERNATES, exactly one equips (1 slot,
the node's ring cost + tier), the other is a free respec. Read rows only
through `getRaceTreeRow` (pairs intact) / `getRaceTreeSpells` (faces =
first alternate, the flat shape every legacy caller expects) /
`getRaceTreeAlts` (`{ R3: [a, b] }`) / `getRaceTreeAllIds`. A unit's
tree (`buildUnitSpellTree(race, cls, sec, equippedIds)`) resolves each twin
node to its equipped alternate else its face and exposes `tree.alts`; ALWAYS
pass the equipped ids so the node wears the right spell. `isTreeLoadoutLegal`
rejects both alternates at once, `treeLegalSubset` keeps the first,
`buildTreeLegalLoadout` rebuilds the tree per pick. Builder: ⇄ badge on the
chip, "⇄ other" under the name, one picker overlay shared with the
Freelancer sockets (`twinPick` / `flSocketPick`), swap-in-place via
`twinCandidate`. Saves unchanged (flat `customSpells`); online host
validation already funnels through `treeLegalSubset`. Adding a twin = one
row edit + `npm test` (content-schema.test.js checks the shape, tiers,
one-alternate rule, repair and random walks).

## PHASE 5 WAVE A (CHAMP_REWORK_PLAN §5.9) — added 2026-09-08
The first spell wave: 16 new `RACE_ABILITIES` rows on their §6 twin nodes
(QB Sneak, Transform, Snowball Volley, White Christmas, Ice Shard,
Incendiary Rounds, Grave Chill, Tail Whip `raceDinoTailWhip`, Apex Roar,
Treeline Retreat, Stoneform, Piercing Arrow, Freeze Breath, Sky Tackle,
Cluster Rockets, Plasma Cannon), renames with ids kept (Stampede, Arrow
Volley, Heat Vision, Flat Earth), Perch Form deleted. New kinds:
**`transform`** (battle.js `doSpell` branch toggles the `carForm` /
`mechaForm` carriers at 99 rounds; the model rides `UNIT_ANIM_OVERRIDES
[race].formSprites` via `unitStanceForm` / `_formSpriteFor`, which the
apply/revert sprite beats honour) and **`tackle`** (the damage branch +
`_runPostEffects`: carry `pushDistance` down the charge line, caster lands
one tile behind, `collisionBonus` / `collisionStatus` on a wall or body).
New flags the engine reads: `executeBelowPct` (`_applyExecuteRider`, also
on the delayed Take Aim record → state.js), `onKillHealPct` /
`onKillRefundAp` (`_applyOnKillRiders`), `lineWidth` 2–3
(`getLineSpellLaneOffsets` — `_applyLineDamage`, ray footprint, direction
preview), linePush `collisionBonus` / `collisionStatus` /
`collisionStatusBoth`, `terrainDeform.flatten` (+ `radius`), zoneDebuff
`expireTerrain`, STATUS `spellRangeDelta` (`getEffectiveSpellRange`).
Fixes that came with it: `damage`-kind `pushDistance` and escape-kind
`statusEffects` were never applied (now they are — plan §10 #27). Adding
a wave-B/C spell = data row + tree node + a `SPELL_MAP['<id>']` family
alias in three-vfx-effects.js + a `WAVE_A`-style row in
champ-rework.test.js; a new KIND also needs `SPELL_KIND_META`, a `doSpell`
branch, ai.js `scoreSpell` + `findSpellTarget`, hud.js parts, ui.js
`_SLB_KINDS`. `npm test` guards all of it.

## PHASE 5 WAVE B (CHAMP_REWORK_PLAN §5.10) — added 2026-09-08
Control + links: ten rows on ghost / zombie / demon / shaman / vampire /
succubus and five kinds. **`possess`** (Possession, Enthrall, Infect,
Thrall Bite): battle.js `possessUnit` applies the control status and
FLIPS `unit.player` to the caster's seat (`_origPlayer` = home) — every
`unit.player` consumer (HUD gate, `runComputerTurn`, fog, targeting, the
online guest-emit gate) hands the body over with no special cases;
data.js `_releaseControl` (the statuses' `onRemove`) and battle.js
`releasePossession` (map.js `defeatUnit` calls it) hand it back;
`maybeAdvanceTurn` spends one activation per controlled turn;
`showPossessedActivation` opens the turn (relayed as
`possessed-activation`). Read `getControllingPlayer(unit)` /
`unitHomePlayer(unit)`, never `_origPlayer` directly. **`link`** (Soul
Bind, Voodoo) and **`transfer`** (Sacrifice) are the first TWO-CLICK
casts: `SPELL_KIND_META.twoClick`, the first legal click is remembered in
`state._spellPick1` `{ id, spellId, x, y }` (nothing spent; the gate sits
right before doSpell's commit point), the second resolves; the drum /
prompt / hud chip follow `_twoClickPick(spell)`; `clearSpellPick()` on
cancel / ESC / turn end; online the guest picks locally and its second
click carries `partnerId` (host dispatcher seats it); `_spellPick1` is
skip-listed + guest-local; the AI stashes the partner in
`_aiPairPick[spell.id]` and the executor seats it. **`shadowRealm`**
(Shadow Realm★) crosses `partnerId` on both, director
`CINE_SEQUENCES.raceShadowRealm` = the `shadow` Void palette (+ css
`vp-shadow`). **`cannibalize`** is corpse-targeted through
`spellTargetsCorpses(spell)` (raiseDead OR meta `corpseTarget`) — use it,
never `kind === 'raiseDead'`. Adding a possess / link spell = a data row
+ tree node + `SPELL_MAP` alias + a `WAVE_B` test row; `npm test` guards
the kinds, the seat flip, the two-click gate and the relay.

## PHASE 5 WAVE C (CHAMP_REWORK_PLAN §5.11) — added 2026-09-08
Summons, tethers, terrain: eighteen rows on cowboy / mad scientist / black
goo / fairy / ghoul / atlantean / dragon. **`summonUnit`** (Whistle's Hound,
Summon Creation): a WALKING TURRET in `state.turrets` (`summon: <key>`,
`hitsToKill`, `move`, `reveals`, `armored`; `summonDef` on the row) — the
raiseDead zombie's template, so fog / `damageTurretAt` (now takes
`opts.damageType`; armored = physical hits count half) / the renderer
(`_buildSummon3D`) / the HUD nameplate / state-sync come free;
`processTurretVolleys`' walker branch hunts the owner's ENEMIES only, reveals
Invisible within `reveals` first, walks `move` tiles, strikes adjacent with
`sourceUnit` = the caster. **Goo terrain = the existing `swamp` Black Ooze
row** (never add a `goo` key): `enterStatus` (finishMoveAt) + a
`{ type: 'status' }` endTurn result (map.js applyTerrainTurnEffects) Goo
whoever touches it; **timed painting** through battle.js
`_paintTimedTerrain(cx, cy, { terrain, radius, rounds }, unit, label)` →
`state._timedTerrain` (prev terrain remembered, reverted by
`_tickTimedTerrain` at the top of processEndOfRoundZonesAndSeeds) — used by
`paintTerrain` on damage (`_runPostEffects`) / barrage rows and by Oozing's
`trailTerrain`. Flags the engine reads: `lineZone` (`_applyLineDamage` →
radius-0 `_activeZones` entries; every `zone.radius || 1` became `?? 1`),
`onlyTerrain` on a teleport (`getTeleportTerrainTiles`, gate + ui.js
highlight + AI), `statusFirst` (status before the hit), `purgeBuffs`
(`removeBuffs`). The `pull` branch now applies `spell.statusEffects` (it
never did) — Lasso is the rope (`tethered` 2). Tsunami★ took Great Flood's
r4 seat (Flood stays authored, off-tree). Adding a summon = a row with
`kind: 'summonUnit'` + `summonDef { key, name, move, dmg, hits, reveals?,
armored? }` + a `_buildSummon3D` look for a new key; `npm test`
(champ-rework.test.js "Phase 5 wave C" ×3) guards the rows, the terrain
plumbing and every engine site.

## PHASE 6 — THE TWO NEW RACES (CHAMP_REWORK_PLAN §5.12) — added 2026-09-08
The last phase of the champ rework: **gangster** (Gunslinger, `shank`;
Stomp Out → Drive-By ⇄ Hit a Lick → Choppa → Extended Clips★) and **nun**
(White Mage, `devout`; Purify ⇄ Smite → Blessing → Prayer → Hallelujah★)
are real races — 98 in `AVAILABLE_RACES`, in every race table on BOTH
sides (server.js `AVAILABLE_RACES` + `ACCT_STARTER_UNITS` literals; `npm
run test:parity`). The nun is her OWN race: `RACE_PROFILES.priest
.labelFemale` is 'Priestess' (same whitemage female model, shared by
`RACE_MODELS_3D.priest.female` and `.nun.female`), the Nun's user-authored
`DOOR_ROSTER_LINES` sit under `'nun'` (moved, never rewritten), she is a
starter. **The gangster's art landed 2026-09-10** (R2
`Assets/Sprites/Races/gangster/`): `_mkUAL('gangster',
'thug_gangster_reali')` in `RACE_MODELS_3D`, his OWN single-file 2D sheet
(`_SINGLE_FILE_RACES`; the gunslinger-folder borrow is retired), and a
starter on both sides now — no `basicAttackKind` (Gunslinger range 2
quick-draws; up close he SHANKS, so `castMelee` is flavoured to
Punch_Cross). His five spells stopped aliasing other races' VFX: authored
`raceStompOut_impact` · `raceDriveBy_muzzle` + `_impact` ·
`raceHitALick_impact` · `raceChoppa_beam` + `_impact_tile` ·
`raceExtendedClips_aura`; Choppa's `projectileOverride` was REMOVED so the
line branch takes the (relayed) beam path instead of flying one sprite,
and Drive-By's `afterShot` is a real beat (ranged clip + muzzle at the
caster + gunshot + impact). Still missing from R2: his `portrait.png`;
his `DOOR_ROSTER_LINES` are user-authored (A15) and unwritten. See
CHAMP_REWORK_PLAN §9.8. New kinds (battle.js `SPELL_KIND_META` + `doSpell`):
**`steal`** (the hit, then `_stealFromUnit` moves `stealKeys` Keys +
`stealItems` items — Plunder keeps its utility id) and **`cleanseArea`**
(3×3 tile cast: allies lose every `kind: 'debuff'` key via `clearStatus`,
enemies lose every buff via `removeBuffs`; nothing applied). A `dash` may
wear **`afterShot { dmg, range }`**: after the slide, `_afterShotTarget`
(weakest visible enemy in LOS of the landing tile) takes the bullet; a
`dmg: 0` dash only shoves. ai.js scores/targets all three; hud.js parts,
ui.js `_SLB_KINDS` / AoE preview, data.js `SIM_DEFAULTS` know the kinds.
check-grades.js `PLANNED_PASSIVE_ALLOWANCE` is EMPTY now — a future
planned passive goes back in as `race: value`. Adding a race = the §5.12
table list (data.js ×15, sprites.js ×5, server.js ×2, lore ×2) and the
Heat Death ladder's top tier (`ACH_CATALOG` champsMastered = roster
size; achievements.test.js pins it). `npm test` (champ-rework.test.js
"Phase 6" ×3) guards every table and engine site.

## SHARED-TILE TARGETING + STRUCTURE FACING — added 2026-09-13
A flyer can hover over a ground unit in ONE column. A board click carries
the flyer's own z only when the pointer hit its sprite; a click on the
tile resolves to the SURFACE z and `unitAt(x, y)` prefers the ground
unit — so attacks / casts at the wrong body, "can't target" bounces and
AoE whiffs. ONE rule now: battle.js **`resolveUnitInColumn(actor, x, y,
z, { side: 'enemy'|'ally'|'any', inRange? })`** (right before
`_structureAt`; global) — the exact-z unit when it suits the action, else
the best other unit in the column (right side, then in reach, ground as
the tie-break), else the click as it came. Readers: `doAttack`
(`_clickedTarget` = the pick; **`z` is re-assigned to the pick's z** so
range + every later `unitAt(x, y, z)` agree), `doSpell` (unit-targeted
kinds only — tile / directional / self / phase-2 casts keep the click;
side from `_kindMeta` offensive / allyOnly, twoClick = any), `doItem`
(potions ally, banes enemy), the confirm gates `_spellTargetTeamOk` /
`_itemTargetTeamOk`, ui.js `getPendingDamagePreview`. Never add another
`unitAt(x, y, z) || unitAt(x, y)` at a unit-targeted site — call the
resolver. `_applyAoeDamage` and the combo `aoe` burst hit EVERY enemy in
a tile's column (`filter`, not `find`). FACING: every structure branch of
`doAttack` (Cube / turret / mirror / deployed object / seed / tree chop /
terrain smash) calls `setUnitFacing` after its `pushUndoSnapshot` — the
attacker squares up on the Cube like on a unit. Overwatch turns the MOVER
when the shot FIRES and its delayed impact passes `keepFacing: true` to
`applyDamageToUnit` (the whip-around's opt-out) — the impact used to land
~0.7 s later and spin a unit that had already squared up on its own cast
target. `npm test` runs `shared-tile-targeting.test.js` (the resolver in
a vm sandbox + source guards).

## BASIC ATTACK DELIVERY + THE LEAP (charges and strikes respect elevation) — 2026-09-14, local delivery
The fist sprite (`_PROJ_SPRITES['attack']` = proj_human.png) is RETIRED for
basic attacks. battle.js (the block right after `_unitAttacksWithClip`):
**`basicAttackKindOf(unit)`** = ONE kind for the clip AND the delivery —
the gun / psychic JOB KITS first (`BASIC_ATTACK_JOB_KINDS`: Gunslinger ·
Sniper · Agent → `ranged`, Psychic → `magic` — a Gunslinger of any race
shoots, that IS the job), then the 3D def's authored `basicAttackKind`,
then the mage jobs (`BASIC_ATTACK_MAGE_JOBS`), then
**`BASIC_ATTACK_RACE_KINDS`** (the sprite-only / kind-less races: cowboy ·
marksman · general · men in black · gangster · martian · mad scientist ·
ai · android · droid = `ranged`; ice queen · seraphim · watcher · occulus ·
shadow entity · siren · chosen one · symbiote = `magic`; voidweaver =
`throw`; the brutes = `punch` / `claw`), then reach (> 1 = `ranged`).
`_attackAnimKindFor` reads it (no more reach-by-distance clip choice).
**`basicAttackDelivery(unit)`** → `{ mode: 'shot' | 'leap', kind, bolt,
proj }`: `magic` / `ranged` / `arrow` / `throw` SHOOT (a gun = the
`_bolt_bullet` muzzle flash + the spinning `proj-bullet` round; magic = a
typed ORB, `BASIC_ATTACK_ORB_BOLTS` by `unit.types[0]` — divine / unholy /
tech / alien / psi / ki; a bow = `_bolt_arrow`; a thrower = the race's
`projectileClass` prop, the football / the spider); EVERYONE ELSE LEAPS
at ANY reach (a high-ground brawler striking two tiles down leaps down
and swipes — it used to lob the fist). **`playBasicAttackShot(unit,
target, delivery, flyMs)`** fires the shot (wrapped in online.js → relay
`basic-shot`, the guest replays it fog-gated on either end — playProjectile
itself was never relayed). **`_meleeStrikeAnim(unit, tx, ty, { clip,
strikeLeadMs, leapMs, targetId })`** is the ONE melee strike (doAttack,
the Echo Band re-strike, the counter, the follow-up, the Chivalry
guardian): a rigged model LUNGES `stopShort` of the victim (0.45 tile
adjacent, 0.9 = the adjacent tile from farther) and HOLDS beside it while
its attack clip swings (`animateStrikeLeap`'s `clip: true` builds the
on-arrival `triggerAttackAnim`; the hold = the strike lead + 260 ms; the
in-place clip is gone), a sprite jumps onto the tile as always. doAttack's
`impactDelay = projectileDelay + actionMs(_leapMs) + _meleeLead` (leap 260
ms + 110 per tile beyond the first). The `strike-leap` relay carries the
opts (primitives; the guest calls the UNWRAPPED `window.animateStrikeLeap`
so the clip flag rebuilds its callback). **THE LEAP (three-renderer.js)**:
`startDisplaceTween` vaults when the from / to surface differs by ≥ half
a level, or on `opts.leap: true` (the charge-to-target spells —
`_runChargeToTargetSpell` and the `_runPostEffects` hop pass it through
`animateDisplacement`), never on `opts.leap: false` (a knockback stays a
shove): the body runs the flat part on the FROM surface and vaults the
last ~1.4 tiles on a parabola whose apex clears the higher surface
(`tw.leap`); a polyline slide HOPS every segment that steps a level
(`tw.hops`); `tw._air` = the clip picker plays `jump`; the landing arms
the jump tween's squash + a puff. `startStrikeLeapTween` takes `stopShort`
/ `targetId` (the landing height is the VICTIM's surface — a flyer, a
roof), the arc clears the higher end, `tw._phase` (0 leap / 1 hold / 2
return — the picker plays `jump` in flight and `idle` under the one-shot
on the hold), rigged models get the jump squash & stretch. `npm test` runs
`basic-attack-delivery.test.js` (the classifier + the shot helper in a vm
sandbox, source guards on every site + the relay). UNSEEN LIVE (RULE
#1c): the vault's height against a 3-level cliff, the hold's timing
against long swing clips, the orb colours per type, the guest's leap.

## THE FREELANCER = TWO SOCKET RACKS + THE HOMOSAPIEN TWINS — 2026-09-14, local delivery
The Freelancer's three fixed spells (`improvise` · `jackOfAll` (Pep Talk)
· `reallyGoodPunch`) are HOMOSAPIEN RACE ABILITIES now (data.js
`RACE_ABILITIES.homosapien`, same ids — saves keep working; they left
SPELL_LIBRARY and carry no `school` / `classRestriction`), twinned onto
the race tree: `RACE_TREE.homosapien` = `[[raceElbowGrease, improvise],
[raceAdrenalineRush, jackOfAll], raceUnderdogSpirit, [raceIndomitableWill,
reallyGoodPunch]]`. `CLASS_SPELL_LEARN_ORDER` has NO Freelancer row any
more; `FL_FIXED` is `{}` (still exported). The Freelancer's tree (data.js
FREELANCER block, `buildFreelancerTree`) is the race pillar + TWO socket
racks, ring-tier-capped (r1/r2 tier I, r3 tier II, r4★ tier III):
**P1–P4 = ANY RACE ability** (`flRacePool(race)` = every other race's
tree, both twin alternates, minus the unit's own pillar and anything a
job tree owns; a `jobRequirement` row stays with its job) and **S1–S4 =
ANY JOB ability** (`flWildcardPool(race)`, unchanged). `FL_SOCKET_POOL`
names the pool per key, `flSocketPool(race, key)` is the picker's read,
`tree.socketPool` rides the built tree. **A socket judges a spell by its
TREE RING** (`_flTierOf` → `treeRingOfSpell(id)`, cached beside the
capstone set and dropped by `applyTreeRingCosts`) — most race abilities
carry no `tier` field. The pools are disjoint (no id lives on both a job
and a race tree), so placement is by pool + tier. party-builder.js:
`flSocketKind(tree, key)`, the pillar heads read ANY RACE / ANY JOB, the
socket chip / panel / window say Race Socket / Job Socket, the picker
reads `window.flSocketPool` and `window._flTierOf`. Two capstones still
never fit (4 + 4 > 7). `npm test` (content-schema.test.js "Freelancer
wildcard-socket tree") guards the move, both pools, placement, legality,
the random walks and the repair. Unseen live (RULE #1c): the race pool is
~400 rows in one window — a filter row may be wanted.

## THE DOOR AGENT — the race built on doors (DOOR_RACE_DESIGN.md, Stage 1 shipped 2026-09-14, local delivery)
Race key **`'door agent'`** (label DOOR Agent; human + anomaly; TIME; Agent
job; a starter; the Player / Agent Belle cast GLBs via `RACE_MODELS_3D['door
agent']`, registered AFTER `DOOR_CAST_MODELS` in sprites.js because the cast
library is built later than the race table). **THE DOOR** = battle.js "THE
DOOR" block (right before `_structureAt`): `state.doors` = `[{ id, pairId, x,
y, z, open, hp, maxHp, owner, ownerId, spellName, fixed, placedRound }]` (ids
only, RULE #2; synced — state literal, net snapshot, the six reset blocks and
the fog cache key all carry it). Read it ONLY through `doorAt / doorTwin /
doorsBeside / doorTeamPairs / doorTileFree / placeDoorPair / setDoorOpen /
breakDoorPair / damageDoorAt / doorStepThrough` (on `window` and on `GAME`).
Rules: OPEN = passable, whoever ENDS a move on it steps out of its twin
(`finishMoveAt` → `doorStepThrough`, before the arrival hooks), the owning
team sees the twin's 3×3 (map.js `computeVisibleTiles`); SHUT = a wall for
everyone (`doorBlocksMove` at the four occupancy gates, `doorBlocksSightBetween`
in `isRangeBlockedByTerrain`); `DOOR_RULES.hits` 3 (Keyholder `doorHits` 4)
and the pair breaks together; 1 pair per agent, 2 per team, the oldest
folds. `deployPair` (Grave Passage / Tunnel Network) places FIXED doors now.
Kinds: `door` (Knock Knock — two TILE clicks via `state._spellPick1 { tile:
true }`, NOT the unit two-click gate; online.js's wrapper picks locally and
sends `pickX / pickY`; a click on a friendly door toggles it — Keyholder's
`doorFreeToggle` makes that free once a turn, `_doorFreeAction` skips the
AP spend), `doorBreach`, `doorDelivery` + `doorExit` (their reach is a
DOOR's — `_doorOriginForSpell` replaces the range + LOS gate; meta
`doorOrigin: true`), `doorSlam`, `doorTrap`; The Long Way Round = `buff` +
status `castFromDoors` → `doorCastOriginFor` lets doAttack / doSpell launch
from a twin door when the direct cast fails. **The rear-attack rider**:
`state._doorRearCast` (armed in doSpell by `spell.rearAttack` or a door
origin, disarmed in finishAction) makes `applyDamageToUnit` price the hit
as a back attack. EXITED = status `exited` (realm-shielded from everyone,
no move / act; `onRemove` → `window._doorExitReturn` out of the twin,
Staggered) — the body STAYS on its tile under the status. Renderer:
`_buildDoor3D` in `rebuildDeployables`, hashed into `_computeDeployableSerial`.
`npm test` runs `door-race.test.js`. Adding a door-reading rule = the block;
never re-derive "is there a door here" from `state.doors` at a call site.
Unseen live (RULE #1c): the leaf swing, the pips, the step-through beat,
the guest's tile pick, every AI placement.
**REV 2 (2026-09-14, same day) — THE DOOR IN THE FRAME**: the board door is
the map's own CATALOGUE leaf (`_doorLeafFor` = the crossing's threshold
leaf, else `leaf_hollow_core`) on a DOOR-issue frame, hinged per the
catalogue, facing its twin — NEVER a procedural plank (the user's rule:
the kit has thirty doors). Every ability fires a door recipe from
three-vfx-effects.js "THE DOOR AGENT'S DOORS" (`_sigDoorRig3D` wears the
same leaf through the weapon cache as `door:<key>`; `_sigDoorPortal3D` /
`Knock3D` / `Slam3D` / `Delivery3D` / `Network3D`) through battle.js
`window._doorGeom(id, x, y, extra)` → `VFX.fireGeometry` (relayed;
`extra` primitives only — `doors` rides as "x,y;x,y"). Ids:
`raceKnockKnock` · `raceBreakingEntering:door` · `raceSpecialDelivery` ·
`raceSlam` · `raceExit` / `:out` · `raceLongWayRound` · `raceTrapdoor` /
`:out`. `npm test` runs `door-vfx.test.js`. A new door ability = a
recipe in that section + a `_doorGeom` fire at its branch.

## MOVE + ACT ON THE TILE MENU (Cube attacks, Inspect) — 2026-09-14, local delivery
The tile quick menu (hud.js `_computeTileActions` → `_hrlgTileBlades`) now
offers the one-step "walk into reach, then act" plan the enemy-unit menu
always had: every STRUCTURE attack row (Cube / turret / deployed object /
seed / tree) goes through **`_objAtkRow`** — in range → `_fireObjectAttack`,
else battle.js `findAttackApproachTile` (validated against
`_getAttackValidTargets` from the probe tile, so the Cube's 3D reach + LOS
+ fog rules hold) → `_moveThenAttack`; the INSPECT row measures the scan's
OWN reach (Chebyshev + LOS — it used to read the 3D combat distance and grey
a diagonal the engine accepts), else **`findInspectApproachTile`** →
**`_moveThenInspect`** (battle.js, right after `_tryMoveThenAttack`: ONE
walk step, jump/takeoff tiles skipped, no plan once the unit has moved,
`_inspectMoveBudget`; `_tryMoveThenInspect` is the board-click twin in
clickTile's inspect branch, `_inspectApproachHoverPreview` the hover
arrow). A plan row wears `moveTile` → the `↳ MOVE` / `↳ JUMP` note and the
engine's approach preview on hover (`_drawSpellApproachPreview` /
`_clearSpellApproachPreview`). The root ATTACK blade already lit for a
reachable Cube (`attackHasReachableTarget`), and Attack mode's board click
already walked to it (`_tryMoveThenAttack`) — only the tile menu was behind.
Online (RULE #2): `_moveThenAttack` / `_moveThenInspect` call the WRAPPED
`doMove` / `doAttack` / `doInspect`, so a guest's plan emits each verb and
the host resolves; nothing new is relayed. `npm test` runs
`move-then-act-menu.test.js`. Unseen live (RULE #1c): the ↳ MOVE note on the
object-led menu, the ghost + arrow on hover, the scan landing after the walk.

## THE VANISHING DEPLOYABLES + THE SAME TORCH EVERYWHERE — 2026-09-15, local delivery
**The bug**: wards, mirrors, doors, seeds, bombs, decoys and gates blinked
out after placement and came back only when the NEXT deployable changed.
three-renderer.js `rebuildObjects` stripped EVERY child of `objectGroup` but
the turrets (`_ew_turretId`) and the deco group — the deployables too —
while `deployableMeshes` kept the disposed handles and
`_lastDeployableSerial` never changed, so `rebuildDeployables` never ran.
Any object rebuild did it; the usual trigger was a TEXTURE landing and
flipping `_objectsDirty` (the ward torch's own bark sheet, `_getTorchWoodTex`,
on the first ward of the match). RULES now: (1) `rebuildObjects` skips
anything in `deployableMeshes` or wearing `_ew_deployable` — a deployable is
removed ONLY by `rebuildDeployables`, exactly as a turret is only by
`rebuildTurrets`; (2) `_computeDeployableSerial` folds `_terrainVersion /
_heightVersion / _voxelVersion` (a dig / raise under a prop re-seats it —
the object pass used to do that by accident); (3) your OWN wards, doors,
gate pairs and `_deployedObjects` (decoys, walls, totems) wear
`_ew_depOwner`, so `_applyFogVisibility` never tile-gates them (mirrors and
bombs already did). **THE SAME TORCH EVERYWHERE** (the user's rule): the
HQ's `wall_torch` / `cave_torch` procs are `_makeTorchModel` now — the
ward's / the map editor's / the Dutchman rail's wood-and-rope torch — built
in metres (`_makeTorchModel({ ts: HQ_TILE_M * U, scale, noTint })`; `opts.ts`
and `opts.noTint` are new, `HQ_TILE_M` = 1.75) and fluttered by
**`_torchFlicker(entry, nowSec, isNight, baseInt)`**, the ONE flicker
(`_updateTorchFlames` runs it over `_torchFlames`; an HQ proc runs it from a
room ticker; the point light stays the catalogue's). The wall torch leans
0.42 rad off an iron bracket like a ward hung on a cube face (data.js rows:
`h` 1.1 / 1.9, the glow + light `y` retuned; the gun deck's torch hangs at
mount 1.4 under its 2.7 m beam). Never draw a cone-flame torch again — a
new torch anywhere = `_makeTorchModel` + `_torchFlicker`. `npm test` runs
`deployables-persist.test.js`. Unseen live (RULE #1c): the torch's scale
against the HQ walls, the bracket, the lean.

## THE COMBAT FIXES — solid highlights · the mode holds · the beam heading · the Door Agent's one-click kit · no hover wash while the camera flies (2026-09-19, local delivery)
Five of the user's combat notes. **SOLID HIGHLIGHTS**: three-renderer.js `HL_OPACITY` / `HL_FILL` /
`HL_OPACITY_MAP` / the move-tile recipe in `_getSharedHlMat` / `_OVERLAY_STYLE` were all lifted ("THE
SOLID PASS" comments) — the range washes were a 13 % lattice, they are ~36 % plates now, the move tiles
~46 %; the three tiers keep their order. Restyle there, never per site. **THE MODE HOLDS** (battle.js
`clickTile`): an incompatible click while a verb is armed — out of range, wrong team, no effect, a unit
under a move / jump click — is a beep and a log line and NOTHING else: the mode, the selection and the
range stay up (it used to `_exitModeAndShowUnitMenu` / `selectUnit`, which dropped the highlights). Two
latch bugs fixed on the way: the bare `return doMove(…)` and the "No route onto that surface" branch left
`state._actionExecuting` true, so a refused walk hid the move range and ate the next click (`_execMove`
wraps it now). **THE BEAM HEADING** (Chemtrails "hits 0 targets in a line"): battle.js
`lineSpellHeadingTo(spell, fromX, fromY, fromZ, tx, ty)` (right before `getSpellRangeTiles`, on `window`)
walks the eight rays exactly as `_applyLineDamage` does (range cap, impassable, LOS, the wide beams' lanes;
no boring) and answers the heading whose spine or lane holds the target, else null. `doSpell`'s line branch
reads it (a human's click on a tile no ray reaches is refused BEFORE MP is spent; the AI keeps the old
`Math.sign` snap), `_spellGlowTiles` reads it, and hud.js's enemy quick menu `beamRayHits(sxx, syy, szz)`
reads it — the menu used to offer a beam whose ray the LOS walk stopped short of, and the cast took
`Math.sign` of the click, so an enemy at (+3, +1) got a diagonal beam that missed. Never aim a beam with
`Math.sign` again. **THE DOOR AGENT, ONE CLICK**: Knock Knock places the FAR door where you click (any free
tile within 4 you can see) and the NEAR door beside you (`_doorNearSpot(unit, far)` = the free adjacent tile
nearest the far one); `DOOR_RULES.pairRange` / `minGap` and the `_spellPick1` tile pick are GONE (online.js's
door block emits every click; `pickX / pickY` ride null). A click on your own door still toggles it. Special
Delivery flies out of ANY of your open doors (the nearest that reaches the target within 3 with LOS —
`_doorOriginForSpell`; `doorRange` is gone). **THE GREYING**: `hasSpellTargetInRange` has door branches now —
`door` / `doorSlam` are castable when `getSpellRangeTiles` (→ **`_doorRangeTiles`**: free tiles + your doors ·
your open doors in reach · the delivery zones round your doors · the tiles beside them) is non-empty;
`doorDelivery` / `doorExit` when an enemy a door of yours reaches exists; `doorBreach` / `doorTrap` sit in the
plain single-target list. `_getSpellValidTargets` lists door-reached enemies for Delivery / EXIT and NO unit
for Knock Knock / Slam (the board is their drum); ui.js paints the door tile sets as placement reach. The
rows read their rule (data.js descs, hud.js parts / labels, the aim prompts). ai.js picks the far tile only.
door-race.test.js pins the new delivery rule, the near spot and the reach. **NO HOVER WASH WHILE THE CAMERA
FLIES**: battle.js `isCameraAutoMoving()` (beside `stopBoardCameraAnimation`; on `window`) = a path tween /
`_busy` / a cine shot / a 2D cinematic / the encounter's seeded ease; `updateEnemyRangePreview` returns while
it is true and three-renderer.js `_syncEnemyRangePreview` folds it into its signature so the wash comes back
when the camera lands. Unseen live (RULE #1c): the plate opacities against the busiest sheets, the
one-click door pair's near spot on a crowded flank, the greyed rows' reasons, the wash's return timing.

## THE DOOR AGENT rev 5 — THE STANDING DOORS (door wheel Phase 1: Gust + Archers) — 2026-09-25, local delivery
DOOR_GUN_PLAN.md Phase 1 (full log in its §11). Two wheel rows, `gunGustDoor` / `gunArchersDoor`
(`kind: 'doorDeploy'`, `door` = the DOOR_GUN_DOORS key). The Door Agent SHOOTS a door onto an empty tile (≤ 4,
sight, seen) and it STANDS there: a `kind: 'standing'` record in `state.doors` (pairId = id, `fixed`, open,
walkable, see-through, 3 hits, a Keyholder's 4, faceX/faceY, `laneStamps {unitId: round}`, ids only). Cap: 2
per PLAYER (the oldest folds); the capture door never counts. **Gust** (lane 4) blows EVERY body in its lane,
either team (the user), the far body first, to the lane's end + 1 via `resolveForcedSlide`. **Archers** (radius
4) loose 3 arrows at the nearest hostile they can see; they move nobody. The act fires three ways: when the
door lands (after the comet + the unfold), at **THE DOORS' TURN** (`processDoorActs`, end of round, after the
turrets, oldest first, full camera beats), and on ARRIVAL, **chain step E′** (`_chainStandingDoors`, after E
zones, before F vortex, once per door per unit per round). So a Swing Door into a gust lane that ends on a
capture door is a capture: E′ blows, D′ takes at the landing. A Keyholder (`doorImmune`) walks through wind.
The aim is `doorGunAimResolve`: a lane door takes two clicks (the tile, then any tile of its 8 lanes for
the face, or the tile again for "away from me"); only CPU / auto seats auto-face. Enemies break a door with
basic attacks (`damageDoorAt`, `attack:door` on the tile card); its owner's side can't. VFX recipes are keyed
by spell id (`gunGustDoor:open/act/hit/break/fold`). A basic CPU placer is `window.doorGunAiPick`. Test:
`door-gun-board.test.js` (the door block + the chain in one vm).

## THE DOOR AGENT rev 6 — THE GUST STREAM + THE DESTINATIONS (door wheel Phase 2) — 2026-09-25, local delivery
DOOR_GUN_PLAN.md Phase 2 (full log in its §11). **THE GUST STREAM** (the user: "a persistent hazard on the field,
not just blasting in between rounds … immovable units like the kaiju and giant should be able to stand in it"):
a walk that enters a Gust lane STOPS on the first windy tile (`getPathPickupEvent` kind `gust`, via
`gustStreamAt(unit, x, y)`) and E′ blows it down the lane. E′ stamps a gust per CHAIN (`'c' + _chainRootSeq`,
a counter bumped at every depth-0 `resolveTileArrival`), not per round, so walking back in is blown again and two
gusts facing each other bounce a body once each, never to the depth cap. The round-end blast is GONE for Gust:
`_gunDoorTurnWanted` gives it a DOORS' TURN beat only when a movable body is still in the lane (pinned behind
another). Unmoved: colossal weight (`getUnitPushDistance(u,1) === 0`: kaiju, giant, mech, dragon, kraken…),
flyers in the air, a Keyholder, a held body. The renderer draws the wind all the time (`_gustStreamStreaks`,
onBeforeRender streaks per lane tile, fog-gated). **Five rows** (`gunHellDoor` III, `gunFrostDoor` II,
`gunMawDoor` III, `gunLaserDoor` III, `gunLightDoor` II; the Light row's element is `light`, the table's old
`holy` was not a SPELL_ELEMENT). **Hell** (lane 3): `igniteTile` on the lane for 2 rounds (step B burns
arrivals), a Frost Door's timed ice on it melts back first, enemies take 45 + Burn 2 (allies are spared the
blast, not the fire). **Frost** (lane 4): `_paintTimedTerrain` ice for 3 rounds with `freezeWater` (water / deep
water freeze; the thaw log reads "the ice thaws"), fires on it go out, enemies take 30 + Slow 1. **THE ICE RULE**
(chain step B′): a body DISPLACED onto ice with a direction (`resolveForcedSlide` now passes `dirX / dirY` to
its landing) slides on via `_resolveIceSlide(unit, { dx, dy, delayMs })`; a walk never. **Maw** (radius 2):
enemies drawn one tile in, nearest first; a body on the door's tile is bitten (50 + Stagger 1, once per chain)
and spat out of the back (−face; a radius door's face is the default, away from the placer). **Laser**:
`doorGunBeamTiles` traces the live board — to a wall / a shut door; a live prism (`state.mirrors`) turns it a
quarter turn toward the side with more of the owner's enemies (tie: clockwise), ≤ `bounces` 3; enemies only,
60; a walk ACROSS the beam is burned too (`gunDoorWalkCross` in the doMove path loop, once per door per round).
**Light** (lane 4): its side heals 40 + every debuff cleansed; the other side 45 + Blind 1. Hell / Frost E′ do
nothing (the ground already bit the body); Maw / Laser / Light E′ once per door per unit per round. Look: five
dresses in `_standingDoorDress` (flames, shards + snow, the void ring, the neon edge + scanline, god-rays), the
beam as a real line (`_laserBeamLine`), recipes `gun<Key>Door:{open,act,hit,break,fold}`. AI (EW_AI_VERSION
v4.13): `_aiMoveTiles` drops destinations whose engine path enters a stream that would move the unit
(`_gdStreamFilter`), `aiHazardPenaltyAt` adds hostile lanes (`_gdLaneHazardAt`); the placer scores every act
(`_gunDoorFaceScore`). Kill-switch `window.EW_AI_NO_GUN_DOORS`. Test: door-gun-destinations.test.js.

## THE DOOR AGENT rev 4 — THE DOOR WHEEL Phase 0 (Swing Door, Door Dash, the table) — 2026-09-25, local delivery
DOOR_GUN_PLAN.md Phase 0. The tree is `[[raceSwingDoor, raceDoorDash], [raceBreakingEntering, raceAirMail],
raceTrapdoor, raceDropIn★]` (six rows). **Door to the Face is RETIRED** — `SPELL_ID_RENAMED` (data.js) maps a
saved `raceDoorToTheFace` to `raceSwingDoor` inside `treeLegalSubset`. **SWING DOOR** = `damage` + **`hinge: true`**
r3, 40 phys, push 2, Stagger: the aim is the HINGE, an EMPTY tile beside a hostile (8 neighbours).
`_kindMeta` returns `_HINGE_KIND_META` (tile aim that is still offensive); `getSpellRangeTiles` = the legal
hinges (`swingDoorHingeTiles`); the drum is empty (board aim, like the old door kinds). `doSpell` resolves the
click through **`swingDoorResolve`** (battle.js, beside `_doorRangeTiles`): victim = the side neighbour before a
corner one, then the nearest; stamps `unit._swingHinge = {x, y, spellId}` (plain, RULE #2) and re-aims x/y at
the victim, so the rest is the ordinary damage path. `_runPostEffects` pushes along `swingDoorPushDir(hinge →
victim)` (data.js, pure). A CPU / auto seat may hand in the victim's tile (`auto`) and takes the hinge nearest
itself; a human click must be a hinge. The travel shoots the hinge and fires **`raceSwingDoor:swing`** from it
(never keyed by the spell id — the impact intent's caster-origin registry call would double it). ui.js
`updateAoePreview` paints hinge (gold) · victim (red) · the forecast landing (amber). **DOOR DASH** = `teleport`
r5 + `doorGun`: the teleport branch fires the shot, `raceBreakingEntering:door` at the feet and
`raceDoorDash:out` at the landing, the agent faded until the far door opens. The **door table** (`DOOR_GUN_RULES`,
`DOOR_GUN_DOORS`, `doorGunLaneTiles`, `doorGunWheel`, `doorGunUnlocked`), the **`hq.gunDoors` ledger**
(merge earlier-day-wins, destination keys only, `hqDoorSyncFold`) and **the wheel pool**
(`unitSpellPoolParts().wheel`, race `door agent` only, rows that exist only — empty until Phase 1 lands
`gunGustDoor` / `gunArchersDoor`; the rack tags them DOOR WHEEL) are in data.js. Test: `door-gun.test.js`.

## THE DOOR AGENT rev 3 — THE GUN, NOT THE DOORS (five rows, OPEN HOUSE, the gun's pitch) — 2026-09-20, local delivery
The user dropped the placed-door mechanic. `RACE_ABILITIES['door agent']` (data.js) is FIVE rows on
`[[raceDoorToTheFace, raceBreakingEntering], raceAirMail, raceTrapdoor, raceDropIn★]`, every one wearing
**`doorGun: true`** = the agent SHOOTS A DOOR out of the door gun where the spell needs one (sprites.js
`classifySpellAnimKind` → `'ranged'`; a `damage` row's travel is **`TRAVEL_HANDLERS.doorGun`** in battle.js —
the `raceDoorGun:shot` from the hand, `doorAt: 'between'` for the swing; the door recipes ride the geometry
registry BY SPELL ID through `fire('impact')`). Plain kinds on purpose: **Door to the Face** = `damage` r1 +
push + Stagger (`_sigDoorSwing3D`); **Breaking and Entering** unchanged; **Air Mail** = `damage` r4 +
`groundsFlyers` + `dropTiles` (`_sigDoorAirMail3D`: the victim's door swallows, a face-down door three
storeys up drops the body; the handler fades the real victim out / in); **Trapdoor** = `placeTrap` +
`trapType: 'trapdoor'` + **`trapSize: 2`** — a HIDDEN 2×2 on the trap arsenal (`_trapFootprint` clamps the
anchor + validates every tile, four records share a `groupId`, the cap counts groups, `TRAP_TILE_SPRITES.
trapdoor` for the owner only), sprung by the first enemy to end a move on any tile: `_springTrap`'s
`trapdoor` branch sinks every tile TWO levels (`applyTerrainDeform` −2) under them + the WEAK hit + the fall +
Stagger; a Keyholder never falls (`checkTrapTrigger`); the laying recipe (`raceTrapdoor:set`) is gated by
**`fireGeometry`'s `onlyPlayer`** (drawn only on that player's screen, the relay still carries it — RULE #2);
NOT a capstone (tier II); **Drop In★** = `doorBreach` + **`fromAbove`** (the shot into the air, `_sigDoorDropIn3D`
drops the agent's body out of a door over the landing, the real agent faded for the fall) + **`splashDmg`** on
the neighbours. `FINISHERS['door agent']` = **OPEN HOUSE** (`openHouse` / `_sigOpenHouse3D` / `_FIN_STAGE.
openHouse`: six doors round the victim, the agent in and out faster and faster, every door open at once, the
far door takes them). RETIRED: Knock Knock · Special Delivery · Slam · EXIT · The Long Way Round (rows, tree,
SPELL_MAP); THE DOOR OBJECT in battle.js STAYS (Grave Passage / Tunnel Network `deployPair` fixed doors —
its kinds / statuses / branches are dormant, never re-add a door-placing row). **THE GUN'S PITCH**:
`HQ_PORTAL_RULES.gun.pitch` (degrees the MUZZLE DROPS, after `turn`; shipped 30 for the user's "~30° off
parallel") — three-renderer.js `_heldPitchGroup` in the three holders (the walker, the board's
`_unitAttachHeld`, the viewmodel); `_hqGunMuzzle` reads `holder.userData.inst`. A barrel that now points
DOWN wants `pitch: -30` — one field, unmeasured. `npm test` runs door-race.test.js (the trapdoor in a vm
sandbox) + door-vfx.test.js; finishers.test.js's BUILT table has the agent. UNSEEN LIVE (RULE #1c): the
pitch's sign, the swing at range 1, the Air Mail fall vs the damage number, the Drop In beat, the four
sigils, the six-door ring.

## THE GRADE NODE — one letter-grade widget everywhere, the rings fill from the bottom, Classic goes navy-to-black (2026-09-21, local delivery)
The user's reference sheet: the letter grade in bold white inside a round node whose face is a
gradient per grade, ringed by a GAUGE that fills FROM THE BOTTOM, CLOCKWISE; the health rings the
same way; the Classic profile a deep navy falling to black. **THE NODE** = data.js (beside
`statGrade`) `STAT_GRADE_FACE` (F red · C amber · B teal · A green · S diamond blue / silver),
`statGradePct(key, val)` (a ruler stat's share of 100; HP / MP against their S band),
`statGradeNode(key, val)` → `{ g, pct, color, face, cls }` and **`statGradeNodeHtml(key, val,
{ size: 'sm' | 'lg', label })`** = `<span class="ew-grade grade-a" style="--pct:70"><i>A</i></span>`
(`statGradeChipHtml` is that name now — the old `.stat-grade` chip and its CSS are GONE). CSS:
styles-base.css `.ew-grade` (the ring a `conic-gradient(from 180deg …)` — 6 o'clock clockwise —
over a dark track, the face `::before`, the letter in Cinzel 900 white; `sm` 16 px · the row node
22 px · `lg` 30 px; `.none` keeps the column). THE ROW at every site reads **label · node · number ·
bar**: the forge's `StatBar` / `VitalBar` (`GradeChip` = the React twin off `statGradeNode`; the
glyph disc stays only on an ungraded row), the battle quick stats (`_hrlgQuickStats`, `sm`), the
inspect card (`statBar` in ui.js), the codex / shop dossier (`_codexBuildStatBar`), the pause
menu's party sheet (map.js `_hqPauseBar(label, val, max, color, text, gradeKey)`, `lg`). Never
draw a letter grade any other way. **THE RINGS FILL FROM THE BOTTOM**: the reticle shader's
`frac = fract((uMeterRot - ang) / 6.2832 + 0.5)` (three-renderer.js; the fill's root at the
screen's 6, its edge climbing the right side) and the party dock's `_ppArc(r, len, start)`
(`start` = percent clockwise FROM 6; the fills start at 0, the shield / heal forecast at `hpPct`,
the damage slice at `hpPct − dmgPct`). **CLASSIC BLUE** (`:root` in hud.js's injected sheet +
the HQ pass fallback in styles-base.css): `--ew-plate-bg` #16188e → #0c0e64 → #050632 → #010214
under a silver-white edge; rows / head / dead tokens darkened to match. `npm test` runs
`grade-node.test.js`; ring-vitals.test.js pins the two directions. UNSEEN LIVE (RULE #1c): the
node's legibility at 16 px in the quick stats, the face gradients under each theme, the row
widths on the inspect card and the codex at narrow widths, the darker rows' contrast.

## THE BADGE PASS — solid type badges everywhere, colour-coded blades under every theme, status / bonus badges, plain MP, the AOE tiles, the element glyph (2026-09-21, local delivery)
The user's six. **SOLID TYPE BADGES**: hud.js `typeBadgeStyle(base, opts)` is a FILLED pill now (the
type's colour as the ground, `badgeInk(hex)` = dark ink, white on a dark colour; `opts.solid === false`
keeps the old outline chip); the desc bar's inline badge, party-builder.js `pbTypeBadgeStyle`,
styles-base.css `.type-badge.type-*` (the codex / shop / inspect card / the forge's wall) and
three-renderer.js's nameplate `.tp-type-*` all fill the same way — never draw an outline-only type chip
again. **THE CATEGORY PASS**: a spell / item row's wash is loud (`--bc-hi` = the colour at 0x62, `--bc-lo`
0x2a in `HorologeBlade`'s catVars), the function edge is 5px and the category glyph is a SOLID CHIP in the
function colour (`.hrlg-blade.catc .hrlg-glyph`, the colour-pass block after the root-verb rules) — the
theme tokens paint the material under it, so damage reads red and heal green under Classic / Void / Onyx /
Leather / Parchment / Glass alike. **THE STATUS BADGES** (`_hrlgStatusBadges` → `_hrlgSpellBadges`, every
ability / quick-menu spell row): every status a row applies rides the blade as `STATUS_DEFS[id].short`
(STG · RTD · BRN…) on a solid chip in `_HRLG_SB_COLORS[id]` — read from `statusEffects`,
`allyStatusEffects`, `collisionStatus` (+Both), `basicAttackStatus`, `enterStatus` (`_hrlgStatusRows`;
a new status-carrying spell field = one line there); `bonusVsStatus` wears `×1.5 BRN` (the multiplier +
the abbreviation, a gold outline). **MP** is blue text, no pill (`.hrlg-chip` in the colour pass). **THE
SHAPE TILES**: `_hrlgSpellShape(sp)` (aoe / blast → n×n, cross / diamond → the arms, line → a row per
`lineWidth`; capped 5×5) rides `b.shape` and `_hrlgShapeTiles` draws it as 5px squares in the row's
colour at the right end (`.hrlg-shape`). **THE ELEMENT** is ONE 14px glyph with no word
(`_ELEM_BLADE_GLYPH`; the R2 icon images are no longer drawn on the blade) — sonic is ♫, metal is ⚙.
No new state, nothing relayed (RULE #2). Unseen live (RULE #1c): the chips' ink on each type colour, the
glyph chip against the gold cursor, the tiles' size on a 56px two-line row, the badge row's width with a
type + element + two statuses.

## THE ONE TYPE PALETTE + THE FOCUSED MAP + THE MAP REMEMBERS (2026-09-22, local delivery)
The user's three. **THE ONE TYPE PALETTE**: the battle HUD's type badges (hud.js `TYPE_COLORS`) and the 3D
nameplates' `.tp-type-*` (three-renderer.js) wore the brighter `EW.*` accents (tech `#4fd8ff`) while the codex /
shop / forge / inspect card wore `#28a0be` — the badge read two colours in one game. Every badge is the SAME six
hex values now (`#a0a0c3 · #32aa50 · #dcaa1e · #9632b4 · #dc3c82 · #28a0be`, the values of styles-base.css
`.type-badge.type-*` / ui.js `_CODEX_TYPE_COLORS` / party-builder.js TYPE_C); `EW.*` stays for text and glyphs.
Change a type's colour in all four places at once. **THE FOCUSED MAP** (map.js, the world overview block):
`_hqMapOpenArea(id)` / `_hqMapOpenWorld()` are the ONE way between the sheets — a CLICK on a charted place on the
world sheet opens its area sheet (the anchor, or the first charted room of the place, picked so the card offers
GO; an uncharted place keeps the card + GO ANYWAY; a floor band still travels on its second click), the WHEEL and
the ± buttons go through `_hqMapZoomSwitch(v, p)`: zooming the world in past `HQ_MAP_AREA_IN` (0.34) of its fit
with the cursor within `HQ_MAP_AREA_NEAR` of a place (or over the building's block) opens that place; zooming the
area out past `HQ_MAP_WORLD_OUT` (1.75) of its fit brings the world back with the place picked. **THE MAP
REMEMBERS**: `_hqAreaModel` drew EVERY room outside the sheet's place as UNCHARTED — a room stood in a hundred
times read as a question mark from the next hub over. A portal node keeps its STATE now: a seen room is an EXIT
(`exit: true`, its name + number, the far place under it as `▸ THE WOODS`, `.hq-map-n.exit` in styles-base.css);
only a never-entered room is the `?`. hq-map.test.js pins the click rule, both zoom thresholds and the exit.
UNSEEN LIVE (RULE #1c): the zoom thresholds' feel on a real wheel (the two constants are the edit), the exit's
gold dashed ring against the hub inks.

## THE SCOPES SORTED + RANDOM SITE — the Party Builder opens the roster, the range deals what you know (2026-09-23, local delivery)
The user's three. **THE PARTY BUILDER FROM THE MAIN MENU = THE WHOLE RIGGED ROSTER**: map.js `_goToTeamBuilder` sets
`window._ewRosterScope = 'all'` before the page (online PvP squads are forged there — `isUnitUnlocked` reads the scope,
every race with a 3D model shows unlocked) and `_teamBuilderBack` closes it (`'owned'`) — the forge opened from a
console or the pause menu still fields what you own. **THE RANGE DEALS WHAT YOU KNOW**: `_hqRangeTerminal` passes
`scope: 'owned'` (the roster lock holds in Room 64 now — the whole roster is Online's / Practice's / the archive's) and
`allow: _hqRangeSites()` = every threshold site that is EARNED (`hqSiteEarned`) or VISITED (`hqSiteSeen` — a room of
it stood in) + `prebuilt_training` / `prebuilt_holosim`; `_hqLaunchMission` rides `o.allow` onto the preselect
(`pre.allow`, the same gate DISPATCH's desk used) and match-select.js's card filter / first pick honour it. The RANGE
console is still the FULL variant (presets, the Δ toggle) — only its deck shrank. **🎲 RANDOM SITE** (match-select.js
`handleRandomMap`, the foot's first button on the FULL variant, disabled under two choices): a random MAP alone from
the dealt + filtered list, never the one already picked; RANDOMIZE (mode + map) stays and calls it. earned-doors.test.js
pins all three. UNSEEN LIVE (RULE #1c): the 🔒 wall gone on the archive, the range's shortened deck on a fresh profile
(the two boards alone), the button's fit in the foot row.

## THE DOOR AGENT rev 7 — NO KEYHOLDER EXCEPTIONS — 2026-09-25, local delivery
The user: "take out these weird exceptions for the keyholder … i never asked for that". The `keyholder` passive keeps
ONLY `doorFreeToggle`; `doorImmune` and `doorHits` are gone from data.js and every check is gone from battle.js. The
wind, the other lanes, the Maw's bite, E′, the capture door (`captureDoorCanTake`), the Slam and the trapdoor
(`checkTrapTrigger`) treat a Door Agent like any body of its weight, and `doorMaxHits` is `DOOR_RULES.hits` (3) for
every door. Also removed (never ruled on): flyers standing in the Gust stream, the Maw's draught skipping flyers, and
the Laser's walk-across skipping flyers. Kept: the colossal weight in the wind (the user's ruling), a held body, Hell's
ground fire skipping an airborne flyer (the standing airborne rule), and the capture door's CAPTURE_PLAN exclusions.
This supersedes the Keyholder lines in rev 4–6 above and in DOOR_RACE_DESIGN §3.

## THE 3D LINE + FRACTAL STITCH + NO SEEDS AT FLYERS — 2026-09-25, local delivery (bugfix/ENTROPY_WARS_BATTLE_FIXES_2.zip, token 20260925-bugfix-02-cors)
mondo: "Beams need to shoot in a straight line from the caster to the target, and anyone on that line gets hit"
— a flyer's beam must not hit the lower enemy behind it, and beams never left the ground. battle.js **THE 3D
LINE** block (after `_lineLosBlocked`): a `line`/`linePush` beam still picks one of the 8 headings, but it now
flies a straight line in block levels from the caster's z to the AIMED body (`lineBeamAimZ`: the unit clicked at
that z, else the one nearest z — a click on the ground under a lone flyer aims at the flyer — else the tile's
ground) and on at that slope (`lineBeamLine(from, dx, dy, aim).zAt(step)`; lanes share their spine step). A unit
is hit when the line's height at its cell is within **0.75 of a level** of its own z (`beamBodyOnLine`; 2×2
bosses one level taller). Sight is checked along that line (`_lineLosBlocked(..., lineZ)` → the targetZ of
`isRangeBlockedByTerrain`), so a beam angled up clears the low wall its ground ray used to clip. Ground things
(turrets, prisms, doors, deployed objects, `leaveTerrain`, `lineZone`, terrain reactions) are touched only where
the line runs at body height over the ground (`_beamAtGround`). `lineBeamPlan` (read-only, no boring) feeds the
camera framing, the VFX route and the glow tiles; `_applyLineDamage(…, aim)` is the real walk; doSpell fixes the
aim once (`_beamAim.lineZ`) so the boomerang's return flies the same line. `lineSpellHeadingTo` takes a 7th arg
`tz` (the menu passes the target's z). A walk with NO aim keeps the old flat lane (`unitAt`) — the breach
harnesses call it that way. AI: `_bestLineAimAI` tries each spine victim as the aim and scores with
`g.lineBeamHits` (exported on GAME with `lineBeamPlan`); the re-aim returns `z` and the cast passes it.
**Laser Door**: its beam is level at the door's body height, so an airborne flyer over the lane is not burned
(`_gunDoorLaser`). **Fractal Stitch** (`raceFractalStitch`, mantid, `kind: 'line'` + **`beamZigzag`**, cost 40,
dmg 130, range 5): the Ambush Lunge twin on rung III (tier III). It ignores the line — every enemy in the lane is
hit, any height — and the VFX zigzags through each body (mondo called it "fractal needs"; renamed to avoid a clash
with the mantid's existing Fractal Needle). **Seeds**: hud.js `_computeEnemyActions` drops Poison Seed and Leech
Seed rows against an airborne enemy (`applySeedEffectToUnit` already skipped airborne units). Test:
`beam-3d-line.test.js`. Unseen live: the special beam renderers (breath cone, tsunami, sonic boomerang, gatling,
sword wave, bow) still draw along the ground; the damage follows the line.

## THE SPELL LIBRARY — Phase 0, THE SCHEMA (2026-09-26, local delivery: spell-library/ENTROPY_WARS_SPELL_LIBRARY_0.zip, token 20260925-spell-library-01-cors)
SPELL_LIBRARY_PLAN.md §4 / §9 row 0, mondo's rulings 2026-09-25 (tiers and costs editable per row; passives and
equipment one kind of row, at most 2 of the 7 slots — `PASSIVE_SLOT_MAX`; the 17 accessories a universal GEAR
family). **THE TIER IS NOW A FIELD**: every row in data.js carries `tier: 1–4` (= its SP), written by
`node bake-spell-mods.js --stamp-tiers` from the rung; `spellTierOf` reads it FIRST and falls back to
`spellTierDerived` (rung → door tier → MP ladder) only for a row without one. The legacy `tier: 'I'/'II'/'III'`
strings are gone (157 of 172 disagreed with the live tier — they were Hazard Pay shop labels). Every reader of the
string now calls `spellTierOf` / `spellTierNumeral`; tests pin numbers (class trees 1,2,3,4; a capstone is 4).
**The other fields** (stamped at boot by `stampSpellSchema`, before EWSpellMods clones, so they are fields not
edits): `role` (derived by `spellRoleOf`: passive kind → damage / damageEffect by dmg + status/stat/shield →
heal → movement / deploy / terrain kinds → effect → utility; `roleOverride` pins; `bonusVsStatus` is NOT an
effect), `families` (the element's family unless the row lists its own; door-wheel rows carry `doors`),
`upgrades: []`, `notes` (absent until written; the bake strips them to docs/spell-notes.md). **Registries**:
`SPELL_FAMILIES` (15 elements + gear + doors), `SPELL_UPGRADES` (empty until Phase 5), `RACE_FAMILIES` (empty until
Phase 7). **`AOE_PRESETS`** + `aoeMaskTiles/Bound/Valid/PresetOf` exist; the engine honours `aoeMask` from Phase 2.
**The lint** (`spellLint`, `spellLintAll`, `spellReport`) never edits: THE TIER RULE (`damageEffect` with dmg ≥ 120
below tier III — the 7 survey offenders), dead fields (`SPELL_DEAD_FIELDS`, 68 rows), the LOS triple, duplicate
names (the two Tail Whips), off-pool rows (29), unknown families / upgrades, masks. **EWSpellMods v2**: doc keys
`families / upgrades / raceFamilies / views` (id → row, null = delete), IMPORT MERGES by default (`{ mode:
'replace' }` swaps; `pick` a Set of "group:key[:field]" from `diff(obj)`), export carries `spellNotes` + `report`,
prune covers the registries. **THE ONLINE GUARD**: `setOnline(true)` from online.js `applyOnlineRules` restores
vanilla tables for the match (`state.js transitionTo(MAIN_MENU)` calls `setOnline(false)`); any `apply()` while
`isOnlineMatch()` stays vanilla; `_goToSpellLibrary` refuses to open and the v1 screen says EDITS OFF. **The bake**:
`node bake-spell-mods.js <export.json> [--data] [--out] [--notes] [--dry-run] [--no-test]` patches the literal
rows field by field (comments survive; factory-call rows like `_mkCharge({…})` and the two duplicate-id literals
included; aliases warn), appends added rows to their home array, removes deleted rows (and warns about RACE_TREE /
share references left behind), rewrites learn orders, turns movepool adds into the "Baked movepool shares" table,
patches the registries row by row, then runs `npm run test:quick`. Test: `spell-schema.test.js`. Phase 1 (the new
screen) is next; the v1 editor keeps working on the v2 doc meanwhile.

## THE SPELL LIBRARY — Phase 3, THE TARGETING (2026-09-26, local delivery: spell-library/ENTROPY_WARS_SPELL_LIBRARY_3.zip, token 20260926-spell-library-04-cors)
SPELL_LIBRARY_PLAN.md §4.7 / §6.2 / §9 row 3. Two RIDERS on a `kind: 'damage'` row (any other kind ignores them —
the lint says `riderKind`; a malformed object says `riderInvalid`). data.js owns the normalisers every reader goes
through: `spellRandomTargetsOf(def)` → `{ count 1–8, scope 'enemies'|'units', distinct, mult }` or null,
`spellSplashOf(def)` → `{ mult (0.5), radius 1–3, mask|null, team 'enemies'|'units' }` or null, `splashOffsets` /
`splashTilesAround` (the origin is never a splash tile), `pickRandomTargets(pool, count, distinct, rng)` (pure, ONE
rng draw per pick). **randomTargets**: `_kindMeta` returns `_RANDOM_KIND_META` (selfCast + offensive + breaks
stealth, minRange 0) so the cast needs no aim; the POOL is `_getSpellValidTargets` of the row WITHOUT the rider
(`_riderBaseDef` — range, 3D reach, LOS, fog, taunt, usability) minus the caster, allies (unless scope 'units', via
`_riderAnyTeam`), realm-shielded and cryptid-hidden units (`_randomTargetPool`). doSpell's `_rndRider` branch draws
with `engineRng` (host only) and `_castRandomTargets` runs the caster's clip + camera + the first shot through
`executeSpellAnimation` (cameraOpts frame every pick), then one volley per further pick 260 ms apart
(`playSpellRiderFx('shot')` + `_applyDamageSpellHit` with dmg × mult). No victim ⇒ the cast is refused before
anything is spent; `hasSpellTargetInRange` greys the row the same way; `getSpellRangeTiles` = the caster's tile +
the row's range disc (the self-cast preview washes it faintly and lights the pool). **splash**: `_applyDamageSpellHit`
calls `_applySplashDamage` after the primary hit and BEFORE `_runPostEffects` (a push never moves the origin first):
the `team` units on the splash tiles round the victim (never the victim, never the caster, not realm-shielded) take
`computeSpellBase × mult` (one variance draw, only when something is splashed) through `applyDamageToUnit` —
damage type, element, `bonusVsStatus` ride; statuses do NOT (the primary hit carries them). Turrets / doors /
buildings / objects on splash tiles are NOT hit (the splash is a unit rider, not an area cast). **Online**: nothing
new on `state` or units; the guest never re-rolls — damage arrives by state-sync and the extra shots + the splash
ring by the `'rider-fx'` relay (online.js wraps `playSpellRiderFx`; the guest fog-gates a shot on either end, a
ring on its centre). **AI** (ai.js): `findSpellTarget` returns the caster for a random row once an enemy is in
reach; `scoreSpell` = mean hit over the pool × the hits it lands (allies in reach dilute a scope-'units' roll); a
splash row's hit adds `_splashBonus` (enemies round the victim at × mult, minus allies for team 'units') and the
picker prefers the victim with the most worth round it. check-ai-spell-dispatch.js prints a `riders` block.
**Presentation**: the rack / HQ blades wear 🎲×N and SPL N% badges (hud.js `_hrlgRiderBadges`); a splash row's
card shape is the victim + its splash tiles; the board hover paints the splash tiles and forecasts dmg × mult there
(no statuses); `describeSpell` says "to 3 different random enemies in range — no aim" / "Splashes 50% of it onto
every enemy adjacent to the target"; `computeSpellManaCost` prices random as count × mult targets and a splash as
1 + tiles × mult / 3. **Two example rows** (`SPELL_RIDER_EXAMPLES`, registered in SPELL_BY_ID only — no race row,
job row or family, so no player can equip them until the user keeps one via the library's POOLS or deletes it):
Scatter Shot `riderScatterShot` (64 physical, 3 distinct random enemies in range 4) and Impact Round
`riderImpactRound` (90 physical, 50 % splash radius 1). Tests: `spell-riders.test.js`, `ai-spell-routing.test.js`
(three rows). Not playtested live.

## THE PASSIVES + THE GEAR MERGE (SPELL_LIBRARY_PLAN.md Phase 4, 2026-09-26)

The user's rulings (2026-09-25): equipment and passives are ONE kind of row, equipped in the spell slots, **at most 2
of the 7** (`PASSIVE_SLOT_MAX`); today's accessories are **universal** (the GEAR family in every pool); tiers and SP
are the user's to set. So:

- **A passive row** = a `SPELL_BY_ID` row with `kind: 'passive'` (role passive), a numeric `tier` (= its SP), `families`,
  `icon`, `desc` and `hooks: { <key>: value }`. It takes a slot and its tier in SP like a spell. The verdict
  (`spellAddVerdict` reason `'passives'`, "2 PASSIVES MAX · UNEQUIP ONE"), `isTreeLoadoutLegal` and `treeLegalSubset`
  (the third is skipped, earlier picks win — also the online host's check) enforce the cap. `buildTreeLegalLoadout`
  may roll gear (weight 1, capped).
- **The 16 gear rows** (`GEAR_PASSIVES`, ids `gearBinoculars` … `gearDowsingRod`, `accessory: '<old id>'`,
  `GEAR_ID_OF_ACCESSORY` maps the retired ids): tier I, family `gear` (`universal: true` → `unitSpellPoolParts(...).gear`
  in every unit's pool, a Freelancer's too). Spelunking Gear is gone (nothing read it). `EQUIP_DEFS` stays only as the
  labels of the retired ids.
- **On the board a passive row is never a spell**: map.js `createUnit` moves it out of `unit.spells` into
  `unit.passiveRows` (ids — they ride the snapshot, so the guest reads the same rows; nothing relayed). `getUnitPassives`
  = the race's inherent passives (still capped by `MAX_UNIT_PASSIVES`) + `passiveRowWrap(id)` per row (hooks at top
  level, cached per row object), so every hook key reads through `unitPassiveValue` unchanged. `SPELL_KIND_META.passive`
  + `_getSpellValidTargets` → [] are defence in depth. `unit.equipment` survives only as the DISPLAY mirror of the gear
  rows (sprites, badges, the inventory's flare / ward); the truth is `passiveRows`. `unitHasAccessory(unit, accId)` reads
  the rows (`unitHasGear` — never through getUnitPassives: canFly asks unitHasJetpack); a one-use flare / ward leaves the rows.
- **The hook keys** (`PASSIVE_HOOK_KEYS` is the catalogue): the accessory behaviours became keys any passive may carry —
  `statBonus` (the stat sticks; folded into the stats at build by `unitPassiveStatBonus`), `regenPerRound` (% max HP,
  Chrono Locket 5), `surviveLethalOnce` (Talisman), `purgeDebuff: { lashAtkPct }` (Censer), `spellLock` (Brand / Focus;
  the lock names the row), `basicEcho` (Echo Band 0.5), `revealInvisibleWithin` (Hagstone 4), `revealTrapsWithin`
  (Dowsing Rod 3), `buildBonus: { build | dig }` (Mason's Gauntlets 1 → 2 ops / AP, capped 4), `grantSpell: { id, cost }`
  (Grapnel Gauntlet). New keys the user named: `healOnceBelowPct: { pct, healPct }` (once per life, `_passiveSpent`,
  recharged at respawn), `physicalElementRider: '<element>'` (a physical hit with no element takes it —
  applyDamageToUnit, so affinity + combos read it), `weatherBonus` / `terrainBonus` / `zodiacBonus` = STAT STAGES
  (`{ storm: { atkStages: 1 } }`; zodiac keys: a sign, an element's three signs, or `'own'`) added in
  `getStatStageCount`, so the ruler clamp and every consumer inherit them.
- **Old saves**: the retired `equipment` pair folds into the kit as gear rows after the save's own picks
  (`gearMigrateIds`) on createUnit's three kit paths, in the forge (party-builder) and in the HQ record
  (`hqPartyNormMember`), then the repair prices and caps them. `recordLastParty` still files the raw pair (migrated at build).
- Test: `family-passives.test.js`. Not playtested live.

## ⚙ THE UPGRADES (SPELL_LIBRARY_PLAN.md Phase 5, 2026-09-26, token 20260926-spell-library-06-cors)
- **The rule (the user's standing defaults, §7 Q3):** an upgrade is a `SPELL_UPGRADES` row (data.js) with its OWN SP price
  and a PATCH; at most `SPELL_UPGRADE_MAX` = 2 per spell; an equipped spell costs its tier + Σ its upgrades' SP; the rack
  stays 7 slots / 16 SP. An upgrade never changes a spell's identity: `id` and `name` stay (casts resolve by name).
- **The seed (14 rows):** Empowered `upDamage` (+15 % dmg, 1 SP) · Ricochet `upRicochet` (one bounce to the weakest enemy
  within 2 of the victim, ×0.5, 2 SP) · Forked `upExtraTarget` (+1 target: the enemy nearest the victim among the spell's
  legal targets, ×0.5, 2 SP) · Exploit `upFinisher` (bonusVsStatus +0.5) · Knockback `upKnockback` (+1 push; a single hit
  with none pushes 1) · Undertow `upBlowback` (+1 pull) · Blast `upBlast` (a single hit gains a 3×3 SPLASH at ×0.5, 2 SP) ·
  Widen `upWiden` (an area cast → 5×5, 2 SP) · Efficient `upEfficient` (−10 MP, floor 5) · Long Reach `upReach` (+1 range) ·
  Lingering `upLinger` (statuses +1 round) · Surplus `upDeploy` (+1 deploy cap) · Overclocked `upTurret` (turret ×1.25 dmg /
  HP, +1 range) · Hot Loads `upGun` (door-gun lane / arrow / beam / heal ×1.2, +1 bounce). Prices are first guesses.
- **Which upgrades a spell takes (`spellAllowedUpgrades`):** the row's `upgrades` list when non-empty (CUSTOM); an EMPTY
  list = AUTO — every registry row with `auto !== false` that FITS it (`spellUpgradeFits`: the row's `roles`, `families`,
  and its `requires` test in `SPELL_UPGRADE_FITS` — dmg · singleDmg · area · finisher · status · push · pull · cost · ranged ·
  cooldown · deployCap · turret · gun · heal); `upgradesAuto: false` = NONE. Passive rows never. `excl` groups make them one
  of a kind per spell (Ricochet / Forked / Blast / Widen are all `spread`; Knockback / Undertow `shove`). Lint
  `upgradeOffFit` (amber) when a CUSTOM list names one that does not fit.
- **The loadout:** `meta.spellUpgrades = { spellId: [upIds] }` beside `meta.customSpells` (the forge, the team archive,
  state.js's rebuilt meta + last party, the HQ record, party-config all carry it). `loadoutSpUsed(ids, ups)`,
  `spellAddVerdict(…, poolSet, ups)` and `isTreeLoadoutLegal(…, ups)` count it; `spellUpgradeVerdict` → ok · unequipped ·
  notAllowed · dup · cap · excl · sp. **THE REPAIR** `treeLegalUpgrades(race, cls, ids, ups)`: spells first (the kit
  treeLegalSubset kept), then each spell's upgrades in order — off-list, duplicate, over the cap, excluded or unaffordable
  ones are skipped. It runs in online.js's party-config receipt (the host) and in map.js createUnit (every unit).
- **The board:** createUnit stores `unit.spellUpgrades` (ids) and turns each upgraded spell into ONE derived def in
  `unit.spells` (`resolveSpellDef` — `dmg × 1.15`, `cost − 10`, a `splash`, `ricochetRider`, `extraTargets`, …, `_base` /
  `_ups` / `_upSp`, the desc gains "Upgrades: …"). unit.spells rides the snapshot, so the guest reads the same numbers with
  no new relay. Two new riders in battle.js `_applyDamageSpellHit` (after the splash): `_applyUpgradeRiders` — the bounce
  (`calcBounceTarget`, the Ricochet spell's pick) and the forks (`_extraTargetVictims`: nearest the victim, then the
  weaker); units only, enemies only, no statuses; presentation via `playSpellRiderFx('bounce' | 'shot')`, relayed as
  'rider-fx' (new `fromId`). The door gun's `_gunDoorSpell(door)` reads the OWNER's derived row (Hot Loads).
- **The AI:** state.js `applyRandomSpellsAndSecJob` and the forge / HQ RANDOM buttons spend leftover SP with
  `buildRandomUpgrades` (damage upgrades weighted ×3, not always maxed). The AI's scorers read the derived def's numbers.
- Test: `spell-upgrades.test.js`. Not playtested live.

## ✦ THE FAMILIES AS POOLS (SPELL_LIBRARY_PLAN.md Phase 6, 2026-09-26, token 20260926-spell-library-07-cors)
The user's library export (90 families, 359 row edits, 5 deletions, Metal deleted) was baked first, then the Phase 6 pass
(`/tmp`-built doc baked with bake-spell-mods.js): the 125 rows with no family, the 14 still tagged with the deleted Metal and
the 2 with two families each got ONE family; 13 new families in the user's pattern (Living Stone, Human Grit, Main Character
Energy, Deep Sea Anatomy, Prism Lattice, Infernal Court, Horns & Hooves, Apex Predator, Grave Hunger, Kaiju Rampage, Ooze
Biology, Sentai Colors, Symbiosis); every race has 3–5 families in `RACE_FAMILIES` (the user's rule is 3–10).
- **The pool:** data.js `unitSpellPoolParts(race, cls).race` = the RACE_TREE row (rung order, twins) THEN every member of the
  race's families (`raceFamilyPoolIds` → `familyMemberIds`, tier then name, from `familyMemberIndex()`, dropped by
  `stampSpellSchema` after every library apply). Door-wheel rows stay in `parts.wheel`, universal families (GEAR) in
  `parts.gear`. The verdict, `isTreeLoadoutLegal`, `treeLegalSubset` (the online host's repair) and the AI's
  `buildTreeLegalLoadout` all read the pool, so no other site changed. `spellReachableIds` (the offPool lint) adds the family
  pools: 0 rows are off-pool now (Scatter Shot / Impact Round ride Gun Training, Green Arrow rides Archery).
- **One family per spell:** lint `familyMulti` (red); `elementFamily` fires only on a row with NO family (a row's family is
  its identity, its element only a damage type).
- **The deleted five:** the tree rungs moved to rows of the race's families (reptilian capstone = Flat Earth, chosen one R2 =
  Plot Armor, anubis R2 = Rigormortis, mothman R3 = Cryptid Vanish + R1 twin Red Eyes / Dread Aura, popstar R2 = Stage Dive),
  shared into the races' RACE_ABILITIES. raceTailWhip's capstone director is still registered (dead, unreachable).
- **Bake fixes:** a row a movepool drops MOVES to SPELL_LIBRARY (sentaiGreenArrow) instead of being deleted; an empty
  registry (`RACE_FAMILIES = {}`) takes its rows as one block; two inserts at one spot keep their order.
- The order is tree row → the job's four → the family members: a job row in a race family (Brave Charge in Knighthood)
  keeps its JOB source. sprites.js `SPELL_ANIM_VERBS` / battle.js `SPELL_DIRECTOR_ROWS` dropped the deleted ids.
- Test `spell-families.test.js`; SPELL_CATALOGUE.md is the generated family / race table.

## ✦ THE FAMILIES AS POOLS, PHASE 7 (SPELL_LIBRARY_PLAN.md Phase 7, 2026-09-26, token 20260926-spell-library-09-cors)
A race's spells ARE its families' members: data.js `unitSpellPoolParts` takes the job's four, then `raceFamilyPoolIds(race)`;
RACE_TREE is no longer read for the pool (kept for the MP ring, the twins and DEFAULTS; spell-families.test.js proves every rung
sits in the race's families, and a rung re-tagged out of them leaves the pool). `spellFamilyIsUnique` + `raceFamilyIds` keep a
unique family its race's alone. The Freelancer borrows family by family (`flBorrowFamilyIds` → `flRacePool`; unique / universal /
own families never). `spellFamilyGroups(ids, race)` folds any id list for the racks. Job pools are still the job's four (job
families wait for the user's ruling). Legality, the SP / slot / passive caps and the online host check are unchanged
(`treeLegalSubset` repairs a save holding a row the new pool dropped).

## THE SECOND FAMILY EXPORT (2026-09-27, token 20260927-spell-library-10-cors)
The user's export re-familied 35 rows and added 23 families; RACE_FAMILIES rows for 52 races changed. RACE_TREE rungs must sit in
the race's families (spell-families.test.js), so 27 rows swapped rungs for rows of their families, borrowed by id in the movepool
share table ("SPELL LIBRARY (2026-09-27 …)" block). A rung's ring must equal its tier somewhere (the stamp's min ring), so a
borrowed lower-tier row on a higher ring needs a ring-matching seat elsewhere (Summon Sandstorm → the martian's ring II twin,
Fissure → the gnome's ring I). Families on no race must be empty or job-only (Marksmanship, Agriculture today). Full log:
SPELL_LIBRARY_PLAN.md §11.

## ✦ THE JOBS REMOVAL (2026-09-27, token 20260927-spell-library-12-cors, zip spell-library/ENTROPY_WARS_SPELL_LIBRARY_12.zip)
mondo: "get rid of the job system. All job spells are already assigned to a family ... The job passives can be added to
the optional passives for 1 SP." What changed:
- **No jobs.** `unit.cls` is the neutral `UNIT_CLASS = 'Vessel'` everywhere (one CLASS_TEMPLATES row); it is only a
  sprite key now. Deleted: JOB_ARCHETYPES (→ DEFAULT_IDENTITY), RACE_DEFAULT_JOBS (→ RACE_KITS / raceKit: the old Sniper
  races reach 4, Gunslinger/Psychic races 2, Agent races 2 + inspect 2), JOB_KITS, JOB_MODIFIERS, computeSecJobBonuses,
  JOB_PASSIVES, CLASS_PASSIVES, getJobPassive, JOB_DISPLAY_NAMES, CLASS_TREE, getClassTreeSpells, the Freelancer
  (flOwnedJobs / flWildcardPool / SECONDARY_JOB_LEVEL), every `classRestriction`, applySecondaryJob, learnSpellForUnit
  (level-ups no longer grant job spells). CLASS_SPELL_LEARN_ORDER stays as MP-ring / capstone PRICING data only.
- **The pool** = the race's families + the universal families (GEAR, TRAINING) + the door wheel; `unitSpellPoolParts`
  keeps the `job` / `borrowJob` keys as empty arrays for old callers.
- **Marksmanship + Agriculture** had no race (their spells were job spells): marksmanship now sits on the 5 old Sniper
  races, agriculture on the old Harvester races (bigfoot, antperson, scarecrow, shaman, king kong).
- **✦ TRAINING** (new universal family, `TRAINING_PASSIVES`, tier I = 1 SP, `kind: 'passive'`, count against the 2
  passive rows): Deadeye (+10 SPD, crit ×2.0) · Warpath (basic ×1.15, counter 30%, +5 armor) · Bulwark (soak 8, counter
  30%, +5 armor) · Arcane Surge (+8 spell power) · Grace (heal range +2, +24 heal) · Field Operative (2 scanners, +1
  inspect) · Third Eye (+1 debuff turn, teleport −1 MP) · Green Thumb (life sap ×1.2, felled trees) · Tinker (turret
  range +1, repair ×1.2) · Crescendo (+1 buff turn, lullaby range +1) · **Adaptable** (opens the borrow window) · Brute
  Force (basic ×1.2, swims) · Riposte (counter 35%, counter hits for 60%).
- **Hooks stack** through data.js `unitPassiveSum` / `unitPassiveMult` / `unitPassiveMax` (sum for flat bonuses,
  product for multipliers, max for chances / caps). Every new key is in PASSIVE_HOOK_KEYS (the lint flags unknown keys).
  createUnit folds armor / spellPower / healBonus / inspectBonus into the unit; battle.js reads the rest live
  (counter, crit, soak, basic mult, durations, ranges, turrets, repair, sap, teleport, scanner cap via
  `getItemCapForClass(unit, key)`).
- **Adaptable = the old Freelancer.** `loadoutBorrows(ids)`: only a loadout holding `passiveAdaptable` (ADAPTABLE_ROW_ID)
  gets `borrowRace` (every other race's families). Unequip it and treeLegalSubset drops the borrowed spells. The story
  officer starts with it (`hqOfficerKit` = `raceDefaultKit(race, [ADAPTABLE_ROW_ID])`), which keeps the rule "the
  officer learns the spells of the vessels you own". The AI never picks it (buildTreeLegalLoadout excludes it).
- **Default kits** = `raceDefaultKit(race, lead)`: lead + race tree rungs + family members by tier, trimmed legal. map.js
  createUnit gives it to any unit whose kit holds no active spell (a seat never opened in the builder, a native): the
  job's level-up learnset used to fill those, and without the fallback they entered battle with no spells.
- **Basic-attack look** is keyed by race now (battle.js BASIC_ATTACK_RACE_FIRST / BASIC_ATTACK_RACE_CASTERS, generated
  from the old default jobs), so every race keeps its old shot.
- Profile CHAMPIONS / OVERVIEW stats key by race. Dropped: homosapien-Psychic flight, the job nametag mode (a stale
  'job' setting draws the race), the balance lab's job tabs.

## THE 2026-09-30 BATCH — seven new races from the user's Meshy uploads + the kaiju remodel
The user uploaded Running exports to R2 `Assets/Sprites/Races/<race>/Meshy_AI_<race>_Running.glb` (rigged, 28 joints,
1.7 m tall in the file). Wired: **astronaut** (ranged; astronautcamp · advancedtechnology · cosmic · athleticism; home
Spaceship = Outer Space), **krampus** (bruiser; christmasspirit · horns · blackmagic · winter; Fairy Forest site = The
Woods; ice resist / fire weak), **rabbit** (assassin; athleticism · trickery · fae · temporal; The Looking-Glass = off the
Fairy Forest), **luchador** (bruiser; martialarts · athleticism · dirtyfighting · stagepresence; The Strip = The Desert),
**firefighter** (tank; water · humangrit · teamwork · athleticism; Downtown = Disaster City; fire resist), **goblin**
(assassin; thievery · trapmaking · dirtyfighting · poison; Hollow Earth = The Cavern), **hippie** (support, both genders;
psychadelic · meditation · nature · agriculture · healingmagic; Stonehenge = Leylines). Each: data.js RACE_PROFILES,
RACE_CLASS, RACE_BASE_STATS, RACE_PHYSIQUE, RACE_ABILITIES (EMPTY: the pool is the families), RACE_TREE (rungs picked from
the families), RACE_FAMILIES, EW_RACE_BIOMES, POINT_OF_ENTRY (the home = population natives), CAMPAIGN_RACE_PRICES,
AVAILABLE_RACES (110; server.js literal too; Heat Death top tier 110), a PASSIVE_DEFS row on the immuneStatus hook
(sealedSuit poison · alpineHide frozen · quickFeet slow · ironChin stagger · turnoutGear burn · caveEyes blind ·
goodVibes discord) + party-builder.js trait; sprites.js RACE_SPRITE_GENDERS, RACE_MODELS_3D (`model:` the Running GLB),
RACE_SPRITES (2D borrows a sheet); lore in ui.js + party-builder.js.
**FINISHERS BORROW A BUILT STAGING**: a row's `sig` may name another race's built director; its own `lines`
([[from, to], …]) swap the director's captions (battle.js `_finLine`, applied in `_finPlayCinematic`'s `insert`). Same
timings + VFX, so online and the forge preview (`_FIN_STAGE[sig]`) need nothing new. Zero G = upUpAndAway, Coal Season =
naughtyList, Out of a Hat = abracadabra, Top Rope = orbitalDrop, Hose Down = theWave, The Horde = pileOn, Bad Trip = theTrip.
**Kaiju**: `RACE_MODELS_3D.kaiju.male` now `Races/kaiju/male/Meshy_AI_kaiju_Running.glb` (heightRatio 1.6 kept).
**SECOND + THIRD WAVE (same day, PR #13)**: the other 14. R2 file names are Meshy's ORIGINAL prompts, not the folder name
(clown/Meshy_AI_evil_clown, bunnygirl/bunny_girl, sharkman/shark_man, crystalguardian/crystal_guardian,
jackolantern/jack_o_lantern, sidekick/superhero_sidekick, mushroomgirl/mushroom_girl, sherrif/western_sherrif,
treeperson/walking_tree, starfish/sentient_starfish, ringleader/circus_ringmaster, beequeen/the_hive_queen,
professor/male_college_professor, deepseafish/alien_fish). Race keys: clown, bunny girl, sharkman, crystal guardian,
jack o lantern, sidekick, mushroom girl, tree person, sheriff, starfish, ringmaster, bee queen, professor, deep sea fish
(roster 124). Finishers: Behind You = sleepParalysis, Last Call = kissOfDeath, Jaws = nessieSurfaces, Shatter =
flashFrozen, Trick or Treat = graveRobbery, Holy Haymaker = haymaker, Fairy Ring = changeling, Timber = blurryFootage,
Run Out of Town = bookEm, Five Arms = releaseTheKraken, The Big Top = farewellTour, The Swarm = theColony, Final Exam =
eventHorizon, The Lure = theBloom. Homes: Haunted House, the Strip, Bermuda Triangle ×2, Agartha, Skinwalker Ranch,
Downtown, Fairy Forest ×2, Area 51, Atlantis, Football Stadium, Göbekli Tepe, D.U.M.B.
UNSEEN LIVE: every rig's scale/facing (heightRatio is the one-field edit).
**HOMES MOVED (same day, the user)**: clown + ringmaster live in THE CARNIVAL (HQ Room 1893, floor 4): race `npcSpots` there,
the ringmaster race standing where THE RINGMASTER agent stood (his line kept as `say`); their POINT_OF_ENTRY reads 'The
Carnival' (no site, so no site draw). Jack-o'-lantern = The Haunted House (the graveyard). NEW `DOOR_TEXT.ALSO_NATIVE`
{ race: [site labels] } — a second home that `doorSiteCrossings` reads: professor also Downtown (POE D.U.M.B.), sharkman
+ deep sea fish also Atlantis (POE Bermuda Triangle).

## THE SPELL AUDIT — Batch A + A2 (2026-09-30)
SPELL_FAMILY_AUDIT_PLAN.md §9 Batch A + A2 shipped (log: docs/spell-audit/BATCH_A_LOG.md; patch list
docs/spell-audit/batches/batchA.js). 294 rows patched, 8 deleted, the 21 Q1 T4 folds done. MP now follows the
explicit `tier` (data.js `getTierMpCost`, 25/50/75/100; ring only when untiered; `manaCostOverride` still wins).
Q2: `EW_MP_L1_FRAC` 0.35. battle.js now reads `cleanse` on heal/buff, `statusEffects` on shield/displacement,
`statStageBoost` on cleanse and no-damage barrages, `selfHealPct` on escape, and `noDamage` on aoe. Batches B
(registry), C (new rows) and D (engine) are listed at the end of the log.
Batch B (the registry) shipped the same day: 8 families gone, 6 renamed, Scarecrow / Ki UNIQUE, every race's families
and 73 races' rungs from plan §7, 22 MOVEs, 16 rung rows deleted, Chitin / Symbiote Armor now passives (passives never
cost MP), 18 new rung rows, and the heal kind's `healPct` + `statusEffects`. Log: docs/spell-audit/BATCH_B_LOG.md.
Batch C (new content) shipped the same day: 87 new §6.3 rows, 26 family passives (data.js `FAMILY_PASSIVES`, 18
LIVE + 8 live halves of PARTIAL ones), 4 upgrades (Exploit: Marked, Frostbite's live half, Encore Performance,
Counterspell on Spellsteal only). battle.js now reads `cleanse` on warCry, `statusEffects` on selfHeal, `auraRadius` +
`teamStatusEffects` on healAll (radius also in ai.js) and `groundsFlyers` on aoe (Meteor's flag was dead until now).
TRAINING_PASSIVES no longer resets a moved row's family. Log + the rows left for Batch D: docs/spell-audit/BATCH_C_LOG.md.

Batch D (engine) shipped 2026-10-01 — the plan is built. New row keys: `zoneTickDamage` / `zoneTickStatus` (damage
zones ticked at round end, `_pushDamageZone`), `zoneCastDamage`, `aoeLifeDrain`, `mpDrain`, `executeBonusPct`,
`statusIfTargetHas`, `selfStageBoost`, `stealBuffs`, `purgeFirst`, `stageIfBelowPct`, `stageHigherOf`, `timedStatBonus`
(the Quickened status), `tauntEnemiesWithin`, `decoyTaunt` / `breakStatus`, `spawnDecoy` on buffs, `healOnSwap`,
`healAdjacentDamage`, `bonusHitsPerAdjacentAlly`, `dashSweep`, `selfStatusAfter`, `throwAnyDirection`, `rimSeeds`,
`shatterPrisms`, `pairPicks`, `needsLoS`, `selfPullOnly`, row-level `allyOnly`, `leaveTerrainRadius`, `trapHitsAll`,
`summonDef.hitStatus` / `trailTerrain`, `snow_wall` terrain with `meltRounds`. Spells can crit (`critChance`). 27 new
passive hook keys (see PASSIVE_HOOK_KEYS), 31 new upgrades incl. the `addStatus`, `set`, `weatherPatch` and
`statusPayload` patch keys, upgrade `rows` pinning and the row field `upgradesBlock`. Log: docs/spell-audit/BATCH_D_LOG.md.

## 2026-10-04 — mondo's own 2D character sprites
Single-frame PNGs (~56-92 × 128) at R2 `Assets/Sprites/character_sprites/<file>.png`, wired in sprites.js
`_CHARACTER_SPRITES` (+ `_CHARACTER_SPRITES_GENDERED` for hippie m/f), checked first in `getR2RaceSpriteUrl` after the
hero sprites, and mirrored in `RACE_SPRITES`. File → race where the names differ: beequeen → bee queen,
deepseacreature → deep sea fish, gremlin → goblin, wrestler → luchador, crystalguardian/cultleader/icequeen/
jackolantern/mushroomgirl/policeofficer/treeperson → the spaced race keys. They replace the older ice queen + kaiju
sprites and every borrowed sheet. bunny girl has no file yet (still borrows catgirl). Portraits: he uploads later.

## THE PASSIVE CAP REMOVED + THE PASSIVE LEVELS (2026-10-06)
mondo: "Get rid of the limit on number of passives, gear, and training i can equip and add 1-2 upgrades to all of them".
- No passive cap: spellAddVerdict / isTreeLoadoutLegal / treeLegalSubset / buildTreeLegalLoadout no longer count passive
  rows. A passive still takes a slot (7) and its tier SP (16). PASSIVE_SLOT_MAX = SPELL_SLOT_MAX, kept only for old readers.
- Every passive / gear / training row takes SPELL_UPGRADES `upPassive1` (+1) then `upPassive2` (+2, `after: 'upPassive1'`),
  1 SP each, through the existing ⚙ upgrade toggles (party builder technique panel, HQ pause rack) and meta.spellUpgrades.
- data.js passiveHooksAtLevel(hooks, L): amounts ×(1+0.5L), multipliers' bonus part the same, fractions the same (cap 1),
  tile / round / stage counts +L, stagePerRounds `every` −L, grantSpell MP −25 %/level; negatives, lists, strings, flags stay.
  A row with nothing to raise (Martyr's Talisman, Adaptable, Umbral, Live Wire) gets +20 max HP a level.
- createUnit writes unit.passiveLevels { rowId: L } (rides the snapshot); getUnitPassives / battle.js aura holders call
  passiveRowWrap(id, level). passiveLevelDiff / spellUpgradeDescFor print the "AWR 28 → 42" line on the toggle.

## SPEED DRIVES MOVEMENT (2026-10-06)
mondo: a slow Loch Ness monster (SPD 21, acts near last) still walked as far as a SPD-40 unit, because the C band
(21–40) all got 2 tiles. data.js `moveFromSpd` now reads `MOVE_SPD_BANDS = [25, 40, 60, 80]`: SPD 1–25 → 1 tile,
26–40 → 2, 41–60 → 3, 61–80 → 4, 81+ → 5. Only the slow tail changed (annunaki/marksman/cosmic wraith already 1;
now also orb of light, telepath, kraken, loch ness monster, king kong, ai, tree person, droid, scarecrow,
juggernaut, mech, golem). Every reader (getEffectiveMove → getMoveTiles / AI / HUD, createUnit's stored move,
the party builder) goes through moveFromSpd, so story, VS-CPU and online (host builds, guest reads the same data.js)
agree. The fallbacks in battle.js / party-builder.js mirror the table.

## THE BASIC ATTACK FLOOR (2026-10-06, mondo: "a basic attack does like 1 damage ... raise the floor to like 25 ... and the ceiling a bit too")
battle.js constants (next to SOAK_FLOOR_SHARE, mirrored on window for ai.js / hud.js / ui.js):
- BASIC_ATTACK_COEF 0.75 (was 0.65) and BASIC_ATTACK_MIN_RAW 30 (was 24): the swing is max(MIN_RAW, floor(ATK × COEF)) ± 8.
  Every basic roll reads them: doAttack, the real-time `_hitBasic`, the Cube / turret swings, forecastBasicAttack,
  ai.js's oracle + Cube estimate, the HUD move-then-attack row, ui.js's fallback estimator. ~+15-20% on a typical hit.
- BASIC_FLOOR_SHARE 0.35 + BASIC_FLOOR_MIN 25: calcDamageResolution stage 7 (after the status taken mults, before
  the shield) lifts a hit flagged `opts.basicAttack` to max(0.35 × base × levelMult, 25 × levelScale(victim level)).
  So it is the same slice of an HP bar at every level (25 of ~910 at the cap, ~2 of ~70 at level 8). Shields still
  absorb it, Indomitable still holds at 1 HP, immune / incorporeal / Protected still blank it (early-outs).
- Flagged hits: the doAttack swing, its counter, the pincer follow-up, the Echo Band echo, the real-time swing and
  forecastBasicAttack (so every preview carries the floor through the one hit math). Spells never get it.
- Examples at the cap (PvP): worst (ATK 66 vs DEF 156, resisted, 3 tiles out, 2 tiers uphill, Bulwark, Guarded,
  low roll) 6 → 25; typical (ATK 140 vs DEF 112) 119 → 144; best (crit + back + capped ×3) 1209 → 1398.

## THE 2026-10-06 BALANCE PASS (Balance Lab export, 1,582 arena matches)
Full analysis + before/after tables: `BALANCE_ANALYSIS_lab_20261006.md` (repo root). 16 race statlines and 9 spell
rows moved (comments tagged `BALANCE PASS 2026-10-06` in data.js). Battle grades now read the base ruler
(data.js `statGradeValForUnit`: level growth taken off before the letter; ui.js inspect, hud.js quick stats, map.js
pause sheet). Lab (battle.js): build-token stamp + stale-match warning, Cube damage per race, zone ticks credited to
their spell, spell tier/families + `analysis.families` + `analysis.neverCast`, tree-shape roll-ups fixed for the
`R·T` sig. Open: Tier II damage rows hit like Tier I; 74 fielded spells never cast in the lab.

## THE RACE EDITOR (2026-10-06, mondo: "a race editor similar to the spell editor")
Settings → Developer → Open Race Editor, or RACES ↗ in the Spell Library top bar (index.html `#raceEditorPage`, map.js
`_goToRaceEditor(from)` / `_raceEditorBack`, ui.js RCE block at the end of the file, styles-hud.css `.rce-*`).
**The diff layer** = data.js `EWRaceMods` (after EWSpellMods; localStorage `ew_race_mods_v1`): sparse per-race rows
(hp mp atk int def mdef spd awr · label labelMale labelFemale faction types · affinity · terrain · role · range · biomes)
plus `grades` (STAT_GRADE_BANDS), `curve` (LEVEL_CURVE) and `gains` (LEVEL_TOTAL_STAT_GAINS), written IN PLACE into the
live tables (restored from a pristine snapshot first), pruned at boot when data.js ships the value, OFF online (online.js /
state.js call setOnline like EWSpellMods). EXPORT = `format: 'entropy-wars-race-mods'` with `summary`, `baseline` and
the doc; no bake script — a thread writes it into data.js by hand (the export's `instructions` name every table).
**THE ONE STATLINE RULE** (mondo: "PvP is the same races as in the story mode just at level 100"): a race has one BASE
statline; every mode builds a unit with levelStatGains (story at its level, PvP at 100); the letter grade reads the BASE
and never moves with level (the Pokémon model). The editor's EDIT AT switch (BASE · LEVEL 1 · LEVEL 100) only changes
what the typed / shown numbers mean (data.js `raceStatAtLevel` / `raceBaseForLevelValue`); the stored number is the base.
The Mystery Dungeon boss's ×1.6 HP / ×1.2 ATK (battle.js) was the one mode-specific stat change and is gone.
**New data.js tables** the editor writes: `LEVEL_CURVE` {hpL1, mpL1, hpExp, statExp} (levelScale / levelStatGains /
levelGrowthDeficit read it; the old consts are its shipped values), `RACE_TERRAIN_PREFERENCE` (moved out of state.js
getTerrainPreferenceForRace), `TERRAIN_PREFERENCE_BONUS` (moved out of getTerrainPreferenceModifier),
`TERRAIN_PREFERENCE_OPTIONS`, `statHelpRefreshGrades` (STAT_HELP band text follows the bands), `racePowerBudget`
(the check-grades budget, target 262). RANK: KEEP SHAPE stretches the list's current ladder of values to the new floor /
ceiling (a drag swaps who holds which value); EVEN STEPS spaces them equally. The duel calculator re-states the
calcDamageResolution chain for a neutral hit (no types / elements / statuses / passives) — keep it in step with battle.js
when the damage math moves. UNSEEN LIVE (RULE #1c): Firefox drag and drop on the RANK list, the narrow layout.

## RACE EDITOR BAKE 1 + ZODIAC EFFECTS (2026-10-06)
- mondo's first race-editor export baked into data.js: all 124 RACE_BASE_STATS rows (new scale, stats up to ~200, HP up to
  ~1800), black goo poison absorb, golem lost poison immunity, every STAT_GRADE_BANDS row re-cut, LEVEL_SCALE_EXP 1.35 → 1.2.
  STAT_HELP text rewritten to the new bands (no more "0–100 ruler").
- SPD → tiles follows the SPD letters again (moveFromSpd reads STAT_GRADE_BANDS.spd live; MOVE_SPD_BANDS = C−1 … S−1).
  computeUnitStats no longer caps SPD at 100.
- Still on the OLD 0–100 ruler (not touched, flag before balancing): AWR 84 cloak detection (battle.js), crit +2% per 14 AWR,
  SPD 90 two-high leap, STAT_STAGE_STEP sizes, Bloodcraze's 100 SPD clamp.
- ZODIAC_EFFECTS (data.js, beside ZODIAC_ICONS): per sign `sky` = percent while the sign rules the sky (atk int def mdef awr
  move heal; shipped +10 each = the old ×1.10) read by state.js getZodiacBonus(unit).m(key); `natal` = flat base stats for
  units born under the sign, added in computeUnitStats(race, cls, zodiac) (map.js createUnit) and shown in the party builder.
  Race editor ZODIAC tab edits it through EWRaceMods doc.zodiac (export/import/prune/undo like race rows).
- Race editor shows each race's portrait (RACE_PORTRAITS), else its 2D sprite; a failed image removes itself.
- Follow-up (same day, mondo: "let me change the bands like everything else in the editor"): MOVE_SPD_RULE {follow, from}
  in data.js; the GRADES tab has a MOVE TILES row (FOLLOW SPD LETTERS toggle, or type the SPD for 2/3/4/5 tiles), stored
  as EWRaceMods doc.move like the other global groups.

## AI TRAINING ON THE NEW ARENA RULES (2026-10-07, ai.js v4.14, weight schema 14)
mondo's gen-40 export (2,360 arena matches, v4.13) was trained on the old rules: a 100-round safety cap (every
`arena_composite` win sat at round 101), 3 of 5 Keys, the old 8×8 Δ training boards. 81% of matches ended on the Cube at
~22 rounds, so under the 20-round limit most of them now end on the Arena score, which the AI did not model at all.
- ai.js: `arenaScoreOf` mirrors battle.js `_resolveArenaTimerExpiry` (+ the nexus rounds held zones still accrue, surge
  ×2); `assessWinCondition` gives Arena the same protect_lead / seek_score / break_tie / sudden_death policy TDM has (a
  lead under one kill's 15 points counts as a tie). Kills credit 15 pts × ARENA_PT_VALUE (4); `arenaBountyPts` mirrors
  processBountyClaim (15 at a 3-streak, +5 a kill, cap 35) for hunting ON FIRE enemies and protecting our own. Late-clock
  pulls on zones and Keys.
- New trainable keys: `arenaScorePlay_v1` (probe arenaClock), `bountyKillBonus_v1` (probe arena), `keyHuntPriority_v1`.
- Schema 14: fresh stats/history; every v13 trained value carries over (mondo 2026-10-07: "a lot of stuff from this data
  would still apply"). ai.js v4.15 ships the gen-40 champion's ten adoptions as the defaults (AI_TUNE + AI_WEIGHT_DEFAULTS,
  `prev` = the replaced value; ranges widened where a value sat on an edge). Analysis: /mnt/project-files/ai-training/.
- Adoption: full-batch threshold 60% → 65% (36/60 is p≈0.16 two-sided; the pass-2 retest of Kill Bonus went 30-30).
- Lab map rotation = `hqArenaPvpPool()` (map.js `_trainMapPoolFor`; gauntlet keeps full maps). Exports carry
  `_meta.rules` (round limit, Keys, board size, points) and `p1WinRate` (what "championWinRate" always measured).

## STAGGER ONE TURN · PROTECT CHARGES · INFO PANEL TYPES (2026-10-07, mondo)
- Stagger is the -1 AP it takes. battle.js `_staggerSpendActivation` (called from maybeAdvanceTurn when the unit's turn
  ends) clears it after the staggered unit's short turn; a stagger owed as `_staggerApDebt` (landed after the unit acted)
  stays up through the round tick and clears after next round's turn. A longer stagger (Aftershock) spends a turn and
  owes the next one's AP. A press refund (`applyPressTurn`) lifts it (`_staggerLiftByRefund`).
- Protect: STATUS_DEFS.protect.blocks = 1 — it turns away that many ATTACKS then drops (rounds are the outer limit).
  Payload `blocks` overrides (library status row "blk" box; upgrades upBulwark / upBulwark2 via patch `protectBlocks`).
  One attack = one action (`_protectActionSeq`, bumped in doAttack/doSpell/doComboAttack/doEntropyStrike/doFinisher), so
  every hit of a multi-hit swing rides one charge. Sourceless hits (DoT, hazards) are blocked without spending a charge.
- Clicked-unit panel (hud.js `_hrlgQuickVitals`) and the INFO card show the unit's type badge(s); the element box uses the
  new `.ew-elem-box.xl` size (styles-base.css). Immune/absorb targets wear a red !-circle (hud `immWarn`, ui
  `_IMM_CIRCLE_HTML`) beside where the green super-effective one sits.
- Status resist (state.js getStatusApplyChance): base stick chance per status (stagger/blind/slow 90%, burn/poison 84%…)
  + 3% per point of caster-over-target effective INT (capped ±18%), clamped 60–95%, then halved if the target resists
  the status's element (0 if immune/absorb). Passive immunities bounce it before the roll.

## THE MOVE SAFETY PASS (2026-10-07, mondo: accidental moves in online matches)
- Battles take no WASD / arrow movement and no drag-to-move. ui.js's battle key handler only keeps Mystery Dungeon
  lockstep; the gamepad stick still drives the board cursor (untrusted synthetic keys) and A confirms through clickTile.
  ShooterControls / hub free-roam keep their own walkers. handleTileDragStart is editor-only now.
- Every move AND every jump ends on the ROOT action menu (finishMoveAt + doJump's landing). The online guest's
  relayed doMove / doJump reset its local menu too (online.js `_guestMenuToRoot`).
- Rooted (any STATUS_DEFS `blockMove`): `unitMoveBlockedByStatus` (battle.js) gates canUnitMove, getJumpTiles and
  doJump, so no jump, no jump-then-cast / jump-then-attack approach. The Jump blade reads "Rooted".
- Blink aim: self teleports paint solid 'move' destination tiles from the moment they are armed; body-moving and
  placement casts keep their reach at full strength under the hover plate (`window._ewAimKeepsReach`, read by
  three-renderer `_updateHlFocusDim`); an illegal blink tile shows a grey plate.
- Status badge colours: hud.js `_HRLG_SB_COLORS` is the one palette for nameplates, Horologe chips, unit panel and the
  glossary. Bleed is dark red; no status falls back to grey.

## BALANCE PASS 2026-10-07 (mondo's lab export, 5,356 arena matches; spells only, no race stats)
- Full analysis: /mnt/project-files/balance/BALANCE_ANALYSIS_lab_20261007.md. 19 spell nerfs + 24 buffs in data.js
  (dmg / dmgPerLevel / dashDamage / hitDamages / selfHealPct / collisionBonus on the rows themselves).
- Cube damage a game correlates 0.85 with race win rate; only basic attacks hit the Cube (getCubeAttackDamage), so
  ranged basic attackers top the table and casters sit at the bottom. Not changed here.
- Gotcha: `_applyManaCostFormula` derives a provisional MP cost from dmg BEFORE tier costs overwrite it, and
  `_applyBaselineCooldowns` stamps a 2-round cooldown on that provisional cost >= 80. A dmg change can silently add or
  drop a cooldown. Railgun (cooldownRounds: 0) and EMP Burst (cooldownRounds: 2) are pinned for that reason. Diff
  SPELL_BY_ID through load-data.js before/after any dmg pass.

## CUBE 2400 · KILLS 25 · AI WIPEOUT (2026-10-07, mondo)
- map.js TOWER_MAX_HP 1800 → 2400 (also window.EW_CUBE_MAX_HP, stamped into AI training exports as rules.arena.cubeHp).
- data.js ARENA_PTS.kill 15 → 25; every fallback literal (battle.js ×2, hud.js, ai.js) follows. ui.js's two arena
  scoreboards had a stale literal (kill 15, hourglass 40, nexus 3, no Cube cap, no bounties); they read ARENA_PTS now.
- AI: ai.js killValue adds `wipeoutKillBonus_v1` (3000, trainable, no schema bump) for the enemy's last standing body
  and 10% of it for the second-to-last. Before this the AI had no idea a wipe wins: only Cube hits / Key pickups were
  flagged as wins, and tower_push phase pulled it off the fight after its first kill (lab: 88 wipeouts in 5,356).

## THE FOUR BATTLE FIXES (2026-10-08, mondo)
- Mirror Blink range (third report): the real cause was ui.js `window._renderForecastBadges`. ui.js is a classic script, so
  its top-level `function _renderForecastBadges` IS `window._renderForecastBadges`; the wrapper assigned over it called
  itself until the stack overflowed. Every handled forecast preview threw, and setTool died inside updateAoePreview before
  it drew the board, so the blink's destination tiles never appeared. The worker is `_fcRenderBadges` now. Never assign a
  `window.X` wrapper that calls a same-named top-level function in ui.js / battle.js / hud.js.
- Every cast and placement ends on the ROOT action menu (battle.js finishAction; the guest's relayed doSpell resets its
  local menu too, online.js `_guestMenuToRoot`). No more staying armed on the same spell.
- Pulse Lattice discharges on the god shot (the self shot's sourceHold + 120 ms), not at cast time: its beams and "-N"
  pops used to finish while the camera was still on the caster.
- Highlights over water: data.js hqFieldBuild files `field.sheets` (a waded IN cell's liquid sheet, room metres); three-
  renderer `_fieldSheetY` + `_buildDrapeGeo` keep every highlight vertex on top of it. Bodies still stand knee deep on `tops`.

## THE SKIN LINE (2026-10-12, mondo: highlights missing on top of a Rampart wall, and sometimes on water)
- Cause: some ground is a SHEET laid over the column top, and highlights at tileTopY + a few px sat under it (depth test).
  THE PATCH on a tile board (`_deltaPatchBuild`, every raised / dug cell since 2026-10-05) lies max(0.6, ts × 0.008) px
  over the voxel top: the plates (+0.3), cursor / selected-tile brackets (+0.5), AoE (+0.6) and unit rings (+0.65 / +0.8)
  were all under it. A dry cell beside water wears a liquid-spread flow slab up to 1.3 levels high: its highlight lay at
  the bottom of the water. PR #172's wade line only covered waded FIELD cells (exploration rooms), not tile boards.
- Fix (three-renderer.js): `_deltaPatchTops` / `_liquidFlowTops` are filled by the code that lays those sheets;
  `_hlSkinTopY(x, y)` = the highest of them, the field wade sheet, and an open liquid tile's own surface. Everything that
  draws on a tile keeps `HL_SKIN_CLEAR` (0.6 px) above it: `_buildDrapeGeo` (move / attack / spell / AoE / action glow),
  `_buildCursorMesh` (hover + selected-tile brackets, which also get the field lift now), the underfoot ring, zone washes /
  danger cells / web overlays, and the unit's reticle + white tile (tile boards at build; fields in `_fieldRingsTick`).

## IMITATION REPORT FIXES (2026-10-08)
mondo's 5-match imitation run (248 decisions, 26% agreement) moved 14 weights; they are the shipped defaults now
(battle.js AI_WEIGHT_DEFAULTS + ai.js AI_TUNE mirrors, `prev` = gen-40). Analysis: project file
ai-training/AI_IMITATION_ANALYSIS_20261008.md. Code changes from the evidence:
- ai.js scoreTowerAttack: the flat "window" bonuses (enemies dead / respawning / tower_push / Cube clear) are scaled
  in the Arena by `_cubeWindowShare` (hits to wipe the standing enemies ÷ hits to drop the Cube, 0.25..1) and by the
  new trainable `cubeWindowBonus_v1`. The CPU wanted the Cube by up to 1,170 while the human finished the team and won.
- ai.js `_mpUnlockValue`: the Mana Potion's "casts it unlocks" value, now also credited per ally to manaRestoreAll
  (Free Energy). New trainable `potionValue_v1` × Healing/Mana Potion scores.
- Imitation scoring (ai.js aiScoreMargin): a human move off the CPU's list earns the CPU's intent value for its
  share of the CPU tile's progress (`_intentCreditAt`); human Cube hits match attack_tower; item use (battle.js
  doItem), Inspect (doInspect) and Channel (ui.js channelNexus) are observed; _candDesc names items and the Cube.
- Pulse Lattice's TOTAL DMG counter (top left, rolls like a slot machine): the self-cast hero shot (_playSelfCastHeroShot) wore
  the heavy chrome only for heals, and _actionCamTallyDamage only feeds a heavy shot. A self-cast that deals damage (the
  lattice, self-origin novae) now wears the heavy chrome, so its hits roll into the counter.

## VISION + BROKEN (2026-10-09, mondo: "implement a vision stat into the game, replacing awareness")
- **AWR is gone.** Every race has `vision` (tiles, 2-6, data.js RACE_BASE_STATS) and its own `crt` (crit percent).
  Conversion from the old AWR: vision = 6/5/4/3/2 at AWR ≥162/127/90/50/else (24-25 races per band); crt =
  round(8 + min(18, awr/7)), capped 30, so no crit odds moved. critChanceFromStats(crt) = crt/100.
  Gear/passive statBonus `awr` became `vision` (Binoculars +2 VISION +4 CRT, Telescope +2, the rest +1);
  sandstorm −5 vision, zodiac sky key `vision`, terrain preference +1 vision. Grade bands: vision 6/5/4/3, crt 24/20/16/12.
- **The rule (data.js VISION_RULES, editable in the Data Panel):** a unit sees a tile when it is within its vision
  (Manhattan) AND line of sight is clear (isVisionBlockedByTerrain). A team sees what any of its living units, wards,
  tower, flares or open-door twins see (map.js teamSeesTile). Attacks, spells, previews, highlights, the action menu,
  move+cast probes (TargetQuery relocates the unit, so sight is from the probe tile) and the CPU all gate on
  isInVision — fog of war ON or OFF, human or CPU (visionGatesTargeting). The caster's own LOS is still needed
  unless the spell is LOS-free (`ignoresLineOfSight`, delayed, teleports, sky grabs); LOS-free spells still need the
  TEAM to see the target (losFreeNeedVision). Heal/buff/self kinds (SPELL_KIND_META fogExempt) are exempt.
  `VISION_RULES.enabled = false` restores the old LOS-only, fog-gated rule.
- **Fog default:** state.fogOfWar stays ON (online enforces it); the fog GRID visual stays OFF. Fog now shows the
  range-limited sight. With fog off, enemies are drawn but only targetable when the team sees them.
- **Blind** = vision 1, half its basic attacks miss, no shared sight (`visionSet: 1, noSharedVision`). Range is
  untouched. **Jammed** = no shared sight (`noSharedVision`) + no Scanner/Scan Pulse.
- **The solo sight (2026-10-18, mondo: "if i am blind then i shouldnt have team vision ... i wouldnt have been able
  to click on that unit in the first place"):** map.js `fogSoloUnit(player)` = the team's acting unit (blitz active,
  else the selected one on its turn) when it is Blind / Jammed; computeVisibleTiles then returns ONLY that unit's own
  sight (plus the enemy-smoke cut), so the fog, the drawn enemies and the clickable tiles match isInVision.
  state.js computeVisibleTilesCached / computeFogDistancesCached keys carry the solo id.
  (PR #300 briefly let Blind keep team sight; mondo rejected that, reverted here.)
- **Move + Attack sight:** hud.js `_computeEnemyActions` → findMoveIntoRange(…, needSight) probes isInVision FROM
  the landing tile (unit relocated + restored), so the quick menu never offers a MOVE→ATK the swing then refuses.
  battle.js `outOfSightMessage`: a Blind / Jammed unit is told it is on its own eyes. Keen sense: vision ≥ 4 (keenSenseVision) senses cloaked/smoke-hidden enemies at 2 tiles.
- **Broken / Break** (STATUS_DEFS.broken, 💔 BRK): getUnitPassives answers [] and unitHasGear false while it lasts
  (every hook, immunity, aura off); canFly false unless Levitating (a status). battle.js breakUnitPassives strips the
  flat stats the passives folded in at build (`unit._passiveStatBonus` → `unit._brokenStrip`) and drops an airborne
  passive flyer with forceGroundUnit (forced fall damage); restoreUnitPassives hands them back on expiry, and the
  respawn wipes + _applyRoundStartPassives reconcile a strip whose status vanished without onRemove.
  On: Crash Loop (computerhacking), Needle Work (blackmagic), Sucker Punch (trickery), Demonic Claw
  (demonicabilities), Divine Smite (angelic), 1 round each.
- **AI:** isConcealed asks isInVision for the actor (team sight; Blind/Jammed = own eyes), buildVision's attack
  targets too; a per-team last-seen memory (ai.js `_aiLastSeen`, never on state) adds a `hunt_last_seen` goal when
  nothing is in sight. New trainable weights (no schema bump): lastSeenHunt_v1, breakValue_v1 (default 1).
- **Race editor:** VISION (clamped 2-6) and CRT (0-100) are editable stats (RACE_STAT_RANGE, clamped in
  EWRaceMods.setRace); both are flat across levels.

## THE RANGE FIT (2026-10-14, Move / Jump / spell-aim camera)
mondo: "the camera still zooms out to much when i select the move button. It doesnt need to zoom out to view the whole
damn map. Zooming out just enough to see the movement range or spell range of the character or spell is enough."
- Cause: `_tilePickFitZoom(reach + 1.5)` fitted a square of reach+1.5 tiles on the TIGHTEST screen axis round the unit.
  At the 45° board yaw a Manhattan range is a screen square only (reach+1)/√2 tall, and the screen is 16:9, so the frame
  held ~2-3× the range's area (a 12×12 arena whole for move 3+). It also kept any WIDER current view
  (`Math.min(camera.zoom, fit)`), so an overview stayed an overview.
- Now battle.js `_tilePickFrame(unit, tiles)` projects every lit tile's corners (`_tilePickTiles`: getMoveTiles /
  getJumpTiles / getSpellRangeTiles, a radius-2 diamond for Build) through the destination pose (TILE_PICK_TILT, target
  yaw, real FOV + aspect), centres the focal on the set, and solves the eye distance exactly. Margins
  TILE_PICK_MARGIN_H 0.80 / _V 0.86, floor ±TILE_PICK_MIN_HALF (3) tiles. It zooms in OR out to that fit. No 3D lens →
  the old square fit. Viewer-local camera, nothing relayed.
- Same 12×12 / 1080p maths: move 3 at the centre 11.7 → 8.4 tiles of eye distance (about half the area); a corner unit
  frames its clipped range, not the void past the edge.

## THE MENU CAMERA (2026-10-14, between-action target framing)
mondo: on his turn, clicking an enemy must frame his unit and that enemy with cinematic framing; in a target list, each
row the cursor lands on reframes the caster + that target, one continuous camera move (Persona 5's menu + camera).
- battle.js `_menuTargetShot` (called from `_tpsTargetShot`, which every between-action pick already used: board click
  on a unit, quick menu open, attack/spell/item target lists, Tab cycling, row confirm). 3D only; 2D keeps the old
  midpoint pan.
- Pose (`_menuShotPose` / `_menuCamSolve`): board rig (no TPS pivot), camera behind the caster swung 36° off the
  caster→target line (56° when adjacent), pitch 66 at melee down to 50 far. Both real bodies (feet to HP bar, flight
  height included) fitted on the true perspective lens, centred right of / above screen centre (menu is bottom-left).
  Two sides × three pitches are tried; terrain-blocked lines of sight lose, then the nearest yaw / same side as the
  last target wins. Tunables: the MENU_CAM_* consts.
- `camera._menuShot = { home, key, side }`: home = resting tilt/yaw + the zoom it left. camera.moveTo without
  `_menuShot` leaves the shot and fills unnamed tilt/yaw/zoom from home (cancel, basic attack pan, next turn, Move's
  range fit — `_tilePickFrame` solves for the home yaw). `_captureCineReturnView` and `camera.save()` take home, so a
  spell's return lands on the tactical view. A hand orbit (snap with tilt/yaw) drops it.
- hud.js: target blades carry `camTarget`; HorologeMenu frames the cursor row (90 ms debounce) only once the PLAYER
  moved the cursor (the engine already framed the default row; aim lists keep the range fit until a row is hovered),
  and calls `_ewMenuCamHome` when the menu leaves every target view with no camera move of its own.
- WHEN it moves, per input (mondo 2026-10-14: mouse+keyboard, controller and touch; some rows need a confirm, some act
  at once): ↑/↓, wheel and D-pad cursor steps frame at once; a MOUSE frames only a row it rests on (MENU_CAM_HOVER_MS
  320, hud.js) so sweeping to CONFIRM never swings it; touch's emulated hover is ignored (window._ewLastPointer); the
  pick (click/tap/ENTER/A = the ✓ step before confirm, or a board click on a unit) frames at once in the engine.
  Immediate rows (finisher) frame on the cursor before the click. Board hover never moves the camera.
- Toggle: Settings → Controls → Camera "Target Camera: ON/OFF" (localStorage ew_menu_cam = 'off'); off = the old
  midpoint pan; switching it off mid-shot returns home (_ewMenuCamHome(true)).
- Local only (menu browsing is never relayed). Only syntax-checked plus a node check of the fit maths.

## THE CLEAR FRAME (2026-10-20, the camera frames beside the menus)
mondo: "a lot of times the action menu is open with another sub menu, which takes up like 1 third of the left side of
the screen. so how the camera moves with the menu, make sure it is framed to include what is meant to be seen in the
right half to two thirds of the screen".
- battle.js `_menuFreeArea()` measures what the command menus cover RIGHT NOW (`.hrlg-rig` side card, every
  `.hrlg-panel` of the cascade and its children/rows, the turn-icon peek; whichever side the UI Maker puts them on; a
  panel wider than 60% of the screen counts as a top/bottom band) plus the HUD strips (scoreboard/match line on top,
  the prompt bar + description bar below) → `{ cx, cy, hw, hh, menu }` in NDC (cached 120 ms). Never narrower than
  42% of the screen (CLEAR_FRAME_MIN_HW).
- `window._ewMenuSlide()` (read by ThreeCamera.sync every frame) = that frame while a menu is up; held through an action
  a pick started while the board rig keeps the camera (and for 450 ms of menu hand-over), else 0. three-camera.js
  sync eases it (MENU_SLIDE_EASE 0.16 s) and TRANSLATES the board rig's eye + aim sideways/up by cx·D·tanH, cy·D·tanV
  (D = eye→aim distance): the view direction never changes, the focal lands in the middle of the free part. Board rig
  only (TPS/cine rigs untouched). So every move that centres something with a menu up (turn start, cancel, Move/spell
  range fit, two-shot) lands it beside the menu; orbit still turns round it; picking uses the real camera, unchanged.
- Fits solve for it: `_menuCamSolve(…, fa)` projects with the slide (+ fa.cx·dist/depth) and centres the pair on
  (fa.cx, fa.cy) with margins MENU_CAM_MARGIN_H 0.74 × hw / _V 0.70 × hh (old SHIFT_H/SHIFT_V consts gone);
  `_tilePickFrame(unit, tiles, fa)` uses the exact |r·right − cx·along·tanH| ≤ mH·hw·depth·tanH bound (margins 0.86 /
  0.90 of the free frame).
- `camera._clearFit = { area, fit() }`: set after the two-shot / range fit moves; any other moveTo or snap drops it.
  When the cover under it changes (the quick list / armed-spell panel renders AFTER the click that framed it) and holds
  140 ms, `_clearFrameRefit` solves the same frame again (`_menuTargetShot(u, t, true)` / `_tilePickArmRefit`).
- THE BODY FOOTPRINT: three-renderer.js `getUnitFootprint(uid, out)` = the drawn model box's 4 corners (fit scale, facing)
  as world offsets from the feet (`inner._ew_fitHalf`, set at model attach, rides the cached rig). `_menuCamBody` adds
  them (`fp`) so a long body (the Sedan) is fitted whole instead of a ±0.38-tile column.
- Checked on screen (1440×900, Football Stadium, Sedan vs CPU): menu alone, Abilities open, Attack target list, a far
  target with Abilities open, Move range, enemy quick menu with its info card. The sandbox renders ~1 fps: let the
  camera settle ~30 s before reading a frame.
- THE SUB MENU RULE (2026-10-21, mondo: "i asked you to frame the camera a little more to the right, but i think you
  overdid it too much. Please fix. And remember it only needs this different framing if a sub menu is open from the
  action menu"). `_menuFreeArea` returns the shifted frame only while a panel past the root is up in the real rig
  (`.hrlg-rig:not(.hrlg-peek) .hrlg-panels > .hrlg-panel:not(.root)`: Abilities, Attack's target list, a board click's
  quick list, ...). The action menu alone returns `_CLEAR_ROOT` (cx 0, hw 1, menu false, cmd true): no slide, and the fits
  use the plain pre-CLEAR-FRAME numbers again (two-shot MENU_CAM_SHIFT_H/V 0.14/0.08 + MENU_CAM_PLAIN_H/V 0.58/0.56; range
  fit TILE_PICK_PLAIN_H/V 0.80/0.86). `_ewMenuSlide` drops the slide at once when a sub menu closes back to the action
  menu (not mid-action) and refits a fitted frame for it. With a sub menu up the frame slides only CLEAR_FRAME_SHIFT
  (0.55) of the way to the free part's middle, keeping its size (Football Stadium 1440x900, Abilities open: cx 0.42 →
  0.23 NDC, the unit ~62% across instead of ~71%). Too far / not far enough: tune CLEAR_FRAME_SHIFT.
- THE LOW PANEL (2026-11-05, mondo, Training Room, a quick-menu Meteor's CONFIRM: caster, target and AOE "all shifted
  over to the right ... This sub menu is no where as big as the other ones"). `_menuFreeArea` only ever cut a strip BESIDE
  the menus, and counted the faded backdrop list (`.hrlg-panel.bg`, the Abilities list behind CONFIRM) as cover, so the
  small CONFIRM / BACK / CANCEL step slid the frame 0.31 NDC right. Now it also measures the band ABOVE the side menus
  that are not a faded backdrop (`lowTop`); when that band is >= CLEAR_LOW_PANEL_MIN_H (0.45) of the screen tall and
  bigger than the side strip, it is the free part: full width (cx 0, l -1, r 1), raised over the panel (cy capped at
  CLEAR_LOW_PANEL_MAX_CY 0.3). Tall panels (Abilities, attack list, quick lists) keep the side strip. Seen in a real
  browser: /mnt/project-files/menu-camera/confirm_panel_before_after.jpg. The confirm zoom and the cast-time centring
  were split to their own threads the same day.
- THE NEAR FRAME (2026-11-05, mondo, Hell arena: a tile's quick menu put "my character and tile ... far far too much over
  to the right"; his hand-framed shot had the unit + the clicked thing just clear of the menu). The CLEAR_FRAME_SHIFT slide
  was fixed whatever was on screen, so a sub menu with no fit of its own (board-click quick list, Abilities) pushed the
  unit to ~2/3 across. Now `_ewMenuSlide` returns `_clearSubjectSlide(fa)` unless a fit owns the frame
  (`camera._clearFit` / `camera._menuShot`, which keep the old `fa.cx` they were solved for): the SMALLEST slide that
  puts the selected unit + the clicked thing (`state._enemyActionTargetId` or `state._tileActionTarget`) CLEAR_POI_MARGIN
  (0.06 NDC) clear of the menu edge (`fa.l` / `fa.r`, new on the free area with `fa.mid`), 0 when already clear, the free
  middle when they can't sit side by side; capped 0..fa.mid. Solved on the camera's DESTINATION pose (`_tx/_ty/_tz/_tt/
  _tyaw`), latched per (cover, `camera._moveGen` bumped in moveTo, bodies) and held through hand pans/orbits. The menu
  two-shot's aim (`_menuCamSolve`) also stops at the menu edge + MENU_CAM_CLEAR (0.04) for a pair narrower than the free
  part (never past the old fa.cx). Browser: Football Stadium 1280x720, tile quick menu: unit 814 px → 735 px with the menu
  edge at 656 (sheet /mnt/project-files/menu-camera/near_frame_before_after.jpg). Enemy two-shot not clicked (no enemy on
  screen at turn start). Too close / far from the menu: tune CLEAR_POI_MARGIN.

- THE CENTRED CAST (2026-11-05, mondo, Wizard's Meteor on a Chess Piece in the Training Room: "the framing stays right for
  the spell animation, that is completely unacceptable. All of the menus and submenus and horologe are hidden for the spell
  animation, so there is no reason for the subjects on screen to ever not be centered"). `_ewMenuSlide` used to HOLD the
  confirm state's slide (cx ~0.37-0.40, cy ~0.13 NDC) through the action a pick started. Now, while a menu is up,
  `_castSubjLatch` keeps what it aims at (selected unit, `_enemyActionTargetId`, `_tileActionTarget` / `pendingTarget`, the
  aoe spell's `aoeRadius`); once the menus hide and `_actionExecuting` is on (`_castCentred`, no cine shot, no TPS),
  `_castCentreSlide` returns the slide that puts the middle of the box of caster + target + blast corner tiles + every unit
  the tactical frame guard lists as hit on the middle of the screen, both axes (bisected per axis on the destination pose;
  can go negative, so the root menu's plain two-shot shift is undone too). Hand pan / orbit mid-action holds the view. The
  root action menu still up mid-action keeps the old hold. Viewer-local; the guest's `_actionExecuting` is local (skip
  list), so its slide drops to 0 and the relayed midpoint pan centres it. Applies to basic attacks from the menu too.

## THE CLICK FACE + THE ATTACK HOLD (2026-10-18)
mondo: "whenever i click on an enemy or a unit, my unit should turn to face them. if all i do is basic attack them ...
the camera should sort of stay the way it already is ... and just show that view of the unit attacking the target,
maybe tracking their movement if they have to jump forward to attack them."
- THE CLICK FACE: battle.js `_faceTargetPick` (top of `_tpsTargetShot`, so every between-action UNIT pick: board click,
  quick menu open, attack/spell/item lists, Tab cycling, the list cursor) → `doFaceUnit(unit, targetId)`, which sets the
  REAL `unit.facing` (arc math reads it; the renderer turns the body at UNIT_TURN_RATE). Local hand-played unit only,
  its own turn, not mid-action; a hidden/fogged enemy is never faced; tile and self picks turn nobody. Side effect by
  design: clicking a unit is now a free way to choose facing before ending the turn.
  Online: online.js wraps `doFaceUnit` (engine action 'doFaceUnit' + targetId); the guest turns its copy at once and
  emits only when the facing changed, the host applies + syncs.
- THE ATTACK HOLD: doAttack passes `menuHold: true`; playOffensiveActionCamera's tactical branch calls
  `_menuAttackHold` first: the viewer's own non-auto attacker keeps (same pair = no move) or gets the menu two-shot
  instead of the midpoint pan (which used to drop the shot back to the tactical view). online.js relays `menuHold`;
  each side decides for its own viewer, so each player gets it for their own swings. `camera._menuShot.pose` +
  `camera._menuAtk {unitId, targetId, until}`.
- The leap: `animateStrikeLeap` (host + guest replay) → `_menuAttackTrackLeap`: for a leap of 2+ tiles the shot keeps
  its yaw/tilt and re-fits the frame with the attacker at its landing spot over leapMs, back to the pose over returnMs
  (moves shield boardCameraResetTimer). The post-action `_softResetCameraToUnit` (PR #278 timing untouched) returned
  the tactical view until THE PUSH-IN below.
- THE PUSH-IN (same day, mondo: "basic attack camera still spins around from the view that shows when i have a target
  selected. i specificaly said its supposed to stay the same, just with a slight zoom in or push in as my unit
  attacks"). Browser repro: the two-shot held through the swing, then the soft reset's moveTo (no `_menuShot`) restored
  the menu home = tilt 65→40, yaw 349→45, the spin. Now `_menuAttackPush` creeps the held pose in ×MENU_ATK_PUSH (1.12)
  over the wind-up to the hit (same angle), and softResetToUnit → `_menuAttackSettle` eases back to the pose and KEEPS
  the two-shot while the pair stands (attacker on the solved tile, target alive and unmoved; a kill / displacement /
  new turn falls through to the normal return). The view goes tactical when the menu leaves its target views
  (`_ewMenuCamHome`), a Move pans, or the next turn's activation pan. Guest: the push's own timer eases it back out
  (no soft reset there). The Cube swing uses the same push + settle.

## THE CUBE CAMERA + THE REST ZOOM (2026-10-18)
mondo: "the camera zooms out really unecessarily far after i attack the cube, please fix. if anything else makes the
camera zoom out that far or anywhere close, please fix that too".
- Cause (not PR #287): doAttack's Cube branch moved/snapped with `zoom: getCloseZoom()`, and getCloseZoom = the
  whole-board overview (`_getBattleZoom`); `snap()` applies zoom directly, so every Cube hit pulled all the way out.
- THE CUBE CAMERA: the branch names no zoom now. Your own LOCAL swing → `_menuAttackHoldTile` keeps the Target Camera
  two-shot of unit + Cube (`_menuCamBody` gives a tower tile 1.6 tiles of height), pushes in and stays on the pair
  after the settle (THE PUSH-IN); the CPU's / menu-camera-off swings pan attacker → Cube at the zoom on screen. Guest:
  `_ewMenuAtkPending` also holds for a Cube tile.
- THE REST ZOOM `getRestZoom()` = engaged hand zoom, else the follow-cam zoom / getTurnFramingZoom (the medium framing
  your turn opens on). It replaces the getDefaultZoom (overview) fallback in camera.reset(), the soft-reset no-saved
  branch, the Target Camera home, the three spell-shot → next-turn returns (sim / CPU / remote, `_applyZoom`) and the
  CPU / remote activation zoom. The end-of-round board read (`eorFocusCamera` overview) zooms to getEorFocusZoom, not
  getFullMapZoom×0.92 / the 20-row floor. getDefaultZoom stays the yardstick for the engaged test and multipliers;
  the match-start reveal and hand zoom-out are untouched.

## THE JUMP FOLLOW (2026-10-14, camera rides your own jumps)
mondo: "bug where the camera doesnt follow my unit when i jump to a tile".
- Cause: battle.js `doJump` skipped the follow pan for the LOCAL player's jumps on purpose ("parity with walking": the
  old 400 ms pan on teal Move-overlay tiles read as a lurch). Only AI / replayed remote jumps panned, so your own jump
  left the camera parked on the takeoff tile while the unit leapt to the edge of the frame or out of it.
- Now every jump pans (`animateBoardCameraPath`) from takeoff to landing over the arc's own 480 ms, ease in/out, so the
  camera travels with the body. Pan only: zoom/tilt/yaw stay (no `_allowZoomChange`), so the Jump range fit, the
  player's zoom and the Target Camera's home view (moveTo restores it) are kept. AI + remote jumps keep the fog gate
  (`_shouldCameraFollowUnit` + `_isTileVisibleToViewer`). Online guests already follow via the `jump-anim` relay
  (online.js `focusBoardCameraOnTiles`). Walking is unchanged (still no pan for your own walk).

### THE CUBE SWING (2026-10-14, mondo)
- mondo: attack-heavy units had the edge on the Cube since only basic attacks hurt it. A Cube strike now rolls off the
  HIGHER of ATK and M.ATK (battle.js `getCubeAttackDamage`, which feeds doAttack, the forecast, the HUD and the AI read).
  Spells still can't touch the Cube; no heals, no statuses (no PvE). At L100: avg hit 121 → 177; casters went 38 → ~230.
- Paired with Cube HP 2400 → 3600 (map.js `TOWER_MAX_HP`) so time-to-kill stays ~20 average hits; bruisers 10 → ~15.
- Same day, THE CUBE ARMOUR (mondo: "it's still really easy to have some buffs or passives that raise your attack
  stat"): Cube DEF 15 → 100 and new M.DEF 100 (map.js TOWER_DEF / TOWER_MDEF, `mdef` on every tower object). An ATK
  swing loses DEF, an M.ATK swing loses M.DEF. The basic-attack floor applies (35% of the swing, min BASIC_FLOOR_MIN)
  so weak hitters chip 25 instead of 1. At L100: avg hit 177 → ~96, ~38 average hits to kill 3600 HP.

## MAP-WIDE WEATHER (2026-10-15, mondo: "fractal rain and blood rain and drought and maybe even thunderstorm should be over the whole map")
- WEATHER_REGISTRY rows with `global: true`: bloodRain, drought, tesseractStorm (the "fractal rain"), thunderstorm. A
  weather object made from one also carries `global: true` (spawnWeather, summonWeather cast, MD floor roll).
- Plain global weather: `w.tiles` = every board tile (state.js `allWeatherBoardTiles`), never drifts, no direction.
  Tile checks go through state.js `weatherOnTile(w,x,y)` (fast path, no tile walk); `weatherRainsOnTile` = where the
  rain falls (whole board for any global). Both on window for battle.js / renderer.
- Thunderstorm stays a homing storm: `w.tiles` is still its single hunting eye (lightning + -5 DEF there), but its
  rain soaks every grounded unit each turn (applyWeatherTurnEffects homing branch) and counts as rain for
  `_unitInRain` / seeds everywhere.
- Visuals: no board-sized tile tint for a global footprint (one mesh per tile; skipped in three-renderer
  _syncWeatherOverlays + ui.js outlines). Rain zones flagged `global` rain over the whole board with a 90-drop budget
  (50 on EW_PERF_LOW; three-vfx `_rainDropCap`). Global thunderstorm idle bolts land anywhere on the board. Drought
  turns the existing ambient dust motes amber and thick (three-vfx `_ambDrought`). Sky grade already map-wide.
- Summon targeting preview for a global weather is just the picked tile (ui.js summonWeather area).

## SOLAR FLARE + EARTHQUAKE ARE MAP-WIDE (2026-12-23, mondo: "make sure solar flare and earthquake affect the whole map, i dont like how solar flare is just a little zone of tiles")
- state.js WEATHER_REGISTRY `solarFlare` and `earthquake` got `global: true`. Solar Flare now runs the plain global path
  (every tile: Tech burn, Divine +8 ATK, heat thaw/melt/dry each round, Scorched ground seeded at random by its patch).
- Earthquake is the first INSTANT global weather. spawnWeather keeps the rolled 6-9 tile patch as `epicentre`: the blow
  hits every grounded unit on the map (airborne, spirits, Shadow Realm, umbrella still skip), ice/crystal cracks board-wide,
  but the throw-back pushes only units in the epicentre, away from its centre (never the board's middle), and the camera
  frames the epicentre (`_lastWeatherSpawnTiles`). weatherTerrainOnForm seeds an instant global one's rocky ground at
  once, a patch's worth of random tiles (it has no rounds to seed in).
- No spell summons either weather; the pzSolarFlare SPELL (Superhero, 3x3 round the caster) is a different thing, unchanged.

## THE WEATHER A SPELL CALLS (2026-12-23, mondo: "a solar flare spell should literally just summon a solar flare, same for the other weather spells"; he picked Solar Flare, Quake, Tornado)
- A spell row with `summonsWeather: '<weather key>'` lands its own hit, then battle.js finishAction calls
  `_summonWeatherFromSpell(unit, spell, x, y, key, true)`: the one door every cast weather uses (the `summonWeather` kind too).
  A rider's weather runs the weather's own rounds (`def.duration`), plays no extra spell look, renews one already up.
- Rows: pzSolarFlare -> solarFlare (map-wide), raceQuake -> earthquake (epicentre round the caster), raceTornado -> tornado
  (its eye on the target). Blizzard Present + Hurricane Party stay plain attacks (his pick).
- An INSTANT weather cast (`_castInstantWeather`): state.js `strikeInstantWeather` (shared with spawnWeather) picks the hits,
  the throw-back (only the caster's ENEMIES on the epicentre, `ownerPlayer`), cracks the ground; battle.js `_landQuake` lands it
  at once (kills count for the caster). The cast quake hits BOTH teams, the caster too, as weather does (he was told).
- `_landQuake` is also the natural quake's blow; a fast/headless fight now takes it too (it used to drop it with the visuals).
- `playQuakeShake` (shake + rumble) is relayed by online.js (`quake-shake-fx`) so the guest feels both quakes.
- Probe: a copy of playtest_casts.js that dumps `state.logEntries` + `activeWeather` after the casts.

## BLOOD RAIN IS RED (2026-10-21, mondo: "can we make blood rain red")
- The drops were 1.2 units wide (under a pixel at the battle zoom) in a dark 200,40,50 at 0.45-0.9 alpha, so the rain read
  as no colour. three-vfx.js `_RAIN_CFG.bloodRain` now 4.5 wide x 40-70 tall, `dropOpacity: 0.95` (new per-config key,
  default 0.7 for the other rains), splash chance 0.7 and 6-30 size; `rain-drop-blood` / `rain-splash-blood` gradients are
  full-strength red. Drop budget unchanged (90 map-wide, 50 on EW_PERF_LOW). Rain is renderer-local: the guest builds it
  from the synced `state.activeWeather`, nothing to relay.

## THE ELEMENT TERRAINS + THE BLOOD POOL + 3-ROUND TERRAIN (2026-10-21, mondo: Divinity OS2-style "correlate at least one terrain to each element ... casting the spell on to a tile that has the terrain should do bonus damage" + "make all terrain changes last 3 rounds, similar to status effects" + "Tornado leaving grass tiles doesnt sound right")
- Proposal doc https://claude.ai/artifact/1d1VuhoZ1wWNgtqc7brW1x; mondo said "go" on the recommended options.
- THE BONUS: data.js `ELEMENT_TERRAINS` (element → terrains, + `flow` liquid family, fire `burning`, wind `air`) and
  `ELEMENT_TERRAIN_MULT` 1.25. battle.js `elementTerrainBonus(el, caster, target, o)` → {mult, who, label}: caster's tile
  first, else the hit tile (opts.struckAt). One bonus even when both stand on it. Applied in `_hitDamageMath` right after
  the ZODIAC SURGE (so it rides `_offMult` under the ×3 cap; live hit + every forecast share it). Spells only:
  `opts.spellElement` set, not `basicAttack`, not `dot`, not `noTerrainBonus` (the terrain reactions' follow-up hits pass
  it). Airborne units are off the ground; wind counts them as on its terrain ('Air'). Live pop "🜃 ON <LABEL> ×1.25"
  + one log line per cast (keyed by `_protectActionSeq`). ai.js estDamage mirrors it from `opts.fromX/fromY`.
- NO SELF-COMBO: doSpell opens map.js `beginCastTerrainWatch()` (after canUnitAct) and finishAction closes it; state.js
  `_detonateDelayedSpell` wraps each detonation. While open, `_noteTerrainChange` records each cell's pre-cast terrain
  (`castPreTerrainAt`) and igniteTile records whether it burned before (`castPreBurningAt`); a LIVE hit reads those, so
  terrain/fire the resolving cast made never counts. Forecasts read the current board.
- THE BLOOD POOL: TERRAIN_RULES.blood (move 1, no other effect), its own liquid family in map.js `liquidFamilyOf` /
  `_LIQUID_SPREADS` (flows like water), three-renderer `_LIQUID_STYLES.blood` (water textures tinted 0x8a0c14) + the flow
  / runoff / drift / entropy-palette tables, sprites.js uses water.png. Blood Rain's `seedTerrain` is 'blood'. Only source.
- THE TIMERS: map.js `state.terrainTimers[k] = {n, t, z, o, oz, p, d, m}` written by `_noteTerrainChange` from
  setTerrainAt (the one paint path) once battle.js startMatch sets `state._terrainClock` (and resets `paintedFrom`, so the
  board as the fight starts = the map's own ground, permanent). n = TERRAIN_CHANGE_ROUNDS (3). battle.js
  `tickTerrainTimers()` runs in processEndOfRoundZonesAndSeeds after `_tickTimedTerrain`: n-1 per round end, at 0
  `revertTerrainTimer` puts back `o` (the map's own terrain; lifts stacked liquid, drops the spring, undoes a terrainCreate
  deform `d`, a Snow Fort's `m` melts into its puddle which then gets its own 3). Same terrain painted again on a clocked
  cell → `refreshTerrainTimer` (n back to 3): terrainCreate `_paintTile`, `_paintTimedTerrain`, every leaveTerrain site,
  the dash trail, weather seeding. A change of a clocked cell into something else (lava+water=stone) restarts the 3 with
  the new terrain, and the end still goes to the map's own ground. Craters (aoe deforms) stay. Burning keeps its own fire
  countdown; the scorched ground it leaves then gets 3. hud.js tile menu shows "⏳n". Plain state: syncs to the guest.
- THE WEATHER RULES (state.js, calls flagged to mondo): Tornado leaves nothing; Earthquake rocky ground (rocks_1, was
  mountain; quarter-board cap kept); Solar Flare scorched (was desert); Sandstorm desert (new); Blood Rain blood (never on
  water); the rain storms' water washes a blood pool away; Drought dries the fight's water, blood AND ice
  (`_evaporateTile`); Thunderstorm/Hurricane water, Blizzard ice, Drought desert unchanged. All of it on the 3-round clock.
- Probe: VS CPU Mount Shasta, painted 15 blood tiles round a unit → red pools, bonus 1.25 (caster), 3 ticks → grass_2.
  Screens /mnt/project-files/element-terrain/.

## THE RUNOFF IS THE GROUND (2026-10-27, mondo: "crystal guardian used a spell on me and it had the on dirt bonus but we were both definitely on water. the original terrain of the map in that spot was dirt though, so just make sure the on terrain bonuses are properly reading the current state of the map")
- Cause: a painted liquid is a spring; its overflow (map.js getLiquidFlowAt, 1 tile onto level ground, further downhill) is
  drawn as water but leaves the tile's terrain as the map's dirt / grass. battle.js `_elemTerrainLabelOf` checked the
  ground list first, so a unit in the runoff got earth's "ON DIRT PATH ×1.25" (and water's bonus too). Reproduced on the
  old build (VS CPU Mount Shasta, Crystal Guardian in a spring's runoff over dirt, Shardstorm: "draws on the dirt path
  underfoot"). Painted tiles themselves (setTerrainAt) already read their new terrain; the 3-round timers revert the real
  terrain, so they were never the cause.
- Fix: map.js `getSurfaceTerrainAt(x, y)` = the runoff's liquid on a dry tile it covers, else getTerrainAt. The element
  bonus reads it (only the liquid's element counts on runoff; a live hit still reads the runoff as it stood before the
  cast, castPreFlowAt), so the forecast, the live pop/log line and ai.js estDamage agree. Same read for the race passive
  rows terrainBonus / terrainRegen / terrainHitStatus, getTerrainPreferenceModifier (+ its HUD chip), and the CPU hazard
  penalty treats lava runoff as lava (the engine already burns it). Movement cost and the mild water/poison/oil runoff
  end-turn rules are unchanged.
- online.js: `terrainTimers` joined _REPLACE_WHOLESALE (a timer deleted host-side stayed on the guest, ⏳ forever).
- Proof (two-seat friendly, Mount Shasta TDM): guest Crystal Guardian on dirt R7 forecast 275 (dirt bonus); R8 in Blood
  Rain runoff over the same dirt forecast 201 = hit 201, no terrain line on host or guest. Screens
  /mnt/project-files/terrain-surface/.

## THE WEATHER'S TERRAIN (2026-10-15, mondo: "let's make the weather affect the terrain. I think it used to but then it was removed ... there was a lot of water on the map and then there was a drought. That drought should evaporate all that water")
- History: the old build (index.html era) had `seedTerrain` on WEATHER_REGISTRY rows + `seedTerrainAt` / `seedWeatherTerrain`;
  cut 2026-04-01 (commit ce37c0a vs 78b5c97). Restored in state.js: tornado grass, earthquake mountain, hurricane / blood
  rain / thunderstorm water, drought / solar flare desert (blizzard's `convertTerrain: 'ice'` was never cut). Old moments
  kept: static weather on forming ~30% of its tiles, a moving one on the tiles it leaves ~60% (drifting patch in
  driftWeather, a homing eye's swept tiles in processHomingWeather), every one on dissipating ~75% (tickWeather).
- Map-wide weathers have no tiles to leave: each round they seed `round(patch × 0.25)` random tiles and `round(patch × 0.5)`
  on dissipating (`weather.patch` = the rolled def.tiles count; summonWeather uses its rolled tiles).
- Liquid adaptation: weather water is a spring (`setTerrainSpringAt`), so it spreads like a spell's. Old priority kept
  (grass 0 < desert 1 < water 2 < deep 3 < mountain 4, only paints its own rank or lower), mountain cap 25% of the board.
  Never paints: lava/bogs/oil, chasm, void, ice, walls, bridges, nexus/home/tower bases, roofed cells, objects, monuments,
  field rock + fixed cells (`_weatherSeedOk`).
- NEW Drought `evaporates: true` (state.js `evaporateBattleWater`): on forming (`weatherTerrainOnForm`, also summonWeather
  + the MD floor roll) and every round it lasts, every water tile the FIGHT put down goes back to what it was. map.js
  `notePaintOrigin` records each cell's top block {t, z} the first time setTerrainAt / setBlockAt / removeBlockAt touches it
  (`state.paintedFrom`, cleared in initMap). Water whose origin was water (the map's own lakes and rivers, a melted natural
  pool) stays. Great Flood's stacked blocks above the origin level come off and grounded units on them settle (u.z).

## THE BLINK LANDING (2026-10-16, mondo: "im trying to use mirror blink and when i click on the tile i want to go to it tells me the target is no longer in my line of sight")
- Cause: the board lights a teleport's landing tiles on the flat Manhattan disc (ui.js `spell.kind === 'teleport'` highlight,
  doSpell's landing branch, the forecast), but the click gate (battle.js getSpellRangeTiles) and doSpell's generic cast gates
  measured a self blink's one click with 3D combatReach + the team-vision gate, so a lit tile up a slope (height gap > range)
  or one no teammate could see answered "Target is no longer in range or line of sight."
- Fix: battle.js `_teleportLandingPhase(spell)` (a self blink, or a pick-a-unit teleport once its unit is picked) and
  `getTeleportLandingReach(unit, spell)` (Manhattan ≤ effective range from the caster, LOS only for `needsLoS` rows such as
  Web Swing). getSpellRangeTiles returns that reach for the landing phase, and doSpell's `isTeleportPhase2` uses the same
  test, so the teleport branch alone judges the landing (range, needsLoS, free passable tile, onlyTerrain).

## THE ONE AIM RULE (2026-10-16, mondo: Dragon Slash greyed under Abilities as "No target", offered on the enemy's quick menu, then "Spell target is out of range" — "so is it out of range or not??")
- Cause: four copies of "can this spell reach that body". doSpell (3D combatReach to the click's body after the shared-column
  resolve, sight line, team vision), hasSpellTargetInRange / hasReachableTarget (the Abilities button: its own reach per kind,
  flat Manhattan for heals/buffs/revive), _getSpellValidTargets (the drum: its own corners + LOS + fog), and hud.js
  _computeEnemyActions (the enemy quick menu: measured the clicked body, then FELL BACK to getSpellRangeTiles, whose height for
  a tile is unitAt(x, y) = the column's ground body, so a flyer over a reachable body read "in range"). findSpellApproachTile
  probed with the lit tiles too. They disagreed on heights, shared columns, 2×2 bosses, sight lines and fog.
- Fix: battle.js `_spellAimTarget` (who in the column the click is for) + `_spellAimReach` (d, range verdict, sky grabs flat,
  `losBlocked()`, `directForDoors()`) are doSpell's own aim numbers now, and `spellAimProblem(unit, spell, x, y, z)` returns
  null or 'range' | 'los' | 'sight' | 'hidden' | 'above' with exactly doSpell's aim gates (self-cast → null, beams → the heading,
  blink landing → getTeleportLandingReach, doors / castFromDoors, telescope, Cryptid / Shadow Realm, the leap's flat range and
  above rule, Purify's flat range). `spellCastableOnUnit` = no aim problem + not cloaked + spellTargetUsableOn.
- Every menu asks it: hasSpellTargetInRange (enemy kinds, leap, heal/cleanse, buff/shield/transfer, revive, corpses), the drum,
  findSpellApproachTile (aimed at a body), the Simul plan check, hud.js enemy quick menu (generic, leap and dash rows; the
  greyed reason reads `spellAimProblemLabel`) and the tile quick menu. getSpellRangeTiles (the lit tiles) is unchanged.

## THE TURRET SIGHT LINE (2026-10-16)
mondo: "i raised a wall with rampart, and there was a turret on the other side, but it was still able to shoot me."
Cause: processTurretVolleys picked its target by flat steps only, never asking line of sight (nor did the renderer's
targeting laser or the real-time turret clock). Fix: battle.js `turretHasShotAt(turret, u)` (window too) = the spells'
terrain sight line, `isRangeBlockedByTerrain(turret → unit, target z)`. Asked by the end-of-round volley (turrets and
ranged summons), the real-time turret scan, and three-renderer.js `_updateTurretAim`, so the laser only paints a unit
the gun can actually hit; a walled-off unit is skipped and the turret takes the next one in range it can see.
- Fog click (2026-10-16, mondo: "im clicking on a tile it tells me i can teleport to but its not letting me move there ...
  its not even telling me an error"): clickTile's fog gate returned SILENTLY on any tile the team can't see unless a
  pick-a-unit teleport was mid-landing, and it looked the armed spell up in `spells` only (Mirror Blink is a race
  ability). Now it finds the spell in `_raceAbilities` too, lets every `_teleportLandingPhase` click through to doSpell,
  and an attack / spell / item click on a fogged tile logs "Out of sight — no one on your team can see that tile."
  Checked in a headless browser: P1 blinked onto a fogged lit tile and onto a seen one.

## FACTIONS REMOVED + CELESTIAL EVENTS BUFF THE MIDDLE NEXUS HOLDER (2026-10-17, mondo)
mondo: "get rid of factions ... celestial events ... should give a buff to whoever controls the middle nexus ...
It should reset control of the nexus whenever a new celestial event happens."
- Factions are gone everywhere: RACE_PROFILES/DEFAULT_IDENTITY `faction`, FACTION_BONUSES, the faction synergy
  (state.js Bulwark/Restoration/Fury: 2+ same-faction allies), unit.faction, codex/shop/party-builder filters and
  stamps, the cinematic label, the race editor FACTION field + filter + export key, the HQ pause chip. Faction
  accent colours became one accent (hud.js getUnitAccentColor = EW.space, party-builder PB_ACCENT = EW.time,
  codex _CODEX_ACCENT); the horologe second hand is always the quartz tick. The Spell Library column that was
  labelled FACTION was the spell TYPE all along (now TYPE).
- Celestial events (data.js SKY_EVENTS, frequency unchanged: from round 6, 15% per round end while none is up,
  2 rounds each): state.js getCelestialNexusKey (`earth`, or the non-spawn zone nearest the centre) +
  getSkyEventHolder; getSkyEventBonus is active for every unit of that zone's owner. checkNewSkyEvent resets the
  zone to nobody (ui.js resetCelestialNexus, nexus-fx kind `reset`, lockout check); a capture under an event adds
  the buff to the banner. Modes without a middle nexus (everything but Arena) get no buff.
- The buffs now do what they say (they used to multiply only the small flat bonus): Blood Moon adds 10% of ATK on
  physical hits (getEffectiveAttackBonus), Lunar Eclipse ×1.10 the whole physical soak (getEffectiveArmor),
  Black Sun +15% of every heal (getEffectiveHealBonus) and revive %.
- AI (ai.js): `arena_nexus_celestial` move goal (230) while an event is up and the middle isn't ours; channel
  score +90 there, never halved by the tower push. Nameplate event badge re-keys on the holder.
- Rev 2 (2026-10-17, mondo: "make the events last every 3 rounds ... +atk and m atk, +def and m def, and healing and
  health and mana regen ... the buff should last until you die or the next buff is claimed"): SKY_EVENT_DURATION 3.
  The buff is PER UNIT now: capturing the middle while an event is up = a claim (ui.js `claimCelestialBuff`): every
  unit's `skyBuff` is cleared, then each living unit of the claiming team gets `skyBuff = <event key>`. It stays
  after the event ends; cleared on death (map.js death timeout) and on respawn/revive (`resetUnitPowerState`).
  getSkyEventBonus reads unit.skyBuff only. Blood Moon +10% ATK and +10% M ATK (magic axis adds 10% of INT),
  Lunar Eclipse ×1.10 physical AND magic soak, Black Sun +15% healing plus `regenPct` 0.05 extra max HP and MP at
  each round end (processEndOfRoundRegen). Status bar shows the carrying team (`🌑 P1`); plate badges key per unit.
- Rev 3 (2026-10-17, mondo: "i played a whole game and didnt see a celestial event or have the nexus reset"): the
  15% roll from round 6 often gave no event in a whole match (0.85^n: ~32% none by round 12). Now a fixed timer:
  data.js SKY_EVENT_FIRST_ROUND 4, SKY_EVENT_EVERY 5, so events run rounds 4-6, 9-11, 14-16, 19-20; the event type is
  random but never the previous one (`state._lastSkyEventType`).

### Opportunity attacks follow height (2026-10-17, mondo: "opportunity attacks need to take height into account")
- battle.js `checkOpportunityAttack(unit, fromX, fromY, fromZ, fromStandH)`: an adjacent enemy only swings when its
  BASIC ATTACK could hit the mover on the tile it left: `combatDist` (height gap is its own axis) within
  `getEffectiveRange(enemy)`, and `isRangeBlockedByTerrain` clear (edge walls, a deck/roof slab between the two).
  So a melee unit (reach 2) still strikes across a 1-2 level step, but not from/to a 3+ level ledge, and a unit on a
  bridge deck can't hit one walking underneath beside it.
- The hit's high ground bonus / height soak / range falloff are judged at the tile it left
  (`applyDamageToUnit` opt `struckAt: {x, y, standH}`), not at the arrival tile. finishMoveAt reads the standing
  height before the move.
- Browser-checked on Pyramids of Giza: flat and 2-up both strike (2-up hit harder, high ground); 3-up, 4-up and
  deck-over-ground do not.

## THE TYPE BADGE RULE + THE PLANTED STING (2026-10-17)
mondo: "get rid of type badges on spells that dont require one ... the type only matters for damage and the type
matchup right?" Checked: a spell's `spellType` only reaches applyDamageToUnit (matchup ×1.30 / ×0.75, STAB, the press
refund, the WEAK/RESIST callouts); everywhere else it is a VFX tint (projectile / ring / beam / tether colour).
- data.js `spellTypeMatters(row)`: spellHasDamage, the always-rolling kinds (barrage / skyDrop / skyThrow / skySlam
  unless noDamage), seeds, turretDmg / blastDmg / door damage fields / healAdjacentDamage / dotDamage, summonDef.dmg,
  pullThroughHazards, Grapple. The TYPE chip shows only where it is true (hud.js `spellTypeShown`, party-builder.js
  `pbTypeShown`, map.js `_hqTypeShown`); the rows keep their spellType (VFX still reads it). 231 of 621 typed rows lose it.
- Typed now (they used the caster's own types, so the badge meant nothing): turret shots + summon bites (turret
  `spellType`, grid + realtime), placeTrap hits (trap `spellType`), deployObject blasts (`obj.spellType`, was hard 'tech').
- THE PLANTED STING: Poison / Leech Seed planted ON an enemy hits typed like the contact bomb (seedDamageOpts:
  source = planter, noAtkBonus, preScaled so the % of max HP is not level-rescaled, the row's type + element). Ticks and
  walk-on procs stay untyped. Forecast: `_forecastSpellInto` seed branch (only when an enemy stands on the tile).
- Browser-checked: Poison Seed 86 → 112 vs a weak type, 81 resisted with STAB; Leech 72 → 94; forecast = dealt.
  Place Bomb contact was already typed (276 super effective, forecast 276).

## THE PRESS FOR EVERY DAMAGING CAST (2026-10-17)
mondo: "i used infernal conscription on an enemy, it said it was super effective, but i didnt get my 2 ap refund."
Cause: doSpell armed the press collector only for the kinds in `_PRESS_SPELL_KINDS` (damage, multiHit, ricochet,
lifeDrain, tackle, line, linePush, splitBeam, aoe, barrage, cross, aoePull) plus damaging terrainCreate. Every damaging
kind added later (pull, dash, displacement, teleport, skyDrop, skyThrow, skySlam, leapStrike, steal, utility,
doorBreach, possess, pulseLattice, placeTrap on contact, damaging debuff rows) showed "It's super effective!" from
applyDamageToUnit but never refunded. Fix: the arm check also takes any `spellDealsDamage(spell)` row except
`delayed` (lands at round end). `_PRESS_SPELL_KINDS` itself is unchanged (it also decides which kinds end the turn).
The CPU's press value (ai.js PRESS_KINDS) was left as is.
- Slams don't judge the press (2026-10-17, mondo: "whenever a spell is super effective but its a displacement spell and
  the target is immovable it doesnt award the ap refund"): a body that can't travel slams into the wall / edge / a pin
  (resolveForcedSlide `_slideSlamDamage` and the bowling-pin crash). Those hits carry no spell type, so
  `_collectPressHit` judged them by the CASTER's own types; a target resisting those types (or a Protected pin) recorded
  a RESIST / MISS that vetoed the spell's own super effective press and drained an AP. They now pass `noPress: true`
  and the collector (and its three MISS pushes) skip them. A colossal target that never slides (dist 0) already
  refunded (browser-checked, Body Check on a colossal unit: +2 AP).

## DEF / M DEF DEBUFFS BITE (2026-10-17)
mondo: "every unit has def and m def stats. thats what the buffs affect ... huge bug". state.js getEffectiveArmor clamped the
extra pool (gear/passive armour + day/night + terrain + weather + DEF/MDEF stages + 5G) at 0 BEFORE folding the DEF / M DEF stat in,
so on nearly every unit a DEF / M DEF debuff stage, a 5G tower or a bad weather/terrain mod did nothing. Now the pool is signed and
only the final soak is clamped at 0 (a -1 DEF stage = -20 soak, mirroring a +1 ATK stage's +20 damage). The zodiac blessing's
DEF / M DEF share now scales the whole physical / magic soak (it scaled only that pool, 0 on most units). getEffectiveArmor(u,
'none') returns the signed pool so the stat cards show DEF + it (a debuff lowers the number); 'dot' and other types keep the old
clamp.

## THE JUMP STAT IN THE RACE EDITOR (2026-10-17)
mondo: "how is a unit's jump stat/range/height calculated? can i see it in the race editor along with the other stats?"
The race jump moved from battle.js (RACE_JUMP_OVERRIDE + RACE_NIMBLE_JUMP) into data.js `RACE_JUMP` (same values, one table)
+ `raceJumpStat(race, spd)`: the race's own row, else 1 below `JUMP_SPD_FROM` (90) SPD and 2 from it. battle.js
getUnitJumpStat = explicit unit.jump → raceJumpStat. Every race resolves exactly as before (checked headless, 0 diffs).
Note: on the 200-point SPD scale (2026-10-06) the SPD-90 line gives 44 races jump 2 from SPD alone (78 of 124 jump 2).
Race editor: JUMP column on RACES (dim = from SPD), a JUMP select in the inspector ("from SPD (n)" or 1-5) with "hops up n
· leaps max(2,n) tiles", and the derived line. EWRaceMods field `jump` (number, or null = drop the row) → RACE_JUMP; the
export instructions + summary carry it. The climb design (not built) is /mnt/project-files/design/CLIMB_MECHANIC_DESIGN.md.

## THE ELEMENT SHARE (2026-10-17, mondo: elemental spells split their damage)
- A combat-element spell (fire/ice/lightning/water/poison/earth; + 7 more in round 2 below) splits: `(1 − elemShare) × type matchup + elemShare ×
  element affinity` (weak ×1.5 / resist ×0.5 / immune 0 / absorb heals that part after the blow). STAB and every other
  bonus ride the whole hit, same ×3 cap. `elemShare` per spell row (Spell Library "Element share"), default 0.5
  (data.js `ELEM_SHARE_DEFAULT`). Source-less hits (ticks, hazards, weather, planted seed stings) stay all element.
- Press: the TYPE decides (a super effective type presses even when the element is resisted); the element presses only on
  a neutral type; immune / absorb never press — `PRESS_OUTCOME.NULL` vetoes a cast's press without the AP drain; a
  resisted type with an element weakness = no refund, no drain (data.js `elemPressVerdict`).
- Entropy: `ENTROPY_PTS.elemWeak` (4) per enemy the element part hit on a weakness, press or not (filed on the press
  collector in applyDamageToUnit, paid in `_consumePressCollector`).
- Mirrors: `forecastHitOnUnit` (heal = absorbed part), ai.js `estDamage` + `pressEV`, ui.js `_estimateSpellDamage` +
  badges (`_elemPressesOn` decides the green !), hud.js target rows + enemy quick menu. Resolvers thread `elemShare`
  (`_spellElemShare(spell)`); bombs and delayed spells carry it in their records.
- Round 2 (mondo's answers, same day): (1) no type chart on the element part, (2) no extra drain for immune/absorb —
  both as built. (3) **Damage-scaled share**: a row without `elemShare` gets `spellElemShareAuto` — 30% element at
  power ≤ 80, 70% at ≥ 160, linear between (data.js `ELEM_SHARE_BAND`; power = dmg, else summed hitDamages, dashDamage,
  turretDmg, dotDamage; no power number → 0.5). The Spell Library field shows `auto N%` beside the blank input.
  (4)+(5) **Seven elements promoted**: wind, nature, sonic, psychic, light, shadow, blood joined `COMBAT_ELEMENTS`
  (13 now) with the approved RACE_ELEMENT_AFFINITY rows (block "element promotion 2026-10-17"). Arcane + metal stay
  unresisted pending his card. The element box wraps into bands of 7 (data.js `elemBoxBands`; xl cells 36px so the
  Horologe's 316px panel fits). No status pairings for the new elements (not asked).
- Barrage fix (same PR): Requiem-style self novas land their hits on staggered timers; a slow frame ran finishAction
  first, so they never pressed or paid element entropy. doSpell's `_pendingSpellHits` gate makes finishAction wait
  (≤ 4 s) for the counted hits.
- Round 3 (same day, mondo "yes make them resistable too"): arcane + metal joined `COMBAT_ELEMENTS` (all 15 tags).
  Rows: metal — werewolf weak, fairy weak, gargoyle resist, juggernaut resist, kaiju resist, cosmic wraith immune;
  arcane — scarecrow weak, wizard / fortune teller / gnome resist, machine elves absorb. Element box bands of 8; xl
  tracks fixed 32px (284px box, Horologe panel 316px).
- Plan, decisions and the tag-only elements proposal: /mnt/project-files/design/ELEMENTAL_DAMAGE_SPLIT_PLAN.md.

## THE TWELVE ELEMENTS + THE ZODIAC SPELL SURGE (2026-10-18, mondo)
- "cut out light and shadow (too close to divine and unholy) and also arcane (thats basically just magic damage, it
  doesnt need an element)". SPELL_ELEMENTS = COMBAT_ELEMENTS = fire, ice, lightning, water, poison, earth (= ground),
  wind, nature, sonic, psychic, blood, metal. The 108 spells tagged light / shadow / arcane now carry `vfxElement:`
  instead — the look only (three-vfx-effects _resolveTheme / _stageArchetype / beam colour read `element || vfxElement`;
  data.js spellFamiliesOf keeps their family pool). battle.js getSpellElement returns null for any tag outside
  SPELL_ELEMENTS (never name-guessed). Their race affinity rows are gone; a race-editor doc's cut-element rows drop on
  apply. Element box bands = 6 (ELEM_BOX_BAND, styles-base .ew-elem-row repeat(6), hud.js UI Maker reads the band).
- THE SURGE: data.js ZODIAC_SURGE_ELEMENT gives every sign one element (Aries fire, Leo blood, Sagittarius psychic,
  Cancer water, Scorpio poison, Pisces ice, Gemini wind, Libra sonic, Aquarius lightning, Taurus earth, Virgo metal,
  Capricorn nature — order inside each trine is Claude's default, mondo may swap). battle.js _hitDamageMath: a unit's
  non-DoT hit whose element (_affEl) is the sky's lands ×ZODIAC_SURGE_MULT 1.25 on the whole hit (forecasts include
  it; ai.js estDamage mirrors). Was one element per trine (fire / lightning / frost via the combo vocab). Earth signs
  keep their earthworks on top. Banner text = getZodiacResonanceDesc.

## THE SOFT ZONE + THE CUBE IN ITS ZONE (2026-10-18, token 20261018-nexuszone-03-cors)
mondo: "i dont like how the nexus zones are drawn on the ground, they have these ugly hitchmarks, and they have these flat
rectangular light panels ... they need to atleast fade at the edge or something. also in 5v5 the idea was for the cube to be
inside the nexus zone but it is drawn around it".
- Look (three-renderer.js rebuildNexusWalls): every zone is ONE soft decal. `_nxZoneTex` draws the zone's shape once into a
  32 px/tile alpha map (soft-min distance to the merged outer edge runs: faint fill, glow rising to the edge, soft rim 0.1
  tile in, feather to 0 at the edge, rounded corners), cached per shape; each tile is a full-size drape (`_nxZoneTileGeo`,
  the move tiles' own _buildDrapeGeo) whose UVs read its patch of the map, tinted by owner colour, in the shimmer list.
  Removed: the 0.96 per-tile washes (their gaps were the grid of "hatch" marks), the rim ribbon + halo, and the standing
  curtain / cliff skirt / seam panels ("light panels"). `_nxDrapeGeo` now copies UVs too when it reuses a geometry.
- 5v5 rule (map.js _initArenaSpawnNexuses): the spawn nexus's `tiles` take the Cube's back-middle tile (the full 2×3); the
  seats (spawnZones) stay the 5. Nobody can stand on the Cube, so no capture / respawn / lockout count changes (respawn
  already skips tower tiles). The front-middle seat sits in the list's middle slot, so zoneX/Y (AI goal) and the centre
  stay on it. 4v4 boards are unchanged (their Cube stands outside the row zone).

## THE ZONE LOOK (2026-10-19)
mondo: "why do the spawn zones and nexus Zones look like shit? i know we just changed them but now they look even worse. add
them to the arrows and highlights section so i can change their settings and appearance and glow and all that".
- Why worse: THE SOFT ZONE kept none of the old light (the additive halo + curtains, the 16% wash): a 7% fill and a
  normal-blended rim, so a zone read as a dull painted line; TDM's spawn strips still wore the old per-tile washes (gaps =
  grid marks), absolute P1-blue / P2-red, and the standing sanctuary panels.
- Now (three-renderer.js THE ZONE LOOK): every zone (centre, diagonal pair, hotspot, Arena spawn nexuses, TDM spawn strips)
  is two draped layers off one alpha map of its shape (`_zoneMaskDraw`, 48 px/tile): PAINT (fill + rim solid / dashed /
  dotted / double + pattern; normal blend) and LIGHT (inner glow to the edge + rim halo; additive), plus optional light
  walls on the edge (rebuildSanctuaryWalls now stands them for any zone, height 0 = none = the default). Spawn zones (TDM +
  Arena spawn nexus) wear the spawn look, every other nexus the nexus look; colours viewer-relative (yours blue, enemy red,
  neutral gold) unless the UI Maker sets one.
- Maps redraw in place on a look change (`_nxZoneTex` keeps one texture per shape + look + layer, `_ewSig`); materials
  are shared per (map, side) and `_zonePaint` writes colour × brightness, opacity and the pulse every frame. Look defaults
  live twice: three-renderer.js ZONE_LOOK_DEF and hud.js zoneDefs(); keep them equal.
- The rim glow follows a dashed or dotted rim (dash period 0.4 tiles; dots 1.4× the line, spaced max(0.2, 4 × width)):
  with a solid band of glow over the gaps, a dotted rim read exactly like a solid one on the real board.
- Checked in a real battle (Arena + TDM, classic WebGL and ?ew_gpu=webgl2): every zs* / zn* control and colour changes
  the board. ?ew_gpu=webgpu in the sandbox Chromium draws black (three's createView `swizzle` is not supported there).

## THE ZONE ON THE GROUND (2026-10-20)
mondo: "on some arena maps there is a bridge spanning a gap and it crosses over the middle nexus zone, which paints the nexus
zone halfway on the bridge and half on the ground. It needs to be all on the ground".
- Cause: a zone tile under a field's deck (THE TWO FLOORS: `field.lows`) was placed and draped at tileTopY = the DECK.
- three-renderer.js `_zoneGroundY` / `_zoneTileY`: such a tile drapes the ground (`_buildDrapeGeo` refY = `G.lowAt`) and sits
  there + HL_FIELD_LIFT; every zone (nexus, Arena spawn nexus, TDM spawn strips) and its light walls. Capture rules unchanged.
- Affected at the time (bake picks): nexus under a deck on Giza 12, Area 51 9, Antarctica 9, Downtown 9/10/11; spawn
  zones under one on Antarctica 12/9/11, CERN 9/10/11, Area 51 11.

## THE SLIDE FORECAST (2026-10-18)
mondo: "the spell preview/move forecast should account for sliding on ice. i dont want to move+cast and then move and be out
of cast range bc i slid, that should already be accounted for/the arrow or preview should communicate that i will slide on ice".
- battle.js: the slide rule is `_unitSlidesOnIce` (who slides) + `_iceSlideSteps` (the glide), read by the real
  `_resolveIceSlide` AND by `predictWalkLanding(unit, x, y, z, {path, takeoff})` = where a doMove to (x,y) really ends
  (heading = the walk's last step, the facing doMove sets; null = no slide). `walkLandingTile` is the short form.
- Every move-then-act finder measures from that landing and returns `land` on its approach tile (x/y stay the tile doMove
  walks to): findSpellApproachTile, _findSelfNovaApproachTile, findAttackApproachTile, findInspectApproachTile,
  findCaptureDoorApproachTile, TargetQuery.hasReachableTarget, attackHasReachableTarget, hud.js findMoveIntoRange + the
  cross / beam / tile-AoE candidate loops (`_mtLand`, `_mtCastTile`). Forecasts / press / AoE aim cast from the landing.
- Board: the move hover, the move-towards hover, the move+cast/attack/inspect approach preview, the quick-menu row hover and
  the tile menu's "Move here" draw the walk arrow to the tile walked to, then an ice-blue arrow (0x00d0ff, UI Maker kind
  'slide' in Arrows + tiles, arrow and tile) over the glide; glided tiles marked ice blue, ghost + destination marker on the
  landing; the hologram glides that leg (three-renderer motion leg type 'slide'). Gold 'strike' / hazard / benefit move
  tiles (ui.js) are read at the landing.
- Shoves: resolveForcedSlide's simulate path now adds THE CHAIN's ice glide (travel direction) to res.x/y + steps
  (`iceSlid`), so push/pull previews land where the ice leaves the body. Live slides unchanged.

## THE STORMS UNDERFOOT + THE WALK'S BURNS (2026-10-19, mondo, token 20261019-tilepath-02-cors)
mondo: "Check all cyclones to make sure their effects or flinging happen when a unit lands on them. Or path through them.
Same for lava and fire too, if i walk on them at any point in my path, i should get burned." + "shouldnt i see the stat
change on the name plate right away?"
- **One strike:** state.js `stormStrikeUnit` is the homing storm's hit on one body (soak, roll, blizzard blind,
  thunder bolt); the round-end strike and THE CHAIN's F both call it. F (`_chainVortex`) now covers every homing storm
  (tornado, hurricane, thunderstorm, blizzard, sandstorm), once per storm per body per round (`_vortexStamps`); tornado /
  hurricane then fling (`vortexFlingUnit`, fling fx waits for the walk tween: `fopts.delayMs`).
- **Walks:** a tornado / hurricane eye that can move the walker stops the walk on it (getPathPickupEvent `storm`,
  `_walkStormStopAt`) and flings it; doMove now animates the walk only up to the first tile that stops it (bombs, traps,
  gusts, doors too). Other eyes strike in passing (`_walkPassHazards`). Lava (`LAVA_WALK_DAMAGE` 30 fire + burn 3) and
  ground fire (18 + burn) bite once each per walk, on any tile of the path or the landing (`_walkBurnt`).
- **Preview:** predictWalkLanding returns the storm stop (`_predictWalkStorm`: stopIdx + fling legs from
  simulateArrivalChain), `walkRouteOf` cuts the route at the eye, the ghost "-N" adds `predictWalkHazardDamage`.
  `_slideStepInfo` no longer reads the simulated body as blocking its own rebound tile (forecasts of edge rebounds were
  one tile off). AI drops destinations whose path meets a flinging eye (ai.js `_aiStormFilter`).
- **Name plate:** state.js `getWeatherStatChips` (e.g. "🏜 VISION-5") on the 3D plate badge row and the Horologe /
  unit card chips; the plate serial hashes them so a storm moving onto a standing unit refreshes it.

## NO SELF-COMBO (2026-10-19, flipped 2026-10-20, mondo)
mondo: no base spell may both apply a status and deal bonus damage (`bonusVsStatus`) against that same status. A status or
bonus gained through an UPGRADE is fine. His rule (10-20, after the first pass got it backwards): LOW-tier spells apply the
status, HIGHER-tier spells are the finishers. So the tier III/IV self-combo rows keep `bonusVsStatus` and lost their own
`statusEffects`: Meteor, Mind Shatter, Requiem (its Discord stat drop went with it), Miasma, Bad Trip, Dark Dominion (pays
on Burn or Stagger), Dark Lullaby, Kiss of Decay, Descending Wrath, Wrath of the Watchers, Heat Vision, Dragonfire, Tidal
Slam, Avalanche Strike. The tier I ones keep the status and lost the bonus: Shadow Crush (Slow), Venom Fang (Poison).
Checked and left: Boo (applies Discord, pays on Haunted), Formic Acid (poison GROUND only ticks damage, never the Poison
status), Star Decree (no status). Forecasts / AI read `spell.bonusVsStatus` generically. A new row must not pair a
`statusEffects` id with the same (or a countsAs) id in `bonusVsStatus`.

## THE LANDING PICK (2026-10-20, mondo: To the Moon lifted the target, a lit landing tile said it was out of range, and a right-click left the target in the air; "there are other similar spells")
Covers every `kind: 'skyThrow'` row (To the Moon, Abduction Beam, Dragon Toss, Infernal Hurl). battle.js:
- `skyThrowLandingPhase(unit)` / `getSkyThrowLandingTiles(unit)` = the lit ring (flat Manhattan 1..throwRange from
  the held body, no sight or height test), the same ring ui.js paints and doSpell's throw gate measures.
  getSpellRangeTiles returns that ring during the landing pick (like THE BLINK LANDING), so every confirm path agrees.
- clickTile's fog gate passes a landing click (the ring is lit fog or no fog). This was the refusal mondo hit: lit
  landing tiles in team fog answered "Out of sight".
- three-renderer `_screenClick`: during the landing pick the click names the TILE under the pointer (what the hover
  lights and holograms), never a body hanging or standing in front of it.
- The grab arms the 'spells' aim view (the board is the drum, label "CLICK A LIT TILE TO THROW"), not the old enemy
  list whose rows threw out of reach. `_getSpellValidTargets` lists only enemies on a lit tile; no MOVE→CAST rows.
- Back-out (right-click / BACK / ESC, ui.js `_dropHeldSpellPick`) calls `cancelSkyThrowGrab`: the body drops back on
  its tile, the spell stays uncast, the grab's MP (`_skyThrowGrab.mpPaid`) comes back. Every release
  (`_releaseSkyThrowGrab`: another action, reselect, turn change) refunds it too. online.js routes the guest's
  cancel to the host (`fn: 'cancelSkyThrowGrab'`). A pick-a-unit teleport forgets its picked unit on back-out.

### THE GUEST HELD PICK (2026-11-09, PvP playtest B1: the online GUEST's To the Moon grabbed, no landing squares, "NO MP" on re-arm, only END TURN got out)
- Cause: the grab (and Teleport's unit pick) run on the HOST; the host's engine re-arms ITS own UI keys (actionMode /
  actionMenuView / selectedTool are guest-local, never synced), and online.js sent the guest back to the root menu after
  every relayed cast. The guest also refused its lit landing click ("off the target list" in `_ewGuestBoardPick`).
- online.js `_guestHeldPickStep` ('sky' = grab, 'tp' = Teleport's unit pick, 'tpCancel'): the doSpell wrapper and the
  clickTile confirm branch keep the spell armed (`_guestHoldSpellArmed`: spell mode, 'spells' view, no target list) and
  set `window._ewGuestHeldPick`; `_applyRemoteState` calls `_guestArmHeldPick` once the snapshot carries the grab /
  `_teleportingUnitId` (expires after 5 s if the host refused; any other setTool / setActionMode / back-out drops it).
- battle.js `_skyThrowLandingClick` = the landing click, shared by clickTile and `_ewGuestBoardPick` (guest).
- battle.js `getSpellMpCostFor`: a sky throw holding its body costs 0 (THE PAID GRAB), so its row never greys "NO MP"
  after the grab spent the last MP. Back-outs still refund `mpPaid`.

## THE BATTLE CLIMB (2026-10-20, mondo: "Did climbing ever get added to the game? ... in battle" → yes to design/CLIMB_MECHANIC_DESIGN.md's recommended answers)
battle.js (after doJump) `getClimbTilesFrom` / `getClimbTiles` / `doClimb` / `_startClimb` / `knockOffClimber` /
`processClimbArrival`; data.js STATUS_DEFS `climbing`.
- A face TALLER than the unit's jump (`getUnitJumpClimb`) and at most jump + `CLIMB_RULES.capOverJump` (2) high, from
  one of the 4 straight neighbours (Low Gravity +2, Gravity Crush none). Down: the same cap, only where the drop would
  hurt (predictFallDamage > 0). Never: an edge-wall panel on that edge, arena rock (`fieldCellRock`), roofWalkable
  roofs, a roof over the lane (`columnLaneClear`), Clash, Mystery Dungeon, Simul, a flyer that can still fly.
- Climb ENDS THE TURN (spendAllAP). Move + Climb = one walk to the foot (needs 2 AP, no move spent), then the climb
  (doClimb chains doMove → `_startClimb`; online the guest emits the whole doClimb, the host runs both legs).
- The climber STAYS IN THE FOOT COLUMN: unit.x/y/z = the bottom of the face (up: its own tile; down: it moves into the
  lower column at the start). `unit._climb = { dir, rise, wallX, wallY, wallZ, footX, footY, footZ, round }` is plain
  data → state-sync. Reach, occupancy and hits all read the foot tile (the design's "half-way up" reach was not built:
  too many separate range paths to keep the previews honest).
- The `climbing` status (marker, 99 rounds, only `_endClimb` removes it): blockMove = 0 dodge; stageMod −2 DEF / −2 M.DEF.
  getCounterChance → 0 and checkOpportunityAttack skips a climber.
- Knock-off: any damage with a sourceUnit that isn't a DoT tick (applyDamageToUnit hook before the death check), any
  resolveForcedSlide, any blockAction status (stun / frozen / sleep, applyStatusPayload). Fall damage = the whole rise
  with forced threshold 1, 300 ms later; `predictClimbFallDamage` (rise + 2 into predictFallDamage) is the same number
  on the quick-menu button and in the log. `unit._climbKnockSeq` tells the renderer it was a fall.
- Arrival: the activation (beside processBuildingEmerge) calls `processClimbArrival` first. Up: re-checks the ledge
  (free, surface still there, within the cap, no Gravity Crush, lane clear) → jump arc onto it (relayed), Overwatch,
  Nexus, resolveTileArrival; else drops back to the foot unhurt. Either way the unit keeps its full turn.
- UI: root verb CLIMB (only when a climb exists this turn; MOVE→CLIMB note when only via a walk), action mode 'climb'
  (sandstone `move-climb` tiles), the Move overlay paints the same ledges and a click there climbs, tile quick menu
  "Climb up here / Move + climb up (fall −N HP)".
- Look (three-renderer `_updateBattleClimbers`, UAL_SLOTS `climbWall` = MAL3 Fast_Ladder_Climb, `climbMantle` =
  UAL2 ClimbUp_1m, both defer): body pushed 0.30 tile against the face, feet rising to 42% of the rise over 1 s with
  the climb clip (down: played backwards), then the clip FREEZES (timeScale 0) as the hang. Release: moved = mantle
  one-shot under the jump arc; not moved = a 220 ms drop to the foot (+ the fall clip on a knock-off).
- Not built: AI climbing / AI pathing over climbable faces; Nexus ignoring climbers.

## THE CLIMB PREVIEW + THE ONE MOVE PREVIEW (2026-11-11, mondo: "move/arrow previews need to show the climb animation too ... my unit walked there and started climbing and ended my turn")
- The bug: in MOVE a lit climb ledge (sandstone `move-climb`) was no walk tile and no jump tile, so the hover fell through to
  the chase ("Move towards") and drew a plain walk arrow; the click (clickTile order: walk, jump, CLIMB, chase) climbed and
  ended the turn. The CLIMB verb's own mode drew no hover at all.
- battle.js `_drawMovePlan(unit, x, y, z, want)` = the old `_updateMoveHoverPreview` body, same order as the click, with a
  climb branch (2b): the walk to the foot in blue (findMovePath), the face as its own sandstone arrow (0xd9a066),
  `climbPreviewLeg(c, wpY)` = the waypoints (flags `climb: 'up' | 'down' | 'mantle'`, `face`), `climbPreviewTags(c)` = the
  ghost's word chips: CLIMB / CLIMB DOWN (2 AP, `c.instant`) or HANG (1 AP left), "N TURNS" on a tall face, and ENDS TURN.
  The pick is the click's own `_climbPick`. A walk to the foot that slides off on ice previews as the walk it is (doClimb
  re-checks the foot and does not climb). The hang ghost stands in the FOOT column (where the unit really is) with the
  body on the wall; the 2 AP ghost stands on the ledge. Modes: move (walk, jump, climb, chase), jump, climb.
- three-renderer.js THE ACTION PREVIEW MOTION: leg types `climb` (the board's `climbWall` clip, down = backwards) and
  `mantle` (`climbMantle`); `motion.hang` freezes the clip on the wall like the board's hang. `_makeGhostBadgeSprite`
  takes `badges.tags: [{ t, c }]` (plain word chips beside the eye / −N / status chips).
- `window.previewMovePlan(unit, x, y, z, 'move' | 'jump' | 'climb')`: the tile quick menu's Move here / Take Off + Move /
  Jump here / Climb rows (hud.js `_pvKind`) now show the same route + hologram on hover (they showed nothing unless the
  walk slid on ice). hud.js `_clearMoveArrowPreview` also clears `moveHoverDest`.
- `moveRouteWps(unit, approach, yAt)` (THE REAL ROUTE): the move-then-act previews (battle.js `_drawSpellApproachPreview`,
  hud.js `_showMoveArrowPreview`, `_showTileMoveTowardsPreview`) drew a straight line from the unit to the step tile;
  they now follow findMovePath (the via step first, hop legs arched, a JUMP approach as one arc).
- Not touched: dash / leap / blink spell landings (ui.js THE ACTION PREVIEW MOTION: straight by rule), exploration (no
  tile route there). In MOVE a ledge with a plain move square behind it on the same ray still hands the hover AND the
  click to that square (THE SEE-THROUGH CLIMB, three-renderer `_boardFloorPick`): use the CLIMB verb or the tile menu.
- Viewer-local, nothing relayed (the guest computes its own preview; doClimb is emitted as before).

## THE REAL-LOOKING COPY (2026-10-20) — battle.js, three-renderer.js
mondo: "scarecrow's stuffed double needs to be its actual 3d model, not its pixel sprite. this goes for all copy/clone
moves. From the enemy perspective they need to look indistinguishable from the actual unit."
- Every decoy (Shed Skin, Mimicry, Stuffed Double, Cloning Machine) stores `decoyId` + `spriteUnit = _decoyLookOf(unit)`
  (battle.js): race, gender, appearance, sprite override, zodiac, facing, flyer lift — plain data, rides the snapshot.
- three-renderer.js `rebuildDeployables` builds it with `_buildDecoyEntry` → the SAME `_buildUnitEntry` as a real
  unit (rigged model idling on its own rig keyed by decoyId, or the sprite slab for a sprite race; team ring, outline,
  x-ray ghost). Its plate is `_buildPlateDom` (shared with `_createPlate`) fed the caster's LIVE HP / MP / shield /
  statuses / stages; `_decoyOwnerSerial` re-plates it when those change. `_updateDecoyEntries` (per frame) runs the
  idle clip, self-glow (incl. the acting-unit breath), ring look + vitals, flyer bob, tp-active / tp-targeted.
  Hover lights it like a unit (`_resolveHoverAt` → `_decoyGroups`). The old flat sprite card is only the fallback.
- Not mirrored: the hover info card (enemy decoys still show the tile card, hud.js), and a hit on the copy (it just
  breaks, no death clip).

## THE PLAYTEST LOG + RULE FIXES (2026-10-21) — battle.js, map.js
From the hands-on Mount Shasta playtest (https://claude.ai/artifact/FMcV14kczkjTPVRDNoWeFq), each reproduced in a
browser match with the same squads before the fix.
- Finisher forecast: `getFinisherForecast` reads `forecastHitOnUnit` (the real hit math: level, soaks, shield, every
  multiplier) mid roll + `min`/`max` over FINISHER_RULES.variance. It used raw × chart only (list −858, blow 1372).
  `kill` = the LOW roll empties the bar. The opening log line is "☠ X unleashes <FINISHER> on Y!"; "X executes Y!"
  is written only after a killing blow, else "☠ Y survives <finisher>." `_applyExecuteRider` logs EXECUTED! only on a
  real kill (Protect / Indomitable can still save the unit).
- Hit lines: `_dmgLogLine` builds every applyDamageToUnit sentence. Lead kinds: label ("Big Kick: " → "takes N HP
  damage"), verb phrase ending in a word + space ("Anubis drains life from " → "…from Cowboy for N HP damage"), or a
  lead ending in "for" (weather / terrain texts → "…struck by lightning for N HP damage"). It also tags the lead's
  first name (source unit, else the victim) with `_ctName`, so mirror matches colour the attacker by side (the old
  untagged name fell back to "the unit on turn first").
- Forced slides: `resolveForcedSlide` shares one bounce count per THROW (`opts._throw`, passed down every chained
  slide), as COLLISION_CONFIG.maxBounces says. Each chained body used to get its own 2 (7 impacts in one Big Kick).
- Defeat line: map.js `_defeatRespawnLine` / `_respawnPastLimit` — a respawn that would land after the round limit
  (round + _respawnIn > roundLimit, no sudden death) reads "No respawn before the round limit"; the death banner too.
- Boot watchdog: the "boot pending" stall now waits LS_MAX_WAIT_MS + 45 s (the loading gate grew to 90 s, the
  watchdog stayed at 60 s and fired inside a slow first load). The [BOOT] 10 s kick re-checks every 5 s while the
  camera / a centre banner / a walk is still running (up to a minute) instead of kicking under the round-1 arrival.
- Not reproduced: "Anubis absorbs 38 HP." twice. One Life Drain writes one heal line; the same spell can't be cast
  twice in a turn ("Used this turn").

## THE CLEAR CAMERA (2026-10-22, mondo's second playtest, Camera items 1, 2, 3, 5) — battle.js, three-camera.js, three-renderer.js
- **1, the lens inside walls / the x-ray.** On the board nothing on the grid fades, so a lens behind a wall shows the units as their
  x-ray holograms and a lens inside a wall turns the board black. ThreeCamera.sync's board rig now has THE CLEAR BOARD guard
  (`_boardSightFloor`): the focal→eye sight line must clear every solid column by ~½ tile and the eye must sit above any unit's
  drawn body (`window._camBodyTopPx`, battle.js, the model's real footprint), else the eye cranes up (max 6 tiles). Kill switch
  `window.EW_NO_CLEAR_BOARD = true`.
- **2, the pick-a-target two-shot (Rocket Fist into the Sedan).** `_menuCamOccl` (battle.js) scores a pose: each body is sighted at
  chest, head and (a car) its four footprint corners, every line walks the solid columns every ¼ tile and must clear a column top by
  0.45 tile (a room's wall piece stands proud of its column: Pyramids of Giza's hq_piece walls sat ~70 px over the grid height and
  the old centre-of-tile test said clear); the eye inside a column or a model counts 3. `_menuShotPose` also tries drops 24/34
  (tilt floor 26) and a swing 28° wider, only while every old candidate is blocked, so open ground frames exactly as before.
  Seen in a real browser: Sedan (5,8) → enemy (7,8) on Pyramids went from the Sedan as a hologram behind the wall to both in clear.
- **3, the low camera after an action.** softResetToUnit's press-turn HOLD (keep the action shot while the unit has AP left) no
  longer applies to the local player's own unit (`_cameraActingSideIsAuto()` false): it takes the full return to the view it had
  before the action. CPU / remote chains keep the hold. Old behaviour: `window.EW_PRESS_TURN_HOLD_LOCAL = true`.
- **5, the black blob in the death close-up** (mondo: "hide all models during the death animation except the one that died"). The
  death pane (ThreeSplitscreen, `p.death`) hides every other unit group while that pane draws (`_ssSoloUnit` / `_ssSoloRestore`
  in three-renderer.js `_ssRenderFrame`, restored in a finally after the panes); the main view is untouched. Viewer-local, so
  the guest's own death pane does the same. Kill switch `window.EW_DEATH_CAM_ALL_UNITS = true`.
- Move zoom (item 4) untouched, as mondo asked.

## THE STACKED FLOORS — clicks under a bridge (2026-10-22, playtest 2 "Unsure what to press" 6)
mondo: "If there is no route on to the bridge then the game should automatically be registering mouse clicks on the
bridge to the tiles underneath it ... if you can reach the top of the bridge and underneath it in the same turn, how
would the game distinguish the clicks? ... please fix and come up with elegant solution".
- Cause (reproduced on Pyramids of Giza Arena, a field board: deck z7 over ground z5 on row 6): the field pointer
  (THE TWO FLOORS, `_fieldFloorPick`) walks the floors along the ray, but where the ground BEHIND the deck pixel was
  an unlit cell (range edge) it fell back to the deck → "No route onto that surface this turn." On non-field boards
  the deck took the click unless THE OVERHEAD FADE had already opened it (timing dependent).
- Rule now (three-renderer `_boardFloorPick`, hover + click, every map): a floor NOT lit for the action in hand never
  swallows the pointer. (1) the first LIT floor further along the ray wins (the lit tile whose highlight ghost shows
  through the deck; ThreeCamera.screenToTileAll walks the hits); (2) else the lit floor straight under the deck in its
  own column. Lit front floor, or nothing lit, = the old WYSIWYG pick. Only columns with a floor UNDER the hit can
  take (2); a wall or hill has none.
- Both floors lit: the floor in front wins (pointing at the deck = the deck). F flips the hovered column to its next
  lit floor (down, then wraps to the top); the cursor drops onto it, the deck over it opens (the overhead fade follows
  the hovered floor) and the click takes it. The flip holds while the pointer stays on that column or within 40 px.
  The prompt bar adds "F floor below / F floor above" only while the hovered column has 2+ lit floors
  (`window._ewStackPick`, battle.js `_withStackFloorHint`; ui.js key handler). Move / jump / climb / spell aim.
- Browser-checked on Giza Arena (Sedan): deck over lit ground with no route on top → moves to the ground; standing
  where both are reachable → click = deck, F + click = ground; prompt hint shown and flips.
- Not covered: touch/gamepad have no F (keyboard Enter cursor keeps its own z).

## THE CUBE PLAYTEST FIXES (2026-10-23, report https://claude.ai/artifact/BqLpotev1HFttbkZGZoiEW)
- STAT STAGE CAP (mondo's rule 10-23: "the max attack stat at level 100 plus 5 stages", for every main stat, following
  his stat edits): battle.js `_statStageCeil` = max(roster top + 5 × STAT_STAGE_STEP, the unit's own value). Roster top
  (`_statStageRosterTop`, cached 1 s) = highest RACE_BASE_STATS value + LEVEL_TOTAL_STAT_GAINS + biggest ZODIAC_EFFECTS
  natal for ATK / M ATK / DEF / M DEF / SPD, so the race editor moves it. Shipped: ATK 358, M ATK 343, DEF 362, M DEF 369, SPD 300.
  The old max(100, base) sat below every level-100 statline, so every ATK buff read "ATK maxed". `statStageRoom(unit, stat,
  n)` (GAME) is the one room count; ai.js stageRoom and Bloodcraze's SPD clamp read it. STAT_STAGE_STEP stays 20.
- Respawn clears `_staggerApDebt` beside the statStageMods reset (map.js x3, battle.js realtime).
- ui.js `_estimateHealPotionHeal(target, item, user)` applies Devout healMult + healTakenMult (Grievous / Gooed).
- hud.js Abilities sub: a spell blocked by its own guard (cooldown, one cast, Brand lock) names that reason
  ("⏳ CD 2") instead of "No target"; the cooldown beats the Brand lock.
- hud.js attack drum: the Cube row carries GAME.getCubeAttackForecast's mid roll ("≈−161", "×1.5" when sieging).
- Result fact line "N v M STANDING" uses the wipeout rule (home side, not dead / _dying / _sealed).
- startMatch: a match after a finished one counts up matchNumber (party-builder starts kept 1 → "MATCH 1" forever, the
  series record skipped results and matchHistory overwrote itself); `_recentDefeats` reset there too.
- `_actedLog(unit, msg)`: "already acted" click answers are silent for CPU / remote seats and private to the side.
- three-renderer `_updateMinimap` hides off the battle phase (the HUD stylesheet that hides it leaves with the HUD).
- match-select.js MapCard shows the cut a click would play (the picked BOARD SIZE).
- NOT REPRODUCED: the Cube missing from Gargoyle's attack list once (same tile next round). The list's tower branch and
  the swing share combatDist + LoS from the unit's z; a changed z (airborne) or a changed column is the likely cause.

## TAKE OFF FIRST — Move never takes off for the player (2026-10-23, Cube + wipeout playtests) — battle.js
- mondo: "dont show tiles that you can take off+move to, it should require you to take off first. Same with land+move,
  the player should have the choice to spend the ap to take off or land". The playtests had a grounded flyer click a
  Stonehenge tile, take off onto the lintel and spend both AP (turn over).
- battle.js `getMoveTiles`: the grounded-flyer TAKE OFF + MOVE fan-out (the teal `_takeoff` tiles) now runs only for
  `state.autoPlayers[unit.player]` (the CPU). A player's grounded flyer sees walk/jump tiles only; Take Off (1 AP) is
  its own action, then Move shows the flying tiles. Everything downstream of `_takeoff` (ghost route, "Take Off + Move"
  tile card, move-then-cast) simply never sees one for a player unit. The CPU keeps the combined take-off + move.
- Land + move: an airborne flyer's Move tiles were already all airborne (getFlightZChoices never returns the ground),
  so nothing landed on its own; Land stays its own action.
- Not changed: spell approaches that take off / land in place and then cast (`_spellHeightApproaches`).
- Browser-checked on Stonehenge (Sedan as a flyer): old code, 11 teal tiles and a click flew it to the lintel (z 8,
  AP 0); new code, 0 teal tiles for the player (CPU still 11), the same click does not take off, Take Off then Move
  lists the flying tiles.

## THE WIPEOUT PLAYTEST FIXES (2026-10-23)
From the 10-23 wipeout playtest (Stonehenge 4v4, Training). mondo: green ! = super effective (intended); no layout work
except the Nexus counter; flyer take-off is its own thread.
- Entropy Strike picker estimate (~972 shown, real hits 2011/1507): battle.js `getEntropyStrikeForecast` now runs each
  enemy through `forecastHitOnUnit` (the engine's own hit math, live=false) and returns `hits` + `dmgLo`/`dmgHi`; hud.js
  `_hrlgEntropyBlades` shows `lo–hi` (one number when equal). ai.js / `getEntropyStrikeBestType` untouched.
- Nexus counter huge up close: three-renderer.js `NEXUS_PLATE_MAX_PX` (260) caps the plate's on-screen width, the mirror of
  `NEXUS_PLATE_MIN_PX`.
- Imitation Report over the cinematic / VICTORY: `_imitMatchSummary` only sets `_imitReportPending`; `showResultOverlay`
  opens it (`_imitShowPendingReport`, 1.2 s after) FOLDED to its title bar; ▸/▾ (`_ewImitationReportFold`) opens it.
- Camera inside the Dragon/Nephilim: the menu camera (`_menuCamOccl`) counts a model within `NEAR_LENS` (2.5 tiles) of
  the lens as a heavy block; three-camera.js `_boardSightFloor` lifts the board rig over a body within
  `BOARD_NEAR_BODY_TILES` (2.5) of the lens. `window._camBodyTopPx` takes the subject's point so the shot's own unit is
  never its own blocker. Old behaviour for comparison: `EW_NO_CLEAR_BOARD = true`.
- Target off screen after arming a tile-aim spell (Dragonfire etc.): the range fit framed only the lit tiles while the
  list pre-picked a MOVE→CAST target outside them; setActionMode's free-aim branch refits the same board read to take in
  the picked target (THE PICK IN FRAME).
- ATTACK lit with nobody in reach ("No target" on click): state.js `getActionPanelCache` asks `_getAttackValidTargets`
  (the list's own check) instead of a z-0 distance test.
- Setup Field Assignment showed the size twice ("Stonehenge Arena 10×10 10×10"): match-select.js drops the size label
  when the cut's name already carries it.
- Already fixed on main by PR #419: "4 v 1 STANDING" after a wipeout, the list card's 12x12.
- Not bugs: "Player holds the field." is the default profile name; "[BOOT] ... kicking the turn loop" is the slow-machine
  diagnostic (sandbox); the low two-shot menu camera is the design (MENU_CAM_TILT).
## THE SPELL POWER REVIEW (2026-10-23, mondo: "lets go ahead and add those spells. Balance the status effects better like reduce the number of stagger spells ... it needs to work for wet too ... even out the elemental spread. Definitely too much metal too.")
Review page: https://claude.ai/artifact/5v2kAZFtLm1yCam99A89kw (built from the wipeout / Cube / Keys playtests).
- **Eleven new rows** (data.js, end of SPELL_LIBRARY, each in one existing family): Open Vein (blood I, Bleed 2 — the first
  spell that applies Bleed), Arterial Spray (blood III, ×1.5 vs Bleed), Conduction (lightning III, ×1.5 vs Wet, stacks with
  the Soaked shock), Thornlash (nature I, Root 1), Overgrowth (nature III, ×1.5 vs Root), Crosswind (wind II linePush, Blind 1),
  Eye of the Storm (wind IV aoePull, ×1.5 vs Blind, cd 2), Mudslide (earth III line, ×1.5 vs Slow), Tailwind (teamwork II
  warCry, Quickened 2 to allies within 2, cd 2), Far Sight (psychic II, `remoteView` + `inspectAt`), Rustle (cowboyskills II,
  `pull` + `stealKeys: 1`).
- **Far Sight**: battle.js `_inspectFootprintAt(unit, x, y)` is the Inspect itself (footprint, Keys, corpse loot, hidden bombs,
  logs, camera, scan fade) lifted out of doInspect; doInspect keeps its checks + AP + turn bookkeeping. doSpell's
  `remoteView && inspectAt` branch range-checks (Chebyshev ≤ spell range), pays MP and calls it. ai.js `_aiFarSightPick`.
- **Rustle**: the `pull` branch robs after the yank when a row carries `stealKeys` / `stealItems` (`_stealFromUnit`).
- **Stagger 41 → 20 appliers**: tier III/IV rows stop applying it and became finishers (Stampede/Divine Swoop/Rampage ×1.5 vs
  Root; Kill Mode/Cosmic Slam/Quake vs Slow; Shockwave Clap/Slap Leather/Drop In/Jackpot vs Stagger; Crowd Surge vs Charm;
  Cuffed keeps only its Root). Tier I/II moved to under-used statuses: Static Shock + Yellow Thunder → Jammed, Mic Drop →
  Silence, Cluster Rockets + Dynamite → Burn 2, Demonic Roar + Infernal Conscription → Feared; Hogtie and Fee Fi Fo Fum
  dropped the extra Stagger. Drop In's hit now passes `bonusVsStatus` (the doorBreach branch never did).
- **WET CONDUCTS** (battle.js `_isSoakedBodyAt` / `_isConductiveWetTile`): a grounded Soaked unit is part of the conductive
  body like a water tile. Lightning on a pool floods through touching Soaked bodies; lightning striking a Soaked unit on dry
  ground arcs (`_reactLightningWater`, same 75% tick) to every touching Soaked body / wet tile, after the terrain loop and
  skipping tiles a pool already zapped. `_unitIsSoaked` also counts a unit under rain-type weather right now. Water and rain
  already stamped Wet (tickWetUnits, weather soaks); Drowning untouched.
- **Elements** (damage rows, before → after): metal 34 → 27, blood 10 → 22, wind 8 → 22, nature 8 → 18, lightning 11 → 13,
  sonic 11 → 13; no-element 152 → 122. Spells with the cut light/shadow/arcane look were left alone. Hacking/AI spells were
  NOT made lightning (lightning on tech = the overclock half-damage rule).
- Open (asked mondo, not built): Eternal Slumber 5×5 stun, no-cooldown 5×5+ nukes, Meteor/Requiem/Tidal Slam say
  "Cooldown: 2" but `_applyBaselineCooldowns` runs before `applyTreeRingCosts` so it never sees their tier MP,
  Cataclysm Stomp 5×5 at tier II, Spirit Bomb.

## THE TACTICS + THE RACE CLOCKS (2026-10-23, mondo: "lets go ahead and do the ai plan fixes … those jobs - fight, seige, search, intercept, and anchor - to be called tactics … Perhaps add heal") — ai.js v4.16, battle.js, state.js
Plan of record: the "Three Clocks CPU Plan" page (https://claude.ai/artifact/DxJ7TXUQbgdjUZ3yCxKVN2). All CPU-side scoring; no game rule changed, nothing new to sync (the host runs the AI).
- **Phase 1 fixes.** `_wipeoutShare` (one helper for killValue, the Finisher and the own-death price). `_killTally` records every victim ONE action drops (scoreSpells, the Entropy Strike, Detonate); when the kills reach every standing body of that side the action is paid the whole wipeout win minus the per-victim shares (random-target rolls never count). The Entropy Strike adds each victim's kill value (flat part unchanged). tileDangerCost's death price carries OUR wipeout share × anchorCaution_v1. Key carriers: `_keyCarrierDenial` = keyCarrierDenial_v1 × (team Keys ÷ Keys to win)² × the carrier's share. Blind Inspect: one ×0.3 (fight in sight; ×0.75 on the Search Tactic), no stacking after a death.
- **Phase 2 search map.** `_searchMapFor(g, unit, player)`: odds per tile for the still-hidden Keys from public facts only (Key count, own scanned tiles, Chebyshev-2 around Keys this side saw, walkable, not a Cube tile); centre columns × searchCenterPrior_v1 (randomizeSharedObjectives places Keys there first; 1 = off; flagged to mondo). Inspect value = expected Keys in the real footprint × searchKeyValue_v1. `_searchMoveCandidate` = move-then-Inspect (same one-move budget as battle.js _inspectMoveBudget).
- **Tactics.** `window.AI_TACTICS` (fight, siege, search, intercept, anchor, heal), `aiTacticFor(unit)`, `aiTacticReason(unit)`, `aiSetTacticPersona(player, id)`, `aiRaceClocksFor(player)`. unit.tactic (battle.js setUnitTactic, the auto battle thread) = FORCED, read-only here. CPU jobs live in ai.js `_tacticJobs` (never on unit/state). `_planTactics` once per side per round (re-planned when a body drops / a Key moves / a Tactic changes). Steering: `_applyTactic` (rankCandidates) + `_tacticGoal` (pickMoveGoal), × tacticCommitment_v1, forced ×1.5; a forced Tactic damps the other move goals ×0.6 except pickups/emergencies. A player's own auto unit always plays Normal (`_actorDiffKey`).
- **Phase 3 clocks.** `aiRaceClocks(g, p, ws)` → {our, their} × {wipe, cube, keys, buzzer, best, bestKind}. Their Cube clock uses the observed damage to our Cube (`_cubeHist`). scoreTowerAttack: `_cubeClockValue` (raceRoundValue_v1 × rounds saved × share × tightness) replaces the flat window bonuses; the old window + cubeWindowBonus_v1 is the fallback. Kill-switches: `EW_AI_NO_TACTICS`, `EW_AI_NO_CLOCKS`, `EW_AI_NO_SEARCHMAP`.
- **Difficulty.** Easy plays without the plan and the clocks (AI_DIFFICULTY_PROFILES.tactics; a player's own Tactic still applies). **Phase 4.** Hard only: `_hardReplyCheck` (top five options − hardReplyFactor_v1 × the worst enemy reply). state.js `_cpuPlanDraft`: Hard VS CPU drafts brawl / siege / Key hunt from RACE_BASE_STATS + raceKit (top ten per role, one of each); never for crossings, encounters, online or labs. `window._ewCpuDraftPlan`.
- **Phase 5.** battle.js `_AB_RETIRED_KEYS`: the 18 gen-40 flat weights + killBonusScore + cubeWindowBonus are no longer A/B-tested (values kept and still played; imitation still nudges; EW_TRAIN_KEYS overrides). Training dashboard: "P1 wins by" / "P2 wins by". Strength Test: Opponent mirror / Key Rusher / Cube Rusher / Turtle (`_ewSetStrengthSparring`, results per style). Imitation matches Inspect at the tile (synthetic score `_inspectScoreAt` when the CPU didn't propose it). New weights (no schema bump): raceRoundValue_v1, searchKeyValue_v1, searchCenterPrior_v1, keyCarrierDenial_v1, anchorCaution_v1, tacticCommitment_v1, hardReplyFactor_v1 (probe 'hard' = never in the labs). `window.getCubeAttackDamage` exported for the clocks.
- Not built (said so): endgame starts, many-weight steps, plan-drafted training teams, Entropy-gauge spacing, killBonus/killBase merge (both just stop being tested).
- BROWSER CHECK (2026-10-23, v4.17): three VS CPU Arena matches in the cloud browser (Normal, Hard, Normal), no JS errors, none reached a win before the round/time limit (Hard: CPU 5-4 on kills at round 19, Swordfighter hit the Cube twice). Fixed from what they showed: (1) the plan swapped jobs between units every round, now the last holder keeps its job (+60 fitness) unless someone fits it clearly better; (2) the "enemy on our Cube" Intercept alarm used sightings up to 3 rounds old within 4 squares and fired every round on an 8-wide board; now this round or last, within 3 squares (2 on boards 8-11 wide), worded "near our Cube". Then (v4.18): Search loses its unit when Anchor + Intercept + Siege fill the budget, so when the Keys race is our nearest win or within 1.5x+1 of it, the plan hands out one unit per wanted job first (the nearest win's job before the other race) and the kept fighter becomes the searcher. Two more things kept the searcher from searching, both fixed: a CPU-assigned job now damps the other move goals ×0.75 (forced stays ×0.6), so siege_tower no longer walks the searcher to the Cube; and the Search job's Inspect is worth the Keys clock (`_keyClockValue`: expected Keys × rounds per Key off our Keys clock × share × Race Round Value), and with 2 AP it scans FIRST when its best option is a one-AP hit/heal/item (Inspect costs 1 AP, doesn't end the turn, AP doesn't carry over). Browser check: round 7 Robin Hood and Sheriff both scanned before shooting, Sheriff found a Key, Keys clock 14.7 -> 5. The Sheriff that looked like it walked back from the Cube was Bigfoot's Big Kick knocking it into the corner every other round; nothing to fix there.

## THE PLAYER'S TACTICS (auto battle) (2026-10-23, mondo: "for the player to be able to apply them to their units so they dont have to manually fight for them, like they can be on auto battle") — battle.js, hud.js, online.js
- **Set it.** Root verb ♟ TACTICS (hud.js `_hrlgTacticPartyBlades` + `_hrlgTacticBlades`): the party list (acting unit first, each with its Tactic) and beside it MANUAL + the six AI_TACTICS rows for the picked unit. Picking for the acting unit hands the turn to the AI at once; for a teammate it applies on its next turn. Not on Mystery Dungeon (own chips) or in the tutorial.
- **Engine.** battle.js `setUnitTactic(id, tactic|null)` writes `unit.tactic`; `unitOnTactic(u)` is the gate (battle phase, controller ≠ AI, not possessed, not MD/tutorial) and is folded into `_mdUnitAuto`, so every AI-routing path (activation, `_shouldAIRun`, runComputerTurn, stall watchdog, safety timer, selectUnit, imitation skip, ActionMenu/turn column) covers it. `unitTacticProblem` greys Siege (no enemy Cube), Search (mode has no Keys), Intercept (neither), Heal (no heal/healAll/selfHeal/revive/zoneHeal/seedHeal kind and no Healing Potion — the Heal job's own list). MANUAL mid-turn: `_tacticWhenIdle` waits for the AI's step to finish, then restarts the shot clock + selects the unit. The tactic survives death/respawn (same unit object).
- **TAKING A UNIT OFF AUTO (2026-11-11, mondo: "Need there to be an easy way to take a unit off of auto tactics, I can turn them on easily but once they are on it's hard to stop bc they just go on auto").** Measured: an auto turn lasts 1-4 s and MANUAL was one row of seven in a window that only stood during that unit's own turn. Now: (1) **the AUTO lamp** — hud.js `TurnIcon` wraps `TurnIconBody`; every unit of the viewer's that is `unitOnTactic` carries a lit `AUTO ✕` button (`.ew-tc-auto`) beside its turn-order icon on every turn; one click = `_ewTakeControl([id], true)` = `setUnitTactic(id, null)` (online.js sends a guest's click as `setTactic`; the enemy never sees your lamps). (2) **TAKE CONTROL** — `TacticWatch` shows a green `.hrlg-confirm.takectl` + `ALL MANUAL · N ON AUTO` (`.hrlg-allman`) beside the top of the list (`.hrlg-tacwatch-btns`, absolute, so the seven rows keep their room); the watch has its own 200 ms tick so it leaves at the turn handoff. (3) **ALL MANUAL** row under the Tactics menu's party list (`_ewTacticUnits` = fallen units too; battle.js `setUnitTactic` + online.js now let a FALLEN unit go back to MANUAL, never onto a Tactic). (4) battle.js `queueComputerAction` drops a queued AI step when the unit was on a Tactic at queue time and is MANUAL when it would begin (nothing spent; setUnitTactic's hand-back selects the unit). Kept: the TACTICS verb, the MANUAL row, the Mystery Dungeon chips. Proof `/mnt/project-files/auto-tactics-off-20261111/` (VS CPU + friendly room, both seats, WebGL2). Not done: no keyboard key for it; the lamp of an icon folded into "+N" is not shown (ALL MANUAL covers it).
- **During its turn.** hud.js `TacticWatch`: the command menu's spot shows "<name> · <TACTIC>", `aiTacticReason`, and the Tactic list (MANUAL = take control). The prompt bar is silent for a Tactic unit.
- **Online.** The host owns unit.tactic (plain unit data → state-sync). Guest picks emit `game-action {type:'setTactic'}`; host handler checks the unit is the sender's (any time, not only its turn). The guest's units on a Tactic are played by the host's AI like the whole-side Auto mode.

## THE SIGNATURE FAMILIES A–F (2026-10-23, mondo: "i want each race to have at least one spell family that is unique to itself ... think of each race as its own JRPG or Dark Souls boss") — data.js
- Every race id A–F has a family of its own. 32 new SPELL_FAMILIES rows (kind 'signature', `unique: '<race>'`, an
  `identity` {who, adj, look, vibe} block for the library's IDENTITY tab, so no SLB_IDENTITY_KITS entry in ui.js), placed
  right after the `doors` row, each appended to its race's RACE_FAMILIES list. 66 new spell rows (ids `sig*`) live in
  RACE_ABILITIES['<race>'] under a "THE SIGNATURE FAMILY" comment. The six families only one A–F race already carried
  (gambling, feline, internetaddiction, door, dragonabilities, fortunetelling) are now flagged `unique` too (no new rows).
  Sibling threads G–O and P–Z follow the same shape.
- Rules kept: no new statuses, no new engine keys (every row copies the key set of a shipped spell), apCost 1, tier I–II
  apply a status, tier III–IV are finishers (bonusVsStatus, no status). MP is the mana formula's, not the literal `cost`.
- TRAP: `randomTargets` and `splash` CANNOT sit on a literal SPELL_LIBRARY / RACE_ABILITIES row: the boot-time mana pass
  (`_applyManaCostFormula`, ~line 10630) calls spellRandomTargetsOf / spellSplashOf before `SPELL_RIDER_KINDS` is declared
  (TDZ) and data.js dies at load, taking the whole game with it. The riders stay upgrade-only (Blast / Extra Target) and
  the rider example row lives after the pass. The three rows that wanted them use chainProfile / splitBeam / barrage.
- The per-race list (names, kinds, statuses, finishers) is the HTML page delivered in the thread; the VFX pass is next.

## THE UNIQUE FAMILIES, G to O (2026-10-23, mondo: "each race to have at least one spell family that is unique to itself")
- One `kind: 'signature'` SPELL_FAMILIES row per race, `unique: '<race>'` (never borrowable, ★ in the codex), with an `identity` {who, adj, look, vibe} block for the library's IDENTITY tab. It sits FIRST in the race's RACE_FAMILIES list. 37 new families; the 9 single-race families that still said `unique: null` (streetsmarts, drivingskills, jellyfish, apeintelligence, tentacleappendages, unethicalscience, mecha, mothman, galacticfederation) now name their race (ki already did).
- The rows live in RACE_ABILITIES['<race>'] under a "UNIQUE FAMILY (2026-10-23)" comment, ids `go*` (A-F uses `sig*`). 81 new spells. Rules kept: existing statuses and engine keys only; T1/T2 apply the status, T3/T4 are finishers (bonusVsStatus, no status of their own), apCost 1, T4 cooldown 2. Each family is a setup + payoff pair (e.g. Rainspout Soaks → Grotesque Dive bonus vs Soaked, +dmgPerLevel from the perch).
- Moved (agreed with the "Shared spell family exclusions" thread): Excalibur Strike → excalibur (king arthur), Atomic Breath → kaijuatomic (kaiju), Fee Fi Fo Fum (raceTitanStep) → giant, Labyrinth Roar → minotaur. RACE_TREE rung swaps: goatman Labyrinth Roar → Treeline Scream, krampus → Krampus Chains.
- data.js fix: `spellRandomTargetsOf` / `spellSplashOf` read `_spellRiderKindOk` / `_spellRandomMax` (function declarations) instead of the consts, because the boot mana pass prices RACE_ABILITIES rows before those consts exist (a random-target row there threw "Cannot access 'SPELL_RIDER_KINDS' before initialization" and took the whole data.js down).
- Full list per race: the artifact "Unique families G-O" https://claude.ai/artifact/Nvu6Ua8Et28KfQfWzu9mgw (project-files unique-families/). All 85 rows cast on the real board (playwright probe, 2026-10-23). Orb of Light's T2 is "Plasma Loop" (P-Z owns "Solar Flare"); Necromancer's T3 goSoulHarvest is named "The Reaping" (A-F owns the spell name "Soul Harvest").

## THE SHARED FAMILY PASS (2026-10-23, thread "Shared spell family exclusions")
- mondo: "exclude certain spells from a race's spell families, to make them more accurate ... not every one of those needs to be available to everyone with the cosmic spell family". Filled data.js `RACE_SPELL_EXCLUDES` (the 2026-10-17 per-race toggle, was empty): 292 exclusions on 97 races across the shared families. No spell deleted, no families tag changed by this pass, no new rules or statuses.
- Rule of thumb used: a shared spell whose text names one race (Supernova "the orb", Cosmic Sight "The Watcher", Stoneform "the gargoyle", Plaguefield "except the necromancer") or that only fits some races (Lasso cowboy only per mondo, Pepper Spray / Taser / Lockdown off the Old-West sheriff, Gills off the firefighter) is off for the rest. Floor: every race keeps 12+ spells in its pool (door agent was already 12).
- Moves out of shared families were made by the unique-family sibling threads, each changing only that spell's families tag: Excalibur Strike → King Arthur, Atomic Breath → Kaiju, Fee Fi Fo Fum → Giant, Labyrinth Roar → Minotaur (G to O); Heat Vision → Superhero (P to Z). Siren Song and Shadow Realm stayed shared (rungs of the mermaid / demon) and got exclusions instead.
- data.js `flRacePool` (the Adaptable borrow window): a family spell is borrowed only from an owned race that learns it (raceFamilyMemberIds), so borrowing COSMIC from the Watcher never yields the orb's Supernova.
- Everything else already read the excludes: raceFamilyPoolIds → unitSpellPool (builder, forge, isTreeLegal), treeLegalSubset (old saves, the host's online kit check, map.js spawns), buildTreeLegalLoadout (CPU / random), raceDefaultKit, the codex dossier, the POOLS tab ✓ boxes. The per-family list with reasons is the delivery page in /mnt/project-files/shared-families/.

## THE P-Z SIGNATURE FAMILIES (2026-10-23, mondo: "i want each race to have at least one spell family that is unique to itself … think of each race as its own JRPG or Dark Souls boss … dont add any new status effects")
Thread "Unique race families P to Z" (siblings: A-F, G-O, "Shared spell family exclusions"). data.js only.
- Every race whose id starts P-Z has a family with `unique: '<race>'`. 26 NEW rows in SPELL_FAMILIES (inserted after the
  scarecrow row, `kind: 'signature'`, an `identity: {who, adj, look, vibe}` kit for the Spell Library IDENTITY tab), listed
  FIRST in that race's RACE_FAMILIES. The 11 families one P-Z race already carried alone (piracy, politics, football,
  mirrormagic, animalhandling, archery, sentai, vampiricabilties, arachnid, werewolf, zombie) just got `unique: '<race>'`
  (scarecrow already had it) — same convention as the A-F thread.
- 53 new rows, ids `pz*`, in each race's RACE_ABILITIES array (top of the array, under a SIGNATURE comment). Shape: a tier
  I-II SETUP that applies one existing status + a tier III-IV FINISHER with `bonusVsStatus` (×1.5) on it and no status of
  its own (NO SELF-COMBO). apCost 1; tier IV finishers carry cooldownRounds 2. Only existing kinds and riders (debuff,
  damage+chargeToTarget, aoe, line, pull, barrage, cross diamond, multiHit, lifeDrain, leapStrike (+aoeDmgPct splash),
  tackle, dash, summonUnit with summonDef.hitStatus, buff; unholyBonus, sneakBonus, onKillHealPct, ignoresLineOfSight,
  ignoreArmor, bonusHitsPerAdjacentAlly). Bleed got its first real appliers (sharkman, swordfighter).
- Moved: Heat Vision (raceLaserBeam) superheropowers → the superhero's `solarpowered` (antihero/sidekick lose it). NOT moved:
  Siren Song (mermaid's tier I rung) and Shadow Realm (the demon's capstone) — they stay shared.
- Shaman's Spirit Animal reuses summonDef key 'wolf' (no new art).
- The three leapStrike finishers (Down the Chimney, From the Ceiling, Abominable Ambush) keep the existing leap rule: the
  caster must stand higher than the target. Their descs say "From higher ground".
- Checked in a browser: every row cast through GAME.doSpell in the Spell Lab (scratch harness, not committed); finishers
  cast on a clean dummy and on one carrying their status ("⚗ Combo! … ×1.5" in the log).

## THE PVP PLAYTEST TARGETING FIXES (2026-10-23, mondo: "yes go ahead and do fixes for the guest and host findings")
From the 10-23 online PvP playtests (host + guest reports). Netcode and fog went to their own thread. PR #400 targeting
rules kept: a board click PICKS (✓), CONFIRM fires; an out-of-reach enemy is MOVE→CAST / MOVE→ATK.
- MOVE→ATK rows: battle.js `_getAttackApproachTargets(unit, have)` (the attack mirror of `_getSpellApproachTargets`; walk
  only, the farthest landing that reaches, fog-gated from the start tile). hud.js `_hrlgTargetBlades` adds them to the
  attack list; `attackHasReachableTarget` uses the same function, so the list and the lit ATTACK button agree.
- A board click on an out-of-reach enemy now PICKS it (`_boardApproachPick` → `selectTargetFromMenu`) instead of moving
  at once; the second click / CONFIRM walks and hits (`_moveThenAttack` / `_moveThenCast`, unchanged). The prompt reads
  "Move + attack X". An enemy nobody can reach is refused on the FIRST click ("X is out of reach this turn.",
  `_outOfReachLine`) and the mode stays armed.
- GUEST board clicks (online.js armed clickTile): `_ewGuestBoardPick` validates the click against the same rows before
  the guest's local pick. Before, a guest click on an enemy armed the TILE ("CONFIRM → (x,y)") and CONFIRM did nothing.
  A unit spell clicked off its list (empty tile, enemy out of reach) is refused and stays armed. Checked in two browsers
  (friendly room): guest MOVE→ATK hit 196 vs ≈201 shown, guest MOVE→CAST 299 vs ≈310.
- The CONFIRM row follows the pick: HorologeMenu moves its cursor to the ✓ row; Enter in the aim view fires CONFIRM
  (was: cancelled the floating CONFIRM / did nothing on an armed self-cast). An approach pick's CONFIRM reads
  "CONFIRM / MOVE→ATK" (or MOVE→CAST) on two lines.
- Previews from the landing tile: `approachCastFrom(unit,x,y,z)` (battle.js) gives the approach landing; the list's
  damage + hit %, the name-plate forecast (ui.js `getPendingDamagePreview`) and `forecastSpellPlan` (now also when only
  the height changes) all forecast from it. Hydraulic Crush 343 → 395 shown, real hit 393; Railgun MOVE→CAST row was 0.
- Status chips per target (ui.js `_getStatusPreviewLabels(spell, target)`): drops a status the target is immune to /
  absorbs (element affinity or passive) and marks a resisted one "½ CHANCE" (the existing halved apply chance).
- Online pause menu says "MENU · ONLINE · THE MATCH KEEPS GOING" instead of PAUSED.
- Not changed: lists open on the lowest-HP target (existing sort, asked mondo); the row slide-in lag is SwiftShader;
  ENDS TURN tag is intended; heals do get MOVE→CAST rows (the report's Divine Light case was not reproduced).

## FIRE ON OIL / GOO, EVERY SPELL KIND (2026-10-23, mondo: "Does using fireball on a target in goo or oil already make the body of liquid explode? If not it should.")
- Single-target spells (Fireball, Dragon Breath) already blew the whole connected slick (battle.js `_reactFireOil` via
  `triggerTerrainSpellReaction`). Nine fire / lightning spells did not, because their resolvers never called the dispatcher
  or painted the slick away first. Checked in a VS CPU match on the old code: Hellmouth, Solar Flare, Place Bomb, Fire for
  Effect, Nuclear Option, Extinction Event, Infernal Hurl, Wall of Fire and Firefly Swarm left the oil standing (or
  scorched it silently).
- Fix: the dispatcher now also runs off a barrage hit (per struck tile), a splitBeam's primary + split hits, a skyThrow's
  landing tile, a bomb blast (`detonateBomb`, the placer must be alive), and a delayed detonation (state.js, before the
  crater's leaveTerrain). `igniteOilBeforePaint(caster, spell, x, y)` runs at every leaveTerrain / terrainCreate paint
  site, so a slick under a scorch / lava paint goes up before it is covered. No new rules: these resolvers now get ALL the
  existing reactions (conduction, flash-freeze, forest fire, crystal) like every other damage resolver.
- "Goo" = the Black Goo's ooze terrain `swamp` (oil family, liquidFamilyOf 'oil'); the charred slick takes the normal
  3-round terrain timer back to the map's own ground.

## ICE SHATTER: SLAMS + HARD LANDINGS (2026-10-23, mondo picked "Slams + hard landings" on "Which physical abilities should shatter ice into water?")
- battle.js `spellShattersIce(spell)`: physical damage, not ice element, not a wall (terrainCreate / monument), and a
  leapStrike / skyDrop / skySlam kind or any `terrainDeform` crater maker (~25 rows: Ground Slam, Tremor Stomp, Cataclysm
  Stomp, Cosmic Slam, Colossal Crush, Quake, Titan Drop, Seismic Leap, Stone Drop, Predator Drop ...). Runs at the top of
  `triggerTerrainSpellReaction`: only the STRUCK ice tiles become shallow `water` (`shatterIceAt`), on the 3-round timer.
  skyDrop / skySlam / leapStrike now call the dispatcher (they never did), so their ice/water/fire reactions work too.
- Hard landing: state.js `applyFallDamage` with `opts.byEnemy` (knockbacks, Big Kick off a ledge, trapdoors, groundings)
  cracks the ice under the body after the damage. `resolveForcedSlide` checks `hardLandingCracksIce` first and passes
  noGlide to the chain AND its forecast, so the body stays in the hole. A sky throw from fall-damage height (carry 4, so
  any flat throw) onto ice cracks it, no glide, forecast matches. Own jumps / walks off a ledge leave ice whole.
- Checked in a browser (VS CPU, Football Stadium): Ground Slam 3 tiles, Tremor Stomp 3, Colossal Crush 1, Infernal Hurl
  + To the Moon landings 1, a byEnemy fall 1; Glacial Slam and Sasquatch Smash left the ice whole.

## THE HAND PAN LEAVES THE TWO-SHOT (2026-10-23, mondo: "panning the camera moves the camera angle real low to the ground as i pan across the map") — battle.js, state.js
- Cause: a hand pan is `camera.snap({x, y, zoom})`; snap never left a menu two-shot (target pick, quick list, the attack hold after a basic attack), so the pan slid the shot's low pitch (MENU_CAM_TILT 50-66), its close zoom and its raised focal (the pair's chest) across the whole map. moveTo already leaves the shot for every programmatic move ("a pan ... never inherits the low angle") — the hand pan was the gap. Plain tactical pans on Shasta / Giza arenas and full Mount Shasta were already level (browser probe); THE CLEAR BOARD crane and THE NEAR BODY rise only ever lift the eye and are untouched.
- Fix: `camera._leaveMenuShotForPan()` (battle.js, beside snap): drops `_menuShot` + `_menuAtk` (and its ease-out timer), takes back the shot's home tilt + zoom, keeps the yaw the player is looking along, latches the pan focal at `_naturalElevAt` (the board under the focal). Called by state.js `_panBegin` (left-drag pan, before it reads `_panStartZoom`) and by snap for any other hand pan (edge pan, one-finger touch). A right-drag orbit already adopts the player's own angle (snap with tilt/yaw). Viewer-local camera: nothing to relay.

## HOMOSAPIEN OUT, DOOR AGENT DEFAULT (2026-10-23, mondo)
mondo: "take homosapien out of the game anyway since it is so plain. door agent should be the default for story mode
and create a character should be accessed through door agent as well instead of homosapien."
- `homosapien` is out of data.js `AVAILABLE_RACES` and `ACCT_STARTER_UNITS` (and the server.js fallback literals), so it
  is gone from the roster wall, the shop, the codex, random/CPU/Balance Lab/AI-training pools, Mystery Dungeon and the
  underworld walker pool. Its data rows (stats, spells, finisher, lore, the 3D model) stay: the werewolf's day form wears
  the Homosapien model, and old saves still draw.
- `DEFAULT_IDENTITY.race`, every `|| 'homosapien'` fallback, `MD_STARTER_RACES`, the Challenge creator's default and the
  mirror's look (`hqPartyOfficer` look mode, map.js `_hqAvatar`) are the DOOR Agent now.
- The creator: the forge's GEAR → CHARACTER CREATOR works on a DOOR Agent slot (not Homosapien); the mirror / intake stage
  shows the DOOR Agent. state.js `ensurePartyMeta` repair and the match preload keep / warm a DOOR Agent look too.
- Old saved teams are never touched: state.js `teamRemovedRaces(races)` (a race RACE_PROFILES knows that AVAILABLE_RACES
  dropped) flags them — REMOVED on the forge slot, a note on the archive card, "Out of the game" on the squad desk — and they
  cannot start / deploy until the unit is swapped out. The host refuses a guest sheet with one (online.js).
- Left as is (flagged to mondo): the Disaster City harbour angler NPC still stands as a plain human (it can't be fought).

## FLANKED / BACKSTAB SHOW THEIR MULTIPLIER (2026-10-23, mondo: "flanked and backstab do bonus damage right? they should have the amount next to their floating number like "Flanked X1.25"") — battle.js, three-renderer.js
- They do: basic attacks only, battle.js `FACING_BACK_DMG_MULT` 1.25 (back arc, also can't be dodged) and `FACING_SIDE_DMG_MULT` 1.10
  (side arc), via `getFacingDamageMult`. Spells get no facing bonus, except the door rear rider (`state._doorRearCast`, priced as a back hit).
- doAttack's pops now read `BACKSTAB ×1.25` (kind `crit`) and `FLANKED ×1.1` (kind `counter`), built from `_facingMult`, so a retune shows the
  new number. The door rear rider's pop reads `🚪 REAR ×1.25`. Kinds, colours and the UI Maker look are unchanged; the UI Maker float preview
  samples (FLOAT_PREV_BEATS / FLOAT_KIND_SAMPLE) match. Online: the pops ride the existing floating-text relay.
- Browser-checked in a VS-CPU Arena match: /mnt/project-files/flank-backstab/flanked_backstab_multiplier.jpg.

## WEAK RACES II — Grey, Djinn, Gnome, Ringmaster (2026-10-23, mondo picked the three fixes)
- Report: hand match vs CPU + Balance Lab (all four on one team won 4.7%), https://claude.ai/artifact/P159GAtjGKrTGzquEvyVgA
- CPU (ai.js): summons score by their life damage (bite = summonDef.dmg + ½ spell power × 1+hits/2 rounds, max 4 ×
  reach × 0.7, + 20/hit body) with the old flat 150/70 as the floor; traps (placeTrap) and step mines (deployObject
  detonateOnStep) score by `_trapHitValue` (P an enemy steps on it × the hit + its status) with the old flat as floor;
  `statusSetupValue` credits a near-certain payoff (teammate with ap left this round, or the caster's own next turn
  from a zone that lasts ≥2 rounds) at AI_TUNE.statusSetupSure 0.6 (NOT a trained key; the trained 0.115 stays for
  the rest). `_aiStatusBlocked`: ccDenialValue / statusSetupValue give 0 for a status the target's passive blocks.
- Spells (data.js): Ankle Biter 80→110 + Garden Shears 130→170, both spellType anomaly (gnome STAB); Scrap Mine blast
  100→140 (goblin shares it); Tissue Sample range 2→4.
- Stats: Grey SPD 48→60 (walks 2), Djinn HP 324→480. Nothing else.

## ONE ROUND = ONE TURN + CUBE VS KEYS REPORT FIXES (2026-10-23, mondo: "a 1 round status means the unit has to actually have at least 1 turn with that status effect. but not take aim ... root definitely needs to not go away just because the round ends")
- Report: https://claude.ai/artifact/S3RPjrYtgW8wQvSPFEweZX (Cube vs Keys matchup). Key carrying unchanged: any unit on
  any team carries a Key (mondo).
- battle.js `_statusLandsAfterTurn(u)`: during a blitz action phase, a unit whose turn this round is active, done
  (ap 0), skipped (stun/freeze) or already taken (`u._turnRound === state.round`, stamped in maybeAdvanceTurn) has
  already used this round. A status landing on it (`applyStatusPayload` → `_markStatusFresh`, `u._stFresh[key] =
  round`) or a stat stage (`statStageMods` row `fr: round`) skips THIS round's end-of-round tick in
  `_tickAllStatusDurations`, so it is still on for the unit's next turn. A status that lands before the unit acts
  ticks as before. End-of-round effects (no active unit) and Strike RT are unchanged. Take Aim is a delayed mark,
  not a status: still lands at end of round.
- Side effects (flagged to mondo): a self-buff cast in the unit's own turn (Camouflage, etc.) now lasts through its
  next turn; a 1-round stun/freeze that lands after the target acted costs it the next turn.
- Encore: kind meta `encore: { minRange: 1, allyOnly, fogExempt }` (was self-cast, so the UI armed "Self Target" and
  the engine refused self = never castable). `spellTargetUsableOn`: another ally that has finished (ap 0) and has
  not had Encore this round. hud.js spellTargetMode 'Single Ally'. Checked in a browser: cast on Bigfoot, it acted
  again.
- three-renderer `_refreshHoverOnCameraMove`: a list / click pick (`pendingTarget` without `viaHover`) is never
  re-aimed by the camera swinging under a still mouse (Psychic Beam CONFIRM named a tile).
- clickTile fog gate lets Far Sight (`remoteView`) pick a fogged lit tile (its whole job; the kind is fogExempt).
- hud.js Attack list: the enemy Cube inside reach but with terrain in the way / out of team sight lists greyed
  with "TERRAIN IN THE WAY" / "OUT OF SIGHT" instead of being missing. Non-portrait rows read "HP 55% · 1t".

## THE HIDDEN KEYS + KEYS VS KEYS FIXES (UNDONE 2026-10-28 except the fixes, see THE KEYS SHOWN AGAIN) (2026-10-23, mondo: an enemy dropping or picking up a Key must not show for the other side; the Inspect may show but must look the same found or not; the Key animation only for the searcher)
- Report: https://claude.ai/artifact/8siq43vA1JeYEszPMUpMyk (Keys vs Keys matchup).
- map.js `keysHiddenFor(p)`: this screen must not show team p's Keys (online: the other seat; VS CPU / hotseat: the
  team not at the controls; dev auto-sim and match end show all). `shownCarriedKeys(p)` (count or null),
  `addKeyLog(msg, p)` (an `addLog` entry flagged `kp`, printed only on team p's screen; battle.js `_logKeyHidden`,
  used by `_logVisible`, hud.js CombatLog and ui.js renderLog / combat-log builder, fog or no fog).
- `_inspectFootprintAt`: "X inspects N tiles around Y." is public; "Inspection uncovers…" / "Nothing found here." are
  addKeyLog. The celebration is `_presentKeyFind` → `_playKeyFindLocal` (float, KEY SECURED banner, close-up, chime,
  shake) under `window._ewNoRelay`, so online.js relays none of it; a guest unit's find goes to the guest alone as
  relay `key-private`. `addEntropy(..., 'hourglass')` skips the flying orbs when hidden.
- Drops (`dropHourglassesFromUnit`): only the dropper's team sees the Keys on the ground and the drop line.
  Rustle / steal lines stay public (both sides are in it).
- Hidden on the other side: scoreboard count shows "?/N" (hud + ui sidebar), its Keys left out of the shown ARENA
  score (the round-limit decision still counts them), KEY+ chip, plate badge, "Carrying ×N" / Key Charge status rows,
  the Key Charge MOV on cards. NOT hidden (rules, flagged to mondo): the forecast vs a carrier includes Key Charge,
  its move range includes the MOV bonus, the Entropy gauge rises 2 per Key, the state-sync still carries the data.
- Far Sight: no ally list / pre-pick (`_tileOnlyKinds` + setTool free aim skip `remoteView`), "FAR SIGHT — CLICK A
  TILE TO SEARCH", desc says "4 steps" and "the turn's one cast". clickTile fog gate also passes any fogExempt
  tile-targeted kind.
- hud.js CONFIRM chip reads "MOVE→CAST · <pick>" when the spell pick walks first (cached per pick).
- battle.js `_ewGuestBoardPick`: a guest tile cast (Gravity Well) outside reach with no approach step, or on a fogged
  tile its kind can't cast into, is refused with the solo click's line (was armed, then the host said out of range).
- `_forecastConduction`: the damage kind's forecast adds the lightning-water reaction (`_reactLightningWater` math,
  allies included) with a "⚡ WATER CONDUCTS" badge. Checked: forecast 476 / 220 = the cast.

## ANTI-GRAVITY: big bodies move in Low Gravity (2026-10-23)
mondo: "i think there's like an antigravity zone spell ... that should make it to where usually immovable enemies (the big
ones) are able to be displaced like any other enemy. see if there are maybe a couple other spells that could be applied to,
or maybe its a status effect already".
- The spell is Low Gravity (`sharedLowGravity`, a 3×3 `gravityField: 'weak'` zone, 3 rounds; martian / grey / annunaki
  pools). No status made a body weightless before; no new status was added.
- battle.js `isUnitWeightless(unit, spell)` / `getUnitDisplaceWeightClass(unit, spell)`: a body standing in a weak gravity
  field, or moved by a spell row flagged `weightless: true`, counts as MEDIUM for displacement (heavy loses the -1, colossal
  is no longer 0). `getUnitPushDistance(unit, dist, kind, spell)` reads it, so every push / pull / fling / bomb knock /
  bowling pin / storm fling / gust lane / rising-ground shove and every forecast agree. Fall damage, crash-through power and
  the codex class keep the real weight. Anchoring passives (Windborne, Mountainborn) and Clash still hold.
- `weightless: true` rows: Telekinetic Slam (pull) and Black Hole (aoePull). Lift-and-throw (skyThrow) already grabbed any
  weight, so nothing changed there.
- Not done (flagged): Levitating (Fairy Dust etc.) does NOT make a body weightless, since it is only ever an ally buff and it
  would have made your own big units easier for the enemy to shove. Gravity Well (tier 1) stays weight-bound.

### MOVE TOWARDS counts the hop tiles (2026-10-23)
mondo: "clicking move towards on a tile outside of my spell range still only moves me one tile at a time ... It needs
to move me to the edge of my range closest to the tile i clicked". battle.js `findMoveTowardsTile` (tile quick menu's
Move towards, Move-mode click past the range, its hover ghost) skipped every getMoveTiles tile flagged `_jump`, and
getMoveTiles flags every tile whose walk includes a hop (a step of more than one level: off a wall top, down a pyramid
side) plus every tile past it. Those tiles are lit and a Move click walks to them with the same doMove, so a unit on a
ledge could only shuffle along it (Pyramids of Giza wall top: G3 clicked from F7 → G7, one tile, while G5 below was
lit), or got no Move towards at all. Now only `_takeoff` tiles are skipped; the standalone leap (getJumpTiles/doJump)
stays its own verb. Browser-proved on Pyramids of Giza: same click now lands on G5. Screenshot
/mnt/project-files/move-towards-ledge/. The unit-target chase (hud.js `_bestTowardStep`) already counted them.
findSpellApproachTile / _findSelfNovaApproachTile (MOVE→CAST) still skip hop tiles — left as they were.

Follow-up (same day, mondo's same-kind-gaps rule): the move-then-act finders now count hop tiles too — findSpellApproachTile
(MOVE→CAST rows, board pick, quick menus), _findSelfNovaApproachTile, TargetQuery.hasReachableTarget (the Abilities
button), findInspectApproachTile and findCaptureDoorApproachTile skip only `_takeoff`. findAttackApproachTile already
counted them. Browser-proved: Sedan on the Pyramids wall top, enemy on H8 below → before "No targets in range", after a
MOVE→CAST row that steps off the wall to G7 and lands the punch. Mystery Dungeon companion steps (_mdGuardRegroup,
_mdStepToward) and ai.js left as they were.

## DROWNING NEEDS DEEP WATER (2026-10-23, mondo: "loch ness used long neck and it caused drowning on one of my units, but my unit wasnt in deep water ... Make it to where drowning can only take place in deep water")
Cause: Long Neck (`goLongNeck`, Loch Ness signature) carried `statusEffects: [{ id: 'drowning' }]`, and the pull branch
applied it wherever the victim landed. The tick already cleared it off dry land at round end, but until then the unit
wore DRW (-1 MOV, Out of the Loch's bonus). Fix: map.js `unitCanDrownHere(unit)` (deep_water tile, grounded, not
`unitIsDeepWaterAdapted`) gates every Drowning status in battle.js `applyStatusPayload` (a quiet skip); ai.js
`_mirrorStatusValue` mirrors it. Long Neck keeps its damage + 2-tile pull; it drowns only a victim that ends up in deep
water. Audit: Long Neck is the only spell row that applies Drowning; Walk the Plank / Great Flood / Enlil's Deluge drown
through the deep-water terrain (resolveTileArrival / TERRAIN_RULES.deep_water), which already checked the tile.
Swimmers (siren, kraken, Loch Ness, snorkel...) no longer take a spell's Drowning in deep water either, matching the
terrain rule. Browser before/after: /mnt/project-files/drowning/.

## ONE TILE A SCAN + RANDOM KEYS — 2026-10-23 (mondo)
mondo: "inspect shouldnt grow with vision, it should only be 1 tile at a time for everyone. But some units can still
have longer inspect ranges. Also let's make the keys completely random on the whole board, not any rules like have to
be 2 tiles apart."
- state.js `getInspectTileCount` returns 1 (was the unit's VISION), so battle.js `getInspectFootprint` is the picked
  tile alone, for Inspect and Far Sight alike. REACH is untouched: `getEffectiveInspect` = RACE_KITS `inspect` (2 for
  Android, Shadow Entity, Reptilian, Annunaki, Men in Black, Marksman, Door Agent, Halfdemon, Vampire, Cosmic Wraith,
  Chosen One, Ghoul, Barbarella, Quarterback, Robinhood, Symbiote), the scanner trait (+1), gear `inspectBonus`, and
  Far Sight's remote search (4). No new reach was added.
- battle.js `randomizeSharedObjectives`: Keys go to an evenly shuffled pick (`_shuffleKeySpots`, engineRng) over the
  WHOLE board. REMOVED: the 2-tile Key spacing (`canPlaceHourglassAt`) and the centre-columns-first pass. KEPT:
  passable tile, reachable by walking from the units' start tiles (the 10-06 flood, which also skips the Cube tiles),
  no unit on it, one Key per tile, the per-floor split when a layout has floors. The round-10 top-up
  (`spawnPeriodicHourglasses`, non-fixed pools only) is whole-board too.
- ai.js search map: every open unscanned tile is equally likely now (no spacing exclusion around seen Keys, no centre
  prior; `searchCenterPrior_v1` stays in the registry but has no effect), and the expected find of one Inspect is one tile.
- Tutorial: the Arena lesson's KEY step and WIN BY KEYS' INSPECT step re-worded; the last Key is now "on a tile next to
  the marked tile".

## CUBE VS KEYS FIXES, PART 2 (2026-10-23)
- Report: https://claude.ai/artifact/S3RPjrYtgW8wQvSPFEweZX. PR #449 took the first batch; this is the rest that was not
  owned by the shared-bugs thread.
- **Refund camera (online).** battle.js softResetToUnit called the bare `armActionCamSettle`, so online.js's
  `window._armActionCamSettle` wrapper (the `cam-action-settle` relay) never ran: the guest replayed every action shot
  and then sat in the target close-up, which a press refund made last the whole turn. Both hold branches now call the
  window copy; the full return and the TPS return (the host's own unit) send the guest the settle alone
  (`window._ewRelayCamSettle`). Checked offline (the settle + relay fire on CPU actions, no errors), not in a two-seat match.
- **THE SEARCH MAP.** `state.scannedByPlayer` was wiped 0.7 s after every Inspect (the scan fade), so nothing remembered
  which tiles a team searched (ai.js's "own scanned tiles" reads it too and has always seen it empty; left alone, flagged).
  New `state.searchedByPlayer[p]`: every tile p's Inspect / Far Sight footprint covered (`_inspectFootprintAt`). A tile
  a unit dies on (or a capture door / EXIT takes it) is forgotten for both sides (`forgetSearchedTile`, every time, Keys or
  not, so it tells nobody a carrier fell). While the viewer's own unit aims Inspect or Far Sight: the hovered tile's real
  footprint (getInspectFootprint; one tile since PR #467) is a solid teal plate (`searchFoot`, dims the reach),
  the team's searched tiles a grey wash (`searchMap`). battle.js `syncSearchMap` (hover: updateHoveredTarget; mode:
  ui.js renderBoard). Online: the host sends the guest only the guest's own set (online.js `_guestTrapFilter`).
- "+N KEY" floats as `pickup` (gold) instead of `streak` (hit-word red).
- Already fixed on main before this pass: the two seats' load-screen / CASE CLOSED year (seeded by the match id).
- (The round-10 Key top-up that cleared the searched tiles is gone, see below.)

## CPU SEARCH MEMORY + NO KEY TOP-UP (2026-10-23, mondo)
mondo: "yes it should remember, and lets also get rid of the round 10 key top up".
- ai.js reads the searched tiles through `_aiSearched(st, p)` = `state.searchedByPlayer[p]` (was scannedByPlayer, always
  empty after the scan fade): the search map, the fallback Inspect pick, the Keys objective pool, Far Sight's pick and
  the win-clock cache key.
- REMOVED: `spawnPeriodicHourglasses` and its round-10 call. It never reshuffled Keys; it ADDED up to 3 new Keys (at most
  6 loose on the ground) once, at round 10, only in a mode without a fixed Key pool. Arena pins keySpawnCount 5 /
  keysToWin 5 (fixedPool), so it never ran in Arena; it could only run in a match with no multiplayer mode set.

## WEAK RACES 2: Symbiote, Bunny Girl, Bee Queen, Wizard (2026-10-23, mondo "sure lets do both")
Study + lab report: https://claude.ai/artifact/DEtZE2J3xJzUBSXzN4Hp9L (screenshots in project files weak-races-2/).
Lab, all four on one team vs random CPU teams (code at PR #442): baseline 17.1% (245 games), spells only 13.9%
(244), spells + these stats 33.6% (304). mondo picked both.
- Spells (data.js): A Thousand Stings 10x17 -> 10x30, Dead Man's Hand 4x34 -> 4x50, Magic Missile 5x27 -> 5x40.
  calcDamageResolution takes armour off EVERY hit (35% soak floor), so multi-hit rows did far less than one hit of the
  same total. Static Shock Jammed 1 -> 2 rounds, Misdirection Blind 1 -> 2 rounds: a 1-round status ticks off at the
  end of the round it was cast in, so a caster who acts after its target wasted it. Static Shock (lightning family)
  and Misdirection (trickery family) change for every race that rolls them.
- Stats (RACE_BASE_STATS): Symbiote HP 690 -> 900, SPD 79 -> 90 (move 2 -> 3); Bunny Girl HP 666 -> 900; Bee Queen
  HP 867 -> 1000, MP 146 -> 220; Wizard HP 349 -> 450, DEF 15 -> 40, SPD 23 -> 50 (move 1 -> 2).

## WIPEOUT vs CUBE MATCHUP FIXES (2026-10-23, mondo: "fix the most prominent individual issues found in each one")
Report: https://claude.ai/artifact/CWTojTHQLaLz8Jz6tqAeKF (copy /mnt/project-files/matchup-wipeout-vs-cube/). Existing rules only.
- MARTYR'S TALISMAN IN THE FORECAST (top issue: rows said lethal, the target lived at 1 HP four times). battle.js
  `talismanReady(u)` (gear hook `surviveLethalOnce`, not `_talismanSpent`); `forecastHitOnUnit` caps a lethal hit at
  hp-1 and returns `talisman`; `forecastSpellPlan` / `forecastBanePlan` tag the unit 'talisman' and spend the save once
  per plan (`_fcTalismanUsed`, cleared at start and in finally) so a second hit in the same plan is lethal again;
  `forecastBasicAttack` returns `endures`. ui.js `predictDamageToUnit(..., out)` fills `out.endures` / `out.blocked`;
  `_FC_TAG_TEXT.talisman` = "✨ TALISMAN · SURVIVES AT 1"; fallback intent badges show it instead of LETHAL. hud.js target
  rows add "✨ SURVIVES AT 1" to the note and show PROTECTED / OUT OF REACH / GUARDED in place of a blank number.
- ATTACK LIT WITH NOTHING TO HIT: state.js `getActionPanelCache` uses `_getAttackValidTargets(unit, {combatOnly:true})`
  when the list exists; turret / deployed / seed fallbacks only without it; a building in reach no longer lights ATTACK
  (buildings are not basic-attack targets). The Downtown case was already fixed by PR #444.
- DOWNTOWN TOWER CAMERA: the tower is a GLB prop (`nr_building:building_5`) standing on 9-high columns, so grid columns
  missed its upper storeys. three-renderer.js `tallSceneryTopAt(wx, wz)` reads room-piece boxes 1-10 tiles across that
  rise 1.5+ tiles over their column (re-read every 3 s for the first 60 s); three-camera.js `_solidGroundYWorld` and
  battle.js `_menuCamOccl` treat them as solid to the roof. `_menuShotPose` also tries two very wide swings (+56/+84 over
  the normal swing, cost 1.2, drops ≤16) only while every nearer pose is blocked. `_menuCamSolve` walks the sight lines
  from the eye AFTER THE CLEAR FRAME slide (three-camera.js sync slides the eye by fa.cx/fa.cy at the focal's depth): from
  the unslid eye a caster against the tower's corner read as clear. Before/after: /mnt/project-files/wipeout-vs-cube-fixes/.
- METEOR COOLDOWN: Meteor, Requiem and Tidal Slam say "Cooldown: 2 rounds" but carried none: `_applyManaCostFormula`
  priced them under 80 before `_applyBaselineCooldowns` (cost ≥ 80 → 2) ran, then the tier ladder set 100. Pinned
  `cooldownRounds: 2` on the three rows (every "Cooldown: N rounds" text now matches its row).
- Small: element-terrain "Air" callout/log reads "IN THE AIR" / "up in the open air"; squad desk text names the
  4v4/5v5 switch; online.js `_spellCycleTargets` / `_spellCycleIndex` are guest-local (skip list + `_guestUIKeys`).
- Not reproduced / left: Stampede on a flyer (path may not have crossed it), Tornado triple fling, Overwatch, flyer over a
  ground unit (existing rule), height counting as range (rule), Meteor MOVE→CAST farthest tile (existing rule), Ki Wave
  rows. Already fixed on main: Cube row "HP NN%" (U01), 1-round statuses (U05). The shared-bugs thread (PR #470) owns the
  round skip, MOVE→CAST numbers, CONFIRM chip, sliding rows, labels over the HUD, guest timer result.

## THE CRATER FLOOR + THE FISSURE GAP (2026-10-24, mondo: "i want the max tiles any spell can sink the ground to be 2, except for fissure which should actually make a gap in the map all the way down to the bottom lava layer, dont use that texture that it uses now")
- **Crater floor:** data.js `TERRAIN_RESHAPE_CONFIG.spellSinkMax: 2`. battle.js `spellSinkFloorAt(x, y, curH)` = the
  cell's height before the first spell deformed it (`state.deformedTiles[k]`, else its current/base height) minus 2,
  never under `minHeight`. `applyTerrainDeform` clamps every negative delta to that floor, so stacked Meteors / Ground
  Slams / Flat Earth stop 2 below the original ground. The preview (pushChange) uses the same floor. Build/Dig (the
  block actions) do not go through applyTerrainDeform and are untouched.
- **Fissure gap:** SHARED_FISSURE carries `terrainDeform: { toBed: true }` (still `kind: terrainCreate`,
  `terrainType: 'lava'`, 3 tiles, orientable, Stagger). `toBed` drops each cell to `minHeight` (the bed: lava on
  MF_DELTA_STRATA boards), records the removed blocks in the row's `cut`, skips the surface paint, and marks
  `state.gapTiles[k]` + `state.paintedTiles[k]`. The 3-round timer carries `cut`; map.js revertTerrainTimer rebuilds the
  column from it and clears gapTiles, so the gap closes like every other battle terrain change (until mondo picks the
  permanent-height rule). Units on a cut cell ride down with the existing deform rule.
- **Field-arena look:** three-renderer.js `_fieldDeformPlan(..., gap)` makes gap cells a flat-bottomed slot instead of
  a bowl (`isGap`), `_fieldDeformMesh` snaps vertices within `FIELD_GAP_SNAP` (0.34 tile) onto the gap edge for a
  straight cut, and `_fieldStrataBuild` adds inward rock faces on every gap side whose neighbour isn't a gap. The lava
  bottom is the existing painted-tile lava skin + glow. Kill-switch `window.EW_NO_FIELD_GAP`. Plain state keys ride
  the state-sync, so the guest sees the same gap.

## PvP playtest fixes (2026-10-24, thread "PvP playtest")

From the 10-24 two-seat playtest (report https://claude.ai/artifact/6eCz5YkErHgFJVkhBY1tAE), mondo's answers:
- **Guest timeouts are logged:** battle.js `_shotClockExpired` on the GUEST no longer writes its own line (the host's next
  snapshot replaced it, so it never showed); the guest's END TURN carries `timeout: true` (`state._shotClockTimeoutEnd`)
  and online.js `'triggerEndTurn'` writes "⏱ Shot clock! X's turn ends automatically." + the TIME! float on the host.
- **The podium never reaches the guest:** `_stageVictoryPodium` revives and lines up the viewer's cast in place; the host
  kept broadcasting, so the guest's result said "4 v 3 STANDING" and its Export Last Match had a dead unit alive.
  `window._ewPodiumStaged()` → online.js `_broadcastState` sends nothing while the podium is up. The host FIRST flushes
  the final snapshot (`window._ewFlushFinalSync`, called at the top of the podium staging, cancels the 50 ms throttle):
  without it the guest never got `winner` and sat on the last round with no result screen.
- **The press line reaches the guest:** `_pressDialogueLine(res)` (the "+2 AP — Free action!" dialogue) is relayed as
  `'press-feedback'` (online.js wraps `_showPressFeedback`); fogged presses stay silent. The press itself shows only AFTER
  the hit (mondo: a pre-hit +2 would give away the crit).
- **The damage chip:** hud.js `_hrlgDmgChip` — colour only, so it never spills out of the target row: green when even the
  low roll kills, gold with "?" when only the high roll does, red otherwise. ui.js `predictDamageToUnit` out carries
  `heal`, `min`, `max`. (A first try with LETHAL / MAY KILL words and the absorb heal on the chip overflowed the row.)
- Checked, already right: an absorbed element part blocks the press (`_pressHitInfo`), and the row's red ! was the absorb
  warning; walking off a drop already tints the tile hazard, badges the move ghost with the damage and labels the tile
  menu "Move here (−N HP)".

## SAND WALKS LIKE GROUND + THE GROUND CHIPS (2026-10-24)
mondo: "Just take away the mov-2 property from desert, that is what was causing my ice queen bug where it could only
jump ... There was nothing to indicate that the sand was affecting me negatively. That needs to show just like the
attack and defense stages show."
- data.js TERRAIN_RULES.desert.moveCost 2 → 1. Confirmed the bug in the browser on The Bermuda Triangle Arena (all sand):
  Ice Queen is MOV 1, so with sand at 2 per tile she had 0 walk tiles (only Jump); now 2. Other units on that board went
  from 3-5 tiles to 19-30. Desert still heals ×0.7 and still counts as earth home ground; desert-adapted races keep their
  full-heal on it. unitIsDesertAdapted's move line in getTerrainMoveCost is now a no-op (kept).
- Movement on terrain was never a stat change: getTerrainMoveCost charges a cost per tile ENTERED (forest/mountain/rocks/
  oil/bog 2, lava 3 ...), which is why no MOV number ever moved. state.js getTerrainStatChips (beside getWeatherStatChips)
  now shows it: "<glyph> MOV COST N" (red) while the body stands on ground that costs it more than 1 (the engine's own
  read for THIS body: boots, wings, adaptations, a cost-adding object), plus the race's terrain affinity stats
  (getTerrainPreferenceModifier, e.g. Anubis/Fallen Angel on sand "🏜 ATK+8", "🏜 M ATK+5", green), which were also
  invisible. A flyer up in the air gets no cost chip (the engine walks it through air at 1). Shown in the unit card /
  quick-menu chips (hud.js _hrlgStatusChips) and the nameplate badge row (three-renderer _plateStatusBadgesHtml; the
  badge serial hashes the chip keys so a repaint of the ground under a still unit refreshes it). Client-side read of
  synced state: the guest sees the same chips.
- Screens: /mnt/project-files/sand-move/.

## THE TIME COP (2026-10-24, mondo)
mondo: "a unit that was a time cop, and depending on their ability they use they are either a sheriff, a cop, or a
future cop (the ones in cyberpunk city)". Proposal shown first, then he picked "look stays until next ability".
- Race `time cop` (male only). Stats, reach 2, ranged class, physique, Point Blank passive, price and the Book 'Em
  finisher are all the Police Officer's. RACE_ABILITIES is empty; no signature family (flagged to mondo).
  Not placed in story / capture (no biomes, no POINT_OF_ENTRY); lore falls back to "File pending".
- Families: policetraining, cowboyskills, marksmanship, cyberpunkweapons, advancedtechnology. RACE_TREE, two picks
  a rung: Nightstick / Taser Bolt, Taser / Long Rifle, Slap Leather / Classified Weapon, High Noon / Railgun.
- Looks: sprites.js TIME_COP_LOOKS {cop, sheriff, future} are the _spriteOverride keys; RACE_MODELS_3D['time cop'].male
  is the black police officer rig with overrideForms → itself, the western_sherrif rig, the cyberpunk_police_officer rig.
  battle.js UNIT_ANIM_OVERRIDES['time cop'].castSprite picks by the cast spell's family (policetraining = cop,
  cowboyskills/marksmanship = sheriff, cyberpunkweapons/advancedtechnology = future); any other family returns null
  and leaves the look. No revertAfter, so the look persists through moves and basic attacks. Online: rides the synced
  `_spriteOverride` like the honda civic; decoys copy it.
- 2026-10-27 (mondo: "make the time cop show as the future cop by default to separate it from the police officer"):
  RACE_MODELS_3D['time cop'].male is now the cyberpunk_police_officer rig (overrideForms → the black police officer
  rig, the sheriff rig, itself). The 2D sprite / portrait stay the police officer png (no future-cop 2D art on R2).

## THE UFO FORM (2026-10-27, mondo)
mondo: "can we make the grey or any other race with ufo spell family turn into the UFO similar to how the time cop
transforms with his spells ... treat the UFO like the seraphim or occulus where you give it custom animations like
spinning and stuff for the spells". Looks only, no rule touched.
- Who: every race whose RACE_FAMILIES lists 'ufo' (today the grey and the martian). battle.js wires them after the
  UNIT_ANIM_OVERRIDES literal (a race with its own override row keeps it): a cast from the 'ufo' family sets
  `_spriteOverride` to sprites.js ufoFormLook (the race's 2D sprite + '#ufo'); a cast from any other family sets the
  plain sprite url back (only when an override is on). No revertAfter: like the Time Cop the look stays until the next
  cast. map.js resetUnitPowerState drops it on respawn.
- Model: sprites.js UFO_FORM_3D = the Triangle UFO already on R2 (Assets/misc, the horizon patrol / VFX saucer),
  heightRatio 0.6 (about a tile across), transformFx (the shock ring) on both swaps. wireUfoForm adds overrideForms
  {base url → the race def, base url#ufo → UFO_FORM_3D} to every gender def of the race.
- three-renderer.js procRig 'ufoCraft' (THE PROCEDURAL RIGS): ewUfoRoot (hover offset + tilt) › ewUfoSpin (hull
  spin) › ewUfoNose (the file's point is on −Z, turned to +Z) › mesh, plus ewUfoBeam (the tractor beam, an additive
  cone hung after the twins by _procRigAttachBeam via _procRigAttachEye) and a hidden zero-area floor point
  UFO_HOVER below the hull so the measured height includes the hover. _procRigFor now also reads overrideForms defs.
  Clips in _UFO_POSES (≤ 1.4 s casts): idle (slow turn, bob), walk (point dipped, faster spin), cast (rear, spin,
  dip, beam flash), castAOE (climb, 3 spins, wide beam, drop), castUltimate (barrel roll, 4 spins), castSupport,
  castSkyward (Abduction Beam: climbs high, long beam), castCurse (Implant: point dips, beam pulses ×3), castPsychic
  (wobbling top), castChannel, castDrain, castKinetic (Low Gravity: lift, drive down, beam slams), castMelee (ram),
  hit (jolt), death (sputter, spin down, drop tilted).
- Renderer fixes the swap needed (shared, all units): a cast that swaps the body can start its clip on the old rig a
  frame before the rebuild (`_castRig` in _syncCombatAnims replays it on the new rig), and a structural rebuild that
  keeps the rig used to drop the playing one-shot (rig.shotEntry carries it), which cut casts to idle mid-clip.
- A CRAFT FOR EACH ALIEN (same day, mondo: "can we use different ufos for different aliens? like a saucer for the
  grey, the martian can keep the triangle, maybe the bligblog can use a spaceship if there is one in the game
  already"). sprites.js UFO_CRAFT_BY_RACE picks the race's craft (a race not listed flies UFO_FORM_3D, the triangle).
  bligblog → UFO_SHIP_3D: the game's spaceship (Assets/misc/Meshy_AI_spaceship_0727195825_texture.glb, the space
  decor's; `#ufoship` on the url keeps the rigged copy apart from the decor's), heightRatio 0.49 (the same scale as
  the triangle: ~1 tile nose to tail), procRig 'shipCraft' = _ufoBuild(root, π/2, roll): the same hinges, beam and
  _UFO_POSES, the nose (the narrow end, on −X in the file) turned to +Z, and every `sp` turned round the nose instead
  of the vertical (spins become barrel rolls, so the nose stays on the target); _UFO_SHIP_POSES replaces only idle and
  walk (a small roll sway, no endless roll). Checked in a VS CPU match: the nose points at the Probe's target, the
  Grey still flies the triangle. The grey keeps the triangle until mondo makes a saucer WITHOUT landing gear: the only
  saucer on R2 (Assets/misc/Meshy_AI_flying_saucer_with_landing_gear_0912231529_texture.glb, the space decor's
  saucer_lg) has its legs in the same mesh.
- THE GREY'S SAUCER (same day): mondo made it, R2 Assets/misc/UFO_Low_Poly.fbx (4.6 across in centimetres, a hull + a
  child "Lights" mesh, flat colours, no uvs, no sheet). sprites.js UFO_SAUCER_3D (heightRatio 0.72 = the triangle's
  scale), grey row in UFO_CRAFT_BY_RACE, procRig 'saucerCraft' = _ufoBuild(root, 0): round, flat spin. _ufoBuild now
  brings any hull to the triangle's size first (k = its width / 1.9, the moves / hover / beam are in those units;
  within 10% of 1 it's left alone, so the triangle and the ship are unchanged), and _ufoSwatchSheets gives a sheetless
  part its file colour (linear → screen, glow added) as a 4×4 swatch sheet plus zero uvs, because the board's unit
  look keeps only a part's sheet (else everything draws plain grey). Checked in a VS CPU match after a Probe: the
  dark navy hull with the dome's lit window band, like the file.

- THE ALIEN SHIPS (2026-11-20, mondo: "yes make these their combat ships too"). The eleven Meshy ships (models-assets.md "THE ALIEN
  SHIPS", R2 Assets/world/props/meshy/ships/, '#ufoform' on the url) are the UFO forms now; the triangle (UFO_FORM_3D) is only the
  fallback for a race with none. sprites.js UFO_CRAFT_BY_RACE (race: file, rig, heightRatio):
  grey ship_grey craftRound 0.67 · annunaki ship_annunaki craftRound 1.27 · martian ship_martian craftNoseZ 0.82 · mantid ship_mantid
  craftNoseZ 0.58 · cosmic wraith ship_cosmic_wraith craftNoseZ 0.40 · nordic ship_nordic craftNoseX 0.55 · reptilian ship_reptilian
  craftNoseX 0.46 · astronaut ship_astronaut craftNoseX 0.66 · bligblog ship_bligblog craftBligblog 0.96 · barbarella ship_barbarella
  craftBarbarella 0.68. heightRatio = 0.6 x (the hull's height at 1.9 across + the 0.55 hover) / 1.16, from each file's size. The rigs
  (three-renderer.js _PROC_RIGS) are _ufoBuild with the file's nose turned to +Z (NoseX: nose on -X, π/2; NoseZ: 0; Round: no roll);
  craftBligblog makes its dome glass (_hqGlassDome, the space look's `dome`), craftBarbarella adds _ufoDiscoBall: a faceted unlit ball
  in the tail socket (the space look's `ball`, measured from the hull's middle and floor), flagged userData.ewKeepMat so the unit
  material pass (_unitSwapMat) leaves it unlit; it turns with the hull (a unit model is copied, a copy drops onBeforeRender).
  WHICH CAST TURNS IT: sprites.js UFO_FORM_FAMILY / ufoFormFamily(race), default 'ufo' (grey, martian, bligblog). The seven with no
  UFO spells use a family of their own (Claude's pick, told to mondo, change any row): annunaki skygods, nordic galacticfederation,
  reptilian conspiracyknowledge, astronaut missioncontrol, barbarella spacevixen, mantid fractal, cosmic wraith cosmic. battle.js wires
  a race only when its RACE_FAMILIES has that family; a race with its own UNIT_ANIM_OVERRIDES row keeps it (none of the ten has one).
  The grey's old saucer (UFO_SAUCER_3D) and the bligblog's borrowed spaceship (UFO_SHIP_3D) are kept, unused. Looks only, no rule.
  Seen 11-20 in a battle probe: all ten fly; the probe = a battle with each race's _spriteOverride set to ufoFormLook (gender from
  the race: barbarella is female).

## THE 2026-10-25 BATCH — chef, eagleman, flesheater, mime (mondo's Meshy uploads)
mondo: "I added these new races and their race sprites, please add them to the game ... Each needs its own race family
with at least one spell, an entropy ult, and some shared spell families ... Assign them to areas in the map." (A sibling
thread did mummy / swamp monster / undead; another the shadow entity / sniper / spy / tree person remodels.)
- R2: `Races/chef/male/Meshy_AI_chef_male_Running.glb` + `chef/male/chef.png` (the chef is in male/), `Races/eagleman/
  Meshy_AI_eagleman__Running.glb` (two underscores) + `eagleman.png`, `Races/flesheater/Meshy_AI_flesheater_Running.glb` +
  `flesheater.png` (`flesheater_2.png` unused, asked mondo), `Races/mime/Meshy_AI_mime_female_Running.glb` + `mime_female.png`.
  All rigged, 28 joints, 1.7 m. The pngs are the 2D sprite (_CHARACTER_SPRITES + RACE_SPRITES); portraits cut from them.
- Rows: RACE_PROFILES, RACE_PASSIVES (+ PASSIVE_DEFS on the immuneStatus hook: ironStomach poison · eagleEyed blind ·
  mindlessHunger feared · notAPeep silence; party-builder.js RACE_TRAITS), AVAILABLE_RACES (+ server.js literal),
  RACE_CLASS (support · assassin · bruiser · assassin), RACE_BASE_STATS (each on its class's median budget),
  RACE_PHYSIQUE, RACE_ABILITIES, EW_RACE_BIOMES, RACE_TREE, SPELL_FAMILIES, RACE_FAMILIES, RACE_SPELL_EXCLUDES,
  CAMPAIGN_RACE_PRICES, DOOR_TEXT.POINT_OF_ENTRY, HQ_POPULATION_RULES.underworld (flesheater), CODEX_LORE (both copies).
- Signature families (ids `nr*`): chef `Haute Cuisine` (Hot Pan T1 burn · Taste Test T2 heal + regen · Flambé T3 ×1.5
  vs burn), eagleman `Bird of Prey` (Talon Rake T1 bleed · Eagle Eye T2 marked · Stoop Dive T3 charge ×1.5 vs
  bleed/marked), flesheater `The Maw` (Tendril Snare T1 root · Gnash T2 drain + grievous · Eaten Alive T4 drain ×1.5 vs
  root/grievous), mime `Pantomime` (Invisible Box T1 root · Shhh! T2 silence · Silent Treatment T3 ×1.5 vs
  root/silence). Shared: chef fire/poison/agriculture/dirtyfighting (minus Meteor, Splash); eagleman wind/apexpredator/
  beastabilities (minus Wing Attack, Tail Whip, Jurassic Jaw: no wings, no tail); flesheater ghoulish/blood/apexpredator/
  cryptid (minus Tail Whip); mime trickery/stagepresence/athleticism (minus the sound rows Mic Drop, Chorus, Call Out,
  Crowd Surge, Stadium Show, and the skinwalker's Borrowed Claw). Pools 27 / 19 / 25 / 17.
- Finishers borrow a built staging + `lines`: Order Up = shrinkRay, Bird's Eye View = upUpAndAway, Feeding Time =
  devoured, The Box = compactor.
- Homes: chef The Strip (Disaster City), eagleman The Haunted House (The Estate), flesheater D.U.M.B. + the underworld
  list (The Sewers), mime Downtown (Disaster City).
- Proof (harness VS CPU): 11 of the 12 own spells cast in battle with their combos; screens in
  /mnt/project-files/new-races-2026-10-25/.
## THE UNDEAD BATCH (2026-10-25, mondo) — mummy, swamp monster, undead
mondo's Meshy uploads: R2 `Assets/Sprites/Races/<folder>/Meshy_AI_<name>_Running.glb` + his sprite beside it
(mummy/mummy_female · swampmonster/swampmonster · undead/undead; the swamp monster's rig has finger bones, 66 joints).
- Race keys `mummy` (female only), `swamp monster`, `undead`. Every table the 09-30 batch touched: RACE_PROFILES, RACE_CLASS
  (caster / bruiser / assassin), RACE_BASE_STATS (first pass), RACE_PHYSIQUE, RACE_ELEMENT_AFFINITY (fire weak each; swamp
  water resist; undead poison resist), RACE_PASSIVES + PASSIVE_DEFS on the immuneStatus hook (Embalmed bleed · Bog Body slow ·
  Rotten Through poison) + party-builder.js RACE_TRAITS, AVAILABLE_RACES (+ server.js literal), CAMPAIGN_RACE_PRICES, lore in
  party-builder.js + ui.js; sprites.js RACE_SPRITE_GENDERS, _CHARACTER_SPRITES, RACE_MODELS_3D, RACE_SPRITES.
- Signature families (kind 'signature', unique, identity): `mummy` Mummy's Curse (Linen Bind root · Curse of the Tomb aoe
  hexed · Embalm ×1.5 vs root), `swampmonster` From the Bog (Muck Grab slow · Swamp Gas aoe poison · Into the Bog ×1.5 vs
  slow), `undead` The Restless Dead (Rotting Claw bleed · Death Rattle aoe feared · Grave Grip ×1.5 vs bleed).
- Shared families: mummy ancientknowledge · desertacclimation · necromancy · witchcraft (excludes Sacred Geometry); swamp
  monster water · poison · nature · cryptid (excludes Temporal Tide, Formic Acid, Tidal Blessing); undead ghoulish ·
  bonedensity · blood · necromancy. Pools 21 / 29 / 25.
- Finishers borrow built stagings with `lines`: Entombed = weighing, Dragged Under = nessieSurfaces, Six Feet Under =
  graveRobbery.
- Homes: mummy Pyramids of Giza; swamp monster Fairy Forest (The Woods) + The Sewers (HQ_POPULATION_RULES.underworld);
  undead The Haunted House + Hell (ALSO_NATIVE) + The Sewers.
## THE NATURE PASS (2026-10-25, mondo: "I dont really feel like there's a solid vine whip spell in the game or signature nature spell")
Two Nature Magic rows (data.js, after Overgrowth in SPELL_LIBRARY), existing kinds and rules only:
- **Vine Whip** (`raceVineWhip`, tier II, 50 MP, 1 AP, anomaly, nature): `pull`, range 4, 100 physical, pullDistance 2,
  Root 1 on landing (the Horn Hook shape). Sets up Overgrowth / Wrath.
- **Wrath of the Wild** (`raceWrathOfTheWild`, tier IV, 100 MP, 1 AP, cd 2, anomaly, nature): single-target `damage`,
  range 4, 170 magic, ×1.5 vs Root, applies nothing (finisher, no self-combo).
- Who gets them: every race with Nature Magic in RACE_FAMILIES (bigfoot, fairy, mushroom girl, tree person, hippie, swamp
  monster, scarecrow, shaman) + Adaptable borrowers. No exclusions added. Looks: spells-vfx.md "THE NATURE PASS".

## THE WATER PASS (2026-10-25, mondo: "can you do a similar thread on each element ... making sure there's a nice amount of spells for each")
Water Abilities (11 races: atlantean, jellyfish, kraken, loch ness monster, mermaid, starfish, deep sea fish, sharkman,
firefighter, swamp monster, siren) had T1 Whirlpool, T2 Water Pulse, T3 Call of the Deep / Tsunami / Temporal Tide /
Tidal Slam, T4 Great Flood: no single-target Soak and no finisher vs Soaked (water's own status). Two rows (data.js,
after Spout in SPELL_LIBRARY), existing kinds and rules only:
- **Water Jet** (`raceWaterJet`, tier I, 25 MP, 1 AP, anomaly, water): single-target `damage`, range 3, 80 magic,
  Soaked 2 (the Spout shape).
- **Maelstrom** (`raceMaelstrom`, tier IV, 100 MP, 1 AP, cd 2, anomaly, water): single-target `damage`, range 4, 170
  magic, ×1.5 vs Soaked, applies nothing (finisher, no self-combo; the Wrath of the Wild shape).
- Who gets them: every race with Water Abilities in RACE_FAMILIES + Adaptable borrowers. No exclusions added. The stats
  are thread calls copied from the nature pair. Looks: spells-vfx.md "THE WATER PASS".
## THE STATUS-ONLY CAST NEVER PRESSES (2026-10-25) — battle.js
mondo: "feared shows me a green exclamation point even though its not even a damaging move". The 25 `noDamage` area
spells (Fear, Dread Aura, Meow, Dragonfear, Hypnotic Pulse, Kneel, Treeline Scream…) are aoe / barrage / aoePull
kinds, so `spellArmsPress` armed them; the cast records no hit, so the refund never paid, but `forecastPressOn` fell
back to the bare type chart and every weak enemy wore the green !. `spellArmsPress` now answers false for `noDamage`,
so the nameplate !, the target drum, the quick menus and the over-the-enemy marks all drop it. Their ENDS TURN tag is
unchanged (spellDealsDamage still counts the kind).

## THE ICE PASS (2026-10-25, mondo: "making sure there's a nice amount of spells for each [element]")
Ice Magic (`ice` family: ice queen, wizard, yeti + Adaptable borrowers) had setups at T1-T3 but no T3/T4 finisher. Two
rows added (data.js, after Shatter in SPELL_LIBRARY), existing kinds and rules only:
- **Hailstorm** (`raceHailstorm`, tier III, 75 MP, 1 AP, anomaly, ice): `aoe` 3×3 (aoeRadius 1), range 4, 125 magic,
  ×1.5 vs Slow, applies nothing (finisher on Ice Spear / Diamond Dust's Slow).
- **Glacier Break** (`raceGlacierBreak`, tier IV, 100 MP, 1 AP, cd 2, anomaly, ice): single `damage`, range 4, 170 magic,
  ×1.5 vs Frozen, applies nothing (finisher on Flash Freeze / Permafrost's Frozen). Same numbers as Wrath of the Wild.
- Spread now: T1 Ice Spear (Slow), Shatter (×1.5 vs Frozen) · T2 Flash Freeze (Frozen), Summon Blizzard, Ice Slide ·
  T3 Permafrost (Frozen), Diamond Dust (Slow), Hailstorm · T4 Absolute Zero (Frozen), Glacier Break.
- Left as they were (existing exceptions to the tier convention, flagged to mondo, not changed): Absolute Zero is T4 and
  APPLIES Frozen; Shatter is T1 and carries the frozen bonus.
- Names "Hailstorm" and "Glacier Break" were picked by the thread (flagged). Looks: spells-vfx.md "THE ICE PASS".

## THE FIRE PASS (2026-10-25, mondo: "making sure there's a nice amount of spells for each")
Fire Magic had one row per tier (Fireball I, Combust II, Wall of Fire III, Meteor IV). Two rows (data.js, after Combust in
SPELL_LIBRARY), existing kinds and rules only:
- **Flamethrower** (`raceFlamethrower`, tier II, 50 MP, 1 AP, unholy, fire): `line`, range 3, width 1, 100 magic, Burn 2
  (setup; Dragon Breath's shape without its burning tiles).
- **Inferno** (`raceInferno`, tier IV, 100 MP, 1 AP, cd 2, unholy, fire): `aoe`, range 0, aoeRadius 2, aoeOriginSelf,
  160 magic, ×1.5 vs Burn, applies nothing (finisher, no self-combo; Throne of Ashes' shape).
- Who gets them: every race with Fire Magic in RACE_FAMILIES (demon, demon prince, dragon, jack o lantern, wizard) +
  Adaptable borrowers. Stats are thread calls (flagged to mondo). Looks: spells-vfx.md "THE FIRE PASS".

## THE WIND PASS (2026-10-25, mondo: "a similar thread on each element ... making sure there's a nice amount of spells for each")
Wind Control had no tier I setup and no tier III finisher. Two rows (data.js, after Eye of the Storm in SPELL_LIBRARY),
existing kinds and rules only:
- **Squall** (`raceSquall`, tier I, 25 MP, 1 AP, anomaly, wind): single-target `damage`, range 4, 90 magic, Blind 1 (the
  Thornlash shape). Sets up Tornado / Eye of the Storm.
- **Tornado** (`raceTornado`, tier III, 75 MP, 1 AP, anomaly, wind): single-target `damage`, range 4, 110 magic, ×1.5 vs
  Blind, applies nothing (the Conduction shape: finisher, no self-combo).
- Who gets them: every race with Wind Control in RACE_FAMILIES (dragon, gargoyle, eagleman, superhero, valkraye) +
  Adaptable borrowers. No exclusions added. Wind Control is now 9 spells + Windborne: I Wing Attack, Squall · II Gale,
  Updraft, Crosswind · III Sky Tackle, Tornado · IV Eye of the Storm, Vortex Slam. Looks: spells-vfx.md "THE WIND PASS".
Follow-up (same day, mondo: "no they shouldnt end your turn"): `spellDealsDamage` answers false for `noDamage` too, so
those 25 casts cost their apCost and keep the turn like a buff (the cast, the ENDS TURN tags, the AP icons and the CPU
plan all read it). The one-cast-a-turn lock still applies.

## THE EARTH PASS (2026-10-25, mondo: "making sure there's a nice amount of spells for each [element]")
One Earth Abilities row (data.js, after Mudslide in SPELL_LIBRARY), existing kinds and rules only:
- **Rockslide** (`raceRockslide`, tier IV, 100 MP, 1 AP, cd 2, anomaly, earth): single-target `damage`, range 4, 170 physical,
  ×1.5 vs Root, applies nothing (finisher, no self-combo). Why: the family's only tier IV (Quake) paid off Slow; nothing paid off
  its Root (Earthen Grasp). The numbers are Wrath of the Wild's on the physical side — a thread call, flagged to mondo.
- Who gets it: every race with Earth Abilities in RACE_FAMILIES (cyclops, dinosaur, gargoyle, giant, golem, kaiju, nephilim,
  crystal guardian, tree person) + Adaptable borrowers. No exclusions added. Looks: spells-vfx.md "THE EARTH PASS".
- The family now: T1 Stonefall / Tremor Stomp / Boulder Hurl, T2 Fissure / Rampart / Earthen Grasp, T3 Stone Drop / Mudslide /
  Ground Slam, T4 Quake / Rockslide (+ the Mountainborn passive).


## THE PSYCHIC PASS (2026-10-25, mondo: "making sure there's a nice amount of spells for each")
The Psychic Abilities family already had 10 rows across tiers I-IV (Kinetic Hurl, Psychic Beam, Telepathic Link, Psychosis,
Far Sight, Psychic Barrier, Migraine, Telekinetic Slam, Teleport, Mind Shatter) and Discord → Migraine closes. The gap:
Mind Shatter (tier IV) pays off Silence and no family row applied it. One row added (data.js, after Telekinetic Slam),
existing kind and status only:
- **Mind Blank** (`raceMindBlank`, tier II, 50 MP, 1 AP, anomaly, psychic): single-target `damage`, range 4, 90 magic,
  Silence 1 round (the Antimagic Gaze / Timber Stomp shape). Stats were a THREAD CALL, flagged to mondo.
- Who gets it: every race with Psychic Abilities in RACE_FAMILIES (dreameater, grey, mantid, mothman, nordic, occulus,
  telepath) + Adaptable borrowers. Looks: spells-vfx.md "THE PSYCHIC PASS".

## THE SONIC PASS (2026-10-25, mondo: "...making sure there's a nice amount of spells for each" element)
Sonic had 28 rows across tiers I-IV (7 / 9 / 7 / 5) but the Sonic family pool itself (siren, mermaid, popstar) held only
9, one of them tier IV. Two Sonic family rows (data.js, after Requiem in SPELL_LIBRARY), existing kinds and rules only,
numbers mirror THE NATURE PASS's Vine Whip / Wrath of the Wild (THREAD CALLS, flagged to mondo):
- **Screech** (`raceScreech`, tier II, 50 MP, 1 AP, anomaly, sonic): single-target `damage`, range 4, 100 magic,
  Silence 1 (the setup Sonic Breaker pays off).
- **Sonic Boom** (`raceSonicBoom`, tier IV, 100 MP, 1 AP, cd 2, anomaly, sonic): single-target `damage`, range 4,
  170 magic, ×1.5 vs Stun (Lullaby's sleep), applies nothing (finisher, no self-combo).
- Who gets them: siren, mermaid, popstar (Sonic in RACE_FAMILIES) + Adaptable borrowers. Looks: spells-vfx.md "THE SONIC PASS".
- Left as they were, flagged: Deafening Wail (tier III) applies Silence and Sonic Breaker (tier II) is the Silence
  finisher, the reverse of the tier convention.

## THE POISON PASS (2026-10-25, mondo: "making sure there's a nice amount of spells for each")
The Poison family had one tier II (Splash, a Goo spell) and one tier III (Rot, which applies), so no single-target setup +
finisher pair. Two rows (data.js, after Miasma in SPELL_LIBRARY), existing kinds and rules only:
- **Venom Spit** (`raceVenomSpit`, tier II, 50 MP, 1 AP, unholy, poison): single `damage`, range 4, 100 magic, Poison 2.
- **Venom Burst** (`raceVenomBurst`, tier III, 75 MP, 1 AP, unholy, poison): single `damage`, range 4, 125 magic, ×1.5 vs
  Poison, applies nothing (finisher, no self-combo).
- Who gets them: every race with Poison Abilities in RACE_FAMILIES (antperson, black goo, demon princess, ghoul,
  necromancer, bee queen, mushroom girl, goblin, chef, swamp monster, reptilian, zombie) + Adaptable borrowers. Stats are
  thread calls, flagged to mondo. Looks: spells-vfx.md "THE POISON PASS".

## THE LIGHTNING PASS (2026-10-25, mondo: "making sure there's a nice amount of spells for each")
Lightning Magic had Static Shock (T1, Jammed) as its only setup and no finisher that paid off its own status. Two rows
(data.js, after Conduction in SPELL_LIBRARY), existing kinds and rules only:
- **Ball Lightning** (`raceBallLightning`, tier II, 50 MP, 1 AP, anomaly, lightning): `line`, range 4, width 1, 100
  magic, Jammed 1 (the Rainspout shape). A second Jammed setup.
- **Bolt from the Blue** (`raceBoltFromTheBlue`, tier IV, 100 MP, 1 AP, cd 2, anomaly, lightning): single-target
  `damage`, range 4, 170 magic, ×1.5 vs Jammed, applies nothing (finisher, no self-combo; the Wrath of the Wild shape).
- Family now 8 rows. Who gets them: Lightning Magic in RACE_FAMILIES (mothman, wizard) + Adaptable borrowers.
- Left as they were (flagged to mondo): Tempest (T4) and EMP Burst / EMP Grenade still APPLY statuses at tier 3-4.
  Looks: spells-vfx.md "THE LIGHTNING PASS".

## THE BLOOD PASS (2026-10-25) — no rule changes
mondo asked each element to have "a nice amount of spells". Blood already has the full spread, so no rows were added:
Open Vein T1 (applies Bleed), Hemorrhage T2 / Maul T2 / Claw Sweep T2 (apply Grievous), Death Roll T2 (Root), Arterial
Spray T3 (×1.5 vs Bleed, applies nothing), Life Sap T3 (×1.5 vs Poison/Grievous), Exsanguinate T4 (×1.5 vs Grievous,
applies nothing), plus Blood Ritual (buff), Summon Blood Rain (weather) and the Sanguine passive. Looks only:
spells-vfx.md "THE BLOOD PASS".

## THE STATS20 PASS + THE DEAD SLOTS (2026-10-25, mondo: "let's do the recomended spell nerfs and buffs, and the stat tests, and the ai pass on the dead slots")
From the stats20 proposals (Balance Lab, 840 Arena matches; doc https://claude.ai/artifact/QZYZLqzhSuLXZwprdMQyfs).
Spell rows (data.js, each tagged `BALANCE PASS 2026-10-25`): Things That Go Bump 3→2 random targets; The Whole House
Shakes 4→3 hits; Eternal Slumber (T4) drops its radius-2 Stun (T4 finishers apply nothing; flagged to mondo); Tremor
Stomp 80→64. Buffs: Ninefold Scratch 9×20→9×30, Six-Shooter 6×30→6×42, Excessive Machine 6×28→6×40, Giant Smash
170→230, Rampage 170→240, Railgun 180→225 (its `cooldownRounds: 0` pin kept), Tether Line 60→100, Infernal
Conscription 60→100. Cooldowns checked with load-data.js: none changed. Miasma left alone until a DoT-fixed lab rerun.

THE DEAD SLOTS (ai.js, EW_AI_VERSION v4.19): 95 fielded spells had 0 casts. Causes found with a headless diagnosis run
(per spell: turns fielded, affordable, a candidate, ranked top, attempted):
1. scoreOffensiveHit returned 0 before the status riders when estDamage was 0, so every `noDamage` aoe / barrage debuff
   (Fear, Eyewitness, Dread Aura, Meow, Executive Order, Hypnotic Pulse…) scored nothing. Now worth its statuses + stages.
2. Setup casts never went first: the hit scores more and ends the turn. `_setupFirst` (rankCandidates): with AP for
   both, a positive non-ending cast that does not move the caster and leaves the MP for the hit goes before it.
3. Friendly statuses on `buff` rows were a flat +35, under any T2+ MP cost → `_friendlyStatusValue` (20 + 0.15 × rounds
   × the wearer's output).
4. warCry rows with `teamStatusEffects` all took Fermata's statLock branch (0 unless allies had raised stages). Only
   statLock takes it now; the rest are worth their statuses on allies in reach.
5. Blinks / escapes were charged the danger of the tile they leave; now the landing tile (×0.3 when the escape cloaks
   or Protects). Plunder counts its 100 dmg hit.
Lab after (492 Arena matches, new spells + AI): 42 of 818 fielded spells never cast (was 95 of the same pool in 840).
Casts per 100 fielded games: buff 12→66, debuff 23→101, warCry 20→108, barrage debuff 0→60. Still dead or near:
teleports (target finder only blinks when hurt+adjacent or out of walk reach), traps, Temporal Tide, Cleanse.
Stat tests (lab only, NOT applied; ~28 games per arm, ±18 points noise): Mech HP 1544→1350 79%→50% is the only clear
signal; the other eight moved within noise. Harness: /mnt/project-files/balance/weak-races-harness/lab3.js (per-match
alternating arms, `--alt`) + diag.js.

## NO FACE IS TOO TALL + THE GAP'S FLOOR (2026-10-25, mondo: "There shouldnt be a wall thats too big to climb ... let me climb it in multiple turns ... The whole point of climbing is to not get stuck to a spell like fissure or a bunch of craters" / "Fissure shows lava on the sides, but its supposed to be only at the bottom")
- battle.js getClimbTilesFrom: the `rise <= cap` ceiling is gone (up and down). Each climb tile carries `cap` (one stretch =
  jump + CLIMB_RULES.capOverJump, +2 in weak gravity) and `turns` = ceil(rise / cap).
- unit._climb gains `h` (how high it holds on) and `cap`. Up starts at h = min(rise, cap); down starts at h = rise.
  processClimbArrival (the activation hook) now returns true when the top / foot is still more than a stretch away: it
  climbs the next stretch (_climbNextStretch: h += cap up, h -= cap down), keeps the hang (climbing status, −DEF, no
  dodge, knock-off rules) and the activation ends the unit's turn (ap 0, the building-emerge pattern). The turn after the
  last stretch pulls up / climbs down with the whole turn, as before. A one-stretch face behaves exactly as before.
- knockOffClimber falls from `h` (where it hangs), predictClimbFallDamage previews the first stretch (_climbHangH). The
  ground at the foot moving under the hang (a Fissure closing) re-reads the rise; rise ≤ h pulls up.
- The round-start "is stunned and cannot move!" line no longer fires for the climbing status (blockMove, not a stun).
- three-renderer.js _updateBattleClimbers: the body hangs at h (feet a stretch's (1 − hangFrac) below the grip); each new
  stretch keys on h and climbs on from where the body is.
- HUD: the tile action reads "Climb up here · N turns" when N > 1; the prompt bar says a tall face takes a turn per stretch.
- THE GAP's floor: _fieldSkinBuild's drape (liquids and dry skins) reads null on a state.gapTiles cell, so the sheet lies
  flat on the bed. It used to read the rim's height on the cell's edge vertices and pull the lava up every wall (the lava
  mesh ran from the bed y≈41 to the rim y≈689; now 42–43). The walls are the strata's own faces (hqFieldBedFor side).
- Calls flagged to mondo: a mid-wall turn is spent climbing automatically (no other action that turn, same as the climb
  itself ending the turn); an enemy can still knock the climber off on every stretch.

## THE STATS21 PASS + THE RACE DETAIL EXPORT (2026-10-25, mondo: "analyze these balance stats and see how much the most recent changes helped or not, and try to buff/nerf the weakest and strongest enemies through small purposeful changes to their stats or their spells. Are there are any status effects, elements, or spells that dominate? A stat that dominates? What else can we add or modify to the export")
Read: ew-balance-stats21.json (1,239 Arena matches, all on build 20261025-climb-02-cors, AI v4.19) against stats20 (840).
- PR #524 read: the spread of race win rates barely moved (true spread ~8 points either run once sampling noise is
  taken out). Eternal Slumber's stun cut worked (Dreameater 64→44%); the pull buffs worked (Tether Line, Infernal
  Conscription); Ghost (69→68%) and Bigfoot did not move. The dead-slot AI change nearly tripled utility casts
  (3.8→10.7 a match): Trick Room 507 casts, Misdirection 371, Shake It Off 335, all for ~0 damage.
- HP is the stat that goes with winning (r 0.50; top HP quarter 57% vs bottom 44%); SPD/move next (move 5 races 58%,
  move 1 races 43%). With HP held, ATK/INT add almost nothing and CRT/MDEF read negative: the power budget prices HP
  and SPD under what the lab says they are worth.
- Elements: earth 57% (k/cast 0.17, the best) and blood 57% (never resisted) lead; psychic 46% trails (5.2 dmg/MP, the
  worst). Statuses: bleed 63%, burn / grievous / stagger 56%. Units that Guard 42%, shields / Protect / Quickened
  under 40% (the Arena score doesn't count what they save).
Changes (data.js, each tagged `BALANCE PASS 2026-10-25 (stats21 lab)`), existing rules only:
- Nerfs: Descending Wrath dmg 135→115 + per level 25→15 (1,237 a cast, 2.6× the Tier III median); Stone Drop
  125→100 + per level 15→12; Cataclysm Stomp 100→80 (desc WEAK); The Whole House Shakes 60→48 a hit. HP: Kaiju
  1556→1450, Ghoul 1300→1180, Flesheater 1600→1460, Gargoyle 1459→1350, Mech 1544→1430.
- Buffs: Mental Static 70→88, Silent Treatment 135→170 (HEAVY), Seven Years 100→125, Hall of Mirrors tick 60→80, Ankle
  Biter 110→135, Garden Shears 170→200 (SEVERE), Web Shoot 95→125 (MEDIUM), Pie in the Face 70→100 (MEDIUM), Devil's
  Coal 130→155 (HEAVY). HP: Telepath 373→470, Shadow Entity 361→460, Mime 780→880, Voidweaver 459→540. SPD: Nun
  28→50 and Jellyfish 36→50 (move 1→2, the Wizard fix). No tier, status or cooldown changed (load-data.js check).
THE RACE DETAIL (battle.js, Balance Lab only, same IndexedDB key; older matches simply carry none of it):
- `_balLedger` per unit this match: damage + kills by source (basic attack / spell / DoT tick credited to its
  applier / other), damage vs utility casts, MP, turns (`_balTurnStart` from _continueBlitzWithUnit_impl) and dry turns
  (MP under the cheapest equipped spell), spells actually cast. Folded into stats.raceDetail and stats.spellCastGames.
- analysis.races[r].base (stat line, move, jump, range, budget) and .detail (dmgShare, killsPerGame, castsPerGame,
  utilityCastShare, dryTurnRate, mpPerGame, turnsPerGame); spellEfficiency rows gain castGames / castWr (units that
  cast it) and `row` (the spell's numbers in this build).
- analysis.teamAdjusted: a logistic fit over the match log (this build's matches when 200+): each race's edge with
  its teammates and opponents taken out, adjWr + ci95. matchLog cap 400→2000; team entries carry k / dmg / dead.
- analysis.statVsWinRate (per stat: r, bottom / top quarter WR) and analysis.flags (races off 50% at 95%, damage
  spells ≥1.6× / ≤0.6× their tier's median a cast, statuses / elements off 50%).
- DoT kills: a lethal tick leaves hp ≤ 0 with the death still to resolve, so dotKills read 0 in every export; the tick
  hook now counts hp ≤ 0.

## THE STATS22 PASS (2026-10-25, mondo: "let's analyze these balance lab stats and again see what recent change worked and didnt work, and balance the weakest and strongest units. Each pass should be getting closer to everyone having 50% WR")
Read: ew-balance-stats22.json (635 Arena matches, builds 20261025-skiesoff-02 + nofreeze-01, both after PR #528, AI v4.19)
against stats21 (1,239) and stats20 (840). ~40 games a race, so one run's WR is ±15; a race is only called strong / weak
when it sits there in all three runs and in analysis.teamAdjusted. Run-to-run correlation of race WR is 0.59 (real signal).
- PR #528 read. WORKED: HP cuts on Kaiju 81→66, Ghoul 68→53, Flesheater 68→46 (Gargoyle 68→65, team-adjusted 51);
  Mime HP + Silent Treatment 31→60; Nun SPD 50 (move 2) 36→47 (team-adjusted 59); Telepath HP + Mental Static 28→38;
  Jack o Lantern Devil's Coal 38→48; Clown Pie in the Face 36→44. DID NOT: Mech HP 1430 (64→69); Ghost after two
  Things That Go Bump / Whole House Shakes trims (68→79); Voidweaver HP + Web Shoot (35→22); Rabbit's Seven Years /
  Hall of Mirrors (32→28); Shadow Entity HP (35→39); Gnome's Ankle Biter / Garden Shears (31→36); Jellyfish SPD (36→39).
- SPD / move is now the stat that goes with winning (r 0.47, move 0.46, HP 0.40): the Arena score is kills + tower damage +
  Keys + Nexus rounds, and the top six are all move 5 except Crystal Guardian (HP 1727, DEF 195).
Changes (data.js, each tagged `BALANCE PASS 2026-10-25 (stats22 lab)`), existing rules only, no tier / status change:
- Nerfs: Ghost SPD 177→160 (move 5→4); HP Dragon 1239→1130, Juggernaut 1776→1640, Ki Fighter 1288→1190, Crystal
  Guardian 1727→1600; Mech's own Mortar Salvo 70→56 and Full Burst 120→105 (desc MEDIUM, the house word for 105).
- Buffs: SPD Hippie 34→50, AI 19→50, Mermaid 40→50 (move 1→2); Voidweaver 85→88, Gnome 82→88, Wizard 50→88 (move 2→3);
  HP Rabbit 593→700, Catgirl 763→840; Ninefold Scratch 30→40 a hit (Catgirl's own, 0.51× the Tier IV median).

## THE STATS23 PASS + EVEN GAMES (2026-10-26, mondo: "Some of the spells have like a 90% win rate ... make informed surgical buffs and debuffs to the weakest and strongest units ... is there a way we can ensure all the units get the same amount of games?")
Read: ew-balance-stats23.json (409 Arena matches, build 20261025-stats22-01-cors) against stats21 + stats22, then THREE
cloud Balance Lab rounds on the candidate changes (525 + 501 + 550 matches, headless harness
/mnt/project-files/balance/weak-races-harness/lab4.js, 2 tabs ≈ 6.5 matches a minute, mods applied in-page only).
- The "90% spells": every one of them (Crystal Resonator 89, Splitting Arrow 88, Camouflage 88, Horn Hook 87, Arrow
  Volley 87, Entropic Beam 86, Plasma Cannon 83) sits on 8-15 cast games, and cast WR mostly follows the caster race
  (Crystal Resonator read 29% in stats22). Pooled over stats22+23 the top spell is ~76%. Trimmed only the ones that are
  high in both runs AND over their tier's damage median: Arrow Volley, Piercing Arrow, Bomb Arrow (Robin Hood), Mortar
  Salvo (Mech), Wing Attack + Stone Drop (Gargoyle).
- Lab lessons: a SPD change that crosses a move band (49 / 88 / 126 / 163) is the lever that moves a race; HP buffs on
  weak races (Mantid, Fairy, Machine Elves), Ghost INT -15, Ghost HP 560, Minotaur HP 1530/1450 + SPD 160 and Dinosaur
  SPD 160 did nothing measurable. Noise at ~35 games a race is bigger than binomial (Gnome 59% → 14% → 56% with no change).
Changes (data.js, tagged `BALANCE PASS 2026-10-26`), existing rules only, no tier / status change:
- Nerfs: Ghost SPD 160→125 (move 4→3); Mech HP 1430→1350 + SPD 195→160 (move 5→4); Juggernaut + Dragon SPD →160 (move
  5→4); Kaiju HP 1450→1320; Cowboy HP 1532→1350; Gargoyle HP 1350→1250; spells above.
- Buffs: SPD Telepath 59→88, Jellyfish 50→88, Fortune Teller 14→88, Necromancer 22→50, Mushroom Girl 33→50, Giant 37→50,
  Angel 45→50, Machine Elves 92→126, Rabbit 151→165; HP Eagleman 760→880.
- Tested and NOT shipped (no effect): Deep Sea Fish / Clown SPD 88, Mantid / Catgirl / Men in Black SPD 165, Voidweaver
  SPD 126, Hippie SPD 88, Professor SPD 50, Fairy HP 760 / SPD 165, Minotaur, Dinosaur. Still weak/strong: Fairy,
  Professor, Shadow Entity, Voidweaver, Catgirl (~35%); Minotaur, Dinosaur (~65%).
- EVEN GAMES (battle.js `_balEvenDraftTeams`, called from randomizeBothTeamsForDevSim in the Balance Lab only): the lab
  drafts the 2×teamSize races with the fewest games on the CURRENT build token (`_balanceStats.raceGamesByBuild`), ties
  in random order, then deals them into the two teams at random. Spells, maps, teammates and foes stay random. In the
  cloud runs every race landed within 3 games of every other (34-36 in 525 matches).

## THE AUTO ATTACK (2026-10-26, mondo)
mondo: "when i use a spell that pushes or pulls an enemy into one of my own units, i want it to trigger an auto attack by
them similar to an opportunity attack. So i guess if they get pushed into their own team, its a crash/collision, and if
they get pushed into my team they get attacked automatically."
- battle.js resolveForcedSlide, the `unit` step: `_slideAutoAttacker(target, occ, opts.byUnit, x, y, z)` — the body is
  byUnit's enemy, occ is on byUnit's side (byUnit itself counts) and `_oppStrikeCanReach` (the opportunity attack's own
  gate, now shared: basic-attack reach + point-blank sight, not stunned / frozen / asleep / climbing). Then
  `_slideAutoAttack`: occ's opportunity-attack hit (`_oppStrikeDamage`, half ATK power less DEF, no Shank ×1.5), always
  lands, no crash damage either way, occ holds its tile, the body stops in front of it (momentum spent, no ice glide).
  Otherwise the old bowling pin. The body still counts in res.hitUnits, so a spell's own collisionBonus / pin riders fire.
- Moves with no driver (ice, ownerless storms, blowback) crash as before. Storm flings and bomb throws carry their caster
  as byUnit, so they auto-attack too.
- Forecast: a simHits row tagged `autoAttack` (ui.js _FC_TAG_TEXT '⚔️ AUTO ATTACK').
- Online: the opportunity-attack banner is now `showOppStrikeBanner(title, sub, x, y)`, wrapped in online.js ('opp-banner'
  relay, fog-gated on the struck tile) — the plain opportunity attack's banner never reached the guest before either.
  The swing rides the relayed strike-leap / basic-shot, the text rides floating-text.
- Browser check: VS CPU TDM, DOOR Agent's Swing Door (hinge west of Minotaur) drove Minotaur into Sedan → "Sedan auto
  attacks Minotaur: 81"; Sedan took no crash, Minotaur stayed put. Hydraulic Punch into Sharkman's own Mime still crashed.

## THE SHADOW REALM WORKS AS WRITTEN (2026-10-26)

mondo: "the units dont disappear, the unit i put in the shadow realm with me got opportunity attacked by one of my
other units ... I should only be able to see the units in the shadow realm when it is their turn, and it should be like
a simple all dark and shadowy realm." The row's own text is the rule ("to everyone else the two of you are gone —
invisible, untargetable, immune to everything not from each other ... In there, it is just you and them").

- The realm is a second plane. battle.js `shadowRealmKey(unit)` = the pair ('<id>|<id>'), only while BOTH ends are alive
  and wear `shadowRealm` with each other's id. `isUnitRealmShieldedFrom(unit, actor)` is now BOTH ways (different keys =
  no touch), so every gate already built on it (damage, heal, status, spell aim, attack, forecast, AI) also stops the
  pair reaching out. `closeShadowRealmFor` / clearStatus: the realm closes for both when either leaves (time, cleanse,
  death in map.js defeatUnit).
- Interaction paths closed: opportunity attack (checkOpportunityAttack), THE AUTO ATTACK (_slideAutoAttacker), any forced
  slide by another plane or by the board (storms, ownerless traps) — a slide into a hidden body just stops short, no
  crash; attack / spell / Entropy Strike target lists (_getAttackValidTargets, spellTargetUsableOn,
  getEntropyStrikeTargets); doAttack inside the realm only reaches the partner (no Cube, trees, objects); aimed support
  casts ('hidden' gate); combo partners (state.js getComboPartners); Chivalry intercepts; Overwatch; traps, warp runes,
  seeds, tile arrival chain, pickups (getPathPickupEvent); Nexus capture / contest (ui.js) and zone heal / burn.
- Sight: a realm unit lends the board no vision (teamSeesTile, computeVisibleTiles); in the realm the pair always see
  each other and nothing else (isInVision). computeVisibleTiles on a realm turn = the realm (the pair + the viewer's
  realm unit's own sight); state.js fog cache keys carry the realm. The online guest mask (_guestView) reads the same
  computeVisibleTiles, so a realm turn masks the board's units for the guest too.
- On screen: `realmViewKey()` = the pair whose turn it is (synced _blitzActiveUnitId, so host and guest switch together,
  nothing relayed). `isUnitOutOfRealmView(unit)`: on the board's turns the pair is hidden (own units too: model, plate,
  minimap, cinematics via _cineActorVisible / _isUnitVisibleToViewer); on the pair's turns everyone else is. three-renderer
  `_realmTick` dresses the realm turn: every scene child but terrain / walls / props / units / tiles / VFX / lights hidden
  (sky, horizon, weather, Nexus walls ...) plus both Cubes and their plates (_realmHideCube; they sit in the kept prop layer), the world grade (_EW_POP_W, live uniform, both renderers) down to x .2 / y .22,
  the background = the shadow palette's sky, scene fog thinned (never removed), and `.realm-layer` (styles-cinematic.css:
  vignette, motes, "🌑 THE SHADOW REALM" tag, z 6 under the plates).
- Calls flagged to mondo: the hidden pair still HOLDS its squares on the board (nobody can step there); the turn column
  still lists them; an area spell cast in the realm still paints terrain on the real squares (it only hurts the partner).

## THE REALM LINE ON EVERY LIST (2026-11-07, zones/traps playtest family I: "the Wolf bit the Fairy inside the Shadow Realm", "Oath of Valor buffed the Demon inside the Realm")
- Cause: the per-target gates (damage / heal / status) held, but every LIST built from `aliveUnitsFor` skipped them: the
  summon / zombie hunters and turrets (processTurretVolleys prey / inRange) picked a realm unit, logged the bite and the
  gate ate the damage; team auras (warCry, healAll, aoeAllyHeal, aoeShield, manaRestoreAll, rallyPull, cleanseArea, combo
  heals) counted and buffed across the line (applyStatStageBoost had no realm gate; shields and MP had none at all).
- Fix: battle.js `realmReachableFrom(list, actor)` (window too) = the units of a list the actor can reach (a null actor =
  the board). Every ally collector above, every `aliveUnitsFor(enemyOf(unit.player))` list in battle.js, the preview
  tiles (warCry / healAll / manaRestoreAll), Leech Seed / Tree heals, seed and tree auras, Federation Beacon, the hound's
  nose, summon prey, turret targets (and three-renderer's turret laser) filter through it. applyStatStageBoost refuses a
  stage from across the line (like applyStatusPayload). ai.js `_aiReachable`: the CPU's allies view (v.allies), potions,
  healAll / warCry / manaRestoreAll / rallyPull / encore / aoeAllyHeal scoring. ui.js MP forecast for manaRestoreAll.
  state.js weather (the sky is the board's): turn effects, homing eye targets, stormStrikeUnit, instant spawn hits and
  getWeatherStatMod skip a realm unit (Blood Rain "restored" both ends of the pair).
- Proof (VS CPU, North Pole 10x10, by hand, /mnt/project-files/playtest-mechanics-20261107/shadow-realm-fix/): Oath of Valor
  with the realm Demon 2 tiles away = "3 allies" (Demon stages 0); the CPU General in the realm cast Rally Command with Gnome
  2 tiles away = "1 ally" (Gnome stages 0); the Wolf beside the realm General "closes on Gnome" instead.
- Unchanged on purpose: end-of-round regen (source-less self regen) and Nexus/celestial rules.

## THE GAP CLOSES WHOLE + THE HANG ON A GONE WALL (2026-10-26, mondo: "after 3 rounds fissure the map returns to normal, but i was climbing as it did so, and it didnt raise the ground all the way back up for the tile i was on, but the other 2 tiles it did")
- Cause (reproduced VS CPU, Mount Shasta, Golem Fissure + Ice Queen Hailstorm): a water / ice hit on a unit in the gap hardens
  that cell's lava into stone (triggerTerrainSpellReaction) and map.js _noteTerrainChange restarted THAT cell's clock at 3, so
  it closed rounds after the other two (heights 5, 5, 2 at round 8). Any later change on a gap's floor (a flood, a weather
  paint, a same-terrain refresh) did the same.
- Fix: _noteTerrainChange and refreshTerrainTimer leave an open gap's clock (a timer row with `cut`) alone; the change still
  shows, and the gap closes with the rest of its Fissure (revertTerrainTimer puts the cut blocks back over it). A Fissure cast
  on the gap again still restarts it (battle.js terrainCreate, unchanged).
- The hang: when the ground under a hanging climber moves (revertTerrainTimer raising a closed gap, applyTerrainDeform),
  battle.js climberFootMoved re-reads the hang from the new foot: h and rise change by the move. Wall gone (top at or under
  the foot) or ground up to the grip: the climb ends, the unit stands on the tile unhurt (the arrival's own "changed ledge,
  no harm done" rule). Before: the climber kept hanging at h over flat ground and a hit knocked it off for a 5-level fall.
- Calls flagged to mondo: a paint on an open gap's floor no longer buys that cell 3 more rounds (it goes with the gap);
  the climber whose wall vanished keeps its next turn as a normal turn (no auto pull-up onto the old ledge).
- Proof: /mnt/project-files/fissure-close/.


## THE SPELL AUDIT FIX PASS — shared engine causes (2026-10-26, lead thread)
mondo: "fix all" (the audit list: /mnt/project-files/spell-audit/findings/COMBINED.md; the batch brief for the parallel fix
threads: /mnt/project-files/spell-audit/fix/BRIEF.md). The lead fixed the causes several spells share:
- `applyDamageToUnit` opts `statStageBoost` (+ `statStageLabel`): a damaging row's stat drop rides the hit. Passed by the
  single-target / chain / area / cross / barrage / line resolvers. selfHeal and aoeShield apply their own `statStageBoost`.
- `_applyDamageSpellHit` reads `groundsFlyers` and `terrainDeform`; executes with `executeAfterHit` (Termination Protocol,
  Ammit) judge the HP the hit leaves (Take Aim / No Mercy stay pre-hit, as their text says). Preview shows the execute.
- Delayed strikes: the mark stores `dmg + spellPower` and `groundsFlyers` (state.js grounds flyers in the blast).
- Lines pass `ignoreArmor`. Line + area pushes run after every hit, farthest body first (forecast in step).
- Plain `aoe` passes `pushFromCenter`; area hits add `unholyBonus` (same Unholy/Anomaly test as the single hit).
- Barrage reads `terrainDeform` (round its origin) and passes `statStageBoost`.
- `lifeDrain`: heals drainPct × the HP the hit really took (preScaled) and hits with the row's damageType.
- Buff kind reads `selfHealPct`; `aoeShield` gives EVERY ally the full shieldHp (was one pool split).
- `_activeZones` / `burningTiles` reset with the match (beside `_delayedSpells` in the 4 reset sites).
- Turn-start pin line names the status (rooted / charmed / frozen / roped / stunned). Infernal Waltz's swap reads statusEffects.
- Rows: Chest Pound `noDamage`, Entropic Beam `statStageBoost {def:-1}`, High Noon `critChance: 1`, Let It Out low-HP boost +2/+2.

## THE SPELL AUDIT FIX PASS — F3 log lines (2026-10-26)
Batch F3 of /mnt/project-files/spell-audit/fix/BRIEF.md: lines carried over from another spell, or cut off.
- Terrain end-turn damage (map.js): the rule's "…for" text is the hit's sourceText, one line with the HP taken
  ("EnemyA is sickened by poison terrain for 12 HP damage."). It used to log a bare "takes N" and the cut-off text apart.
- `aoeLifeDrain`: "the swarm's work" only on Bat Swarm; the others drink "from the enemies it hit".
- Levitating `onApply` gets `info.sourceLabel` (applyStatusPayload passes it): "rises on Spirit Guide / Updraft / Rapture!",
  Fairy Dust keeps "on fairy dust". The name rides `unit._levitateBy` (a string) for the landing line.
- Summons: `SUMMON_LOOK` (battle.js) gives each `summonDef.key` its icon + verb from its text (hawk dives at, wolf / Spirit
  Animal / hound bite, drone stings, creation clubs, elephant / cult member / blob strike). hud.js hover icon reads it.
- `randomTeamBuff`: the tarot cards are Tarot Draw's only; Trick or Treat logs "casts Trick or Treat! N allies gain +1 X".
- teamStatusEffects warCry: Fermata's leftover "carried by the chord" now names the statuses ("4 allies are levitating").
- doSpell's can't-afford branch logs any other block reason ("Pulse Lattice can't be cast: No prisms.").
- Debuff zones: an enemy with no tick damage and no status landed gets no "zone affects" line (Smoke Screen).
- Fissure: "down to the bottom" (was "the the"); a cast that cut nothing says the ground will not split.
- Windborne (`immuneDisplace`): resolveForcedSlide logs "X's Windborne holds — the push/pull cannot move them!" when an
  enemy's push arrives anchored (dist 0 from getUnitPushDistance) or reaches the anchor gate; `opts.noAnchorLog` = the
  caller wrote its own (the pull kind). The pull kind skips "pulls N tiles" when the body held or is colossal.
- `physicalHitStatus` lines name the passive that fired (Cheap Shot / Venomous / Cinder Touch / Serrated).
- `stagePerRounds` labels with the passive's own icon + name (Rising Power) and a permanent stage logs "gains +1 ATK."

### Spell audit fix F6 — passives (2026-10-26)
- Hooks that two equipped passives can share now fire per passive: `healOnceBelowPct` loops every row, the once-per-life
  ledger is `_passiveSpent['healOnceBelowPct:<rowId>']` and each row checks the HP the one before it left (Consecrated +
  Triage, Ballistic Vest + Second Wind). `physicalHitStatus` loops every row (Cheap Shot + Venomous both land), each line
  named by its passive ("Cheap Shot: EnemyA is grievously wounded."). `physicalElementRider` stays first-row-wins (one element).
- Green Thumb: `getPlantedTreeBonus` / `getTreeThrowBonus` need the `plantedTrees` hook (`_hasGreenThumb`); any planter got
  the tree ATK / spell power / Trunk Throw bonus before. Text: "Every drain heals 20% more" (the lifeSapMult reads every drain).
- Cinder Touch / Live Wire text: "physical spells with no element of their own" (the rider only fills an empty element).
- Field Operative: `getItemCapForClass(cls, key, meta)` + `normalizeLoadoutForClass(lo, cls, meta)` read the slot's party meta
  (`passiveIdsMax(meta.customSpells, 'scannerCap', meta.spellUpgrades)`, data.js); the forge stepper reads the same; createUnit
  clamps the scanners again once the kept rows are known (a kit that lost the row keeps 1).

## SPELL AUDIT FIX F1 — card text + data-only rows (2026-10-26)
mondo "fix all" on the 10-26 spell audit, batch F1 of /mnt/project-files/spell-audit/fix/BRIEF.md (data.js only).
- Card text now matches the rows: combo statuses (Dragon Slash Grievous, Ape Fury / Haymaker Staggered, Take Aim Stunned or
  Rooted, Hydraulic Crush Jammed or Staggered; added Heroic Leap Frozen, Hocus Pocus Hexed, Curb Stomp Staggered, Abduction
  Beam Marked, Predator Drop Grievous, Indoctrinate 2 activations vs Charmed, Dragon Fist charge + Stunned + fire on grass,
  Exorcism / Divine Smite "Unholy and Anomaly"), counts (Infect 2, Meow / Sanctuary 3 rounds, Avalanche Strike CD 2, Nimble
  Dodge 3 tiles / 2 rounds), shapes (Diamond Dust / Blade Waltz diamond, Crusade cross, Prism Burst / Splitting Arrow one
  bounce), effects (Water Pulse Soaked, Self-Repair / Yo Ho cleanse 2, Land Ho swap, Pounce leaps in, the 7 leap strikes
  "from higher ground" + Seismic Leap's 40% shockwave, Ice Slide WEAK path / MEDIUM target, Stampede stops and knocks aside,
  Round Up crash damage, Call of the Deep overflow, Walk the Plank drowns the target only, Scatter Shot "you can see",
  Tidal Slam "deep water", Eternal Slumber sleep line gone, Trick or Treat one stat for the team), power words on the
  `_dscDmgWord` scale (row dmg), Bloodlust "for 3 rounds".
- Rows: Demonic Roar `noDamage` (was spell-power chip damage), Rally Command / Royal Decree `auraRadius: 2` (warCry reads
  auraRadius, default 3), Dimensional Fold `requiresLineOfSight: true` (the cast already refused 'los'; the CPU now filters too).
- Kept: Heat Death / Hall of Mirrors ticks stay WEAK (row zoneTickDamage 70 / 80; describeSpell words ticks off the row number).

## THE SPELL AUDIT FIX PASS — F4 movement, board and summons (2026-10-26)
Batch F4 of /mnt/project-files/spell-audit/fix/BRIEF.md. Every push / pull stays on the one shared slide (resolveForcedSlide).
- Lasso (Roped): `_tetherFollow` lands the victim on the tile the roper stepped off LAST (the walk's tile before its end),
  falling back along the walk to the first free tile, then the start tile. `_resolveMovePath` hands the walked tiles
  (`trail`) through completeMoveAlongPath → finishMoveAt.
- Sprint: `dashOnlyMoves(spell)` (a dash with no dmg / dashDamage / afterShot) refuses an occupied landing tile: doSpell's
  dash branch, `spellAimProblem` ('occupied' → "Needs an empty tile") and the CPU's dash tile pick.
- THE AUTO ATTACK once per enemy per cast: resolveForcedSlide `opts._struck` (a Set shared by one cast's slides: area
  push/pull jobs, line pushes, the forecast's `slide`); a second drive of the same body into that side just stops against
  the striker. Crowd Surge used to auto attack EnemyA twice (pulled in, then bowled in again by EnemyB).
- Teleport pick is `state._teleportingUnitId` (an ID, RULE #2; `_teleportMover()` resolves it). A self teleport (Icky
  Surprise) drops it on a refused landing; a warp-any-unit pick still holds through a refusal.
- Smoke Screen: the zone's ally refresh skips the tick it fades on; when a smoke zone fades, `updateSmokeZoneCloak(u,
  {faded})` reveals any unit it cloaked that no other friendly cloud covers.
- Stuffed Double: `_clearDecoyTaunts(obj)` ends the Provoked keyed to the decoy (`_tauntObjKey`) when it breaks
  (`_onDecoyBroken`) or a new double replaces it.
- Checked, not changed: Plaguefield poisons allies at their own turn end (the cast poisons nobody); Raise the Dead and Summon
  Thunderstorm strike at the first round end when the prey is in reach (the zombie walks 2 then mauls); Trick Room and
  Rangefinder last 3 rounds in a match. The audit's short counts came from casting before the board's round-1 start had run
  (the deferred startMatch beginBlitzRound / buildBlitzTurnOrder ticked them after the cast).

## THE SPELL AUDIT FIX — F5: riders, costs and the CPU's aims (2026-10-26)
Batch F5 of /mnt/project-files/spell-audit/fix/BRIEF.md (mondo: "fix all").
- HP costs / recoil (`selfDamagePct` / `recoilPct`: Burnout, Go Ape, Death Pact, Blood Ritual, Let It Out, Baphomet's Rite)
  are paid straight off HP in doSpell's finish block — the exact share of max HP, no DEF/soaks/shield/Protect/multipliers,
  still never lethal (stops at 1 HP). Own float + log line ("Burnout recoil: Caster takes 132 HP damage.").
- Overfit / Paradox (`echoLastDealt`): calcSpellHitRiders no longer replaces the base with the echo. `_applyDamageSpellHit`
  lands the spell's own hit, then a SECOND source-less hit of exactly the target's `_lastHitDealt` (cap 500) with
  ignoreArmor + preScaled + `exactDamage` (new applyDamageToUnit opt: skips the damage-taken status multipliers), the caster
  credited through `_lastDamageSourceId` (link-echo style). Preview adds it as an `echo` hit.
- Chivalry: doAttack skips the counter when the ward's pledge was spent on this swing (the knight took the hit).
- Inner Peace (`cleanse`): spellTargetUsableOn accepts an ally with no debuffs while the row's `statStageBoost` has room.
- Grievous Wound / Gooed `healTakenMult` now scales processEndOfRoundRegen too.
- Text: Dead Eye / Knife Throw marks say "the next basic attack" (spells pass allowMarkBonus:false). Crash Loop's dead
  `repeatOnStay` / `repeatDmg` fields dropped. Precision Shot's `actedTargetBonus` works in a real match (a unit that acted
  has 0 AP; the audit board had every enemy at 0 AP, so it fired both ways): 264 fresh vs 322 acted.
- CPU aims (ai.js): `_aimOkAt` = the engine's spellAimProblem on a picked TILE. Dashes and placeTrap tiles must pass it;
  2×2 / 3×3 traps judge the whole `_trapFootprint` (and score nearE from the footprint); seeds go under a hurt ally /
  an enemy or beside the most of them, never on the caster's own tile; Voodoo's ally excludes the caster.

## THE SPELL AUDIT FIX F2 — THE CONFIRM PREVIEW (2026-10-26, mondo: "fix all" to the spell audit)
Batch F2 of /mnt/project-files/spell-audit/fix/BRIEF.md: the CONFIRM preview (battle.js `forecastSpellPlan` /
`_forecastSpellInto`, ui.js `_fcRenderBadges`) now shows what lands. Proved with the audit harness (fc vs landed).
- SELF-LAID TERRAIN (Miasma, Tidal Slam, Hellmouth, Chemtrails, Formic Acid): the brief's pick was "add the bonus to the
  preview", but the existing NO SELF-COMBO terrain rule (PR #392, map.js cast watch) says a cast never earns the ×1.25
  off terrain it made itself. The leak was the RUNOFF: a painted spring overflows one tile (getLiquidFlowAt), and the
  watch only noted painted cells, so the caster's / the target's tile read the cast's own overflow. map.js
  `beginCastTerrainWatch` now keeps the flow map as it stood (`castPreFlowAt`), `_elemTerrainLabelOf` reads it on a
  live hit. The hit lost the bonus; the preview (current board) already matched. Hellmouth 408 → lands 404 (was 539).
- Conduction (`_forecastConduction`) now also runs for aoe / cross / aoePull (after the moves), lines (the beam's
  tiles) and barrage (each struck tile): Crystal Resonator vs Soaked 940 forecast / 877 landed (was 574 / 914).
- statusFirst (Goo Shot): `_forecastStatusFirstOn` puts the status on for the one hit (not when immune / realm / 0%).
- sneakBonus reads the caster's Invisible (doSpell stamps `_sneakStrikeBonus` only at the cast). Unmasked 702 / 696.
- autoTargetLowestHp (Blood Frenzy): forecastSpellPlan aims at doSpell's prey (aimed EnemyA → EnemyB 290 / 287).
- Random shots: `plan.randomShots`; a body the draw is sure to hit wears every shot; any other one shot with a 0..max
  spread; badge "🎲 MAYBE · ×N RANDOM SHOTS".
- Swing Door: the aim is the hinge (`swingDoorResolve`, auto pick for an enemy's own tile); push away from the hinge.
- Sky moves: pure `skySwoopTakeoffZ(unit)` (doSpell's `_skySwoopTakeoff` reads it) — the preview takes off first, so
  the drop counts from up there and a wind caster gets 'Air' (Predator Drop 730 = 730, Descending Wrath 961 = 961).
  The skyThrow GRAB shows the throw onto the victim's own ground (To the Moon 766 = 766); the landing pick then reads
  the real tile. Predator Drop's drain heal shows on the caster.
- New kinds, read only when the row deals damage (`_FORECAST_DAMAGE_KINDS`): debuff (Star Crossed's zodiac ×1.5,
  groundsFlyers), steal + Plunder, doorBreach (the landing pick, the rear rider armed like doSpell's
  `state._doorRearCast` and restored, Drop In's landing splash), zoneDebuff `zoneCastDamage` (Outbreak), deployObject
  (contact blast on every body; detonateOwn; an armed trap keeps the tile preview), terrainCreate (doSpell's footprint
  rules + a spring's one-tile overflow, ±10, missesFlyers tag "FLIES ABOVE IT", execute floor, fresh deep water's 36
  drag-under first, tag "DRAGGED UNDER").
- Multi-hit: `h.split` (each hit's take); badge "N HITS × each" / "N HITS: a + b" / "N HITS OF lo–hi".

## THE DASH APPROACH + THE JUMP SWINGS (2026-10-27)

mondo: "Any spell that is a non damaging dash move like that needs to be included in move+attack/cast calculations. Like
if i can dash+cast or grapple+attack etc then that needs to show up in the action menus." and "is jump+cast/attack
calculated too? it needs to be if not". Before: casts counted walk, jump and the height verbs; attacks counted the one
walk only; no spell counted anywhere.
- battle.js `spellOnlyMovesCaster(spell)`: a spell that only carries the caster and keeps the turn (not spellEndsTurn):
  a damage-free dash (Sprint, dashOnlyMoves), a self teleport/blink (not teleportAnyUnit), an escape, an ally-only swap,
  Grapple's selfPullOnly reel.
- `selfMoveApproaches(unit)`: every landing such a spell gives this turn, as approach entries `{ x, y, z, moveCost,
  _viaSpell: { name, id, x, y, z, ap, mp } }` (_viaSpell x/y/z = the cast's aim). Aims gate on spellAimProblem (+ the
  swap ally rule; Grapple's 'blocked' from THE GRAPPLE REEL); landings come from forecastSpellPlan's caster move
  (Grapple: grappleLandingFor; escapes: escapeLandingFor, the player's pick). Blocked spells (getSpellBlockReason, Clash) are left out. Cached by unit + board positions.
- What may follow: `selfMoveAllowsAttack` (AP left for the swing) and `selfMoveAllowsCast` (AP, MP for both, the one
  spell per turn: a cast after it only lists while a press opened a second; Brand lock). No rule changed.
- Order everywhere: walk, then jump, then the move-only spells (then the height verbs for casts). Wired into
  findSpellApproachTile, _findSelfNovaApproachTile, TargetQuery.hasReachableTarget, findAttackApproachTile,
  _getAttackApproachTargets (via `_attackLeapApproaches`: jump tiles when AP >= 1 + attack, then the spells), and
  hud.js findMoveIntoRange + the cross / beam / tile-AoE candidate lists (`_mtSpellCands`).
- Run: `_runSelfMoveStep` casts the move-only spell through doSpell (relayed online like any cast), waits until its
  finishAction has marked it used and the caster has moved (an online guest sees both through the host snapshot; 6 s
  cap), then the attack / cast. _moveThenAttack now runs jumps too (doJump, 680 ms, as _moveThenCast).
- Labels: `_mtVerb(mt)` (hud.js) names the leg: rows read SPRINT→ATK / DOOR DASH→ATK / JUMP→CAST, the CONFIRM chip
  the same, the prompt bar "<verb> + attack / cast" (approachCastFrom returns `verb`).
- Browser-checked (VS CPU, Mount Shasta 10x10): after a crit press Catgirl's Love Bite listed the flying Gargoyle as
  SPRINT→CAST (Sprint onto the 3-high pillar G6), CONFIRM dashed then bit; a rooted DOOR Agent's attack list showed
  Machine Elves as DOOR DASH→ATK and CONFIRM teleported + swung. Shots in project files dash-approach/.
- Existing rule worth knowing: rooted only stops walks and jumps, so a rooted unit's teleports/dashes still list.

## THE GRAPPLE REEL (2026-10-27, mondo: "grapple should have more range ... the spell preview shows a bunch of eligible tiles but clicking on them says that it needs to be a wall or pillar or unit")
- Range 3 → 5 (data.js `raceGrapple`; the Grapnel Gauntlet grants the same row). Still 1 AP, no damage, does not end the
  turn, so Grapple + Attack works in one turn (checked in the browser: reel 2 beside Yeti, then a crit).
- The anchor requirement is GONE (the coordinator's pick, flagged to mondo): the hook bites whatever the click names and
  reels the caster straight along the line (`_ewLineTiles`) — ONTO a free tile, or onto the tile BESIDE a wall, a shut
  door, the Cube, an object, an ally or an enemy. Every tile on the way must be clear (`canOccupy`).
- ONE walk: battle.js `grappleLandingFor(unit, x, y, {viewer, partial})` → `{x, y, moved, anchored}` or null. Used by
  doSpell (partial: a body nobody saw stops the reel short), `getSpellRangeTiles` (a tile is in reach only when the reel
  works), `spellAimProblem` (new code 'blocked' → "Line blocked"), the forecast, ui.js lit tiles (landings blue 'move',
  unit anchors gold 'move ally') and the hover arrow + ghost. `viewer` = the caster's side: a body hidden by fog or
  stealth never blocks the lit tiles (no leak). `isGrappleReel(spell)` = the selfPullOnly row.
- The "nothing happened" tile: utility's minRange 0 lit the caster's OWN tile, and the target drum pre-picked the caster
  ("BIGFOOT ✓ CONFIRM") — CONFIRM/click refused it. The caster is never a Grapple target now (spellTargetUsableOn), and a
  MOVE→CAST row is offered only for a body out of reach, not one whose rope is just blocked.
- Type badge: `spellTypeMatters` no longer counts the self reel (it never damages).
- AI unchanged except it only picks an ally the rope actually reaches.

## THE TYPE SPREAD (2026-10-27, mondo: "the game is dominated by human and anomaly type characters")
- Proposal page (counts + picks): https://claude.ai/artifact/CEWMYMgVnu8kRr8R1swS1S. mondo picked the retypes; no new characters.
- data.js RACE_PROFILES types: Mad Scientist tech/unholy, Men in Black tech/anomaly, Priest divine, Nun divine,
  Black Goo unholy/alien, Symbiote unholy/alien, Zombie unholy, Mummy unholy, Barbarella human/tech, Annunaki alien/divine,
  Occulus alien/divine, Watcher divine/alien, Ghost anomaly/unholy, Reptilian alien. Professor and Mech unchanged (his call).
- Spread (131 races, duals count twice): Human 57→49, Anomaly 50→45, Unholy 32→34, Divine 19→20, Tech 16→17, Alien 15→20.
- FINISHERS type tags moved with the race so the execution keeps STAB: Reptilian alien, Barbarella tech, Black Goo unholy,
  Occulus alien. Spells keep their own spellType (no spell retyped).
- types[0] changed for 10 races, so their duo combo (COMBO_REGISTRY), cinematic accent and story customs line follow the new
  first type. Tutorial Tape 2 line "SISTER is HUMAN and DIVINE ... zombie HUMAN and UNHOLY" rewritten to the new types.

## THE BLIGBLOG (2026-10-27, mondo's Meshy upload)
- R2: `Races/bligblog/Meshy_AI_bligblog_Running.glb` (rigged, 58 joints: fingers + extra Bone_0xx, Running clip only;
  the shared UAL/MAL libraries retarget onto it) + `bligblog.png` (64×128 sprite, also the portrait).
- Type ALIEN. Class specialist, stats = the specialist medians with VISION 4 (HP 946→900 pays for it).
- Kit the Time Cop's way: RACE_ABILITIES `[]`, shared families only (ufo, alientechnology, eyesight, trickery), no
  signature family. RACE_TREE: Probe · Baleful Gaze/Implant · Hypnotic Pulse/Abduction Beam · Death Gaze/War of the
  Worlds. Excludes raceBorrowedClaw (the skinwalker's). No FINISHERS row: the Alien typed execution (Abduction).
- No passive, no lore, no DOOR_ROSTER_LINES / customs line (mondo: no invented flavour). POINT_OF_ENTRY Area 51,
  biomes the grey's (space, clandestine), price 250.
- party-builder.js pbFinisherDef now passes the race's types, so a race with no FINISHERS row shows its typed
  execution in the builder (it showed the Anomaly one before).

## PRIEST + NUN MERGED (2026-10-27, mondo: "the priest and the nun are supposed to be male and female versions of the same race ... like the cowboy and cowgirl or the male and female pirate")
- One race key, `priest`: label Priest (male) / Nun (female, `labelFemale`). The old `nun` race is gone from AVAILABLE_RACES
  (and server.js). The "Priestess" label is gone (she was the priest's female before the Nun split off on 2026-09-08 and
  wore the same whitemage female GLB as the Nun).
- data.js `RACE_MERGED = { nun: { race: 'priest', gender: 'female' } }`: state.js normalizeRaceKey + resolveIdentityForBuild
  read an old 'nun' as a female priest; profile.js backfill rewrites saved team slots; hqPartyNormMember rewrites story
  party members; isUnitOwned counts an owned/captured nun as owning the priest; online.js normalizes a guest slot. A team
  that fielded BOTH is flagged by ONE OF EACH (teamDuplicateRaces), never deleted.
- Spells: RACE_FAMILIES.priest = the priest's + the nun's (holyorders, nun/Convent, biblestudy, light, healingmagic,
  angelic) = 32 spells; the nun's RACE_ABILITIES rows moved under 'priest'; SPELL_FAMILIES.nun.unique = 'priest'.
- Gender-only spells: data.js `RACE_GENDER_SPELLS` (priest: male Holy Water + Last Rites, female Ruler Smack + Vow of
  Silence). raceExcludedSpellIds(race, gender) adds the other gender's; the pool functions take a trailing `gender`
  (raceFamilyPoolIds, unitSpellPoolParts, unitSpellPool, spellAddVerdict, buildUnitSpellTree, isTreeLoadoutLegal,
  treeLegalSubset, buildTreeLegalLoadout, raceDefaultKit). No gender = the whole pool (Spell Library, tooling).
- Stats / physique / tree / price: the Priest's rows (the Nun's old stat row is in a comment for the race editor).
  Devout (heals +20%) is the merged race's passive, both genders.
- Finisher: `FINISHERS['priest:female']` = the Nun's Ruler; getFinisherDefForRace(race, types, gender) reads the
  `<race>:female` row first (battle getFinisherFor, party-builder pbFinisherDef). Lore 'priest:female' (getCodexLore
  gender), roster lines 'priest:female', customs line moved to 'priest'.
- Looks: male = R2 Races/priest/Meshy_AI_priest_Running.glb (rigged, 67 joints, library-animated like the Spy) +
  Races/priest/priest.png (same pixels as the male whitemage sheet); female = the whitemage nun GLB + female whitemage sheet.
- Room NPC spots: the nun's spots are `race: 'priest', gender: 'female'`, the priest's `gender: 'male'`; three-renderer
  honours a spot's gender and counts priest:male / priest:female apart for the crowd cap.

## THE SPY SPLIT (2026-10-27, mondo: "the female spy is supposed to be a different race from the men in black")
- The Spy was the men in black's female form (RACE_PROFILES labelFemale 'Spy'), so the one-of-each rule and the
  labels treated the two as one unit. She is her own race `'spy'` now: female only, same sprite
  (`Races/spy/spy_female.png`), same 3D model (`Races/spy/Meshy_AI_spy_female_Running.glb`), same EWFaces face.
  The men in black are male only (RACE_SPRITE_GENDERS 'male', no labelFemale).
- Spy: type HUMAN/TECH (Barbarella's pair). Class assassin, stats = the assassin medians (HP 733, MP 138, ATK 131,
  DEF 84, M.DEF 91, M.ATK 84, VISION 2, CRT 26, SPD 145). Kit the Time Cop's way: RACE_ABILITIES `[]`, shared families
  only (seduction, spygear, weaponstraining), no signature family. RACE_TREE: Knife Throw · Charm/Poison Dart · Dead
  Eye · Sneak Slash. Excludes Soul Suck, Enthrall, Draining Embrace (Barbarella's cut) and Agent Vanish (the men in
  black's vanish). FINISHERS row: her own FEMME FATALE (below), typed human. Basic attack ranged (the pistol).
  RACE_KITS / RACE_JUMP / biomes / POINT_OF_ENTRY copied from the men in black. No lore, passive, roster or customs line.
- The men in black keep every spell, family, stat and the Neuralyzer finisher. MIB unchanged.
- Saves: profile.js `_spySplit` (once per profile, `_spyV`) turns every saved-team slot and story party member that
  fields a female men in black into the Spy; her spells keep what her pool allows and the rest is filled from her tree.
  Owning the men in black grants the Spy (profile mirror + server.js getOrBackfillEconomy).
- HQ: agents a room files as `gender: 'female'` (intake clerk, cashier, …) spawn as the Spy (same model as before);
  the alternating default agents and the online operatives are all men in black now.
- FEMME FATALE (2026-10-27, mondo: "dont give her succubus's finisher, she needs her own"): FINISHERS.spy sig
  `femmeFatale` (glyph 🔫, tagline ONE KISS. ONE BULLET.). battle.js _FIN_DIRECTORS.femmeFatale (2200/3600/2200 ms, the
  usual skeleton + doFinisher damage) + three-vfx-effects.js `_sigFemmeFatale3D` (exported sigFemmeFatale3D) + the forge
  stage `_FIN_STAGE.femmeFatale`. Beats: four white dots slide in and the last opens the gun barrel (dark floor outside a
  white rim, spiral rifling) · she slinks in (red stand-in) · a lipstick 💋 hangs over the victim (caption 💋 MARKED) ·
  she steps back, red laser sight, one shot from the hip (muzzle flash, tracer, blood) · the red runs down the barrel,
  the body falls back, the iris closes · caption SHAKEN, NOT STIRRED. Checked in a VS CPU battle (frames in
  /mnt/project-files/spy-split/). The forge's preview stage drew nothing in the cloud browser for ANY finisher
  (Kiss of Death too) — a cloud-only rendering gap, not this finisher.

## THE TRAINER REWORK (2026-10-29, mondo: "something is fundamentally wrong with the entire ai training if a 6 hour session of thousands of matches didnt improve the ai at all") — battle.js, map.js, ai.js v4.20, train_headless.js

The 10-29 long run (4,822 matches, 82 A/B experiments, 5 adoptions) played 382-381 against the AI it started from.
The five adopted values are now the shipped basis (AI_WEIGHT_DEFAULTS value, `prev` = what they replaced; the two
AI_TUNE ones and the ai.js wght() fallbacks match): Arena Score Play 2.125, Search Value 285, Tower Finish Push 35,
Anchor Caution 0.5, Move-Then-Act 0.985.

Why the old trainer could not work: one weight per experiment, win/loss only (a 5% edge needs ~1,500 matches; an
experiment had 60), every lab match on one arena, and arenas that hand one seat 70-87% of the wins. It adopted by SPRT
luck about as often as by signal. And it could only re-weigh numbers: nothing it did could teach the brain what it
did not look at.

THE PAIRS (battle.js `_labPair*`): Training and Strength Test play every match twice: same arena, same mirror teams,
same engine seed (startMatch `_labPairSeed`), the two sides swap seats (`_labSideASeat`). A new pair moves to the
next arena of the PvP pool (`_labPairPrepareTeams` in restartDevSimFromBuilder). THE GRADED RESULT (`_labMatchValue`):
a score finish counts half the win + half tanh(point gap / 100); a Cube / Keys / wipeout win is 1. `_arenaCompositePts`
is the buzzer's sum.

SPSA (`_spsa*`, IndexedDB `ai-spsa-v1`): each pair nudges EVERY weight by a random ±10% of its range (side A all +,
side B all −); after the twin, every weight steps SPSA_ETA × pair result toward the better side. The A/B experiment
code is still there but never starts (getAIWeight takes the SPSA branch first). `_SPSA_NEVER`: Search: Centre Odds
(no effect), Hard: Reply Check (Hard only). The 20 weights the A/B had retired are trained again. The CPU plays the
running θ (the same trained table, ai-weights-v15). train_headless.js: no shards for training; every --sync-min
(default 20) the runner adds up every worker's moves since the last sync and sets every worker to that θ (`_ewSpsaState` / `_ewSpsaSetTheta`).

WHAT THE AI DID NOT ACCOUNT FOR (ai.js, each a trainable weight, 0 = the old behaviour):
- zoneTileValue_v1 `_zoneTileCost`: the round-end Nexus burn (25% max HP in a zone the other team owns) and heal
  (15% HP + MP in an own zone) on the tile it ends on.
- nexusHoldValue_v1 `_nexusHoldValue`: a zone pays its points every round to the buzzer, so round 3 is worth ~6× round
  18 (the old urgency term grew toward the buzzer, backwards).
- oppAttackCaution_v1 `_oppAttackCost`: the expected opportunity attack on a move away from an adjacent enemy.
- healLifeLine_v1 (healValue): a heal that lifts the patient out of the enemy team's kill range saves a kill; one that
  leaves it inside is mostly wasted.
- forecastTrust_v1 `_fcRatio` (THE FORECAST ORACLE): the AI's damage copy (`_estDamageRaw`) was >15% off the on-screen
  forecast in 20% of 5,800 single-target reads (Giant Smash ×1.52, Dead Man's Hand ×1.47, Rampage ×1.27, High Noon
  ×0.52, Predator Drop ×0.64, Grotesque Dive ×0.78); each (attacker, spell, target) is read once per AI loop through
  forecastBasicAttack / forecastSpellPlan and the copy is scaled to it.
- arenaPointValue_v1 `_ptv` (was the fixed ARENA_PT_VALUE 4) + cubePointsValue_v1 `_cubeHitPts`: a Cube hit pays
  Arena points at the buzzer (~19 for a 280 hit) whether or not the Cube falls; score-decided matches are won by
  kills (+36 points on average), the Cube (+33) and zones (+24).
Not built (listed for mondo): the CPU never Climbs; never uses a lift (ENTER); ignores enemy cooldowns and counters /
Overwatch in its threat field.

RESULTS (cloud lab, Strength Test pairs on the rotating 12×12 PvP arenas, 4 browsers, ~16 matches/min with
`--disable-gpu`):
- New AI, untrained (v4.20 + the new basis) vs the AI on main before this PR (v4.19 + its five old values): 175-157 over
  332 matches (52.7%, graded 53.1% ±4.5). The blind-spot weights alone (zone tiles + opportunity attacks + zone clock vs
  off) were 74-74: the forecast, the point prices and the Cube points carry it.
- SPSA training: 1,962 matches in 2 h on the new code, 0 page errors; 35 of 48 weights moved more than 8%.
- Trained vs the AI on main: 250-197 over 447 matches = 55.9% ±4.6 (graded 55.8% ±3.9, 222 pairs: 69 won both legs, 43
  lost both). The trained side did more Cube damage (893 vs 702) and scored 384 vs 358 points.
- Trained vs untrained (same code): 237-203 over 440 = 53.9% ±4.7 (graded pairs 53.6% ±3.8). The 6 h A/B run had moved
  nothing (382-381); 2 h of SPSA moved it ~4 points.
- Hard's one-move reply check (hardReplyFactor) on the new code vs Normal: 7-19 after 26 matches; dropped as a lever.
- What CPU turns are spent on (6,486 activations, 9 min of lab): 35% walk only (32% two moves), 19% deal damage.
The trained θ is baked into AI_WEIGHT_DEFAULTS (value; `prev` = the basis) and the 17 AI_TUNE fallbacks. Schema 15:
the old ai-weights-v14 table stays in IndexedDB but no longer overrides the defaults (every key of it was filled, so it
would have hidden the whole new basis). Harness + logs: /mnt/project-files/ai-training/rework-20261029/.

## THE KEYS SHOWN AGAIN (2026-10-28, mondo: "get rid of all those hidden key rules ... I just dont want the combat log to give away the exact tile the key is dropped on")
- Removed the whole Hidden Keys layer of 2026-10-23: map.js `keysHiddenFor` / `shownCarriedKeys` / `addKeyLog`, battle.js
  `_logKeyHidden` / `_presentKeyFind` / `_playKeyFindLocal`, online.js `key-private` relay + the `_ewNoRelay` guards. Enemy
  carriers show the Key badge on their plate, KEY+ chip, "Carrying ×N" / Key Charge rows, card MOV, the real count on the
  scoreboard (no "?"), Keys in the shown ARENA score, the entropy orbs, the KEY SECURED celebration (relayed to the guest
  as before), and dropped Keys are visible to both teams again. Inspect / find / nothing-found lines are tagged to the
  searcher's team as before (online/fog: own team only).
- KEPT: `dropHourglassesFromUnit` logs "X drops N Keys." with NO tile, for everyone (mondo's one rule).
- KEPT (bug fixes from that PR): Far Sight tile pick (no ally list / pre-pick, tile prompt, fog-exempt click, desc),
  guest tile-cast reach refusal (`_ewGuestBoardPick`), `_forecastConduction`, the MOVE→CAST CONFIRM chip, and the later
  gold 'pickup' float for "+N KEY" (Cube vs Keys report).

## THE SUPPORT FORECAST — EVERY HEAL PREVIEWS (2026-10-29, mondo on the 10-28 VS CPU report: "previews need to be robust, even heals")
The report: Divine Light's target rows showed no heal amount, and the Cube row in ATTACK showed only "HP 92%".
- Why heals were blank: ui.js `_estimateSpellHeal` read only `spell.heal` (3 rows); 20 of the 22 heal rows carry `healAmt`,
  and selfHeal read `healPct` (the field is `selfHealPct`). The estimate also added spell power the cast never adds.
- Fix: the cast and the forecast share helpers (battle.js "THE SUPPORT FORECAST", above `_FORECAST_KINDS`):
  `spellHealAmountFor` (heal kind), `healAllAlliesOf` / `healAllAmountFor`, `selfHealAmountFor`, `spellShieldGainFor`
  (shield kind + a buff row's `shield`), `aoeShieldAlliesOf` / `aoeShieldPerAlly` / `aoeShieldAfter`, `reviveHpFor`.
  doSpell's branches call them. applyHealingToUnit's scaling is `_healScaledAmount`; `healLandsOn` = what it would return
  (realm gate, supportScale, Devout, Grievous/Gooed, missing-HP cap), no state touched.
- forecastSpellPlan now reads the support kinds (`_FORECAST_SUPPORT_KINDS`: heal, healAll, selfHeal, shield, aoeShield,
  buff with selfHealPct/shield, cannibalize, transfer) plus Miracle's healOnSwap, an escape's selfHealPct and the lifeDrain
  self-heal through `healLandsOn`. A hit only helped has `h.heal` / `h.shield` and `h.support` (no strike arrow, kept out
  of `_cineNoteCast`'s frame guard). Divine Light's `healAdjacentDamage` sear rides the real hit pipeline.
- Readers: ui.js `forecastSupportOn(caster, target, spell, castFrom)` → {heal, shield, dmg}; `_estimateSpellHeal` and
  `getPendingDamagePreview` (`_supportPreviewVal`, an `all` list: Heal All's team, the sear) use it; `_fcRenderBadges`
  draws +N 🛡 and the ally's buffs/CLEANSE. hud.js target rows (≈+N, +N 🛡, a revive's ≈+N HP, Sacrifice giver −N),
  ally quick menu (+N real, not the row's base), turn icons (forecast.all).
- Cube: `getCubeAttackForecast(unit, tw, { castFrom })` — the report's Cube row was a JUMP→ATK row read from where the
  unit stood (null). Target list + tile menu "Attack Cube" rows show ≈−N.
- Browser-checked (VS CPU, Mount Shasta): Divine Light row ≈+140 → healed 140; its sear forecast 133 → 133; Miracle +100
  on the ally quick menu; Cube MOVE→ATK ≈−53 (48–66) → 50. 70 support rows forecast with no errors.
- Not previewed (no instant number): zoneHeal (Sanctuary, Temporal Tide), seedHeal, deployObject auraHeal (per turn).

## THE WEATHERS TOGETHER (2026-10-29, mondo on the 10-28 playtest: "weather interactions need to actually work and make sense")
- Playtest: Drought and Blood Rain ran at once R7-R9. Fixed under the existing rules (no new rule):
- DROUGHT HEALS 50% FOR REAL: `healMult: 0.5` only ever scaled getEffectiveHealBonus's bonus (unit.healBonus, 0 on nearly
  every unit), so a Drought never cut a heal. battle.js `applyHealingToUnit` now scales the WHOLE heal by state.js
  `getWeatherHealMult` at the recipient's tile (spells, potions, drains, Blood Rain's Unholy heal); getEffectiveHealBonus
  dropped it (no double). Previews mirror it: ui.js spell heal row, `_estimateSpellHeal`, `_estimateHealPotionHeal`, the
  potion bar preview. Revive already read it (getEffectiveRevivePct). Round regen untouched (the desc says healing).
- THE DROUGHT DRIES LAST: state.js `tickWeather` runs every Drought's `evaporateBattleWater` after all weathers poured
  their round share and the ending ones left theirs (Blood Rain listed first, or dissipating, left fresh pools on a
  dried board). The round always ends with the fight's water/blood/ice gone while a Drought lasts.
- A CAST WEATHER RENEWS, NEVER STACKS: spawnWeather already never forms a weather on top of itself (10-24); the
  summonWeather cast (battle.js) stacked a second copy (two Blood Rains = double burn/heal). Now a cast of a weather
  that is up renews it: rounds = max(left, cast roll), it becomes the caster's, a storm's eye / patch moves to the
  picked tile; log "The X already up is renewed: N rounds left." (call flagged to mondo).
- ~~OPEN: how two clashing weathers combine (Drought vs Blood Rain / Thunderstorm / Hurricane / Blizzard): asked mondo.~~ settled 2026-11-07 below.
- OPPOSITE WEATHERS NEVER SHARE THE SKY (2026-11-07, elements playtest E1 Thunderstorm + Drought, E2 Thunderstorm +
  Sandstorm + Blood Rain; mondo "fix the other big bugs the elemental playtest found"; the card's recommended option):
  state.js WEATHER_REGISTRY `sky: 'dry'` (Drought, Sandstorm) vs `sky: 'wet'` (Thunderstorm, Hurricane, Blood Rain,
  Blizzard); `weathersOppose(a, b)`. spawnWeather + the dungeon floor sky (battle.js `_mdRollFloorAmbience`) never roll a
  kind opposite to one up; a summonWeather cast is the newer one and `driveOffOpposedWeathers(type)` ends the opposite
  one on the spot (log "The Drought ☀ is driven off by the Thunderstorm ⛈."), no leftover terrain; tickWeather first runs
  `settleOpposedWeathers()` (any pair left: the later one in the list stays). Not opposite (both stay): two rains
  (Thunderstorm + Blood Rain), Tornado, Earthquake, Solar Flare, Tesseract Storm. Guest gets it through state-sync
  (activeWeather + log). ui.js board fingerprint now hashes every weather's type (a swap kept the count).

## THE FLYER IS NOT THE TILE — flyer clicks vs tile clicks (2026-10-29, VS CPU playtest R9 + R7, mondo's notes 4/5 + bug 3)
mondo: "clicking a flying unit and clicking a tile need to be 2 separate things" (a click on the tile under the
flying Angel opened her ally menu instead of moving Bigfoot there).
- three-renderer `_screenClick` sets `window._ewGroundClick = !unitHit` around `clickTile` (cleared after).
- battle.js `_groundClickPassesFlyer(u)`: a ground click (no body hit) never names an airborne unit. With no verb
  armed or Move armed, the ground under a flyer is a tile click: the tile menu (Move here, Inspect ...), or the move
  itself. Only a click on the flyer's own body opens its menu. `_moveClickMenuTarget` uses it too, so the online
  guest's move click follows the same rule. Keyboard cursor / pad clicks are unchanged.
- battle.js `_boardBodyPick` (THE BODY IS THE PICK): with an attack or a unit spell armed, a click on a BODY of a
  shared column picks THAT body like its target-list row (selectTargetFromMenu): in reach = pick (next click
  confirms), MOVE→ATK / MOVE→CAST row = that pick, else refused with the out-of-reach line, mode holds. Called from
  clickTile and `_ewGuestBoardPick` (host and guest). Tile-aimed / directional / line casts skip it.
- ~~CALL: a click on the TILE of a shared column with a verb armed keeps the column rule~~ — mondo 2026-10-29: "the tile
  click should always mean the unit on the ground, clicking a flyer should require clicking on the actual flyer".
  THE TILE IS THE GROUND (PR after #657): battle.js `_armedUnitAim` (attack / unit spell / targeted item), `_groundAimPick`
  (a ground click in a column with a flyer names the unit standing there, picked like its row; nobody there = refused
  "Nobody on the ground there. Click <flyer> itself to aim at it."), `_hoverAimBody` (the armed hover: the body under
  the pointer, else the ground unit; no confirm arms on the ground under a lone flyer; hover picks now carry z).
  three-renderer `_boardPickBody` (the click's body filters, shared) + the armed hover aims at the body under the
  pointer (its own column), published as `window._ewHoverBodyId`. Tile / self / directional / line casts keep the tile.
  Checked in the browser: attack armed, ground under the enemy flying Anubis refused with that line, hover on his body
  aimed at him, a click on his body hit him.
- hud.js THE PICK IS LOUDER THAN THE HOVER: a target list with a ✓ pick gets `.hrlg-list.has-pick`; the picked row
  (.pend) joins the Selected look selectors (base CSS, the colour pass and the UI Maker's battle `buttonSel` /
  `selLabels` / edge lists), and a hovered / cursor row that is not the pick is washed out (saturate .3, brightness
  .72). Clicking that row still moves the pick + CONFIRM to it (checked in the browser: Divine Smite, Sharkman →
  Police Officer).

## THE SPELL POWER (2026-10-29, STATS24, mondo: "I want that power score to include the spells it has access to and what the spells do and how powerful they are ... if the data is saying blood and earth spells are better they need to contribute to the power score more")
- data.js `SPELL_POWER_RULES` + `spellPowerScore(id)` / `raceSpellPowerPool(race)` / `raceSpellPower(race)` / `raceTotalPower(race,
  range)` / `racePowerTargetNow()`. POWER = racePowerBudget (the statline, formula untouched) + SPELLS = the race's best
  `loadout` (5) spells of its pool (families + door wheel, no passives), each perPoint (50) × tier weight (I 1 · II 1.07 ·
  III 1.45 · IV 1.68, the STATS24 tier median dmg a cast) × element weight (1 + 4 × (element lab WR − 0.5)) × the spell's
  lab weight (dmg a cast ÷ tier median, shrunk by 100 casts, clamp 0.85-1.2); a no-damage spell counts ×0.25.
- Fit (STATS24 teamAdjusted, 124 races): statline alone r 0.421 → stats + spells r 0.472; the fit asks perPoint ≈ 46.
  Element weights from STATS21-24 pooled predicted STATS24 race WR out of sample (resid r ≈ 0.2-0.3). The lab damage
  weight HURT the fit a little (kept mild because mondo asked for "how powerful they are"); tier weights added nothing.
  CAVEAT: within the same race, carrying a blood / earth spell vs not moves WR only ±2 pts — the element edge rides with
  the races that carry it (big physical bruisers).
- The target is now the MEDIAN race's POWER (racePowerTargetNow, ±5 % colours); RACE_POWER_TARGET 262 is the stale
  2026-09-07 statline target, kept only as the fallback.
- Race Editor RACES table: STATS · SPELLS · POWER columns (sortable); the inspector shows "POWER = stats + spells · target"
  and a SPELL POWER list (each counted spell's points, tier, element %, lab dmg %).
- Balance Lab export: races[r].base.spellPower / .power, and statVsWinRate reads both.
- `node bake-power.js <newest export> [older exports…] [--fit] [--dry-run]` rewrites the BAKED-SPELL-POWER block
  (elementWr from all files, spellWeight from the newest) and prints the r before/after; --fit writes perPoint.
- FIX (same day): the spells part read 0 in the browser — battle.js already sets `window.spellPowerOf(unit, spell)` (combat)
  and overwrote the data.js function of the same name; renamed to `spellPowerScore`. The editor page no longer runs off the
  left edge (#raceEditorPage > .ms-container min-width 0; the RACES table scrolls in its panel). Checked in Chromium.
- spellWeight entries are now `[lab weight, the row's damage the lab saw]` (from the export's row snapshot); the game scales
  the weight by damage now ÷ damage then, so a trim / buff moves POWER before the next lab run.

## THE STAT RE-PRICE + THE STATS24 PASS (2026-10-29, mondo picked "Re-price from the data", then "lets go with all of those proposals")
- data.js RACE_POWER_WEIGHTS (points per unit): hp .21 · mp .26 · atk .61 · int .41 · def .31 · mdef 0 · spd 1.31 · vision 0
  · crt 0 · range 66 a tile past 1. Fit by `node bake-power.js … --fit-stats`: win rate = stats·w + spells, w ≥ 0, ridge λ 20
  on standardized stats toward the 2026-09-07 formula (the prior lives in bake-power.js STAT_PRIOR). STATS24: left-out-race
  r 0.63 (old formula 0.47). M DEF, VISION and CRT showed no link to winning, so they score 0 (flagged to mondo).
- Spell trims: Quake 160→130, Eye of the Storm 160→135, Vortex Slam 160→135, To the Moon 150→120, Full Burst 105→85, Wing
  Attack 65→45, Spike the Ball 65→45, Arterial Spray 125→110, Crystal Resonator 130→110, Descending Wrath 115→90.
- Spell buffs: Pocket Sand 70→100, Tesla Coil blastDmg 80→120, Lure 50→80, Leech Seed drain 5→8 % (tree 4→6.5 %, floor
  12→19; battle.js SEED_LEECH_PCT / TREE_AURA_LEECH_PCT), Team Strike 27→38 a hit (+ bonus hit), Blue Screen 80→110,
  Migraine 135→155, Telekinetic Slam 145→165, Sonic Boom 170→200.
- Race stats: Dinosaur HP 1715→1500, Seraphim HP 300→500, Occulus SPD 13→50 (move 2), Mermaid SPD 50→88 (move 3),
  Men in Black HP 410→600, Grey HP 495→650. Rows carry "STATS24 PASS 2026-10-29" comments.

## THE SPREAD (2026-10-29, Balance Lab team comp tracker, mondo: "it predicts who will win based off the teammates then sees if it beats the prediction or loses, kind of like an over/under spread in sports betting ... we can also see if any comps are overpowered")
- battle.js `BAL_SPREAD` + `_balSpreadFit` (ridge logistic, full Newton): P(team 1 wins) = sigmoid(side + Σ team 1 [race edge
  + w × POWER z-score] − Σ team 2). POWER (raceTotalPower) carries low-sample races. Rows = this build's log if 200+, else all
  (same as teamAdjusted, which is untouched). Race ridge 20 picked on STATS24 (992 matches): out of fold the favourite won 67%,
  forecast said 68%, Brier 0.203 (coin 0.25); powerWeight ≈ 0.32.
- Before each lab match (randomizeBothTeamsForDevSim → `_balMakeForecast`) the fit of the log forecasts it; recordBalanceMatch
  stores it as matchLog[].pred and tallies `stats.forecastLive` (n, favWins, favP, brier, last). Same IndexedDB key, old data kept.
- Spread tab (`_balSpreadHtml`): This match / Last match / Record lines, views Races | Role mixes (RACE_CLASS) | Race pairs | Teams.
  Tables are OUT OF FOLD over the whole log (5 folds), so old matches count. Race expected = its team's forecast with the race
  swapped for an average race; comps = the whole team's forecast. Over/under = actual − expected in win-% points, ±95%.
- Export: analysis.spread (record + calibration buckets, model, races, roleMixes ≥8g, racePairs ≥5g, teams ≥2g, beatForecast /
  underForecast) + analysis.forecastLive.
- Read: with EVEN GAMES random drafts the teammates average out over ~60 games (race expected 47-55%), so a race's over/under is
  close to its raw WR − 50; the gain is at small samples and in the comp lines. Exact teams almost never repeat in random drafts.

## THE GEM SPELLS (2026-10-29, Crystal Guardian, mondo: "crystal guardian should get like some amethyst or emerald spells" ... "surely we can think of some more common gems besides jsut emerald and amethyst")
- Context: the Machine Elves thread's inherent PRISM action is NOT for the Crystal Guardian or Ice Queen (mondo); the guardian
  got gems instead. It keeps its old prism-lattice spells.
- Six rows in its own Crystal Heart family (RACE_ABILITIES['crystal guardian'], ids sig*; mondo took the recommended five
  from a twelve-gem menu, plus Amethyst Lull): Ruby Spark (T1 fire, Burn 2), Sapphire Frost (T2 ice, Slow 2), Topaz Jolt (T1
  lightning, Stagger), Amethyst Lull (T1 psychic, Silence 1), Emerald Heart (T2 nature heal 20% max HP + Regen 2, CD 3),
  Diamond Lance (T4 earth physical 160, x1.5 vs Burn / Slow / Stagger, applies nothing, CD 2). Existing statuses and
  riders only; the tier rule holds (setups apply, the finisher only cashes in).
- Not picked (the menu, if he asks again): Garnet Edge (blood, Bleed), Emerald Snare (nature, Root), Onyx Shade (earth,
  Discord), Pearl Ward (water, Protect), Amethyst Geode (3x3, x1.5 vs Silence), Emerald Spire (x1.5 vs Root).
- VFX (three-vfx-effects.js, "THE GEM SPELLS", _cg*): mondo's crystal shard / crystal cluster models tinted per gem through
  _wpnInstance's `tint` (+ a little emissive), sized by _bodyK() so they fit a body on the 3.5 m squares. Ruby / Sapphire /
  Topaz = _cgGemBurst (a gem turns over the head and bursts, plus flame / a frost ring / arcs); Amethyst = a violet point with
  three rings closing in; Emerald Heart = a green stone over the chest (aura); Diamond Lance = a slim pale spike (the shard
  model squeezed to 0.3 wide) dropping point-first, shattering at 280 ms. All ride fire(), so the guest sees them.

## BUNNY CLUB + LAST CALL + HORN OF LIGHT (2026-10-29, mondo: "yes please" to giving the newer races their own families and finishers, then "yep, looks good" to the list)
- Bunny Girl signature family `bunnyclub` (SPELL_FAMILIES, kind 'signature', unique 'bunny girl', glyph 🐰, first in
  RACE_FAMILIES['bunny girl']). Three rows at the top of RACE_ABILITIES['bunny girl'], ids bn*: Cocktail Hour (T1 anomaly,
  magic 80, range 3, Discord 2), On the House (T2 human heal 80, range 3, CD 2), Cut Off (T3 human physical 135, adjacent,
  ×1.5 vs Discord, applies nothing). Existing statuses/riders only; the tier rule holds. Her House Rules passive already
  makes her immune to Discord.
- VFX (three-vfx-effects.js "BUNNY CLUB", _BN colours): Cocktail Hour = pink drops + an ice cube + a cherry thrown, a pink
  splash ring and stars (no cocktail glass / tray model in R2, so no glass is drawn); On the House = a gold ring, bubbles,
  a cork pop and glitter; Cut Off = a pink heel arc + star flash. All through fire(), so the guest sees them.
- LAST CALL (FINISHERS['bunny girl'] sig `lastCall`, was the succubus's kissOfDeath): battle.js _FIN_DIRECTORS.lastCall
  (2200/3600/2400 ms) + `_sigLastCall3D` (exported sigLastCall3D) + `_FIN_STAGE.lastCall` + a gold _FIN_RAYS row. Beats:
  a dark casino floor; six of the HQ casino's own slot machines (`ThreeRenderer.hq.propPreview('slot_machine')`) rise in
  a ring and spin; the lens-side machine goes see-through; she walks in from outside the ring and raises a hand; every
  reel stops on the gold symbol; coins pour from the trays and pile into a heap over the victim; THE HOUSE ALWAYS WINS.
- HORN OF LIGHT (FINISHERS.unicorn sig `hornOfLight`, was the angel's rapture): _FIN_DIRECTORS.hornOfLight
  (2200/3800/2400 ms, own rays in `_FIN_RAYS_OWN`) + `_sigHornOfLight3D` + `_FIN_STAGE.hornOfLight`; `_FIN_WARM.unicorn`
  warms the white_cloud. Beats: a ring of the game's white clouds parts; a shaft of light (the energy shader rapture
  uses) comes down on the victim; the unicorn rears (castSkyward) with a glow on its horn (head bone), climbs into the
  clouds, then dives straight down the beam (castMelee); the victim rises on the horn into the light and fades; PURE.
- Proven in a VS CPU battle (Mount Shasta 10×10): Cocktail Hour 215 + Discord, then Cut Off "Combo! … ×1.5 harder" for
  511 (forecast ≈536), On the House cast; both finishers filmed in slow motion. Frames in
  /mnt/project-files/bunny-unicorn-finishers/.

## THE BLIGBLOG + THE SPY SIGNATURES (2026-10-29)
mondo OK'd the list ("yeah that works for now"). Both races had empty RACE_ABILITIES; each now has its own signature family
(kind 'signature', unique race key, first in RACE_FAMILIES). Existing statuses/elements/riders only; tier rule holds.
- Bligblog, "Take Me to Your Leader" (👾): Goop Ray (bbGoopRay, T1 alien/water, range 4, 70 magic, Slow 2), Gibberish
  (bbGibberish, T2 sonic AoE r1 range 3, no damage, Discord 2, CD 3), Zap Zap Zap (bbZapZapZap, T3 lightning, range 3,
  135 magic, x1.5 vs Slow / Discord, applies nothing).
- Spy, "Honey Trap" (💄): Lipstick Pistol (spyLipstickPistol, T1 metal, range 4, 80 physical, Bleed 2), Spiked Martini
  (spySpikedMartini, T2 poison look, range 1, Stun 1, CD 3), Garrote Watch (spyGarroteWatch, T3 metal, range 1, 150 physical,
  x1.5 vs Bleed / Stun, applies nothing).
- Finisher: Bligblog got FINISHERS 'bligblog' = Return to Sender (sig returnToSender, alien type). The Spy keeps Femme Fatale.

## THE STATS25 PASS (2026-10-29, mondo: "Surely all of this data together can point to at least one clear thing with each outliar race's stats or spell pool or indiviudal spells ... Please do another balance pass")
Read: STATS25 export (630 Arena matches, builds elves-02 / bbspy-01 / bnuni-01, all after PR #661) + STATS24. Write-up (doc):
https://claude.ai/artifact/GwRLGGxMmPQePu12eD12Hq
- POWER vs race WR r 0.56 (stats half 0.52, spells half 0.31); +100 POWER ≈ +4 pts; team POWER gap 600+ → higher team wins 84%.
- Builds: within a race the drafted loadout moves WR about ±2 pts (R count, T4 count, spell count, no-damage count); 488 spells
  tested in vs out (race-adjusted) gave 10 past 2 SE where chance gives ~22. The POOL matters: no-damage share of a race's pool
  r −0.45 (Arena score ignores heals / buffs / summons), live damage slots r +0.41. PR #661: 4 of 6 stat changes moved races,
  none of 17 spell changes did.
- Ghost: Incorporeal (immuneDamageType physical) is the cause (1,894 damage taken a game, least of all races; 642 Cube dmg).
  Decision card sent to mondo; NOT changed in this pass.
- Changes (rows carry "STATS25 PASS 2026-10-29"): Penance 150, Holy Water 100, Star Crossed 105, Pie in the Face 125,
  Ninefold Scratch 46 a hit, Noisy Cricket 155, Death Gaze 200, Chart Topper 185, Mic Drop 95, Crack the Whip 150, Talon Rake
  100, Stoop Dive 155, Tube Feet + Five-Armed Crush range 2 (text "within 2 tiles"), Shattered Mirror 140, Dosed 105, Ego Death
  225; trims Eternal Slumber 140, Soul Suck 85, Nightmare Pulse 110, Tail Sweep 70, Cataclysm Stomp 70. Stats: SPD 160 (move 4)
  Dinosaur / Minotaur / Sharkman; HP Ghoul 1060, Juggernaut 1520, King Kong 1620, Dragon 1020, Goblin 820, Priest 700; Mech ATK 155.
- Left alone: Police Officer (twin Time Cop reads 52/62: noise), Bligblog / Spy / Bunny Girl / Unicorn (new kits today), Gnome /
  Angel (dead slots = CPU work). Not lab-checked (mondo: "dont bother with the cloud lab").

## THE POWER REFIT (2026-10-29, STATS24 + STATS25, mondo: "make it more accurate and robust representative of the data, so it needs to include passives and all that")
- POWER = STATS (racePowerBudget on the raw statline) + PASSIVES (racePassivePower: the effective statline minus the raw one)
  + SPELLS (raceSpellPower: `loadout` × the AVERAGE spell of the pool, was the best 5). raceTotalPower(race, range, stats?)
  returns { stats, passives, spells, total }; the 3rd arg lets bake-power.js score a race on the statline an export played.
- data.js `racePowerStats(race, stats, range, omit)` turns passives + element affinities into stats (POWER_TRAIT_RULES):
  damage-type immunity cuts physShare (0.51) of incoming damage; each affinity cuts element share × elemPart (0.51) ×
  (1 − mult; absorb −1, weak 1.5); HP counts HP ÷ (1 − cut), cut ≤ 0.8. Ray Gun = basics on max(ATK, M.ATK); Point Blank
  ×1.3 on the reach it covers; Reach / Ray Gun +1 RNG, Longshot +2; lifesteal + share × basicDmgPerGame HP; Mad Genius
  +1 stage (20) per `every` rounds over half avgRounds; night forms × 0.5; low-HP dmg bonus on 20 % of damage. CALLS (not
  measured): half of "other" damage counted physical, nightShare 0.5, lowHpShare 0.2, longshot +2.
- STATUS IMMUNITIES COUNT 0: the 37 status-immune races sat −0.6 pts below POWER across both runs (no effect). Flying and
  JUMP added nothing held out either (left out). Respawn / door / cryptid / trail / reactor passives count 0 (no number).
- SPELLS = average of the pool because the lab fields a draw of it (fielded damage share vs pool damage share r 0.98).
  Within a race a loadout with more damage spells wins only a little more (+6-11 pts per 0 → 100 % damage share).
- Weights (`node bake-power.js <STATS25> <STATS24> <older…> --fit-stats`, fit on the newest 2, `--fit-on=N`): hp: 0.3, mp: 0.7, atk: 0.68, int: 0.94, def: 0.6, mdef: 0, spd: 1.7, vision: 0, crt: 0, range: 92,
  perPoint 78. Prior-ridge λ 0.1 on standardized columns toward the 2026-09-07 formula + perPoint 50, w ≥ 0, rows weighted by
  games, fixed scale 2500 pts = 100 % WR (+100 ≈ +4 pts). Target (median race) moved 976 → 1261 on the new scale.
- Held out (r vs teamAdjusted adjWr): shipped formula STATS25 0.567 (STATS24 0.676, in sample) → fit on STATS24 read
  STATS25 0.650, fit on STATS25 read STATS24 0.729; each race left out 0.624 / 0.697. Step by step (mean of the four held-out
  reads): shipped shape refit 0.601 → + average-of-pool spells 0.632 → + immunities/affinities as HP 0.669 → + the other
  passives 0.678. NOISE CEILING: 40 games a race (STATS25) caps any score at r ≈ 0.62 against that run; STATS24 (64 a race)
  ≈ 0.83; the two runs agree with each other r 0.55.
- Race Editor: STATS · PASSIVES · SPELLS · POWER columns, a PASSIVE POWER list (each item's points = the score with it minus
  without it) above SPELL POWER (now every pool spell). Balance Lab export base.passivePower. Screenshots
  /mnt/project-files/balance/power-refit/.

## THE STATS26 PASS (2026-10-29, mondo: "can we not just literally make everyone's power level the same? Or at least plus or minus 100 of the average/median? ... adjust a stat or 2 that makes sense (or currently doesnt make sense) for each unit", then "dont do it for every race, just the ones the balance lab data shows are weak or strong. dont change a race's stats if their win rate is near 50 %")
- Read: STATS26 export (504 Arena matches, builds powerfit-01 / treeplatecam-01 / latelook-01, all after PR #668 + #669). POWER from
  PR #669 read this run (never seen in its fit) at r 0.555; +100 POWER ≈ +3.1 pts here.
- Rebake: `node bake-power.js <STATS26> <STATS25> <STATS24> <older 3> --fit-stats --fit-on=3` (three runs in the fit now). Weights
  barely moved (hp .27 mp .76 atk .69 int .99 def .7 spd 1.7 range 82, perPoint 77); held out S26 .555 · S25 .651 · S24 .729. Median 1249.
- Who changed: a race whose STATS26 team-adjusted win rate is 42 % or lower / 58 % or higher (about one noise-width, ±8.8 pts at 32
  games, off 50) AND whose POWER is more than 100 off the median on the same side: 30 races. Races near 50 % were not touched; lab
  outliers whose POWER is in band (Honda Civic, King Arthur, Sheriff, Firefighter, Skeleton, Swamp Monster, Succubus, Police
  Officer, Door Agent, Chef / Swordfighter, Antperson, Golem, Goblin, Bee Queen, Pirate, Cosmic Wraith) or on the other side (Rabbit
  59 % at −204, Robot 40 % at +174) were left alone: that is what POWER can't see.
- How: HP + the race's own damage stat (ATK, or M.ATK when most of its damaging pool is magic), the gap split in half, landed at
  about ±75 of the median; move 5 → 4 (SPD 160, the STATS25 move) for fast strong races; move 2 → 3 (SPD 90) only for Shaman,
  Occulus, Hippie, whose HP + M.ATK could not close it. Caps: cuts ≤ 30 %, raises HP ≤ ×1.7 (or up to 1000), damage stat ≤ 200.
  Nephilim and Dragon hit the caps at +162 / +160; mondo then said: keep their unique spells, "cut spells from their shared
  spell families": RACE_SPELL_EXCLUDES drops Quake, Rockslide, Stone Drop, Ground Slam (Nephilim) and Vortex Slam, Eye of the Storm,
  Inferno, Meteor (Dragon), plus SPD 160→145 (still move 4) → +89 / +82 (pools 19 / 20). Own-spell damage trims were NOT shipped. Rows carry
  "STATS26 PASS 2026-10-29". Not lab-checked.

## THE STATS27 PASS (2026-10-29, mondo: "do another balance pass. i want an analysis on every tab in the breakdown and how the data can be used to balance the weakest and strongest units")
- Read: STATS27 export (587 Arena matches, all on build 20261029-stats26-02-cors = PR #673). Analysis page (every tab) is an Artifact
  linked from the thread; the numbers below are its headlines.
- PR #672/#673 WORKED: the 14 races cut in STATS26 went 64.1 % → 51.0 % and the 16 raised went 34.7 % → 51.0 %; the untouched
  races' run-to-run slope (0.47) predicted 56.6 % / 42.8 % from regression alone, so the stat changes moved them ~6 / ~8 pts.
  Single races swung far more than that (Hippie 32→62, Glitch 32→65, Tree Person 59→28, Sharkman 63→38): at 38 games a race the
  noise is ±8 pts (1 sd), and the true spread of race win rates is now only ~4-5 pts sd.
- Rebake: `node bake-power.js <STATS27> <STATS26> <STATS25> <STATS24> <older 3> --fit-stats --fit-on=4` (fit-on=4 read every run
  better held out than 3). Weights hp .28 mp .62 atk .61 int 1.06 def .56 spd 1.62 range 84, perPoint 77; held out S27 .44 · S26 .55
  · S25 .66 · S24 .74. S27 reads lower because the last pass squeezed 30 races into ±75 (less spread left for POWER to explain).
- Who changed (rule, flagged to mondo): a race unchanged since STATS26 counts on STATS26+27 pooled (~70 games) and changes when its
  90 % Wilson range is all on one side of 50 %; a race changed by PR #672/#673 counts on STATS27 alone and needs the 95 % range.
  → 8 weak (Tree Person, Jellyfish, Angel, Golem, Bligblog, Antperson, Seraphim, Voidweaver), 8 strong (Honda Civic, Undead, Bigfoot,
  Cyborg, Firefighter, Cowboy, King Arthur, Succubus). Glitch (65 %, S27 only, 90 % but not 95 %) left alone.
- How much: half the pooled gap to 50 % (the regression-to-the-mean share), at 100 POWER ≈ 4 pts; capped at 200 POWER; races
  where POWER and the lab agree and POWER stays >100 off go on to ±75 (Angel, Seraphim). Which stat: the Races-tab detail picks it
  (survival → HP/DEF; damage/kills → ATK/M.ATK by the pool's damage type; move/dry turns/Cube damage → SPD; casts a game → MP; utility
  cast share + no-damage pool → RACE_SPELL_EXCLUDES of SHARED no-damage spells only, never tree rungs, default-kit or unique spells).
- Rows carry "STATS27 PASS 2026-10-29". Not lab-checked.

## THE STATS28 PASS (2026-10-29, mondo: "analyze and balance", with ew-balance-stats28.json)
- Read: STATS28 export (1,499 Arena matches, ~97 a race; builds zonemove-01 1,346 / chessset-02 76 / hwcoffins-01 77, all after PR
  #674 and all before PR #681, so Trick or Treat's AoE damage + heal is NOT in this data; Jack o Lantern 44 %, not touched). The
  Crystal Guardian gems (#664) and Machine Elves prisms (#663/#665) were already in STATS25-27. Analysis page linked from the thread.
- PR #674 WORKED and the raises OVERSHOT: the 8 raised races 32.7 % → 54.5 % (regression alone predicted 42.8 %), the 8 cut races
  62.4 % → 49.5 % (predicted 55.1 %). Golem 34 → 68, Angel 29 → 63, Tree Person 28 → 61. Untouched races S27 → S28 slope 0.42, r 0.45.
  True race spread ~5 pts sd vs 5.1 pts binomial noise per run.
- CALIBRATION (new): on those 16 races a stat change moved win rate ~5 pts per 100 POWER (raises and cuts alike) once the two
  move 1 → 2 races are left out; POWER's own cross-section says ~3.4. Move 1 → 2 (Golem, Tree Person) was worth ~+20-25 pts on
  ~140 POWER, far more than POWER prices it. So this pass sizes at 20 POWER per point of the half-gap and changes NO move.
- Rebake: `node bake-power.js <STATS28> <STATS27> <STATS26> <STATS25> <STATS24> <older 3> --fit-stats --fit-on=5` (fit-on=4 put 1.26 on
  VISION, 5 kept it 0 and read S27/S26/S25 better held out). Weights hp .28 mp .3 atk .56 int .99 def .27 spd 1.35 range 68, perPoint 65;
  held out S28 .49 · S27 .40 · S26 .54 · S25 .65 · S24 .71. PR #674's POWER read S28 (fresh) at .49. Median 1010.
- Who changed (same bar as STATS27, flagged): unchanged since STATS27 → STATS27+28 pooled (~135 games), 90 % Wilson range off 50; changed
  by PR #674 → STATS28 alone, 95 %. 17 strong, 12 weak; Ghost (61 %) left alone again (its Incorporeal card is still open). A 95 % bar
  everywhere would drop Gangster, Fallen Angel, Cult Leader, Annunaki, Time Cop, Reptilian, Bee Queen (their changes are the smallest).
- SPELLS FIRST: own (one-race) damage spells with 20+ casts at ≥ 1.25× (strong race) or ≤ 0.8× (weak race) their tier's median damage a
  cast: The Last Trumpet 160→135, Birch Switch 85→75, Host-Fetter 70→60, Valkyrie Spear 100→85, Divine Swoop 125→110, Morning Star 170→150;
  Tongue Lash 80→95, A Thousand Stings 10×30→10×36, Lure 80→95, Tether Line 100→120, Space Laser 90→110, Cocktail Hour 80→95,
  Unicorn Charge 135→160 (desc damage words updated where the band changed). Thrall Bite (0.56×) left: its power is the possess.
- Then stats on 28 races (comments "STATS28 PASS 2026-10-29"), cuts ≤ 30 %, damage stat ≤ 200, no move change, by the Races-tab detail;
  Gnome ATK 39→140 (all 5 of its damage spells are physical) + Free Energy excluded (pool 13 → 12). Not lab-checked.
- Watch next run: Golem/Angel/Tree Person (second correction), Vampire/Mantid/Tree Person read 100-200 over the POWER median now
  (POWER can't see survival on low HP), Machine Elves never cast Tune Frequency / Shatter the Lattice (AI use, not a number).
## THE STATS29 PASS (2026-10-30, mondo: "analyze and balance please", with ew-balance-stats29.json)
- Read: STATS29 export (756 Arena matches, ~48 a race; builds stats28-01 248 / chesspiece-04 405 / aitrain-01 103). ALL after PR #684
  (STATS28) and after PR #681 (Trick or Treat), so Jack o Lantern counts on STATS29 alone (48 %, left alone). 653 matches are on the
  old AI, 103 on the PR #692 AI; the strong/weak split held on the new AI (strong group 58.5 %, weak 40.3 % in those 103). data.js
  only changed for the Chess Piece between those builds (#685/#691: 32 games, all with the SP-cost pieces).
- PR #684 RESULT: the 12 raised races 38.6 % → 51.2 % (regression alone predicted 44.4 %), landed. The 16 cut races 61.7 % → 46.8 %
  (predicted 57.8 %), overshot. Golem 68 → 38, Angel 63 → 36, Tree Person 61 → 38 (each the second swing: these three move ~15-20 pts
  per 100 POWER, 2-3× the rest). Measured this time ≈ 9 pts per 100 POWER (STATS28 measured 5); this pass sizes at 7.
- NOISE (new): untouched races S28 → S29 r .33; true race spread ≈ 4 pts sd (S28/S29 covariance). One 48-game run is only ~20-25 %
  signal, so a race changed last pass (one run since) gets about a quarter of its gap, not a half — this is what made the see-saw.
- Rebake: `node bake-power.js <S29> <S28> <S27> <S26> <S25> <S24> <older 3> --fit-stats --fit-on=6` (fit-on=5 put 3.1 on VISION; 6 kept
  it 0 and read the older runs better held out). Weights hp .27 mp .14 atk .53 int 1.0 def .1 spd 1.3 range 63, perPoint 59; held out
  S29 .29 (its ceiling is ~.45) · S28 .48 · S27 .41 · S26 .53 · S25 .65 · S24 .71. Median 1008 → 918 (scale only).
- Who changed (flagged): each race counts on every run since its stats last changed (S27-29 pooled ~183 games, S28+29 ~145, or S29
  alone). Bar: 90 % off 50 on the pooled runs, 95 % for S29 alone. Ghost (63 % pooled, the strongest) left alone: its Incorporeal
  card is still open. Jack o Lantern left (Trick or Treat). Golem / Angel / Tree Person miss the 95 % bar on one run and were left
  alone so they don't swing a third time.
- How much: the race's likely TRUE gap = pooled gap × signal share (τ² 0.0018 over τ² + noise; ~0.65 pooled 3 runs, ~0.25 one run),
  then 100 POWER per 7 pts. HP + the pool's damage stat, M.ATK where the pool is magic on a low M.ATK (Firefighter 34, Bee Queen 86,
  Starfish 119), cuts ≤ 30 %, damage stat ≤ 200, no SPD / move change, no DEF (its weight is .1 now).
- SPELLS FIRST (own spells, 20+ casts, over 1.25× in both S28 and S29 on a strong race): Every Eye at Once 5×50 → 5×40, Crystal
  Resonator 110 → 95, Piercing Arrow 110 → 95 (the last two MEDIUM → WEAK in their descs). No weak race had an own spell under 0.8×
  with 20+ casts.
- Stats on 28 races (comments "STATS29 PASS 2026-10-30"): weak Professor, Anubis, Starfish, Clown, Firefighter, Priest, Dragon,
  Bee Queen, Chess Piece, Grey, Mime, Mech; strong Demon Princess, Atlantean, Giant, Occulus, Dreameater, Dinosaur, Catgirl,
  Robin Hood, Minotaur, Crystal Guardian, Superhero, Unicorn, Demon, Mummy, Scarecrow, Sidekick. Not lab-checked.
- Watch next run: Golem / Angel / Tree Person (one more run decides them), Unicorn (+143 → 65 %, now −52), Chess Piece (32 games),
  Mech (60 % in S29 but 45 % pooled).

- PASS 2 (same day, mondo: "dont skip them if they are weak, wtf. the whole point is to balance. if it seesawed then clearly you need
  to try something different"): EVERY race at ≤ 40 % or ≥ 60 % in STATS29 now changes, skipped ones included (rows "STATS29 PASS 2").
  Size = the larger of the pooled estimate and a quarter of the STATS29 gap, 100 POWER per 7 pts. Golem / Angel / Tree Person sized on
  their OWN measured swing (~17 pts per 100 POWER, 2-3× the rest): +76 POWER each, about half the STATS28 cut back, landing between
  the two statlines. Ghost cut M.ATK 143→110, HP 590→460 (−117 POWER; Incorporeal already counted in POWER; undo part of it if mondo
  picks "physical spells land on Ghost"). Mech's pass-1 raise undone (60 % in STATS29). Others: Djinn, Martian (M.ATK 67→130),
  Cowboy, Hippie, Black Goo, Barbarella up; Telepath, Swordfighter, Gargoyle, Bigfoot, Vampire, Ki Fighter down. Not lab-checked.

## THE STATS30 PASS (2026-10-30, mondo: "analyze and balance", with ew-balance-stats30.json)
- Read: 901 Arena matches; 792 on build battlemap-02 (live data.js = origin/main, all after PR #693 + #694, new AI v4.20) are the
  data. The 109 on battlemap-01 are the export's "stale" matches (the CDN held an older data.js under that token, PR #699) and are left out.
- PR #693 + #694 RESULT: the 20 raised races 38.7 % → 50.3 %, the 23 cut races 60.3 % → 51.4 %: both groups landed near 50. Untouched
  races regress hard (S29 ≥ 55 % went 57.4 → 50.4, ≤ 45 % went 42.8 → 46.6), so one run is mostly noise: Fairy 61 → 36 with no change.
  Measured ≈ 3-6 pts per 100 POWER; this pass sizes at 6. Seesaws: Cowboy 35 → 64, Occulus 53 → 40. No move: Ghost 67 → 64 (third cut),
  Crystal Guardian 67 → 69, Dinosaur 63 → 60, Chess Piece 31 → 35, Grey 43 → 37.
- Rebake: `node bake-power.js <S30> <S29> <S28> <S27> <S26> <S25> <S24> <older 3> --fit-stats --fit-on=7` (fit-on=6 put .45 on VISION,
  5 put 1.51). Weights hp .26 mp .09 atk .53 int .97 def .14 spd 1.22 range 60, perPoint 56; held out S30 .37, S29 .28. Median 919 → 878 (scale).
- Who (mondo's rule, no skips): every race at ≤ 40 % or ≥ 60 % in STATS30, plus every race 90 % off 50 on its pooled runs since its
  last change (Jack o Lantern 43 % over 3 runs, Goblin 44 %). 29 races. Races whose last change went the right way but did not get
  there (Ghost, Crystal Guardian, Dinosaur, Chess Piece, Grey) pool STATS29 + 30.
- How much: pooled gap × signal share (τ² .0016: .25 one run, .39 two, .56 three), 100 POWER per 6 pts, at least 40 POWER, so every
  flagged race moves. HP + the pool's damage stat (≤ 20 % a pass), DEF ≤ +40.
- A DIFFERENT LEVER where the last one failed or seesawed (flagged): Ghost SPD 125 → 87 = move 3 → 2 + shared System Crash excluded
  (Incorporeal kept); Crystal Guardian ATK + HP + shared Quake, Rockslide excluded; Dinosaur shared Quake excluded; Chess Piece DEF + HP
  + shared Royal Decree excluded (its moves ignore SPD); Grey DEF + 4 shared no-damage spells excluded; Bunny Girl ATK (4 of its 7 damage
  spells are physical) instead of M.ATK; Ice Queen SPD 16 → 40 (still move 1) + HP; Cowboy / Occulus a smaller step back.
- Stats on 29 races (comments "STATS30 PASS 2026-10-30"): up Mermaid, Necromancer, Bligblog, Chess Piece, Fallen Angel, Fairy, Bunny
  Girl, Ice Queen, Grey, General, Mothman, Rabbit, Sharkman, Occulus, Jack o Lantern, Goblin; down Dinosaur, Mantid, Popstar, Police
  Officer, Juggernaut, Jellyfish, Nephilim, Antperson, Symbiote, Skeleton, Ghost, Cowboy, Crystal Guardian. No unique spell touched.
  Not lab-checked.

## THE STATS31 PASS (2026-10-30, mondo: "Newest balance lab, please analyze and balance", with ew-balance-stats31.json)
- Read: 458 Arena matches, every one on build 20261030-stats30-01 (= PR #700's data.js, AI v4.20), no stale matches. About 29 games a race.
- PR #700 RESULT: the 16 raised races 37.0 % → 50.6 %, the 13 cut races 62.4 % → 52.8 %. BUT the untouched races came back just as
  far on their own (S30 ≥ 55 %: 57.4 → 52.1; ≤ 45 %: 42.9 → 50.7) and an untouched race's STATS30 rate predicts its STATS31 rate at
  slope .04 (nothing). So this run can't measure a single change: the real race spread is now about 2.7 pts sd (τ² .00074) against
  9 pts of noise at 29 games, and POWER's held-out read on STATS31 is r .12. One 458-match run is mostly luck; ~1,500+ a run is
  needed to see a 5-point race.
- Named: Ghost 64 → 50 (move 3 → 2 worked), Crystal Guardian 69 → 47, Dinosaur 60 → 45, Occulus 40 → 48, Ice Queen 36 → 50,
  Bunny Girl 36 → 48. Seesaws: Chess Piece 35 → 62, Grey 37 → 60, Nephilim 63 → 31, Antperson 63 → 40. Did not move: Popstar
  61 → 73, Skeleton 63 → 69, Juggernaut 61 → 67, Fallen Angel 35 → 31, Jack o Lantern 41 → 37. Cowboy 64 → 60 (right way, short).
- Rebake: `node bake-power.js <S31> <S30> <S29> <S28> <S27> <S26> <S25> <S24> <older 3> --fit-stats --fit-on=8` (no VISION weight).
  Weights hp .25 mp .12 atk .51 int .88 def .12 spd 1.25 range 56, perPoint 54; median 878 → 849 (scale).
- Who (mondo's rule, no skips): every race at ≤ 40 % or ≥ 60 % in STATS31 (41 races) + every race 90 % off 50 pooled since its last
  change (Starfish, Politician, AI, Door Agent, Juggernaut, Skeleton, Popstar, Nephilim, Fallen Angel). 42 races, 19 up, 23 down.
- How much: same rule as STATS30 (pooled gap × τ² .0016 share, 100 POWER per 6 pts, at least 40 POWER), half HP and half the pool's
  damage stat (ATK if most damage spells are physical, M.ATK if magic; ≤ 20 % a pass, 200 cap, the rest to HP). Races whose pooled
  read is near 50 (Swamp Monster, Ringmaster, Vampire, Honda Civic, Quarterback, Undead, Machine Elves) get only the 40 minimum.
- A DIFFERENT LEVER where the STATS30 change did not move it: Popstar DEF 110 → 80 + M.DEF 140 → 115; Skeleton DEF 106 → 85 +
  M.DEF 137 → 110; Juggernaut DEF 155 → 125; Fallen Angel DEF 27 → 60 + shared Contract, Soul Bind excluded; Jack o Lantern shared
  Haunt, Cold Spot excluded. A SMALLER STEP BACK on the seesaws (about half the STATS30 step): Chess Piece HP 1570 → 1440, DEF
  170 → 155; Grey HP 950 → 870, DEF 65 → 45; Nephilim HP 1040 → 1120, ATK 77 → 88; Antperson HP 1620 → 1680, M.ATK 109 → 120.
- Comments "STATS31 PASS 2026-10-30" on every changed row. No unique spell touched. Not lab-checked.

## THE STATS32 PASS (2026-10-30, mondo uploaded ew-balance-stats32.json, "analyze and balance" as with STATS30/31)
- Read: 1,918 Arena matches, ~123 a race (1,582 on build labsweep-01 + 336 on stats31-01; PR #709 did not touch data.js and no
  STATS31 exclude shows up in either, so all 1,918 are on PR #708's data). The first big run since STATS28: noise 4.5 pts sd a race,
  true spread 4.0 pts sd (τ² .0016), so one run is ~44 % signal.
- PR #708 RESULT: the 18 raised races 35.6 % → 50.8 %, the 23 cut 63.8 % → 47.9 %. Untouched races S31 → S32 slope .13, so regression
  alone predicted 48.1 / 51.8: the changes moved them ~+2.7 / −3.9 pts on ~40 POWER = ~6.7 pts per 100 POWER (± 2, on the new weights).
  STATS31's 29-game reads were mostly noise: the "seesaws" below (60 → 37 etc.) are that noise, not the 40-POWER steps.
- Rebake: `node bake-power.js <S32> <S31> <S30> <S29> <S28> <S27> <S26> <S25> <S24> <older 3> --fit-stats --fit-on=9` (8 put 1.98 on
  VISION, 9 kept it 0, 10 put .49). Weights hp .22 mp .19 atk .48 int .67 def .18 mdef .02 spd 1.13 range 47, perPoint 48; held out
  S32 .13 (POWER no longer sees what separates the races: the spread left is in kits and AI use). Median 769 (scale).
- Who (mondo's rule, no skips): every race ≤ 40 % / ≥ 60 % in STATS32 raw OR team-adjusted, plus every race 90 % off 50 pooled since
  its last change. 29 races: up Vampire, Politician, Telepath, Bunny Girl, AI, Jack o Lantern, Shadow Entity, Deep Sea Fish, Gangster,
  Machine Elves, Fairy, Annunaki, Minotaur, Popstar, Barbarella, Mantid, Cosmic Wraith, Rabbit; down Pirate, Crystal Guardian, Krampus,
  Demon, Goatman, Swamp Monster, Jellyfish, Sheriff, Anubis, Black Goo, Angel.
- How much: the race's likely true gap = mean(pooled raw gap, S32 team-adjusted gap) × τ²/(τ² + noise at its pooled games), 100 POWER
  per 7 pts, at least 40. HP ≤ ×1.7 / ≥ ×0.7, damage stat ±20 % a pass (200 cap). Angel (a swing race, ~17 pts per 100) and Vampire
  (36 → 60 on one HP raise in STATS28) sized smaller (−40 / +44).
- SPELLS FIRST (own or all-strong-users damage spells, 20+ casts, past 1.25× / under 0.8× in BOTH STATS31 and STATS32): Ammit Devours
  165 → 135, Sting 75 → 62, Soul Harvest 150 → 130, Walk the Plank 90 → 75, High Noon 180 → 155 (shared by Sheriff 66 / Cowboy 56 /
  Time Cop 56, all strong), Nuclear Option 180 → 220, Lure 95 → 115 (desc band words updated).
- Levers: the 9 STATS31 "seesaws" (Vampire, Shadow Entity, Deep Sea Fish, Machine Elves, Minotaur, Popstar, Krampus, Swamp Monster,
  Anubis) get the STATS31 change undone (it came from a 29-game read) and the rest on a DIFFERENT stat (DEF, MP). Non-movers get a
  new lever: Politician (HP raised twice, no move) shared no-damage Fortify, Rally Command, Surveillance excluded + MP + SPD 29 → 48;
  AI (M.ATK capped) SPD 50 → 75 + MP + Firewall Protocol, 5G Tower excluded; Jack o Lantern (third lever) the weak shared damage
  spells Leech Seed, Poison Seed, Wall of Fire excluded + SPD 42 → 48; Jellyfish MP 230 → 180 (casts the most) + DEF + HP; Bunny Girl
  HP + DEF (not ATK again). NO MOVE CHANGES: every SPD change stays inside its move band (Jack/Politician 48 = move 1, AI 75 = 2,
  Telepath 105 = 3, Sheriff 126 = 4). No unique/signature spell excluded, no tree rung excluded.
- Comments "STATS32 PASS 2026-10-30" on every changed row. Not lab-checked.
- Watch next run: Jack o Lantern (move 1 → 2 is the lever left if this does not move it), Politician, AI, Jellyfish (move 3 → 2 at SPD
  87 is the lever left), Sheriff. The STATS31 Jack exclude list holds Cold Spot, a RACE_TREE rung (rule says never; left as is).

## THE STATS33 PASS (2026-10-31, mondo uploaded ew-balance-stats33.json: "analyze and balance please. why did the last thread do spells first and take away a spell when 1) we already established that power number matters more and stats affect power the most and 2) why would you completely remove the spell from the game when you could have just lowered it's damage/tier??")
- RULES FROM THIS ASK: race STATS first (POWER is the measure and stats drive it); never take a spell away from a race or the game: weaken
  a spell by its damage or tier. This pass changes no spell numbers.
- SPELLS BACK: the STATS32 excludes are undone: Politician gets Fortify, Rally Command, Surveillance back; AI gets Firewall Protocol,
  5G Tower; Jack o Lantern gets Leech Seed, Poison Seed, Wall of Fire, plus Cold Spot (its RACE_TREE rung, excluded in STATS31 against the
  tree-rung rule). The older balance excludes (STATS26-31: Dragon, Nephilim, Antperson, Angel, Golem, Seraphim, Bligblog, Gnome, Chess
  Piece, Grey, Crystal Guardian, Dinosaur, Ghost, Fallen Angel, Tree Person, Jack's Haunt) are still in: asked mondo.
- Read: 1,396 Arena matches, all on PR #710's data (build stats32-01), ~89 a race, under the ~120 a race one run needs. Noise 5.3 pts
  sd a race, true spread ~3.2 pts sd (τ² .0010). Untouched races S32 → S33 slope .29.
- PR #710 RESULT: the 18 raised 40.1 % → 52.2 %, the 11 cut 60.0 % → 48.7 %; regression alone predicted 47.1 / 52.9, so ~+5 / −4 pts on
  ~65 POWER = ~7 pts per 100 POWER again. Overshoots (one run): Bunny Girl 38 → 65, Fairy 38 → 63, Telepath 37 → 58, Annunaki 42 → 59, AI
  39 → 57, Machine Elves 41 → 56, Cosmic Wraith 43 → 56. Did not move: Rabbit 41 → 36, Gangster 43 → 41, Shadow Entity 40 → 44.
- Who: a race untouched in #710 is read on STATS32 + 33 pooled (~212 games); a race #710 changed is read on STATS33, with STATS32 shifted by
  the change's predicted effect (its size counted as its own doubt). Changes: pooled (or S33 for changed races) ≤ 44.5 % / ≥ 55.5 %, or 90 %
  off 50, or ≤ 40 % / ≥ 60 % in S33 with the pooled read on the same side. 30 races: up Priest, Quarterback, Ghoul, Shadow Entity, Chess
  Piece, Gangster, Fortune Teller, Starfish, Unicorn, Rabbit, Mushroom Girl, Mime, Cyborg; down King Kong, Cowboy, Police Officer,
  Occulus, Mothman, Conspiracy Theorist, Time Cop, Annunaki, Cosmic Wraith, Machine Elves, Bunny Girl, Orb of Light, Hippie, Fairy,
  Santa Clause, Telepath, AI. Jack o Lantern + Politician: POWER held (the restored spells took 27 / 24, the stats give it back).
- How much: the shrunk true gap (τ² prior), 100 POWER per 7 pts, at least 40. Default lever HP + the damage stat (ATK or M.ATK by the
  pool's damage type), + DEF for the big physical cuts; caps HP ×0.7-1.7, damage stat ±20 % (200 max), DEF ±40, MP ±20-30 %.
  Seesaws (the 7 overshoots): a smaller step back = the same fraction of each stat the STATS32 raise moved (36-62 %), −40 POWER (AI: −19
  from its restored spells + 39 % of the raise). Non-movers get a different lever: Rabbit DEF + ATK + SPD 165 → 185 + M.ATK; Gangster
  MP + DEF + SPD 152 → 161 + a little ATK/HP; Shadow Entity MP + ATK + SPD 168 → 185. NO MOVE CHANGES (every SPD stays in its band).
- POWER: spells part rebaked (bake-power.js, no --fit-stats; the 10-run refit read S33 held out at .17, the same as the current weights,
  and put .52 on VISION). Median 766.
- Comments "STATS33 PASS 2026-10-31" on every changed row. Not lab-checked.

## THE CHESS PIECE (2026-10-29, mondo: "add a character that plays as the chess pieces, with it switching to different pieces depending on the spell ... use this chess dragon with custom animated individual parts for the chess player's finisher")
- Race `'chess piece'` (label Chess Piece, anomaly, bruiser, home The Looking-Glass, 300 credits). Looks: the black pieces of R2 `Assets/chess/Low Poly Chess Set.fbx` through the shared chess loader (three-renderer.js `_chessClone`, PR #678). sprites.js `CHESS_PIECE_3D[piece]` = one def per piece, `procRig: 'chess<Piece>'` (three-renderer.js `_chessUnitBuild` + `_CHESS_POSES`: hops, a lean, a topple for death; the board colour is lifted to `0x5c5664` because the file's near-black vanished on dark squares). 2D/portrait = the chess glyph (`chessPieceLook`, a canvas data URI); no 2D art.
- Six inherent spells (data.js RACE_ABILITIES, `chessPiece: <piece>`, kind `tackle`, `chargeToTarget`, `pushDistance 1`, `families: ['chess']`), always known, listed in SPELLS (map.js createUnit keeps them visible). Casting one makes the unit that piece (`unit._chessPiece`, `UNIT_ANIM_OVERRIDES['chess piece'].castSprite` → the piece's look). Starts and respawns as the pawn (resetUnitPowerState).
- battle.js chess block (before getMoveTiles): `chessPattern`, `chessMoveTiles`, `chessMovePath`, `chessCaptureSquares`, `chessAttackTiles`, `chessCanCapture`, `chessLineTiles`, `chessStrikeSquare`. Movement: pawn 1 straight (any of 4 ways, no "forward" on this board), knight L leap, bishop diagonals, rook straight lines, queen both, king 1 any way; sliders unlimited on the first move, capped by the halved second-move reach; any body blocks a line (allies too); walls/towers/doors block; no Jump, no Climb; rooted = no move; Clash uses the normal rules. Capture: the FIRST body on each line of the piece's pattern (pawn captures diagonally 1, as in chess), enemy only, must be in sight (fog gate). The piece strikes, the victim is pushed 1 along the line by the shared resolveForcedSlide (the shared push rules can add more for light bodies) and the piece takes its old square; a kill = the piece takes the victim's square. No range falloff on piece strikes. Range overlay = `chessLineTiles`; aim gate = `_spellAimReach` chess branch, so the CPU (spellAimProblem) only casts real captures.
- Numbers (my calls, flagged to mondo): Pawn T1 25 MP 130 dmg (the strongest), King T1 25 MP 105, Knight T2 50 MP 120, Bishop/Rook T2 50 MP 105, Queen T3 75 MP 110; stats hp 1200 mp 200 atk 135 def 130 mdef 70 int 40 vision 3 crt 16 spd 110; element earth on the piece spells.
- CHECKMATE (RACE_FINISHERS sig `checkmate`): battle.js director `checkmate`, three-vfx-effects.js `_sigCheckmate3D` (`_FIN_STAGE.checkmate`, `_FIN_WARM['chess piece'] = ['chess:set']`). The pieces fly up off the board into mondo's chess dragon behind the chess piece: knight head + king's crown + one red eye, a rook spine, bishop/pawn neck, pawn arms and legs, rook wing bones with queen fingers, a nine-piece tail ending in a pawn; every part is its own joint (wings beat, tail swings, neck sways, arms reach). It rears, dives head first, the victim tips over like a resigned king, the dragon falls apart into bouncing pieces. No set = no dragon, the director's beats still play.
- Proven: VS CPU (Rook capture + look swap), the forge preview of Checkmate, the CPU planner (legal pawn steps, a King capture ranked when open), online host + guest (guest pawn step, guest Knight capture, the knight's L moves on the guest).
- 2026-10-29 follow-up (mondo: "why dont his spells cost sp? also he has way too many spell families now"): the six pieces are no longer inherent. They are ordinary rows of the race's Chess family (slot + SP by tier: Pawn/King 1, Knight/Bishop/Rook 2, Queen 3), out of RACE_INHERENT_SPELLS and RACE_SPELL_EXCLUDES. RACE_FAMILIES 'chess piece' = chess, royalty, knight (Holy Defense and Living Stone dropped; 3 = the fewest any race has, asked mondo). RACE_TREE = Pawn, Knight, Rook, Queen. A unit that equips no pawn still starts as the pawn (movement).

## THE IDLE CPU FIX (2026-11-01, mondo: "The enemy AI is having issues where it will just go to the corner and do nothing ... Have it Walk towards last seen enemy, or at least know the enemy's last seen location ... being far away from the action or retreating arent inherently bad, but it will literally just do nothing in the corner or on the edge of the map sometimes")
- Diagnosis (CPU vs CPU Strength Test matches in Chromium with every AI decision logged; scratch probe, not in the repo): a "stuck" unit = 3 rounds in a row with no hit/spell, moved ≤ 2 squares net, nearest enemy ≥ 5 away. Old AI: Arena 102 per 8,075 unit turns, TDM 110 per 9,542, nearly all on the map edge. Three causes:
  1. THE FIRST STEP: pickBestMoveTile aimed at findWaypoint's A* path FIRST STEP (one square away), so with any wall in the corridor a walk moved one square per move.
  2. THE BACKWARD WALK: the tile pick scored 10 per square of progress minus 0.08 × threat, so when the squares ahead were threatened it picked a square sideways or BACK (often toward the edge) and still carried the whole goal score (siege_tower 300-480, approach_enemy 160...). Units "sieged" / "approached" in circles on the edge for rounds (e.g. Loch Ness on Technoticlan 7,10 → 7,11 → 6,11 → 7,11 while sieging a Cube 10 rows away).
  3. THE IDLE GUARD: Guard is exempt from the end-square danger charge (`_noDanger`), every other option from the same square pays it, so on a hot square Guard beat a better hit by that whole charge (138 of 207 Arena Guards, 230 of 543 TDM Guards had a stay-put hit worth more; an enemy right beside a unit on the edge, and it guarded).
- Fixes (ai.js only, existing rules, no weight reset — ai.js v4.20 trained values untouched):
  - `_goalField` / `_goalProgress` (THE PATH FIELD) replace findWaypoint + hasObstacleInCorridor: walking cost to the goal from every square (reverse Dijkstra, same climb / roof / edge-wall / phase rules). An impassable goal (Cube) is reached at any square in attack range with a clear shot (LOS check new). pickBestMoveTile only considers squares that get closer along the real path, scored by how much closer (+ the same threat / hazard / ally / height / anti-oscillation terms); none closer = no intent walk (the unit does its other options). Goal unreachable → field to the map centre → plain distance. `_intentCreditAt` (imitation preview) uses the same progress.
  - rankCandidates THE IDLE GUARD: when Guard tops the list, the best stay-put damaging option (attack / Cube hit / combo / finisher / damage spell ending on this square, `c._stayPut`) is weighed without the shared danger charge and taken when it beats Guard.
  - hunt_last_seen: a sighting is kept 8 rounds (was 4) and its goal score never drops under 75 × lastSeenHunt_v1, so it always beats the drift to the middle (advance_to_mid 70, tdm_advance 60, explore 30). Still loses to seeing an enemy, the Cube, zones, Tactics. Freshest + nearest sighting leads; a square the team sees empty is forgotten.
  - The "nothing scored" fallback never "moves" onto its own square (it spent the AP doing nothing).
- Result (same probe, new AI): stuck units Arena 11 per 14,582 unit turns (was 102 per 8,075), TDM 10 per 10,142 (was 110 per 9,542); Guard over a better hit Arena 61 / 614 Guards, TDM 33 / 668; "moves" that didn't move 44 → 5 (Arena). The 11 left are Key searchers inspecting, units boxed onto a ledge (CPU still never Jumps / Climbs, known gap) and Guards under real threat.

## TWO WAYS UP: THE 2 AP CLIMB (2026-11-01, mondo: "if you climb with 2 ap, it ends your turn but you climb to the top right then and there. Or you can climb with 1 ap left and you will be climbing until your next turn, like it is now. This way it will be easier to get unstuck but it preserves the mechanic of getting hit while climbing causes you to fall off")
- battle.js: CLIMB_RULES.instantAp = 2; climbIsInstant(c, ap) = a one-stretch face (c.turns 1) climbed with 2+ AP.
  getClimbTiles marks each pick `instant` from the AP the unit will hold at the foot (a viaMove pick spends 1 AP walking,
  so Move + Climb from 2 AP is the hang). _startClimb decides from unit.ap before spendAllAP, tags unit._climb.instant, and
  its _post runs processClimbArrival right after the climb clip: the pull-up (or the let-go at the foot, down), its
  Overwatch and tile arrival, all on the same turn. The turn still ends. No hang = nothing to knock off.
- 1 AP left: the hang, untouched (knock-off, −2 DEF/M.DEF, no dodge, stretch-a-turn on tall faces).
- A face taller than one stretch is the stretch-a-turn climb either way (call flagged to mondo).
- Online: nothing new to relay. The guest already emits doClimb; the host runs both legs; the arrival arc (animateJumpArc)
  and floating text ride their existing relays, unit position rides state-sync.
- HUD: tile action reads "Climb up · top now" (2 AP pips) or "Climb up · hang (fall −N HP)" (1 pip); root verb shows cost 2
  when a straight 2 AP climb exists; prompt bar explains both. Tutorial HEIGHT tape climb text updated, and its `climb`
  goal also passes on the 'climb' tutorial event (a 2 AP climb never leaves u._climb set).
- Proof stills: /mnt/project-files/climb-two-ways/climb_two_ways.jpg (HEIGHT tape, Grey at the pylon).

## THE CPU CLIMB (2026-11-01, mondo: "go ahead and start teaching the cpu to use climb")
- ai.js only, existing rules only (PR #718's two-way climb), trained weights untouched. AI stamp v4.22-2026-11-01-cpu-climb.
- `_goalField` (THE PATH FIELD): a face taller than the unit's jump is now a step when the unit can ever climb
  (`_aiCanEverClimb`: climbBlockedReason null / No AP / Rooted / Climbing; flyers, Clash, Dungeon, Simul, chess pieces,
  buildings never). Cost = turns × two moves of squares (one turn per stretch of jump + 2). Not the room's rock
  (fieldCellRock), not under a roof over the lane (columnLaneClear), never onto roofs (unchanged). So the walk heads for a
  wall's foot only when climbing beats going round, and a unit boxed in a pit/on a ledge has a route out.
- `scoreClimbs` (called from scoreMoves; also when no walk square exists): the climbs `getClimbTiles` offers from where the
  unit stands (no viaMove; the walk to the foot is the ordinary intent walk, then the next loop climbs with the AP left =
  Move + Climb). Offered only when the ledge (or the foot, down) is strictly further along the path field than the best
  walk this activation; score = goal score + 2 × the extra progress. Danger: instant (2 AP, one stretch) = the ledge's tile
  danger; hang = the foot's danger with the knock-off fall taken off HP, ×1.35 and + fall × threatCostFactor when an
  enemy can reach it. Candidate type 'climb' (its own _dangerCost); executeAction `case 'climb'` runs GAME.doClimb and
  hands back after the 1100 ms clip (30 ms in no-visuals labs); a refused climb sets `_skipClimb` for the activation.
  `window.EW_AI_NO_CLIMB = true` turns it off.
- pickBestMoveTile takes an optional 5th arg `info` ({ prog } in to reuse a field; out: info.prog, info.score), the same
  slot the CPU jump thread uses.
- Online: nothing new to relay; the host runs the CPU and doClimb's state (unit._climb, the move) rides state-sync.
- Proof (Strength Test CPU vs CPU, Chromium, 4 workers, 20 min): 196 matches, 64 CPU climbs, all accepted by doClimb
  (31 on top right away with 2 AP, 33 hangs: Move + Climb or a multi-stretch face; 63 up, 1 down), rises 2-5, mostly
  Hell, Technoticlan, Derelict, Olympus, Giza; 0 AI watchdog fires, 0 page errors.

## THE FULL LIST (2026-11-01, mondo: "what other actions does the ai not know? Should it not just have a list of all of the actions available to it each turn? ... yes fix all of those but dont worry about enter building or trading")
Audit first (report doc https://claude.ai/artifact/DqTgLGEn5V8fS1UfhDSrer; probe + raw summaries in project files
`ai-audit-20261101/`): 286 CPU vs CPU matches + 213 with a per-target check. ai.js rebuilds a candidate list from 16
scorer families every loop, but each spell got ONE target from getTargetPriority, walks were paired with damage only,
pushes were a flat bonus, and the threat field was straight-line. All CPU-side (ai.js `v4.23-2026-11-01-full-list+climb`), no
rule changes, except the Ground Slam data fix below.
- **Every legal target** (`_reaimSpellTarget`): the kinds in `_REAIM_UNIT_KINDS` score every body
  `TargetQuery.spellTargets` lists (visible, not Protected, `spellAimProblemOn` clean, cap 12) through scoreSpell and keep
  the best. Was: 25% of 2+-target evaluations aimed >10% worse than the best legal target by the CPU's own scorer.
  `EW_AI_NO_FULL_TARGETS` = old pick.
- **Push landings** (`_forcedMoveValue`, wrapper `scoreSpell` → `_scoreSpellCore`): a forced-move cast (linePush,
  displacement, pull, aoePull, tackle, any pushDistance/pullDistance/displaceDistance row) is read through
  `forecastSpellPlan` (the slide physics, crashes, auto attacks, the landing chain, a hostile Nexus burn, a trap tag) and
  each moved body's landing is priced by `_landingWorth` (aiHazardPenaltyAt from the body's own view: lava, deep water,
  burning, poison, telegraphed blasts, capture doors; a 3+ drop by applyFallDamage's numbers; carried off a Nexus;
  beside our melee). The core's flat bonus is taken back out (`_flatPushBonus`). Our own bodies count against it.
  Sky Throw's landing now picks from the lit ring (`TargetQuery.spellTiles` in the landing phase) through the same
  read. `EW_AI_NO_PUSH_FORECAST` = old flat bonus.
- **Walk then anything** (`_jointSupportSearch`): heals / shields / buffs / debuffs / zones / traps / seeds / warcries
  it cannot cast from where it stands weigh up to 16 low-threat squares in reach of a body the cast needs (the unit is
  stood on the square for findSpellTarget + scoreSpell, `_withUnitAt`). `EW_AI_NO_WALK_SUPPORT`.
- **Sprint / blink** (`scoreMobility`): dashes with no damage (dashOnlyMoves), self teleports and teleport-any-unit on
  itself are moves: each landing weighs the joint search's own best shot (`jointMoveActionSearch(..., {shotOnly})`),
  or, once the walk is spent and nothing can be hit, goal progress. The candidate's `_endAt` charges the landing's
  danger. `EW_AI_NO_MOBILITY`.
- **Teleport any unit** (`_teleportAnyPick`): an enemy dropped on a bad square / off a Nexus / away from the allies it
  threatens; a hurt ally or itself carried out of reach. executeAction clicks the body then the landing
  (`_tpMover` / `_tpLand`). `EW_AI_NO_TELEPORT_ANY`.
- **The enemy read** (`makeThreatFn`): reach = the enemy's real walk (getMoveTiles read as a fresh move, cached per
  round) + its longest hit; spells still cooling down at its next turn (`_spellReadyForEnemy`) and stunned / frozen /
  asleep bodies don't count. `_overwatchCost` charges a move that stops in a Guarding enemy's range; `_counterCost`
  charges a melee basic attack from the front/side (getCounterChance × the riposte + the eaten press);
  `_pushExposureCost` (in tileDangerCost) charges a square within 2 of lava / deep water / a 3+ drop while an enemy
  pusher is in reach. `EW_AI_OLD_THREAT`, `EW_AI_NO_OVERWATCH_READ`, `EW_AI_NO_COUNTER_READ`.
- **Stims** (type 'stim', `useStimItem`): buffStageValue of the stages, fight in sight. **Loot**: Inspect on a footprint
  holding a fallen body with items. **Entropy Grenade**: its 3x3 splash counts friend and foe. **Guard**: also its HP/MP
  back and the Overwatch shot. `EW_AI_NO_STIMS`, `EW_AI_NO_LOOT`, `EW_AI_OLD_GUARD`.
- **Ground Slam / Cosmic Slam** (data.js): range 0 with no aoeOriginSelf lit no tile, so NOBODY could cast them (checked
  in the browser: spellTiles 0, hasSpellTargetInRange false). Both now `aoeOriginSelf: true` (centred on the caster).
- Not done (mondo: skip): Enter building, Trade. Jump / Climb live in their own threads.
## THE STATUS COMBOS (2026-11-01, mondo: "the cpu should know that it can hit status combos. Essentially it should want to inflict a status on a unit before casting a spell that has a status bonus ... unless the spell is estimated to kill even without the bonus damage ... if they have a spell with a status bonus, but they dont have a spell that applies that status, this fix should not prevent them from ever casting that spell ... it also needs to be aware of what status effects and spells it has across teammates")
ai.js only, existing rules only (tier 1-2 apply, tier 3-4 finishers pay ×mult + the combo press), trained weights untouched.
- `_comboGain(mate, F, tg)`: what a status on tg is worth to one finisher, by the real hit math: the extra damage the HP bar can
  take, killValue when the bonus turns a non-kill into a kill, and the press it unlocks (pressEV `assumeCombo`; `freshTurn`
  = a teammate's / our next turn, press not spent yet).
- `statusSetupValue` (every setup rider, via statusRiderValue with ctx {spell, dur}): the trained statusSetupFactor credit stays
  as the floor; on Normal/Hard it is now max(floor, best collector's gain × the chance it cashes it + 25% of backups), cap 600.
  Chances: own hit later THIS turn after a setup that keeps the turn 0.92; teammate still to act this round 0.85 (0.65 if it has
  to walk); own next turn when the status lasts into next round (2+ rounds, or the target already acted: ONE ROUND = ONE TURN)
  0.5; teammate next round 0.35. A status already on the target sets nothing up (0). Countsas (Corroded = Burn + Poison) counts.
- `_comboFirst` (rankCandidates, after _setupFirst): top option = a finisher on a target WITHOUT its status, not a kill without
  the bonus → the best setup this unit can land on that target from here (its own aim, or a single-target setup re-aimed at it)
  is ranked just above it. A setup that keeps the turn always goes first (the hit follows this turn). A setup that ends the
  turn needs the status to last into next round (and the MP for both) or a teammate still to act this round carrying a
  finisher for it, and goes first only when the finisher can NOT simply be cast again next turn (cooldownRounds, or MP for one
  cast): over two turns setup + boosted finisher beats finisher + setup by the bonus, but finisher + finisher wins unless the
  setup's own score (its damage + the credited bonus) already beats the finisher. First cut without that check: 507 matches
  vs main, 47.7% ±4.3, combo hits 13.9% → 21.2% of finisher casts. Chance < 50%, immune / Wet-vs-Burn, used already this turn,
  casts that move the caster: skipped. One wait per finisher × target per round pair (`_comboHold`): if last round's wait did
  not take, the finisher is cast. No setup in the kit = nothing changes. Easy (combos:false) keeps the old credit only.
- findSpellTarget: single-target finishers add the bonus damage + 40 to an enemy that already carries the status (a teammate set
  it up), so the next unit cashes the combo on that body.
- Kill switch (console): `window.EW_AI_NO_STATUS_COMBOS = true`.


## THE CPU JUMP (2026-11-01, mondo: "the CPU needs to be able to jump and climb" — this is the jump half; climb = THE CPU CLIMB above)
- Existing rules only: the CPU uses the player's Jump (battle.js getJumpTiles / doJump: 1 AP, once a turn, the 8 squares
  around plus a straight leap to the unit's reach, over gaps / craters / units, landing on fogged squares like a Move, no
  opportunity attack, fall damage on a drop). Before this the CPU never jumped (the known gap in THE IDLE CPU FIX).
- ai.js:
  - `_goalField` (THE PATH FIELD) has LEAP edges: a leap from a square onto another in the unit's jump ring costs its
    squares + LEAP_EXTRA (2), only where the arc clears (map.js jumpArcClear; wallBlocksJump for the diagonal hop) and
    the rise is within the jump climb, never up onto a roof. So the walk heads for a gap's edge only when the leap saves
    real walking or is the only way across. Flyers glide (no leaps); Clash / chess pieces never.
  - `scoreJumps` (gatherCandidates, right after scoreMoves): jump squares no walk reaches this activation (`_aiJumpTiles`
    = getJumpTiles minus a one-way door that takes us, storm eyes, gust streams, and any drop that would kill; fall damage
    is charged as `_jumpFall`). Three options, all type 'move' + `_jump` so Tactics and the end-square danger read them
    like a walk: (1) jump into a hit (jointMoveActionSearch over the jump squares), (2) jump toward the move goal when it
    beats the best walk's pick score (scoreMoves stashes `_walkPick`; pickBestMoveTile's 5th arg `info`), (3) jump off
    burning / telegraphed ground when no walk escapes. The "nothing scored" fallback leaps toward the Cube / middle when
    the unit can't walk at all (boxed in).
  - executeAction 'move' + `_jump` → g.doJump, waits 560 ms for the landing (fall damage / Overwatch / Nexus tick run
    after the 500 ms arc) unless visuals are off; a refused jump sets `_skipJump` for the activation.
  - rankCandidates: a jump skips `_oppAttackCost` (only finishMoveAt draws an opportunity attack). AI v4.23
    (cpu-climb-jump, merged with the climb thread's v4.22). Trained weights untouched.
- Online: nothing new to relay; the host runs the CPU and doJump is the same call the player's jump makes.
- Proof (Strength Test CPU vs CPU in Chromium, every AI decision logged; stuck = 3 rounds in a row with no hit, ≤ 2
  squares net, nearest enemy ≥ 5 away, same probe as THE IDLE CPU FIX):
  - Arena: 63 stuck per 62,801 unit turns (567 matches) → 34 per 58,047 (532 matches), about 40% fewer. Units that
    started a turn with no walk at all and did nothing: 19 → 6. 4,934 CPU jumps; of the 3,475 "jump into a hit", 89%
    were followed by the hit (spell 1,863, attack 879, Cube 360).
  - TDM: 26 per 44,596 (613 matches) → 33 per 36,386 (512 matches): no change beyond noise (Poisson ±5-6 windows), and
    only 3 of the 33 windows involve a jump (a unit in a pit leaping inside it; the pit needs the climb). The rest are
    chess pieces (no jump), pit units and walk oscillation, the same kinds as before.
  - Head to head (duel, paired seats, 4 workers, 40 min): jump AI vs the AI on main (climb, no jump) 296-204 / 500
    (59.2% ±4.3), graded 58.2% ±3.7 over 249 pairs; Cube damage 1,249 vs 1,002 a match. 0 page errors.
  - Re-check after merging THE FULL LIST (v4.24 vs main's v4.23 full-list+climb, 20 min): 168-125 / 293 (57.3% ±5.7),
    graded 57.1% ±4.8 over 146 pairs. 0 page errors.
## THE KEYS (2026-11-01, mondo: "it needs to know holding all 5 keys is a win condition, one key is a buff, the key drops where a unit that was holding one dies, so they should be incentivized to inspect on those tiles. What happens if a unit that was holding a key dies on a tile where another key was already hidden? I think if someone inspects there they should find and hold both keys. So just make sure the ai knows about keys")
ai.js only (`v4.26-…+keys`), existing rules only, trained weights untouched. Kill switch `window.EW_AI_NO_KEY_SENSE`.
- Two Keys on one square: ALREADY the rule, nothing changed. battle.js `_inspectFootprintAt` takes EVERY loose Key on the
  inspected square (`carriedBy === null` at that x,y), the dropped one and a still-hidden one alike, and the finder gets
  +1 Key Charge for each. map.js `dropHourglassesFromUnit` drops a carrier's Keys on its death square, shows them to
  both sides, and marks that square unsearched again (`forgetSearchedTile`).
- Lab before (Strength Test, current main): 2.6 Inspects per side per match on ~108 squares, 0.16 Keys found a match,
  0.06 held at the buzzer; with a seen loose Key in walk reach the pickup was on the CPU's list 141 times and taken 6
  (a flat 180 lost to every hit). The Keys win (all 5) was already known (scoreInspect `_objectiveWin`, the race clocks).
- `_keyWorth(g, p, n, v)`: Arena points (ARENA_PTS.hourglass 35 × arenaPointValue) + the Key Charge (+8 dealt / -8
  taken per hit per Key, HOURGLASS_POWER_PER_LEVEL, × up to 4 rounds) + the step toward the Keys win
  (keyCarrierDenial_v1 × the rise of (held ÷ need)²). Prices a seen Key pickup (scoreInspect, Far Sight, the imitation
  preview) as max(180, worth).
- `_inspectFirst` (rankCandidates, after _comboFirst): Search first for EVERY unit, not only the Search Tactic. With 2
  AP and a top option that ENDS the turn from this square (basic attack, Cube hit, turn-ending spell), a positive
  Inspect (a seen Key or a blind scan) goes first: it costs nothing. Not on Easy, not in Clash, not before a cast that
  moves the caster. The old Search-Tactic-only block runs only with the kill switch on.
- `_searchMoveCandidate`: also walks to a square that can Inspect a SEEN loose Key (a carrier's drop), at the Key's
  worth, with no fight discount (a sure pickup). Before it only chased the hidden odds (and grab_hg walked onto the Key).
- tileDangerCost: a carrier's own death also costs half its Keys' worth + the carrier denial the killer's side gets
  (it drops them where it dies), so a carrier plays safer.
- Lab after (same probe): Inspects 4.4 per side per match, 0.29 Keys found, 0.16 held at the buzzer; seen Key in reach
  taken 22% of the time (the rest lose to hits the CPU scores ~800 vs ~300 for the Key; arenaPointValue sets that
  exchange and is trained).
- Head to head (duel, paired seats, 3 workers, 35 min, Keys AI vs main before the traps merge): 264-258 / 522 (50.6%),
  graded 50.6% ±3.6 over 260 pairs: not weaker, not measurably stronger. 0 page errors. Merged with THE TRAP PLAN
  (PR #733): _inspectFirst runs after _trapAfterWalk; stamp v4.27-…+traps+keys.

## THE TRAP PLAN (2026-11-01, mondo: "it needs to be able to strategically cast and place traps")
- Why: the 11-01 training run counted Snare / Spike Trap / Trapdoor / Deathtrap castable 1,637 times and cast 0. The old
  scorer priced a trap tile only within 2 of an enemy (so a hit on that enemy was always on offer and won), and the tile
  picker ranked squares by plain distance to enemies.
- Existing trap rules only (battle.js placeTrap / checkTrapTrigger / _springTrap): a hidden trap stays until sprung; the
  first ENEMY whose walk crosses one of its tiles stops there and springs it (spike = WEAK hit + Rooted 2 rounds, each tile
  of a Spike Trap patch once; trapdoor = the whole group, the row's statuses or Staggered); flyers glide over; past the
  per-caster cap the engine lifts the caster's OLDEST group. (At first laying one ENDED THE TURN: rows carry dmg, so
  spellDealsDamage → spellEndsTurn was true. Fixed the same day: THE CONTACT TRAP below.)
- ai.js (v4.26):
  - `_trapEnemyOdds`: for each enemy this team can see (not flyers / airborne), the chance it walks over each square:
    `_goalField` toward our four nearest units (or our Cube), each weighted by 1/(1+walk)² (Key carriers ×1.5, units
    under half HP ×1.3, the Cube ×0.7); from the enemy's square the walk splits evenly over the steepest squares down
    the field and stops in range of its target (an enemy already in range of a target does not walk toward it). Squares
    crossed this walk count 1, the next 0.75, the third 0.5; ×0.8 (it may hold or turn); a rooted / stunned enemy ×0.5.
    Cached per board state (enemies, allies, round); the walk-then-cast search (`_withUnitAt` sets `_aiHypoMove`) reuses
    the real-square map.
  - `_trapPlanValue`: Σ enemies P(crosses the footprint) × `_trapHitOn` (scoreOffensiveHit with the trap's real statuses:
    the damage, the kill, the status's denial + the combo it sets up, the target's priority) × 0.85; one spring per trap
    (trapdoor, Snare) caps the sum at the chance anyone springs it; a Spike Trap patch's tiles add up.
  - `_trapPlacementValue`: the new trap less 1.2× the oldest group the cap would lift. Used by both the scorer
    (`_scoreSpellCore` placeTrap) and the tile picker (every square in range whose footprint fits, `_aimOkAt`).
  - `_trapAfterWalk` (rankCandidates, after _comboFirst): with 2 AP and a trap on top, walk first (the trap ends the
    turn); with the last AP, a trap that pays its MP and the square's danger beats a plain walk toward the goal
    (`_intent` move, not a joint / jump / flee / search move).
  - Kill-switches: `window.EW_AI_NO_TRAP_PLAN` (old scorer + picker, no reordering), `window.EW_AI_NO_TRAP_LASTAP`
    (keeps the plan, drops the last-AP rule). Trained weights untouched.
- Online: nothing new to relay; the host runs the CPU and the cast is the same doSpell the player's cast is.
- Proof (Strength Test duel, paired seats, 3 workers, 25 min, both teams forced to carry 2 trap races with a trap in the
  kit, champion = this ai.js, baseline = main's): 241-205 / 446 (54.0% ±4.6), graded 53.9% ±3.9 over 223 pairs, 0 page
  errors. Trap casts 417 (Spike Trap 241, Snare 110, Trapdoor 44, Deathtrap 22) vs main's 23; springs: Snare 51 of 110,
  Trapdoor 34 of 44, Deathtrap 15 of 22, Spike Trap 447 tiles from 241 patches. Harness: /mnt/project-files/trap-plan/.

- THE CONTACT TRAP (2026-11-01, mondo: "it should let you keep acting if the trap doesnt go off immediately. its basically
  a utility spell if you just palce it, but a damaging spell if you place it on an enemy, just like the bomb or the posion
  seed"). battle.js: spellIsSetupPlacement lists placeTrap (1 AP, no spell slot, the turn goes on) and spellDealsDamage
  returns false for it (like bomb / deployObject); `_placeTrapProblem(x, y, caster)` / `_trapFootprint(x, y, size, caster)`
  accept a tile under an ENEMY of the caster (no caster = the old empty-only rule); doSpell placeTrap springs the trap on
  every grounded enemy standing on the footprint (checkTrapTrigger → _springTrap) and sets `_placementStruck` (spell slot +
  spendAllAP, like a contact bomb); spellArmsPress true for placeTrap (the contact hit judges the press, an empty lay
  records none); forecastSpellPlan has a placeTrap branch (trap dmg + spell power + Foreman, physical, no range falloff;
  a trapdoor drops its first victim unless trapHitsAll), plain tile preview when nobody is on it. hud.js tile hover and the
  ability greying pass the caster. Spell texts of the four rows and the target prompt say it. ai.js: the footprint reads
  with the caster (contact tiles), a contact lay is worth the hits it lands now (+ a spike patch's other tiles' plan),
  _setupFirst never treats a contact lay as a setup; the 2-AP "walk first" rule is gone (the lay keeps the turn).
  Browser check (Strength Test page, GAME.doSpell): Snare on empty tile AP 2 → 1, slot free; Snare under an enemy 151 dmg
  = forecast 151, Rooted, AP 0, slot used; Trapdoor under an enemy 130 = forecast 130, Staggered, AP 0.
  Lab (trap-heavy teams, paired, this ai.js vs PR #733's, both on the new rule, 22 min): 207-195 / 402 (51.5% ±4.9), graded
  51.3% ±4.3, 0 page errors; trap casts 1,444 vs 450, springs 2,369 vs 608 (spike tiles counted one by one).

## THE WAY IN, THE WAY OUT, THE HIGH GROUND (2026-11-01, the AI gaps Batch B from "Train the CPU AI and find remaining gaps": gaps 3, 5 and 8)
- Why (the 11-01 training run's spell counter, 72k CPU decisions): escapes, swaps and reels almost never won (Tag In 0 of
  1,050 chances, Temporal Shift 0 of 599, Grapple 2 of 3,719, Skin Swap 11 of 1,311, Nimble Dodge 7 of 919, Deep Dive 3 of
  844); leap strikes went unused (From the Ceiling scored 0 of 159, Seismic Leap cast 0 of 108); the danger read
  (makeThreatFn) knew only enemy walks and reached through walls.
- Existing rules only; ai.js only; trained weights untouched. The engine casts everything (doSpell / doJump), the player's
  own casts. Nothing new to relay online (the host runs the CPU).
- THE WAY IN (`_enemyMobileOrigins`): an enemy's next turn is 2 AP, a walk and a hit OR one other way in and a hit: its Jump
  (getJumpTiles, read as next turn's), a Sprint / any move-only dash (TargetQuery.spellTiles), a self Teleport / blink
  (getTeleportLandingReach), an escape it aims (escapeLandingTiles, THE ESCAPE PICK), a Grapple reel (grappleLandingFor).
  Paid for (MP, off cooldown by its turn, not silenced), cached per enemy square + MP + round, never compounded with the
  walk (walk + Sprint + hit is 3 AP). Kill-switch `window.EW_AI_NO_MOBILE_THREAT`.
- THE SIGHT LINE (`_enemyHitMask`): past the first ring a square counts only when a square the enemy can stand on sees it
  (map.js isRangeBlockedByTerrain, the gate doAttack / doSpell use); spells with ignoresLineOfSight and the 'delayed' kind
  reach without it. The first ring is the eight squares round it (combatDist: diagonals are reach 1; the old diamond
  missed melee diagonals). Capped at 5,000 sight checks per enemy (past it a square counts, the old read); cached per enemy
  square + round. Kill-switch `window.EW_AI_NO_THREAT_LOS` (both switches = the old read).
- THE WAY OUT (`scoreWayOut`, + branch (c) of `scoreMobility`): every cast that moves the caster is a way off its square:
  a swap (Tag In / Miracle with an ally, Temporal Shift / Skin Swap with an enemy), a Grapple reel, an escape on the square
  it picks, a Sprint / self blink. Each landing is worth (a) the best hit from it when the AP for the hit is left (the joint
  search's reader), or (b) the danger it leaves minus the danger where it lands (×0.8, the walk's safety step, needs > 30);
  a swap partner counts: an ally's own danger read on both squares (+ Miracle's heal), an enemy put on our square (where
  our side's hits reach it, ±0.35 of each ally's output, and its ground). The landing's danger is charged centrally
  (`_endAt`; an escape that cloaks / Protects ×0.3). Never swaps straight back in one activation. rankCandidates also
  charges any swap the partner's square and any reel the rope's landing (they were charged the square they left).
  Kill-switches `window.EW_AI_NO_WAY_OUT` (all of it), `window.EW_AI_NO_WAY_OUT_SAFETY` (keeps the hops into a hit).
- THE HIGH GROUND (jointMoveActionSearch): leap strikes were skipped by the walk / jump search. Now from each square the
  unit could walk or jump to, every enemy within reach is asked the engine's aim gate (spellAimProblemOn: reach, above the
  target, sight) with the unit stood there (`_withUnitAt`), and the leap's own scorer prices it: walk or jump up onto the
  ledge, then drop on them. Kill-switch `window.EW_AI_NO_HIGH_GROUND`. Not done: climbing (ends the turn) to perch for a
  leap next turn.
- AI stamp v4.30. Proof: Strength Test duel, paired seats, champion = this ai.js, baseline = main's (v4.29), 0 page errors in every
  run. Full change: 818 matches 49.0% graded ±3.0, then (after two fixes: a hop before a hit leaves the MP the hit needs,
  `_shotAtAfterMp`; no safety hop off the Nexus zone it stands in unless the square would kill it, `_wayOutKeepsZone`) 738
  matches 49.0% ±3.1. Ablations: way out + high ground on the old danger read 46.5% ±3.7 (526, before the two fixes);
  danger read + high ground alone 49.6% ±6.1 (209); way out into a hit only (`window.EW_AI_NO_WAY_OUT_SAFETY`) 49.6%
  ±5.2 (225). After merging main (v4.31 ground price + team play), vs that main: 347 matches 50.1% ±4.5. Read: no measurable strength change either way. Casts per run (castable / scored / cast, main → this):
  Grapple 0 → 427, Tag In 0 → 18, Miracle 0 → 31, Temporal Shift 6 → 26, Skin Swap 4 → 26, Nimble Dodge 7 → 35, Deep
  Dive 4 → 60, Vault 29 → 66, Seismic Leap 3 → 3, From the Ceiling 0 → 0 (37 chances, rarely a ledge above an enemy).
  Harness: /mnt/project-files/ai-way-out/.

## THE STATS34 PASS (2026-11-01, mondo uploaded ew-balance-stats34.json: "this run was after adding jump and climb and all that to the ai, so just treat this as a fresh start. Still just try to balance the top 5 or 10 weakest/strongest characters towards 50% win rate, power level affects win rate")
- Read: 1,675 Arena matches, ~107 a race, all on PR #711's race stats (builds fulllist-01, cpujump-03, sway-01, mpfbcc-01/02; no race
  row changed between). Noise 4.8 pts sd a race, true spread 4.1 pts sd (τ² .0017), so one run is ~42 % signal.
- THE NEW CPU RESHUFFLED THE ROSTER: untouched races S33 → S34 slope .24 (Black Goo 51 → 67, Kraken 42 → 60, Skeleton 40 → 56,
  Dragon 57 → 39, Superhero 52 → 39). PR #711 itself landed at ~6 pts per 100 POWER (regression on S33 + ΔPOWER, ± 3.7).
- SPEED NO LONGER BUYS WINS: with the CPU that jumps and climbs, move-5 races win 47.3 %, move-1 races 56.5 %; SPD r −.17, move r −.22,
  HP r +.39 (the strongest stat). A stat refit on S34 alone puts SPD at 0 (from 1.13) and M.DEF at .63 (from .02); held out (each race
  left out) .40 vs .34 for the current weights. NOT baked (one run; the 2-run fit put 5.19 on VISION, the old artifact): flagged to
  mondo. Rabbit (move 5, SPD 185) is the clearest case: POWER 822, above the median, yet 38 %.
- Who (his ask: the 10 weakest and 10 strongest, by the mean of raw and team-adjusted win rate): up Luchador, Occulus, Rabbit, Dragon,
  Jellyfish, Astronaut, Cosmic Wraith, Superhero, Reptilian, Fallen Angel; down Gangster, Black Goo, Ice Queen, Yeti, Politician,
  Kraken, Golem, Dinosaur, Demon Princess, Loch Ness Monster. Next in line (not changed): weak Symbiote 42, Sheriff 42, Fairy 42,
  Angel 43; strong Ghoul 59, Tree Person 59, King Arthur 59, Antperson 58.
- How much: 0.45 × the gap (≈ the τ² share) at 6.5 pts per 100 POWER, at least 40. Seesaws (#711 moved it the other way and it
  crossed 50): ×0.6 of that, on the stats #711 moved first: Occulus (+46, 84 % of the #711 cut back), Cosmic Wraith (#711 cut undone,
  +40), Gangster (#711 raise undone except SPD + HP/ATK, −82), Politician (the #711 HP/MP/DEF raise undone + HP, −82). Rabbit (did not
  move on three raises): HP + M.ATK + M.DEF 64 → 120 as the new lever. Levers HP + the pool's damage stat (+ DEF/MP on the big cuts),
  HP ≥ ×0.7. NO SPD / MOVE CHANGES, no spell numbers, no excludes.
- POWER: spells part rebaked (bake-power.js on S34 + the 13 older exports, no --fit-stats). Median 764.
- Comments "STATS34 PASS 2026-11-01" on every changed row. Not lab-checked.
- POWER REFIT (2026-11-01, mondo: "getting to move first and move the most tiles is still a big deal but yes you can refit the power
  number"): `node bake-power.js <S34> <the 13 older> --fit-stats --fit-on=1 --min=spd:0.6` (bake-power.js `--min=stat:w` is a floor
  the fit can't go under). Before hp .22 mp .19 atk .48 int .67 def .18 mdef .02 spd 1.13 vision 0 range 47, perPoint 48; after
  hp .25 mp 0 atk .58 int .55 def .13 mdef .74 spd .6 vision .53 range 33, perPoint 52. Each race left out reads S34 at r .38 (old .36;
  in sample .50). SPD floors 0.5 / 0.7 read .39 / .38; the 2-run fit (S34 + S33) put 5.2 on VISION again, so S34 alone. Median 764 → 790.
  Biggest moves: Kraken 728 → 836, Giant 762 → 877, Tree Person 901 → 1002 up; Superhero 914 → 846, Marksman 734 → 663, Quarterback 853 → 777 down.
- FLOORS ON EVERY STAT (2026-11-01, mondo: "MP to 0? That doesnt sound right, i feel like nothing should have a weight of zero"):
  refit with `--min=hp:0.11,mp:0.1,atk:0.24,int:0.33,def:0.09,mdef:0.1,spd:0.6,vision:0.5,crt:0.2,range:20` (about half the 10-30
  weights). Now hp .25 mp .1 atk .58 int .5 def .15 mdef .71 spd .6 vision .65 crt .2 range 32, perPoint 53; held out .385. Median 790 → 809.

## THE TRAINABLE FIXES + THE SETTLING STEPS + THE CHECKPOINTS (2026-11-01, mondo: "700 matches should be plenty of data for it to have improved at least a little bit ... how do we make the ai training give better results?") — ai.js v4.29, battle.js, train_headless.js
Batch 1 of the 11-01 training ideas (#1, #4, #5; #2 varied opponents and #3 TDM/Clash are a later thread).
- THE TRAINABLE FIXES (#1): the fixed numbers the 11-01 AI fixes added are AI_WEIGHT_DEFAULTS keys now (read with `wght(g, key, dflt)`,
  default = the old number, all noMult, so an untrained install plays exactly as before): keyChargeRounds_v1 4, keyPickupFloor_v1 180
  (`_keyFloor`), keyCarrierCaution_v1 0.5, comboCashChance_v1 ×1 (on the 0.92/0.85/0.65/0.5/0.35 cash-in odds, capped .98),
  comboBackupShare_v1 0.25, comboSetupCap_v1 600, trapWalkShare_v1 0.8, trapPlanDiscount_v1 0.85, pushThreatFactor_v1 0.35,
  overwatchCaution_v1 ×1, counterCaution_v1 ×1, forcedMoveValue_v1 ×1 (push landing), teleportAnyValue_v1 ×1, mobilityShotShare_v1 0.95,
  mobilityGoalShare_v1 0.5, jumpPathCost_v1 2 (LEAP_EXTRA in the path field). SPSA trains them with every other key.
- THE SETTLING STEPS (#4): step a_k = 0.012 × ((1+150)/(k+1+150))^0.602 of the range (½ by pair ~340, ¼ by ~1,500), nudge
  c_k = 0.10 × (same)^0.101 (kept per pair in `_spsa.cNow`; the step is scaled by c/c_k like the y/2c gradient). θ snapshots every 10
  pairs (`_spsa.snaps`); the answer is `_spsaTailAverage()` = mean of the second half. New AI code (EW_AI_VERSION change) restarts k and
  clears snaps/checkpoints; θ and the played table carry over.
- THE CHECKPOINTS (#5): every 150 pairs the tail average is queued as a checkpoint (`_spsaGateStart` → active at the next pair start,
  `_spsa.gate`) and plays 30 gate pairs: side A the checkpoint, side B the shipped defaults (`_spsaWeightFor`). Finish: graded share,
  SE, one-sided 90% floor; the CPU plays it (`_aiTrainedWeights`, saved) only when the floor is over 50% AND it beats the best floor so far.
  CHANGE: the CPU no longer plays the running θ during training (it keeps its table until a checkpoint proves itself). Dashboard shows
  step / nudge / next checkpoint, the gate in play and the last 6 checkpoints; the Export carries `spsa` (θ, tailAverage, checkpoints,
  best). Flags: EW_SPSA_NO_AUTO_GATE (headless runner drives gates), EW_SPSA_NO_PROMOTE, EW_SPSA_HOLD_GATE.
- Headless: `_ewSpsaSetTheta(theta, { k })` (k = the run's total pairs), `_ewSpsaGate(theta, pairs, id)`, `_ewSpsaTailAverage()`.
  train_headless.js passes k at each sync, keeps every sync's θ, writes merged-weights.json = second-half average (raw-theta.json = last
  step), gates the average every --ckpt-min (30) for --gate-pairs (8) per worker, writes checkpoints.json + best-checkpoint.json.
- THE RUN + THE BAKE (2026-11-01): 4 headless browsers (scratch harness train.js, copy in /mnt/project-files/ai-training/run-20261101b/),
  sync every 8 min with the run's k, a 32-pair gate every 25 min. 1,340 training matches on v4.31, then resumed (same θ + k) on v4.32
  once the positioning PR merged: 3,608 training + 704 gate matches, k = 1,804. Gates vs the shipped AI: 60.5, 63.2, 55.1 (v4.31),
  53.6, 49.8, 46.1, 59.3, 45.2, 53.4, 62.5, 57.8% (v4.32, ±~10 each). Proof of the final second-half average (checkpoint 11) vs the
  shipped AI on main v4.32 + roofs: 875-766 over 1,641 paired matches = 53.3% ±2.4, graded 53.0% ±2.2 → BAKED as the defaults
  (64 keys, `prev` = the value replaced; ai.js AI_TUNE v4 knobs match; stamp v4.33). Biggest moves (% of range): teleportAnyValue 1 →
  0.40 (−30), engageAdvantage −0.42 → −0.76, mobilityShotShare .95 → .74, tacticCommitment 1.14 → .74, scannerPriority 36.9 → 28,
  keyCarrierDenial 862 → 1175, wipeoutKillBonus 2537 → 3403, nexusCapBonus 42 → 49, arenaPointValue 6.2 → 9.0, trapPlanDiscount .85 → .65.
  Lesson: self-play SPSA gates swing 45-63% on 32 pairs; only the 1,600-match head-to-head decides. A browser with its own saved table
  (ai-weights-v15) keeps playing it (never reset).

## THE TEAM PLAY (2026-11-01, Batch C of the 11-01 AI gap list, gaps 6 + 7) — ai.js v4.31 (merged after the ground-price AI, v4.30; not lab-checked against that one)
- Existing rules only; trained weights untouched (the new numbers are plain constants, inside main's comboCashChance_v1 multiplier).
- GAP 6, Teleport any unit (`_teleportAnyPick`) only sent bodies away (an enemy dropped on a bad square / carried off, a hurt ally or
  itself carried out of reach). Two more plays now:
  - PULL: an enemy dropped on a square the caster can still swing at this turn (Teleport keeps the turn; the one-spell-a-turn cap
    leaves the basic attack, so the swing is priced as a basic attack: scoreOffensiveHit − _counterCost at the landing, ×0.9) and/or
    that a teammate still to act this round (`_stillToAct`: AP left, its turn not spent, not stunned/frozen) can now reach with walk +
    range when it could not before (that mate's basic hit ×0.5). Minus the MP. The bodies the enemy threatens there are still
    charged (the old "carried away" term turns negative when it lands among us).
  - BRING: a teammate still to act this round with no enemy within walk + longest range, dropped (up to 12 squares nearest an
    enemy, within its range) where it can shoot: its own best shot from there (the joint search reader) ×0.55, minus 0.6× the
    square's danger, the hazard and the MP.
  - The pick carries `_tpWhy` ('pull' / 'bring' / null). Kill-switch `window.EW_AI_NO_TELEPORT_PULL`.
- GAP 7, a finisher acting before its setup teammate (`_comboWait`, rankCandidates after _comboFirst). Turn order is SPD-fixed, no
  delay action, so: when the top option is a non-lethal finisher on a target without its status, a teammate still to act THIS round
  has a setup for that status that can reach it and stick (chance ≥ 0.5, not itself a finisher), and the status will last into next
  round (2+ rounds, or the target has had its turn / acts before that teammate: ONE ROUND = ONE TURN), then:
  - a finisher that can be cast again next round (no cooldown and MP for two casts) is cast now as before (both lines get the bonus);
  - otherwise it does its next best real action (score > 0, not the finisher, leaves the finisher's MP, a walk that keeps the target in walk + range) when
    3 × p × bonus > finisher − alternative (next round valued at 0.75 of now; p = setup chance × 0.75 in range / 0.6 a walk away);
    never twice in a row on one target. `_comboWaitFor` tells the teammate's statusSetupValue to credit this unit's cash-in at 0.8.
  - Kill-switch `window.EW_AI_NO_COMBO_WAIT`.
- Online: nothing new to relay (host runs the CPU; same doSpell clicks).
- Lab (Strength Test duel, paired seats, 3 workers, 40 min, champion = this ai.js, baseline = main's #735 ai.js): 438-435 / 873
  (50.2% ±3.3), graded 49.8% ±2.8 over 436 pairs, 0 page errors: not weaker, not measurably stronger (both plays are rare: 115
  waits, 1 bring, 0 pulls in 196,820 decisions; Teleport-any is on few teams). Teleport-forced smoke (127 matches): the pull won
  the Teleport pick 283 of 4,192 times and the bring 77, but the cast itself mostly lost to a plain hit or walk.
- Recheck after merging main's #736/#737 (contact traps, trainable fixes), baseline = that main: 259-241 / 500 (51.8% ±4.4), graded
  51.7% ±3.8 over 249 pairs, 0 page errors. Both runs together 697-676 / 1,373 (50.8%). Harness: /mnt/project-files/team-play/.
- GAP 8 (Hard lookahead) not done: optional, and the last reply check lost 7-19 to Normal (PR #692).

## THE GROUND'S PRICE: INNER PEACE, WEATHER, TERRAIN (2026-11-01, the AI gap list from the 11-01 training run, batch A: "Inner Peace ignores its +1 M.DEF … Weather scores a flat 40 + 30 per enemy. Terrain spells price only the impact, not the ground left behind, and hazards are flat")
- ai.js only, AI stamp v4.30 (…+ground-price). Existing rules only, AI weights untouched. Kill-switches: `EW_AI_OLD_CLEANSE`,
  `EW_AI_OLD_HAZARD`, `EW_AI_OLD_TERRAIN`, `EW_AI_OLD_WEATHER` (each brings back the old code).
- INNER PEACE (`_cleanseValue`, `_pickCleanseTarget`): the old scorer read `target.statusEffects`, a field units don't have, so it
  was always 0 (0 scored / 280). Now: every debuff the cast lifts (STATUS_DEFS kind 'debuff', the old tiers, 35 for any other) +
  the M DEF stage (buffStageValue, ×0.25 with no enemy within 10, ×0.4..1.6 by the share of visible enemies with M.ATK > ATK);
  aimed at the best ally in reach that spellTargetUsableOn accepts (an ally with nothing to lift is fine while M DEF can rise).
- HAZARDS (`groundHazardCost`, used by aiHazardPenaltyAt): lava = the Burn tick min(200, 32+32×stacks) + 2 plain ticks ×0.6;
  deep water = Drowning min(160, 24+24×stacks) + 10 (−1 MOVE); poison bog 12 (+5 if wounded); plague flesh Poison 2 rounds;
  black ooze 30 (Gooed); ground fire 24 + Burn 2 rounds ×0.6. Each through forecastHitOnUnit (affinities, Thermal Regen heals in
  lava, ≥ −40). Scorched ground alone is 0 (was 30). A lethal price +150. Exempt bodies pay 0 (adapted, flyers, poison-proof…).
- TERRAIN (`_terrainCastValue`, `_pickTerrainTile`): impact = forecastSpellPlan on the real footprint (line H or V, flood, spring,
  overflow, the deep-water drag on friend and foe) — enemy dmg ×0.8, kill ×0.6, the cast's statuses (statusRiderValue); our bodies
  hit count against it. Ground = each body left on a painted square pays groundHazardCost × 0.9 if it can't walk off (stunned /
  asleep / frozen / rooted or the cast freezes/roots it) else 0.3 (enemy ×0.8, ours ×1 against); enemies within 2 lose the ground
  (×0.1, 3 at most); crystal MP to allies on it; water douses a Burn. Cube-defence bonus kept. The pick tries the 12 squares in
  reach with the most enemies near the footprint, H and V each; `target._orient` → `state._spellOrientation` before doSpell (the
  CPU always cast horizontal before).
- WEATHER (`_weatherCastValue`, `_pickWeatherTile`): a hunting storm's eye is walked from the picked square toward the nearest
  grounded enemy (homingSpeed, 8-way, up to 4 rounds, ×0.85 then ×0.75 a round), each swept enemy struck for the middle roll
  through forecastHitOnUnit (Thunderstorm soaks first, Blizzard ×2 on Frozen, spared types 0) + kill + Blizzard's Blind
  (ccDenialValue) + the eye's −DEF/−VISION. Blood Rain: each round, Divine burned / Unholy restored on both sides. Already up:
  ours = only what the recast adds (max(rem, roll), new eye); an enemy's or natural hunting storm = what it would still do to us
  + what it then does for us.

## THE SELF-CENTRED AIM (2026-11-06, playtest bugs G1/H1/G2)
- G1/H1: the CPU Ringmaster cast Crowd Surge every round with nobody near ("Crowd Surge hits 0 targets") and stayed by its
  spawn. Cause: ai.js `_reaimSpellTarget` (THE FULL LIST) re-aimed every aoePull at each enemy on the drum and scored the blast
  as if it went off ON that enemy, but doSpell snaps every aoeOriginSelf cast to the caster's own square. The 330-point
  phantom cast beat walking up, so the CPU inspected a square (Key search before a 1 AP act) and cast into empty air.
  Fix: `_reaimSpellTarget` returns the picker's aim for every aoeOriginSelf spell; aoePull and zoneDebuff scoring centre on
  the caster when aoeOriginSelf; findSpellTarget's zoneDebuff got the self branch (Exhaust Cloud had the same bug: it aimed at
  an enemy up to 4 away, the 3x3 cloud went off on the Sedan). Audited every aoeOriginSelf kind: aoe, cross, barrage, aoeShield
  were already right.
- Browser proof (VS CPU, Mount Shasta, Tactics > Fight on Ringmaster + Sedan): old ai.js picked Crowd Surge aimed at the
  Quarterback 4 rows away (score 330) and Exhaust Cloud from 3 away; new picks neither, still casts both when a body is inside.
  10 CPU rounds: Ringmaster grappled in, Stadium Show, took the Central Nexus; zero empty casts.
- battle.js aoePull log now names the caster ("X casts Crowd Surge: hits N targets…" / "…but no enemies are in range.").
- G2: "splashes 1 unit round X" -> "around".

## THE FALLEN TAKE NOTHING (2026-11-07, elements playtest D1)
"Witch is defeated" then "Plasma Cannon: Witch is burning / jammed": map.js defeatUnit sets hp 0 + `_dying` at the killing
blow and flips `dead` only after the ~800 ms fall, and every status gate checked `dead` alone, so the same hit's status payload,
a lava / plague end-of-turn tick, a second weather pass or a round-end DoT dive still reached the falling body. Now `dead ||
_dying` gates: battle.js applyStatusPayload / applyStatusEffects / applyStatStageBoost / applySeedEffectToUnit /
applyAuraTreeEffectToUnit / processEndOfRoundStatuses (affected list, both tick loops: the tick that downs a unit is its last and
reads "claimed by"), map.js applyTerrainTurnEffects, state.js beginBlitzRound terrain loop + applyWeatherTurnEffects. Damage and
heals were already gated. A new life starts clean: processRespawns wipes `status`, and resetUnitPowerState now also zeroes
`_lavaBurnStacks` (they escalated the next life's first lava Burn tick). Statuses a unit wore BEFORE it fell stay on the body
until the respawn wipe (nothing reads them; Revive keeps its removeDebuffs rule).

### THE WATER + FIRE + FREEZE PASS (2026-11-07, mondo after the elements playtest)
- FROZEN IS FROZEN: "obviously frozen is not supposed to be stun. frozen is frozen". The flash-freeze (frost on a soaked
  unit, battle.js applyDamageToUnit combo; frost on a pool, _reactColdWater; the retired Frost Mine trap) applies the
  real `frozen` status (1 round), so Shatter / every ×1.5 vs Frozen pays and a fire hit thaws it. A unit the combo
  already froze is not frozen (or logged) again by the pool reaction.
- ICE + HEAT = WATER: "flash freeze on burning tiles should cause water". A frost spell on a burning tile puts it out
  and leaves shallow water there (normal terrain-change timer); a frost hit on a burning unit puts the burn out and
  leaves it Soaked (combo layer, after the flash-freeze check). Lava + ice still makes stone (his 10-18 rule).
- WATER PUTS OUT FIRE: "Water is supposed to put out fire" + "walking through water should put out burn" + "rain should
  put out burning units". Every water spell puts out the ground fire on the tiles it strikes (triggerTerrainSpellReaction)
  and can be aimed at a burning tile (_elementalTileCastInfo, el 'water'); water/ice painted on a burning tile puts it out
  at once and douses a grounded unit there (map.js setTerrainAt); a water tile crossed mid-walk soaks + douses the walker
  (_walkPassHazards); rain douses every burning unit it falls on, flyers too, when it forms and every round end
  (state.js rainOnTheBoard), and a flyer in the rain can't catch fire (_unitInRain anyHeight). Water heals (Yo Ho,
  Temporal Tide) don't douse: they deal no water hit.
- ONE NAME, SOAKED: "what is up with all of these different water effects like wet and soaked, isnt that the exact same
  thing?" It always was one status (id `wet`); the pill / ability chips said WET and everything else said Soaked. The
  pill is SOAK now and every player-facing "wet" for the status reads Soaked (Ink Cloud desc, Thunderstorm desc, Balance
  Lab reaction labels, the status description). Flavour text ("a long, wet hand") stays.
- BROWSER CHECK (11-07) found Flash Freeze is an ice-WALL paint (terrainCreate), not a cold reaction, so its ice landed on
  the fire. Now ANY ice painted on a burning tile becomes water in map.js setTerrainAt ("The ice melts on the flames at X —
  the fire goes out and leaves water"), and the same cast's cold reaction skips that meltwater (state._iceMeltTiles,
  stamped round:active unit) so it is not frozen straight back to ice.


## THE GROUND FIRE SETS OFF THE SLICK (2026-11-07, elements playtest A1: "Black ooze and fire sit on the same tile without anything happening")
- The rule was already written (data.js `swamp`/`oil`: they DETONATE when hit by fire/lightning; PLAYTEST_NOTES "LIQUID PASS"),
  but only a fire / lightning SPELL reached `_reactFireOil`. Fire already on the ground never did, so the Oozing trail painted
  ooze under Black Goo standing on burning ground and the square stayed ooze AND burning forever.
- battle.js now sends ground fire through the same blast (no new rule, same numbers):
  (a) `igniteTile` on ooze / oil (a fire door's lane, fanned flames, any lighter) → `_groundFireDetonatesOil`;
  (b) ooze / oil landing on a square already burning → `_detonateBurningOil`, run after every `_paintTimedTerrain` paint
  (Oozing trail, Goo Shot, Splash), after a terrainCreate paint (Ooze Trail), and at the end of `tickBurningTiles`
  (any other path, e.g. an oil flow running onto a fire).
- A ground-fire blast has no spell: `_GROUND_FIRE_SPELL` (fire) → the code's spell-less default 0.9 × 90 = 81, level-priced
  by whoever lit the fire. A burning square remembers its lighter (`state.burningTiles[k].u`, unit id; spread copies it);
  that unit is spared like a caster, everyone else grounded in the slick (the origin square too) takes it + Burn 2.
  Log: "💥 The fire on the ground ignites the black ooze — the whole slick detonates (N tiles), engulfing M units!".
- `_oilBlastDepth` stops a blast's own `igniteTile` on its charred squares from starting another. Rain still wins: a square
  the rain falls on never catches (`igniteTile` refuses), so it never goes off.
- Left as is (no rule says otherwise): ground fire still spreads only into fuel (grass, trees, planks), not into a slick next
  to it; a unit with the Burn status does not set off ooze it stands in; storm lightning (Thunderstorm) has no terrain reaction.
- Checked in a real page (spell-audit harness): before, ooze + burning square sat together with no blast; after, the Oozing
  paint on a burning square, ground fire lit on a slick and Goo Shot onto a burning square each blow the slick; Fireball on
  ooze unchanged; rain blocks it.
- BROWSER CHECK (11-07) also found: (1) the Soaked status never showed on the unit panel or the nameplate ('wet' is not in
  state.js _STATUS_EFFECT_IDS, the engine's tick set, which must not change: it would add every rained-on unit to the
  end-of-round camera tour). hud.js _hrlgStatusChips and three-renderer.js plate badges now surface 'wet' like 'invisible':
  a SOAK pill, title "Soaked — N turns left". (2) Wall of Fire painted burning scorch over river water. A fire spell that
  paints burnt ground (terrainCreate, not lava) now leaves water tiles water ("The water at X puts out Wall of Fire — it
  stays water.") and melts ice tiles to water.
- RENAMED TO WET (mondo 11-07, later the same night): "just make rename soaked to wet ... wet fits much better on a status
  badge". The one water status (id `wet`) is called Wet everywhere a player reads it: pill WET, label Wet, log "X is wet",
  "too wet to catch fire", floats "💧 Wet" / "×1.5 WET!", every spell / weather / passive desc ("leaves them Wet for 2
  rounds", "Wet targets take it worse"), the status library, Balance Lab labels. Code names (_soakUnit, _unitIsSoaked,
  soakedShock notes, weather `soaks`) stay. Name adjectives ("Blood-Soaked", the Firefighter's "Soaked") and DEF/M DEF
  "soaks" damage are not the status and stay. Checked on screen: WET pill on the unit panel after walking into the river.

## THE KILLING HIT TOO (2026-11-07, status effects playtest A1/A2)
"Vampire takes 361" -> "Vampire is grievously wounded" -> "Vampire is defeated" (Vivisection) and "Migraine: Ghost is weakened"
on the hit that killed it: battle.js applyDamageToUnit takes the HP off, lands the hit's own `statusEffects` / `statStageBoost` /
element riders, and only then calls defeatUnit, so THE FALLEN TAKE NOTHING gate (dead || _dying) still saw a live unit at 0 HP.
- battle.js `_unitIsDown(u)` = dead || _dying || hp <= 0. It gates applyStatusPayload, applyStatusEffects, applyStatStageBoost,
  applySeedEffectToUnit, applyAuraTreeEffectToUnit, _soakUnit, the round-end DoT list, and applyDamageToUnit's statStageBoost,
  elemental combo (flash-freeze / supercharge / steam / melt / thaw) and water soak. Every path that lands a status after a
  hit (spells, combos, counters, traps, zones, auras, weather) goes through those, so all of them skip the body.
- The Martyr's Talisman save (`surviveLethalOnce`) now runs BEFORE the hit's statuses, so a unit it holds at 1 HP still takes them.
- Status-before-hit orders: Goo Shot's `statusFirst` keeps the status for its own multiplier, but a hit that kills restores the
  body's statuses and drops the status line (`_logDrop`); Mimic's debuff copy hits first, then applies; a blizzard's snow-blind
  lands after its strike (state.js stormStrikeUnit). map.js applyTerrainTurnEffects + state.js terrain/weather loops read hp <= 0 too.
- Browser proof (live vs local, VS CPU 8x8): before, the 20 HP target killed by Vivisection kept `grievous: 2` and Migraine's kill
  kept `statDown` + `int -1`; after, both bodies carry nothing and the log has no status line; non-lethal casts still land both.

## THE FULL ROUND (2026-11-07, mondo: "i would apply a status effect ... to set up a combo and by the time it was my turn again their status effect was already gone ... it needs to at least be 1 full round")
Statuses count down at the END OF EVERY ROUND (`_tickAllStatusDurations`); ONE ROUND = ONE TURN already kept a status that
lands after the target's turn (the "last unit acts, round ends" case). The hole: a debuff put on an enemy who had NOT acted yet
lasted through that enemy's turn and came off at round end, before the applier's next turn, so the combo window was gone.
Rule now (battle.js "⏳ THE FULL ROUND", state.js getNextBlitzUnit): a debuff an ENEMY puts on a unit during a blitz round
lasts N rounds FROM THE MOMENT IT LANDS. It is still on the target when the applier comes round again in round R+N and comes
off when that turn ends (log "⚡ Fairy's Stun wore off."); it never covers more than N of the target's own turns (taken off
before the target's extra turn when it landed before the target acted); the end of round R+N is the backstop.
Holds live on the unit as `_stHold: {key: {r, by, af}}` (plain unit data, so state-sync carries them to the guest).
Not held: buffs, own-team statuses, environment landings at round end, Strike real-time, Simul, MD lockstep, and the skip set
(stagger, possessed, infected, statUp, statDown, climbing, exited, captured, sealed). A plain re-landing that outlasts a hold
drops it; a hold never shortens.
DoTs tick exactly N times now (a 3-round poison landed after the target's turn used to tick 4 times).
Proved on screen (VS CPU, Mount Shasta): R1 Glitch stuns + Police roots Fairy (Fairy already acted) -> Fairy skipped R2, stun
came off right after Glitch's R2 turn, root right after Police's; Plandemic 3-round poison ticked R1/R2/R3 and wore off in R4
before a 4th tick. Shots + log: /mnt/project-files/playtest-mechanics-20261107/status-timing-fix/.

## THE STATUS TEXTS MATCH THE GAME (2026-11-07, status playtest M1-M14)
- Rule used: where no ruling from mondo exists, the TEXT was changed to say what the code does (no rule changed). data.js
  STATUS_LIBRARY_DESCS (Pause > STATUSES) + the spell descs that promised something else:
  Charm = cannot move at all, can still attack/cast (Love Ray, The Sermon, The Kool-Aid no longer say "against you" /
  "will not raise a hand"; mondo asked to pick the real Charm rule). Minimized = −2 ATK stages only (Pixie Prank lost "harder
  to hit"). Marked = consumed by the next PHYSICAL hit or basic attack (battle.js canConsumeMarked); magic hits leave it
  (Wanted Poster, Nothing Unseen, Knife Throw, Dead Eye). Feared = every activation while it lasts is a flee. Hexed = move,
  jump, climb, cast (36 base), not basic attacks. Spawn Guard = half damage for a round. Invisible = attacks, attack spells
  and enemy hits reveal; moving/buffs/heals do not (Blurry Photo "until it attacks"). Drowning = −1 MOV + growing tick in
  deep water. Blind = BASIC attacks miss 50%. Evasion-zero line added to Frozen, Charm, Roped (every blockMove status,
  battle.js getEvasionChance). Bleed/Haunted/Corroded ticks say "base damage" (dot type, DEF and M DEF ignored), Roped drag
  and Blessed heal say "base"; the page opens with "Numbers are level-1 base values: damage and healing grow with the
  unit's level" (scaleByTargetLevel / supportScale). Taser Bolt "Jams it for 3 rounds" (Jammed 3, mondo 11-03). Exhaust
  Cloud "fall into Discord" (no Confused status). ui.js page stat name int = M.ATK (Jack of All read "+1 INT").

## THE BADGE CLASH (2026-11-07, status effects playtest C1) — data.js
Blind and Bleeding both badged "BLD" on the HUD plate, the unit info panel and the Pause > STATUSES page. Blind's
`short` is now "BLN"; Bleeding keeps "BLD". Audit of all 68 STATUS_DEFS shorts: that was the only duplicate (every
badge reads `STATUS_DEFS[k].short`, nothing hard-codes it). Proven in a WebGL2 browser with both on one unit.

## THE HOME SIDE (2026-11-07, buffs/utility playtest A) — battle.js, state.js, data.js
Possession used to flip `unit.player` to the controller for the whole possession, so every team check treated the
body as the controller's: Hallelujah healed the possessed Gangster and its cleanse took Possessed off (freed it),
Oath of Valor buffed the possessed Shaman (the buff outlasted the possession), Chivalry listed the possessed
Valkraye, and the CPU attacked/debuffed its own possessed teammates. Now `possessUnit` leaves `player` on the HOME
seat and `_possessSettleSeats(activeId)` sets it to `_controllerPlayer` only while the body is the active unit
(called when an activation starts in `_continueBlitzWithUnit_impl` / the human hand-off timer, and after
`_possessSpendActivation` when it ends). So at rest the body is its home team's for team spells, ally lists, AOE
sides and the AI; during its own turn the controller steers it (AI/human branch, online guest-emit gate, fog,
its own targeting) exactly as before. `getControllingPlayer(u)` now returns the controller between activations;
state.js round order buckets by it so the body still takes its turn in the controller's half of the alternation.
Simul keeps the old whole-duration flip (its plan phase has no active unit). Cleanses: no rule changed — Possessed
is a debuff, so the HOME team's cleanse can free its teammate (the status text); the controller's team no longer
reaches it. Also: Chivalry's MOVE→CAST rows no longer list the Knight himself (doSpell already refused it).
Proven in WebGL2 vs CPU (before: Hallelujah "healing 5 allies" + Possessed gone, Oath "Annunaki is empowered",
Chivalry lists the possessed enemy, CPU Deathtrap on its own possessed Ringmaster; after: 4 allies, no buff, empty
list, CPU used a Healing Potion on its possessed Kraken, the body attacked its home teammate on its own turn, then
"is its own again") and online two-seat (guest-possessed host unit: guest sees it Possessed + not an ally at rest,
gets it as its own only during its activation, its attack resolved on the host, back to the host after).

## ONE DEFENCE on opportunity + auto attacks (2026-11-07, buffs/utility playtest H)
Opportunity attacks on a retreating Valkraye did 1 HP twice. Not a rule (no shield): battle.js `_oppStrikeDamage` took
the victim's defence off "half the striker's ATK", then `applyDamageToUnit` took it off AGAIN (and THE SOAK FLOOR only
guarded the already-reduced number), so every opportunity / slide AUTO ATTACK paid defence twice. Now
`_oppStrikeBase(striker, mult)` = the hit before defence and the engine (checkOpportunityAttack, the slide auto attack
+ its simHits forecast) hands that to the hit pipeline, which takes defence once with the soak floor.
`_oppStrikeDamage` = the after-defence number via forecastHitOnUnit (ai.js `_oppAttackCost`, the slide's pending hit).
Browser proof (WebGL2): Nun ATK 74 into Valkraye: 1 HP before, 23 after; Cult Leader 5-7 before, 25 after.
## OWN PIECES ARE SAFE (2026-11-07, buffs/utility playtest family I)
- A player's own area, line and wall spells pass over their own summons, turrets and deployed objects, the same rule
  their own units and own doors already had. Before, Supernova and Formic Acid chipped the caster's own Mitosis Blob and
  destroyed their own Hologram, and a kill even paid the attacker entropy for wrecking their own turret.
- battle.js: `damageTurretAt` returns early when the turret's `owner` is the attacker's player (opts.anyOwner = a bomb's
  blast, which still hits every turret around it as before); the destroy-a-turret entropy is only paid for an enemy turret.
  `damageMirrorAt` skips own prisms. `_ownPieceSpared(obj, unit)` gates the deployed-object hit in `_applyAoeDamage`, the
  line spine and the wall/terrain damage loop. Own explosives (detonateOnAttack/detonateOnFire with a blastRadius) still go
  off, the existing single-target rule (you may set off your own bomb).
- Proof: Spell Lab in Chromium (WebGL2), own Blob + Hologram and an enemy Blob + Hologram inside Supernova's radius and on
  Formic Acid's line: live code chipped/destroyed both sides, the fix leaves the own pieces whole and still hits the enemy's.

## THE NEW REACTIONS R1-R7 (2026-11-07)

mondo picked R1-R16 of /mnt/project-files/proposals/ELEMENT_REACTIONS_PROPOSALS_20261107.md (steam R17 dropped). This
thread built R1-R7; R8-R12 and R13-R16 went to sibling threads.
- R1 dry skies dry bodies: Drought (state.js evaporateBattleWater, on form + every round end) and the Sandstorm's eye
  (stormStrikeUnit, `def.sky === 'dry'`) take Wet off; a unit standing in water or under rain stays wet (battle.js _dryWetUnit).
- R2 Solar Flare is heat: WEATHER_REGISTRY.solarFlare `heats: true` -> state.js heatUnderWeather (form + round end): thaws
  Frozen, ice/ice_1 -> water (normal terrain timer), dries Wet.
- R3 Drought feeds fire: battle.js _droughtFeedsFire; igniteTile +1 round, tickBurningTiles spread 0.65 (DROUGHT_SPREAD_CHANCE) and 3 rounds.
- R4 THE CHEMICAL FIRE: _chemicalFireMerge after every burn/poison/corroded landing (applyStatusPayload) and at the top of
  processEndOfRoundStatuses: Burn + Poison -> Corroded for the longer one (applier, full-round hold, fresh mark move over;
  lava-stack burns excluded). _douseBurnOnUnit turns Corroded into Poison (water, rain, wading in, frost), corroded onRoundEnd
  douses like Burn, Corroded on a wet unit lands as Poison. mondo's ruling: water puts out Corroded.
- R5 Gooed bodies burn: combo post-hit half (fire/lightning, not ticks, not wet) lands Burn and clears Goo; any Burn landing
  clears Goo; _reactFireOilBody also catches grounded Gooed bodies touching the slick (and Gooed bodies touching them).
- R6 fire cauterises: combo post-hit half, fire, not ticks: Bleeding off.
- R7 THE BOG BURNS: _isBogTile (poison, poison_bog, purple_bog + poison flow); fire spell (dispatcher) or ground fire lit on it
  (igniteTile) -> _reactFireBog: grounded units in the connected bog Corroded 2 (caster spared), one per resolution. Tile cast hint added.
Proof (staged on a real VS CPU board, real engine calls): /mnt/project-files/element-reactions-20261107/r1-r7/.

## EARTH, NATURE, WIND AND BLOOD ON THE BOARD (2026-11-07, element reactions R13-R16) — battle.js, data.js
mondo picked R1-R16 of /mnt/project-files/proposals/ELEMENT_REACTIONS_PROPOSALS_20261107.md ("let's start working on all of
these fixes except for fire on water making steam"). This thread built R13-R16; other threads build R1-R12 in the same code.
- **R13 earth:** an `element:'earth'` spell's hit on a burning square puts the fire out (the square stays what it was); on
  `lava` it leaves `stone` (same result water gives, own log line "plugs the lava"). Tile-castable (hint "smothers the
  flames" / "hardens the lava into stone").
- **R14 nature:** a nature spell on `scorched` or `desert` that the FIGHT left (`state.paintedFrom` says the map had
  something else) regrows `grass`. The map's own scorched ground / desert never changes. Normal 3-round terrain timer
  (if the map's own ground was grass the square is simply back to the map). Tile-castable ("regrows the grass").
- **R15 wind:** a wind spell on burning squares fans each one: the next square away from the caster (dominant axis,
  diagonal on an exact tie) catches via `igniteTile` (2 rounds), only fires burning when the gust lands, the fire cap
  `BURNING_TILE_CAP` holds. Log mirrors Fanned Flames. Tile-castable ("fans the flames").
- **R16 blood:** `STATUS_DEFS.bleed.onRoundEnd` calls `_bleedDripsBlood(unit)`: a grounded bleeder's square becomes a
  `blood` Blood Pool (plain paint, not a spring, so one square). Same ground rules as Blood Rain (`WEATHER_SEED_KEEP`, no
  water/lava/bog/oil, passable, no monument / fixed field cell) plus: not under a roof (the paint would land on the roof
  block) and not on a burning square. Standing in a pool already restarts its clock. Replaces the 10-21 default "only
  Blood Rain makes blood" (mondo approved). Status library text says so.
- Code: battle.js `_reactEarthNatureWind` + `_natureCanRegrowAt` (called from `triggerTerrainSpellReaction` by raw
  element), `_bleedDripsBlood`; tile-cast hints in `_elementalTileCastInfo`. Terrain + burningTiles ride the state-sync,
  so the guest sees every change. AI does not seek these tile casts (score 0), same as before.
- Proof (WebGL2 browser, VS CPU arena): /mnt/project-files/element-reactions-r13-r16/ (r13_*, r14_*, r15_*, r16_*, old_*).

## THE WATER, CONDUCTION + SHATTER REACTIONS (2026-11-07, element reactions R8-R12; mondo picked R1-R16 from /mnt/project-files/proposals/ELEMENT_REACTIONS_PROPOSALS_20261107.md, R17 steam rejected)
Existing statuses / terrains / log conventions only; no new names. Proof shots (WebGL2, local scripts): /mnt/project-files/element-reactions-r8-r12/.
- R8 WATER WASHES GOO OFF: battle.js `_washGooOffUnit`, called first thing in `_douseBurnOnUnit`, so every path that douses a
  Burn (water hit via `_soakUnit`, wading / standing in water `tickWetUnits`, landing splash, rain incl. flyers, the melting
  frost) also clears Gooed ("💧 X washes the goo off Y.", floater "💧 Washed").
- R9 WATER SHORTS OVERCLOCK: battle.js `_waterShortsOverclock` ("💧⚙️ X shorts out Y's Overclock.", floater "⚡💧 SHORT CIRCUIT").
  Fires in `_soakUnit`, in applyStatusPayload when 'wet' lands (spell-applied Wet), on any water-element hit (even a flyer),
  and in state.js's three rain passes (applyWeatherTurnEffects x2, stormStrikeUnit) before the Wet is stamped.
- R10 THE THUNDERSTORM'S BOLT CONDUCTS: battle.js `stormBoltConducts`, called at the end of state.js `stormStrikeUnit` for a
  `def.element === 'lightning'` weather. A grounded unit struck on water (`_isWetTile`) or metal (`_isMetalTile`): the bolt
  arcs through the connected water / metal squares, every other grounded unit standing in them takes ¾ of the strike
  (lightning, scaleByTargetLevel, Wet ×1.5 rides it), same arc VFX + log lines as the spells. CONSERVATIVE (the doc's risk
  note): it never chains on through Wet bodies on dry ground (the storm wets everyone). Spells keep WET CONDUCTS.
- R11 SONIC: battle.js triggerTerrainSpellReaction's sonic block (before the classifySpellElement early-out): a damaging sonic
  spell cracks the ice squares it strikes into water (slam rule, struck squares only, skipped when the spell is itself a slam)
  and detonates a struck crystal vein (`_reactCrystalShatter`). `_elementalTileCastInfo` lets a sonic spell aim at ice /
  crystal. Frozen: `_hitDamageMath` ×1.5 ("🧊 ×1.5 THAW!" + "🔊 The sound breaks the ice around X — the hit lands ×1.5.";
  skipped when the spell's own bonusVsStatus already paid on frozen; never a dot), the post-hit half clears the Frozen.
  Forecast reads the same pipeline; ai.js estimator mirrors the ×1.5.
- R12 THE EARTHQUAKE: WEATHER_REGISTRY.earthquake `cracksIce: true`; state.js weatherTerrainOnForm calls battle.js
  `quakeShattersGround(tiles, def)` before the rocky-ground seed: ice under it → water, a crystal vein under it → rubble_2
  with the 55 shard hit (×1.5 earth trine). The shard hits ride `state._pendingEarthquake.hits` (`shards: true`, magic, shown
  "💎 SHARDS!") so they land with the shake in processPendingEarthquake; without a pending quake they land at once.
- Pause > STATUSES texts updated: Gooed (water washes it off), Wet (getting wet ends Overclock), Frozen (sonic breaks it ×1.5).
  Earthquake desc names the ice / crystal cracks.

## THE SEEN NOVA (2026-11-07, buffs/utility playtest family F) — battle.js
Online, the guest Sidekick's "Hey, Over Here!" row was lit with nobody in reach, cast "but no enemies are in range" and
still spent 25 MP + its 2-round cooldown (the only enemy near was an INVISIBLE Shaman). hasSpellTargetInRange gave every
barrage and every self-origin area a blanket pass. Now `_selfNovaEnemyOnly(spell)` (every barrage except Splash's
paintTerrain; a no-damage self `aoe`/`aoePull` like Demonic Roar / Round Up) lights only when `_selfNovaSeenVictims` holds
an enemy in its reach that the caster's side sees (`isUnitConcealedFrom` + fog via `spellSeesEnemy`, `_reachProbe` during
move-then-cast probes) and the cast does something to (`spellTargetUsableOn`). Rows read "No valid target" / "No target";
a board click is refused in doSpell before MP or cooldown ("<spell>: no enemies in range."). Masked self damage novas
(`_selfNovaHasTarget`) skip unseen enemies too. Damage areas (Ground Slam, Tidal Slam…) keep their ground effects and stay
castable into the air; Shield Maiden stays castable (its DEF +1 lands on her). Same function on the online guest (the
invisible status reaches it in the snapshot). Proof: /mnt/project-files/taunt-no-target-20261107/.

## THE FORCED-MOVEMENT TEXTS MATCH THE GAME (2026-11-07, forced-movement playtest A4, B3, F, K1, N, P1, P4)
- Same rule as the status texts: no ruling from mondo, so the TEXT now says what the code does (no rule changed). data.js:
  Telekinetic Slam pulls UP TO 3 and a wall or body stops it short (no pass-through exists; "drags through whatever is
  between you" is gone). Grapple + the Grapnel Gauntlet (both item rows) reel to a tile up to 5 away IN ANY DIRECTION
  (grappleLandingFor walks a drawn line, _ewLineTiles; it was never row/column/diagonal only). Sprint runs to an empty tile up
  to 3 away in any direction (every `dash` takes any square within its Manhattan range; the other dash rows say "in a line",
  which the drawn path is, so they stay). Walk the Plank: one deep-water tile + a SHALLOW runoff (map.js spring halo, flow
  only, the terrain under it stays grass) on the level ground beside it; whoever stands on the deep tile is dragged under.
  Rampage: a dash to a tile up to 4 away, WEAK (dashDamage 96) to every enemy on the path, SEVERE (dmg 240) instead to an
  enemy on the landing tile, who is shoved aside (dashShovePlan). Round Up / Tether Line / Orbital Strike say Roped (the
  status's label); the upgrade fit label reads "ropes a target (Roped)". Descending Wrath names the dive slam (+15 a level of
  the drop, the ground sinks a level). Tunnel Network: one mouth on the caster's own tile, the other on an empty picked tile;
  anyone who ENDS A WALK on one comes out of the other (fixed door pair; casting/attacking from the other mouth is The Long Way
  Round status, which Tunnel Network does not give); three enemy hits collapse both. Resonance Pulse says it pushes 1 away.
- battle.js log lines: Descending Wrath's "slams X into the ground!" no longer prints a raw number (it showed the pre-DEF 271
  next to the real 1018 hit, which read as a second hit; there is only one); a fixed gate pair (Tunnel Network) logs "goes
  into the Tunnel Network at A4 and comes out at D4" instead of "steps through the door".
- NOT changed, mondo's call: Prism Burst's `wallBounce: true` is read nowhere in the code (no wall bounce exists; its text
  never promised one). Build the bounce or drop the flag.

## THE SEEN SPLIT (2026-11-07, forced-movement playtest K4) — battle.js
Fractal Needle's split hit an Annunaki the caster's team could not see (not in the target list, not in the forecast) for
331; online that number tells the caster where a hidden enemy stands. Every hop that SEEKS its next victim now draws from
`spellHopPool(unit, spell, pool)` (`spellHopSeesEnemy`: `isUnitConcealedFrom` + `spellSeesEnemy`, the same sight rule the
first target passes, `_reachProbe` during move-then-cast probes): split beams (Fractal Needle, Firefly Swarm), ricochets
(Mirror Shard, Shardstorm, Splitting Arrow, Prism Burst), chain-lightning links (`chainProfile`, incl. the chainWetHops
probe) and the Ricochet upgrade rider. Covered in each place the pick is made: the hit itself, the CONFIRM forecast
(`_forecastSpellInto`), the strike-tile highlight and the split camera framing. Extra Targets (Forked) and random targets
already used the sight-checked target list. Area blasts still hit whatever stands in their footprint. Proof (online,
fog on, host casts, guest owns the hidden unit): /mnt/project-files/playtest-mechanics-20261107/split-fog/.

## IN-RANGE CASTERS NEVER WALK FIRST (2026-11-07, forced-movement playtest B1 / I / P3)
The playtest (/mnt/project-files/playtest-mechanics-20261107/forced-movement/) found in-range casts tagged MOVE→CAST and
walking the caster first. Existing rules only, no new range:
- **THE GROUND REACH** (battle.js `spellReachIsFlat`): `dash` and `leapStrike` measure reach in FLAT steps in
  `_spellAimReach` (gateD), `_spellAimTarget`'s column pick, `getSpellRangeTiles` and the ui.js range light. doSpell's dash
  branch was already plain 2D Manhattan (the hud quick menu's "Engine parity" note) and the leap strike measures flat and pays
  more per level dropped; the shared 3D radius (combatReach, height as its own axis) counted the climb / the drop against the
  range (Grotesque Dive from z10 at 2 squares, Runaway Train onto a raised enemy). Line of sight and fog are unchanged.
- **THE CHARGE ROWS** (hud.js `_aimCharge`): a `dash` with `chargeToTarget` (Runaway Train, Shadow Infiltration, Dark Feather,
  Stampede, Ram Charge, Bull Rush, Blitz) lists the enemies it reaches as target rows; the prompt says "select an enemy to
  charge, or a tile to dash to". Board tile aim still works.
- **THE PAIR RULE** (battle.js `_pairPhasePick`): the second click of a two-click cast with `pairRange` (Soul Bind) is judged
  within pairRange of the FIRST pick (its text + doSpell's pair gate), not by the caster's range; the first pick itself keeps
  the caster's range (click it again to un-pick). Lit tiles (ui.js) and row distances read the same.
- **NO WALK FIRST** (battle.js `_spellNeverApproaches`): self teleports (the click is the landing) and a two-click cast
  mid-pick (a step drops the first pick) never offer MOVE→CAST (findSpellApproachTile, _getSpellApproachTargets,
  TargetQuery.hasReachableTarget).
- **THE SELF BLINK** (hasSpellTargetInRange): a self teleport has a target when a free passable landing tile lies in
  getTeleportLandingReach (it used to need SOME unit within range, so Cathedral Perch / Land on Your Feet wore MOVE→CAST in an
  empty corner). Icky Surprise with no ooze in reach now greys "No target" (also playtest P2).
- Gravity Crush (playtest I) was NOT a bug: the log shows the Annunaki on J6 (9,5), 6 squares from the Demon on G9 (6,8),
  range 4; the step to J8 brought it to 4. A flyer at z7 casting it 3 squares out at any ground height 0-10 is in range.

## THE PIN SPARES OWN SIDE (2026-11-07, forced-movement playtest J1) — battle.js, data.js
- Piercing Arrow (`racePiercingArrow`, the only row with `collisionStatusBoth`) rooted every body its victim was driven
  into, so a Skeleton that rebounded off a cliff into Robin Hood rooted Robin Hood too, and a rebound into an ally rooted
  the ally. battle.js `_applyLineDamage` linePush pin block: the "both" bodies now only wear `collisionStatus` when
  `isEnemyUnit(caster, body)`. The victim itself is still pinned (it is always an enemy: the line only hits enemies), the
  bonus damage, the auto attack and the crash physics are unchanged. Same rule as own blasts never hitting own units.
- The other collision riders (`collisionStatus` on tackles in `_runPostEffects`, Body Check's statusEffects) only ever
  land on the pushed target, never the bodies it hit, so nothing else could pin the caster's side.
- data.js desc: "both are Rooted for 1 turn (your own units are never Rooted by it)".
- Proof: VS CPU TDM in Chromium (WebGL2), staged on one column against the board edge. Live: "Piercing Arrow pins:
  Bigfoot is rooted." (caster) and the ally rooted. Fixed: only the enemy is rooted in both cases.

## THE TWO LAYERS — a flyer only blocks a forced slide at its height (2026-11-07, playtest A2) — battle.js
- Report: /mnt/project-files/playtest-mechanics-20261107/forced-movement/ A2 (Body Check / Horn Toss stopped by a Cyborg
  hovering at height 7 over the next square, and the reverse).
- Cause: `_slideStepInfo` asked `unitAt(nx, ny)` with no height, and its `canOccupy(nx, ny)` reads a lone flyer as a body
  there. Every forced slide (push, pull, toss, knockback, chain) goes through it.
- Fix (existing tile cap: one grounded + one airborne body per square, `airborneOccupantInPocket`): a grounded mover meets
  only grounded bodies (`_slideGroundBodyAt`); a flyer meets only the flyer in its air pocket or a body standing at exactly
  its height (`_slideAirBodyAt`). The flyers over the square are lifted off the board for the `canOccupy` check (restored in
  finally, same trick as the mover). `_tryCrashThrough` / `_slideCouldBreach` use the grounded check too.
- Proof: VS CPU TDM in Chromium (WebGL2), real doSpell casts. Live: Body Check victim stays put and hits the flyer; Kinetic
  Hurl on a flyer stops at the ground unit. Fixed: both slide 2 squares (under / over); ground-into-ground and
  flyer-into-flyer still stop and crash.
## THE FORCED MOVE LINES (2026-11-07, forced movement playtest families E, M, P6 + B2's line) — battle.js, state.js
Log text and order only; no rule changed. Report: /mnt/project-files/playtest-mechanics-20261107/forced-movement/PLAYTEST_FORCED_MOVEMENT_20261107.md.
- One line per forced move: who, how far (`_fmNet` = start to the end of the slide; rebound steps back don't count), where
  it ended (`_fmTiles` "2 tiles to E5"), then what the landing did. `_logPushMove(lead, target, res, verb)` writes the push
  line (displacement: knocks / tosses (Horn Toss) / hurls (arcThrow); damage-kind pushDistance; linePush; aoe / cross pushes).
  Pulls: "X pulls Y 3 tiles to C4." and no line at all for 0 tiles. Area pulls: "Y is hauled 1 tile to E4 by Black Hole!".
- Log order tools (next to `_logHoist`): `_logLift(mark, from)` moves a block back; `_logTake(mark)` / `_logPut(taken)` hold
  lines written now and put them in on their beat (the pull's lines after the hook's hit; Piercing Arrow's pin after the
  slam). Same task only, like `_logHoist`, so the guest's log filter never sees a line move.
- Order fixed: chargeToTarget's "charges to" + its landing lift above the hit (`_runPostEffects(unit, spell, target, hitMark)`);
  tackles' "carries" before the landing's lava/water lines; Drop In / Breaking and Entering's door line before the hit; Stone
  Drop's drop line before its hit; To the Moon's "hurls" first; Walk the Plank: Converted, hit, execute, then the drown; dash
  line first; aoePull summary FIRST (opts.leadNamed, "hits N targets and pulls K inward", no pull clause when nothing moved);
  line / cross summaries before the pushes.
- Wording: one entry line for lava / deep water (`_chainGround`, said the unit's own way for via self / teleport / climb);
  the liquid fall line's icon matches the liquid (state.js); "💧 X lands in the water and is Wet." for any non-walk arrival;
  slam names what was hit (`_slideObstacleName`: a tree, the barrier, the cliff face, the edge…); displacement's slam bonus
  says its share of the hit; Knight's L move isn't "down the line"; ricochets name the spell; Cathedral Perch just "leaps";
  Sonic Boomerang's return is "Sonic Boomerang comes back:"; Air Mail writes its door fall; Converted uses the terrain label.
- To the Moon (E6): the turn holds (`_pendingSpellHits`) until the thrown body lands, so the CPU no longer moves mid-throw.
- VS CPU check (same day, units placed by hand; Grapple Arm into a cliff, Lure on a flyer, Walk the Plank on a low unit):
  - A slide's landing lines (water / Wet / lava) now wait for its slam / crash / auto attack. Those land on the impact frame,
    so `resolveForcedSlide` takes the landing lines and puts them back on the last hit's beat. Grapple now reads: hit, pulls,
    slams into the cliff face, rebounds, lands in the water.
  - A flyer a pull yanks down writes its landing lines after its fall: "falls 2 levels", then "lands in the water".
  - Walk the Plank:
    - The fresh deep water really drags the body under BEFORE the hit, so the drown line stays first again. Lifting it
      under the hit made a dead body drown and go into Last Stand after "is defeated".
    - A target below 25% that the sized hit leaves standing gets `_applyExecuteRider`. A Firefighter drank the water part
      and lived, and the log still said "executed!". The flood line only says executed when the body died; the forecast
      adds the follow-up.
  - Lines moved up after a frame (a hoist across a render) made the board log (ui.js `renderFloatCombatLog`) skip one line and
    show another twice. The old chat log and the guest's fog filter (online.js `_gvLogKeep`) could misjudge a line the same
    way. All three now rebuild when the last line they handled is no longer where they left it.
  - Seen, not changed:
    - A heavy body that "smashes a hole clean through the stone wall" of a cliff still slams and rebounds (the lintel blocks).
    - Shield-absorb and "drinks the water part" lines print above their hit's own line.

### THE HIT FIRST (2026-11-07, follow-up to the forced-movement log thread)
- Bug: applyDamageToUnit wrote its hit line LAST, after everything the hit set off, so "X's shield absorbs N", "X drinks
  the water part of the hit", "Indomitable Will holds them at 1 HP", the Revealed line, on-hit statuses (Serrated…), link
  echoes, Contract and Power Core all printed ABOVE their own hit. A multi-hit cast (Ninefold Scratch) stacked one shield
  line per hit above its one total line.
- Fix (battle.js, log order only, no rule changed): the hit line is written right after `target.hp -= finalDamage`, before
  the riders. The hit's own body riders (shield soak, element-part drink, Indomitable save) are filed with
  `_hitRiderAdd(riders, key, n, make)` and written by `_hitRiderFlush` right after the hit line (or the "blocks the hit."
  line when a shield soaks it all). A logSink keeps them on `sink.riders`, sums each kind over the cast and writes them
  after the one total line in `_multiHitLogFlush`. Lines that explain the hit before it (weak/resist, combo, Marked,
  "unmakes wards — gone before the blow", Walk the Plank's drown) stay before on purpose.
- Proof (VS CPU, WebGL2, live vs fixed): /mnt/project-files/playtest-mechanics-20261107/hit-first-log/.

## THE ZONE SPELLS COVER THEIR AREA + LAST AS WRITTEN — 2026-11-07 (zones playtest D-family)
mondo "Go ahead and start those fixes" on PLAYTEST_ZONES_TRAPS_20261107.md. Every zone / terrain spell whose area or duration
differed from its text, made to match the text (no new rules):
- **Dragon Breath 1 tile, not 3** (cast by a flyer): battle.js `lineBeamLine` — past the aimed body a DOWNWARD line carried on
  at its slope into the earth and the sight check stopped it at the aim. Past the aim it now levels out at the aimed height
  (`Math.max(slope, aimZ)`) and runs on flat; ground that rises above that still stops it. Up to the aim: unchanged. Every
  line reader (damage, `lineBeamPlan` preview, `lineSpellHeadingTo`, AI `lineBeamHits`) goes through `lineBeamLine`.
- **Hellmouth no lava** (beam above body height: aimed up at a flyer, or the first squares of a flying Demon's cast):
  `_applyLineDamage` `_markAirCell` — a line that leaves ground (`leaveTerrain`: Hellmouth, Chemtrails, Formic Acid;
  `lineZone`: Dragon Breath) marks EVERY square of its lane, wherever the beam runs over it. Who is hit, and the turrets /
  doors / objects it strikes, still follow THE 3D LINE. getLineForecast already painted the whole lane.
- **Plaguefield not permanent**: data.js `permanentTerrain: true`; battle.js terrainCreate THE PERMANENT GROUND — painted
  cells drop off the 3-round clock and `state.paintedFrom` = the flesh, so later changes on it come back to flesh.
- **Rampart over a river**: a field's water cell ('W' NO-DEFORM FLAG) refused the raise → walkable gap. applyTerrainDeform: a
  `mound` raise (Rampart only) heaps over a field's water; digs there stay refused. The terrainCreate deform records the
  timer's `d` by what the cell REALLY moved (a refused cell has nothing to put back).
- **Rampart leaves mountain ground behind** (+ a raised mountain/water cell never sank): map.js revertTerrainTimer now takes
  the clock's own raise off FIRST (`applyTerrainDeform(..., { undo: true })`, past the mountain / field guards — it is the
  cell's own change), then repaints the map's own terrain at the home height.
- **Rampart's end left debris** (D4 follow-up, Mount Shasta Arena match after PR #1030): the `undo` sink tore the wall's mountain
  blocks out like a blast, so spawnMaterialDrops scattered salvage on/around the three squares and dropped +1 stone at the feet
  of a unit there. applyTerrainDeform skips the drops on `undo`. Proof + probe: /mnt/project-files/playtest-mechanics-20261107/
  rampart-river-fix/ (before / main / fix results). Pyramid Protocol + Walls of Camelot across the same river: 3 pieces each,
  the river square covered, nothing painted under them; the pieces have no clock (they stand all match), so nothing is left over.
- Checked, working as written (the report read the terrain grid; the overflow is the derived liquid flow, map.js
  getLiquidFlowAt): Ooze Trail / Poison Swamp spread 1 square onto level ground; Walk the Plank / Call of the Deep runoff is
  the same spring halo. Bumper Crop's 16 rim seeds match its text ("every empty tile of the area's edge"). Quake sinks the
  caster's square 1 (center -1, edge 0); on a field's river it cannot.
- Proof (VS CPU, Mount Shasta Arena, WebGL2): /mnt/project-files/playtest-mechanics-20261107/zone-area-duration/.
## THE SPELL ZONES + THE WALK AROUND (2026-11-07, zones/traps playtest E1 + F1) — ai.js, battle.js
- E1 "the CPU never leaves a damaging zone": `aiHazardPenaltyAt` read ground and telegraphed blasts but never
  `state._activeZones`. New `spellZoneCost(g, unit, x, y)` (ai.js, beside groundHazardCost) is added to it, so every
  consumer (end-square danger ×2, the hazard flee, the safety move, the push/pull worth on an enemy) sees the zone:
  an enemy debuff zone = its round-end tick (forecastHitOnUnit with the tick's type/element/caster) + each status it
  lands priced by `ccDenialValue` (0 if already on / immune); an enemy heal zone = its enemyStatusEffects; Gravity Crush
  = the forced fall ×3 for an airborne flyer (either side's field). +150 when lethal. Weight `spellZoneCaution_v1`
  (battle.js AI_WEIGHT_DEFAULTS, value 1, prev 0; a key missing there reads as 0 — that is why it had to be added).
  Kill-switch `window.EW_AI_NO_SPELL_ZONES`. Read-only probes: `window._aiSpellZoneCost(unit,x,y)`,
  `window._aiRankCandidates(unit)` (ranked options with each one's end-square charge). AI stamp v4.34.
- Proof (VS CPU, Mount Shasta 10×10, by hand): War of the Worlds on Demon + Firefighter → Firefighter dashed out,
  Demon walked out (probe: zone cost 308, flee to 4,4 ranked first); Black Smoke on Demon → it walked to D7 and Life
  Sapped from outside. Files /mnt/project-files/cpu-zones-20261107/.
- F1 "the Hound stays still": processTurretVolleys' walker only took steps that cut the straight-line distance, so
  one body between it and the prey froze it (Hound 4,7 / Blob 4,8 / Martian 4,9), and the Elephant idled under a
  target on the Camelot wall. Now it floods the free squares it can reach (same blocked squares), picks the nearest
  prey it can strike from one of them (in reach + `turretHasShotAt`), and walks that road `move` squares. No prey
  strikeable from anywhere → the old walk toward the nearest, and "<summon> can't find a way to X." when it can't
  step. Applies to the abomination too (nearest unit by walk). Check: cpu-zones-20261107/summon_walk_check.js.

## THE PER-SPELL CAP + THE JUMP LANDING (zones/traps playtest 2026-11-07, A1-A3)
mondo: "Go ahead and start those fixes" (PLAYTEST_ZONES_TRAPS_20261107.md family A). Existing rules only.
- A1: battle.js `deployObject` counted ALL of the caster's placed objects against the NEW row's maxActivePerCaster, so a
  Spring Snare (cap 1) silently took the Gnome's Tesla Coil and Scrap Mine; a Cloning Machine took the Mad Scientist's
  Tesla Coil. The cap now counts only that row's own live objects (`o.spellId === spell.id`), like placeTrap (per
  trapType) and summonUnit (per spell) already did. The one a re-cast takes away is logged to its owner's seat only
  ("Gnome's older Spring Snare at C8 is taken down to make room."). All 8 deployObject rows share the path: Spring
  Snare, Scrap Mine, Tesla Coil, Jack-in-the-Box, Stuffed Double, Cloning Machine, Hologram, Federation Beacon.
  The plain doubles (Shed Skin / spawnDecoy, cap 3) count only spell-less decoys now, so they never take a Stuffed
  Double / Cloning Machine / Hologram.
- A3: `deployTurret` (and the real-time `_placeTurret`) counted every state.turrets entry of the caster, summons and
  zombies included: a 5G Tower (cap 1) took down the Deploy Turret. Now per spell, never a summon/zombie. The 5G
  Tower stores dmg 0 (was `turretDmg || 8`) and its log line names it and its M.DEF aura.
- ai.js reads the same per-spell caps (deployObject x2, deployTurret).
- A2: `doJump`'s landing (`_doPostJump`) never ran THE CHAIN, so a jump onto a bomb / hidden trap / Scrap Mine /
  Tesla Coil / snare (and onto lava, fire, a debuff zone, a vortex, a rune) did nothing. It now calls
  `resolveTileArrival(unit, { via: 'move' })` after the fall damage, exactly the end of a walk. Only the landing
  square; the arc's squares are untouched.
- Proof (online friendly, two seats, Mount Shasta 10x10): /mnt/project-files/playtest-mechanics-20261107/trap-cap-jump-fix/
  (ms2: Tesla + Cloning Machine both stand; g2: Gnome's three traps stand, a 2nd Spring Snare replaces the 1st with the
  line; kk5 = the GUEST's screen: King Kong jumps onto the Scrap Mine, −124 + Stagger; g6: Deploy Turret + 5G Tower both stand).
### THE HEIGHT PAID ONCE (2026-11-07, zones/traps playtest K + J)
- Bug: Stone Drop (a WEAK row) hit a Symbiote for 1113. The drop prices height as levels in its raw (`dmg + spell power +
  levels × dmgPerLevel`, levels counted from the flyer's own altitude + carryHeight), then applyDamageToUnit also gave the
  hit HIGH GROUND from that same altitude (`1 + DOWNHILL_DAMAGE_BONUS × Δ`, ×1.4 for a flyer parked 4 up). Height was paid
  twice. Every row that prices levels did the same: skyDrop, skyThrow (grab + throw), skySlam (+ its shockwave),
  leapStrike (+ its shockwave).
- Fix (battle.js, no data changed): those hits pass `noHeightBonus: true` (the HIGH GROUND multiplier and the defender's
  height soak are skipped; the levels stay). Cast and forecast both (the forecast plan's baseOpts for these kinds). Stagger
  ×1.5, the element ground ×1.25 and every other multiplier are untouched. The throw's collision bystander (flat
  collisionBonus, no levels in it) is unchanged.
- Measured in a real VS CPU match (Gargoyle, Mount Shasta): main, Stone Drop from +2 on Spy forecast = hit = 475; the same
  raw without the double height = 385. At +4 (the playtest's 8-level drop) the extra was ×1.4 on the whole hit.
- J (the camera "under the terrain" during Stone Drop): the playtest build predates PR #986 (the lens footprint), and its
  frame was taken 8 s after the drop KILLED the Symbiote, i.e. the death close-up. On current main Stone Drop's own shot
  and its kill close-up stayed above the board (6-, 9- and 10-level drops filmed, one a kill). The death close-up on
  Mount Shasta's slopes is its own thread ("Keep death close-up camera out of trees and hills").

## THE IMMUNE TARGET (2026-11-07, timing/counters playtest B1)
mondo: "start those fixes" — Counterspell / Brainwash / Executive Order listed the CPU Ghoul (Pure Negativity: immune to
every debuff and stat drop) with a green CONFIRM; the cast bounced and still spent MP + cooldown.
- battle.js `unitImmuneToStatus(u, id)`: a read-only copy of applyStatusPayload's immunity gates (passive immuneStatus,
  passive immuneKind, element immunity/absorb of a status that IS an element, Fermata statLock vs stageMod statuses, a boss
  vs control statuses). `unitImmuneToStage(u, n)`: immuneStatDown vs negative stages, statLock vs any.
- `spellIsStatusOnly(spell)`: kinds debuff / buff / aoe / barrage / possess whose whole effect is statuses and/or stat
  stages (no damage, heal, MP drain, pull, stolen spell, terrain…). `spellBouncesOffImmune(spell, u)`: every status and
  stage of such a cast bounces off u.
- `spellTargetUsableOn` returns false for that unit (airborne flyer + groundsFlyers still counts), so the drum, the menus'
  NO VALID TARGET, MOVE→CAST, novas (`_selfNovaSeenVictims`) and board clicks all skip it. doSpell refuses a single-target
  debuff/buff/possess cast on such a unit before any MP/AP/cooldown ("X is immune — Spell would do nothing.").
- Browser proof (VS CPU 2v2, Telepath + Politician vs Ghoul + Shaman): Brainwash and Executive Order read NO VALID TARGET
  with the Ghoul adjacent and in sight; Executive Order listed only the Shaman and stunned it. Shots:
  /mnt/project-files/immune-targets-20261107/. The CPU party was set before the match (Ghoul can't be picked for the CPU).

## THE ENEMY REMAINS (2026-11-07, timing playtest H6)
Cannibalize and Carrion Feast (kind `cannibalize`) eat only an ENEMY's remains: SPELL_KIND_META `cannibalize.enemyRemainsOnly`,
one gate `spellCorpseUsable(unit, spell, corpse)` (battle.js, next to `spellTargetsCorpses`) used by the target list, both
drums, castability, the forecast, the cast and the CPU pick (ai.js). Before, the list offered the caster's own ally's
gravestone; eating it healed nothing at full HP and pushed that ally's respawn back 2 rounds, and the CPU picked the
nearest remains of either side. Text of both spells + the REMAINS chip say enemy bones. Raise the Dead keeps both sides
(its text names an ally's gravestone; its zombie mauls friend or foe); Revive / Chooser of the Slain stay own-side only.
Proof: /mnt/project-files/playtest-mechanics-20261107/cannibalize-own-graves/.

## THE GRAVES GO (2026-12-25, mondo: "make sure gravestones and bone piles despawn after the unit respawns and is alive again")
Replaces THE GRAVES STAY (2026-11-07: a `state.graves` row kept the grave after a respawn; the whole list is gone). A grave IS
its dead unit: three-renderer.js draws the headstone (own) / bones (enemy) for `u.dead && !u._corpseConsumed`, so it goes the
moment the unit is alive again, by any way back (clock, revive, tomb, Return of the Dead), for the host and the guest alike.
Raise the Dead, Cannibalize and Carrion Feast read `corpseRemainsBodies()` (still-dead, uneaten bodies) / `corpseRemainsAt`,
so they work only while the unit is down; their texts say so. battle.js `clearRemainsOnRespawn(unit)` (map.js processRespawns,
`_tombRise`) resets `_corpseConsumed` and the corpse-only revive lock, so the NEXT death leaves fresh remains. Raise the Dead
still needs the grave's square empty.

## THE LIMB PILES (2026-12-25, mondo: "for the necromancer. only when he is in battle, units can leave behind limb piles or a corpse or something that he can use that dont despawn"; then "yes for cannibalize and carrion feast too, same concept")
While a unit of race `necromancer`, or one whose `spells` hold a `cannibalize` row (Cannibalize, Carrion Feast), is in `state.units` (either side, standing or down), every unit that falls (bosses aside) drops
a pile of limbs: map.js defeatUnit -> battle.js `leaveLimbPile` -> a `state.remains` row `{id, unitId, player, x, y, z}` (plain data,
rides the host snapshot; one a square, the newest; reset per match beside `state.turrets`). It stays through a respawn or a revive
and goes only when raised or eaten, or when the fresh body on that square is raised / eaten (`consumeCorpseRemains`). THE GRAVES GO still
holds for headstones and bones. `corpseRemainsFor(spell)` = the bodies still down, plus the piles, for every corpse cast.
Eating a pile delays no respawn (its unit is up). CPU: ai.js raiseDead + cannibalize (an ally still down is its last pick).
The look: three-renderer.js `_LIMB_PILES`, three heaps of the Halloween pack's body parts, joined to a draw or two a pile.

### EXECUTED MEANS KILLED (2026-11-07, timing playtest H10, mondo: "Executed means killed")
Take Aim (15%) and No Mercy (25%) judge their execute on the HP BEFORE the hit. The EXECUTED line used to print only from
the follow-up (`_applyExecuteRider`), i.e. only when the hit left the target standing, so a hit that killed an armed target
(almost every case) never said EXECUTED. Now battle.js `_logExecuted(target, spell, frac)` is the one EXECUTED line + float,
and it only prints for a unit that is down (`_unitIsDown`): an armed before-the-hit execute whose hit killed says
"💀 No Mercy: X was at 20% — EXECUTED!" (the pre-hit %); a hit that leaves it standing gets the follow-up, which says it
only when it really died (Protect / Indomitable Will / Talisman still save). state.js `_detonateDelayedSpellNow` does the
same for the marked Take Aim shot, and its "🎯 Take Aim lands on X!" header now reads BEFORE the hit/kill/EXECUTED lines.
`executeAfterHit` rows (Ammit Devours, Termination Protocol) judge the HP the hit LEFT, so a hit that kills on its own is a
plain kill there (unchanged); Walk the Plank (`executePct`) already printed on the kill (PR #1009). The gauge FINISHERS
("EXECUTIONS") are a separate system and print no EXECUTED line. No rule changed.
Proof (VS CPU Arena, browser): /mnt/project-files/playtest-mechanics-20261107/executed-means-killed/.

## THE EMPTY-TILE SUMMON (2026-11-07, zones/traps playtest B1 + D)
- A summon (summonUnit: Hawk, Wolf Pack, Elephant, Spirit Animal, Summon Creation, Whistle, The Gathering, Brood, Mitosis)
  is called onto an EMPTY tile, so no unit is ever its pick: `spellAimProblem` answers 'occupied' for a body's tile and
  `spellTargetUsableOn` refuses every unit for summonUnit. The target list, the MOVE→CAST / JUMP→CAST rows, the quick
  menus and the board click all read those, so Summon Creation no longer offers an enemy (it jumped toward the Symbiote,
  then said "pick an empty tile") and Wolf Pack / Brood / Whistle no longer list the caster's own team. Only CANCEL shows;
  the lit free tiles around the caster are the pick.
- `summonTileFree(x, y)` is the one free-tile test (doSpell's summonUnit branch and the menus' lit check): passable, no
  living body, not the Cube, no living summon / turret, no placed piece that blocks units (isDecoy / blocksMovement, the
  walkers' own rule). The lit check now walks the spell's lit tiles (it used its own disc and lit the spell whenever the
  cap was full, even with no free tile).
- Walking summons (and the raised abomination) step round placed pieces that block units: the Creation walked onto its
  own side's Stuffed Double and stood inside it.
- Bumper Crop on own pieces: the area hit already spared own summons, decoys and machines (OWN PIECES ARE SAFE, PR #987;
  the playtest ran on main before it). Its rim seeds (and any grown tree, `_treeCanGrowAt`) no longer land on a living
  summon / turret, a placed piece that blocks units, or a prism: "a seed lands on every EMPTY tile of the edge".
- Proof: 3 VS CPU matches in Chromium (Mad Scientist + Scarecrow): Summon Creation with King Arthur beside the caster and
  the Scarecrow next to him listed no unit; a click on King Arthur said "pick an empty tile", AP and MP kept; Bumper Crop
  over the Creation, Stuffed Double and Cloning Machine hit 3 enemies, left all three pieces whole and sowed 9 seeds, none
  on the Cloning Machine's rim tile; the Creation walked round the Stuffed Double. Shots: project files
  playtest-mechanics-20261107/summons-fix/.

## THE TIMING / COUNTER TEXTS MATCH THE GAME (2026-11-07, timing/counters playtest C1, F1-F6, G4, E1, H5, Last Kiss)
- Same rule as PR #997 / #1012: no ruling from mondo, so the TEXT now says what the code does (no rule changed).
- Delayed blasts hit ENEMIES ONLY (state.js `_detonateDelayedSpellNow`: `u.player !== ds.sourcePlayer`, no row sets
  `friendlyFire`): Spirit Bomb, Prophecy of Disaster, Nuclear Option, Orbital Strike, Extinction Event now say "every enemy
  inside" (was "everything inside"). Nuclear Option: "at the end of the next round" (delayTurns 2) and "every building in it
  is levelled" (`demolishesBuildings`). Crystal Ball / Star Decree / Cataclysm Decree / Fire for Effect: "At the end of the
  round" (was "After 1 turn"; delayTurns 1 lands at the end of the cast round, the log says "Detonates in 1 round").
- Counters (battle.js doAttack → `rollCounter`): only an ADJACENT BASIC ATTACK that lands from the front or side draws one;
  spells (Skull Crack, No Mercy, Thousand Cuts at range 1) and back-arc hits never do. Riposte, Iron Discipline, Warpath,
  Bulwark and the `counterChance` hook help text say so (was "when struck in melee").
- Full drains (`drainPct: 1`) heal through applyHealingToUnit, which stops at max HP: Last Kiss, Exsanguinate, Eaten Alive
  say "up to your full HP".
- Place Bomb: the blast is PHYSICAL (detonateBomb passes no damageType; blocked by DEF, while its power still comes from M ATK
  via spellPowerOf, so the row keeps no damageType and hud.js spellDamageKind reads kind `bomb` as physical), enemies only in the 3×3, each thrown back 1 tile
  (BOMB_KNOCK_TILES); goes off when an enemy steps on it, on DETONATE (1 AP, all your bombs), or on contact when thrown onto
  an enemy; 3 at a time, a 4th replaces the oldest.
- Overfit / Paradox: the replayed last blow is capped at 500 (calcSpellHitRiders `echoCap`). Deploy Turret: MEDIUM physical
  at the end of every round (turretDmg 110 is the raw roll before DEF / level scaling; real hits 87-340), max 2 per caster,
  a 3rd replaces the oldest; its row/bar chip reads physical too (spellDamageKind). Filibuster: 2 ROUNDS; Silence lands at the end of each round and on an enemy walking in (zone
  rules), not on the cast. Encore: "already acted this round".
- Guarding badge (STATUS_LIBRARY_DESCS.guarding): the DEF/M DEF stages last until the end of its next turn, but Guard's
  Overwatch shot and +15% counter are cleared at the round change (maybeAdvanceTurn) — the badge text says so.
- describeSpell (the editor AUTO-DESC): delayed / bomb / deployTurret / encore sentences say the same things, so a regenerate
  doesn't bring the old wording back.
- hud.js `_hrlgSpellBlades`: Revive / Chooser of the Slain grey "Already revived" (was "No target") when the only grave in
  reach belongs to a unit it already revived this match (`reviveLocked`).
- state.js: a delayed blast logs "💥 X detonates at H10!" FIRST, then each unit it hit (F1; the header used to print last).
- NOT changed (mondo's calls / other threads): Take Aim / No Mercy EXECUTED line (H10, pending), C1 friendly fire itself,
  height-gated melee spells reading "No target" (F7). Cannibalize (H6) and the immune-target lists (B1) are their own PRs.

## THE WALL LINE + THE EARTH-SIGN TILE (2026-11-07, Pyramid Protocol playtest follow-up)
- "One cast raised 4 blocks instead of 3": not a bug. The sky was Capricorn; the existing earth-sign rule
  (battle.js `_terrainSpellTileCount`, Taurus / Virgo / Capricorn) gives every terrainCreate cast +1 tile. The cast line
  now names it: "... (Capricorn: +1 piece)" / "(Capricorn: +1 tile)" (not on squareFlood rows, which ignore the count).
- "Converted to mountain while the ground stays grass": a monument row (Pyramid Protocol, Walls of Camelot) never paints
  the ground (its pieces stand on it), so its line is now ONE line "X uses Pyramid Protocol! N pieces of wall rise."
  (the old "Converted N tiles to mountain/castle wall" + "🪨 N pieces of wall stand where the ground was" pair is gone).
  Rampart really paints mountain, so it keeps "Converted N tiles to mountain".
- Proof (real browser VS CPU, before = live R2, after = local battle.js): /mnt/project-files/playtest-mechanics-20261107/pyramid-count-log-fix/.
## THE TWO-PICK SPELLS NEVER DEAD-END (2026-11-07, timing/counters playtest A1 / A2 / H1 / H2) — battle.js, hud.js, ui.js
- THE PARTNER RULE: a two-click cast (`link`: Soul Bind, Voodoo; `transfer`: Sacrifice) offers a FIRST pick only when a
  second pick would be taken with it — `_twoClickHasPartner(caster, spell, first)` holds the pick and asks
  `spellCastableOnUnit` of every unit of the second team (pairRange from the first, the caster's own aim gates). Used by
  `_getSpellValidTargets` (the list), `findSpellApproachTile` (a MOVE→CAST walks only to a tile where the second pick is in
  reach too: Voodoo's ally is judged from where the caster ends up), `hasSpellTargetInRange` (the row greys "No target"
  instead of opening a list that dead-ends) and doSpell's first-pick gate (a board click logs "no ally / other enemy in
  reach to pair with X").
- Sacrifice's second pick lists only a hurt ally (`spellTargetUsableOn`, transfer with a pick held) — the cast already
  refused a full-HP receiver ("is already at full HP"); all allies full = the row reads No target.
- THE HELD PICK AFTER THE STEP: a MOVE→CAST whose cast is only a FIRST pick (Voodoo/Soul Bind/Sacrifice, Horn Toss's victim,
  Teleport's unit) used to land in the ROOT menu (finishMoveAt resets it), so the second step never showed.
  `_rearmHeldFirstPick` (battle.js, called from `_moveThenCast` and hud.js's quick-menu executor) reopens the second step.
- Backing out of the spell (Esc / BACK / CANCEL → ui.js `_dropHeldSpellPick`) now drops `state._spellPick1` too: nothing
  was spent, and a held pick made a re-armed Voodoo skip straight to its ally list.
- Proof (3 VS CPU matches, positions staged with `_ewShotRecApi.place`): /mnt/project-files/playtest-mechanics-20261107/two-pick-dead-ends/.

## THE BADGE ENDS WITH ITS EFFECT (2026-11-07, timing/counters playtest E1 + H3, badge audit)
- GUARD: ui.js doGuard puts `guarding` (+2 DEF / M DEF stages, the GRD badge) on the unit with `_guardCounterBonus` (+15%
  counter) and `_overwatchArmed`. Guard is taken on the unit's own turn, so ONE ROUND = ONE TURN keeps `guarding` to the end
  of the NEXT round, but both round-start resets (battle.js) wiped the counter bonus and the overwatch at that round's first
  second: a late Guard got no overwatch while its badge said it was guarding. Now the resets keep both while `guarding` is
  up, STATUS_DEFS.guarding onRemove clears them when it comes off (round tick, dispel, switch-out), and getCounterChance
  only adds the bonus while guarding. The overwatch is still one shot per stance (checkOverwatchTriggers disarms it).
- TIED STATUSES (battle.js endStatusesTiedToUnit, called from map.js defeatUnit at the killing blow): Provoked
  (`_tauntCasterId`), Contract (`_contractCasterId`), Voodoo (`_voodooAllyId`) and Soul-Bound (`_boundToId`) come off the
  moment the unit they work through goes down (log: "X's Provoked ends — Y is down."). The decoy's Provoked already ended
  with the decoy (spell audit F4). Soul-Bound is one chain: clearStatus on one end ends the other (`_bindClosePartner`), and
  the cast gives both ends the shorter count (H3: they read 3/2 vs 2/1).
- CLEANSES: Panacea (ui.js usePanacea, ai.js CPU panacea), the real-time cleanse (_cleanseUnit) and the Gun Door's lane
  cleanse deleted debuff keys raw, so onRemove never ran: the badge went but a Possessed body stayed in enemy hands, a
  Soul Bind partner kept echoing, a rope stayed tied. They call clearStatus now and only count live debuffs.
- Audited and already right: Marked (cleared by its hit), Protect (spent per block), Indomitable, Invisible (breaks),
  Possessed (_possessLeft releases through clearStatus), Stagger, Chivalry CHV (derived from a living knight), stat stage
  chips (derived from the ledger), terrain / weather / MOV / KEY / streak chips (derived live).
- Left as is (badge and effect agree): Guard's Recovering (guardRegen) badge also lasts to the end of the next round (seen
  in the proof log); by code read its onRoundEnd recovery runs at each round end it is up, while the Guard log line says
  "extra recovery this round" — a text question for mondo, not changed here.

## ONE CHAIN, ONE COUNT (2026-11-07, timing/counters playtest H3 follow-up)
- H3 ("Antihero 3 then 2, linked Politician 2 then 1") was seen on b3ab112, before THE FULL ROUND (PR #981). On main after
  PR #1031 a real VS-CPU match (Soul Bind on one enemy that had acted + one that had not) read 3/3, 2/2, 1/1, 1/1 and both
  ends broke together in round 4 after the caster's turn.
- Still live: Shadow Realm. The caster's end lands on the caster's own turn (fresh, skips one round-end tick) while a
  target that had not acted yet ticks at once, so the caster read 2 while the target read 1, and both left at the target's
  1 (_realmClosePartner). battle.js `syncPairStatusCount(a, b, key)` gives both ends the SHORTER end's count, fresh mark and
  hold (`_pairStatusEnd`); Soul Bind's #1031 sync now uses it too (it missed the fresh mark, which matters wherever holds are
  off). When a pair ends does not change, only that both badges say it.
- Voodoo (only the doll wears it) and Tether Line / Roped (only the target wears it) have one badge each: no pair to drift.

## THE ONE MOVE + THE GLIDE KEEPS GOING + THE REFIT ONLY WIDENS (2026-11-07, token 20261107-onemove-01-cors)
mondo: "weird quick little zoom ins and zoom outs before an attack like the camera is fighting itself". Recorded per frame
in a real VS CPU match (Mount Shasta Arena 10×10, every camera.moveTo/snap call with its stack + the lens each frame).
Three causes, all battle.js, camera-only (no rules):
- **THE ONE MOVE** (`_actWalkHold` / `_actWalkLive` / `_actWalkEnd`, called from `_moveThenAttack` + `_moveThenCast`):
  a MOVE→ATK / JUMP→ATK / MOVE→CAST confirm from the target two-shot used to play three moves in ~1 s: the walk's follow
  (`focusOnTiles` / `animateBoardCameraPath`) left the menu shot for the tactical view (pitch 60→40, yaw swung ~30° back to
  the resting yaw, zoom to home), then the strike swung straight back into a two-shot / the action shot. Now a basic
  attack glides ONCE during the walk to the two-shot of the attacker on its LANDING tile + target (`_menuTargetShot` with a
  clone at approach.x/y/z — same key, so the attack hold only pushes in); a cast (`still`) holds the confirmed two-shot
  through the walk and the spell camera is the one move. The walk follows stay out while the hold is live (6 s cap,
  cleared at the strike / bail). Dash approaches (`_viaSpell`) untouched. Kill switch `EW_NO_ONE_MOVE`.
- **THE GLIDE KEEPS GOING** (`camera._glideRetarget`, called from moveTo): a pick's framing is solved 2-3× in its first
  half second (setTool, then THE CLEAR FRAME as the panel slides in). A move that only refines the running one (pitch +
  yaw within 8°) now bends that glide on its own clock (new from-values that keep the curve on the camera now) instead
  of restarting from rest; later in a glide it restarts with easeOut (no stall). Kill switch `EW_NO_GLIDE_RETARGET`.
- **THE REFIT ONLY WIDENS** (`_refitZoom`, `REFIT_ZOOM_IN` 1.2): THE CLEAR FRAME / HEAD ROOM refits of the same pair (and
  the range-fit refits) keep the zoom unless they must widen or close in by 20%+ (a Healing Potion pick went 1.40 → 1.63
  → 1.50: out, in, out). The slide clear of the menus still applies. Kill switch `EW_NO_REFIT_WIDEN_ONLY`.
Audited after the fix in the browser: MOVE→ATK ×2, in-range basic attack, in-range OTS spell, aimed line spell, MOVE→CAST
(cine on), potion, combo (Combined Arms). JUMP→ATK was recorded before (out-and-back) and runs the same code path
(animateBoardCameraPath held) but no jump came up after the fix. NOT touched: turn-start framing (another thread), the
action shot's own beats (the face beat's yaw swing, the push-in + ease-out mondo asked for). Online: viewer-local; the
guest runs `_moveThenAttack` locally too (its doMove/doAttack emit), so its own walk-then-act gets the hold.
Proof sheet: /mnt/project-files/camera-one-move/camera_before_after.png.
## THE TURN FRAME (2026-11-07, mondo on Mount Shasta Arena) — battle.js, state.js, online.js, three-camera.js, three-renderer.js
mondo (his Antihero's turn, round 6): "my unit isnt even centered, they are all the way near the top of the screen, and i cant
see anything bc grass is completely covering the screen ... Low and near to the ground". Reproduced on Mount Shasta Arena
(VS CPU): a plain turn start frames fine; a HAND ZOOM (the wheel / a trackpad goes to 10×, and every turn start honours an
engaged hand zoom) put the lens 1-1.6 squares from the focal, ~0.7-1 square over the grass at the resting angle (tilt 62 after
an orbit), the body cut off at the top. Also: a turn that began while the player held an orbit (right-drag) deferred its pan,
and the deferred pan kept the hand angle (up to 170, the sky) and the hand zoom.
- battle.js `getTurnFrameZoomCap(unit)` / `capTurnFrameZoom(unit, zoom)` / `turnFrameTooClose(unit)`: every turn-start frame
  (selectUnit's `_turnStartCamera`, the CPU / remote / SIMUL plan activations, online.js guest follow + own-turn pre-select, the
  replay follow) zooms at most so the lens stays TURN_FRAME_MIN_DIST (3) squares from the focal and the drawn body fills at most
  TURN_FRAME_FIT_V (0.6) of the half-frame. A capped hand zoom is written back to state.userZoomScale (the next wheel step goes on
  from the screen). Hand zooming while looking around is untouched. 10× → 3.44× on a 3.5 m square board.
- `window._ewTurnStartCamera(unit)`: the deferred pan (state.js drag / edge-pan / touch release, `_consumeDeferredTurnPan`) gives
  the same frame as the activation pan (resting angle ≤ REST_TILT_MAX, capped zoom).
- THE ROOM'S GROUND: three-renderer `ThreeRenderer.roomGroundAt(wx, wz)` = the battle room's drawn ground (terrain field + outer
  ground, kept from `_hqBuildRoomInBattle`); three-camera `_solidGroundYWorld` reads it past the board's edge (the grid stretches
  the edge square there), so a lens behind the near row never sits in a hillside. Tall scenery (`tallSceneryTopAt`) now counts
  props up to TALL_OFF_TILES (4) squares off the board too.
- Proof: /mnt/project-files/turn-start-camera/ (hand zoom before/after, turn start during an orbit). Scan of all 576
  square × angle turn frames on the arena at the cap: lens ≥ 1.15 squares over the drawn ground. Tune TURN_FRAME_MIN_DIST if he
  wants the turn start closer / farther.

### THE TURN OPENS ON ITS UNIT (2026-12-27) — battle.js `_turnGlide` / `_turnLeadCamera`, online.js guest follow
A playtest list (mondo 12-27): The Hollow began its turn off the screen, the camera caught up after. The turn glide was 750-850 ms
ease-in-out and began only after the banner's delay; a CPU unit could act first. Now: a unit whose body is off the screen gets a
short glide that starts fast (`TURN_LEAD_MS` 460, ease-out); a unit already in view keeps the soft one. Your own unit's glide
starts WITH its banner (`_turnStartCamera` then sees it is already on the way and does not start a second one), and an off-screen
CPU unit waits for the lens (`glide + 140 ms`) before it acts. Still a glide, never a cut; his zoom is not touched; fog gates as before.
Measured on Giza, 30 turns: started off screen 9 -> 3, median 396 -> 99 ms until seen, worst 759 -> 165 ms, none acted unseen. Training
Room, 19 turns: 7 off, worst 528 ms (The Hollow, up a level), none acted unseen.
Probe: `TURNS=30 node playtest_shots.js` (PLAYTEST_NOTES.md "THE SHOT CHECK"). Kill switch `window.EW_NO_TURN_LEAD = true`.
## THE LAB AFTER THE STATUS + ELEMENT FIXES (2026-11-08, mondo: "After the status effect and element fixes you did, can you make sure the balance lab is still up to date and gives useful/relevant data")
Audit: the lab plays the REAL engine (AI vs AI through doSpell / applyDamageToUnit / applyStatusPayload / the round-end
ticks), so the 11-06/11-07 rules (full-round statuses, Frozen not Stun, one Wet, water puts out fire, kills land nothing,
R1-R16, immune units skipped, badge = effect, graves survive respawn) all ran in it already; nothing in the lab copies a rule.
What was stale was the TELEMETRY around it (battle.js BALANCE LAB section):
- THE RULES STAMP (`BAL_FX_RULES`, `_balFxRulesCheck` in ensureBalanceStats): the Status / Elements / Effects tables recorded
  before 11-08 measured the old rules (flash-freeze counted as Stun, a separate Soaked row, DoTs ticking once more, statuses
  on killed units). On the first load those three tables move whole to `stats.fxBefore` (in the JSON export, old `soaked`
  folded into `wet`; nothing deleted) and start over. Races / spells / casts / builds / match log / spread untouched (they
  already split by build token). Subtitle on those tabs says how many older matches sit in fxBefore.
- WET FROM WATER WAS NEVER COUNTED: `_soakUnit` sets the status directly (not applyStatusPayload), so water hits / rain /
  wading never showed as Wet landings. Now a fresh soak files a Wet landing (credited to the water hit's caster).
- New status columns: `env` (landed by the board / weather, no unit), `fresh` (landed on a unit that did not have it),
  `rounds` (round ends it was still on, `_balStatusUptimeTick` at the top of _tickAllStatusDurations), `turnsLost` (state.js getNextBlitzUnit skip -> `window._balTurnSkipped`), `cleansed`
  (taken off by a reaction). Row shows `rd` = rounds / fresh (a kill or cleanse ends it early) and `t` = turns it took. Export: envApplied, freshApplied, roundsWorn,
  roundsPerApply, turnsLost, cleansedByReaction; CSV has the columns.
- THE REACTIONS: `_balReactUse(key, src, tgt, cleared, amt, dmg)` files `effectUse['react_<key>']` (Effects tab, filter
  "react"): douse, douseCorroded, washGoo, shortOverclock, chemicalFire, dried, flashFreeze, thaw, meltFrost, gooBurns,
  cauterise, sonicThaw (with its damage), terrainFreeze, douseTile, lavaStone, iceShatter, iceMelt, lightningWater,
  lightningMetal, wetConducts, forestFire, frostDouseTile, oilFire, bogBurns, crystalShatter, stormConducts, earthSmother,
  natureRegrow, windFans, bleedDrips. Board / weather ones have no unit (count only). Export: `analysis.reactions`
  (fired, perMatch, games, wr) + `analysis.reactionsNeverFired`. _douseBurnOnUnit / _washGooOffUnit / _waterShortsOverclock / _thawFrozenUnit take an
  optional source unit; _soakUnit opts.src.
- ai.js: the status value table still keyed the old id `soaked` (matched nothing after the rename) -> `wet`; EW_AI_VERSION v4.35.

## THE BUILD SPLIT, THE CC TURNS, THE COMBO CREDIT (2026-11-08, mondo picked options 1, 2, 3: "i like 1, 2, and 3")
battle.js BALANCE LAB section; telemetry only, no rule changed.
- THE BUILD SPLIT: Status / Elements / Effects / Combos keep their all-builds totals plus a copy per ?v= build token in
  `stats.fxByBuild[token]` (last 20 builds). `_balFxBuildDelta` (end of _balFoldFxMatch) adds the change since the last
  match (`_balFxSnap`, taken in ensureBalanceStats after load / reset / the rules stamp). Build picker on those tabs
  (`_balFxView`). Export: `analysis.fxByBuild[token]` = statuses / elements / effects / combos / reactions.
- THE CC TURNS: state.js turn skip -> `_balTurnSkipped` also counts the unit's ledger `c.cc`; raceDetail gets ccGames,
  ccTurns, ccTurnsLost (own counters, older rows carry none). Races tab row shows `cc` = share of its turns sat out; export
  race detail ccTurnsLostPerGame / ccLossRate.
- THE COMBO CREDIT: `_balSetter` notes who put each status on each unit this match (`_balFx.$set`, lab-only, never on the
  unit; 'board' for a fresh landing with no unit). `_balComboPay(id, finisher, target, dmg)` = a pay-off: every
  bonusVsStatus hit (per matched status), lightning on Wet (soakedShock / shortCircuit), frost flash-freezing Wet, sonic
  breaking Frozen. Filed in `stats.comboUse[status]` as team / self / board / other + damage + kills (kills via the hit
  record). Teammate combos also count per race (comboSetups, comboFinishes; Races tab hover, export race detail). New
  Combos tab; export `analysis.combos`; CSV `combo` rows.

## THE BOG POISONS (2026-11-08, mondo: "of course poison bog should give poison")
- data.js TERRAIN_RULES `poison` + `poison_bog` (both labelled Poison Bog): ending a turn in the bog gives the real POISON
  status for 2 rounds (`turnStatus: { id: 'poison', duration: 2 }`, endTurn returns a `status` result → map.js
  applyTerrainTurnEffects → applyStatusPayload) in place of the flat 12 HP hit. Flyers and poison-proof bodies
  (unitIsPoisonTerrainImmune) are spared as before. The tick is the round start (state.js beginBlitzRound →
  applyTerrainTurnEffects), so a unit that ends its turn in the bog is Poisoned when the next round begins. One log line:
  the result carries no `text`, applyStatusPayload writes "Poison Bog: X is POISONED" (a text made it two lines).
  Proved in a real match: Bigfoot ended his turn in the bog, round 2 began with poison 2 on him.
- The other ground ticks read their numbers off the row too (no number changed): deep_water turnStatus drowning 3 (grows),
  lava burn 3 (grows), swamp goo 2, plague_flesh poison 2, healing_spring turnHealPct 0.15, crystal turnMpPct 0.15. The
  tile info panel (battle.js tileEffectsAt) shows them from the same fields.
- battle.js predictMoveHazardDamage lost the bog's flat −12; the move ghost wears the ground's statuses instead
  (`predictTerrainStatusesAt`: the row's tick, Wet water, ground fire's Burn). ai.js hazard cost prices the bog like Plague
  Flesh (the poison rounds it adds × the 32 tick).
## THE BALANCE LOOP (2026-11-08, mondo: "run the balance lab, make some buffs/nerfs to the weakest/strongest champs ... then run the balance lab again ... keep going until ... your buffs/nerfs didnt do anything. If you overcorrect then try to split the difference")
Headless Balance Lab (/mnt/project-files/balance/weak-races-harness/lab4.js, real engine, Arena, map rotate, EVEN GAMES draft, 3 workers),
analysis + plan + apply scripts and the pass log in /mnt/project-files/balance-loop-20261108/. One PR per pass; stats only (no spell removed, no
excludes, no SPD/move changes). Size: the lab gap shrunk by the run's signal share (tau^2/(tau^2+noise^2)), at 6.5 pts per 100 POWER, min 40 (pass 1; measured 17.3 from pass 2 on, min 15),
spread over HP + the pool's damage stat (both when the pool mixes), each stat capped at ±25 %, the rest to DEF/M.DEF. Row comments "LOOP PASS n".
- PASS 1 (baseline 1,636 matches on main 7507e24, 105 games a race, noise 4.4 pts, true spread 4.3, shrink 0.49): up eagleman HP 880→1100, ATK 135→169, M.ATK 60→75, DEF 82→103, M.DEF 70→88 (35.2/35.8%); black goo HP 820→1030, ATK 75→94, M.ATK 75→94, DEF 90→113, M.DEF 110→138 (35.2/36.7%); halfdemon HP 600→750, ATK 112→140, M.ATK 76→95, DEF 67→84, M.DEF 115→144 (35.9/36.2%); men in black HP 680→850, ATK 50→63, M.ATK 145→181, DEF 66→83, M.DEF 142→178 (38.1/36.3%); antihero HP 960→1190, ATK 189→236 (38.1/39.7%); demon princess HP 600→750, ATK 52→65, M.ATK 105→131, DEF 55→69, M.DEF 169→197 (38.5/40.3%); annunaki HP 1060→1280, ATK 85→106, M.ATK 89→111 (39/40.4%); crystal guardian HP 870→1050, ATK 95→119, M.ATK 96→120 (40/41.3%); dinosaur HP 920→1130, ATK 105→131 (41.9/40.1%); superhero HP 1100→1230, ATK 160→188, M.ATK 125→156 (41.3/41.5%); jellyfish HP 1080→1260, M.ATK 143→179 (42.5/41%); catgirl HP 930→1090, ATK 160→200 (42.3/41.2%).
  Down kraken HP 1000→830, M.ATK 130→98 (59/56.8%); luchador HP 1565→1385, ATK 125→94 (60/56.9%); giant HP 1250→1070, ATK 135→101 (58.1/59.1%); gnome HP 1650→1440, ATK 168→126 (60/60.3%); golem HP 1250→1030, ATK 175→131 (60.6/60.7%); deep sea fish HP 1130→930, ATK 185→150, M.ATK 90→68 (60.6/60.8%); loch ness monster HP 1480→1270, ATK 166→130, M.ATK 75→56 (61.5/60.3%); tree person HP 1420→1200, ATK 161→125, M.ATK 62→47 (60/62%); overlord HP 1150→910, ATK 95→71, M.ATK 91→68 (60.4/62.3%); atlantean HP 1150→860, M.ATK 100→75 (61.2/61.7%); skeleton HP 850→640, ATK 61→46, DEF 85→64, M.DEF 110→83 (62.5/61.9%); swamp monster HP 1450→1170, ATK 134→101, M.ATK 70→53 (61.5/64%).
- PASS 1 RESULT (1,684 matches on token loop1-02): pass 1 landed ~17 pts per 100 POWER (buffs 16.7, nerfs 17.9), 2.7x the 6.5 assumed, so most of the 24 overshot (demon princess 39→69 %, deep sea fish 61→38 %, atlantean 61→40 %). MAD from 50 5.01→5.18. Unchanged races read again r .16 (the lab is noisy race by race). K is now 17.3, min 15 POWER.
- PASS 2 (token 20261108-loop2-01-cors): SPLIT THE DIFFERENCE on the 14 overshoots, along each race's own line (old est → now; current = .75 observed + .25 predicted), keeping 24-56 % of the pass-1 change: halfdemon HP 750→680, ATK 140→128, M.ATK 95→87, DEF 84→77, M.DEF 144→131 (53.7%); antihero HP 1190→1050, ATK 236→208 (57.4%); demon princess HP 750→640, ATK 65→55, M.ATK 131→111, DEF 69→58, M.DEF 197→176 (69.4%); superhero HP 1230→1140, ATK 188→169, M.ATK 156→135 (59.4%); jellyfish HP 1260→1170, M.ATK 179→162 (52.8%); catgirl HP 1090→980, ATK 200→171 (59.3%); kraken HP 830→930, M.ATK 98→118 (43.5%); luchador HP 1385→1510, ATK 94→115 (39.3%); giant HP 1070→1190, ATK 101→123 (41.1%); gnome HP 1440→1550, ATK 126→148 (44.9%); golem HP 1030→1160, ATK 131→157 (43%); deep sea fish HP 930→1070, ATK 150→174, M.ATK 68→83 (38.5%); atlantean HP 860→1050, M.ATK 75→91 (40.7%); skeleton HP 640→740, ATK 46→53, DEF 64→74, M.DEF 83→96 (46.3%).
  Held (landed within ~2.5 pts of 50): eagleman, black goo, men in black, crystal guardian, dinosaur, tree person, overlord, swamp monster. Pushed further (pass 1 barely moved them): annunaki, loch ness monster.
  New, from the 2 labs pooled (212 games a race, shrink .51): up spy HP 733→773, ATK 131→149 (46.4% est); priest HP 860→900, M.ATK 200→219 (46.7% est); cowboy HP 770→810, ATK 77→93 (46.7% est); mothman HP 800→840, M.ATK 160→179 (46.7% est); werewolf HP 1310→1340, ATK 37→46 (47% est); undead HP 730→760, ATK 88→96, M.ATK 30→38 (47% est); angel HP 710→740, M.ATK 166→183 (47% est); shaman HP 1000→1030, M.ATK 200→217 (47.1% est); police officer HP 790→820, ATK 79→93 (47.1% est); chess piece HP 1600→1630, ATK 200→214 (47.2% est); bligblog HP 1250→1280, ATK 46→53, M.ATK 200→208 (47.3% est); astronaut HP 1450→1480, M.ATK 180→188 (47.4% est); voidweaver HP 850→880, ATK 163→169, M.ATK 112→120 (47.4% est); krampus HP 1120→1150, ATK 130→136, M.ATK 88→96 (47.4% est); annunaki HP 1280→1330, ATK 106→117, M.ATK 111→124 (45.3% est). Down fortune teller HP 1270→1240, M.ATK 200→185 (52.6% est); mime HP 1180→1150, ATK 180→167 (52.7% est); barbarella HP 1250→1220, ATK 152→145, M.ATK 80→72 (52.8% est); cyborg HP 1230→1200, ATK 96→89, M.ATK 110→102 (52.9% est); juggernaut HP 1280→1250, ATK 107→92 (52.9% est); ice queen HP 770→730, M.ATK 165→156 (53.1% est); flesheater HP 1130→1090, ATK 125→116, M.ATK 30→23 (53.4% est); firefighter HP 1300→1260, ATK 86→77, M.ATK 90→80 (53.4% est); necromancer HP 620→580, ATK 34→26, M.ATK 185→175 (53.5% est); ghoul HP 820→780, ATK 108→99, M.ATK 33→25 (53.7% est); jack o lantern HP 1310→1270, M.ATK 195→173 (53.9% est); chef HP 1190→1140, ATK 95→84, M.ATK 126→114 (54.2% est); mad scientist HP 640→580, M.ATK 176→147 (55% est); dragon HP 1020→940, ATK 137→120, M.ATK 90→71 (56.7% est); loch ness monster HP 1270→1220, ATK 130→119, M.ATK 56→43 (55% est).
- PASS 2 RESULT (1,722 matches on token loop2-01): spread down, sd 6.5→5.7, MAD from 50 5.18→4.56 (the noise floor at 110 games is ~3.8); true spread ~3.1 pts (baseline 4.3). Predictions missed by 5.0 pts on average = the binomial noise, so the sizing works. Biggest single-run swings (dragon 74→54, voidweaver 38→57, fortune teller 54→36) are mostly the noise of one 110-game read.
- PASS 3 (token 20261108-loop3-01-cors): each race read over the labs since its stats last changed, shrunk by tau 3.1, changed at 2+ pts off 50 (min 12 POWER). Split the difference again (moved back toward the pass-1 stats): superhero HP 1140→1160, ATK 169→174, M.ATK 135→140; kraken HP 930→900, M.ATK 118→112; luchador HP 1510→1480, ATK 115→111; gnome HP 1550→1520, ATK 148→142; priest HP 900→880, M.ATK 219→211; voidweaver HP 880→870, ATK 169→166, M.ATK 120→116; fortune teller HP 1240→1260, M.ATK 185→194. Up valkraye HP 1100→1140, ATK 107→116, M.ATK 47→57 (46.5%); goblin HP 990→1030, ATK 140→148, M.ATK 68→77 (46.8%); occulus HP 1110→1150, M.ATK 175→193 (46.9%); machine elves HP 1020→1050, ATK 41→47, M.ATK 176→183 (47.6%); reptilian HP 1050→1080, ATK 166→172, M.ATK 94→101 (47.6%); orb of light HP 450→480, M.ATK 177→190 (47.7%); minotaur HP 1150→1170, ATK 96→107 (47.9%); spy HP 773→793, ATK 149→159 (47.9%); undead HP 760→790, ATK 96→102, M.ATK 38→45 (47.6%); police officer HP 820→860, ATK 93→110 (46.5%); chess piece HP 1630→1670, ATK 214→230 (46.9%). Down quarterback HP 1080→1060, ATK 130→120 (52%); seraphim HP 850→830, M.ATK 182→170 (52.1%); bee queen HP 1220→1200, ATK 123→118, M.ATK 140→134 (52.1%); wizard HP 510→480, M.ATK 200→185 (52.6%); antperson HP 1680→1650, ATK 145→138, M.ATK 120→112 (52.7%); swordfighter HP 1210→1180, ATK 125→111 (52.8%); fallen angel HP 770→740, M.ATK 175→158 (53%); mime HP 1150→1100, ATK 167→145 (54.5%); ghoul HP 780→750, ATK 99→92, M.ATK 25→19 (52.7%).
- PASS 3 RESULT (1,695 matches on token loop3-01): sd 5.7→5.5, MAD from 50 4.56→4.43, true spread ~2.7 pts. Pass-3 races landed within 3.6 pts of the prediction on average (less than the 4.8 noise), 16.3 pts per 100 POWER. The gains are now small: the loop is near the noise floor.
- PASS 4 (token 20261108-loop4-01-cors), same method as pass 3 over 4 labs: split the difference eagleman HP 1100→1040, ATK 169→160, M.ATK 75→71, DEF 103→97, M.DEF 88→83; atlantean HP 1050→1010, M.ATK 91→88; bligblog HP 1280→1270, ATK 53→50, M.ATK 208→204; seraphim HP 830→840, M.ATK 170→176. Up time cop HP 720→760, ATK 84→93, M.ATK 23→29 (46.5%); telepath HP 620→650, M.ATK 179→195 (47.3%); cult leader HP 1050→1070, M.ATK 200→212 (47.9%); succubus HP 600→620, ATK 60→65, M.ATK 115→121 (47.9%); honda civic HP 840→860, ATK 104→114 (47.9%); cowboy HP 810→840, ATK 93→107 (47.2%); astronaut HP 1480→1520, M.ATK 188→199 (46.4%); valkraye HP 1140→1180, ATK 116→124, M.ATK 57→67 (46.8%); black goo HP 1030→1060, ATK 94→100, M.ATK 94→101 (47.6%). Down marksman HP 422→392, ATK 156→144 (52.4%); king arthur HP 1150→1120, ATK 120→108 (52.4%); clown HP 1450→1420, ATK 200→194, M.ATK 85→78 (52.5%); robot HP 1654→1624, ATK 102→95 (52.9%); barbarella HP 1220→1180, ATK 145→137, M.ATK 72→63 (53.2%); dragon HP 940→910, ATK 120→114, M.ATK 71→64 (52.5%).
- PASS 4 RESULT (1,681 matches on token loop4-01): sd 5.5→5.2, MAD from 50 4.43→4.18, true spread ~2.0 pts (baseline 4.3). The 19 pass-4 races did not move measurably (0.02 pts per POWER, 3.8-pt misses = noise): the changes are now below what a 3-hour, 1,700-match lab can read, so THE LOOP STOPS HERE.
- PASS 5 (token 20261108-loop5-01-cors), the one overshoot left: minotaur HP 1170→1160, ATK 107→99 (pass 3 raised it, it then read 55 % and 66 % over 216 games): split the difference back toward HP 1150 / ATK 96. Not re-measured.
- END STATE: of the 23 changed races that started 8+ pts off 50, average distance 10.8 → 1.8 pts (each read since its last change). Races 8+ pts off: 24 → 2 (pooled read). Full table: /mnt/project-files/balance-loop-20261108/FINAL_TABLE.md. Every row comment in RACE_BASE_STATS says "LOOP PASS n".

## THE BELL CURVE — race letter grades by rank (2026-11-08, mondo "more like a bell curve" → "go ahead", token 20261108-grades-01-cors)
- Proposal + per-race table: /mnt/project-files/race-grades-20261108/GRADES_PROPOSAL.md. Finding: the 10-06 cuts were already even
  steps (roster min..max / 5) and the balance loop flipped only 59/670 letters, but even steps made S = 9 % of the roster on HP,
  28 % on M ATK and half the roster on CRT (56 races at exactly 26 %).
- data.js STAT_GRADE_BANDS now = rank in the 134 playable races, 10/20/40/20/10 (S/A/B/C/F): hp 1500/1180/880/678, mp 225/200/115/90,
  atk 160/122/65/23, int 195/159/60/20, def 170/130/79/42, mdef 181/146/68/33, crt 30/26/19/13. Each cut = the race value whose
  share at-or-above comes closest to the target, so ties share a letter (CRT 26 % = A, only the 30 % race is S). Fixed numbers, not
  live: re-cut after a balance pass with the race editor GRADES tab > BELL CURVE (ui.js `bandBell`, beside SPREAD EVENLY).
- SPD + VISION cuts KEPT: SPD letters are the move tiles (MOVE_SPD_RULE.follow) and VISION is one letter per tile, so moving them is a rule change.
- THE RING: statGradePct fills by mid-rank in the roster (top race full, median half) instead of val/100 (full on every 100+ stat). SPD + VISION keep a straight ruler so ring and letter agree (VISION 2..6 = 20..100 %, SPD val/163); on-screen check 11-09 caught VISION 3 "C" drawn 56 % full (PR follow-up, token 20261109-grades-02-cors).
  Cache `_STAT_GRADE_RANK`, dropped by statGradeRankReset() in statHelpRefreshGrades + the race-mods restoreAll. The HUD stat bars read the same pct.
- STAT_HELP band text updated (HP/MP now "Grades (rank in the roster): ..."; the refresh regex follows). Display only, no formula reads a letter.
- ON-SCREEN CHECK 11-09 (token 20261109-grades-03-cors): forge (party builder) + battle unit card show the new letters, nothing cut off.
  Found + fixed in the forge: under the pixel theme (Press Start 2P 13 px) the 36 px `.pb-stat-val` box spilled every 3-digit stat
  4 px and HP 1160 18 px into its bar. styles-base.css: box = max(36px, 3.2em); party-builder.js adds `long` to 4+ character numbers
  (10 px, same box), so bars stay lined up. Shots: /mnt/project-files/race-grades-20261108/shots/.

## ONLINE DROPS: THE DISCONNECT WIN, THE SEAT HOLD, THE RESULT HOLD (2026-11-09, PvP playtest B2/B3/B4)
Report: /mnt/project-files/pvp-playtest-20261109/PVP_PLAYTEST_REPORT.md. Proof: /mnt/project-files/pvp-disconnect-20261109/.
- **THE DISCONNECT WIN (B4):** online.js `triggerOnlineForfeitWin` called `showVictoryScreen`, which exists in no file, so the
  server's disconnect forfeit only logged "Player 1 wins!" and the board stayed up. It now ends the match like the pause
  menu's FORFEIT: `state.winner` + `checkWin()` → `finalizeMatch` → result screen, then the host broadcasts. A guest whose
  HOST never came back ends its own mirror the same way (`_guestResultShown` set so the mirror path can't open it twice).
  Before the battle starts (builder / loading) it keeps the old reload. The server deleted the room with the forfeit, so
  the winner's rematch button then reads "Opponent Left" (disabled).
- **THE SEAT HOLD (B3):** a reloading page can't rejoin until its whole boot ran (~115 s on the sandbox GPU), past the
  server's 90 s window, and in the sandbox the boot held the page's main thread for minutes (a page timer never fired,
  the socket only reconnected after the forfeit; a host building the board on the same box missed the 60 s socket
  heartbeat and was forfeited the same way). index.html's second inline script (right after boot telemetry) defines
  `window._ewSeatHoldStart(room, token)` / `_ewSeatHoldStop()`: a Blob WORKER POSTs `/api/seat-hold` every 15 s (a worker
  thread keeps running while the main thread is busy). It starts at once on a page that holds a sessionStorage rejoin
  token (the reload), and online.js's 2 s net-status interval starts it for every online battle and stops it at the
  result / Main Menu; the server answering `stop` (match decided, room gone, stale token) ends it; online.js also sends
  one with `sendBeacon` on `pagehide`. server.js `holdSeat`: each ping keeps a DROPPED seat 75 s from now
  (`RELOAD_HOLD_MS`), never past 8 min after the drop (`RELOAD_HOLD_CAP_MS`), never under the 90 s grace, so a closed
  tab still forfeits at 90 s. A ping that lands before the server saw the socket die is kept in `room._holds`. The other
  seat gets `opponent-hold` and its banner reads "Player 2's game is busy or reloading — holding their seat…" with the
  new count. The reconnect banner counts off a DEADLINE now (a busy page used to skip ticks: "88-90 for two minutes"),
  and a reloading page's own banner follows `window._ewSeatHold`. Forfeit timers: `armDisconnectDeadline` (re-arms when
  the deadline moved).
- **THE RESULT HOLD (B2):** server.js closed the room on ANY post-match disconnect, so a guest that froze on the podium
  (missed the 60 s heartbeat) got "Unable to rejoin" over its result and no rematch. Now a post-match DROP keeps the room
  `POST_MATCH_HOLD_MS` (5 min) while the other seat is still there; rejoin-room's existing result branch hands the terminal
  snapshot back. A page that still shows its result keeps it (the snapshot is the guest's fogged view, never laid over the
  host); a reloaded page restores it. The other seat's rematch button reads "Opponent Reconnecting…", then "Request
  Rematch" again on `result-rejoined` (votes from before the drop are void on both sides). Leaving on purpose (Main Menu)
  emits `leave-room` first, so that still closes the room at once ("Opponent Left"). A post-match rejoin that fails
  retries 4× 5 s apart, then only says "Room Closed" on the button: it never covers the result screen.
- PROVEN 11-09 in two real Chromium pages (one browser each, local server.js, online.js served from the repo):
  guest closed its tab mid-match -> host VICTORY at ~93 s with "Opponent Left"; host closed its tab -> guest VICTORY;
  guest F5 with online.js held 130 s (rejoin at 2 min 48 s) -> host banner "Player 2's game is busy or reloading",
  rejoin + recovery, both seats in sync, and a second drop while the guest built the board was held too; guest socket
  dropped on the result -> host "Opponent Reconnecting…" then "Request Rematch", guest kept its result, rematch played.
- Undefined-name sweep of online.js (eslint no-undef, globals = every top-level name of the 21 game scripts + index.html
  inline scripts + `window.X =` writes): `showVictoryScreen` was the only one; clean now. server.js clean (node globals).

## THE HOST'S RELOAD, RESTORED (2026-11-11, token 20261111-hostrestore-02-cors) — online.js only

The seat is held while a page reloads (PR #1075), but the match lives on the host's page, so a host reload still ended
it for both seats (PR #1102 only made that a clear notice). Now the host's reload keeps the match.

- **The save.** `_hostSaveWrite(force)`: the host writes its own whole match (`_serializeState` unfiltered + `_packClock`
  + `_matchId`) to sessionStorage `ew_hostSave` (about 90 KB) after a state-sync (1.5 s throttle), on the 2 s seat-hold
  beat and on `pagehide`. Only a QUIET board with a unit up is kept (`_ewRecoverySnapshotReady`, no action / walk / death
  in flight, `_blitzActiveUnitId` set; simul needs no unit), so a restored match always has somebody whose turn it is.
- **The restore.** `_hostRestoreBegin()` runs from the rejoin answer when the page booted into a rejoin as host: same
  match id or nothing; `NET._hostRestoring` holds the recovery poll (it used to answer `recovery-unavailable` at once);
  `_recoveryArenaWait(data, then)` surveys the arena's room first; then `_applyRemoteState(save)` (the reloaded guest's
  path; `_restoreOnlineContext` gives the host its seat + controllers). The poll then sends the guest the snapshot as
  after any drop. No save / another match's save / a save that will not apply = the old notice.
- **Mid-action reload = that action is undone for both seats** (the last quiet save is laid back). Known: a host can
  undo its own action by reloading while it plays. Not closed; say so if it matters.
- Cleared with the session (NET reset, backToMainMenu, `_recoveryFailure`). The save never leaves the host's browser.
- Two-seat proof (Chromium x2, Hell Arena TDM): host reload on its own turn, on the guest's turn, in round 5 after
  kills (state identical before/after: HP, AP, MP, kills, log, graves), mid-walk (rolled back, both agree); play went on
  through fights and rounds; forfeit gave both result screens; rematch started by itself; a guest reload after a host
  restore came back; with the save blocked both seats still get the notice. Back in 30-40 s in the sandbox. 0 page errors.
  Shots /mnt/project-files/pvp-verify-20261110/host_restore_*.jpg. The live tier popup can show again on the reloaded
  page (display only, same as a guest reload). Not checked: CLASH / simul restore, real WebGPU, real network.

## THE RELOAD, TWO SEATS (2026-11-10, token 20261111-reloadroom-01-cors) — online.js only
Two-seat check of PR #1072-#1075 plus traps, CLASH and the end-of-round relays (two Chromium pages, shared playtest
harness, shots in `/mnt/project-files/pvp-verify-20261110/`). All of #1072-#1075 held. Five things fixed:
- **THE ROOM ON A RELOAD:** a guest that reloaded came back on the bare baked board (voxel columns, no site room): the
  recovery snapshot's `applyGameMode` ran before the fresh page had surveyed the arena room, and the renderer latches the
  room once (`_arenaLatch`). `_recoveryArenaWait` (in the `recovery-snapshot` handler, now `_onRecoverySnapshot`) runs
  `_hqArenaWarm` first and applies after it, capped at `RECOVERY_ARENA_WAIT_MS` (30 s, inside the 60 s restore window);
  a page still in its fight waits for nothing. The fight's map id is kept in sessionStorage `ew_rejoinMap` (written by
  the seat-hold interval) so the boot rejoin starts the survey while the socket connects.
- **THE HOST'S RELOAD:** the match lives on the host's page. A reloaded host sat in 'setup' with the title screen's
  default units, sent THAT as the recovery snapshot, the guest applied it, and both seats sat on a dead board. A page that
  booted into a rejoin (`NET._bootRejoin`) and is not in a battle now answers `recovery-unavailable`, so both seats get
  server.js failRecovery's notice ("The host page lost its active match") in ~20 s. Restoring the host's match from its
  own saved snapshot is NOT built (offered to mondo). `backToMainMenu`'s online teardown also runs for a boot-rejoin page.
- **THE SQUAD ON A RELOAD:** `NET._squad` died with the page, so a reloaded seat's REMATCH opened the party builder
  while the other seat sat locked. Kept in sessionStorage `ew_rejoinSquad`, restored at the boot rejoin.
- **THE CHIP LEAVES WITH THE ROOM (F8):** `#netStatusIndicator` is hidden when `!NET.online || !NET.roomCode`.
- **`eor-focus` on a half square:** a weather callout's dive is the mean of its tiles (4.5,4.5); no fog set holds a half
  square, so the guest never got that camera move. Host filter + guest gate round to the nearest square.
- Checked and fine, both seats: guest To the Moon landing pick + own throw line into fog, host Infernal Hurl, Swing Door
  prompt kept off both logs, Fire for Effect mark + detonation, Scrap Mine / Tesla Coil (`_deployedObjects`, on both
  boards), hidden Snare (`state.traps` empty on the guest until sprung), CLASH (no MOVE, no throws by design, in sync),
  result-screen drop + rematch, rematch keeps 5 rounds, closed tab -> VICTORY at 90 s from either seat.
- Not bugs: CLASH's ROUNDS stepper stays at "∞"; a ground unit may stand under a flyer; the host's `_fullLogEntries` holds
  every line (the fog filter runs at render: compare seats with `_logVisible`).
- Harness: pick races in the party builder by clicking the ROSTER tab, the slot, then the card (a pick jumps to ABILITIES);
  `location.reload()` through `ph eval` reloads a seat; `location.href='about:blank'` closes its tab.


## THE CAMERA SHOWS SOMETHING (2026-11-09, token 20261109-camnothing-01-cors) — battle.js, state.js, online.js
mondo: "Still lots of camera issues, like the end of round camera focusing on nothing or action camera focusing on nothing
... might be from when i move the camera around and then the automatic camera takes over, or it just seems like a lot of
conflicting camera code." Recorded in real VS CPU matches (Action Cam ON, fog on, WebGL2 harness, a driver playing P1
with real clicks plus random left-drag pans, right-drag orbits and wheel notches): every camera call with its stack, the
pose and which visible units were on screen every 100 ms, every HP / death event with its screen position, the 3D rig's
probes. Before: 24 of 99 HP / death events off screen in 10 rounds, the end-of-round read at the board's middle with 2-5
of 8 units in frame. Six things, all camera only and viewer-local:
- **THE FIELD FRAME** (`_fieldFrame`, `showEndOfRoundOverview(units)`): the round's board read went to the board's middle
  square at the tour zoom (or the hand zoom: at 3× it showed two units and none of the regen numbers). It now centres on
  the living units THIS screen can see (`_shouldCameraFollowUnit`), or on the units named by the beat (recovery: the
  healed / MP units; field effects: the units touched), and widens just enough to hold them (feet + 1.2 levels of body,
  margins 0.80 / 0.72), never wider than the default view at that pitch and never closer than the tour / hand zoom.
  Heights are the camera's own (`_camFocalZAt` + `_getElevationPx`: terrain, floor, flight), and the frame names its
  focal HEIGHT (`elevZ` = the group's middle): left to the tile under the focal it jumped three levels whenever that
  tile held a flyer, and on a hill map the first version aimed at the board's edge. A
  widened read sets `camera._eorWide`, so the next turn start lands back on the hand / rest zoom. Recovery's +HP / +MP
  numbers now wait 520 ms when the camera has to travel there (the field effects beat already did). Kill switch
  `window.EW_NO_FIELD_FRAME`; probe `window._fieldFrameState()`.
- **THE CALM TOUR** (`showEndOfRoundOverviewSoon`, `EOR_READ_WAIT_MS` 560): the read after a status dive and the tour's
  opening read are deferred a beat and dropped if another dive / the next turn takes the camera first, so the camera no
  longer starts back to the middle and turns round half way.
- **THE GLIDE SURVIVES THE HAND** (`camera.snap`): every wheel notch, orbit step, pan step and even the press of a plain
  right-click (BACK) is a `snap()`, and a snap stopped whatever automatic glide was flying and dropped the pending return
  home (a turn-start glide parked half way with the unit under the bottom edge; a glide out of a two-shot frozen at
  pitch 63 / yaw 115). A hand snap now pins only the axes it names: the wheel pins the zoom, an orbit the angle, a pan
  the position (state.js `_panSnap`: pans no longer repeat the zoom), and the glide finishes the rest. A wheel zoom also
  keeps the pending return and the focal's height; `_orbitDown` / `_panBegin` no longer stop the camera on the press;
  a return that came due while a button was held waits for the release (`_heldTries`). Kill switch
  `window.EW_NO_GLIDE_KEEP`.
- **THE SHOT KEEPS ITS LENS** (`camera._shotPlaying`, `_leaveShotForHand`, `_handGate`; state.js `_handGateStep`): a pan
  during the CPU's Blessing shot moved the shot's pivot, killed its drift and cancelled the return, so the camera stayed
  at pitch 84 / zoom 4.5 through the whole next turn; an orbit during a shot wrote the shot's heading into the resting
  view; a wheel notch mid swoop played the cast from 0.64×. While a shot PLAYS (action resolving, a beat moving, the
  impact hold) hand input does not move the camera (the wheel's zoom is still stored for the return). The hand's first
  pan / orbit step on a shot frame that is no longer playing takes the camera home first (pre-shot pitch / heading, the
  hand zoom if set) and the mouse drag starts again from there. Kill switch `window.EW_NO_SHOT_LENS`.
- **THE HELD FRAME** (`camera._apply`, `_poseGen` / `_cineLiveGen`): `_apply` dropped the third-person shot rig on the
  first frame after `_cineShotId` cleared. A shot that ended while its last drift was still turning (or got a wheel notch
  in its held frame) lost the rig with the pose still the shot's: the board rig read it as a ground-level lens somewhere
  else, the clear angle fell away, the lens craned up and swung ~90°, and that view stood for up to a second before the
  return cut. The rig now stays until the pose really leaves the frame (`moveTo`, `_returnCut`, a positional / angle
  snap, `setBoardCameraFocusPoint` bump `_poseGen`; 6 s cap). Kill switch `window.EW_NO_SHOT_HOLD`.
- **THE TOUR FOR BOTH SEATS** (online.js): `eorFocusCamera` and `showEndOfRoundOverview` are host-wrapped and relayed
  (`eor-focus`, fog-filtered per guest like `eor-shot-focus`; `eor-read`, the guest frames its OWN visible units), both
  in `CAMERA_RELAY`. Not yet run with two seats.
Not bugs (checked): the zodiac sky cinematic looks at the sky for 4-6 s by design; a hovering unit (Djinn) is centred on
its body, so its ground square sits low in frame; fogged enemies' hits are off screen on purpose; a top-down strike shot
frames the target, not the caster. Recorder + driver live in the playtest harness notes (`/mnt/project-files/camera-nothing-20261109/`).

## THE CLEAN OPEN + THE SHIELD'S OWN FRAME (2026-11-10, token 20261110-cleanopen-01-cors)

mondo: "Bligblog used pupil shield and the camera jumps all over the place, have no idea whats going on with the camera".
Recorded per frame on a real VS CPU cast (Action Cam on, 10x10 Mount Shasta, the party deployed in a row): in under 3 s the
lens turned 205 degrees (96 one way at up to 570 deg/s, then 110 back) over three moves. Three causes, all camera only:

1. **The opening whip.** A self / support shot opens on the caster's hero angle, IN FRONT of the caster: up to 180 degrees
   round the body from the player's view, taken as a ~400 ms glide that also pushed in and pitched down (125 degrees for a
   caster facing up the board). THE CLEAR ANGLE added 80-110 more when teammates stood where the hero lens goes (caster
   facing along his own row), eased in on top of the glide.
   Fix `_cineOpenBeat(pose, ms, sequenceId, viaBeat)` (battle.js, used by `_playSelfCastHeroShot` and the non-landing beat 1
   of `_playSupportCineShot`): the rule of THE CLEAN RETURN applied to the opening. A turn over `RETURN_CUT_YAW_DEG` (60)
   CUTS to the hero angle; a smaller one keeps the glide. The clear angle's pick is read on the shot's first frames
   (`ThreeCamera.clearAngleState().id` = the shot it belongs to, the one line added to three-camera.js), and a glide that
   turns out to be over the limit becomes the cut there. Kill switch `window.EW_NO_OPEN_CUT`.
2. **The party pull-back framed the wrong units.** kinds `shield` / `aoeShield` run the `partyCry` director, whose
   `cinePartyFit` framed every ally within `(aoeRadius || radius || 3) + 1` of the CASTER: Pupil Shield (aoeRadius 0 = the
   3x3 round its TARGET tile, `aoeShieldAlliesOf`) pulled back to the middle of the whole party; a Single Ally shield too.
   Fix `_cineShieldReach(c)`: the units the shield reaches, read the way doSpell reads them; `cinePartyFit(..., { units })`
   frames the caster and those. War cries keep the radius rule.
3. **The pull-back took a third angle.** It kept the hero beat's yaw (+ a clear-angle turn), so the return home was one
   more swing. Now every party pull-back is seen from the view the shot left (`camera._preCineView` yaw, and its pitch
   capped at 46 so the clear angle leaves the wide frame alone), and it CUTS there when the lens stands more than 60
   degrees away (`_cineLensYaw()` = pose yaw + clear-angle turn). The glide home is then a short slide.
   Kill switch for 2 + 3: `window.EW_NO_SHIELD_FRAME`.

Result, old (kill switches) against new in the same match, degrees the lens GLIDED round: Pupil Shield self facing up the
board 125+ -> 0, self facing along the row 144-157 -> 0, on an ally two squares away 149-214 -> 0, on the next square
164-179 -> 0; Fortify self / ally, War Cry, Luminous Shield -> 0; Heal on an ally 71 -> 13; Shake It Off 41 -> 9. The shot is
now: cut to the close-up, cut back to the player's own angle on the shielded units, short slide home.
Not compared: the `buff` family's glam beat (Protect ends the turn; it still opens with the new rule). Not run with two
seats (the guest runs the same rigs on the relayed shot). Tools + proof: /mnt/project-files/pupil-shield-camera-20261110/.

## THE HURRICANE'S RAIN (2026-11-11)
mondo: "During a hurricane, there is rain on the screen, but I saw some grass tiles on fire ... Rain should always put out fire."
- Cause: the Hurricane is a homing storm, so `w.tiles` is only its eye square; `soaks` only reached that one square while the
  rain column was drawn over it and read as rain over the board. Thunderstorm and Blood Rain are `global`, so they were fine.
- Fix: state.js WEATHER_REGISTRY.hurricane `rainWide: true` + `weatherRainIsWide(w)` (global OR def.rainWide), read by
  `weatherRainsOnTile` and the round-start soak in `applyWeatherTurnEffects`. So under a Hurricane, on every unroofed square:
  ground fire goes out when it forms and every round end (rainOnTheBoard), no new ground fire (igniteTile / _ewRainOnTile),
  burning units doused, grounded units Wet each round, fight lava hardens: exactly the Thunderstorm's rain rules.
- NOT `global`: the eye, the fling, the -10 DEF and the flooded trail stay local.
- The rain is drawn map-wide too (three-renderer.js rain zones, ui.js 2D path), nothing removed.
- Audit: Thunderstorm, Blood Rain = global + soaks (fine). Blizzard = snow, freezes its trail (ice on fire = water, PR #974).
  Tesseract Storm = geometry shards, not water. Hurricane has no Summon spell (natural roll only).
- Proof (VS CPU, Mount Shasta Arena): /mnt/project-files/hurricane-rain-20261111/.

## THE SIX RULE ANSWERS (2026-11-10, mondo's answers on the "PvP demo set and open rules" doc: 1B 2A 3A 4A 5A 6C 7B 8B 9A 10B 11B 12A)
Kept as they were (A): delayed blasts hit enemies only (2), Guard restores twice (3), a thrown body can land on an ally (4), a
tackle into a wall pays its bonus and the slam (5), Marked is used up by a physical hit / basic attack only (9), the R10 storm bolt
runs through water / metal squares only (12). Changed:
- 1 EITHER SIDE'S REMAINS: Cannibalize and Carrion Feast eat an enemy's bones OR an ally's gravestone (battle.js
  spellCorpseUsable; SPELL_KIND_META `notOwnGrave` bars only the feeder's own left grave). Same heal, same +corpseDelay on a body
  still down, ally or enemy. ai.js picks an enemy's remains first, an ally's only when none is in reach.
- 6 EVERY ARRIVAL SETS OFF OVERWATCH: resolveTileArrival's `finally` calls checkOverwatchTriggers for every `via` but 'move' and
  'climb' (those call it themselves after their own slide), where the body came to rest: pushed, pulled, thrown, dashed,
  teleported, through a door. One shot per Guard stance as before; fog / invisible / range / LOS gates unchanged. Host-side like
  the walk's shot, same relays.
- 7 NO HAND RAISED TO THE CHARMER: battle.js getCharmer(unit) (unit._charmSourceId, stamped in applyStatusPayload, dropped by
  STATUS_DEFS.charm.onRemove). A Charmed unit cannot basic-attack, counter, Overwatch-shoot or aim a unit-targeted offensive cast
  at its charmer (doAttack / doSpell gates, the three target drums, hud.js quick menu rows, ai.js getTargetPriority + the ward
  forecast). Tile / area / directional casts stay free, like Provoke. It still cannot move; it may act on anyone else.
- 8 MINIMIZED IS HARDER TO HIT (his card pick: "Dodge at the 25% cap"): getEvasionChance returns data.js EVASION_CAP (0.25) for
  a unit with `minimize`; hard CC still zeroes it, spells still always land, a back-arc swing still can't be dodged.
- 10 ONE FLEE ENDS THE FEAR: the feared activation clears `feared` after _fearFleeMove actually ran; a cornered unit that
  cowered keeps it.
- 11 ONE WET WEATHER AT A TIME: state.js weathersOppose is also true for two DIFFERENT wet weathers (Thunderstorm, Hurricane,
  Blood Rain, Blizzard), so the three opposite-weather paths apply: a cast one drives the one up off, the natural roll never forms
  a second, tickWeather settles a leftover pair. The same weather recast still renews. Two dry weathers may stand together.
Status page lines (charm, feared, minimize), the two feed spells' text, Pixie Prank's text and the FACING lesson's Overwatch line
were rewritten to match. Not played in a browser (boot + function probe only); not run with two seats.

## THE CHARM LINE ON A BOARD CLICK + THE GUEST'S OWN REFUSAL LINES (2026-11-11)
Two-seat check of rule 7 B found the guest got no reason when it clicked its charmer. Two causes, both fixed:
- battle.js `_outOfReachLine`: the charmer is off a charmed unit's attack list and off its unit-aimed offensive casts, so a board
  click on it was refused as "X is out of reach this turn." Now it returns the engine's own Charm line ("is charmed and cannot
  attack …" / "cannot cast <spell> at …"), solo, host and guest alike. Area / tile / directional casts are untouched.
- A guest's refused click is written on the guest only (the pick is never sent). online.js `_applyRemoteState` replaced the whole
  log with each host snapshot, so every such line was wiped within a second or two. battle.js addLog `o.mine` tags these lines
  (`lg`, `lgN` = host lines above it) and `_applyRemoteState` puts them back in place. Call sites: `_ewGuestBoardPick` (attack,
  unit spell, tile spell, item) and `_aimRefused`. A shorter host log (new match) drops them.
- Proof: two real seats, guest's charmed unit clicks its charmer with ATTACK then Shrink Ray armed; both lines stay in the guest's
  log through four host updates, in order, and never appear in the host's log. /mnt/project-files/demo-set-20261110/rule-proof/.

## THE ZONE STEPS (2026-11-11) — a zone on dug / raised ground

mondo (Fairy Forest Arena, Firefox webgpu): "fix how the nexus zone looks all janky whenever the terrain is raised or lowered. The
outline of the nexus should always look straight and sleek even when the terrain its on gets deformed. And the nexus yellow should
always cover the 4 tiles it is on ... and not get torn and jagged on the ridges."

- Cause (three-renderer.js): each zone tile wore the move tiles' drape (`_buildDrapeGeo`, 6 × 6). THE CLIFF LINE holds every vertex
  past a step steeper than 1.2; since THE FULL BLOCK a dig is a whole square deep (wall slope ~2.5), so the plate stayed flat at the
  pit's floor and the bowl's wall stood through its outer third. A raised block's plate followed the room's lumps under the block's
  flat top (most of it buried). TDM's spawn strips never rebuilt on a terrain change at all.
- Fix: `_zoneStepGeo` — every zone on the true ground (the nexuses, the Arena spawn nexuses, the roaming nexus, TDM's spawn strips) is
  ONE geometry over its tiles, 12 × 12 a square, read from the ground as the floor mesh draws it (`_fieldGroundSampler` bare + drawn).
  THE FILL lies on the drawn ground (down a dig's wall, flat on a block's top) and stands as a wall on a block's side inside the zone.
  THE RIM BAND (`_zoneStepBand`: the look's rim width) lies on the ground as it was before the dig, lowered by whole blocks only as far
  as it can go without being buried (one level per tile), a curtain of fill joining it to the fill below; where two tiles' rims differ
  the rim turns down the corner (the wall between them + a post on the outer face). Same two materials / maps as before (THE ZONE
  LOOK), so WebGL2 and WebGPU draw the same thing. `_nxStepGeo` keeps a zone's geometry while `_zoneStepSig` holds (tiles, the tops
  and digs of each tile and the eight round it, the skin line).
- Old per-tile drape still draws: the two columns' boards, a tile under a deck (THE ZONE ON THE GROUND), `window.EW_NO_ZONE_STEPS`.
- Hashes: `_nexusTopsHash` reads the diagonals too; `_spawnTopsHash` is new (a dig under a TDM strip rebuilds it).
- Known: one rim level per tile, so a crater whose edge crosses a zone leaves that tile's rim a block over the crater floor (curtain
  under it). Light walls (UI Maker, default 0) still stand on the tile tops. Proof (WebGL2 headless): /mnt/project-files/nexus-zone-steps/.

## THE FLING THAT COMES BACK (2026-11-11, mondo: "this tornado moved to the same tile as my cowboy in between rounds, but it didnt fling him") — battle.js
- Cause: `vortexFlingUnit` returned silently when the body ended on its start tile. That happens when (a) the throw goes one
  square, slams the board edge / a wall and the rebound carries it straight back into the eye (a body one square from the edge,
  heading at the edge), or (b) a body / wall beside it stops the throw at once (bowling crash hands the momentum over). The strike
  and the slam damage landed, but there was no "flings" line, no lift-spin-hurl, no FLUNG pop: the storm read as doing nothing.
- Fix (no rule change, same shared slide): that case now logs "The Tornado flings X north, and X is thrown straight back into
  the eye at F2!" (went out and came back) or "... but X is stopped short and stays in the eye at F2!" (never left), hoisted
  before the slam / crash lines, plays the lift-spin-hurl to the square it struck then the slide's own steps back, shows the
  FLUNG pop, and returns `moved: true` so the round end waits for it. Covers the round-end strike, a landing in the eye and a
  walk through it (all three call `vortexFlingUnit`); hurricane too. No second landing chain (the body never left for good).
- Not changed, his call: a body that bounces straight back still ends the round standing in the eye.
- Proof (WebGL2 headless, Hell Arena (Calm)): /mnt/project-files/tornado-fling-20261111/ (before.log, after.log, before_after.jpg;
  repro.js cases shotb0 = bounce back, shotp2 = stopped short). The motion itself was not viewed (headless too slow for frames).

## THE FIRE CATCHES WHOEVER STANDS ON IT (2026-11-12, mondo: "this chess piece is clearly on a tile on fire but it doesnt have the burning status effect")
Before: only the forest fire (`_reactFireForest`) set a unit Burning when the square under it was lit; a fire spell on grass (Dragon Fist), Wall of
Fire, fanned flames (gust / shove), the round's spread and a Hell door's own-side bodies left the unit on a burning square with no Burn until the
round tick. Now battle.js `igniteTile` calls `_fireCatchesUnitAt` on a newly lit square: Burn 2 (status only, no ignition damage), skipped for
flyers, lava-adapted, fire drinkers, units already Burning; the normal status immunity still answers ("resists Burn", e.g. Astronaut). Forest, oil
blast and Hell door pass `noCatch` (they apply their own burn); `tickBurningTiles` spread and the Hell lane call the helper directly.
Proof: /mnt/project-files/burning-tile-catch-20261112/ (WebGL2, Training Room, Dragon Fist on tall grass).

## THE WALK-IN SELF CAST (2026-11-12, mondo: "Scatter shot wasnt moveing+casting for me")
A self-cast that only hits the enemies in its own reach lit MOVE→CAST on the Abilities list (hasReachableTarget walks the caster and asks its
pool), but picking it only offered CONFIRM on the caster, and the cast was refused ("no enemy in range and in sight to hit"). On an enemy's
quick menu Scatter Shot read as a plain cast at any distance (the aim gate says yes to every self-cast) and was refused the same way.
Covered rows (battle.js `_selfPoolSpell`): the random-target rows (Scatter Shot, Things That Go Bump, The Whole House Shakes, Stack Overflow,
Every Eye at Once) and the enemy-only novas (`_selfNovaEnemyOnly`: Meow, Demonic Roar, Fear, Requiem, Quake, Hey Over Here… 31 rows).
Now they follow the one MOVE→CAST rule: with nobody in reach from where the caster stands, the list names the enemies a step brings into
reach (`_selfPoolWalkIn` → `_getSpellApproachTargets`), CONFIRM / a board click on that enemy walks to the farthest square that still has it
in the pool (`findSpellApproachTile`) and casts on the caster. With somebody already in reach nothing changed (CONFIRM on the caster).
`findSpellApproachTile` now returns null for every other self-cast (it used to hand back a random far tile). hud.js: `_aimSelf`, the target
rows (a self-cast lists walk-in enemies only) and the enemy quick menu's Scatter Shot row (in reach = in the pool, else ↳ MOVE).
No rule changed, no data.js row changed. Proof: /mnt/project-files/scatter-shot-move-cast/ (WebGL2, VS CPU, Mount Shasta).

## THE PANEL LIFT + THE FLYER'S PIVOT (2026-11-12, mondo, the Seraphim on Vatican City) — battle.js, three-camera.js
mondo: "he sits too low in the frame and he's covered by the battle panel and the camera orbits around him so it just looks and feel bad".
Two causes, both viewer-local camera only (no state, nothing to relay):
- THE FLYER'S PIVOT: `_camFocalZAt` gave an airborne flyer its RULE height; the body is drawn up to 0.65 of a level lower
  (unitElevationZ's hover sink), so the focal stood over its head and an orbit turned round empty air. It now returns the
  drawn hover height. Kill switch `EW_NO_FLYER_PIVOT`.
- THE PANEL LIFT: THE ONE BATTLE PANEL lies under the middle of the screen, and THE SUB MENU RULE gave the action menu
  alone no slide at all. `_menuFreeArea` now hands the root area a `lift` (NDC, at most PANEL_LIFT_MAX 0.3): the middle of
  the band between the score bars and the panel's top under the middle of the screen (PANEL_LIFT_SPAN). `_ewMenuSlide`
  returns it as cy with cx 0 (still no sideways slide at root). three-camera.js: when the slide would sink the eye under
  the lens floor (a low hand orbit), only the eye stops; the aim keeps its slid place, so the lift survives the low orbit.
  Kill switch `EW_NO_PANEL_LIFT`. Classic layout (side menus) is unchanged.
- Proof (Vatican City, Superhero flying, 1728x904, WebGL2): /mnt/project-files/unit-frame-20261112/. Body 55-58% down the
  screen before, 39-42% after, default view and a tilt-87 orbit. Not checked: his Mac / WebGPU, the online guest, a look
  past the horizon (tilt > 90 keeps the old floor rule), the root two-shot with the lift added.
- Tune: PANEL_LIFT_SHARE (0.5 since his same-day follow-up "a little lower, like somewhere in between": half way from the
  screen's middle to the band's middle; the first cut went all the way) and PANEL_LIFT_MAX.

## THE PANEL CENTRE (2026-11-12, mondo, Infernal Hurl's landing pick on Hollow Earth) — battle.js
mondo: "now that the battle panel sits kinda more towards the bottom of the screen, can we fix this framing that is showing the board on the right side of the screen".
- THE CLEAR DROP (`_clearDropFrame`) searched its slide from -0.3 to 0.8 across, made for menus down the left side; with THE
  ONE BATTLE PANEL up it parked the landing squares in the strip beside the panel. With the panel up the search is
  ±PANEL_CENTRE_CX (0.05) across and -0.1..0.55 up: centred, raised over the panel, every square still clickable.
- `_menuFreeArea` (sub menu up over the panel): the strip beside a bay is only taken when the band over the whole panel is
  under PANEL_CENTRE_MIN_BAND (0.3) of the screen; else the full width over it (cx 0) for the range fit and the two-shot.
- Kill switch `EW_NO_PANEL_CENTRE`. Classic layout unchanged. Viewer-local camera only.
- Proof /mnt/project-files/unit-frame-20261112/infernal_hurl_before_top_after_bottom.jpg (1728x904: slide cx 0.1 -> 0; his
  larger window gave far more). Seen at ±0.1; shipped ±0.05 without a second look. Not checked: his Mac, online guest, toss picks.

## THE LOWER SUB FRAME (2026-11-12, mondo, Tape 2's attack list in the Training Room) — battle.js
mondo: "everything is framed a little too high and the green super effective exclamation point icon is being cropped/covered up by the scoreboard".
- With a sub menu open over THE ONE BATTLE PANEL `_menuFreeArea` raised the frame to the middle of the band between the score
  bars and the panel's TALLEST bay (cy up to 0.3), so a target standing up the screen from the framed pair (his Dummy A,
  hovered on the board while the list's cursor framed Sister + Dummy B) had its plate + matchup icon under the score bars.
- Now cy = PANEL_SUB_SHARE (0.6) of the way to the middle of the band over the bays under the middle of the screen
  (PANEL_SUB_SPAN 0.12 each side), and hh = what is really free round that point (score bars above, those bays below; at most
  the old 0.6). Used by the two-shot, the range fit and the slide alike. Kill switch `EW_NO_PANEL_SUB_LOWER`.
- Proof (Training Room, Annunaki's attack list, 1728x904): slide 0.30 -> 0.17, the far target's plate 130 -> 165 px down.
  /mnt/project-files/unit-frame-20261112/attack_list_before_top_after_bottom.jpg (the before half is the old slide on the
  new pose). Not replayed: Tape 2 itself, his Mac. A target outside the framed pair can still sit high if it is far up-screen.

## THE GARDEN — seeds need water, plants replace the aura trees (2026-11-12, mondo; plan doc https://claude.ai/artifact/2hDVKXrT82a2FfypmiKwdV)
mondo: "You have to water them for them to sprout, this can be rain water, water from a spell, etc. But instead of turning into
trees, I want the leech seed to turn into a plant monster with thorny vines that acts like a turret ... The poison seed ... emits
poison gas in an aoe ... the healing seed ... some sort of flowery healing thing." His answers (doc section 8): dry seed keeps its
under-foot effect; Watering Can yes; real HP bar; cap 2 per type per planter (upgrades may raise it); plants do not block sight;
Blood Rain does not water; thorn vine reach 2 (an upgrade may lengthen it); Bumper Crop option 1 (its seeds need water).
- battle.js THE GARDEN block (beside `_seedBesideWater`): `seed.watered`; `_seedWaterSourceAt` (rain = Thunderstorm / Hurricane,
  water / deep water / healing spring beside it, water on it, a Wet unit of the planter's side on it); `waterSeedsAt(x, y)` is
  called from `triggerTerrainSpellReaction` for every tile a WATER-element spell strikes. Growth tick
  (`applySeedTileEffects_endOfRound`): watered before this round end -> grows now; finds water now -> sprouts, grows next round
  end; dry -> never. A plain (Bumper Crop) seed still dry after 2 round ends withers.
- Grown plant = a `state.turrets` row with `plant: 'heal' | 'poison' | 'leech'` (`_standPlant`): real HP = 35 % of the planter's
  max HP (min 60), no `hitsToKill`, `processTurretVolleys` skips it. It acts in `applySeedTileEffects_endOfRound` through the old
  aura numbers (`applyAuraTreeEffectToUnit`): flower heals allies within 1 (7 %, double in rain), gas plant 5 % + Poison 2 to
  enemies within 1, thorn vine 6.5 % from the ONE nearest enemy within `range` (2) it has a clear line to (`_plantLashTarget`,
  `turretHasShotAt`), sent to the weakest ally. Drought = wilts, skips the round. Burning tile = -25 % max HP a round end.
  Permafrost (`witherTrees`) kills it. Cap: `PLANT_CAP_PER_TYPE` 2 (+ passive hook `plantCapBonus`); reach hook `plantRangeBonus`
  (no row carries either hook yet). Green Thumb counts plants + planted trees; Trunk Throw still counts trees only.
- Plain seeds (Bumper Crop) still grow ordinary trees (`state.plantedTrees`, choppable, block sight). The old Healing / Toxin /
  Leech aura TREES are no longer created (the code path stays for old state).
- data.js: `wateringCan` (Agriculture T1, kind aoe, `aoeMask [[0,0]]`, noDamage, `waterCan`: the tile is watered, its fire goes
  out, whoever stands there is Wet). Seed / Bumper Crop / Green Thumb / Permafrost texts rewritten.
- three-renderer.js THE GARDEN: `_buildSeed3D` (mound + seed, or the sprout once watered; the 2D seed sprites are no longer
  drawn), `_buildPlant3D` (Meshy models `Assets/world/props/meshy/ew_plant_thornvine|gasplant|healflower.glb`, team ring, HP bar
  black with a white outline facing the camera). hud.js tile card: seed dry / watered text, plant text + HP.
- NOT BUILT YET (his OK given, later PRs): Bee Queen pollen (Pollinate + Honey, pollen boosts her ATK + speed), Apple Seed ->
  apple tree (a real tree: existing tree model + the pack's apples, drops a healing apple), upgrade rows for the cap / reach,
  the CPU learning to water (ai.js still plants seeds as before and never casts Watering Can on purpose).

## THE ASTRAL BODY + SLEEPING, build 1 (2026-11-12, mondo: "put the sleeping status effect on the physical body and the projecting status effect on the projection. Treat them like 2 separate units, but one shared HP bar" + "yes damage should wake a sleeper")
Plan of record: the Claude Doc https://claude.ai/artifact/4Yup3jQwxJkTYjf1qh1jVx (4 builds). This is build 1.
- data.js STATUS_DEFS `sleep` (SLP "Sleeping"): can't move or act, `wakeOnDamage` (battle.js applyDamageToUnit clears it after the
  hit line, never on an astral body), `countsAs: ['stun']` so every "vs Stunned" bonus reads a sleeper too. Lullaby + Counting Sheep
  now apply Sleeping (1 round); Sleep Paralysis stays Stun. `projecting` (PRJ): onRemove -> `astralEnd`.
- A spell row with `astral: { cord, end }` (only Spirit Walk so far: cord 4, end 'follow', cooldown 2) calls battle.js `astralBegin`
  in the escape branch. THE SPIRIT IS THE UNIT ITSELF (keeps id, turn, spells; status `projecting`, `_astralBodyId`, `_astralCord`).
  THE BODY is a plain copy pushed into state.units: id `<player>-ab<n>`, `_astralOfId`, `sleep: 99`, never activates. Ids only, no
  object refs (RULE #2), so the guest gets both from the state sync with no relay.
- ONE HP BAR: `astralSyncHp` after every damage / heal moves the other piece by the same delta. Either piece at 0 = the unit dies
  on the BODY's square, one kill (map.js defeatUnit -> `astralOnDeath`).
- The spirit: data.js `unitPassiveValue` hands it the Ghost row (PASSIVE_DEFS.incorporeal: physical immune + phasing); it can't basic
  attack, cast a physical spell or another astral spell (`spellBlockReason` 'Projecting'), use items, Inspect, build, or carry a Key
  (Keys / flags stay with the body). Moves only inside the cord (`astralCordFilter` in getMoveTiles). Ground hazards, traps, seeds,
  weather, quakes skip it (battle.js + state.js gates on `unitIsSpirit`); arriving still sets off Overwatch.
- END: the activation after the cast one (`astralSpendActivation`) or the status running out. end 'follow' = the body is pulled to
  the spirit's square (Spirit Walk). `astralLanded` then runs the normal tile arrival.
- NOT IN BUILD 1 (builds 2-4): psychic x1.5 vs projecting, Stun / Silence snapping the spirit home, dream bonuses on the empty body,
  the Shadow Realm window, the Astral Projection spell, Spirit Guide rework, Cut the Cord, Silver Cord, CPU play of it. Known gaps:
  an AoE covering both pieces takes HP twice; no early return; the body stands idle (no slump pose); statuses worn at the cast stay
  on the spirit.
- Proof (VS CPU + a 2-seat online room, guest cast): /mnt/project-files/astral-projection-20261112/build1_*.jpg.
## THE POLLEN — the Bee Queen gathers from the Healing Flower (2026-11-12, mondo: "Both", "maybe the pollen can boost her attack and speed too")
- battle.js THE POLLEN block (after `_standPlant`): a `heal` plant row carries `pollen` (1 when it grows, regrown at each round end by
  `_pollenRoundEnd`). `_gatherPollen(unit)` runs for `race === 'bee queen'` at the top of `checkSeedStepTrigger` (move end) and at round
  end: every flower within 1 tile (any side's) gives its pollen, up to `POLLEN_MAX` 3. The count is the plain number `unit.pollen`.
- HONEY: `getPollenPowerBonus` (+8 per pollen) is added inside `getPlantedTreeBonus`, so it reaches basic attacks and spell power at
  every place the Green Thumb bonus is read; `getEffectiveSpd` adds `getPollenSpdBonus` (+8 per pollen).
- POLLINATE (data.js `pollinate`, Royal Hive T1, 10 MP, 1 AP, range 3, flag `pollinate`): costs 1 pollen; a seed on the tile grows now
  (`_growSeedIntoTree`, no water), or a hurt plant is mended 50% of max HP. Refused before MP with no pollen or nothing on the tile;
  `hasSpellTargetInRange` reads NO TARGET with no pollen. ai.js casts it on its own side's nearest seed in reach.
- Shown: hud.js `_hrlgStatusChips` "POLLEN n/3", three-renderer.js `_plateStatusBadgesHtml` "POL n".
- My picks, his to change: 8/8 per pollen, max 3, any side's flower, mend 50%. Not built: Drones fetching pollen.

### build 2 (2026-11-12, same thread): the psychic bonus, the rude awakening, one blow per action
- PSYCHIC x1.5: battle.js `_hitDamageMath` multiplies a psychic-element, non-DoT hit on a SPIRIT by STATUS_DEFS.projecting.psychicMult
  inside the capped offensive product (so previews agree); callout "MIND EXPOSED". The body is not paid twice: dream spells already
  read it as Stunned (Sleeping countsAs stun).
- THE RUDE AWAKENING: applyStatusPayload, after a status lands on a spirit: any `blockAction` status (Stun, Sleeping, Frozen...) or
  one on STATUS_DEFS.projecting.snapOn (Silence) calls `astralSnapHome`: end mode forced to 'return', so even Spirit Walk's spirit
  goes back to the body's square; the status stays on the unit. Log "X is silenced: the spirit snaps back to its body!".
- ONE ACTION, ONE BLOW: applyDamageToUnit, a sourced non-DoT hit on a piece stamps `_astralHitKey` (= `_protectAttackKey`, one action
  of one unit) + `_astralHitPiece` on the spirit; the same action reaching the OTHER piece does nothing. Multi-hits keep landing on
  the first piece. Closes build 1's "AoE takes HP twice" gap.
- Status page text for Sleeping + Projecting added (data.js STATUS description table; missing in build 1).
- Checked in a VS CPU match by eval: fire 117 on the spirit, same action on the body 0; psychic on the spirit 194 vs 117 plain,
  psychic on the body 117; Silence sent the spirit home and removed the body. Still open: early return, body slump pose, CPU play,
  builds 3-4.

## THE APPLE TREE — Apple Seed, a real tree that drops healing apples (2026-11-12, mondo: "eventually both"; Apple Seed OK'd)
- data.js `appleSeed` (Agriculture T2, 25 MP, range 3): rides `kind: 'seedHeal'` with `seedType: 'apple'` (battle.js cast branch `_sType`),
  so every menu / CPU / targeting table that knows the Healing Seed knows it. The dry seed has no under-foot effect.
- Watered, `_growSeedIntoTree` takes the TREE path (not `_standPlant`): an ordinary `tree` object + a state.plantedTrees row
  `{ apple: true, appleAge }`. It blocks sight, is chopped like any tree, counts for Green Thumb + Trunk Throw.
- battle.js THE APPLE TREE block: `_appleTreesRoundEnd` (in the player-1 round-end block) drops one apple every `APPLE_EVERY_ROUNDS` 2
  on a free tile beside the tree, at most `APPLE_MAX_PER_TREE` 2 lying around it. state.apples = `{id,x,y}` rows (ride the snapshot).
  `_eatAppleAt` (top of `checkSeedStepTrigger`): ANY hurt unit ending a move on one heals `APPLE_HEAL_PCT` 20% max HP. Full HP = it stays.
  Apples stay when the tree is cut. Pollinate grows an Apple Seed at once too.
- three-renderer.js THE APPLE TREE: `_buildApple3D` (ground) + `_buildAppleCanopy` (5 in the leaves), one Meshy apple
  `Assets/world/props/meshy/ew_plant_apple.glb` (no pack has an apple). The tree itself is the board's stock tree model.
- My picks, his to change: every 2 rounds, 2 lying, 20%, either side may eat. Not built: fire burning apples, a tile card for an apple.
### build 3 (2026-11-12, same thread): THE REALM WINDOW
- battle.js `unitCrossesRealm` (a spirit) + `unitSeesRealm` (a spirit, or a race on data.js REALM_SIGHT_RACES: ghost, shadow entity).
  `isUnitRealmShieldedFrom`: a spirit and a Shadow Realm pair reach each other both ways; the sleeping body stays walled off, and
  zones / weather (null actor) still never reach in. `isUnitSeenAcrossRealm` feeds `isUnitOutOfRealmView`: on a seer's turn the pair
  is drawn on the normal board; on the pair's turns a spirit is drawn in their plane. Ghost + Shadow Entity look, cannot touch.
- three-renderer.js: a unit seen across is a dim shade (REALM_SEEN_OPACITY 0.42), still under the viewer's fog.
- Checked in VS CPU (Mount Shasta): Shadow Entity's turn showed the pair; shield true before Spirit Walk, false after; the body's hit
  did 0; Shadow Crush listed the realm Demon as a target and took 982 -> 798.
  /mnt/project-files/astral-projection-20261112/build3_spirit_targets_realm_unit.jpg. Not checked: a realm pair hitting the spirit
  through the menus (function only), the online guest view.

### build 4a (2026-11-12, same thread): the new spells + Spirit Guide + CPU
- data.js `raceAstralProjection` (T3, astralprojection family, 75 MP, kind escape, step out 6, `astral: { cord: 6, end: 'return' }`,
  cooldown 3; VFX = Spirit Walk's, three-vfx-effects.js SPELL_MAP alias). `raceSpiritGuide` REWORKED: `astralAlly: { cord: 6, end:
  'return' }` (was Invisible 1 + Levitating 2); battle.js buff branch -> `astralProjectAlly`: the ally's body sleeps on its square, the
  spirit appears on the nearest open square beside it. `raceCutTheCord` (T2, Dream Predation `astral` family: dreameater, succubus;
  50 MP, 80 dmg psychic, range 4, `statusEffects: [{ id: 'stun', duration: 1, ifTargetHas: 'projecting' }]`): the Stun lands only on a
  spirit and THE RUDE AWAKENING snaps it home. Names were proposals in the accepted plan doc; his to rename.
- ai.js: `_aiHasMagicToFight`; an astral escape scores only for a magic user with enemies within 4, no Key, body not about to die;
  Spirit Guide the same for the ally. Physical hits on a spirit were already priced 0 (the Ghost check reads unitPassiveValue), and
  the psychic x1.5 rides the forecast math.
- Checked in VS CPU: Spirit Guide on King Arthur (spirit beside body, returned at his next turn's end, log line), Astral Projection
  (cord 6, no move tile past it), Cut the Cord's hit + payload by eval (126 dmg, snapped home, Stunned). NOT checked: the CPU casting
  any of it in a real match, the online guest view of build 3-4.
- STILL OPEN (needs mondo): Silver Cord passive + the early return (a new menu command = UI design, his OK first), body slump pose,
  the CPU guarding its own body.

### build 4b (2026-11-12, mondo picked "RETURN row in the command menu" on the decision card, then "ok" on the mock-up)
- RETURN TO BODY: battle.js `canAstralReturn` / `doAstralReturn` (free, no AP, the turn goes on, own turn only, not while action-locked).
  The spell's own ending applies (Spirit Walk: body pulled to the spirit; else the spirit goes home). hud.js: for a projecting unit the
  row takes the ATTACK row's place (id `astralReturn`). online.js wraps it like doGuard + host case 'doAstralReturn' (RULE #2).
- SILVER CORD: data.js `passiveSilverCord` (T1, astralprojection family): hooks `astralCordBonus: 2` (astralBegin) and
  `astralReturnProtect` (doAstralReturn -> Protect 1 round).
- Checked in VS CPU: Spy + Silver Cord, Spirit Walk cord 6, row pressed, body pulled, Protected, turn still on (AP 1). Not checked online.


## EVERY EXTRA SOURCE PAYS ENTROPY (2026-11-13, mondo's pick on the AP tally card)
A hit still presses once (+2 AP, once per unit turn). Each source past the first on the hit that pays (super effective
type, element weakness, status combo, crit) now vents a press's worth (PRESS_REFUND_AP x ENTROPY_PTS.pressOverflowAP = 16)
into the team's gauge. Before, only a crit on top of another source did (WEAK_CRIT). battle.js applyPressTurn
(`opts.hits`, `_pressBestSources`); the result carries `hits`, `extraSources`, `entropyGained` for THE AP TALLY
(spells-vfx.md). The AP side is unchanged. Tutorial recap line (the_press) updated.

## RADIOACTIVE SLUDGE — a liquid that corrodes (2026-11-16)

mondo 11-16 (the Sewers' radioactive district): "make it a new liquid that does corrosion (I think that's poison and burned combined? that's close to
radiation)". Terrain `sludge` (data.js TERRAIN_RULES): ending a turn in it gives CORRODED for 2 rounds (the poison bog's rule with Corroded in place
of Poison; no race is immune by terrain, the status's own immunities apply; flyers are spared). Poison family: it runs like the bogs and counts as a
poison-element tile. Not in battle.js `_BOG_TERRAIN` (fire on it does nothing more: it already corrodes). Paintable in the map editor's Liquids tab.
Where it is and how it looks: areas-complexes.md "THE SEWERS, DISTRICT R".


## THE RADIOACTIVE STATUS (2026-11-16)
mondo, on the Sewers' sludge liquid (the district R thread had it give Corroded): picked "Radiation: its own status" over
keeping or renaming Corroded, named it **Radioactive**, and ruled "it counting for poison spell bonus damage is weird ... it
needs its own bonus spells". Options paper: /mnt/project-files/proposals/SLUDGE_RADIATION_PROPOSALS_20261116.md.
- data.js STATUS_DEFS.radioactive (☢️ RAD): the value is STACKS, not rounds (`stack: 'add'`, `maxStacks: 3`, `ownTick`).
  battle.js applyStatusPayload adds each landing's stacks up to the cap; _tickAllStatusDurations skips `ownTick`; the
  full-round hold skips it (_STATUS_HOLD_SKIP). onRoundEnd: `dotPerStack` 20 x stacks (DEF ignored, level-scaled), then one
  stack drains unless the unit stands on the ground in sludge (battle.js `_unitInSludge`, window-exposed).
- No countsAs: Poison / Burn payoffs do not pay on it. No spell gives or pays on it yet (proposed, waiting on mondo).
- Water / rain do not touch it (no douse). A cleanse clears it like any debuff.
- THE GLOW: map.js computeVisibleTiles `_addGlowingUnits` adds every Radioactive unit's square for every viewer (after the
  smoke drop, solo path too); state.js fog caches key it ('g'); battle.js isUnitConcealedFrom: Radioactive cannot hide
  (like Marked). Status rides the state-sync, so the guest computes the same glow locally.
- TERRAIN_RULES.sludge turnStatus = { id: 'radioactive', duration: 1, stacks: true }: the tile card says "adds a stack (up
  to 3)". ai.js aiHazardPenaltyAt prices the next tick at the new stack count plus the drain after.
- Numbers (20 a stack, 3 stacks, drain 1) were the thread's proposal, shown to mondo before the build; his to change.
- THE RADIOACTIVE SPELLS (11-16, mondo "yes on all 3"): Kaiju Nuclear Pulse also gives 1 Radioactive stack (it now lands
  Stagger + Radioactive: two statuses, mondo's explicit pick over the old single-status rule); Kaiju Atomic Breath pays
  x1.5 on Staggered OR Radioactive; Nuclear Option (SHARED_NUKE: Mech, General, Overlord, Politician) pays x1.5 on
  Radioactive. ai.js statusValue prices a Radioactive stack.

## THE NEW RACES (2026-11-16, thread cmsg_01XWpxyTn3nnw98znVzKdFjsDBJn8bnEMtiLUUxL1w51CS)
mondo 11-16: "every new unit needs to feel unique and have a unique combat style". His picks from the proposal doc
(https://claude.ai/artifact/6VrT9HNemDvTPuSrttdLiu): Sewer Gator, Skater, Banker, Mole Man + his adds Tech CEO, Magician,
Quetzalcoatl (= his Aztec king model, `Assets/characters/races/aztec/`). One PR a race. Models: /mnt/project-files/new-races/
(made + rigged by Claude on Meshy; `run.py concepts|models|rig`).

### 1. THE BANKER (urban, support, family `highfinance`)
The style: he lends and bets, and every deal settles later.
- **Line of Credit** (T1, heal, range 4): heals an ally 30 % max HP now and puts **Debt** on them (36 % of their max HP, 2 turns).
  When Debt ends (expiry or cleanse) the borrower pays it back: min(debt, hp - 1) leaves the borrower and heals the banker
  (it never kills). If the borrower dies with Debt on, the loan goes bad: the banker takes 80 % of it as damage.
- **Short Sell** (T2, debuff, range 5, cd 2): marks a foe **Shorted** (2 turns, stores `_shortSrcId`). If that foe goes down while
  shorted, the seller cashes out: +75 MP and 20 % max HP, floating "📉 PAYOUT". battle.js `_settleBankOnDeath(unit)` runs from map.js
  `defeatUnit` before `endStatusesTiedToUnit`; `_TIED_STATUS_FIELDS` ends Shorted when the seller dies.
- **Foreclose** (T3, magic 150, range 4): ×1.5 on a Shorted target.
- Tree: Surveillance → Steal From Rich / Black Budget → Swipe / Fluoride Water → Truth Bomb. Families: highfinance, deepstate,
  thievery, conspiracyknowledge (none unique to another race). Finisher Foreclosure (sig motionCarries). POINT_OF_ENTRY Downtown.
- Online: statuses + HP/MP state-sync; the floating text goes through the relayed `showFloatingTextAtTile`.
- Model `Assets/characters/races/banker/male/Meshy_AI_banker_Running.glb` + `banker.png` (R2 only).
- **THE BANKER PASS (2026-11-16, thread "Polish Banker spells and VFX", mondo: "unique fun strategic playstyles, but still
  balanced"):** three holes closed, no rule invented. (1) A self-loan paid itself back (lender = borrower), a free 30 % heal
  every turn: Line of Credit is `noSelf` (new spell field: battle.js spellTargetUsableOn leaves the caster out of every list
  and the AI, doSpell refuses a direct call "needs another ally" before any cost). (2) A loan on an ally already in Debt
  overwrote the old debt (stack 'replace' + onApply), so rolling the loan every turn healed for ever and never came due: a
  refresh now ADDS (debt onApply reads `info.refreshed`), the clock restarts. Two loans = 72 % of max HP due at once (never
  below 1 HP): the risk is the play. (3) Range 4 → 3 (every other T1 heal's reach). Stats HP 1300 → 1100, DEF 120 → 80,
  M.DEF 130 → 150 (the first pass sat 230 HP + 50 DEF over the 26 supports' median and every collected loan heals him 36 %
  of an ally's max HP on top). Foreclose 150 (×1.5 on Shorted) and Short Sell stay: in line with the T3 magic rows.
  Probe (VS CPU, real doSpell): self-loan refused; loan 402 → Debt 482; second loan → Debt 964; due → ally −964 (to 376),
  banker +730; Short Sell + Foreclose 532 ×1.5; Shorted foe killed → "+75 MP" payout; borrower killed → banker −351; 0 page errors.
  VFX: spells-vfx.md "THE BANKER SIGNATURES".

### 2. THE SEWER GATOR (The Sewers, assassin, family `sewerpredator`)
mondo's look: concept B (the skeletal croc with a chain); the vest version was rejected ("more horror and monster esque").
The style: an ambush from the water. "Liquid" = water, deep water, radioactive sludge, black ooze (battle.js `_GATOR_LIQUIDS`).
- **Submerge** (T1, self, cd 2, `requiresLiquid`): only castable standing in a liquid (getSpellBlockReason greys it "🐊 Stand in water
  or sludge", doSpell refuses). Gives **Submerged** + **Invisible** for 2 rounds. Ending any move (walked or pushed) off a liquid
  surfaces it (`_gatorSurfaceCheck` from resolveTileArrival); losing Invisible (attack, reveal) ends Submerged too (invisible.onRemove).
- **Death Roll** (T2, physical 115, range 1, cd 2, `sneakBonus` + `dragIntoLiquid`): ×1.5 from under the surface; then
  `_deathRollDrag` (from _runPostEffects) puts the victim on the nearest free liquid square beside the gator or beside the victim
  (deep water first) and gives Drowning (applyStatusPayload bounces it outside deep water). Colossal / anchored units hold.
- **Tail Sweep** (T3, cross radius 1 from self, physical 120, push 1): knocks everyone beside it a square away, into water if it is there.
- Terrain preference deep_water and `unitIsDeepWaterAdapted` (never drowns). Water resist, lightning weak. Tree: Bite → Apex Roar /
  Splash → Rot / Feral Dive → Jurassic Jaw. Finisher Down the Drain (sig nessieSurfaces). POINT_OF_ENTRY The Sewers.
- Probe 11-16: Submerge refused on grass, hid it in deep water (concealed from P2); Death Roll broke cover, dragged the foe into deep
  water, Drowning; Tail Sweep pushed 1; walking out surfaced it; 0 page errors.
- Model `Assets/characters/races/sewer_gator/male/Meshy_AI_sewer_gator_Running.glb` + `sewer_gator.png` (R2 only).
- **THE POLISH (11-16, the gator thread):** Death Roll is now **Drag Under** (same id `nrDeathRoll`; the croc's `raceDeathRoll` in the
  same pool is also "Death Roll", and "drag under" is mondo's own word). **Tail Sweep's churn** (`paintTerrain {water, radius 0,
  rounds 2}` on a self-origin cross, doSpell's cross branch -> `_paintTimedTerrain`): the gator's own square turns to water for 2
  rounds, so Submerge works on dry maps (sweep, then hide next turn). When that puddle dries (`_tickTimedTerrain`) a Submerged unit on it
  surfaces (log "The water drains away"). **At home in sludge**: the sludge tile's Radioactive glow skips the gator (map.js
  applyTerrainTurnEffects + battle.js `_gatorAtHomeInSludge`), because the glow would undo Submerge in its own home; Radioactive from enemy
  spells still lands (the counterplay). Stats trimmed for the power target: HP 1250 -> 1100, SPD 130 -> 125 (raceTotalPower 892 -> ~852,
  rank 19 of 143). Submerged sinks the body another 0.32 m (three-renderer.js `_submergedSink`, structural serial rebuilds it).
- **THE VFX (11-16)**, three-vfx-effects.js block "SEWER GATOR": `gtSubmerge` (aura = splash, ring with the seat colour edge, swirl, yellow
  eyes sliding under, bubbles; impact = the surfacing splash, fired from `_gatorSurfaceFx` and relayed), `gtDragUnder` (a croc snout in
  textured hide with bone teeth snaps, rolls 360 degrees and sinks; replaced the shared cartoon-mouth jaws), `gtTailSweep` (a segmented tail
  spins one turn, each arm of the cross hit as the tail passes, spray off the tip).
- Probe 11-16 (polish): Tail Sweep on grass 352 + push + the puddle; Submerge on it (concealed); Drag Under from below 786 (ambush x1.5,
  shallow water underfoot x1.25), 395 in the open; no water near = "no water close enough"; walking off and the puddle drying both
  surface it; sludge: the enemy glows, the gator does not. Proof sheet `/mnt/project-files/new-races/gator/`.

### 3. THE SKATER (Disaster City, Bayside skate park, assassin, female, family `skateboarding`)
The style: momentum. A walk that ends in a straight line from where it began banks one **Momentum** stack a square
(battle.js `_skaterBankMove` from finishMoveAt; up to 6 on `unit._momentum`). The status is the clock: every gain resets it to 2,
so it carries into her next turn and fades a turn after she stops rolling (onRemove clears the count).
- **Kickflip** (T1, escape 3): jumps over gaps, walls or units to a square within 3; +2 Momentum (`gain` on the status payload).
- **Grind** (T2, self buff, cd 2): +2 MOV this turn (timedStatBonus) and +3 Momentum. spellIsPureStatus skips a payload with
  `gain`, so a stacking status never reads "would do nothing".
- **Board Slam** (T3, physical 110, range 1, `momentumSpend: 35`): a second blow of 35 a stack (_runPostEffects), then spent.
- The park's rails (terrain `rail` rows, map-pass PR #1873) are walk-mode skating; the battle board does not carry them yet, so
  Grind is the rail in a fight. Tree: Sprint → Nimble Dodge / Stage Dive → Vault / Spotlight → Rampage. Finisher 900.
- Probe 11-16: straight walk +2, Grind +3, Kickflip capped at 6, Board Slam 569 (318 of it momentum) and spent, a bent walk banks
  nothing; 0 page errors. Model `Assets/characters/races/skater/female/Meshy_AI_skater_Running.glb` + `skater.png` (R2 only).
- **THE POLISH (11-16, thread "Polish Skater spells and VFX")**. Measured first (12×12 audit board, the Skater casting on a homo sapien /
  pirate): Board Slam 318 bare, +355 at 6 stacks (673); the other T3 finishers ~370 bare, ~660 on their combo status. With MOV 4 a straight
  roll-in banked 4 every turn, so Slam hit ~1.5× a T3 every turn, and the forecast and the CPU both priced it as 110 (the stacks unseen).
  - `momentumSpend` 35 → 30 (6 stacks: 639 on a homo sapien; forecast 630-665).
  - THE ROLL IS STRAIGHT: `_skaterBankMove` reads the walk's trail; a path that bent round something and came back into line banks 0.
  - THE BAIL: Stun, Sleep, Root, Frozen, Charm, Coiled or Roped (`_skaterBailOn`, from applyStatusPayload) throws all her Momentum away
    ("🛹 Caster bails: stunned, 5 Momentum lost." + a BAIL! float). The other side's answer to a big stack; never her own Climbing.
  - THE READ: the forecast adds the momentum blow (forecastSpellPlan, tag `momentum`); the status chip reads `MOM 4` (hud.js
    _hrlgStatusChips), so both seats see the threat before it lands.
  - THE CPU: ai.js prices Board Slam with her stacks (_estDamageRaw) and, in jointMoveActionSearch, with the stacks a straight
    walk to that square would bank (THE ROLL-IN). Probe: 0 stacks Kickflip 450 > Slam 402; 6 stacks Slam 796 first; (4,4)→(6,4) beside a
    foe 358 → 478.
  - THE LOOKS (three-vfx-effects.js "THE SKATER'S LOOKS", kill-switch EW_NO_SKATER_VFX): her own deck is the Meshy skateboard
    (`skateDeck`, warmed by the drip when a Skater is on the board). Kickflip = escape style `kickflip` (three-renderer.js _escStyleAt: a
    crouch, a low hop) with the deck turning one full flip under her; Grind = the deck on a slant, sparks off the trucks, speed lines round
    her; Board Slam = the deck over and down on the target (`hitMs` 220, the damage lands on the slam), then one ring a spent stack. Speed
    lines and rings in the viewer's side colours (own cyan-blue, other side pink-orange).

### 4. THE TECH CEO (Disaster City, Financial, specialist, family `disruption`; a parody of the type, no real person)
The style: ownership of the board's objects. The three casts ride the `cleanseArea` tile kind (its targeting, glow and prompts)
with a flag each; battle.js `_ceoCast` does the work, `_ceoTargets` finds the rows, `window._ceoPlan` feeds the CPU (ai.js
_scoreSpellCore + _findSpellTargetRaw). Owned rows: state.turrets (summons, plants, turrets), _deployedObjects, traps, bombs,
mirrors, _visionWards, warpRunes; owner fields `ownerPlayer|owner|player` (numbers) + `ownerUnitId|ownerId|casterUnitId` (ids).
- **Acquisition** (T1, range 4, `acquire`): every enemy-owned row on the square changes owner to the CEO. Refused before MP when none.
- **Layoffs** (T2, own square, `layoffs`): scraps every row he owns: +50 MP each, +1 ATK stage (applyStatStageBoost).
- **Disrupt** (T3, 3×3 within 4, `disrupt`): every enemy `_activeZones` zone over the area and enemy `_timedTerrain` changes hands.
- MP costs follow the tier (getTierMpCost: 25 / 50 / 75), so Layoffs sits at T2. Tree: Tesla Coil → Memory Leak / Free Energy →
  Blue Screen / Classified Weapon → Singularity (Tesla Coil gives him his own things to lay off). Finisher Hostile Takeover.
- Probe 11-16: the enemy's Tesla Coil acquired (owner 2 → 1), an empty square refused, the enemy Smoke Screen disrupted (2 → 1),
  Layoffs scrapped the coil for +50 MP; 0 page errors. Model `…/tech_ceo/male/Meshy_AI_tech_ceo_Running.glb` + `tech_ceo.png`.
  Known: the turtleneck shows the Meshy texture-seam specks (as banker / politician / lifeguard).
- THE CEO POLISH (2026-11-16, mondo: "work on their spell pools and spell vfx ... unique fun strategic playstyles, but still balanced";
  thread cmsg_01XWpxyTn3nnw98znVzKdFjsFPgcTzJantoqmq4McVhjZG). The loop: lay a Tesla Coil (his T1 tree) or buy the enemy's things,
  then Layoffs them for MP + a stage. Fixes, all inside his own kit:
  - **Layoffs gives +1 INT stage** (was ATK): every damage spell in his pool (Blue Screen, Classified Weapon, Singularity) is magic and
    his ATK is 50, so the ATK stage did nothing.
  - **He only buys what his side can see** (battle.js `_ceoSeesTile`): Acquisition on a fogged square, or on an enemy trap nobody on his
    team has found (`_revealedTo[player]`), reads "nothing the enemy owns stands on that square". Before, the free refusal was a probe
    for hidden traps and fogged squares, and the CPU's `_ceoPlan` read rows it could not see. A bought trap stays known to the side
    that set it (`_revealedTo[old owner]`). Quetzalcoatl's body rows (`serpentOf`) are not for sale.
  - **Disrupt breaks enemy terrain**: a timed-terrain patch's owner changed nothing in play, so the enemy's patches in the 3×3 now go
    back to the ground they were at once (`expiresRound = 0` + `_tickTimedTerrain`). Zones still change hands (their rims flip).
  - VFX: spells-vfx.md "THE TECH CEO".
  - Probe (VS CPU, 8×8 arena, viewer P1): hidden trap refused, found trap bought (owner 2 → 1, still seen by P2), fogged square refused,
    coil bought, enemy zone taken (rim pink → cyan) + its swamp square back to grass, Layoffs ×3 +INT 1 / ATK 0; 0 page errors.

### 5. THE MAGICIAN (Disaster City, Entertainment, specialist, family `stagemagic`)
The style: a hidden trick. **Sleight of Hand** (T1, self) sets STATUS_DEFS `trickSet` (3 rounds); the trick is `unit._trick`, in turn
(`_trickNext`: Doves → Vanishing Act → Switcheroo → …); the line naming it goes to his own seat only (addLog `seats`), everyone
else reads "Trick Set". One trick at a time (a recast reads "would do nothing"). Each springs once (battle.js):
- **Doves** (`_magicianDoves`, early in doSpell): the next enemy damage / debuff / pull / possess / steal aimed at a square with one
  of his team fizzles; the caster still pays MP, AP and the cooldown.
- **Vanishing Act** (`_magicianVanish`, finishMoveAt): the next enemy that ends a walk beside him (8 squares) finds him gone: he
  lands on the free square up to 4 away farthest from it.
- **Switcheroo** (`_magicianSwitcheroo`, top of applyDamageToUnit): the next enemy hit on an ally does no damage; the ally and the
  Magician trade squares.
- **Pick a Card** (T2, range 4, cd 2): `pickedCard` (mpCostDelta +40) for 2 rounds. **Saw in Half** (T3, magic 160, range 1): Broken 2.
- Tree: Borrowed Claw → Shed Skin / Charm → Skin Swap / Spotlight → Mimicry. Finisher The Prestige. POINT_OF_ENTRY The Strip.
- Online: `_trick` rides the unit in the snapshot (host-only reads it); the guest's screen never names it.
- Probe 11-16: Doves ate a Migraine (ally lost 0), Vanishing Act moved him C4 → B1 when the foe stepped beside him, Switcheroo
  swapped him with the ally (lost 0), Pick a Card 75 → 115 MP, Saw in Half left Broken; 0 page errors.
- THE POLISH (11-16, mondo's "work on their spell pools and spell VFX, playtest any new mechanics"; rules unchanged, the kit and
  stats kept: POWER 792 vs the median 815, a first pass with no lab yet):
  - **Doves** is judged after doSpell's range / sight / cooldown / AP / MP checks (it sat before them: a cast that was out of range
    or still cooling down sprang the trick and burned the caster's MP). Hostile = `spellAimSide(spell) === 'harm'` (what the aim
    preview paints red), so shoves, zone debuffs and status-only CC rows count too. The fizzled cast is spent like a real one:
    MP, cooldown, this turn's spell slot (`_markSpellUsedThisTurn`), the AP (a turn-ender ends the turn), menu back to root.
  - **Switcheroo** only takes a BLOW from the enemy acting now (`state._blitzActiveUnitId === src.id`): a burn / poison / zone tick
    at the turn's start or the round's end no longer spends the box. A blow on the box is a whiff for the press (no AP back, the Protect rule).
  - Vanishing Act and Switcheroo bodies move with the `blink` escape look (gone for the middle of the tween, 560 ms), not a slide.
  - Each trick springing has its own look (spells-vfx.md "THE MAGICIAN"), relayed through VFX3D.fire (`owner` added to the
    relay's param list in online.js).

### 6. THE MOLE MAN (Hollow Earth, bruiser, family `burrowing`)
The style: he travels under the board. **Burrow** (T1, escape kind, cd 1): tunnels up to 4 squares (escapeLandingTiles never checks a path,
so walls and units do not stop it) and stays down: STATUS_DEFS `burrowed` (a marker) + `invisible`, 1 round; invisible.onRemove clears
`burrowed` too, so an attack or a reveal brings him up. **Erupt** (T2, physical 120, range 4, `ignoresLineOfSight`, `sneakBonus`, cd 2,
Stagger 1): the `erupt` field runs battle.js `_moleErupt` in _runPostEffects: he surfaces on the free square beside the target nearest
where he dug in, and the target is thrown up (forced applyFallDamage from 2 levels; colossal and push-anchored units are not thrown).
**Cave-In** (T3, aoe 3x3, range 3, physical 110): terrainDeform -1 (a pit) + Root 1.
- Elements: earth resist, light weak. Terrain preference wasteland. Biomes inner_earth + underground_base. POINT_OF_ENTRY Hollow Earth.
- Tree: Tremor Stomp → Fissure / Cryptid Vanish → Ground Slam / Brutal Slam → Quake. Finisher Six Feet Under (the surfacing staging).
- Online: the move and the fall ride the normal displacement + damage paths; `burrowed` is a plain status in the snapshot.
- Probe 11-16: Burrow C3 → D5 under the ground (hidden from P2), Erupt from hiding 454 (ambush + super effective on a mech) + a 3-level
  throw 151 (now 2 levels), he surfaced at E6 beside the foe; Cave-In hit and Rooted; 0 page errors.

- **THE MOLE MAN PASS (2026-11-16, thread cmsg_01XWpxyTn3nnw98znVzKdFjs6WTwrp75qF2F9EKtA11gsH):** (1) Burrow cooldown 1 -> 2: at 1 he
  could dig every turn and never stand on the board (Invisible lasts until his next turn ends). At 2 the race has a readable rhythm: a
  round under, Erupt brings him up, he stands through the other side's next turn. (2) battle.js `spellMovesCaster` counts `erupt`: Erupt
  carries him to the victim's side, so Rooted / Charmed / Roped / Frozen refuse it like every move spell. (3) His surfacing rides the
  escape looks' `dive` path (820 ms, under the board) instead of a 260 ms glide over it, + `VFX3D.fire('teleport', 'nrErupt')` for its dirt.
  (4) LOOKS (three-vfx-effects.js, THE EARTH PASS, "THE MOLE MAN" block; kill-switch EW_DISABLE_EARTH_PASS): Burrow = `_ESC_LOOKS.nrBurrow`
  (soil spray + a torn hole where he went down; his own side sees the soil heave along the tunnel, hideLanding hides it from the foe);
  Erupt = `_EA_CHARGE.nrErupt` (a tremor under the victim through the windup) + `_EA_SIG.nrErupt` (crater, soil fountain, stones thrown
  up round the body, the ones toward the lens fly low) + `_ESC_LOOKS.nrErupt` (his dig-down hole + the dirt where he comes up, seen by both);
  Cave-In = `_EA_SIG.nrCaveIn` (rim stones slide into the pit, rubble drops in, dust rolls out; in `_EA_OWN`, so no spikes).
  Probe 11-16 (real TDM, 0 page errors): Burrow B3 -> D4 hidden, cooldown 2; Erupt from hiding 436 + throw 151 on a Knight, surfaced E3;
  Cave-In hit 3 and Rooted 2 (one resisted); Rooted greys Burrow and Erupt.

### 7. QUETZALCOATL (Technoticlan, tank, family `featheredserpent`; mondo's Aztec king model)
The style: the first unit longer than one square. **Feathered Serpent** (T1, self, cd 2) puts on STATUS_DEFS `serpentForm` (3 rounds):
he is the head, and the body is two `state._deployedObjects` rows (`serpentOf` = his id, `serpentIdx` 0 nearest him, `blocksMovement`,
hp 999, spellId `nrFeatheredSerpent`) laid by battle.js `_serpentRaise` behind him (away from his facing). A walk drags the body
onto the squares he stepped off (finishMoveAt → `_serpentFollow`, the walk's trail); any other arrival far from it lays it fresh
(`_serpentKeepUp` in resolveTileArrival). Every other unit is blocked by it (canOccupy reads deployed `blocksMovement`), and he cannot
pass through himself either. unitResistsDisplace says no to push and pull while it is out. onRemove / his death (map.js death hook)
→ `_serpentDrop`.
- **Obsidian Blade** (T1, physical 90, range 1): Bleed 2. **Coil** (T2, physical 100, range 2, `requiresSerpent` + `serpentCoil`,
  cd 2): the body moves onto two touching free squares beside the victim (`_serpentCoil`), and STATUS_DEFS `coiled` (blockMove, 45 at
  every round end while the king still has the serpent out; `_coilSrcId`) for 2 rounds. Without the serpent: "🐍 Raise the serpent first".
  **Morning Star** (T3, light magic 145, range 5, `dayMult: 1.4`): computeSpellBase multiplies the base while getCurrentCyclePhase() is day.
- three-renderer.js `_buildSerpentBody3D` (a _DEPLOY_3D_BUILDERS row): the Meshy serpent (R2 `Assets/characters/races/aztec/feathered_serpent.glb`,
  it lies along its +z, head at +z) drawn once from row 0, across both body squares, head toward him, ~2.3 squares long; row 1 draws nothing.
- Elements: light + wind resist, ice weak. Biomes ancient + divine. POINT_OF_ENTRY Technoticlan. Tree: Wing Gust → Crosswind / Divine
  Light → Tailwind / Divine Smite → Supernova. Finisher The Fifth Sun.
- Online: the body rows and `coiled` ride the snapshot like any deployed object / status; the guest draws the serpent from them.
- Probe 11-16: raised behind him (C3, B3), the walk C3 → D5 brought the body to D4, D3 (both blocked for others), push refused,
  Coil hit 124 and wrapped E5 / E6 round the foe at F5 (its walk refused), Morning Star base 203 by day vs 145 by night; 0 page errors.

- **THE QUETZALCOATL PASS (2026-11-16, mondo: "work on their spell pools and spell vfx ... unique fun strategic playstyles, but still balanced")**:
  - THE BODY IS HIM. The probe found one basic attack (or any area / beam over it) DESTROYED a body square like a decoy, leaving a broken
    serpent with push immunity and no wall. Now (battle.js, the serpent block): `_serpentKingAt(x, y)` names the king whose body is there;
    a swing (doAttack) or a single-target spell (`_resolveOffensiveTarget`) aimed at a body square lands on HIM; an area catches him once
    through his body (`_applyAoeDamage`, `_aoeSerpentHit`; not at all extra when his own square is in it); a beam crossing it hits him
    (`_beamCellVictims`, callers keep each victim once); `_ownPieceSpared` never lets anything break a body row. The trade: a 3-square
    wall that also makes him a 3-square target.
  - COIL LETS GO when no body square touches the victim any more (`_serpentReleaseLoose` after `_serpentFollow` / `_serpentKeepUp`):
    the coil damages and roots, and then he chooses: stay and squeeze, or walk and free it. It held forever after the body left before.
  - Feathered Serpent cooldown 2 → 3: it was up every round for 25 MP (3-round status, 2-round cooldown); now it sinks for a round
    between casts, the window to push or pull him.
  - Stats: the first pass read POWER 745, #1 of 143 races (the tank median is 1200 HP / 83 M DEF / 46 M ATK). Now hp 1350, mp 120,
    def 160, mdef 85, int 100 (atk 115, spd 90 kept) = 609, mid-tank (crystal guardian 612, robot 611); the walls + push immunity are
    power the number can't see. Morning Star 145 → 125 (the T3 median; 175 by day).
  - VFX (three-vfx-effects.js "THE FEATHERED SERPENT", `_qz*` on `_GO_SIG`, the relayed burst beat): the rise (jade ring + a spiral of
    quetzal feathers), Obsidian Blade (a black-glass sweep with a violet edge, shards), Coil (a jade-and-gold coil winds up the victim and
    squeezes), Morning Star (its own white-gold bolt `_go_bolt_nrMorningStar`; Venus flares over the target, the spear of light in the
    ground on the hit). three-renderer.js: each body square is ringed in its side's colours from the viewer's seat (THE RIOT PASS rims:
    yours cyan-blue, theirs pink-orange; `_buildSerpentBody3D` wraps `_buildSerpentBodyModel3D`).

### 8. THE LIFEGUARD (The Bermuda Triangle / Bayside, support, family `lifesaving`; female only) + THE WOMEN
The style: she saves a life. **On Duty** (T2, self, cd 2) puts on STATUS_DEFS `onDuty` (2 rounds); battle.js `_lifeguardSave` runs in
applyDamageToUnit right after the Martyr's Talisman: the first teammate within 4 of her that takes a killing blow holds on at 1 HP and
is hauled to the free square beside her nearest it (colossal units stay put); the save spends her duty. **Rescue Tube** (T1, `pull`,
allyOnly, range 5, pullDistance 4, cleanse 1, cd 1). **CPR** (T3, heal range 1, 45% max HP, cleanse 2).
- Elements water resist / lightning weak. Terrain water. Biomes tropical + urban. POINT_OF_ENTRY The Bermuda Triangle. Tree: Riptide →
  Tidal Surge / Tidal Blessing → Underdog Spirit / Call of the Deep → Flood. Finisher Red Flag (the wave staging).
- Probe 11-16: On Duty then a 99999 hit on an ally 3 away: it held at 1 HP and was hauled B4 → D4; the duty was spent; Rescue Tube
  pulled an ally 3 and cleansed; CPR healed 603 and lifted Burn; 0 page errors.
- THE LIFEGUARD POLISH (2026-11-16, mondo: "Work on their spell pools and spell vfx ... unique fun strategic playstyles, but still
  balanced"). The playstyle: the zone of safety. She stands a few squares behind the fight; On Duty covers every ally in her 4,
  Rescue Tube pulls a straggler back into that zone, a save lands the ally BESIDE her, where CPR (range 1) reaches it next turn.
  The enemy's answers: kill her first, catch an ally outside her 4, or burst it twice (the watch is spent on the first save), and
  the round On Duty is down. Changes: **On Duty cooldown 2 → 3** (with duration 2 it was up every round: no window to play
  around). **Three Whistles** (new, T4, `nrThreeWhistles`, 90 MP, cd 4, self): every ally within 4 under 50% HP, lowest first,
  is hauled to the free square beside her nearest it (the save's rule: colossal and already-beside stay put; Clash keeps
  formation), cleansed of 1 debuff and healed 15% max HP; refused with nobody to pull in. The trade: it bunches the team for an
  area spell. battle.js `_lifeguardRescueList` / `_lifeguardMassRescue` (buff branch, `massRescue` row field). **RACE_TREE**
  lifeguard = her own four (Rescue Tube, On Duty, CPR, Three Whistles): the old row named Underdog Spirit (humangrit, outside her
  families) and her default kit carried neither On Duty nor CPR; the default kit is now those four + Gills, Water Jet, Whirlpool.
  ai.js buff scoring: On Duty is worth the allies in her 4 the next hits could kill; Three Whistles the allies it would haul (0
  with none). VFX: spells-vfx.md "THE LIFEGUARD".
- INSERVICE (2026-11-16, mondo: "a spell called inservice that is some sort of a team buff (inservice is like mandatory
  lifeguard training ...)"): `nrInservice`, T2 lifesaving warCry, 50 MP, cd 2, radius 2, +1 DEF +1 SPD to every ally in it, her
  too (the Iron Bulwark / Azazel's Forge line). In her pool, not in the default kit (the four rungs stay her own four). Probe
  11-16: 3 allies within 2 buffed, the one 4 away not; VFX = spells-vfx.md "THE LIFEGUARD".
- THE WOMEN (mondo 11-16 "the women look good"): politician, professor and clown are `both` genders now (sprites.js RACE_SPRITE_GENDERS);
  their female Meshy models + sprites are on R2 `Assets/characters/races/<race>/female/` (RACE_MODELS_3D `female:`,
  _CHARACTER_SPRITES_GENDERED; the politician's sprite moved there from _HERO_RACE_SPRITES, which ignores gender). Same spells as the men.

### 9. THE MEN (2026-11-16; mondo: "vampire, zombie, knight, shaman, necromancer, cyborg, ki fighter, mummy, gargoyle, atlantean,
fallen angel, swordfighter, and mime. let's also do merman and incubus")
Fifteen races that only had a woman now have a man too, same spells: Meshy models made + rigged by Claude, on R2
`Assets/characters/races/<folder>/male/Meshy_AI_<key>_Running.glb` + `<key>.png` (merman under mermaid/, incubus under succubus/).
sprites.js: RACE_MODELS_3D `male:` rows, `_NEW_MALE_SPRITES` (read first by getR2RaceSpriteUrl for a male), RACE_SPRITE_GENDERS `both`
for cyborg / mummy / swordfighter / mime / mermaid / succubus (the rest were `both` already but had no male model, so the 3D-only
roster offered only the woman). data.js RACE_PROFILES labelMale: Merman, Incubus. No male Meshy knight existed before (the female
knight + King Arthur only). Probe 11-16: all 15 drawn as 3D models with their own sprites + labels, 0 page errors.

## THE NEW RACES 2 (2026-11-17, thread cmsg_01XWpxyTn3nnw98znVzKdFjsDHFgcJVn5weGXFasUcmtg6 "Brainstorm new characters for every zone")
mondo picked them from the zone characters list (his names, never renamed): Delivery Boy, Librarian (F), Televangelist (the B
concept, purple suit), Influencer (F), Referee, Florida Man, Boltzmann Brain, Wendigo, Karate Frog, Samurai Slug, Cicada Brood.
Each = one race, a signature family of three `nr*` spells (tiers 1-3) + ONE new rule. Data rows sit just above `'lifeguard'` in
every race table (FINISHERS borrow an existing staging sig; RACE_TREE rungs borrowed from their families; prices 300-800).
Homes (POINT_OF_ENTRY / EW_RACE_BIOMES): Downtown x4 (Hero Plaza, University library, Entertainment, Bayside), Football Stadium,
Vatican City, The Singularity, Mount Shasta (Snowy Pass), The Sewers x2 (the TMNT parody), Göbekli Tepe (Leylines bug colony).
The rules (battle.js block "THE NEW RACES 2", before _lifeguardSave; statuses data.js riding / tithe / viral / yellowCard /
dormant / bodiless):
- 🛵 Delivery Boy, THE RIDE-ALONG: Hop On (range 1, `riding`, unit._rideWithId); his next finished walk drops the rider on the
  free square beside him nearest where it got on (`_deliveryDrop`, finishMoveAt). A rider that walks first just gets off.
  Polished 11-17: see "THE DELIVERY BOY POLISH" below (the ride drawn on his back, Doorstep Dash drops too, the capstone).
- 📚 Librarian, THE RENEWAL: Overdue (utility) recasts `state._lastAllySpell[player]` (written at the cast record; never a
  Librarian's own cast, never Mimic/Overdue) through the old Mimic resolver (healPct heals use the row's percent).
- 🙌 Televangelist, THE TITHE: Collection Plate (`tithe`, 3 rounds): `_titheSkim` in applyHealingToUnit takes 15% of every heal
  landing within 3 of him (either team; not his own heals, not heals on him) into unit._plate; Miracle (`spendPlate`) adds the
  plate in spellHealAmountFor (the forecast reads it) and empties it after the heal.
- 📱 Influencer, GOING VIRAL: a `viral` unit shares 30% of every hit with its teammates within 2 (`_viralShare`, after the
  Lifeguard save; shared hits carry `_viralShare` so they never spread). Filter (disguise) is built since THE INFLUENCER POLISH below.
- 🟥 Referee, THE RED CARD: Card = `yellowCard` 3 rounds + Marked; a card on a booked unit (STATUS_DEFS.yellowCard.onApply,
  `refreshed`) calls `_refereeRedCard`: the `exited` status 1 round with unit._sentOff (no door); `_doorExitReturn`'s sent-off
  branch puts it back on the field where it stood, no Stagger. Bosses / cubes are never sent off.
  POLISH (2026-11-17, thread "Polish Referee spells and VFX"): `exited` ends at the round's end, so a red card on a unit still to act
  this round costs it that turn; on one that already acted it is only off the field (untargetable) until the round ends: time it.
  The CPU knows this (ai.js ccDenialValue `yellowCard`: booking = 40, the red card = a hard hold on a unit still to act, 0.3 of it
  on one that acted; findSpellTarget sends a `refereeCard` cast to a booked enemy first). The second card no longer also logs
  "is booked" (applyStatusPayload skips its line when onApply took the status off). A shielded target now says WHY
  (battle.js `_realmShieldLine`: sent off / out through a door / held behind a door / Shadow Realm; it said Shadow Realm for all).
- 📰 Florida Man, TODAY'S HEADLINE: his three rows carry `floridaHeadline`; spellBlockReason greys the two that are not
  `_floridaHeadline(unit)` ("Not today"), a hash of the unit id + round, so the guest's menu agrees with no relay.
  POLISH (11-17, thread "Polish Florida Man spells and VFX"): `_floridaTurnStart` (battle.js, at the start of his activation, after
  the tower damage) says the day's headline over his head ("📰 GATOR TOSS", relayed floating text) and in the log, once a round;
  a unit whose kit lacks the headline spell is told so (no fallback pick: equipping one headline must not make it castable every
  round). Gator Toss got `bonusVsStatus: wet x1.5`, so Hurricane Party (Wet 2 rounds) sets up a later Gator Toss: the headline
  order makes it a plan across rounds, not a same-turn combo. Tested in a VS-CPU match with both leads Florida Men: every cast
  matched its headline, the CPU took the Wet toss on its own. Stats unchanged.
- 🧠 Boltzmann Brain, THE FLUCTUATION: never walks or jumps (`_unitIsBodiless` in unitMoveBlockedByStatus / moveBlockWord
  'Bodiless' / unitMoveBlockKey 'bodiless'; casts that move the caster are greyed too, so its tree has no Phase Walk). Every
  round end (`_nrRoundEnd` in processEndOfRoundStatuses) it appears on a free square 2-4 away, picked by hash. Model = the
  unrigged Meshy file, `clips: {}`, yawOffset PI (its eye looks down -Z in the file).
- 🦌 Wendigo, THE HUNGER: a round in which it dealt no damage to an enemy (unit._fedRound, set in applyDamageToUnit) costs it 8%
  max HP at the round end, never below 1 (`_wendigoHunger`).
- 🐸 Karate Frog, LEAPFROG: `leapOver` (in _runPostEffects + spellMovesCaster) lands him on the square straight behind the target.
  **THE KARATE FROG PASS (2026-11-17, thread "Polish Karate Frog spells and VFX", mondo: "flesh out their unique spells and spell
  animations/vfx and make sure that any new mechanics are tested out and work as intended"):** no rule invented, no number changed
  (his stats sit on the bruiser median, the three rows in line with the T1-T3 strikes). (1) The landing is one picker,
  battle.js `frogLeapLanding(unit, target)` (window): the square straight behind on his line; `blocked` 'off' / 'taken' / 'high'
  (a ledge higher than getUnitJumpClimb over where he stands: the jump rule; drops are free). _frogLeapOver and THE FORECAST
  (forecastSpellPlan, `addMove(unit, …, 'self')`) read it, so the preview shows where he lands. (2) The vault rides the relayed
  escape path `frogleap` (three-renderer.js _ESC_STYLES / _escStyleAt: a squat, 1.25 squares up over the body, a bent-leg landing),
  160 ms after the hit: the old `leap: true` never reached the online guest (the displace relay carries escStyle, not leap), who
  saw a flat glide through the victim. (3) A frog swims: map.js unitIsDeepWaterAdapted lists 'karate frog' (a CPU match had Flying
  Kick carry both frogs into deep water and drown them). (4) Animations: Leapfrog = `roundhouse` (Roundhouse_Kick), Tongue Lash =
  `jab` (the tongue snaps out on it), Flying Kick = `flyKick` (Rising_Flying_Kick, the clip carries him, like Sky Tackle); a rig
  without the clip runs the new `chargeStyle: 'flykick'` path (data field, both charge paths in battle.js; relayed).
  Also fixed: `kickflip` was missing from _ESC_STYLES, so the Skater's ollie fell back to the plain vault.
  Probes (VS CPU, real doSpell, /mnt/project-files/karate-frog-pass/): Tongue Lash 4 → pulled 3 to beside him (269); Leapfrog 325
  + lands behind (Man-at-Arms shrugs off Stagger); Flying Kick 331 + carry + collision 88 + the chain rebound; Rooted greys Leapfrog
  and Flying Kick. Two CPU frogs, 6 rounds of training tempo: 9 casts of all three, Leapfrog sets up BACKSTAB basic attacks (he
  lands behind), 0 page errors. Looks: spells-vfx.md "THE KARATE FROG".
- 🐌 Samurai Slug, THE SLIME TRAIL: every square he walks off becomes Black Ooze (`swamp`) for 2 rounds (`_slugTrail`, finishMoveAt).
  THE SAMURAI SLUG POLISH (2026-11-17, mondo: "flesh out their unique spells ... make sure that any new mechanics are tested out and
  work as intended"). The playstyle: THE SLIME ROAD. The ooze is his: he crosses Black Ooze at a plain step's cost (state.js
  getTerrainMoveCost) and is never Gooed by it (battle.js `_slugOozeProof` in the arrival chain's enterStatus, data.js
  TERRAIN_RULES.swamp.endTurn, ai.js hazard cost); everyone else, his allies too, pays 2 and is Gooed. He lays lanes; the enemy
  crosses or goes round. Answers: fire (the ooze goes up, he is fire-weak), flyers, range (SPD 70), going round.
  Changes: **Slime Slash** + `paintTerrain` (the struck square turns to ooze 2 rounds); it is poison, so THE ELEMENT TERRAINS
  already give ×1.25 when he or it stands in the ooze (a ×1.3 vs Gooed was tried and dropped: stacked to ×1.6, 334 → 595).
  **Salt-Proof Stance** + `slimeRing` (`_slugRing`: the 4 squares round him, walls respected). **Iai Draw** + `slimeLane`
  (`_slugLane`: the squares he charged across, both charge paths). **Ronin's Wake** (new T4, `nrRoninsWake`, 90 MP, cd 4, self,
  diamond 4, 120 physical + Root 1): every enemy standing in Black Ooze within 4. `aoeOnTerrain: ['swamp']` = getSpellAoeArea
  keeps only those squares (`_aoeTerrainFilter`; ui.js getSpellAoeFootprint and ai.js getSpellAoeAreaAI read it too, so preview,
  hit, CPU agree); `_selfNovaEnemyOnly` refuses it with nobody in the ooze. RACE_TREE samurai slug = his own four (the borrowed row
  was Sad Backstory / Plot Armor / To Be Continued / Roll Credits). Stats unchanged.
  Probe 11-17 (real VS-CPU TDM, 0 page errors): walk paints 2 squares, cost 1 for him / 2 for a foe, swamp endTurn null for him;
  Iai Draw slimed its lane; Slime Slash 271, then 360 on the ooze (×1.25); stance ring 4/4 + DEF +2; Wake refused with nobody in
  the ooze, then 282 + Rooted on the foe in the ooze, the foe on grass untouched; a CPU slug cast Wake (2 foes), Iai Draw, Slime Slash.
- 🦗 Cicada Brood, THE WAIT: Dig In = `dormant` (blockMove, onRoundEnd +1 Brood to 3) + Invisible; Screech (`broodSpend` 45)
  adds 45 a stack in the plain AoE resolver (`_broodSpend`), spends them and ends Dig In.
- 🦗 THE CICADA POLISH (2026-11-17, thread "Polish Cicada Brood spells and VFX", mondo: "flesh out their unique spells and spell
  animations/vfx and make sure that any new mechanics are tested out and work as intended"). Found in a real VS-CPU battle:
  (1) THE STACKS NEVER GREW: processEndOfRoundStatuses only runs the onRoundEnd of keys in state.js `_STATUS_EFFECT_IDS`, and
  `dormant` is not one. Now battle.js `_cicadaBrood` runs STATUS_DEFS.dormant.onRoundEnd from `_nrRoundEnd` (do NOT also add
  dormant to that set: it would tick twice, and the round-end camera would dive onto a unit the enemy cannot see).
  (2) STUCK IN THE GROUND: an attack / offensive spell / reveal took Invisible off but left `dormant` (no move, still stacking).
  invisible.onRemove clears dormant now (the Gator's Submerged + the Mole Man's burrow pattern); the banked stacks stay.
  (3) THE KIT: RACE_TREE held four borrowed rungs (Corrosive Splash + Rot outside its families) and raceDefaultKit gave neither
  Buzz nor the T3; now Dig In, Buzz, Chorus, Swarm Signal. (4) THE NAME: the sonic family has a T2 `raceScreech` "Screech" in
  the same pool and the menu finds a spell by its name, so the T3 (`nrScreech`, id kept) is CHORUS (a brood's song).
  ai.js: Dig In is worth 35-70 + 25 a missing stack while no enemy is in Chorus' reach (0 at 3 stacks / dug in); Chorus scores
  its banked bonus. hud.js: the BROOD n/3 chip. Numbers unchanged (Chorus 90 +45 a stack = 225 at 3, Deafening Wail 125 no
  cooldown is the line; it pays three idle rounds and an enemy that saw the dig knows the square). VFX: spells-vfx.md
  "THE CICADA BROOD".
Models: /mnt/project-files/new-races-2/models (concepts, run.py). The Wendigo had 10 stretched triangles from a claw to the foot
(degenerated, edge > 0.15 m) and the Samurai Slug's tail was skinned to the legs (blended to Hips for z < 0.32, y < 0.85);
originals in models/orig/. R2: `Assets/characters/races/<slug>/<gender>/Meshy_AI_<slug>[_f]_Running.glb` + `<slug>.png`
(cut from the Meshy thumbnail), then the same night `<slug>_px.png` = 128x128 Sprite AI restyles of the concepts (models-assets.md "THE PIXEL SPRITES FROM SPRITE AI"; the Wendigo from its model thumbnail, its grey concept background would not cut; brain, cicada, slug and wendigo re-rolled with `palette_extras: 0` because the first roll drifted their colours). Not done: VFX polish per spell (they use the generic family looks), sprites restyle, NPC
residents in their zones.

## THE DELIVERY BOY POLISH (2026-11-17, thread "Polish Delivery Boy spells and VFX"; mondo: "flesh out their unique spells and spell animations/vfx and make sure that any new mechanics are tested out and work as intended")
What was wrong: the ride did not show (the ally stood on its own square through his whole walk, then jumped from there);
his RACE_TREE row was borrowed rungs, so a default or CPU Delivery Boy carried none of his own spells (no Hop On); the CPU
had no idea what a ride was for; a rider knocked away still teleported back to him; Doorstep Dash dropped nobody.
- THE RIDE ON SCREEN: three-renderer.js THE RIDE-ALONG (looks only): while he travels (walk, dash) the Riding ally hops up
  onto his back (from the square it stood on, `rec.home`), sits piggyback (the chair sit, no straddle), turns to face his
  way at once, rides the path; battle.js `_deliveryDrop` hops it off from HIS square (`nrHopOn:drop` look). finishMoveAt
  runs as the walk STARTS, so the hop off waits for the walk tween (`_walkAnimEndAt`, like the ledge-drop damage).
  Probe: `window._rideAlongProbe()` (rider + carrier 3D positions). Fog: an enemy carrier's rider shows only where the viewer sees him.
  Kill switch `window.EW_NO_RIDE_ALONG`.
- RULES (battle.js "THE RIDE-ALONG"): Doorstep Dash drops the rider too, beside him at the victim, after the slide (both
  charge paths: `_runPostEffects` and the chase-cam `_runCharge`). A rider more than 1 square (any way) from where he set
  off was knocked off: it stays where it is. A pinned body never rides (`_deliveryRideBlock`: Rooted, Charmed, Roped,
  Frozen, Stoneform, Climbing, Exited, Captured; and colossal bodies, the shove rule): Hop On on one is refused, a rider
  that became pinned stays put.
- THIRTY MINUTES OR LESS (new capstone, tier 4, cd 4, `rideAlong: { max: 2 }` + `timedStatBonus` +1 MOV): up to two allies
  beside him (8 squares, most hurt first) climb on at once (`_deliveryLoadUp`); refused with nobody beside him.
- HIS OWN TREE: `['nrHotAndFresh', 'nrHopOn', 'nrDoorstepDash', 'nrThirtyMinutes']`.
- THE CPU (ai.js "THE RIDE-ALONG"): Hop On / the capstone score the best drop his walk can give (`_rideBestAI` over his move
  tiles, `window._deliveryDropPreview` = the engine's drop square): a hurt rider (< 45%) = the hits it leaves behind, a
  healthy one = squares gained on the nearest enemy; 0 when he cannot walk after the cast. With a rider aboard, scoreMoves
  adds the best ride walk (90 + its value). In a 3-round CPU-vs-CPU probe both CPU Delivery Boys cast Hot and Fresh and
  never Hop On (no ride beat their other picks); the ride itself is proven by hand.
- Stats unchanged (support median). Proof: /mnt/project-files/delivery-boy-polish/.
- **THE BOLTZMANN BRAIN PASS (2026-11-17, mondo: "flesh out their unique spells and spell animations/vfx and make sure that any new
  mechanics are tested out and work as intended")**, thread cmsg_01XWpxyTn3nnw98znVzKdFjsH9oWgzPy7wwhJEhrsf2fQY:
  - OBSERVER EFFECT (new, `nrObserverEffect`, tier 1, 25 MP, 1 AP, cd 2, self `buff`, `observe: true`, status `observed`): the one say
    the player has over the fluctuation. At this round end it stays on its square (`_boltzmannFluctuate` spends the status there; a
    1-round status otherwise lives until the caster's next turn ends and held it through TWO round ends, which with cd 2 = never
    moving). It skips the one-spell cap (`spellSkipsCastCap`), so hold-and-shoot is one turn (cast it first: a damaging spell ends the turn).
    CPU (ai.js, the buff scorer): casts it first (score 400+) when the square is a perch: an enemy within 5, none within 2, the hits
    coming under 40 % of its HP, AP for a shot after. Seen in a real CPU match: Observer, then Vacuum Collapse, held one round end.
  - THE JUMP: lands on a SAFE square when there is one (no lava / deep-water tick, no enemy zone status: predictMoveHazardDamage +
    predictZoneStatusesAt; hidden traps not looked at, that would leak them). The log line is `actor`-tagged and fog-checked like
    any line with squares in it; the look is two fires (`nrFluctuation:out` / `:in`), each fog-gated on its own end (the legacy
    teleport drew both ends for anyone who saw either).
  - Dead picks out: Phase Walk + Dimensional Fold (both move the caster: always greyed 'Bodiless') in RACE_SPELL_EXCLUDES.
  - Existential Dread cooldown 2 -> 3 (the T2 mass-fear median: Death Rattle, Treeline Scream, KNEEL; Feared = cannot act).
  - Stats kept: POWER 548, #92 of 154 (median 563).
  - Proof + probes: /mnt/project-files/boltzmann-brain-polish/ (probe/p3_show.js = frozen-clock looks + the rules in a CPU match).


## THE HAUNTED DOLL (2026-11-17, thread "Build Haunted Doll spells and VFX"; mondo OK'd the kit and asked for "some sort of wind up spell like those dolls where you pull the string and it says or does something")
The model + 128 px sprite came first (PR #1910, models-assets.md "THE NEW CHARACTERS, 11-17"); this made it a race. Rows sit
just after the Cicada Brood in every race table (anomaly/unholy, class assassin, magic, fragile + quick: HP 880, INT 150,
SPD 160; psychic resist, fire weak; home The Haunted House; price 450; finisher borrows possessedPhoto). Its own family
`hauntedtoy`; RACE_TREE = its four. Rules = battle.js block "THE HAUNTED DOLL" (before LEAPFROG):
- 🪆 NOBODY'S LOOKING (`_dollCreep`, from `_nrRoundEnd`): at every round end, if no living enemy within 5 has it in its FRONT
  cone (`_dollWatchedBy` = getAttackArc(doll, e) === 'front'; a Blind / Asleep / Stunned enemy is not watching), it creeps up
  to 2 cardinal squares toward the nearest enemy (free squares, a climb of 1, edge walls respected) and turns to face it.
  Watched = "👁 WATCHED", it stays. Pinned (Rooted, Charmed …), Clash, exited/captured = no creep.
- Pin Prick (T1, 70 magic, r4, `voodooSelf: 0.3`): `_dollPin` (in _runPostEffects) puts the existing Voodoo status on the
  victim tied to the doll (`allyId` = the doll) for 2 rounds with its own share: payload `echo` -> unit `_voodooEcho`, read by
  `_procLinks` (other Voodoo keeps STATUS_DEFS.voodoo.linkEcho 0.5). A kill hit leaves no status.
- Play With Me (T2, swap, r3, cd 2, enemy only like Infernal Waltz, `faceAway`): after the swap the enemy is turned with its
  back to the doll (the real facing, state-synced). An ally swap was in the first proposal; enemy-only is what shipped (the
  swap targeting, forecast and CPU are built per side; say so if he wants allies too).
- Pull My String (T2, self buff, cd 2, `pullString`): `_dollStringLine` = _nrHash(id + round + 'string') picks one of four
  lines (host + guest agree, like the Florida Man's headline); `_dollPullString` plays it: "Let's play!" heal 25% max HP;
  "Will you be my friend?" Charm 1 round on the nearest enemy within 3; "Hug me!" resolveForcedSlide pulls the nearest enemy
  within 4 to its side (no boss/cube); "I'm going to kill you." 150 + spell power magic on the nearest enemy within 4
  (_applyAoeDamage on its one square). A line with nobody in reach falls back to "Let's play!". The lines are Claude's text.
  ai.js plays it blind (85 with an enemy in 4, 20 without, + up to 80 when hurt); it never peeks at the line.
- Look Behind You (T3, 150 magic, r5, Feared 1, `chargeToTarget` + `blinkBehind` + `unwatched`): only on a target NOT looking at
  the doll (spellTargetUsableOn + a doSpell refusal "X is watching — … needs it to look away."); chargeLandingTile returns
  `_dollBehindSquare` (the square at the target's back) when free, else the usual side square.
- THE STOP-MOTION (three-renderer.js, unit model mixer): a model def's `stepFps` (the doll: 9) banks the frame time and advances
  the mixer in steps, so every clip jerks like a puppet; the board tweens stay smooth. Kill-switch window.EW_NO_STOP_MOTION.
  heightRatio 0.72 (a child-sized doll).
Online: all host-side; the creep path rides the relayed animateDisplacementPath, its footprints + every look ride fireGeometry
(relayed). Proof: /mnt/project-files/haunted-doll/ (probe.js = a real VS-CPU TDM, a doll on each side; haunted_doll_proof.jpg;
cpu_log.txt). Measured 11-17, 0 page errors: Pin Prick put Voodoo (echo 0.3, tied to the doll) on the foe, and a hit on the doll
echoed back on it; Play With Me swapped and left the foe with its back to the doll (arc 'back', not watching); Look Behind You
was refused on a foe facing the doll ("is watching") and then landed behind a foe looking away, 303-340 + Feared; Pull My String
played all four lines (heal +310 = 25%, Charm, a pull from 3 to 1 square, 298-336 damage). In 5 CPU rounds the CPU doll crept
(2, 2, 1 squares) on rounds nobody watched it, refused LBY on a watcher and cast it on a foe looking away. Probe gotcha: a
script that calls doSpell again during a charge spell's cinematic gets a second cast (the once-a-turn mark lands at the end of
the deferred charge); the UI and the CPU wait for _actionExecuting, so players cannot, but a harness must wait too.
## THE INFLUENCER POLISH (2026-11-17, thread "Polish Influencer spells and VFX"; mondo: "flesh out their unique spells and spell animations/vfx and make sure that any new mechanics are tested out and work as intended")
- THE SHARE FIX: `_viralShare` passed the hitter's type / STAB / ATK into each mate's share (a 154 hit shared 347 "super effective").
  The share is now a flat 30 % of the damage dealt: no sourceUnit, `typeEffect:'neutral'`, ignoreArmor; the kill credit goes
  through `a._lastDamageSourceId = src.id`. Multi-hit casts: one log line per mate ("… (9 hits)"), via a per-mate sub-sink
  `sink._viral[id]` that `_multiHitLogFlush` flushes. `state._lastViralHitId` = the last viral unit hit (Ratio reads it, because a
  killing hit or a status wearing off in the same cast must not lose the spread).
- FILTER (tier 2, beside Sponsored; `filterSwap`): a single ally within 4 and the NEAREST living ally of ANOTHER race+gender (no
  boss, cube or summon; `_influencerFilterPartner`) trade looks for 2 rounds (`filtered` status on both, `_filterLookId/Race/Gender`).
  Both halves end together (shared `_stFresh` + the higher count), so two identical faces never stand on the board. No partner =
  refused before any cost ("Filter: no ally of another race to swap faces with."). THE DRAWN UNIT: battle.js `ewDrawnUnit(unit,
  viewer)` returns, for the OTHER seat only, a copy wearing the partner's race / gender / appearance / sprite / portrait / types;
  sprites.js portraits + map sprite, three-renderer.js (model, creator rig, plate race, the rebuild hashes carry `flt:`), hud.js
  race line + types and `unitDisplayName` all read it. Own side sees the truth. Known, on purpose: the 🤳 status badge stays
  visible to the enemy (the honest read + counterplay); inspector stats are not disguised; log lines name the disguise for
  everyone. Kill-switch `window.EW_NO_FILTER_LOOK = true`.
- RATIO'D (tier 4, new; `viralSpread {radius 2, duration 1}`): MEDIUM light magic hit at range 5; on a Viral target every
  teammate within 2 also goes Viral for 1 round (`_influencerRatioSpread`, in `_runPostEffects`). The kit is now Selfie Flash →
  Go Viral → Sponsored / Filter → Ratio'd (RACE_TREE; the borrowed popstar rungs left).
- THE CPU (ai.js): Go Viral = 55 per foe mate within 2 (0 alone / already viral); Filter 35 (+55 when either half is a healer, 0
  with no partner); a hit on a viral foe adds the share per mate, Ratio +45 per mate it would spread to; `getTargetPriority`
  judges a filtered foe by the unit it LOOKS like (what a player sees).
- Proof (VS-CPU TDM, 0 page errors; /mnt/project-files/influencer-polish/): Selfie blinds; Ratio 163 on the viral target, 49 flat
  to each mate, 2 mates go Viral; Sponsored +2/+2; Filter refusal costs 0 MP; enemy view draws the Influencer as the Catgirl and
  back, own view real; all wear off; the CPU cast Filter and Ratio itself.

## THE WENDIGO PASS (2026-11-17, thread "Polish Wendigo spells and VFX", mondo: "flesh out their unique spells and spell animations/vfx and make sure that any new mechanics are tested out and work as intended")
- THE PLAYSTYLE: a hunter that has to keep eating. Rend (Bleed 2 rounds) sets up Feast, which now carries
  `bonusVsStatus: { status: 'bleed', mult: 1.3 }` (the engine's own status-combo rule: "⚗ Combo! … ×1.3", +2 AP the first time
  in a turn), and the bigger bite heals more (60% of the real HP taken). Frost Howl Slows + Fears the ring round it: the
  frightened flee slowly, so the Wendigo runs them down next round to feed. Proved in a VS-CPU board: Rend 350 + Bleed; Feast on
  the Bleeding target 548 (heal 329) vs 380 (heal 228) on a clean one; Frost Howl 194 + 224, both Slowed + Feared.
- THE HUNGER CHIP (hud.js `_hrlgStatusChips`): the Wendigo always wears FED (green) or HUNGRY (red) in its status chips, title
  = the HP the round end will take. Reads `unit._fedRound` against `state.round` (rides the state sync, so the guest reads it too).
- THE HUNGER'S LOOK: `_wendigoHunger` fires `_sigVfxGeom('wdHunger', …)` (fireGeometry, relayed by online.js, fog-gated).
- Stats: HP 1350 → 1250 (POWER 887 → 862 = the median 811 + 6 %; a fed Wendigo pays no tax, so it sat too high at +9 %).
- THE LOOKS (three-vfx-effects.js "THE WENDIGO'S LOOKS", after the Skater's; kill-switch `window.EW_NO_WENDIGO_VFX`): bone,
  frost, old blood, one mark per piece in the viewer's seat colours. Rend = three icicle claws raking across the body facing the
  lens (`hitMs` 190), ice chips + blood; Feast = an antlered skull's two rows of bone teeth closing on the body (`hitMs` 260),
  a bigger blood burst when the target was Bleeding, the stock drain hop home; Frost Howl = four scream rings out of its head
  tilting down over the reach, the snow blown out flat, the reach edge once in the seat colour, frost mist per square (aoe
  `geom3D`); the Hunger = frost ribs showing on its chest, dark wisps spiralling in, a seat-colour ring closing under it.
- Probe recipe: /mnt/project-files/wendigo-pass/probe/ (wd.js = the VS-CPU board, every cast + the real round end; show.js = the
  looks on a frozen clock).
- **THE LIBRARIAN PASS (2026-11-17, thread "Polish Librarian spells and VFX"):** (1) THE LOADED BOOK: Overdue ran the old Mimic
  resolver (a flat dmg + power hit on one unit; an area spell, a stat raise or anything with its own branch fizzled, no look). Now
  every Overdue row on a team takes the borrowed spell's whole shape when a teammate casts (battle.js `_overdueLoad`, called at the
  cast record; keeps its own id / name / tier / AP / cooldown, the borrowed row comes from the teammate's own kit so its upgrades
  ride), so menus, range wash, forecast and the CPU read the real spell; doSpell casts a copy under the borrowed id
  (`_overdueCastRow`, `_overdueOf`) so the spell's branch and VFX run. Cooldown + once-a-turn slot keyed on Overdue
  (`_spellBookKey` in getSpellCooldownRemaining / _markSpellUsedThisTurn / the doves). Price = the borrowed MP, at least 50.
  Not renewable (`_overdueEligible`): passives, basics, Overdue / Mimic, Submerge / Coil; the Florida Man headline lock is dropped.
  Greyed "📚 Nothing to renew" until a teammate casts; state._lastAllySpell resets at match start. (2) Shush cooldown 0 -> 2 (every
  pure silence is cd 2; at 0 one foe stayed silenced for 25 MP a turn). (3) LOOKS (three-vfx-effects.js "THE LIBRARIAN", kill-switch
  EW_NO_LIBRARIAN_VFX; PSX Mega Pack books `lib_book` / `lib_open_book` in three-renderer _MISC_GLB): Overdue `aura` (book over her,
  pages turn, RENEWED card), Shush `impact` (rings pulled in, book slams shut, SHHH), Late Fee `bolt` (hardback thrown, date-due
  slips, LATE FEE stamp; OVERDUE stamp + red ring on a Silenced foe). Probe 11-17 (real TDM, 0 page errors): Shush silenced, cd 2;
  Late Fee 557 on the silenced Knight vs 343 plain; Overdue renewed Hurricane Party (3 foes hit + Wet, 75 MP, cd 3) and Sponsored
  (+2 ATK/INT on the ally). Proof /mnt/project-files/librarian-polish/.

## THE POPE (2026-11-17, thread cmsg_01XWpxyTn3nnw98znVzKdFjsNqsMAutYPM6qbM24DRQHKz)
mondo's kit, word for word: "Popemobile can stay, axe the other 2. Let's do Thoughts and Prayers, a small healing and regen
spell. Celibacy, which prevents an enemy from summoning (counter to antperson and ringmaster, etc.), and does damage per every
summon the enemy has on the map. Excommunication which removes an enemies buffs a does damage." No passive rule (Infallible was
not approved, not built). Race 'pope' (human/divine, support, Vatican City, light resist / psychic weak, finisher White Smoke).
- nrThoughtsAndPrayers T1: heal 10 % + regen 2, range 3.
- nrPopemobile T2: a dash on a STRAIGHT LINE only (`straightLine: true`: range tiles = caster's row + column, an off-line aim =
  'range'), 4 squares, then the bulletproof glass: a 150 shield (`selfShieldAfter`, through spellShieldGainFor) kept on
  `unit._popeGlass`; whatever is left is taken off when the Pope's next activation starts (battle.js `_popeGlassEnds`).
  The ride: `_RIDE_CASTS.nrPopemobile` mounts him standing (`_MOUNT_VEHICLES.popemobile`, `stand: true`, file nose = -X so
  `yaw: PI/2`) in R2 `Assets/world/props/meshy/popemobile.glb` (Meshy, catalogue row `popemobile`).
- nrExcommunication T2: `purgeFirst` (strips buffs, raised stages and shield like Annihilation) then 100 light.
- nrCelibacy T3: 60 light + `summonPenalty: 55` per summon the target's side has on the map (`state.turrets` summon/zombie/
  turret rows; `_popeSummonCount`), and status `celibate` 2 rounds: `spellBlockReason` blocks every summon spell
  (`_isSummonSpell`: summonUnit / raiseDead / deployTurret / summonDef) with "⛪ Celibate". AI: the damage guess adds
  `_popeSummonBonus`; ccDenialValue values celibate only on a target that has summon spells and is not immune.
- Looks: Meshy pope2 rig, idle/walk = 100STYLE ArmsBehindBack (lib 6); Celibacy plays MAL5 Finger_Wag_No (`animClip.ts` is
  honoured since this PR). VFX (three-vfx-effects.js "THE POPE"): a gold cross + halo over the healed, church doors shutting on
  the excommunicated, a padlock over the celibate with small padlocks flying in from each enemy summon, a glint on the glass.
Proof: /mnt/project-files/pope-race/proof/.
- **THE FLOATING BRAIN (mondo 11-17, "can we name it something else ... Floating Brain, Sentient Brain ..."):** the Boltzmann Brain shows
  as **Floating Brain** (RACE_PROFILES label, the race blurbs in ui.js + party-builder.js, the fluctuation family's names). The race id
  stays `'boltzmann brain'` (saves, server lists, R2 folders, every table key); code comments keep the old name.

## THE NINJA (2026-11-17, thread cmsg_01XWpxyTn3nnw98znVzKdFjsHLkqP9JfLhbVUrP2feEoYY "Build Ninja spells and VFX")
mondo had the Meshy models made (male + female, the woman in a sexy ninja costume, NO weapons; PR #1910) and OK'd the kit proposal
in the thread, adding "a ninja clone ju jitsu spell where he makes a bunch of clones and they all attack, kind of like catgirl's
ninefold scratch". One race, both looks (`'ninja'`, sprites.js gender 'both'; the man's sprite in the race tables, the woman's in
_NEW_FEMALE_SPRITES; R2 `Assets/characters/races/ninja/{male,female}/`). Assassin, home Downtown (the rooftops), family `ninjutsu`.
THE RULE, KAWARIMI (status `substitute`, battle.js block "THE NINJA" before the Tech CEO): while Substituted, the first enemy blow
aimed at him (the enemy acting now; burns / poison / zone ticks never) lands on a log, no damage, no status; he reappears on the free
square straight behind the attacker, facing its back (`_ninjaBehindAttacker`: straight behind first, never in front), so his next
basic attack on it is a Backstab under the facing rule. The rest of that same attack (`_protectActionSeq` key on
`unit._kawarimiKey`) keeps hitting the log: a multi-hit's later hits, a shove (`_runPostEffects` push skipped).
The four: Shuriken (T1, multiHit 3 x 32, range 4), Kawarimi (T2, self, cd 3), Shadow Step (T3, 140, range 4, cd 2,
`blinkBehind`: doSpell blinks him to `ninjaShadowLanding` = the free square beside the target most behind its FACING, then strikes;
from the back arc the hit is x FACING_BACK_DMG_MULT through calcSpellHitRiders `backMult`, the forecast reads the same landing,
no range falloff; nothing free behind = beside it, no Backstab; nothing free at all = refused), Clone Jutsu (T4, multiHit 8 x 52,
range 3, cd 3; ~ Ninefold Scratch's 414). `ownHitFx` (+ `hitLeadMs`) on a multiHit row: _applyMultiHitDamage fires
'<id>:hit' through fireGeometry per hit and never re-fires the bolt. CPU: ai.js values Kawarimi like Protect (threat x 0.6).
Probe /mnt/project-files/ninja-race/probe_ninja.js (NINJA_CPU=1 = a CPU ninja plays 4 rounds).

## THE CURSED TV (2026-11-17, thread "Build the Cursed TV character"; mondo: "a Cursed TV. It would roll around on a roller, and have tv static on it for its idle, and change channels for its spells, and also have a haunted remote that could rewind and have an enemy retake the damage they took the last round ... the emergency broadcast with the colored lines"; he OK'd the kit 11-17)
- Race `'cursed tv'` (label Cursed TV, types anomaly + tech), caster, family `cursedtv` (+ haunted, lightning, glitch), lightning
  resist, water weak, RACE_JUMP 1 (a cart climbs one step), RACE_KITS reach 2 (the basic attack is a jolt down the power cable;
  `basicAttackKind: 'magic'`), stats first pass: HP 900, MP 210, INT 175, MDEF 120, SPD 140 (frail and quick). Finisher "Off the
  Air" borrows the corruptedSave staging. Price 450, homes The Haunted House (attic) + urban.
- **THE TAPE:** battle.js `applyDamageToUnit` adds every point a unit takes to `u._tapeNow`; `_nrRoundEnd` rolls it into
  `u._tapeLast` (the round end runs before the status ticks, so a Burn at the round end is on the NEXT round's tape). Plain numbers
  on the unit: they state-sync to the guest, nothing to relay.
- **Rewind** (`rewindTape: 0.4`): a TINY base hit (40), then last round's tape again as a second EXACT hit (THE REPLAY's apply: no
  DEF, no multipliers, the caster credited), capped at 40% of the victim's max HP (`_tvTapeAmount`). The tape is read BEFORE the
  base hit lands. Only an enemy with tape is a target (spellTargetUsableOn), the button greys `📼 Nothing on tape` when no enemy has
  any (spellBlockReason), doSpell refuses a tapeless target before any cost. The forecast shows the replay (tag 'rewind').
- Static Burst (T1, range 4, 80 lightning magic + Blind 1), Emergency Broadcast (T2, self nova radius 2, 90 sonic magic + Silence 1,
  CD 3), Fast Forward (T2, ally or self within 4, +1 SPD stage + Quickened +1 MOV 2 rounds, CD 2). Each row's `animSlot` picks the
  channel clip (tvStatic / tvBars / tvFF / tvRewind; models-assets.md "THE CURSED TV").
- VFX = three-vfx-effects.js "THE CURSED TV" (after THE HAUNTED DOLL; kill-switch `window.EW_NO_TV_VFX`): channel cards stand BESIDE
  the unit, screen right at chest height (over the head they sat under the DOM nameplate and could not be seen) (bars + EMERGENCY BROADCAST, the blue VCR screen with FF / REWIND), static on the victim, side rings (own cyan-blue /
  enemy pink-orange), Broadcast's three rings in the bar colours. All through `_spell3DGeometry` + SPELL_MAP (relayed like every cast).
## THE VIRUS (2026-11-18, thread "Design the Internet zone units"; mondo: "i like the virus concept but I would want to give it unique animations and individual moving parts similar to the seraphim or cursed TV"; he OK'd the plan 11-18 and said Payload "sounds similar to hexed", so the Payload never reads the carrier's actions)
- Race `'virus'` (label Virus, types anomaly + tech), specialist, family `malware` (+ computerhacking, glitch, internetaddiction),
  poison + lightning resist, water weak, a SKY_RACE (map.js + ui.js codex list), RACE_KITS reach 2 (`basicAttackKind: 'magic'`,
  a lash of code), stats first pass HP 780, MP 220, INT 180, M.DEF 160, SPD 90. Finisher "Format C:" borrows the corruptedSave
  staging. Price 450, POINT_OF_ENTRY The Internet, biomes neon_city + astral.
- **THE PAYLOAD** (battle.js "THE PAYLOAD", STATUS_DEFS.payload, both sides see it): does nothing on its own. `_nrRoundEnd` ->
  `_payloadSpread`: every carrier copies it to each teammate next to it (Chebyshev 1) that has none, 2 rounds. When one runs out
  (`_tickAllStatusDurations`) it goes off: `_payloadBurst`, PAYLOAD_BURST_DAMAGE 70, DEF ignored, the Virus credited
  (`unit._payloadSrcId`, an id). Plain status + id on the unit: state-syncs; the copy/burst VFX go through `_sigVfxGeom`
  (fireGeometry, relayed).
- Worm (T1, range 3, 70 poison magic + Payload 3). Self-Replicate (T2, summonUnit `replica`: move 3, bite 40 + Payload, 2 hits,
  `summonDef.burstStatus` = when it goes down every enemy next to it gets a Payload (`_summonBurst` in damageTurretAt), CD 3).
  Ransomware (T3, range 3, Silence 1 + Jammed 2; `mpDrainVsStatus { status: 'payload', mp: 40 }`, CD 2). Zero Day (T4, barrage,
  self nova radius 5, through cover, `hitsStatusOnly: 'payload'` = only carriers (every hitsWetOnly check reads it too:
  _barrageTargets, the aim tiles, the menus, hud.js, ai.js), 110 + spell power, then that carrier's Payload goes off; refused
  `🦠 No Payload out` with none on the board, CD 3).
- THE CPU (ai.js): a fresh Payload = +40 and +35 per teammate next to the target; Zero Day values each carrier's burst.
- VFX = three-vfx-effects.js "THE VIRUS" (kill-switch `window.EW_NO_VIRUS_VFX`): Worm's wriggling code thread, the Replica's green
  pop, the RANSOM.EXE window beside the victim (reuses the TV's `_tvxPanel`), Zero Day's rings, 'nrPayload:copy' / 'nrPayload:burst'.
- Not done yet: Virus natives in The Internet's district C (`docs/areas/internet/districts/C.js` c.native), the balance loop.

## THE STREAMER + E-GIRL (2026-11-18, mondo approved the kit; thread "Internet units")

One race (`streamer`), like the Priest + Nun: the male is the Streamer, the female the E-Girl (`labelFemale`). Human + Tech,
specialist, home The Internet. Resists sonic, weak to light. Basic attack: melee (the keyboard slam).

- **THE VIEWERS** (battle.js THE VIEWERS): `unit.viewers`, 0 to 10, a plain number (rides the state sync). +1 per hit it lands on
  an enemy, +2 per KO, +1 when one enemy hit takes 15 % of its max HP or more (the clip); going down halves it. HUD chip VIEWERS n/10
  + the nameplate badge. A spending row casts a copy with the count baked in (`_streamCastRow`, the spellWeatherResolved pattern);
  `_viewersSpendNow` empties the count once every refusal has passed, and its own hits earn nothing (`_viewersHold`, cleared at
  finishAction). Row keys: `viewersMarkAt`, `viewersHealPer` + `viewersSpdAt`, `viewersDmgPer` + `viewersFearAt`, `viewersSpend`,
  `viewersMin` (refused + `spellBlockReason` "Need N viewers"), `viewersGain` (Uwu). The CPU scores the baked copy (ai.js scoreSpell).
- Shared: Clip It (T1, lightning, Marked at 5+), Donation Goal (T3, healAll radius 2, 20 HP per viewer, +1 SPD stage at 5+, needs 1),
  Raid (T4, sonic 3x3 within 5, +10 % per viewer, Feared at 8+, needs 3).
- Streamer only (RACE_GENDER_SPELLS): Rage Quit (barrage round him, Stagger, then Invisible: `selfStatusAfter` now works on any kind,
  not only dashes), Speedrun Strat (dash 4). E-Girl only: Uwu (Charm + 1 viewer), Gifted Sub (Protect 1 + Regen 2).
- Checked in a test match: Clip It +1 viewer and Marked at 6, Donation Goal at 6 healed 120 each and +1 SPD stage, Raid at 9 did
  ~400 and Feared both, Rage Quit staggered + cloaked, Uwu charmed + 1 viewer, Gifted Sub gave Protect + Regen.
- Looks (CHANGED same day, mondo: "make it like the other units where the meshy one is the default but i can still select this
  look from the character creator or dev settings"): the DEFAULT is now two rigged Meshy models from the approved concepts
  (sprites.js RACE_MODELS_3D.streamer, R2 Assets/characters/races/streamer/male/Meshy_AI_streamer_m_Running.glb +
  female/Meshy_AI_egirl_f_Running.glb). The MPFB creator looks stay as RACE_CREATOR_LOOKS.streamer (the party builder's race look)
  and RACE_REMADE_LOOKS.streamer (Settings > Developer > Remade Race Looks); 'streamer' left EW_CREATOR_LOOK_RACES.
- VFX: three-vfx-effects.js THE STREAMER + E-GIRL (stream purple, side rings, pop-up windows beside the body). Kill-switch
  EW_NO_STREAMER_VFX.

## THE V-TUBER (2026-11-18, mondo approved the kit + picked the pop idol look; thread "Internet units")
- Race `vtuber`, label V-Tuber, female only for now. Tech + Anomaly, caster. HP 820 MP 240 ATK 30 DEF 70 MDEF 150 INT 185 vis 3
  crit 20 SPD 100. Resists lightning, weak to water. Basic attack range 2, magic (passive `heartBolt` = basicAttackMagic).
- THE PROJECTORS (new rule): Holo Projector (deployTurret, `projector: true`, `turretHpPct: 0.2` = HP is 20 % of her max HP,
  turretDmg 0, range 3, 2 at a time, a third replaces the oldest) puts a state.turrets row that never shoots
  (processTurretVolleys skips it) and enemies can break (damageTurretAt). battle.js vtProjectorsOf(unit) lists hers;
  doorCastOrigins now also returns each projector as an origin `{x, y, z, projectorId}`, and every gate that read
  `castFromDoors` reads `_castsFromAfar(unit)` (a door under The Long Way Round OR a projector): spellAimProblem, doSpell, the
  basic attack (doAttack) and getAttackTiles (projector reach lights too). A projector origin carries NO rear-attack rider (doors
  still do: `_doorRearCast` / `_doorAttackOrigin.projector`). Line spells (Kawaii Beam) fire from her own square (lines are
  directional from the caster; not routed through origins). A shot from a projector fires `vtProjector:fire` (a cyan streak).
- Spells: Kawaii Beam (T1 line 3, light magic 70), Holo Projector (T2, CD 1), Scene Change (T2, new kind `projectorSwap`: aims at
  one of her projectors, any distance, fogExempt, ignoresLineOfSight; she and the projector trade squares), Lo-Fi Loop (T3, Sleep
  1, range 4, CD 3), Collab Stream (T4 barrage radius 1 with `projectorPulse`: _barrageTargets also takes enemies within 1 of any
  projector, each once; `pulseAllyStatus` Regen 1 on allies in any ring; the preview/glow tiles add the rings; CD 3).
- AI (ai.js): a projector is worth 60 + 70 per enemy within 4 of its square; Scene Change scores when more enemies crowd her than
  the quietest projector (more when hurt) and aims at that projector.
- Finisher Graduation (borrows farewellTour). Family `vtubing` (signature, idol cyan).
- Look (CHANGED 11-18, mondo "yes" to a full Meshy model): DEFAULT = rigged Meshy model from concepts/vtuber_f.png (sprites.js
  RACE_MODELS_3D.vtuber, R2 Assets/characters/races/vtuber/female/Meshy_AI_vtuber_f_Running.glb). The old look below stays pickable
  (RACE_REMADE_LOOKS.vtuber = Remade Race Looks dev switch; party builder race look); 'vtuber' left EW_CREATOR_LOOK_RACES.
- Old look: RACE_CREATOR_LOOKS.vtuber: MPFB female, white high-neck crop top, white tiered
  mini skirt, white gogo platform boots, the Meshy wig `ewm_vtwig` (models-assets.md "THE V-TUBER WIG") over a silver blunt bob.
- Projector model: three-renderer.js _buildHoloProjector3D (the Internet zone's Meshy holo_projector pad + a scanline light cone +
  a turning pixel heart + HP bar; own cyan, enemy pink).
- VFX: three-vfx-effects.js THE V-TUBER (idol cyan, side rings, pop-up windows beside the body: ON AIR, SCENE 2, LO-FI BEATS,
  COLLAB!). Kill-switch EW_NO_VTUBER_VFX. Every geometry goes through _sigVfxGeom (relayed online).

## THE NEW RACES 3 (2026-11-19, thread "Add paparazzi, mechanic, janitor and trucker")
mondo 11-19 picked four of the new Meshy models (concepts thread, `/mnt/project-files/new-char-concepts-20261119/`) and named the
moves himself: the camera unit is a CAMERAMAN (not paparazzi: only one or two moves about paparazzi), the Mechanic is generic (NOT
Otto), the Janitor is generic (whether the story Janitor in HQ takes this model is his open question), the Trucker uses the `_v2`
model. Each race has ONE new rule; all code is in battle.js block "THE NEW RACES 3" (after `window._aoeTerrainFilter`).
- **Cameraman** (ranged, R2 folder `paparazzi`, held DSLR = THE UNIT GEAR `held`, `Assets/characters/gear/held/paparazzi_camera.glb`,
  len 0.14). RULE THE FOOTAGE: any hit of his films the target: status `onCamera` (2 rounds; seen through fog by the other side,
  map.js `_addGlowingUnits`) and a Reel (max 3, `unit._reels`, one per foe per cast). Kit: Zoom In (T1, light, Marked), Tilt Shift
  (T2 aoe, Minimized) | Photographic Evidence (T2, x1.5 on On Camera), Money Shot (T3, sure crit), Say Cheese (T4 ultimate: hits only
  foes On Camera anywhere in 12 squares, `aoeOnStatus`; spends every Reel for +50 each; Blind). Finisher "That's a Wrap".
- **Mechanic** (support). RULE SPARE PARTS: a Part (max 3, `unit._parts`) when any object/summon breaks within 3 squares
  (`_onDecoyBroken`) or a machine unit goes down near him (map.js defeatUnit -> `_mechScrapDowned`). Machines = `_NR3_MACHINES`
  (ai, robot, android, mech, cyborg, droid, cursed tv, honda civic; pseudo-status `machine` for bonusVsStatus). Kit: Wrench Throw
  (x1.5 vs machines), Oil Change (heal + cleanse, x2.5 on machines) | Labor Fee (drains 40 MP to him + Slow), Patch Job (heal; every
  Part he holds becomes +60 shield), Jury Rig (T4, a 160 HP blocker, costs 2 Parts: `partsCost`, greyed "Need N Parts"; look =
  elbolilloduro generator). Finisher "Totaled".
- **Janitor** (specialist). RULE WET FLOOR: squares he mops are timed `water` tagged `wetFloor` (+ `wetFloorPlayer`): everyone
  slides on them like ice (`_isSlickTile`) except him (`_unitSlidesOnIce`). Kit: Mop Swing (push 1, mops the square), Bleach
  (poison, strips buffs) | Wet Floor Sign (40 HP sign, mops a 3x3 around it), Mop Up (cleans timed hazard ground, fires and enemy
  zones within 2, NOT his own side's wet floor; +5 % HP a square, max 30 %; refused with nothing to clean), Cleanup on Aisle 4 (T4
  aoe, mops the hit area). Finisher "Down the Drain".
- **Trucker** (tank). RULE HITCHHIKE (mondo renamed Convoy): when he walks, up to 2 allies standing next to his start square ride
  along and land on his trail (`_truckerHitchhike` in finishMoveAt; skips anyone `_deliveryRideBlock` stops). Kit: Air Horn (line
  push + stagger), Jackknife (dash sweep), Unload (3 cardboard boxes out of the back: the squares behind his facing, 30 HP each,
  a box landing on a foe hits instead; keeps 6; `_DEPLOY_3D_BUILDERS.nrUnload` = cardboard_box_2), Breaker Breaker (team Quickened +
  DEF up within 4). Finisher "Eighteen Wheels".
Residents: HQ_SPAWN_RULES Disaster City people rows (cameraman H/E, mechanic I x2, janitor U/C, trucker I), HQ_AREA_ENCOUNTERS
downtown, EW_RACE_BIOMES (cameraman forest + ranch = The Woods and the Lake; trucker desert/ranch/urban = the highway routes),
janitor in HQ_POPULATION_RULES.underworld (The Sewers). Proof: `/mnt/project-files/new-char-concepts-20261119/proof/` (probe nr3.js).
## THE PHARAOH + THE DEEP SEA DIVER (2026-11-19, mondo approved the kits: "Okay those sound good"; thread "Add pharaoh and deep sea diver")
Two new playable races from the 11-19 concepts. Each has a unique style and ONE new rule.
- **Pharaoh** (`pharaoh`, both genders: the male Pharaoh + Cleopatra, model `pharaoh_f_v3`; caster; Human + Divine; fire resist, water weak;
  home 'Pyramids of Giza', two natives in The Desert district G). Kit: Asp's Kiss (`nrAspsKiss`, range 2, Poison), Prepare the Tomb
  (`nrPrepareTomb`), Eye of Ra (`nrEyeOfRa`, line 5 fire + Burn), Summon Sandstorm. Finisher "By Decree of Pharaoh".
  **THE TOMB (the new rule):** Prepare the Tomb sets a sarcophagus beside him (a `state.turrets` row with `tomb: true`, 3 hits, never fires;
  three-renderer.js `_buildTomb3D` draws the Meshy stone sarcophagus). If he is down at a round's end and his tomb stands, he rises on the
  tomb's square at 50 % HP (battle.js THE TOMB, `_tombRise` from `_nrRoundEnd`), once a match (`_tombSpent`; a second cast is blocked
  "The tomb is spent"). The tomb survives his death (map.js death cleanup keeps it). Whoever breaks it open is Hexed 3 rounds (the curse).
- **Deep Sea Diver** (`deep sea diver`, female; specialist; Human + Tech; water resist, lightning weak; deep_water terrain so she never
  drowns; home 'Atlantis', two natives in The Deep district C). Kit: Harpoon Gun (`nrHarpoonGun`, pull 2), Depth Charge (`nrDepthCharge`, 3x3,
  Wet + Bends), Pressure Wave (`nrPressureWave`, line push 3), Tidal Surge. Finisher "Crush Depth".
  **THE BENDS (the new rule):** status `bends` (🫧). A unit with the Bends takes 5 % of its max HP per square it moves or is moved
  (walks, pulls, pushes, knockbacks; battle.js THE BENDS `_bendsWalk` from finishMoveAt, `_bendsDisplaced` from resolveTileArrival).
  Damage type 'dot' + noPress so it is never multiplied by elements. So Depth Charge then Harpoon / Pressure Wave is her combo.
- Online: all of it is host engine state (turret rows, statuses, HP), mirrored by state-sync; the floating texts ride the existing relays.

## THE NEW RACES 4 (2026-11-19, thread "Add gambler, hacker, monk and shogun"; mondo picked the models from the 11-19 concepts round and OK'd the kit plan in the thread: "okay sounds good")
Four races, each its own four `nr*` spells (tiers 1-4, RACE_TREE = those four) + ONE new rule. Rows sit next to the Karate
Frog's in every race table (FINISHERS borrow a staging sig: lastCall / corruptedSave / spiritBomb / thousandCuts). Models: Meshy
image-to-3d + Meshy rig (R2 `Assets/characters/races/<race>/male/Meshy_AI_<race>_Running.glb`), Sprite AI 128px sprites
(`<race>_px.png`; sources `/mnt/project-files/new-races-4/sprites/`). Homes: Gambler = The Strip (the casino, district E:
`HQ_SPAWN_RULES` people row at the casino `b:P08-04-B1`) + the Western Town (its own HQ_AREA_ENCOUNTERS table: the Desert's
+ him, ALSO_NATIVE 'Area 51'); Hacker = Downtown (+ Cyberpunk City); Monk + Shogun = the Volcano Island (Katana Bay in the story
plans; POINT_OF_ENTRY 'The Bermuda Triangle', HQ_AREA_ENCOUNTERS `site_prebuilt_bermuda_ow_volcano`). battle.js block
"THE NEW RACES 4" (after _streamCastRow).
- 🎲 Gambler, THE HOT STREAK: a `diceRoll` row casts its own copy (`_nr4CastRow`, where _streamCastRow is); once every refusal
  has passed (`_diceRollNow`, by _viewersSpendNow) two d6 roll on engineRng (host-side), said over his head + in the log. The roll
  rides the copy: `_diceMult` (= 1 + 0.08 × unit.hotStreak; × total / 7 on Craps Shot `diceRoll: 'scale'`; High Roller
  `streakCashIn` 0.25 = 1 + 0.25 × streak instead), `critChance` 1 on double sixes, `_diceWhiff` on Double or Nothing's tails
  (`coinFlip`, + `selfDamagePct` 0.1 through the recoil block). `_spellCritRoll` applies all three to every hit (single + AoE).
  finishAction (`_nr4AfterCast`) books the streak: 7+ +1 (max 5), 2-4 = 0, High Roller spends it. Let It Ride = status
  `letItRide` (3 dice keep 2; the roll spends it). The forecast shows the plain row (the roll is not known before the cast).
- ⌨ Hacker, THE RANSOM: Crypto Locker = status `encrypted` 2 rounds; STATUS_DEFS.encrypted.onApply writes unit._ransomSpells (its
  two priciest spells by MP, ids) + unit._ransomById (an id); getSpellMpCostFor doubles those (`_ransomed`), and finishAction
  (`_ransomPay`) gives the Hacker the extra half of the bill (up to his max MP). Doxx = status `doxxed` (+ Marked 40): map.js
  computeVisibleTiles adds the square for every viewer (with the Radioactive glow). Keyboard + mouse = the PSX Mega Pack's
  `pc_keyboard_mp_1` (left hand) + `pc_mouse_mp_1` (right hand), THE UNIT GEAR `held` + the new `held2` (three-renderer.js:
  `fit: 'max'` sizes a flat piece by its longest side; `rot`, `off` optional).
- 📿 Monk, THE STILLNESS: unit.stillness 0-3 = +1 DEF stage each (getStatStageCount). `_monkTurnStart` (the blitz hand-off, by
  _floridaTurnStart) keeps where his turn began; `_monkStillness` (the round end, _nrRoundEnd) adds one when he took a turn and
  stands there with no walk of his own (finishMoveAt sets `_walkedRound`), and clears them when he walked or was moved off it.
  Meditate `stillnessGain` 1 (+ selfHeal 15 %, Levitating 1 round); Nirvana Palm `stillnessSpend` 70 a stack (baked by
  _nr4CastRow), then 0.
- 🏯 Shogun, THE ZONE OF CONTROL: `_zocHolds(unit)` = every hostile Shogun (Chebyshev 1; 2 under status `edict`, Bushido Edict's
  selfStatusAfter) + every hostile live Clan Banner (Chebyshev 1). getMoveTiles and findMovePath (not a far route plan,
  `_routeOpts`) never expand from such a square, so a walk can END next to him but not pass; a unit that starts inside may leave;
  phasing units ignore it. Clan Banner = a deployTurret row `banner: true` (never shoots, `bannerUntil` = round + 3, taken down
  by `_bannerRoundEnd`), drawn by three-renderer.js `_buildClanBanner3D` (mondo's Meshy heraldic `meshy_decor/banner.glb` on a
  wooden pole).
- CPU: ai.js ccDenialValue values `encrypted` (by the target's 60+ MP spells) and `doxxed`; the rest are plain kinds.
- Online: everything is host engine state (unit numbers, statuses, turret rows) mirrored by the state sync; the texts ride
  showFloatingTextForUnit's relay; the guest's own move tiles read the same Shogun / banner rows.

## THE COMING RACES (2026-11-19, thread "Make gladiator, farmer and jellyfish UFO models")
mondo picked Meshy concepts for a GLADIATOR (male + female, one race `gladiator`), a FARMER (`farmer`, male, his pitchfork made apart) and a
JELLYFISH UFO (`jellyfish ufo`: "jellyfish UFO looking things", another jellyfish species, their FIGHTER class, so RACE_CLASS `bruiser`).
His words 15:27Z: "wire them in the game at least in the relation web, give them sprite ai portraits, but ill have my associate do their spell
and combat plan on another account".

What is IN: sprites.js RACE_MODELS_3D (models on R2 `Assets/characters/races/gladiator|farmer|jellyfish_ufo/`, the pitchfork at
`Assets/characters/gear/held/pitchfork.glb`, held through THE UNIT GEAR), RACE_SPRITE_GENDERS, the 128x128 Sprite AI sprites
(`<race>_px.png`, restyles of the concepts; the jellyfish's from its model's front render), data.js RACE_PROFILES (label + types),
RACE_CLASS for the jellyfish UFO only, and the new list data.js `EW_COMING_RACES`. The Relationship Web lists every race in
AVAILABLE_RACES + EW_COMING_RACES (story-web/build/fresh.js).

**DONE 2026-11-19: the kits are in and all three are unlocked, see "THE COMING RACES, THE KITS" below.** What was NOT in (the other account's job, one PR): the kit (RACE_ABILITIES, RACE_TREE, RACE_FAMILIES, a finisher, passives), stats
(RACE_BASE_STATS), RACE_PHYSIQUE, RACE_ELEMENT_AFFINITY, RACE_TERRAIN_PREFERENCE, EW_RACE_BIOMES, CAMPAIGN_RACE_PRICES, RACE_CLASS for the
gladiator + farmer, party-builder.js + ui.js descriptions, residents / zone homes. THE UNLOCK: once a race has its kit, MOVE its key from
`EW_COMING_RACES` into data.js `AVAILABLE_RACES` AND server.js `AVAILABLE_RACES` (keep both in step), bump `?v=`, upload. THE NEW RACES 3
above is the pattern for a full race. Ask mondo for the moves (never invent the names: he names them).

Model notes: the gladiators' Meshy gold came out pale tan; their files were recoloured to metal gold with a metal/rough texture (project
files `gladiator-farmer-concepts/gold.py`). The Jellyfish UFO has no Meshy rig: one body mesh + one tentacle mesh drawn 8 times under the
waist, each copy skinned to its own 6-bone chain, and a 2 s looping clip `Sway` in the same file (`jelly.py`); its RACE_MODELS_3D row plays
that clip as idle and walk (`clips.idle` = the file). Its claw arms do not move. Flight / hover height is the kit thread's call.
**2026-11-24 (thread "Remake the Jellyfish and fix the UFO's top"):** the UFO's file is `jellyfish_ufo_v2.glb`: the 12 little tentacle
sockets hanging under the bell's rim are cut out (they were for tentacles that hang from the waist; whole pieces removed, nothing
repainted; project files `jellyfish-remake/cut.py`). THE JELLYFISH REMAKE, same day: the Jellyfish (`jellyfish`, Psi-Ops) has a new
Meshy body (bell head + crown, real fingers, no T-bar hands) rigged by Meshy, so all its library clips play as before, and 12 tentacles
hanging from the waist, each skinned to its own chain of THE SWAY's spring bones (`ewsway_c200+_<j>` on Hips), so they swing behind
every walk, cast and hit (repo tool `bake-tentacles.py`). File `Assets/characters/races/jellyfish/male/Meshy_AI_jellyfish_v2_Running.glb`;
spells, stats and sprite unchanged; the old rig stays on R2.
**Same day, mondo on the v2:** "looks more like a female ... it needs boobs"; the old one's look "is basically how i want it to look like
... make one like that as the male version and another one for a female version". So the race is now BOTH genders, the same spells
(no RACE_GENDER_SPELLS split): the MALE (`male/Meshy_AI_jellyfish_m_v3_Running.glb`) is the old look remade from a fresh concept (bell
+ crown points, two curling tentacle arms, two tentacle legs, no T-bars) with 10 hanging tentacles under the bell; the FEMALE
(`female/Meshy_AI_jellyfish_f_Running.glb`, sprite `female/jellyfish_f_px.png` in `_NEW_FEMALE_SPRITES`) is the v2 idea with a figure
and a face, 12 tentacles at the hips. RACE_SPRITE_GENDERS `jellyfish: 'both'`. The v2 file stays on R2, unused. Later the same day (mondo: the male's thin tentacles "don't look attached correctly"): the male is `male/Meshy_AI_jellyfish_m_v4_Running.glb`, the plain Meshy rig with no added tentacles (v3 unused).

## THE COMING RACES 2 (2026-11-23, thread "Make concept art for new characters")
mondo picked Meshy concepts and said "wire them up and start a thread for each new one to come up with a plan for their unique
spells/playstyle and vfx". Models + 128x128 Sprite AI sprites are IN for six new races, kits are NOT: data.js `EW_COMING_RACES` =
`bear`, `rat`, `monarch`, `butterfly girl`, `plastic surgeon` (labels + a first-guess type in RACE_PROFILES; the
Relationship Web lists them through fresh.js). One spell thread a unit (the coordinator started them 11-23); THE UNLOCK is the same as
above (kit, then move the key into both AVAILABLE_RACES).
- THE BEAR is ONE race (mondo: "polar bear would just have access to some spells in the ice family but they would both share the same
  bear skill family"): the grizzly is RACE_MODELS_3D.bear.male, the polar bear is sprites.js `BEAR_POLAR_3D`, worn when the unit's
  `appearance.form === 'polar'` (sprite `Races/bear/polar/bear_polar_px.png`). How a bear gets the polar look + its ice spells = the Bear thread.
  UNLOCKED 11-23, see "THE BEAR" below: the polar coat is the race's FEMALE side (one of each per team, like Streamer/E-Girl).
- THE RAT KING (mondo: "if he gets enough stacks he becomes the rat king"): sprites.js `RAT_KING_3D` (transformFx), worn when
  `appearance.form === 'king'` (sprite `Races/rat/king/rat_king_px.png`). The stacks + the swap trigger = the Rat thread (also hash the form
  into three-renderer.js `_computeUnitStructuralSerial`, like the Ice Queen's super form, so it swaps at once).
  **DONE 11-23: the Rat is unlocked with his kit, see "THE RAT KING" below.**
- THE WEREWOLF's male model was replaced by mondo's new concept A (no chain): `werewolf/male/Meshy_AI_werewolf_m_v2_Running.glb`, same lib
  clips + scale + day form; the old rig stays on R2. The female VAMPIRE's new model is the Vampire thread's PR (mondo: "just replace the
  current model"), file already on R2: `vampire/female/Meshy_AI_vampire_f_v2_Running.glb`.
- THE HORRORS (two, unnamed) are NOT wired: mondo wants each built from separate moving parts like the Virus / Cursed TV. The ten Meshy parts
  are on R2 at `Assets/characters/races/horror_a/parts/horror_a_{core,head,arm,tentacle,cage}.glb` and
  `horror_b/parts/horror_b_{maw,mask,limb,fingers,shard}.glb` (unrigged; B's mask came out a whole head). Assembly + rig = the Horrors thread.
- THE MANNEQUIN WAS CUT (mondo 11-23, "lets go ahead and cut this character concept"): unwired the same day; its model + sprite stay on R2
  (`Assets/characters/races/mannequin/female/`), nothing reads them. The Plastic Surgeon is v2 (v1 read "burnt").
- Sources, scripts (gen.py, models.py, sprites/run.py) and sheets: project files `char-concepts-20261123/`.

## THE COMING RACES, THE KITS (2026-11-19, the second account's thread "spell and combat plans for the coming races"; mondo OK'd the plans in the thread)
mondo's words: the Jellyfish UFO "is too close to a stereotypical UFO. We already have grey for that. The jellyfish UFO is just an advanced
sentient Jellyfish species that lives underwater" (so no abduction kit, types Anomaly + Tech, home The Deep); "I don't like trident thrust or
ave imperator" (trident = Atlantean): he picked **Sword Lunge** and **Come At Me**; the rest "all good". All three are UNLOCKED: data.js
`AVAILABLE_RACES` + server.js `AVAILABLE_RACES` (EW_COMING_RACES is empty now). Every rule is in battle.js block "THE COMING RACES" (after
the New Races 4 block); plain numbers on the unit (`favor`, `charge`) + the seed / plant / object rows, so the guest mirrors it by state-sync.
- 🛡 **Gladiator** (bruiser, Human, M + F; earth resist, lightning weak; home the Colosseum, two natives in afterlife `districts/O.js`).
  RULE THE CROWD: `unit.favor` 0-5, +1 a hit he lands on an enemy, +2 more on a knockout (`_crOnHit` from applyDamageToUnit); each Favor =
  +4 % on all his damage (`_crFavorMult`, before the defences, not on DoT); a round with no hit of his loses 1 (`_crRoundEnd`). Kit: Net Toss
  (T1, range 2, Root 1), Sword Lunge (T2, 2-square line, Bleed) | Shield Bash (T2, push 1, Stagger), Come At Me (T3, buff: +2 DEF stages,
  every enemy within 2 Provoked 1 round, `comeAtMe`), Crowd Pleaser (T4, every adjacent enemy, `favorSpend` 50 a Favor, baked by
  `_crCastRow`, spent in `_crAfterCast`). Finisher "Pollice Verso" (thousandCuts staging).
- 🌾 **Farmer** (support, Human; nature resist, fire weak; home the Estate, two natives in `districts/R.js`, written by `bake-route.js R7`
  since the Ranch is County Lane's room). RULE THE HARVEST: his seeds that find water at a round end grow at once (`_crIsFarmerSeed`, the
  growth tick), his plant cap is 4 a kind (`_crPlantCapBonus` in _standPlant), and at a round end a grown plant beside him heals the ally
  lowest on HP within 3 for 8 % (`_crRoundEnd`). Kit: Pitchfork Jab (T1, 2-square line, Bleed), Sow the Field (T2, `sowField`: Healing
  Seeds on up to 4 free squares of a 3x3, the middle first; they still need water) | Hay Bale (T2, a 60 HP blocker, two at a time; look =
  the wish-list `hay_bale.glb`, three-renderer.js `_DEPLOY_3D_BUILDERS.nrHayBale`), Get Off My Land! (T3, line 3, push 2, Feared), Harvest
  Moon (T4, `harvestMoon`: every grown plant of his within 4 heals every ally next to it 15 % and hits every enemy next to it, then is cut;
  refused with no plant). Finisher "Reap What You Sow" (gardenVariety staging).
- 🪼 **Jellyfish UFO** (bruiser, Anomaly + Tech; psychic immune, lightning + water resist, earth weak; flies like the Jellyfish (map.js
  SKY_RACES) and `deep_water` terrain, so it never drowns; home The Deep, two natives in `districts/T.js`). RULE BIOELECTRIC CHARGE:
  `unit.charge` 0-3, +1 a physical (claw) hit on an enemy, +1 for ending a round on water; each Charge = +15 % on its lightning spells
  (`_crChargeMult` in _spellCritRoll, chain hops too). Kit: Pincer Claw (T1, range 2, pull 1), Bioelectric Lash (T2, chain 110/75/50, x1.5 on
  Wet) | Jet Pulse (T2, dash 3), Venom Injector (T3, adjacent, Poison; Stun 1 at 2+ Charge, `chargeStunAt`), Abyssal Overload (T4, radius 2
  round itself, `chargeSpend` 50 a Charge, Wet targets Rooted via statusIfTargetHas). Finisher "Abyssal Glow" (theBloom staging).
- DECISIONS MADE IN THE BUILD (small, for mondo to overrule): Sow the Field plants 4, not 9 (the Garden cap would wither the rest); Harvest
  Moon hits enemies NEXT TO a plant (a plant fills its square, nobody stands on it); Pincer Claw reaches 2 (a pull from 1 square does
  nothing); stats are first passes on the class medians, no Balance Lab run yet; no RACE_PASSIVES rows (the rules are the identity).
- Proof: a probe (scratch, playtest_riders.js pattern + the jsdelivr modules through curl) cast every spell on the real engine: Favor 1 -> 3
  -> 5 -> spent by Crowd Pleaser, Come At Me Provoked + DEF up, 4 seeds sown, the Hay Bale stood, Get Off My Land pushed + Feared, Harvest
  Moon refused with no plant.

## THE 3D FORMS FOLLOW THE ASSET MOVE (2026-11-19)
mondo: "when the sedan uses transform, he just transforms into his pixel sprite". The robot model was always wired
(sprites.js RACE_MODELS_3D['honda civic'].male.overrideForms, file `Assets/characters/races/hondacivic/Meshy_AI_1990s_sedan_transform_biped_Character_output.glb`),
but overrideForms is keyed by the look's sprite url, built from the OLD `Assets/Sprites/` path, and since 11-05 `_ewMoveArtTables`
rewrites HONDA_CIVIC_SPRITES / TIME_COP_LOOKS to the new paths. `unit._spriteOverride` (new url) matched no key, so the renderer
drew the 2D sprite. Fix: `_ewMoveArtTables` also files every overrideForms entry under its moved url. The Time Cop's three looks
had the same break. Rule: a table keyed by an asset url must be keyed after the move, or under both urls.

## THE BALANCE LOOP 11-21 (mondo: "run the balance lab yourself, a lot ... until all of the champs are close to 50%")
Six headless labs (7,553 matches) + five passes run by Claude in the cloud container: 118 races' HP + damage stat moved (row
comments "LAB LOOP 11-21 PASS n"), Sacrifice, Spygear, Psychic, Dirty Fighting, Fractal spell rows, Boltzmann Brain's pool. The
final lab's race spread is no wider than luck (5.05 pts from 50 on average, luck alone 5.21; races at ≤40 / ≥60 %: 23 → 19). 11-22 REVIEW: the race stat rows were put back (noise, the baseline was already inside luck), the spell family fixes kept, Boltzmann Brain's pool trim undone; see the notes file's top.
How to run it, the method, every pass and every race: docs/notes/balance-loop-20261121.md (tools bal-analyze.js,
bal-plan.js, bal-families.js; train_headless.js now saves the full tables and survives tab crashes).

## THE MONARCH (2026-11-23, thread "Plan Monarch's spells and playstyle"; mondo OK'd the plan + mock-up: project files `monarch-kit/`)
The first of THE COMING RACES 2 to get her kit: out of `EW_COMING_RACES`, into both AVAILABLE_RACES (data.js + server.js). A
brainwashed 1960s pin-up sleeper agent of the D.U.M.B. (concept A). Human / Anomaly, class specialist, home D.U.M.B., price 450,
psychic resist / fire weak, HP 1000 · MP 210 · ATK 95 · DEF 85 · M.DEF 140 · M.ATK 165 · VIS 4 · CRT 24 · SPD 120 (first pass on the
specialist median; the balance loop owns it from here). Families: her own `monarchprogramming` (signature) + seduction, spygear,
deepstate. Finisher Sweet Dreams borrows the `lullaby` staging. Rules: battle.js block "THE MONARCH" (before LEAPFROG).
- 🦋 PROGRAMMED (STATUS_DEFS `programmed`): STACKS up to 3 (`stack: 'add'`, `ownTick`). Its onApply calls `_monProgramHold`, which sets
  `_stHold.programmed = { r: round + 1, by: programmer, af: 1 }` by hand: THE FULL ROUND's own expiry takes it off after the programmer's
  NEXT turn ends (and the target's turn in that round). Every landing starts the clock again (mondo's status rule: she has to keep feeding
  it). `_setStatusHold` returns early for it, `_STATUS_HOLD_SKIP` lists it, the held countdown never takes a stack (`ownTick`), and
  `_monStrayStacks` (from `_nrRoundEnd`) clears a stack nobody holds. Every landing draws `monProgram` (one ring a stack).
- TREE: Butterfly Kiss (T1, 85 magic r2, +1) · Pendulum (aoe 3×3 r3, no damage, +1 + Slow 1, cd 2) / Kaleidoscope Wings (aoe round her,
  Charm 1 + 1 stack, she Levitates 1 via selfStatusAfter, cd 3) · Trigger Word (buff, cd 3) / Sleeper Cell (placeTrap trapType
  `chrysalis`, no hit, Root 1 + 2 stacks, 1 at a time) · Metamorphosis (buff, `chrysalis` status, cd 5) / Chaos Theory (delayed 5×5 r5,
  110 + 30 a Programmed stack on her enemies when it goes off, cd 4; the plan called it The Butterfly Effect, renamed because the Butterfly
  Girl's plan has a spell of that name). Pendulum shipped as a 3×3 area, not the mock-up's cone (no cone shape in the engine).
- TRIGGER WORD (`triggerWord`, `_monTriggerWord`): refused before any cost with no Programmed enemy in sight (`_monProgrammedFoes(unit,
  true)`: fog = team vision). Each one in sight, by stacks: 1 = Discord 1; 2 = `_monSleeperStrike`: its own basic attack (ATK × the basic
  coefficient, the hit pipeline takes the defence) on its NEAREST ally in its own reach (`_oppStrikeCanReach`), itself with nobody in
  reach; 3 = the same, then Asleep 1. A unit that cannot swing (stunned, frozen, asleep, climbing) gets the Discord. Stacks clear.
- METAMORPHOSIS: STATUS_DEFS `chrysalis` (blockMove + blockAction = the activation skips, damageTakenMult 0.5). Its onRemove calls
  `_monHatch`: Levitating + Quickened 2 rounds and `_monHatched` = her next Trigger Word counts every stack one higher (spent there).
- DELTA ALTER (passive `deltaAlter`): applyDamageToUnit → `_monDeltaCheck`: the first time each battle (`state._monDeltaUsed`) she drops
  under half HP: +2 ATK stages for 2 rounds and `_deltaCrit` (rollCrit returns true once: her next BASIC attack crits).
- CPU (ai.js): `programmed` is priced in the status table (45 + 35 a stack it already has + a share of its output, ~0 at 3); Trigger Word =
  25 / 100 / 150 per sleeper at 1 / 2 / 3 stacks (0 with none); Metamorphosis = hurt + stacks out, 0 with an enemy beside her.
- VFX (three-vfx-effects.js "THE MONARCH", kill-switch `window.EW_NO_MONARCH_VFX`): the side colours (own cyan, enemy pink-orange) on the
  spiral, the stained-glass wings, the rings and the chrysalis rim; the butterflies are the game's Butterfly_Monarch (`_bugRun`). Kiss:
  a monarch flies the line; Pendulum: a spiral on a thread swings, then lies on the 3×3 and turns; Wings: two glass wings open behind
  her; Trigger Word: a spiral snaps shut over her head, monarchs burst out of each sleeper; Sleeper Cell (sprites.js TRAP_TILE_SPRITES
  `chrysalis` for the owner's sigil): a chrysalis closes and cracks; Metamorphosis wrap + hatch; Chaos Theory: one monarch circles the
  mark (her side only), a swarm spirals out at the blast; Delta: a red triangle.
- Online: all host-side; the stacks, holds, statuses and HP state-sync; every look rides `_sigVfxGeom` (fireGeometry is relayed).
## THE BUTTERFLY GIRL (2026-11-23, her kit; mondo OK'd the plan "yeah thas fine")
Plan page https://claude.ai/artifact/7V3xVKvFCkYrZ3wEDJJTqZ. She left EW_COMING_RACES for AVAILABLE_RACES (data.js + server.js).
- Race `'butterfly girl'`, female, caster, flies (SKY_RACES), type anomaly, resists wind, weak to ice; families `morpho` (her own) + wind, nature,
  insectoid; home biome forest (The Fairy Forest, The Woods); POINT_OF_ENTRY Fairy Forest; tree Flutter / Eyespots / Butterfly Effect / raceTornado.
- **FLUTTER** (STATUS_DEFS `flutter`, badge FLU, `_flutter` 1-3 on the unit, `_flutterSrcId` = her id): grows by 1 at every round end
  (battle.js `_bfRoundEnd`, after `_nrRoundEnd`); at 3 it touches down as a TWISTER (`_bfTwister`): MEDIUM wind magic on the carrier's 3x3, hits only
  the carrier's side, push 1, one twister per carrier per wave; it keeps growing after she dies. Spells: Flutter (T1, 80 wind, range 4, +1),
  Eyespots (T2, Fear radius 2 around her + Flutter), Butterfly Effect (T3, buff: every Flutter +1 now; refused with no carrier).
- **FLASH AND VANISH** (PASSIVE_DEFS `flashAndVanish`): the first enemy hit makes her Invisible until her next turn, once every 2 rounds; not on dots,
  link echoes, Broken or already Invisible (`_bfFlashVanish` in applyDamageToUnit, `_bfVanishEnds` at her turn start).
- AI: ai.js values Butterfly Effect by the twisters it sets off and the bodies near them; Flutter targets in a crowd score higher.
- VFX (three-vfx-effects.js, kill switch `EW_NO_BUTTERFLY_VFX`): a morpho flies to the target; 1-3 morphos orbit a carrier's head (THE SHOULDER keeper,
  its own small list, no scene scan, fired from the relayed `nrFlutter:sync`); two owl eyespots open and blink; a tornado of morphos for the twister; a
  blue flash for the vanish. Everything goes through `_sigVfxGeom` = relayed online.
- Finisher **Specimen** (`sig: 'specimen'`, `_sigSpecimen3D`): a swarm lifts the target, a glass case drops over it, a pin, a brass label.
- Her wings flap: model `Meshy_AI_butterfly_girl_wings2_Running.glb` (bake-wings.py, see models-assets.md "THE WING BONES"); three-renderer.js
  `_gearTick` beats `ewwing_L/R` (folded back, then open). Probe + proof: /mnt/project-files/butterfly-girl/.
## THE BEAR (2026-11-23, thread "Plan the Bear's spells", plan https://claude.ai/artifact/Ts9s6MzEHgCeX8SCqrtqu2)
mondo: one Bear, grizzly + polar share the bear family, the polar gets some Ice spells, the grizzly "a few nature spells too".
- TWO COATS = the race's two sides: male = Grizzly (🌲), female = Polar (❄). data.js RACE_PROFILES.bear `coats` + `raceGenderSym(race, g)`
  (party builder title/half badge, HUD face label show 🌲/❄ instead of ♂/♀). A team may field one of each. sprites.js
  RACE_MODELS_3D.bear.female = the polar model (`BEAR_POLAR_3D` is the same def; `appearance.form === 'polar'` still works).
- THE RULE, DON'T POKE THE BEAR: status `grudge` (STATUS_DEFS, ID-stored `_grudgeSrcId`, ends when the bear dies via `_TIED_STATUS_FIELDS`)
  sits on ONE enemy: the last one to hurt the bear (not dots / link echoes) or the Bear Hug target. battle.js "THE BEAR" block
  (`_bearSetGrudge`, `_bearOnHurt`, `_bearAfterCast`, `_bearBeforeTurn`).
- FAMILY `bear` (unique): Paw Swipe T1 (knock 1 + Stagger), Bear Hug T2 (target Rooted + Grudge, the bear Rooted too, cd 2), Hibernate T2
  (heal 12 %, Sleep, AP 0; undisturbed to its next turn = +20 % HP + 1 cleanse, woken by a hit = +1 ATK 2 rounds and the hitter takes the
  Grudge; the wake runs first thing in `_statusHoldsBeforeTurn`, before the sleep turn-skip), Bear Down T3 (charge 3, ×1.5 vs the Grudge holder).
- POOLS: both = bear + beastabilities + apexpredator (minus Tail Whip, Death Roll, Jurassic Jaw). Grizzly (RACE_GENDER_SPELLS male): Thornlash,
  Into the Green, Photosynthesis. Polar (female): Ice Slide, Shatter, Flash Freeze, Glacier Break, Snowborn. The rest of Nature / Ice is in
  RACE_SPELL_EXCLUDES.bear. Stats bruiser (hp 1250, atk 125, def 120), resist ice, weak fire, finisher "Mauled".
- AI (ai.js scoreOffensiveHit): hitting a bear that would grudge me costs 45; poking a hibernating bear is worth less than its wake heal; Bear Hug
  on a fresh target +30.
- VFX three-vfx-effects.js (after nrDeathRoll): brPawSwipe, brBearHug, brHibernate aura (Z's + leaves or snow by coat), brBearDown (dust line,
  crack, heavy shake), brGrudgeMark, brWake, brRudeWake; own cyan / enemy pink-orange rims. No lie-down clip yet (the bear sleeps standing).

## THE PLASTIC SURGEON (2026-11-23, thread "Plan the Plastic Surgeon's spells"; mondo OK'd the plan: "okay yeah that's good")
Plan page: https://claude.ai/artifact/RyqA78f4Kb66y23z2Rcqzo. Specialist, Human, home Disaster Hills (Disaster City district N,
one resident on H04-02), poison resist / fire weak, basic = the scalpel (held gear `Assets/world/props/misc/scalpel.glb`).
- THE RULE, WORK DONE: every one of his spells on a unit, ally or enemy, gives it +1 Work Done (max 3; -1 at a round end when
  none of his spells touched it, battle.js `_psRoundEnd`). At 3 = BOTCHED: Stun 1, stacks back to 0 (`_psAddWork`, VFX `psBotched`).
  The surgeon spreads his work around or botches on purpose.
- EITHER-SIDE SPELLS: a row with `procedure: true` + `anyTeam: true` (battle.js `_kindMeta` anyTeam branch: not offensive, not ally
  only) can aim at anyone; doSpell swaps in a cast copy for the target's side (`_psCastRow` / `_psRowFor`, the `_crCastRow`
  pattern): an ally gets the row's `onAlly` (heal / buff), damage and enemy statuses stripped.
- Kit (RACE_TREE `psBotox, [psMakeover | psLiposuction], psAnesthesia, psFullProcedure`; families cosmeticsurgery (signature),
  healingmagic, chemistry, maincharacter):
  T1 Botox: enemy poison 70 + Slow 1 / ally heal 50 + DEF stage. T2 Makeover: swaps ATK <-> DEF and M.ATK <-> M.DEF 2 rounds
  (status `makeover` on a foe, `makeoverAlly` on an ally; one swap, `_psMakeoverSwap`, undone by onRemove; onRemove runs BEFORE its
  key goes, so it passes its own key). T2 Liposuction: physical 110 drain, the HP taken = Shield on the lowest-HP ally within 3
  (else himself), capped at 50 % max HP. T3 Anesthesia: 3x3 Sleep 1, no damage. T4 The Full Procedure: radius 2, magic 150,
  +25 % per Work Done on each body (`_psDmgMult`), gives Work Done to allies in it too (`workDoneAll`).
- Finisher Before & After (`fin_plastic_surgeon`, sig thousandCuts + DOM overlay `#fin-ba`, battle.js `_finBeforeAfter`,
  styles-cinematic.css "BEFORE & AFTER").
- AI (ai.js): procedure rows pick ally or enemy (`_psPickTarget`), Makeover by stat gap (`_psMakeoverScore`), never botch an ally,
  prefers an enemy at 2 (`_psWorkAdjust`).
- VFX (three-vfx-effects.js after `nrMiracle`): psBotox, psMakeover, psLipo + psLipoGive, psAnesthesia, psFullProcedure (a surgery
  lamp spotlight + marker sweeps), psBotched; side colours through `_ceoSides` (own cyan / enemy pink-orange).
- Proof probe: /mnt/project-files/plastic-surgeon/probe_ps.js (pictures in proof/).

## THE RAT KING (2026-11-23, thread "Plan the Rat and Rat King's spells"; mondo OK'd the plan + mock-up)
Plan doc https://claude.ai/artifact/DCz9CabK8oczmeEWNQr5oe (project files `rat-king-plan/`). mondo's answers: the crown lasts until
Mischief runs out; 5 stacks. `rat` is in data.js + server.js AVAILABLE_RACES (out of EW_COMING_RACES); male only; assassin; POINT_OF_ENTRY
The Sewers (NOT yet placed as Sewers natives: the Sewers district files are held by another thread, see claims.md; a row for them).
- THE RULE, MISCHIEF (battle.js block "THE RAT KING", after `_crCastRow`): +1 per damaging hit by the rat or by his summoned rats
  (`sourceUnit` = the caster), +1 more when Gnaw hits a target that was already bleeding, +1 when an enemy goes down within 2 of him.
  At 5 (`MISCHIEF_MAX`) he is CROWNED: `appearance = {...old, form: 'king'}` (a new object, the roster's look is not touched), heal 20 %,
  +2 ATK / +1 DEF stage (getStatStageCount), the kit swaps slot for slot. A King loses 1 at each round end (`_ratRoundEnd` in the
  `_nrRoundEnd` chain); at 0 the crown falls and the kit swaps back. Stun, Frozen or Feared on him scatters 2 (applyStatusPayload,
  after the Skater's bail). resetUnitPowerState (map.js) clears it. HUD chip `MIS n/5` / `👑 KING · MIS n/5` (hud.js, after the brood chip).
- THE KIT (data.js RACE_ABILITIES.rat, families `ratpack`, `poison`, `thievery`, `beastabilities`): Gnaw (T1, melee, bleed 2),
  Scurry (T2 escape 3), Mischief of Rats (T3, summon 2 Sewer Rats, `summonCount`, cap 2, bites poison). THE KING's rows are
  `RAT_KING_SPELLS` (family `ratking`), registered in SPELL_BY_ID only (the DOOR_GUN pattern: never pickable, never in a pool):
  Plague Bite (bleed + poison), Carried by the Court (escape 4), Long Live the King (`longLiveKing {radius 4, dmg 70}`: every
  enemy within 4 takes a bite, then Mischief goes to 0 and he is dethroned; refused with no enemy in reach). RAT_KING_SWAP / _BACK
  swap `spells`, `_raceAbilities` and `_spellSlots`. ai.js scores Long Live the King by `window._ratKingPlan` (kills first).
- `summonUnit` + `summonCount` (any summon row): calls that many, on free tiles nearest the caster; the cap dismisses the oldest.
- THE COURT (three-renderer.js "THE RAT'S COURT", after the unit auras): one orbiting rat a Mischief stack (clones of the R2 prop
  `Assets/world/animals/rat.glb`, `_ANIMALS.rat`, shared geometry); a crowned court gets a pink cord. Kill-switch `EW_NO_RAT_COURT`.
  The structural serial hashes the king form so the model swaps at once.
- FINISHER 'The Mischief' (sig pileOn). Affinity: poison resist, fire weak.

## THE 11-22 TRAINING PASSES (2026-11-22/23, mondo: "can you run the ai training for a few passes and make sure its getting better") — battle.js + ai.js weights, train_headless.js
- Three SPSA passes of ~115 min each, 3 headless browsers, Arena 4v4 paired matches on the rotating PvP arenas, starting from the
  11-01 baked defaults (no reset); each pass carried on the last one's walk (`--resume`: θ, pair count, syncs). 2,110 training matches,
  k = 985 pairs.
- Head-to-head vs the shipped AI (Strength Test, paired, baseline = defaults):
  pass 1 (709 matches, k 294) 157-139 = 53.0%; pass 2 (1,405, k 638) 140-122 = 53.4%; pass 3 (2,110, k 985) 339-324 = 51.1%.
  Pass 3 drifted back to even, so pass 2 was proven over two more runs: 305-274 (53%), then 364-296 (55%, on main e81abba+9).
  Pass 2 pooled: 809-692 over 1,501 matches = 53.9% (95% low 51.4%); graded pairs 53.8% ±1.2 over 747 pairs, z = 3.3. BAKED
  (65 keys, `prev` = the value replaced, ai.js AI_TUNE v4 knobs match). Biggest moves: towerLowHpPush 33.6 → 70.2, anchorCaution
  .25 → .80, killOutputTurns .49 → .79, killBonusScore 117 → 84, engageAdvantage −.76 → −.51, teleportAnyValue .40 → .20.
- Lesson: more passes are not always better: the gains are a few points and the third pass gave some back, so the pass that wins
  the long head-to-head is the one baked, not the last one.
- train_headless.js (tooling): THE RECYCLE now covers Training + Strength Test (a lab tab grew ~0.2 GB a match and four tabs got
  killed for memory in 6 min): a fresh tab in the same context every `--recycle` matches (default 5, 11-22 run used 10 with 3
  workers), on an even count, θ restored; a crashed tab gets a fresh one the same way; no 3D unit models in the AI labs
  (`EW_DISABLE_3D_UNITS`); `--resume <dir>` carries a run on (writes `syncs.json`). Run with `EW_ALLOW_STALE=1` (a recycled tab
  reloads the page; main moving mid-run must not block it). 4 workers OOM on a cloud container; 3 workers ≈ 6 matches/min.
  Kill a run with `kill -9` (SIGTERM is caught). Harness logs + every pass's weights: /mnt/project-files/ai-training/run-20261122/.

## THE ABOMINATION (2026-11-23, thread "Build the Abomination unit", plan https://claude.ai/artifact/QYFEt8LpeEnqzhViCt1zME)
mondo OK'd the kit and named it ("Horror A" in the concepts round; Horror B is The Hollow, its own thread). Bruiser, reach 2 claw
basic attack, poison resist / fire weak, families abomination (its own) + nightmares, cosmic, shadow. Home: The Sewers (a first pick,
he did not name one). Stats first pass HP 1300, MP 150, ATK 150, DEF 110, M.DEF 90, INT 90, SPD 80.
- THE LIMBS (battle.js block "THE ABOMINATION"): `unit.limbs` 0-6, no value = 4 (a plain number: the guest has it from the sync).
  +1 when each of its turns ends (`_abRegrow`, called where the blitz advance stamps `_turnRound`). A hit of 20 % of its max HP or more
  (not damage over time, not its own) takes one limb and lands 30 % smaller (`_abShed`, in applyDamageToUnit before the HP comes off).
  HUD chip `LIMBS n/6`; the body shows the count (the arms are limbs 0-1, the back tentacles 2-5, so the tentacles go first).
- Grasp T1 (range 3, 80 physical, Root 1; `limbsStaggerAt: 5` adds Stagger in the cast copy, `_abCastRow`). Many Mouths T2 (kind aoe,
  self radius 1, 90 magic, `aoeLifeDrain` 0.5, `limbsPerHit: 1` = +1 limb for each enemy bitten, `_abOnHit` while `unit._abMouths`).
  Bone Cage T3 (debuff range 4: Root 2, Silence 1, the new status `caged` 2; `_cageSrcId` names the Abomination, the renderer stands
  its cage over the victim). Unfold T4 (barrage, self radius 5, through cover, 70 physical + Bleed 2 a hit; `limbsMin: 2` refuses
  below 2, `limbsSpendAll`: the copy carries `_abHits`, `_abSpendNow` sets the limbs to 0, `_abUnfoldList` hits round robin).
  Grasp and Unfold carry `bonusVsStatus` caged ×1.25.
- CPU (ai.js scoreSpell, "THE LIMBS"): Grasp scored as its copy; Unfold worth limbs/3, halved under 4 limbs, and a body under 35 %
  HP keeps its last 3. FINISHER 'Too Much Body' (sig blurryFootage).

## THE HOLLOW (2026-11-23, thread "Build The Hollow", plan https://claude.ai/artifact/QYFEt8LpeEnqzhViCt1zME, Horror B; mondo: "The Hollow is fine")
- A floating controller. HP 880, MP 230, ATK 40, DEF 70, M.DEF 150, INT 190, SPD 100, vision 4 (3 left its own range-5 casts out of
  sight), reach 3 magic basic attack. Resists psychic, weak to light. Families hollow (signature) + nightmares, astral, fractal.
  Home: The Astral Realm (`EW_RACE_BIOMES` astral, POINT_OF_ENTRY The Looking-Glass, HQ_NPC_PLACES 'hollow @N:The Bed').
- THE MASKS (battle.js block "THE MASKS"): status `masked` (🎭, debuff) stamps `_maskSrcId` (the Hollow's id) and `_maskSeq` on the
  wearer (plain fields: the guest gets them in the sync). At most 4 out (`HOLLOW_MASKS_MAX`): a fifth calls the oldest home.
- Lull (T1): range 5, 70 psychic, Masked 3.
- Puppet Strings (T2): every Masked enemy within 6 (through cover) is dragged 2 squares toward the Hollow, 40 magic, Slow 1, CD 2.
- Shard Bloom (T3): 3x3 within 5, 85 magic; the EMPTY squares rise 2 into crystal for 2 rounds (`deformEmptyOnly`, terrain timers),
  so they block walking and sight; Masked units caught are Rooted 1. CD 3.
- Wake (T4): every Masked enemy within 7, through cover, dragged up to 3 squares, 90 + 30 per square moved (a square it was
  blocked on counts), Feared 1, all masks fly home. CD 3; needs a mask out ("No mask out").
- THE DRAG (`_hollowDrag`): resolveForcedSlide with `stopBefore` the Hollow and `noBreach` (new opt: a drag stops against a wall,
  it never smashes the Bloom's crystals; without it the slide crashed through the pillar and climbed it).
- AI (ai.js): a fresh mask +55; a drag is worth squares x (per-square damage + 8) x land chance.
- VFX = three-vfx-effects.js "THE HOLLOW" (kill switch `window.EW_NO_HORROR_VFX`): Lull's thread + rings, Strings' threads per
  dragged unit ('hlStrings:drag', relayed through fireGeometry), the Bloom's crystal spikes per raised square ('hlBloom:grow'),
  Wake's rings to 7 + eye slits over each dragged head ('hlWake:drag'). Own side cyan, enemy pink-orange.
- Finisher "Lights Out" (sig devoured). Kept separate from the Abomination (same day, its own thread).

## THE TRAP ON THE WAY (2026-11-23, mondo: "i used swing door on the lifeguard and they got pushed pass the door i placed. That is supposed to be a capture. If at any point they pass through the tile the door is on. Its supposed to be triggered like place bomb" + "its probably every single spell in the game that pushes or pulls or displaces")
A body moved by FORCE now meets the traps a WALK meets. battle.js `forcedMoveTrapStop(unit, x, y, viewer)` asks
`getPathPickupEvent` (the walk's rule: a hostile bomb, a placed trap, a deployed step-trap incl. a tripwire's radius, a
one-way capture door that can take this body; an airborne body glides over all of them) and stops the move ON that tile;
the landing's chain (resolveTileArrival: D fuses, D′ one-way door) then springs it. Wired in: `resolveForcedSlide` (every
push, pull, reel-in, knock-back, bomb throw-back, storm fling, gun-door shove, bowling-pin chain — all 26 callers), the ice
glide `_iceSlideSteps`, the creep walk (u.x = cx path), and Swing Door's board preview `_swingLanding`. A forecast
(`simulate` + `opts.viewer`) stops only on a trap the viewer's side can see (a capture door is always seen). Teleports and
swaps have no path: their landing chain already covered them. Proof: shots in /mnt/project-files/forced-move-traps/.

## THE NEW NORDICS + THE SKINWALKER MODEL (2026-11-24, thread "Make concepts for new and redone units")
mondo 11-24: the Nordic man looked too short with dirty clothes, the woman not feminine enough ("unreasonably attractive like
scandinavian models"); the Skinwalker's sprite read as a werewolf. Meshy concepts -> his picks -> image-to-3d (meshy-t2.5, a-pose)
+ Meshy rig, all in `/mnt/project-files/unit-concepts-20261124/` (items.py, models.py, sheets, proof/).
- **Nordic** (Nordic ALIENS, the Tall Blondes): sprites.js RACE_MODELS_3D `nordic` male = `nordic/male/Meshy_AI_nordic_m_v2_Running.glb`
  (concept nordic_m_a2: long platinum hair, white flight suit, heightRatio 1.12), female = `nordic/female/Meshy_AI_nordic_f_v2_Running.glb`
  (nordic_f_a, 1.04). Sprites `nordic_m_v2_px.png` (_NEW_MALE_SPRITES) + `nordic_f_v2_px.png` (_NEW_FEMALE_SPRITES), Sprite AI restyles
  of each model's front render. Old files stay on R2; the man's remade creator look (RACE_REMADE_LOOKS) stays as a second look.
- **Skinwalker**: its FIRST 3D model, `skinwalker/male/Meshy_AI_skinwalker_Running.glb` (concept skinwalker_c2: a lanky grey thing,
  blank face with a thin smile, tattered duster; no fur, no snout), heightRatio 1.1; sprite `skinwalker_px.png`. With a model it is
  now playable by the 3D-only roster rule. Its four STOLEN FACES are separate props for its ability animations:
  `skinwalker/male/faces/skinwalker_face_a..d.glb` (a man, a freckled young woman, an old rancher, a chubby young man).
- Weatherman + News Anchor models (same folder) went to their own thread.

## THE WEATHERMAN + THE NEWS ANCHOR (2026-11-24, thread "Add the Weatherman and News Anchor units"; mondo: "Weatherman should have spells that summon and interact with the weather system. I uploaded an umbrella zip ... for his abilities. The News Anchor can maybe use the microphone the popstar uses")
ONE race `'weatherman'` (like the Streamer + E-Girl): male = the Weatherman, female = the News Anchor (`labelMale` /
`labelFemale`). `RACE_GENDER_SPELLS` splits the eight spells, none shared; every `RACE_TREE` rung is a `[his, hers]` pair.
`getRaceTreeSpells(race, cls, gender)` now takes the gender: a twin rung's face is the first id that gender learns (the
female's default kit had none of her own spells before). Specialist, range 2, urban, home Downtown, works at the DCN 4 News
office (plot P04-04-B1, Hero Plaza). Models: Meshy (Weatherman B, News Anchor 3b), sprites Sprite AI. Held gear (THE UNIT
GEAR): his shut umbrella (`Assets/characters/gear/held/umbrella_closed.glb`), her Popstar microphone.
- HIS PASSIVE, The Forecast: no weather touches him (state.js `wnWeatherproof(u)` = race weatherman + male: skipped by
  applyWeatherTurnEffects, stormStrikeUnit (fires `brolly` = his umbrella opening), the storm fling, the homing displace,
  the spawn effects). A weather HE summons lasts +1 round.
- Cold Front (T1): wind magic 80, range 4; `wnSkyRead`: the sky up changes it (battle.js `WN_SKY` / `_wnCastRow`).
- Severe Weather Warning (T2): `summonWeather` with `wnByGround`: the weather is read off the target's ground
  (`_wnGroundWeather`: ice/snow blizzard, sand sandstorm, lava drought, rock tornado, else thunderstorm).
- Storm Tracker (T3): `wnSteer`: moves every weather up (homing eyes + patches) to the picked tile, +1 round; refused when
  no weather is up (`spellBlockReason` "🌦 No weather up").
- Storm of the Century (T4): a hurricane; `wnStrikeWet: 4`: every grounded enemy within 4 of the eye is soaked Wet and takes
  a lightning bolt (`wnCenturyBolt`, `_applyAoeDamage`).
- HER PASSIVE, The Rundown: her casts walk HEADLINES (allies within 3: +1 ATK, +1 INT) -> SPORTS (+1 SPD) -> WEATHER
  (+1 round on every weather, else heal 40); `unit._rundown`, the HUD chip "NEXT …", a 📺 nameplate badge.
- Top Story (T1): sonic 80 + Stagger. Exclusive (T2): pull 2, 60 + Silence. Fake News (T3): 3×3, no damage, Discord +
  `wnFlipStages` (every positive non-permanent stat stage flips to a drop). Prime Time (T4): 5×5, 140, runs all three
  segments at once and resets the Rundown.
- CPU (ai.js): Cold Front scored on the sky-read copy; `_wnSteerValue` / `_wnSteerTile` for the tracker; the century's bolt
  estimate added to its weather value.
- VFX (three-vfx-effects.js "THE WEATHERMAN + THE NEWS ANCHOR"): his = a weather map come alive (the cold-front triangles, an
  ALERT ring, a radar sweep, a cloud hurricane + CAT 5, a forked bolt, his umbrella `_WPN_MODELS.umbrella` = the pack's big
  umbrella with its `Close` shape key, opened by `_wnBrolly`); hers = a newsroom (sound rings + TOP STORY card, the mic on
  its cord + EXCLUSIVE, newspaper pages + a FAKE stamp, three studio lights + LIVE + the mic rising, the lower-third banner
  per segment). Side colours by `_psSide`; all through fire() (relayed online).

## THE CHEERLEADER + THE POINT GUARD (2026-11-24, thread "Add the Cheerleader and Point Guard units"; mondo: "Cheerleader (f) ... Point Guard m (basketball)", "needs a basketball, just a sphere geometry and hopefully you can make a good looking realistic basketball texture for it"; his pick on the card: TWO SEPARATE UNITS, not one M/F race)
Two races: `'cheerleader'` (female only, support, the DCU Aftershocks' cheer squad: Disaster City University, district U, game
days in Sports) and `'point guard'` (male only, ranged, the Sports district's courts). Models: Meshy (Cheerleader A with the DCU
letters, Point Guard A, purple + gold #1) at R2 `Assets/characters/races/<cheerleader/female | point_guard/male>/Meshy_AI_*_Running.glb`,
sprites `*_px.png` same folders (Sprite AI). First-pass stats; finishers borrow pileOn (Pyramid Collapse) / motionCarries (Posterized).
- THE BASKETBALL: a UV sphere + a painted texture made in code (project files `cheer-guard/make_basketball.py`: pebbled orange
  leather from 3D cellular noise, two great-circle seams + the two curved seams, 24 cm). ONE file, `Assets/characters/gear/held/basketball.glb`:
  his held gear (THE UNIT GEAR `gear.held`) AND the thrown ball (three-renderer.js `_PROJ_MODELS['proj-basketball']`, a light arc;
  sprite fallback `Assets/loose_sprites/basketball.png`). battle.js UNIT_ANIM_OVERRIDES makes every throw of his the ball; his basic
  attack is `throw` with `weaponProj` (the held ball hides while the thrown one flies).
- HER RULE, Spirit (`chSpirit`): `unit.spirit` 0-3 (HUD chip SPIRIT n/3 | STUNT READY, nameplate 📣 badge). Each spell +1; a spell cast at
  3 is a STUNT (she + allies within 3 heal 50 and lose 1 debuff), then 0. battle.js `_chpgAfterCast` / `_chStunt`.
- High Kick (T1): displacement, kick 2 back. Ready? OK! (T2): ally +1 ATK +1 SPD. Basket Toss (T3, `chToss`): a teleportAnyUnit row;
  the pick must be an ally NEXT TO HER (`chTossPickOk`: spellAimProblem, doSpell's first click, spellBlockReason "No ally next to
  her"), the landing within 4 of her; the ally jumps the `leap` arc (now for a thrown ally too); when it lands the enemies round the
  landing take `chTossDmg` + Stagger. Gimme a D-C-U! (T4, `chGimme`): warCry +1 ATK +1 DEF within 4, then heal 100 for them and a
  sonic hit + Stagger on enemies within 2.
- HIS RULE, Assist (`pgAssist`): every enemy his hit lands on (basic or spell, applyDamageToUnit) is Marked 2 rounds FOR HIS TEAM:
  `target._pgMarkBy` = his id and the mark consumption skips his own hits (an ally's physical hit cashes it).
- Chest Pass (T1): ricochet. Crossover (T2, `pgAnkles`): escape 2; whoever stood next to him before (`unit._pgFrom`, noted at the
  cast rows: `_pgBeginCast`) is Staggered + Marked. Alley-Oop (T3, `pgOop`): ally +2 ATK and a sure critical next basic attack (the
  Monarch's `_deltaCrit`). Buzzer Beater (T4): range 7 over cover, execute under 15%.
- Slam Dunk (T3, `pgSlamDunk`, added 11-24, mondo: "you gotta give him a slam dunk ability too"): a `chargeToTarget` damage row
  (the charge's leap vault, so it works on flat ground; `leapStrike` needs higher ground), range 3, 145 physical + Stagger 1, cooldown 2.
  VFX `pgSlam` (burst): a textured hoop drops over the victim, the rim shakes, SLAM! card, rings, confetti. The tree is four rungs by
  schema, so his default kit carries it through data.js `RACE_DEFAULT_KIT_EXTRAS` (raceDefaultKit: rungs, then the extras, then the
  family fill).
- CPU (ai.js `_teleportAnyPick`): Basket Toss throws a team-mate next to her onto a square beside enemies (the hits less the danger).
- VFX (three-vfx-effects.js "THE CHEERLEADER + THE POINT GUARD"): confetti + cheer cards in side colours (kick burst, READY? OK!,
  TOSS!, STUNT!, the D-C-U letters), ALLEY-OOP and a 0.0 shot clock; the hits ride the staging `burst` (`_CHPG_ON_BURST`), the rest
  their own fire() phases (`land`, `chant`, `stunt`), all relayed. Meshy library casts: Kick_a_Soccer_Ball, Cheer_with_Both_Hands_Up,
  Female_Crouch_Pick_Throw_Forward, Backflip_inplace (hers), Hop_with_Arms_Raised (Alley-Oop).
- Residents: cheerleader U x2 (quad, beat S) + S x1; point guard S x2 (data.js HQ_SPAWN_RULES), both uncommon. Proof: project files
  `cheer-guard/proof/` (probe `cheer-guard/probe_cg.js`).

### THE POINT GUARD ON REAL HANDS (2026-12-24, mondo: "maybe it might be better to use an mpfb body ... I feel like he never actually passes or shoots the balls for his spells, which he should be doing")
- WHY NO BALL FLEW: Chest Pass and Buzzer Beater also have an area look, and `resolveTravel` gave that look the travel ('aoe'), so `playProjectile` was never called. Now a row whose
  `projectileOverride` is a basketball always THROWS it (rule 2c). The Alley-Oop's ball left long before his arms were up (`_executeAllySpellAnimation` now releases the cast on the lob).
- THE BODY: race default = the MPFB male (sprites.js `RACE_CREATOR_LOOKS['point guard']`), "original model" keeps the Meshy one. His picked concept (project files `point-guard-passes/source/guard_m_a_1.png`) remade by
  Meshy T2 -> `ewm_t2pointguard_outfit` + `_hat` (headband), his head sculpted -> `pointguardFace`, skin `ew_face_pointguard`, hair `mh_ew_pointguard`. The T2 man slouches: his torso cloth is slid forward
  height by height and his straps lifted before the fit (`lean.py`), then every cloth point under the skin is lifted out and the hidden skin worked out again (`fitfix.py`), or his chest and shoulders come through the jersey. Scripts + sources: project files `point-guard-passes/source/`.
- THE BALL HAND (three-renderer.js `_ballHang` / `_ballTick`; `hold: { ball: true }` in RACE_CREATOR_LOOK_DEFS): the ball hangs on the dribble's marker, both hands' fingers spread and cup.
- THE FLIGHT OF THE BALL (`_ballPath`, `tw.ball.kind`): `pass` flat and hard; `shot` up, over and down through the rim (`EW_PG_RIM` 1.24 squares) onto the head; `slam` hand -> rim -> body; `home` off the body, one
  bounce on the floor, into his hand. One ball: his hands stay empty while one is out. Air time = battle.js `_pgBallMs`. Chest Pass's bounce starts from the ball on the first body, not from him.
- THE HOOP STANDS (three-vfx-effects.js `_ftHoopStand`, on the windup of Buzzer Beater, Alley-Oop, Slam Dunk): the hoop is there BEFORE the ball, at the ball's rim height; the burst rings that same hoop. Its pole
  turns away from the lens. No stand (a skipped windup) = the old hoop with its own ball.
- SLAM DUNK: `chargeStyle: 'dunk'` = an escape path (`_escStyleAt`): one flight to the rim, the slam at 0.72 of it (`EW_DUNK_HIT`, also battle.js), hang, drop. No sprint, so the Dunk clip plays through the air.
- Online: the pose, the displacement (escStyle), the travel time and the spell phases were relayed already; the ball, the hoop and the slam are drawn from those on each side.
- Probe: `playtest_ball.js` (game camera + a side camera; `STAY=<file>` keeps the page open for more acts). Fog hides him once the turn passes: the probe turns it off.

### THE SKINWALKER'S FACES (2026-11-24, mondo: "Skinwalker ... will need custom animations with his faces for his abilities"; plan OK'd "okay sounds good")
Built in code, no new models. Four stolen faces (Meshy, decimated to 5k tris + 512 px JPEG) on R2
`Assets/characters/races/skinwalker/male/faces/face_a..d.glb` = catalogue rows `skinwalker_face_a..d` (data.js, group "Meshy hand props"),
in three-renderer.js `_SPELL_CAT_KEYS` and warmed with the spell library (three-vfx-effects.js `_SPELL_MISC_KEYS`). A target's face is
picked from its uid (`_skwKeyFor`), so a unit always loses the same face. three-vfx-effects.js "THE SKINWALKER'S FACES" (`_SKW_MOVES`, on the
spell's windup, only when the caster's race is skinwalker; relayed like every windup):
- Familiar Voice: a face floats out of its head toward the target, "speaks" (pulses), floats back.
- Wear Your Skin: the target's face lifts off, peels away, flies onto the Skinwalker's blank head and is WORN until the round after next
  (`_skwWear`: one run per caster; it ends on death, the round limit or leaving the fight; a second cast swaps the face).
- Borrowed Claw: a face peels off the target and flies into its coat. Skin Swap: each wears the other's face (the Skinwalker's own is a
  grey blank). Mimicry: three faces circle its head, one bright at a time.
Head place: new `ThreeRenderer.unitHeadPose(uid, head, end, front)` (the rig's Head / head_end / headfront bones, cached per model).
Lessons: a face is drawn over (depthTest off, renderOrder 960); a face whose file is not there yet comes in on the first frame it is
(`_skwFace` take()); the Wear run ends itself once the face is worn, so a slow frame past its end cannot skip the wearing.
Probe: /mnt/project-files/unit-concepts-20261124/probe_faces.js (fires the windup directly; shots on the game clock).

## THE CENTAUR (2026-11-24)
mondo 11-24: "a centaur if we can. It would have to be made of separate parts ... the human upper body animate like a normal meshy model and
the horse like a horse"; then, on the card, a male and female pair. The game's own idea list (ui.js) already had it: "Half horse, half archer,
never misses on the run." One race `centaur`, male (chestnut) and female (dapple grey), one shared kit.
- THE MODEL: `bake-centaur.py` (Blender as `bpy`) cuts a Meshy rigged human (concepts + rigs in project files unit-concepts-20261124b/,
  build files centaur-build/) below the sash, takes the tack, the neck and the head off a copy of the Horse pack's `Horse_glb.glb`, swells the
  withers up under the waist, and joins the two skeletons: the human's Hips is a child of the horse's chest bone (spine.008). One GLB per look
  on R2 `Assets/characters/races/centaur/<male|female>/centaur_<m|f>.glb`; px sprites beside them (Sprite AI restyle of the built model).
  THE JOIN (v2, 11-24, mondo: "a clear and visible gap between them"): bake-centaur.py now lofts a skin of the horse's own coat
  (one sheet spot, 8 rings x 32) from the horse's chest surface (ray hits at topz-0.45) up into the rider's waist just under the
  sash, weighted to spine.008 like the rider's Hips, so the horse grows into the human. Files renamed `centaur_<m|f>_v2.glb`
  (GLBs are long-cached). Env LOFTDOWN / LOFTUP / LOFTPOW / RBK shape it; NOLOFT=1 = the old open join.
  THE HANDS (v3, 11-24, mondo: "both of their hands are cut off"): the waist cut keeps every vertex the arm bones carry (the A-pose hands hang below it); files `centaur_<m|f>_v3.glb`.
- THE ANIMATION: sprites.js def `procRig: 'centaur'` (three-renderer.js THE CENTAUR, `_cenBuild`) returns no clips, so the shared library
  animates the rider like any Meshy unit, and `_libBakeClips` (every screen's clips come from it) lays the horse under each baked clip
  (`_cenMerge`): Idle under the idles (Idle_2 under the second ones), Trot under the walk, Gallop under the run (whole loops fitted to the
  clip), and a horse pose under the rest (`_CEN_POSES`: paw for shots and plain casts, rear for the big ones, buck for kicks, lunge for the
  close blows, flinch, brace, hop, and the Unicorn's fall for death). The rider's Hips is held at rest on the horse; spine, arms, head keep the clip.
- THE RULE, HIT AND RUN (`cenHitAndRun`, battle.js THE CENTAUR): once a turn its first hit on an enemy Quickens it (+1 move) until the end of
  its next turn (`_cenOnHit` in applyDamageToUnit); on a turn it has walked (`_cenMovedAt`) its basic shot cannot be dodged (`_cenOnTheRun`
  in doAttack's dodge roll and the attack button's hit chance).
- THE KIT (family `centaur`, + archery, horsebackriding, athleticism): Hoof Stomp (T1, 3x3 round it, Stagger), Parthian Shot (T2, a shot,
  then `cenHopBack: 2` springs it straight back from the target, stopping at a wall, a unit or a drop), Call of the Herd (T3, linePush 5,
  knockback 1), Sagittarius (T4, 3x3 up to 7 over walls, magic light, Blind). Rung 3 can be Ride-By. Finisher borrows Robin Hood's.
- Claude's picks (mondo named none): home Mount Olympus (with the Cyclops and the Minotaur), biomes ancient + forest, temper territorial,
  stats a first pass between Robin Hood and the Unicorn. The spells use the stock VFX of their kinds (no own VFX yet).

## THE MUSIC PRODUCER (2026-11-24, thread "Add the Music Producer unit"; mondo's own image + his plan: "I want him to build a beat progressively. He could add a beat, chords, bass, and melody ... just the notes in C major"; plan https://claude.ai/artifact/PCvHQykaa2oXjaY4umTK8K, sounds approved in the Beat Lab https://claude.ai/artifact/Cj3L7skrLrQ7HBJikSoSNV, project files `music-producer/`)
- HIS SPRITES ARE MONDO (12-08, mondo): the map/party sprite `music_producer_px2.png` (A-pose) and the portrait `music_producer_portrait.png` (sprites.js RACE_PORTRAITS) are Sprite AI restyles of mondo's own photos (`/mnt/project-files/mondo-sprites/`). The 3D model is still the 11-24 hoodie one until his Meshy model of himself lands.
Race `'music producer'` (male only, human, specialist, home Downtown / Mid Records, range 2, sonic resist / water weak, price 400). Model: Meshy
(his image, pad removed) at R2 `Assets/characters/races/music_producer/male/Meshy_AI_music_producer_Running.glb`, sprite `music_producer_px.png`
same folder (Sprite AI); THE UNIT GEAR holds the grey beat pad (pad B, `Assets/characters/gear/held/beat_pad.glb`, texture cut to 1024 px) in his
left hand. Family `beatmaking` + sonic, stagepresence, maincharacter. Finisher Platinum Record borrows the Popstar's `farewellTour` stage.
- THE SONG (unit._song, plain values, rides the state sync): tempo 90/120/140/160, drums, chordsOn + chords (up to 4 of Cmaj7 Dm7 Em7 Fmaj7 G7
  Am7 Bm7♭5: every chord with its 7th, mondo 11-24), sync, bass, melody (legato / staccato / arp), building, and the one-shot counters slapN,
  fillN, dropN, dropLanded. EARSHOT = 3 squares (Chebyshev). battle.js block "THE MUSIC PRODUCER".
- At each round end (`_mpRoundEnd` from _nrRoundEnd) every track playing works in earshot, unless he is SCRATCHED (stun, sleep, frozen,
  silence: `_mpScratched`): drums by tempo (90 allies take 15% less damage, live in applyDamageToUnit `_mpDamageMult`; 120 allies +15 MP;
  140 enemies Slowed 1; 160 allies Quickened 1 and he takes 15% more), chords heal 10 + 10 a chord, legato +20 heal, staccato +10% crit
  (rollCrit `_mpCritBonus`, live), arp 30 sonic on up to 3 enemies; bass = his hits +8% a track (live). Passive On Loop (`mpOnLoop`): +8 MP a track.
- THE MOVES (7 slots, 15 SP): Lay It Down (T1, pick a track), Beat Switch (T1, pick a tempo), Add Chord (T2, pick a chord or Syncopate: a
  fifth chord replaces the oldest; Syncopate toggles the off-beat chords and Discords enemies in earshot), Melody Style (T2), Slap Bass (T2,
  a displacement row: 100 sonic + knock back 1, the bass goes slap for 2 bars), Drum Fill (T3, multiHit 35/35/40/50, the fill with the toms),
  Bass Drop (T4, a `delayed` row 5×5 within 4, 120 + 15 a track and a chord). `mpNeeds` greys a move whose track is not in the song
  (spellBlockReason via `_mpBlockReason`). RACE_TREE = Lay It Down, [Add Chord, Melody Style], Drum Fill, Bass Drop; RACE_DEFAULT_KIT_EXTRAS
  adds Beat Switch, Slap Bass, Melody Style.
- BASS DROP (mondo 11-24): the cast sets `building` (the drums and the bass drop out, the riser climbs; the chords and melody keep going);
  state.js `_detonateDelayedSpellNow` calls `_mpDropLands` at the blast: +15 a track and a chord, then the drums and bass come back in and the
  chords and melody are gone.
- THE PICKER (mondo 11-24: "picker"): a `bpPick` row ('track' / 'tempo' / 'chord' / 'melody') opens its choices in the command menu's spot
  first (battle.js setTool → actionMenuView 'bpPick'; hud.js `_hrlgBeatBlades` from battle.js `mpPickChoices`), like Tune Frequency's
  sub-menu. The pick files state._bpPick (per-viewer: online.js skip list + guest UI keys) and re-arms the row for its CONFIRM; doSpell
  copies it to unit._mpPickHeld, finishAction's `_mpAfterCast` applies it (checked against the legal choices; none = `_mpAutoPick`, the
  CPU's). Online the guest's pick rides the cast as `bpPick`.
- THE SOUND: audio.js THE PRODUCER'S 4-TRACK (`EWBeat`, the Beat Lab's engine: WebAudio synth, a slot per voice in window.EW_BEAT_SAMPLES for
  mondo's samples later). A once-a-second driver starts it when battle.js `_mpSongToHear` returns a song (the side whose turn it is; else the
  other side's), stops it when none. Each client plays the synced song itself: nothing relayed. The battle music ducks to a third
  (getMusicBaseVolume); volume = the music slider × the mixer row music.producerBeat. Console: `ewBeatAudition()`.
- CPU (ai.js `_mpScoreAI`): a missing track first (drums most), the tweaks by who is in earshot, Bass Drop +10% a track.
- THE VFX (three-vfx-effects.js block "THE MUSIC PRODUCER", off `_CHPG_ON_BURST`, side colours `_psSide`, relayed through fire()): the four
  picks = notes rising off him + the 3-square earshot ring + a word card; Slap Bass = three low rings + SLAP!; Drum Fill = TAK TAK DOOM CRASH!
  in time with the hits; Bass Drop's cast = BUILD UP... (rings closing in, notes); the landing = `mpDropLand`, fired by battle.js
  `_mpDropLands` (rings + DROP!).
- THE 4-TRACK STRIP (mondo OK'd the mock-up 11-24, `music-producer/four_track_mockup.png`): hud.js block "THE 4-TRACK STRIP", a fixed
  PS1 window above the unit panel (`.ewd-actor`; bottom-left when that is hidden) while `_mpSongToHear` returns a song: four lamps, tempo,
  chords (the one playing now in amber from `EWBeat.now()`), melody, 16 beat lights (kick steps marked), BUILD-UP + the amber riser bar,
  SCRATCHED. Enemy producer = enemy colour. The earshot pulses on the floor once a bar (three-vfx-effects.js `mpEarshotPulse`). A 100 ms
  timer, one song object + one rect, no scene walks; each client draws it, nothing relayed.
- STILL TO COME: the pad on a strap, residents at Mid Records.

## THE PRINCESS (2026-11-24, thread "Add the Came A Lot Princess unit"; mondo: "a blonde princess of an ancient magical kingdom", then his pick Princess B of Came A Lot, then "can we go ahead and add that princess in the game")
Race `'princess'` (female only, support, types human + divine), the princess of Came A Lot. LORE: there was no princess anywhere
(notes, Relationship Web, DOOR_CAST) before her; nothing about her family is set (not called Arthur's daughter), only that she is
Came A Lot's princess and spoiled. Model: Meshy (concept `princess_f_b`, pink + white gown, tall gold crown, white boots, hands empty)
at R2 `Assets/characters/races/princess/female/Meshy_AI_princess_f_Running.glb` (heightRatio 1.03: the crown is in the measured
bounds), sprite `princess_px.png` same folder (Sprite AI restyle; project files `princess/sprites/`). First-pass stats; finisher
borrows pileOn (Happily Never After).
- HER RULE, Damsel in Distress (`prDamsel`): the first time each round an enemy's hit lands on her and she lives, every ally within
  3 gets +1 ATK stage (battle.js `_prDamselHit`, called from applyDamageToUnit next to the Point Guard's Assist; `unit._prDamselRound`).
  No allies near = nothing fires and the round's use is not spent.
- Wishing Star (T1): WEAK magic light damage, range 4. True Love's Kiss (T2): heal 130 + 1 cleanse, range 3. Spindle Curse (T3):
  Sleep 2 rounds, no damage, range 4 (any hit wakes). Happily Ever After (T4): 170 shield on her and every ally within 3.
  All four are plain rows (no new spell code); family `fairytale` (unique to her) + royalty, healingmagic, light.
- Meshy library casts: Magic_Genie (lib 9), Big_Heart_Gesture (lib 9), Dont_You_Dare (lib 9), Formal_Bow (lib 8), the trims the
  other rows already use. VFX: the element looks (light / arcane), side colours as everywhere.
- Residents: Came A Lot (HQ_NPC_PLACES `princess @K:Great Hall >K day`, the castle at night), the Keep's encounter list (w 5),
  DOOR_TEXT home Came A Lot, three roster lines. Proof: project files `princess/proof/` (probe `princess/probe_pr.js`).

## THE DEMIURGE (2026-11-26, thread "Add the Demiurge's two forms")
- 11-27: his eight spells have their own set pieces, camera, pace and sky: spells-vfx.md "THE DEMIURGE'S CATACLYSMS" (data.js `stagePace` on his rows).
mondo 11-26: "this guy is like the original creator of the black cube, the demiurge, cosmic abilities, spiritual abilities, the architect,
sacred geometry, fractal math ... one character but with 2 forms, and you can pick either, kinda like the male/female split ... one is more
physical attack and the other is more magic attack". Parts apart so they animate with his spells (cube spinning in the staff, wings, snakes).
- ONE RACE `demiurge`, TWO FORMS on THE COATS pattern (the Bear): male side = ARMOURED (⚔), female side = COSMIC (✦). data.js
  RACE_PROFILES.demiurge `labelMale / labelFemale / coats`. A team may field one of each.
- STATS PER FORM (new, any race may use it): data.js `RACE_GENDER_STATS[race][gender]` over RACE_BASE_STATS, read through
  `raceBaseStats(race, gender)`; `computeUnitStats(race, cls, zodiac, gender)` and party-builder.js computeStats / computeFullStats pass
  the gender. Armoured: HP 1260 ATK 140 DEF 125 INT 70. Cosmic: HP 1040 MP 220 ATK 60 MDEF 135 INT 172.
- FAMILY `demiurgy` (unique), RACE_TREE in pairs, RACE_GENDER_SPELLS gives each form its four:
  armoured (physical) Serpent Strike T1, Compass Sweep T2, Cornerstone T3, Golden Spiral T4;
  cosmic (magic) Void Gaze T1, Fractal Bloom T2, As Above, So Below T3, Tesseract T4. Finisher `fin_demiurge` "Unmade".
  ALL NAMES, NUMBERS AND THE FINISHER ARE A FIRST PASS for mondo to rename / rebalance (not canon). Pool: demiurgy, cosmic, fractal,
  astral, ancientknowledge.
- THE PARTS (three-renderer.js "THE DEMIURGE", on THE UNIT GEAR: `gear.demi`): the cube spins in the staff's cage (`dmCage` / `dmCube`);
  armoured = two shoulder serpents (9-bone chains that sway and lunge), the bladed tail, the horn crest, wings; cosmic = the halo, two
  void eyes, three orbiting cubes, the robe on THE SWAY spring chains (`ewsway_c40..47`), wings. Every part is in `_procRigDeps`, so the
  unit lands whole (nothing pops in late). `_demiTick` runs off the board loop's per-unit slot (`_demiSlot`), no scene walk.
- THE ACTS: `_DM_ACTS` (cast, strike, serpent, sweep, cube, spiral, gaze, bloom, halo); three-vfx-effects.js `_DM_SPELL_ACTS` maps each
  spell to one on the 'windup' intent (`ThreeRenderer.demiAct(uid, name, ms)`), which online.js already relays, so the guest sees them.
- LEFT OUT ON PURPOSE (no lore invented): a rule of his own / passive, element affinity, reach kit, residents and zone spawns, point of
  entry, NPC temperament, his place in the story, the feral form (not modelled; Meshy had 44 credits).
- Files: `bake-demiurge.js` (raw 10-13 MB Meshy GLBs -> 0.3-3 MB, the bones), R2 `Assets/characters/races/demiurge/{armoured,cosmic}/`,
  `Assets/characters/gear/demiurge/dm_*.glb`, portraits `demiurge_{armoured,cosmic}_px.png` (cut from his hero concepts).

## THE LEPRECHAUN + THE MEDIC (2026-11-27, thread "Make leprechaun, martian and medic spells")
mondo 11-27: Meshy concepts for a Leprechaun (m and f), a female martian, a doctor/nurse; then "wire them up ... make their unique race
spells and do their spell animation+vfx (do it in multiple passes if necessary)". The models are wired by the thread "Make Meshy concepts
for new characters" (race keys `leprechaun`, `medic`; the martian gets a female model). This thread = kits, rules, casts, VFX.
ALL NAMES, NUMBERS AND FINISHERS ARE A FIRST PASS for mondo to rename / rebalance.
- LEPRECHAUN (`leprechaun`, specialist, Anomaly by the wiring, he and she share the kit; nature resist, metal weak = cold iron).
  RULE, POT O' GOLD (passive `lpPotOfGold`): a hit he lands on an enemy pockets 1 Gold (`unit.lpGold`, 0-5; NEVER `unit.gold`, that is
  the kill bounty), each Gold = +5% crit chance on his damage spells (battle.js `_lepCastRow` raises the cast copy's `critChance`, the
  only way a spell crits), an enemy hit on him knocks 1 loose (`_lepOnHurt`). HUD chip `GOLD n/5` (hud.js). A fresh life = 0 (map.js).
  Kit (family `leprechaun`, signature "Luck o' the Irish"; pool + gambling, fae, trickery): Shillelagh T1 (melee, Stagger), Lucky Coin
  T2 (`critChance: 0.5`), Rainbow Road T2 (teleport 5, +1 SPD), Fool's Gold T3 (3x3, Charm 1), Pot of Gold T4 (3x3, `goldSpend: 30`,
  spends all: `_lepAfterCast`). Finisher `fin_leprechaun` "End of the Rainbow" (borrows hoard).
- MEDIC (`medic`, healer, Human; male = the DOCTOR, female = the NURSE, no spell shared, RACE_GENDER_SPELLS; poison resist).
  RULE, CRITICAL CARE (passive `mdCriticalCare`, field `lowHpHealBonus: 0.5`, read in battle.js `_healScaledAmount`, any passive may use
  it): a heal restores up to +50% more, scaled by the share of the patient's bar that is missing. Family `medicine` (signature); pool +
  healingmagic, chemistry, humangrit. Doctor: Reflex Test T1 (melee, Stagger), Prescription T2 (heal, cleanse 1, Regen), Defibrillator
  T3 (revive 40%, once a unit a match, 2 AP), Malpractice T4 (heavy magic, Bleed + Poison). Nurse: Sedative Shot T1 (Slow), Bedside
  Manner T2 (heal + Protect), Triage T3 (zoneHeal 3x3, 2 rounds), Code Blue T4 (healAll + cleanse 2, 2 AP). Finisher "Flatline" (theDose).
- THE MARTIAN GIRL: the female martian keeps the martian kit and gets two of her own (RACE_GENDER_SPELLS.martian.female, family
  `martian`): Hypno Sway T2 (Charm 1, -1 M.DEF) and Brain Probe T3 (lifeDrain, Silence). After the 1996 film's Martian Girl.
- CASTS: THE MESHY CASTS rows (`animClip`, settings copied from rows that already use each clip: one setting per clip name).
- VFX: three-vfx-effects.js block "THE LEPRECHAUN + THE MEDIC + THE MARTIAN GIRL": every look rides fire()'s staging beats (`_lmxStage`:
  windup = the travel timed by holdMs for Lucky Coin, Rainbow Road, Pot of Gold, Sedative Shot; burst = the hit), so the guest sees them;
  the impact / aoe / aura intents of these rows map to a quiet def (`lmxQuiet_fx`) so the plain element hit does not draw over them.
  The Gold's coin hop / loss: battle.js fires intent `coin` (`lpGoldGain` / `lpGoldLoss`). No words on cards (THE CLEAN READ).
- LEFT OUT ON PURPOSE (no lore invented): point of entry / home zone, residents, rarity, temper, the AI's read of Gold.
- Probe: `playtest_kitfight.js` (UNITS=race:gender,... SPELLS=... ; a real VS CPU fight, P1 casts its own kit, two frames a cast).
## THE NEW RACES 5 (2026-11-27, thread "Make leopard, draconian and flower spells"; mondo: "wire them up ... make their unique race spells and do their spell animation+vfx")
Three of the 11-27 Meshy concepts (project files `character-concepts/`). Their models, sprites and RACE_PROFILES rows are the wiring
thread's ("Make Meshy concepts for new characters"); the kits are here, and all three are in data.js + server.js AVAILABLE_RACES.
Plan posted in the thread; first-pass stats on the class medians, no Balance Lab run yet. battle.js block "THE NEW RACES 5" (after
THE BUTTERFLY GIRL), VFX three-vfx-effects.js "THE NEW RACES 5" (before THE ABOMINATION, kill switch `EW_NO_NR5_VFX`), CPU ai.js
scoreOffensiveHit + ccDenialValue. Probe: `playtest_kits.js` (a real VS CPU fight, P1 = the three, every race spell cast, frames).
- 🐆 **Leopard Girl** (`leopard girl`, female, assassin, home The Strip (Claude's pick: the Cats-musical fur), biomes urban + tropical,
  terrain tree, nature resist / ice weak; family `leopard` + feline, huntingskills, apexpredator, stagepresence; finisher Up a Tree =
  nineLives staging). RULE ROSETTES (`lgRosettes`): a round in which she lands no hit on an enemy (`_lgHitRound`), she fades at its end
  (Invisible 2 + `_lgAmbush`); the first hit she lands from hiding is a sure critical (`_lgAmbushCrit` in rollCrit + _spellCritRoll);
  an enemy hit on her spends it. Kit: Rake (T1, Bleed 2) · Pounce (T2, _mkCharge range 4, Stagger) | Drag the Kill (T2, `lgDrag: 2`: she
  backs up to 2 squares straight away from the victim and it is pulled into each square she leaves, `_lgDrag`) · Throat Hold (T3, Root +
  Silence 1) · Killing Bite (T4, ×1.5 on Bleed, execute under 20 %).
- 🐉 **Draconian** (`draconian`, male, no wings, bruiser, home Pyramids of Giza (his canon: the Draconians came for Egypt, the cats held
  them off; the Annunaki are Draconians), biomes ancient + desert, psychic resist / ice weak; family `draconian` + ancientknowledge,
  psychic, deepstate, blood; finisher Bow Before Draco = unmasking staging). RULE DOMINION (`dcDominion`): an enemy whose turn starts
  within 2 (Chebyshev) of him is Cowed (STATUS_DEFS `cowed`, stack in `_cowed` 1-3, his id `_cowedSrcId`; -1 ATK stage a stack in
  getStatStageCount via `_dcCowedStages`). Kit: Talon Rend (T1, +1 Cowed) · Tail Sweep (T2, round him, push 1, Stagger) | Reptile Eye (T2,
  range 3, Charm 1 + Cowed) · Royal Blood (T3, physical lifeDrain 50 %, ×1.5 on Cowed) · Kneel (T4, radius 2 round him, `perCowedStack`
  0.4 in _spellCritRoll, `dcKneel: 2`: 3 stacks = Stun 1, then every stack within 2 is spent, `_dcAfterCast`).
- 🌸 **Flower Girl** (`flower girl`, female, support, home Fairy Forest (Claude's pick), biome forest, nature resist / fire weak; family
  `blossom` + nature, healingmagic, seduction, fae; finisher Pushing Up Daisies = theBloom staging). RULE POLLINATE (`fgPollinate`): her
  spells dust enemies with Pollen (STATUS_DEFS `pollen`, `_pollen` 1-3, `_pollenSrcId`); a hit by an ally of hers (not her own, not a
  DoT or an echo) on a carrier heals that ally 6 % of its max HP and takes a stack, once a carrier an attacker's turn (`_fgPollenHit`).
  Kit: Petal Dart (T1, range 4, +Pollen) · Bouquet (T2, heal 115 + Regen 2) | Hay Fever (T2, 3x3 range 4, Blind 1 + Pollen) · Sweet
  Perfume (T3, enemies within 2 Charmed 1 + Pollen, allies within 2 +1 SPD 2 rounds, `fgPerfume`) · Spring Awakening (T4, healAll 130 +
  cleanse 1 within 3, `fgVines: 3` Roots every enemy within 3).
- CHANGES FROM THE POSTED PLAN (for mondo to overrule): the Flower Girl's rule became Pollinate (the plan's "In Bloom" was the
  Cheerleader's Spirit again); the Leopard's T2 alternative is Drag the Kill (the plan's Stalk was the Catgirl's Nimble Dodge again);
  Kneel reaches 2, not 3 (Dominion's own reach).
- Online: everything is host engine state (plain numbers + statuses) mirrored by the state sync; floats ride showFloatingTextForUnit's
  relay, looks ride fire() / fireGeometry() (relayed).

## THE COMING RACES 3 (2026-11-27, thread "Make Meshy concepts for new characters")
mondo picked Meshy concepts (realistic look, his rule: never cartoon) and said "wire them up. Split the work into multiple threads to make
their unique race spells and do their spell animation+vfx ... The bigfoot in a suit is just a model swap for agent forest in story mode."
IN (this PR, the COMING RACES pattern): RACE_MODELS_3D, the 128px Sprite AI sprites, RACE_SPRITE_GENDERS, RACE_PROFILES (first-guess types),
EW_ASSET_MOVES rows, `EW_COMING_RACES` = `monster truck`, `nutcracker`, `leopard girl`, `draconian`, `flower girl`, `leprechaun` (M + F),
`medic` (male = the Doctor, female = the Nurse). The MARTIAN got a female model + sprite (its kit is the existing one). Kits, stats, finishers
and THE UNLOCK (into data.js + server.js AVAILABLE_RACES) are the three spell threads' ("Make monster truck and nutcracker spells",
"Make leopard, draconian and flower spells", "Make leprechaun, martian and medic spells").
- 🛻 THE MONSTER TRUCK: no bones; one file put together from four Meshy parts (project files character-concepts/truck.py): ewMtBody (> ewMtHood,
  the fanged hood, hinged at its back edge, rotation.x < 0 opens it), ewMtWheel0..3 (FL FR RL RR; rotation.x spins), ewMtStrut0..3 (the hydraulics,
  pivot at the axle, scale.y follows the body). three-renderer.js THE MONSTER TRUCK: procRig `monsterTruck`, clips are keyframes on those nodes
  (_MT_POSES: idle, walk, castMelee bite, cast rev + roar, castAOE hop, castSupport bounce, castUltimate rear-up, hit, death);
  `ThreeRenderer.mtPose(slot, dur, pose)` adds / replaces a slot (pose(u) -> { y rx rz hood spin lean }).
- 🥜 THE NUTCRACKER: the Meshy rig + its own jaw mesh skinned to an added bone `ewJaw` (child of Head; project files character-concepts/jaw.py).
  Def key `jawBone: 'ewJaw'`; three-renderer.js THE NUTCRACKER'S JAW (_jawTick, after the clip in the unit loop) clacks it through casts /
  attacks, snaps on a hit, hangs open in death; `ThreeRenderer.jawOpen(uid, 0..1, ms)` holds it. Looks only: a spell that calls it must relay it
  for the online guest (RULE #2).
- AGENT FORREST (story): data.js DOOR_CAST.forrest `model: 'forrest'` -> sprites.js DOOR_CAST_MODELS.forrest (the bigfoot in an agent's suit,
  `bigfoot/agent_forrest/Meshy_AI_agent_forrest_Running.glb`). The roster bigfoot is unchanged.
Files: R2 `Assets/characters/races/<monster_truck|nutcracker|leopard_girl|draconian|flower_girl|leprechaun|medic>/<gender>/` (+ `.opt.glb`,
in ASSET_MANIFEST), `martian/female/`, `bigfoot/agent_forrest/`. Sources, scripts, sheets: project files `character-concepts/`.

THE NUTCRACKER REMADE (same day, mondo: "the nutcracker body came out a little distorted"): the first model's long coat tails and
square shoulders tore when it walked (a rig can't fix that), so it was regenerated as a jointed wooden doll (short jacket, ball
joints; concept `character-concepts/concepts/nutcracker_body_v2a.png`) and rigged. Its jaw = the lower teeth, lip and beard cut
free of the body by `character-concepts/jaw2.py` (skinned to `ewJaw`, a dark mouth plate behind on Head); the bone hinges 0.58 m
behind the head, so sprites.js `jawSwing: 0.09` (radians at amount 1, three-renderer.js `_jawTick`, default 0.45) makes it DROP
down its chest slot like a real nutcracker. File `Meshy_AI_nutcracker2_Running.glb` (+ .opt); the old one stays on R2 unused.
Before / after: project files `character-concepts/nutcracker_before_after.jpg`. The 128 px sprite is still the first concept.

## THE MONSTER TRUCK + THE NUTCRACKER (2026-11-27, thread "Make monster truck and nutcracker spells")
mondo 11-27: "a monster truck, like a literal monster that is a truck ... it's hood could be a separate part and it has like fangs,
and the wheels could be separate too so they could spin, maybe even hydraulics", and a Nutcracker "so its mouth can move like an
actual nutcracker"; then "wire them up ... make their unique race spells and do their spell animation+vfx". The MODELS + their procRigs
are the wiring thread's ("Make Meshy concepts for new characters": RACE_MODELS_3D, sprite, RACE_PROFILES, RACE_SPRITE_GENDERS,
EW_COMING_RACES, three-renderer.js "THE MONSTER TRUCK" / the nutcracker's `ewJaw` bone). This thread: the kits, rules, stats, finishers,
AVAILABLE_RACES (data.js + server.js), codex lore, the VFX and the spell moves of the parts. ALL NAMES AND NUMBERS ARE A FIRST PASS.
- `monster truck` (tank, family `monstertruck`, spellType tech; pool monstertruck, drivingskills, machinery, apexpredator, fire).
  RULE, REVS: any walk banks 1 Rev a square driven (battle.js `_mtBankRevs` in finishMoveAt, beside the Skater's bank; STATUS_DEFS
  `revs`, count on `unit._revs`, cap 5, clock 2 so it reaches the next turn). Chomp T1 (bite, Bleed), Ram T2 (tackle 4, push 2,
  `revsSpend: 25` a Rev, spends all), Hydraulic Slam T3 (self 3x3, push 1, Stagger), Burnout T4 (self 5x5, Burn + Blind, its
  selfStatusAfter fills Revs to 5). `revsSpend` lands in _runPostEffects as a second blow and in the forecast (`tag: 'revs'`).
- `nutcracker` (bruiser, family `nutcracker`, spellType anomaly; pool nutcracker, hauntedtoy, christmasspirit, militarysupport,
  swordsmanship). RULE, CRACKS: its bites put Cracks on the enemy (STATUS_DEFS `cracked`, count on `unit._cracks`, cap 3, clock 3).
  Clack T1, Quick March T2 (dash 4 with sweep), Crack Open T3 (`crackSpend: 45` a Crack, spends all; at 3 the target is Broken 1 round;
  battle.js `_ncCrackOpen`), Nutcracker Suite T4 (self 5x5, Crack + Slow). Casts: Crack Open = Angry_Ground_Stomp, the Suite =
  Joyful_Dance_with_Hand_Sway (lib 9).
- Finishers `fin_monster_truck` "Crushed" (borrows the Honda Civic's hitAndRun staging), `fin_nutcracker` "Cracked" (borrows joust).
- VFX: three-vfx-effects.js "THE MONSTER TRUCK + THE NUTCRACKER" (fang rows, tyre tracks + exhaust, the slam's crack + dust ring, the
  burnout's skid circle + fire ring + smoke; wooden jaws, a gold crack, walnut shards, the Suite's gold waltz ring + sugar-pink snow).
  Seat colour rings like the bear's. Kill switch `EW_NO_MTNC_VFX`.
- THE PARTS MOVE (three-renderer.js): the truck's own clips in `_MT_POSES` (`animSlot` on the rows): `mtChomp` (nose up, hood wide,
  snap, a second bite), `mtRam` (squat + rev, wheels a blur, lunge with the jaw open, shut at the crash), `mtHop` (struts squat, leap,
  slam, bounce), `mtBurnout` (front braked, `spinR` = the back axle only, body shudders, jaw roars). `_mtClip` takes `spinF` / `spinR`
  (one axle's extra turn) beside `spin`. The nutcracker's jaw: `ThreeRenderer.jawAct(uid, 'clack'|'crack'|'march'|'suite', ms)`
  (`_jawPat` inside `_jawTick`), fired on the windup beat by three-vfx-effects.js `_NC_SPELL_ACTS` (online.js relays windup).
- Burnout has `vfxElement: 'fire'`, not `element: 'fire'`: the fire element lit the grass under the truck and burnt it.
- THE KIT PROBE `playtest_kit.js` (KIT=truck|nut|both|ram, CLOSE='{"zoom":2.6,"tilt":58,"yaw":30}', PICS=ms,...): real game, a VS CPU
  board, the kit cast in a row with Revs / Cracks / HP / push read after each step. A target out of the team's sight is refused
  ("Out of sight"), a blocked charge says "Terrain blocks the spell path": the probe's fixed squares, not the spell.
- LEFT OUT ON PURPOSE (no lore invented): element affinity, home zone, biomes, residents, NPC temperament, story place.

## THE FLOATING BRAIN'S PIECES (2026-11-27, thread "Animate the floating brain's pieces")
mondo: "Can we make individually animated pieces for the floating brain; it feels stiff compared to the other units that have tentacles
hanging, it'd be nice if the eye could move around too." The Floating Brain (`boltzmann brain`) was one still Meshy mesh (`clips: {}`).
- THE FILE: `Assets/characters/races/boltzmann_brain/male/boltzmann_brain_v4.glb` (v2 = the first cut, see THE LIDS' FLICKER), cut from the still model by the repo tool
  `bake-brain.py` (numpy + pillow, no Blender, NO Meshy credits; a copy in project files `floating-brain/`). The old file stays on R2.
  Nodes: `ewBbBody` (the brain, a node at its middle) > `ewBbBrain` (its mesh), `ewBbEye` (a real ball in the socket: the painted eye
  cap, 419 triangles, is cut out and its own picture is wrapped on the ball; gaze +Z), `ewBbLidU` / `ewBbLidD` (two lids, rest = open
  under the socket's rim, rotation.x toward 0 shuts them) and nine chains `ewsway_c<k>_<j>` (4 to 9 joints): the nerve tendrils were
  already loose pieces of the mesh; each is skinned to its own chain and fattened x4 at the root down to x1.6 at the tip (hair thin
  before: on the board they were one pixel). One short stub stays on the brain. The file faces +Z now (`yawOffset: 0`).
- THE MOVES: three-renderer.js "THE FLOATING BRAIN" (procRig `brainBody`, built like the Monster Truck: `_BB_POSES`, a pose = a function
  of u giving y z x rx ry rz s ex ey es lid). idle (9 s: hover, drift, a slow throb, the eye's script of looks `_BB_LOOKS`, four blinks),
  walk, cast, castMelee (the stare lunge), castAOE (a whole turn), castSupport (a slow blink), castUltimate (the eye rolls right
  round), hit (squint), death (the eye rolls up, the lids fall, it tips and sinks). Its four spells have their own (`animSlot` on the
  rows in data.js): `bbSpike` Thought Spike, `bbDread` Existential Dread, `bbObserve` Observer Effect (it looks up at its own brain),
  `bbCollapse` Vacuum Collapse (crushes in, bursts back). `ThreeRenderer.bbPose(slot, dur, pose)` adds or replaces one.
- THE TENDRILS: THE SWAY swings them behind every move by itself. New in the sway for it: def `sway.wave` / `sway.waveHz` = a slow
  wave that runs down each chain, so they drift while the brain hangs still (any swayed model can use it). Its settings are on the
  def (sprites.js): stiffness 1.2, gravity 0.25, drag 0.3, wave 0.14. wave 0.55 + drag 0.2 threw the tips over the brain: keep it small.
- ONLINE (RULE #2): looks only, each screen plays the clips from the synced cast, nothing new to relay.
- THE PROBE: `TAG=a SHOTS=4 GAP=900 ZOOM=6 ACTS=idle,nrObserverEffect,hit,death node playtest_brain.js` (a real VS CPU board, the
  camera close; each picture comes with the live rig's numbers: the eye's turn, the lids, the brain's lift / nod / throb, three
  tendril tips against their roots). ZOOM over 6 pushes the brain off the top of the frame.
- THE LIDS' FLICKER (same day, mondo: "looks like there is z-fighting with the eyelids blinking"): the lids sat at 1.03 x the eye's
  radius over a ball at 0.985 (0.16 world units apart on the board; camera near 1, far 20000), and a swollen eye (`es`) grew through
  them. Now the file is `boltzmann_brain_v4.glb` (a NEW name: R2 files are cached for good): ball 0.95, lids 1.10 (0.53 world units),
  open = 60 degrees back under the rim; a clip with `es` over 0.05 puts the lids away (scale 0.001) until the eye shrinks (Dread's
  swell went, so its lids still flutter); `_bbLidTick` (the unit loop) gives each brain's lids their own material with
  polygonOffset, so they always draw over the ball (the board swaps a unit's materials for Lambert after the build, so a flag set in
  the builder is lost). Read in the live game by the probe: `lidOffset: true:MeshLambertMaterial:own`.
- NOT DONE: in a fight the tendrils read dark, the ink outline is as wide as they are; the eye does not follow the camera or a
  target, it plays its script; no new VFX or sound for the spells.
## THE OCCULUS: LOOSE WINGS, A LIVING EYE (2026-11-27, thread "Loosen up the Oculus eye's animations")
mondo: "make the occulus eye similar [to the Floating Brain] and improve its wing animations, i feel like its kinda stiff". The Occulus was
already a procRig (`occulusWings`: two rigid bat wings on hinges + the game's eyeball, no lids). NO new model, NO Meshy credits, no new R2 file:
all of it is three-renderer.js + four `animSlot`s in data.js.
- THE LOOSE WINGS: each bat wing is a SkinnedMesh now (`_occSkinWing`: a copy of the pair's geometry, the pair's own stays plain for the
  creator and the spells), four bones down its span: the shoulder + `ewOccWL1..3` / `ewOccWR1..3` at `OCC_J` (1.05 / 2.1 / 3.1 of 4.3), a
  vertex shared between two bones by how far out it sits. `_occClip` gives the joints FOLLOW-THROUGH by itself: joint j plays the hinge's
  turn `OCC_LAG` (0.075 s) a joint late, so the tip trails every beat and whips past a stop (soft cap `OCC_BEND` 0.42 rad a joint; 0.55
  kinked on a snap). Baked into the clips, not a live spring: the same on every screen, nothing to relay.
- New pose fields: `lc` / `rc` (the wing curls forward round the eye), `lf` / `rf` (it folds, the tip droops), `ex` / `ey` (the eye turns
  off where it looks), `lid` (1 open, 0 shut, up to 1.3 wide). The clips carry them on an empty node `ewOccLook` (position = ex, ey, lid).
- THE LIVING EYE: `_procRigAttachEye` gives a holder with `userData.lids` (the Occulus only; the Seraphim's eyes stay bare) two lids on a
  socket (`ewOccSocket`) that turns with the stare (viewer at rest, the facing while a cast holds `ewOccGaze`); `_procRigEyeTrack` turns the
  ball inside it by the clip's look and blinks. The lids sit at 1.12 x the lid radius with polygonOffset on their own material from the
  start (the eye is built after the board's material swap, so no tick like `_bbLidTick` is needed): the brain's flicker lesson.
- idle is 9 s now (was 3): nine beats, a script of looks `_OCC_LOOKS`, five blinks, the wings breathing (curl + fold). Every old pose got
  lids / curl (hit = a squint and a darting eye, death = the eye rolls up and the lids fall, guard = the wings really wrap).
- ITS OWN SPELLS (`animSlot` + `animStrikeMs` on its rows): `occAntimagic` Antimagic Gaze (a hard blink under clapped wings, the eye
  snaps open huge, wings locked wide, it pushes the stare down the line), `occEveryEye` Every Eye at Once (five darts of the eye, a jolt
  and a wing flick each), `occDeathGaze` Death Gaze (wings high, lids a slit, the eye tears open, wings hook down like claws, it bears
  down), `occOmni` Omni-Vision (the eye rolls right round twice, one slow blink). Psychic Beam / Hypnotic Pulse keep castChannel /
  castPsychic (now with lids and a spiralling eye).
- A CAST CANNOT WAIT FOR A LONG WIND-UP: the blow lands when the camera's source hold ends; `animStrikeMs` only starts the clip earlier
  inside that hold (battle.js _releaseCastSprite). A 600-900 ms wind-up put the damage number before the move. So the wind-ups are short
  (the strike 260-340 ms in) and the HOLD after it is long.
- THE PROBE: `TAG=a SHOTS=5 GAP=800 ZOOM=6 MARKS=30,300,600 ACTS=idle,goAntimagicGaze,raceDeathGaze node playtest_occulus.js` (a real VS
  CPU board; each picture with the rig's numbers: look, lids, hinge, joints). The cloud browser runs the game slow and a cast waits for
  its camera, so a spell's pictures count from the moment its clip starts; `TRACE=6000` = no pictures, the eye sampled every 60 ms.
- NOT DONE: the dock / the viewer do not run the eye's tracker, so there the lids stay open and the eye still (the wings move); no new
  VFX or sound; from behind (a spell camera over its shoulder) you see the back of the lids.
## THE ORIGAMI GIRL (2026-11-27, thread "Build origami girl's spells and VFX")
mondo 11-27: "a piece of paper with actual folding animations ... weak to fire and water ... Swordigami where it either turns into a
sword ... Kamikaze where it folds into a paper airplane and crashes into the target ... folds into that fortune game", then "add her
in the game as a unit and then start a new fable thread to build her spells and vfx and all that, dont know why youre only doing one
tiny step at a time". The plan he approved: Claude Doc "Origami Girl: character plan" (https://claude.ai/artifact/QkgS6P3cZrjBRyCYD5RheU).
Her BODY (race row, model, wings, stats, weakness fire + water) is the unit thread's (models-assets.md "THE ORIGAMI GIRL IS A UNIT");
the folding sheet is three-renderer.js THE ORIGAMI (models-assets.md "THE ORIGAMI"). This thread: the kit, the rule, the fight's
folding, the VFX, the finisher, AVAILABLE_RACES (data.js + server.js), the codex line. ALL NAMES AND NUMBERS ARE A FIRST PASS.
- `origami girl` (specialist, family `origami`, spellType anomaly; pool origami, swordsmanship, fortunetelling, ninjutsu, trickery).
  SHE IS THE WEAPON: a row with `ogFold` (sword / plane / fortune / crane) folds her own sheet into the tool.
- RULE, THE FOLD: the shape she cast stays on the board until HER NEXT TURN starts (battle.js `_ogTurnStart`) or she casts again
  (`_ogBeginCast`). It is a status (STATUS_DEFS `foldSword` +1 ATK stage and a sure counter (getCounterChance returns 1: front or
  side, like any counter); `foldPlane` "Crumpled" -1 DEF stage; `foldFortune` +1 M.DEF stage; `foldCrane` grantsFlight: she hovers,
  like Levitating). All four are dispelProof, duration 2 (her turn start clears them first). `unit._ogFolded` = the shape's name.
- THE SIX ROWS (RACE_SPELLS: Swordigami, [Kamikaze | Paper Star], [Pick a Number | Paper Fan], Thousand Cranes):
  Swordigami T1 (melee 95, Bleed 2). Kamikaze T2 (kind damage + chargeToTarget, range 5, 90 +`ogPerSquare` 20 a square flown as a
  second blow: `_ogCrash` in _runPostEffects, in the forecast too as `tag: 'flight'`; selfDamagePct 8 %). Paper Star T2 (range 4, 85,
  Bleed 1, no fold). Pick a Number T3 (range 3, `procedure` + `anyTeam`: the Plastic Surgeon's ally-or-enemy machinery, _psCastRow,
  nothing of his Work Done since that is race-gated; `ogFortunes` = four casts a side, one rolled with engineRng in `_ogCastRow`:
  enemy Slowed 2 / -1 ATK / -1 DEF / Blind 1, ally Quickened 2 / +1 ATK / +1 DEF / Regen 2; the roll's number + label float over the
  target). Paper Fan T3 (linePush 4, 95 magic wind, push 2, no fold). Thousand Cranes T4 (aoe 3x3 within 4, 110, `aoeAllyHeal` 70).
- Finisher `fin_origami_girl` "Seven Folds" (NOBODY FOLDS EIGHT): borrows the thousandCuts staging (paper cuts) and `overlay:
  'sevenFolds'` folds the victim's own body in half seven times (three-renderer.js oriAct 'sevenfolds': its model's width, then its
  height, halved in turn with the fold's snap; it stays a stamp while it dies).
- THE ORIGAMI IN A FIGHT (three-renderer.js, after THE FOLD IN A FIGHT): `ThreeRenderer.oriAct(uid, what, o)`. A fold name hides her
  body and folds THE ORIGAMI's sheet in her place inside the cast's own windup (`holdMs`); 'strike' = the shape's blow (the sword
  spins on its point and chops, the plane crumples and lies where it landed, the crane beats its wings); 'roll' = the fortune game's
  flaps turn the rolled colour (`S.setQuad`: a colour a quarter of the sheet; four colours until it is read). The held shape is
  drawn from the unit's STATUS, so a guest sees it from the state sync alone (`_oriWatch`, one race check a unit). THE CRANE cannot
  be made with flat folds: the sheet folds to a packet (`_ORI_RECIPES.cranePack`) and a hinged paper crane built in code
  (`_oriCrane`: body, neck, head, tail, two wings) opens out of it (the plan's fallback; no solver). HER DEATH (mondo: "crumble up
  into a wad of paper"): startDeathTween -> `_oriWad`: a sheet her size crushes into a ball, hangs a breath, drops, bounces, rolls.
  Off: `EW_NO_ORIGAMI_FIGHT`. Probe read: `ThreeRenderer.oriState(uid)`.
- VFX (three-vfx-effects.js "THE ORIGAMI GIRL", all paper): `_ogStage` rides fire()'s windup (she folds; Paper Star's star flies,
  Paper Fan's pleated fan opens and swings, the plane's wake) and burst (the paper cut: a white crescent and one thin red line; the
  crash: scraps, a ring, a crumple star; the flock: 14 small paper cranes from `ThreeRenderer.oriCrane` sweep the 3x3; the gust).
  `fire('ogact', spellId, { uid, fx, scale, owner })` = a look by name from battle.js `_ogAct` (the sword's counter 'strike', the
  flap 'roll' with its number card, 'sevenfolds'): it uses keys online.js already relays, so NOTHING was added to online.js.
  Off: `EW_NO_ORIGAMI_VFX`.
- RULE #2: every look rides VFX3D.fire (relayed); the statuses and `_ogFolded` / `_ogFromX` are plain values in the state sync; the
  roll is the host's (engineRng).
- THE KIT PROBE: `UNITS="origami girl:female,…" SPELLS=ogSwordigami,… EARLY=350,650 FRAMES=3,900 node playtest_kitfight.js`
  (`EARLY` = frames inside the windup, added for the folds; linePush + tackle rows are aimed at an enemy now).
- NOT DONE / HIS CALLS: Swordigami as a sword an ally holds (the plan's third way); the Wet rule (Wet knocks her out of her shape:
  not built, looks only either way); the girl's three-move fold into a packet before the swap (the swap is a quick pop with scraps);
  numbers printed inside the fortune game (colours only; the number floats over the target); sound (none generated, his rule); a
  balance lab pass; affinities beyond fire + water, home zone, residents, story place (no lore invented).

**After the close-up run (11-27, same PR):** the held shape opens when a cast of hers GOES THROUGH (`_ogAfterCast`), no longer before the gates
(a refused cast used to unfold her). So a held sword's ATK +1 counts for her next cast. A new fold over a held shape opens it fast (0.016 s a step,
the crane shuts in 0.1 s) so the plane is folded before the flight. The held plane is 1.1 (was 1.3). Probe: `KIT=ori CROP=1280x720 CLOSEZ=2.7 node playtest_kit.js`
(her real model by the party; `CLOSEZ` = a hand zoom, the cinematic camera off; `home` / `foe1` step keys place the pair). Seen in it: sword, plane, fortune
(four coloured flaps, the roll text), fan + gust, the crane, the wad; Seven Folds and the unfold fired with no error but the camera was not on them.

**THE ORIGAMI ON THE STAGE (11-27, mondo: "im not seeing the folding animations ... in the party builder when i hover over those spells, she's
supposed to actually turn into the sword not swing a sword"):** the party builder's preview (three-renderer.js `_cvPreviewSpell`) never ran the fold:
the fight's folds key on a board unit, the stage's hero is not one. A row with `ogFold` now folds her first (`_cvOriStart`, 0.95 s, the same sheet
and recipes), then the beat plays with the shape in her place (`_cvOriStep`: the sword spins on the strike, the plane flies the charge and crumples,
the fortune game opens and shuts and shows one colour, the crane opens and flaps), is held 0.7 s (the crane 1.3 s) and opens (`_cvOriRelease`).
Paper Star and Paper Fan have no `ogFold`: she keeps her own shape. Seen in a probe that mounts `EWCharViewer` and calls `previewSpell`.
## THE SNOWMAN (2026-11-27, thread "Add a snowman character")
mondo 11-27: "Can we also add a new character, Snowman, and make all the individual parts for it like the carrot and the stick arms
and the 3 snow ball body parts, etc and give it unique animations for its spells." One thread, one pass: concepts, part models, the
assembly, the rig, the race, the kit, the VFX. ALL NAMES AND NUMBERS ARE A FIRST PASS.
- THE MODEL: Meshy concepts (realistic) -> image-to-3D of five parts (ONE snowball, the carrot, ONE stick arm, the top hat, the
  scarf), put together by project files `snowman/tools/assemble.py` (bpy) into ONE file,
  `Assets/characters/races/snowman/male/snowman.glb` (+ `.opt.glb`, in ASSET_MANIFEST): the ball three times (and once small in the
  twig hand), the stick twice (mirrored), the scarf cut into its ring and its two tails; the coal (eyes, five mouth lumps, three
  buttons) and the twig brows are made in the script. 26 nodes, no bones, each part's pivot where it turns: `ewSnBody` (the base
  ball's centre) > `ewSnBase`, `ewSnTorso` > `ewSnMid`, `ewSnBtn0..2`, `ewSnArmL/R` (the stick along +Y; ArmR > `ewSnBall`),
  `ewSnScarf` > `ewSnTailL/R`, `ewSnNeck` > `ewSnHead` > `ewSnNose`, `ewSnEyeL/R`, `ewSnBrowL/R`, `ewSnMouth0..4`, `ewSnHat`.
  Rerun: `python3 -I assemble.py <models dir> <out.glb> [--shots <prefix>]`, then optimize, `--put`, the manifest
  (`node manifest-assets.js <the snowman folder> --prefix Assets/characters/races/snowman/ --merge`: the prefix must be ITS folder,
  a wider prefix drops every other row under it).
- THE RIG: three-renderer.js "THE SNOWMAN", procRig `snowman` (`_snBuild`, `_SN_POSES`, clips made by the Abomination's `_abClip`).
  idle (it breathes, looks left and right with its coal eyes leading, blinks, the tails swing), walk (the BASE BALL ROLLS under it,
  the rest wobbles on top), castMelee (a stick slap), cast (both sticks up, the hat lifts and turns), castSupport (tips its hat),
  hit (the head is nearly knocked off, the hat jumps), death (it falls apart: the head lands face down with the carrot in the
  floor, the middle slides off, the sticks drop, the scarf slumps on the sagging base; held). `_snLive` = what always lives (tails,
  blink, the mouth's coals: grin / scowl / "oh", the brows). `ThreeRenderer.snPose(slot, dur, pose)` adds or replaces a slot.
- `snowman` (tank, family `snowman`, spellType anomaly; pool snowman, winter, christmasspirit, northpole; ice resist, fire weak;
  terrain ice). RULE, COLD SPOT (battle.js `_snRoundEnd`, in the round-end loop): every enemy next to it is Slowed 2 rounds; one
  already Slowed there is Frozen 1 round and its Slow is spent; a Frozen one is left alone; a Frozen or Stunned snowman chills nobody.
  Snowball T1 (range 4, weak physical, ice, Slow 2; clip `snSnowball`: the right stick digs a handful out of its own base, winds
  up and throws, the ball leaves the hand at 650 ms), Carrot Jab T2 (melee, Blind 1 + Bleed 2; `snCarrot`: the head rears back,
  the carrot shoots out to four times its length, quivers, snaps back), Roll Up T3 (tackle 4, push 1, +40 on a crash,
  `bonusVsStatus` frozen x1.5; `snRoll`: sticks tucked, head and middle sunk into the base, the whole of it tumbles three times
  and springs back up, the hat last), Snow Day T4 (self 5x5 magic, Slow 2; `snSnowDay`: the base spins one way, the middle lifts
  and spins the other with the sticks out like a rotor and the scarf flung wide, the head and the hat higher still, then the three
  balls drop back one, two, three). Each row has `animSlot` + `animStrikeMs`.
- Finisher `fin_snowman` "Snowed In" (borrows the Ice Queen's flashFrozen staging).
- VFX: three-vfx-effects.js "THE SNOWMAN" (kill switch `EW_NO_SNOWMAN_VFX`): the snowball flies (`bolt`, `_pzFly`) and bursts;
  the carrot's orange streak; Roll Up's pressed track + chunks off the crash; Snow Day's frost sheet + a three-armed blizzard.
- ONLINE: the clips ride the cast animation and the VFX ride the spell intents like every kit's; Cold Spot is host-side and its
  statuses state-sync. Nothing new to relay.
- THE PROBE: `RACES='snowman,snowman,snowman,snowman' TAG=sn PICS=200,450,700,1000,1400 node playtest_kits.js` (PICS = extra
  frames of each cast; the probe now reads a male-only race's gender from RACE_SPRITE_GENDERS).
- LEFT OUT ON PURPOSE (no lore invented): home zone, residents, NPC places, story place, codex customs row. Sources, scripts,
  concepts, sprite: project files `snowman/`. Meshy: 6 pictures (54) + 5 models (150) = 204 credits.

## THE LOOSE WINGS EVERYWHERE (2026-11-27, thread "Give every winged unit expressive wings")
mondo: "give all units with separate wings that level of expression too? Maybe they can all beat a little different. Any other units need
separate wings or would benefit from one of their parts getting a separate animation?" The Occulus's loose wings, for every wing, at run time.
Code: three-renderer.js "THE LOOSE WINGS EVERYWHERE" (above `_gearTick`). No Meshy credits.
- **The bones.** `_wfSkin` skins a wing to four bones down its span (`ewLW0..3`): THE UNIT GEAR's wings (`_gearBuild`) and the Unicorn's
  (`_uniBuild`). A body's own baked wing bones `ewwing_L/R` get three more bones at load (`_wfSplitBaked`, called from `_swayScan`).
- **The follow-through.** `_wfTick` (in `_swayTick`, after the clip and the gear's beat) keeps a short record of each hinge's turn on the
  wings' own clock (the frame's dt, capped at 0.05 s, so a slow frame is slow motion) and gives joint j the turn the hinge made `lag` seconds
  a joint earlier, times `flex[j]`, soft-capped at `bend`. Whatever turns the hinge (the beat, a clip track, an act) the tip trails and whips.
- **The beats, `_WB`.** One row a beat: rhythm (steady / heavy / glide / flutter / ruffle / butterfly), rate at rest and on the move, rest
  sweep and raise, depths, how far the right wing runs behind, lag / flex / bend. Gear wings: `gear.beat` (left out = the wing kind).
  Baked wing bones: `sway: { wings: '<beat>' }` on the def (left out = `butterfly`).
  | unit | beat | reads as |
  |---|---|---|
  | Angel (both) | angel | slow, deep, even |
  | Fallen Angel | raven | lower and further back, slow, a shiver down the feathers every 5.5 s |
  | Valkyrie | valkyrie | two strong beats, then held open and high |
  | Fairy | fairy | an insect buzz in bursts, a breath between |
  | Dragon | dragon | heavy: quick down, slow back, the loosest tips |
  | Demiurge armoured / cosmic | archon / aeon | heavy / very slow and in step; his acts still spread and beat them |
  | Butterfly Girl | butterfly | as before (folds shut behind her), now bending |
  | Unicorn | pegasus | its clips turn the hinge; only the follow-through is new |
  | Demon (male) | demon | heavy bat beat |
  | Gargoyle (both) | stone | slow, stiff, a shiver now and then |
  | Mothman | moth | slow open and close, a shiver |
  | Nephilim | grigori | great folded wings, slow |
  | Incubus (succubus male) | imp | quick small bat beat |
  | Monarch | mantle | the wings she wears down her back open and close a little |
  | Cicada Brood | cicada | shut along the back, a rattle in bursts |
  | Bee Queen | bee | a buzz in bursts |
- **The moments.** `_wingSlot(entry)` (the board, each frame, roots flagged `userData.ewWings`) reads the slot: walk / run = quicker and
  1.55x deeper; any cast = `flare` (wide, hard beats) or `strike` for the melee kinds (pulled back, thrown open); hit = `flinch` (clapped
  shut, then shaken out); block / dodge = `tuck`; death = folded and still. The Demiurge keeps his own acts for casts (`_demiTick` adds
  `c.spread` / `c.beat` to the moment). Local looks only: the guest's wings read its own copy of the slot, nothing relayed.
- **The freed wings.** Nine units whose wings were one skin with the body got wing bones with `bake-wings.py --soft` (models-assets.md
  "THE SOFT WINGS"): new files `..._wings_...glb` / `..._wt_...glb` beside the old ones on R2.
- **The loose tails.** `bake-tail.py` (models-assets.md "THE LOOSE TAILS") lays one chain of THE SWAY's spring bones down a tail: Demon
  (male), Gargoyle (both), Incubus, Draconian, Rat, Sewer Gator, Kaiju. Def: `sway: { stiffness: 2.2, gravity: 0.1, drag: 0.3, maxRoot: 35, maxBend: 22, wave: 0.5,
  waveHz: 0.4, caps: [] }`.
- **Looked at, no wings in the model:** Demon (female), Demon Princess, Halfdemon (both), Succubus (female: a tail under a gown), Eagleman
  (a man in a suit), Mantid, Quetzalcoatl (two small shoulder pieces), Overlord (a cape), Dream Eater (back spines). Separate wings for
  these = a wing file + `gear.wings` (Eagleman, Quetzalcoatl, Succubus f, Demon f are the natural ones) or new Meshy parts: his call.
- **Probe:** `TAG=a SHOTS=3 ZOOM=4.5 ACTS=idle,walk,hit,death RACES="angel:female,dragon:male" node playtest_wings.js` (four races a run;
  it prints each wing's hinge and joint turns). LESSON: three-renderer.js already had `_lwTick` / `_lw*` (the late look); a second
  `function _lwTick` silently replaced it. Grep a new helper's name before using it; these are `_wf*` / `_wb*`.
- Not done: the creator's Wings part (player-made looks) still beats stiff (`_ewWingPair` meshes, its own code); wing sounds; more tails
  The tool was tried and NOT wired on: Dinosaur (the chain starts under a thigh: its biped rig sits wrong in a T-rex), Loch Ness (a stub),
  Catgirl / Sharkman / Mermaid / Werewolf / Goatman (no tail piece found), Kraken / Jellyfish (many tentacles: needs one chain a tentacle).
## THE ACTOR (2026-11-27, thread "Add actor and actress with costume transformations")
mondo 11-27: "add an actor/actress, i have their audition look, red carpet look, romeo and juliet, and action stars, they should have a
unique playstyle that uses transformations for different spells and stuff, kinda like the time cop or aliens with their spaceships."
ALL NAMES AND NUMBERS ARE A FIRST PASS. No lore invented (home biome `urban` = a guess; no residents, no codex line).
- MODELS: his five concept pictures (project files `actor/concepts/mondo/`), the pairs cut in two; the action stars were RESTYLED on Meshy
  (text-to-image with his picture as the reference, same faces) to a look of our own, not the well-known adventure heroes his concept leaned on
  (him: a quilted vest over a maroon henley, khaki cargos; her: a cropped biker jacket, white crop top, black cargos). Eight Meshy image-to-3d
  + rigs (`actor/model.py all`), the `_running` export used. R2 `Assets/characters/races/actor/<male|female>/Meshy_AI_<actor|actress>_
  <audition|redcarpet|romeo|juliet|action>_Running.glb` (+ `.opt.glb`, in ASSET_MANIFEST), sprites `actor_px.png` / `actress_px.png` (Sprite AI
  restyle of the audition concepts). Renders: project files `actor/renders/models_sheet.jpg`. Credits: 307 (1,541 -> 1,234).
- RACE `actor`, one race both genders (RACE_PROFILES labelMale Actor / labelFemale Actress), Human, class specialist, the kit shared.
- THE LOOKS: sprites.js RACE_MODELS_3D.actor = the AUDITION look; `wireActorRoles()` (run at the END of sprites.js, so the keys are the moved
  sprite urls) files the three costumes under `<race sprite url>#carpet|#romance|#action` in overrideForms, and the plain url = the def itself
  (the alien ships' way back). battle.js UNIT_ANIM_OVERRIDES.actor castSprite reads the row's `acRole`: a role = its costume, `audition` = back
  to the plain look, no acRole = leave it. No revertAfter (the Time Cop's rule: the costume stays through moves and basic attacks).
- THE RULE, IN CHARACTER (data.js PASSIVE_DEFS acInCharacter; battle.js "THE ACTOR"): the costume worn = a role status (STATUS_DEFS
  roleCarpet +1 M.DEF, roleRomance +1 M.ATK, roleAction +1 ATK +1 SPD; duration 99, dispelProof; none = the audition look). A cast of the role
  already worn is cast as a copy x1.25 dmg / healAmt / healPerTurn / collisionBonus (`_acCastRow`, in the cast-row chain) and pops "IN
  CHARACTER"; after a cast that went through a new role swaps the status (`_acAfterCast`), an Audition row clears it. All synced state.
- THE KIT (RACE_TREE: every rung two different roles): Cold Read T1 (Audition, magic 80, Stagger) / Photo Op T1 (Red Carpet, 3x3 magic 65,
  Blind) · Balcony Scene T2 (Star-Crossed, heal 110 + Regen) / Stunt Double T2 (Action, tackle 110, push 1) · Star Power T3 (Red Carpet, allies
  within 2 +1 ATK +1 M.ATK) / A Plague on Both Your Houses T3 (Star-Crossed, 3x3 magic 100, Poison) · Curtain Call T4 (Audition, heal all 130,
  cleanse 1) / Walk Away From It T4 (Action, 3x3 physical 140, Burn). Families `audition`, `redcarpet`, `starcrossed`, `actionhero` (signature,
  unique actor) + Stage Presence. Finisher That's a Wrap (borrows farewellTour).
- VFX three-vfx-effects.js "THE ACTOR" (fire()'s burst, `_acStage`; the element hits are quieted): script pages, flashbulbs, a gold star +
  spotlight, rose petals + heart, plague mist, a stunt star + dust, a movie fireball + smoke, the big curtain + thrown roses.
  THE QUICK CHANGE (`ThreeVFXEffects.acQuickChange`): a red velvet curtain on a gold rod drops round the body and pulls open on the new
  costume, spotlight + gold glitter. three-renderer.js plays it on the rig swap of a def with `costumeFx` (local on host and guest, off the
  synced look: never relayed). Kill switch EW_NO_ACTOR_VFX.
- THE PARTY BUILDER: a role spell's preview changes the stage hero into that costume first (`_cvSetCharacter` opts.acRole, the curtain), then
  plays the beat (three-renderer.js "THE ACTOR ON THE STAGE").
- Probe: `UNITS=actor:male,actor:female SPELLS=acPhotoOp,... TAG=ac node playtest_kitfight.js`.
- OPEN for mondo: names, numbers, which spells, Balance Lab not run, sound, a home zone.

## THE HARPY + THE MOTH QUEEN (2026-11-28, thread "Add harpy and moth queen with flapping wings")
mondo dropped his own Meshy models (R2 `dirtymondo` inbox/`Meshy_AI_Harpy_girl_20261128_texture.glb`, `…_moth_queen_alien_…`): "they would
all be new characters ... redo them with more separate parts animating ... the harpie needs the naturally flapping wings ... the moth queen with
wings". Both are NEW races, female only, IN as COMING RACES (body + wings + sprite + RACE_PROFILES; data.js `EW_COMING_RACES` = `harpy`,
`moth queen`); kits, stats and THE UNLOCK are a spell thread's (mondo names the moves).
- THE WINGS: in both files the wings are loose pieces of the mesh, so repo tool `bake-winged.py` cut them off, the body alone went to Meshy
  rigging (`--body-out`), and the wings were put back on Meshy's rig (`--rigged`), each wholly on `ewwing_L` / `ewwing_R` on Spine. THE LOOSE
  WINGS EVERYWHERE does the rest: _wfSplitBaked shares each wing down three more bones, _WB beats `harpy` (heavy, a slow hawk's beat, `mo` 0.6
  since the wings hang to her shins) and `mothqueen` (ruffle: two broad sheets that open and close slowly, a shiver now and then).
  The leg + wrist feather cuffs stay on the body (small pieces count as wing only past 0.14 of the height off the middle).
- Files `Assets/characters/races/harpy/female/Meshy_AI_harpy_v2_Running.glb` + `harpy_px.png`, `…/moth_queen/female/Meshy_AI_moth_queen_v2_Running.glb`
  + `moth_queen_px.png` (128px Sprite AI restyles of a front render). The v1 files (same, rigged in code by bake-winged.py without --rigged,
  when Meshy had no credits) stay on R2 unused. Project files `harpy-moth/` = sources, renders, proof.

## THE HARPY + THE MOTH QUEEN, THE KITS (2026-11-28, thread "Make Harpy and Moth Queen spells")
mondo 11-28: "start a thread on fable 5.2 to make their spells and choose their animations/vfx". ALL NAMES, NUMBERS AND FINISHERS ARE A
FIRST PASS for him to rename / rebalance (the plan was posted in the thread; nothing waited on him). Both are in data.js + server.js
AVAILABLE_RACES (`EW_COMING_RACES` is empty), both FLY (map.js SKY_RACES + ui.js _CODEX_SKY_RACES). No Balance Lab run yet: stats sit on
the class medians. battle.js block "THE HARPY + THE MOTH QUEEN, THE KITS" (after THE NEW RACES 5).
- 🪶 **Harpy** (`harpy`, female, assassin, anomaly; wind resist / lightning weak; family `harpy` "Snatcher" + wind, sonic, thievery,
  apexpredator; finisher Snatched = upUpAndAway staging). RULE SNATCH (`hpSnatch`): every hit she lands on an enemy steals 12 MP for
  herself (`_hpOnHit`, applyDamageToUnit; a cast row's `hpSteal` says more, kept on `unit._hpCastSteal` for the cast).
  Kit: Snatch (T1, melee 95, steals 24) · Shriek (T2, Silence 1 within 2, `hpShriekMp: 15` each) | Quill Storm (T2, 3x3 within 4,
  physical 80, Bleed 2) · Carry Off (T3, _mkCharge range 4, 115, Stagger; `hpCarry`: `_hpBeginCast` notes the square she dives from,
  `_hpCarry` in finishAction flies her back to it and sets the victim on the free square beside it nearest where it stood; nothing in
  Clash, on a cube or a static summon, or if she never left her square) · Feeding Frenzy (T4, lifeDrain 165 / 50 %, `hpStarve: { mp:
  30, mult: 1.5 }` read by `_hpStarveMult` in _spellCritRoll: NOT in the damage forecast).
- 🌙 **Moth Queen** (`moth queen`, female, caster, alien; psychic resist / fire weak; family `moonmoth` "Moonlight" + insectoid,
  psychic, light, royalty; finisher Into the Light = intoTheSun staging). RULE DRAWN TO THE LIGHT (`mqDrawn`): her spells leave
  enemies MOONSTRUCK (STATUS_DEFS `moonstruck`, her id `unit._moonSrcId`, no stacks); a Moonstruck unit whose turn starts is drawn 1
  square toward her (`_mqDrawn` at the blitz hand-off, `_mqStep`: the longer axis first, the walker's own step rule; not in Clash).
  Kit: Scale Dust (T1, range 4, 85, Moonstruck 2) · Moth-Eaten (T2, range 3, 100, -1 DEF and -1 M.DEF stage, Moonstruck) | Royal Silk
  (T2, heal 70 + Protect 1 + Regen 2 + cleanse 1) · Porch Light (T3, `mqPorch: { reach: 5, pull: 3 }`: every Moonstruck enemy within 5
  is dragged up to 3 squares to her, nearest first, the ones that end beside her Stunned 1; refused with none in reach; the buff
  branch, `_mqPorch`) · Total Eclipse (T4, radius 2 round her, 150, Blind 1, bonusVsStatus moonstruck ×1.4).
- THE WING MOVES OF A SPELL (three-renderer.js, beside THE LOOSE WINGS EVERYWHERE): `_WB_ACTS` = named moves of the wings over a
  length u 0..1 (mantle, scream, buffet, dive, frenzy / dust, flick, wrap, beacon, eclipse), three new channels of the moment besides
  spread / beat / fold: `fwd` (the wings swing forward round what is in front), `lift` (raised), `shiver` (a fast tremble). A spell's
  move outranks the slot's plain flare / strike while it runs. `ThreeRenderer.wingAct(uid, name, ms)`; three-vfx-effects.js `_HM_WING`
  names each spell's move on the cast's windup beat (relayed, so the guest sees it). ANY winged unit on THE BEATS can be given one:
  add its spell to a table like _HM_WING. A beat row may set `fwd` (0..1) to tame the forward swing for wings that hang.
- CASTS: THE MESHY CASTS rows (`animClip`, each clip with the setting its other rows use): Zombie_Scream (Shriek),
  Cheer_with_Both_Hands_Up (Quill Storm, Porch Light), Talk_with_Hands_Open (Scale Dust), Dont_You_Dare (Moth-Eaten),
  Big_Heart_Gesture (Royal Silk), Magic_Genie (Total Eclipse); Snatch / Carry Off / Feeding Frenzy keep the melee slot.
- VFX: spells-vfx.md "THE HARPY + THE MOTH QUEEN VFX". CPU: ai.js scores Porch Light by the Moonstruck in reach (window._mqPorchTargets).
- LEFT OUT ON PURPOSE (no lore invented): home zone / point of entry, residents, rarity, temper, quotes; the biomes + terrain are
  Claude's picks, marked in data.js. NOT DONE: sound, the AI's read of Snatch / Moonstruck, Feeding Frenzy's bonus in the forecast.
- Probe: `UNITS="harpy:female,moth queen:female,..." SPELLS=... EARLY=300,650 node playtest_kitfight.js` (it casts a spell round the
  caster only with somebody in it now).

## THE MERMAID'S TAIL (2026-11-28)
mondo 11-28 (inbox `Meshy_AI_mermaid_girl_20261128_texture.glb`, his own Meshy model, unrigged): "the mermaid which is just replacing
the current model ... I want the mermaid tail to be animated separately from her upper body so she can still have the meshy
animations like how the centaurs do it".
- THE FILE: `Assets/characters/races/mermaid/female/mermaid_tail_v1.glb` (+ `.opt.glb`), built by `bake-mermaid.py` (repo root,
  cloud Blender). Meshy's rigging API was out of credits, so the skeleton is Meshy's own (taken from the old f2 file, so the shared
  library retargets as on every Meshy unit), each joint refitted to her T-pose; the legs stay in the file but weigh nothing; a
  chain `ewtail_0..6` runs down the tail under the Hips. Weights = nearest bones gated by region (heat weights fail on Meshy's
  open mesh, 40 pieces). The f2 model stays on R2.
- THE GAME (three-renderer.js "THE MERMAID'S TAIL", `_mermTail`): `_swayScan` marks a root with `ewtail_0` (`userData.ewTail`) so
  THE SWAY's tick runs on every stage (fight, HQ cast, viewers); after the clip it swims the chain: a dolphin kick about the hips'
  side line (left thigh root minus right), a wave down the tail growing to the fluke, slow and small standing, fast and full when
  she moves (speed over the ground, or the fight's walk slot), a slight side sway. In a fight `_wingSlot` feeds the slot: hit = a
  flick, cast = curl + lash, strike = a hard whip, block = a tuck, death = the tail goes limp. `EW_DISABLE_SWAY` holds it still.
- v2, same day (mondo: "i wanted you to use meshy to make a new model not cut from this one"): two Meshy pieces from concepts
  made off a render of his model (project files mermaid-tail/: gen.py, concepts/, models/): a rigged woman on legs (his pick A,
  starfish top) and a tail piece. `bake-mermaid.py` (rewritten) makes the bust fuller, cuts the legs below the skirt, hangs the
  tail under it on the chain and lifts her so the fluke stands on the floor -> `mermaid_tail_v2.glb`. v1 stays on R2.
- Any other tailed body (a siren, a naga) can use it: name the chain `ewtail_0..N` under the Hips; nothing else to wire.

## THE DEEP SEA FISH IN PIECES (2026-11-28, thread "Remake the deep sea fish with moving parts")
mondo 11-28: "i think the deep sea fish and voidweaver would benefit from individually animated parts too, can you make new meshy
models and pieces for them and custom animations for their spells/abilities". Three looks were shown (project files
`deep-sea-fish/concepts/sheet_heroes.jpg`); he picked C: an eel body, a gulper jaw, a jellyfish on the lure. The old model had no lure.
- THE MODEL: Meshy concepts -> image-to-3D of five parts (the head WITHOUT its lower jaw, the lower jaw, the lure jellyfish, the
  eel tail drawn straight, ONE side fan), put together by project files `deep-sea-fish/tools/assemble.py` (bpy; rerun:
  `python3 -I assemble.py <models dir> <out.glb>`) into ONE file, `Assets/characters/races/deepseafish/male/deep_sea_fish_v1.glb`
  (+ `.opt.glb`, in ASSET_MANIFEST; 52,000 triangles, colour pictures only). The old `Meshy_AI_alien_fish_Running.glb` stays on R2.
  ONE skeleton, 38 joints, every joint's rest turn identity (x = nod, y = yaw, z = roll on any joint): `ewDfBody` > `ewDfHead` >
  `ewDfJaw` (x > 0 opens; the rest is open 0.23) and `ewDfLure` > `ewsway_c0_0..5` (the stalk) > `ewDfJelly` > `ewDfJellyArms`;
  `ewDfJaw` > `ewsway_c1_*`, `ewsway_c2_*` (two whip barbels); `ewDfBody` > `ewDfFinL` / `ewDfFinR` and `ewDfTail0..9` (the straight
  Meshy tail bent along a curve in the script and skinned down the chain; the fluke rides Tail9). The stalk and the barbels are
  tubes made in the script. A change of the file = a NEW name (v2): R2 files are cached for good.
- THE RIG: three-renderer.js "THE DEEP SEA FISH IN PIECES", procRig `deepFish` (`_dfBuild`, `_DF_POSES`, clips made by the
  Abomination's `_abClip`; `_dfLive` = what always lives: the tail's swimming wave, the fans' flutter, the jellyfish's beat, the
  gulping jaw). idle (6 s), walk (the swim: tail let out and driving, fans swept back, lure streaming), castMelee (the bite: rear,
  dart, snap), cast (the lure swings out, the jellyfish swells), castSupport (the lure lifted like a lamp), castAOE (one whirl),
  castUltimate (it rises, the jaw unhinges), hit, death (it rolls onto its side on the floor, jaw open, lure flopped, the
  jellyfish shrivels; held). THE SWAY swings the stalk and the barbels behind every move (def `sway`: stiffness 3.2, gravity 0.12,
  wave 0.08). `_dfGlowTick` (the unit loop): the jellyfish's material shines by its own picture and beats; brighter as it swells,
  out as it shrivels. `ThreeRenderer.dfPose(slot, dur, pose)` adds or replaces a slot.
- THE SPELLS (data.js `animSlot` + `animStrikeMs` on its two rows; a cast clip is cut at 1.4 s on the board, `_maybeStartModelAnim`,
  so both are 1.4 s): Lure = `dfLure` (750 ms: the head goes down, the lure swings right out ahead and grows, it jiggles the
  jellyfish, then backs off reeling with the jaw coming up), Abyss Jaws = `dfJaws` (770 ms: the lure whips back, it coils low, the
  jaw opens 72 degrees with the head thrown up, it strikes forward, clamps, shakes its catch, gulps). The passive Abyss Eyes has no move.
- THE EFFECTS (three-vfx-effects.js `_afLure3D`, `_afJaws3D`): a caster that has the bone `ewDfJelly` / `ewDfJaw` IS the
  anglerfish. Lure: no stand-in fish and no built stalk, the glow and the light's line ride its own jellyfish. Abyss Jaws: no
  second anglerfish under the victim, only the great teeth. Any other caster of those rows keeps the stand-ins.
- THE SPRITE: `Assets/characters/races/deepseafish/male/deep_sea_fish_px.png` (Sprite AI restyle of a render, hue set back to
  teal); mondo's 10-04 `deepseacreature.png` stays on R2.
- ONLINE (RULE #2): looks only. The clips ride the synced cast and the effects ride the spell intents; nothing new to relay.
- THE PROBE: `TAG=a ZOOM=6 ACTS=idle,slot:dfLure,slot:dfJaws,sigLure,sigAbyssJaws,death node playtest_fish.js` (`slot:<clip>` plays
  a clip straight on the live fish; a real cast starts seconds late on the cloud's software GPU: `MARKS=2500,3200,3900`;
  `GPU=webgpu` with `EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu xvfb-run -a`). Its vision is 2: the probe stands the foe 2 squares off.
- NOT DONE: no new sound; the eyes do not move (they are part of the head); the finisher (The Lure, the Bloom's staging) is as it was;
  rules and numbers untouched. Meshy: 16 pictures + 5 models. Sources, scripts, concepts: project files `deep-sea-fish/`.
- v2, THE SERPENT TAIL (same day, mondo: "that tail is not working, clipping inside its jaw and not connected properly. cant you
  make it not curl up like that? make it more serpent like"): the same five parts, `assemble.py` changed, no new Meshy spend. The
  tail no longer hooks down and forward under the jaw: it trails BACK and down behind the head in one long S (`TAIL_HEAD`, never
  past 72 degrees from straight back; 2.45 m, was 1.75) and ends lifting off the floor. THE NECK: the tail now starts INSIDE the
  skull (`T0` at the head's widest, its open end hidden there) and is as wide as the skull where it comes out (`fatx` / `fatz`),
  so there is no ring and no gap behind the head. The whole fish stands 0.42 m forward (`BACK`) so the square's middle is under
  its body. File `deep_sea_fish_v2.glb` (+ `.opt.glb`; v1 stays on R2; manifest rows added BY HAND, `--merge --prefix` drops the
  folder's other rows). The rig: a tail joint's x < 0 now hooks it down under the fish, x > 0 lifts it out behind; `_dfLive`'s
  wave is a serpent's (bigger, 0.14 of a turn a joint, a little up and down with the side to side); the casts' `curl` values retuned.
## THE OCTOPUS GIRL (2026-11-28, mondo: "the octopus girl with her tentacles separately moving")
- A NEW race, `'octopus girl'` (female only), from mondo's own Meshy model (R2 `dirtymondo` inbox/Meshy_AI_Octopus_girl_20261128_texture_remesh_tri.glb).
  Her tentacles are her HAIR (she has legs). Meshy rigged her (1.7 m); `bake-writhe.py --hair --locks 1 --cols 16 --min 0.06 --smooth 24` hangs one
  spring chain off her Head down each of her 15 hanging locks and moves the hair onto them (models-assets.md "THE WRITHING TENTACLES"). THE SWAY swings every lock after the
  library clip and its wave (sprites.js `sway.wave`) makes them writhe on their own, a phase a lock.
- Kit (data.js RACE_ABILITIES 'octopus girl', family `octopusgirl`, FIRST PASS, names and numbers his): a grappler that casts. Basic attack
  reaches 2 (her hair). Hair Lash (T1, WEAK physical within 2 + Slow), Reel In (T2 pull 3 + Root), Ink Cloud (T3 zone Blind 2 rounds),
  Eight-Armed Embrace (T4 HEAVY physical drain within 2 + Stun, bonus vs Rooted). Specialist, deep_water (never drowns), water resist /
  lightning weak. Finisher "Hair Day" borrows the Kraken's built set piece (`releaseTheKraken`).
- No new battle.js rule and no new VFX yet: the spells use the shared kinds. OPEN for mondo: names, numbers, her own VFX, a home zone, Balance Lab.
- THE KRAKEN (same day): the same tool, `--arms --mirror 1 --smooth 4 --parent Hips --free LeftArm,RightArm`, ten chains, one down each
  arm, all on its Hips: the biped's legs and arms no longer bend its arms (models-assets.md). Its kit and stats are unchanged.
- Probes: `playtest_writhe_stage.js` (the party builder's stage, close up, no match) and `playtest_writhe.js` (in a battle).

### THE OCTOPUS GIRL, THE FULL KIT (2026-11-28, thread "Make Octopus Girl spells and VFX"; mondo: "give her spells and animations and vfx and stuff")
Replaces the first pass above (same four ids kept, one row added). All names and numbers are still a FIRST PASS for mondo to rename
or change; no Balance Lab run yet.
- HER RULE, SUCKERS (`ocSuckers`, data.js RACE_PASSIVES + STATUS_DEFS `sucker`; battle.js block "THE OCTOPUS GIRL" after THE NEW
  RACES 5): every hit of hers on an enemy (a spell, her basic attack; not a DoT, an echo or the killing blow) leaves a Sucker
  (`_ocOnHit` from applyDamageToUnit): -1 SPD stage a stack, up to 3, 2 rounds, a new one refreshes the clock (`_sucker` +
  `_suckerSrcId` on the unit, plain numbers: the state sync carries them; `_ocSuckerStages` in getStatStageCount).
- Kit (RACE_SPELL rows `['ocHairLash', ['ocReelIn', 'ocSuckerPunch'], 'ocInkCloud', 'ocEmbrace']`): Hair Lash (T1, WEAK physical
  within 2, 2 Suckers: the hit's and the row's own) · Reel In (T2, pull 3 + Root 1) | Sucker Punch (T2, NEW: MEDIUM physical within
  2, push 2, Stagger 1, +40 on a crash) · Ink Cloud (T3, 3x3 Blind zone 2 rounds) · Eight-Armed Embrace (T4, HEAVY physical drain
  50 % + Stun 1, x1.3 on Rooted, `perSuckerStack: 0.25` = +25 % a Sucker in `_spellCritRoll` (`_ocStackMult`), `ocSpend`: its own
  hit leaves none and every Sucker comes off the victim when the cast is done, `_ocAfterCast` in finishAction).
- Finisher Hair Day is now HER OWN (data.js FINISHERS sig `hairDay`; battle.js the finisher table's `hairDay` entry next to
  releaseTheKraken; three-vfx-effects.js `_sigHairDay3D` + `_FIN_STAGE.hairDay`): her hair stands up, eight tentacles cross the
  board a beat apart and wind the victim from the feet to the neck, lift it, squeeze three times, drop it in a burst of ink.
- CPU (ai.js): a Sucker's worth as a status, the Embrace's bonus a stack.
- THE HAIR MOVES FOR EACH SPELL: three-renderer.js "THE LIVING HAIR" (def `sway.hair: 'octo'`). `ThreeRenderer.hairAct(uid, act,
  ms, {tx, ty})` plays an ACT on her spring chains: lash, reel, punch, ink, embrace, medusa (the finisher), and small ones from the
  clip's slot (`_hairSlot`: an attack whips it, a cast flares it, a hit pulls it in). An act aims the whole head of hair in the
  world and blends each chain's spring result to it. LESSON (the first try tore her): the locks share one mesh whose weights are
  smoothed from lock to lock and into the scalp, so neighbours sent different ways or a lock grown long become webs and sheets.
  An act therefore moves ALL the hair as one field, each bone within the act's own angle off its baked hang (`_HR_ACTS` = [ms,
  root deg, joint deg]), growth 10 % at most. The reach across the squares is the spell's own tentacle (the VFX, below).
- VFX + sound: spells-vfx.md "THE OCTOPUS GIRL". Online (RULE #2): the rule is host state on the sync; the acts ride the windup
  beat and the looks fire() / fireGeometry(), all relayed, so the guest sees and hears the same.
- Probes: `playtest_octo_stage.js` (the hair acts close up on the party builder's stage, each held at chosen moments) and
  `playtest_octo.js` (a real battle: basic attack, the five spells, FIN = the finisher).
- OPEN for mondo: names, numbers, a home zone, Balance Lab; the T2 pair (Reel In or Sucker Punch) is a pick per unit as on the
  other new races.

## THE VOIDWEAVER, IN MOVING PARTS (2026-11-28, thread "Remake the voidweaver with moving parts")
mondo 11-28: "the deep sea fish and voidweaver would benefit from individually animated parts too, can you make new meshy models and
pieces for them and custom animations for their spells/abilities". He picked look A of three (the black widow with deep space in its abdomen).
- THE MODEL: Meshy concepts (a hero picture, then five part pictures made from it) -> image-to-3D of five parts (head-chest, abdomen,
  ONE leg laid out straight, ONE fang, ONE feeler), put together by project files `voidweaver/tools/assemble.py` (bpy) into ONE file,
  `Assets/characters/races/voidweaver/male/voidweaver_v2.glb` (+ `.opt.glb`, in ASSET_MANIFEST by hand: the manifest tool's `--merge
  --prefix` would drop the folder's old rows). 42 nodes, no bones: `ewVwBody` (the head-chest's centre) > `ewVwCeph`, `ewVwAbd` (pivot =
  the waist) > `ewVwSpin`, `ewVwFangL/R`, `ewVwPalpL/R` > `ewVwPalpL2/R2`, and eight legs `ewVwL0..3` / `ewVwR0..3` (front to back) >
  `…b` > `…c` > `…t` (the needle tip, an empty). The leg is the one Meshy leg cut in three at its seams, eight times (four lengths);
  the right fang and feeler are mirrored. The file's rest is a standing pose (the game measures the unit's height from it).
  Rerun: `python3 -I assemble.py <models dir> <out.glb> [--shots <prefix>]`, optimize, `--put` under a NEW file name, the manifest rows.
- THE RIG: three-renderer.js "THE VOIDWEAVER", procRig `voidweaver` (`_vwBuild`, `_VW_POSES`, clips by `_abClip`, which now takes `qa` =
  a joint's turn outright). THE LEGS REACH: a pose never turns a leg joint. It says where the body is and where each foot stands in the
  world (`feet(k, F)`), and `_vwLegs` solves hip, knee and ankle (a two-bone reach + the last joint's slope `tar`; `knee: -1` folds the
  other way). So the feet stay planted while the body breathes, rears and lunges. `_vwLive` = fangs (lift, stab, spread), feelers,
  the abdomen (lift / tuck, yaw, swell). Clips: idle (breathes on planted feet, one front leg feels the air, the other taps twice),
  walk (four feet step while four stand), castMelee (rears, front legs and fangs high, drops on the target), cast (reared, two front
  pairs knit the air), castRanged (stands up on the back four legs, swings the abdomen under itself and shoots), castSupport (bows,
  front legs and feelers together), castUltimate (up on all eight needle tips, shaking, the abdomen swells, it drops), hit, death
  (legs shoot out stiff, over on its back, the legs curl in over the belly, twitch, stop; held).
  `ThreeRenderer.vwPose(slot, dur, pose)` adds or replaces a slot.
- THE SPELLS (data.js RACE_ABILITIES voidweaver, `animSlot` + `animStrikeMs`): Venom Fang `vwBite` (crouch, pounce a body length,
  the front four legs wrap the target, fangs in, three pumps), Web Snare `vwSnare` (= castRanged), Dimensional Web `vwWeave` (reared,
  turning side to side, four front legs knit fast, the abdomen high and wagging), Dimensional Fold `vwFold` (legs snap in, one turn,
  it shrinks to a dot at the swap, unfolds). Fractal Needle / Poison Swamp / Black Hole are shared rows: they play the kind's clip
  (the shot, the cast, the great cast). No new VFX or sound; no rule or number changed.
- Sprite: `voidweaver_px.png` (Sprite AI restyle of a render). The old one-piece spider's files stay on R2, no longer loaded.
- Tools in project files `voidweaver/`: gen.py (concepts), model.py (Meshy), tools/assemble.py, tools/clips-view.js + strip.py (every
  clip as a strip of 8 frames, the game's own pose code on the model), tools/shot.py (the sprite's render).
- Meshy: 8 pictures (72) + 5 models (150) = 222 credits.
## THE JELLYFISH, A REAL ONE (2026-11-28, thread "Redesign the jellyfish race")
mondo: "I want a jellyfish redesign, not really feeling its current one. It's supposed to be an advanced underwater ancient alien species,
kinda scary, but like a real jellyfish. While the female one should be hot." Round 1 of concepts (armour plates, a brain in the bell, a
humanoid torso) he threw out whole: "a real jellyfish is already alien looking enough. Just need to stylize it a little bit". So the MALE
is a real species with a light glow, no body, no face, no metal. His picks: the lion's mane, the deep sea crown, the sea nettle in
blue / purple ("nettle 2"), and the blue jelly woman ("female 1").
- THE FILES (R2 `Assets/characters/races/jellyfish/`): `male/jellyfish_mane_v2.glb`, `male/jellyfish_crown_v2.glb`,
  `male/jellyfish_nettle_v2.glb`, `female/Meshy_AI_jellyfish_f_v2_Running.glb`. The 11-24 bipeds stay on R2.
- THE MALE'S PIECES (repo tool `bake-jelly.py <preset> <bell.glb> <arm.glb> <out.glb>`, numpy + pillow): two Meshy parts a species (the
  bell alone, ONE oral arm alone; Meshy cannot model hair-thin tentacles or a bell with everything hanging). Nodes: `ewJfBody` (at the
  bell's middle) > `ewJfBell` (the mesh; the crown's ring of blue lights is part of it), `ewJfCore` (the oral arms' ring: the one arm
  drawn 4 to 6 times), `ewJfRim` (the thin tentacles' ring: 20 to 28 tapered tubes made in the tool). Every arm and tentacle is its own
  chain of THE SWAY's bones (`ewsway_c<k>_<j>`). A species = a row of the tool's `PRESETS` (sizes, counts, the tentacles' colour).
- THE MOVES: three-renderer.js "THE JELLYFISH, A REAL ONE" (procRig `jellyBody`, built like the Floating Brain: `_JF_POSES`, a pose = a
  function of u giving y z x rx ry rz s + `p` the PULSE (1 = the bell squeezed, below 0 = flared) + `sp` (the tentacle ring spreads)).
  The pulse scales the bell (narrower and taller), the rim ring closes with it, so the tentacles are drawn in and let go. idle (8 s,
  four slow strokes, each lifts it), walk (it tips over and swims), cast, castMelee (the sting: rears back, whips through), castAOE,
  castSupport, castUltimate, hit, death. Its spells have their own (`animSlot` on the rows): `jfSting`, `jfBloom`, `jfDrift` (Ocean
  Current: the bell folds to a spindle), `jfNet` (the skirt opens wide, slams shut), `jfRebirth` (Immortal Cycle: it shrinks to a polyp
  and grows back). `ThreeRenderer.jfPose(slot, dur, pose)` adds one. The female has no such slots: the chain falls to her library clips.
- THE SWAY on the def: stiffness 1.4, gravity 0.8, drag 0.3, maxRoot 40, maxBend 12, wave 0.06. maxBend 30 + wave 0.12 curled every
  tentacle into a spring: keep the bend small, they are 7 to 8 joints long.
- THE FEMALE: one Meshy body (image-to-3d a-pose + Meshy rig), her hair of oral arms on 12 chains by `bake-writhe.py --hair --cols 12
  --joints 6 --rg -0.13 --root -0.1` (new flag `--rg`: hair found by red over green, lilac frills on aqua skin; `--root` under the
  Head joint because her bell covers the scalp). Sway as the Octopus Girl's.
- ONLINE (RULE #2): looks only; each screen plays the clip of the synced cast. Nothing new to relay.
- THE PROBE: `TAG=a SHOTS=2 GAP=1200 ZOOM=7 FLAGS=__pgTilt=72,__pgDy=-0.6 ACTS=idle,raceJellyBloom node playtest_jelly.js` (MODEL=<url>
  swaps the male's file, `FLAGS=__pgGender=female` plays her, `TRACE=5000` = no pictures, the bell / body sampled every 50 ms).
- Sources: project files `jellyfish-redesign/` (gen.py = the concepts and the part pictures, model.py, models/).
- **THE COATS (same day, mondo 13:13Z):** "let's ditch the female one and have the lions mane and sea nettle be variations for the
  jellyfish, while the deep sea crown can be a variation of the jellyfish UFO. Can we also make the jellyfish UFO bigger? It seems small".
  Done the Bear's way (a second look = the race's FEMALE side, data.js RACE_PROFILES `coats` + `labelMale` / `labelFemale`):
  `jellyfish` = Lion's Mane (male side) + Sea Nettle (female side, `jellyfish_nettle_v2.glb`), same spells, both procRig `jellyBody`;
  `jellyfish ufo` = the UFO (male side, heightRatio 1.1 -> 1.5) + Deep Sea Crown (female side, `jellyfish_crown_v2.glb`, jellyBody,
  heightRatio 1.3; RACE_SPRITE_GENDERS now `both`). The crown plays the UFO's kit on jellyBody's cast clips (no claws of its own).
  The blue woman (`female/Meshy_AI_jellyfish_f_v2_Running.glb`) is unwired, on R2. New 128 px sprites (Sprite AI restyles of the
  models' renders; say the colours in the prompt, a bare restyle turned the mane blue and the nettle orange):
  `male/jellyfish_mane_px.png` (the race's sprite; his 10-04 `character_sprites/jellyfish.png` stays on R2), `jellyfish_nettle_px.png`,
  `jellyfish_crown_px.png` (both in `_NEW_FEMALE_SPRITES`). Probe: `FLAGS=__pgRace=jellyfish ufo,__pgGender=female`.

## THE JELLYFISH UFO SWIMS (2026-12-01, thread "Make the jellyfish UFO swim like a jellyfish")
mondo: "make the jellyfish UFO float and move like the other jellyfish? Even though its mechanical it should still look natural".
- The file is unchanged (`jellyfish_ufo/male/jellyfish_ufo_v2.glb`: one `body` mesh = the glass bell over the robot, eight skinned
  tentacles on 6-joint chains `t<k>_j0..5`, a 2 s `Sway` clip). sprites.js: `procRig: 'jellyUfo'`, `clips: {}`, a `sway` block.
- three-renderer.js `_jufBuild` (THE JELLYFISH UFO SWIMS) builds it into THE JELLYFISH, A REAL ONE's shape and returns the SAME
  `_JF_POSES` clips (idle strokes + lift + drift, the swim tipped forward, sting, casts, hit, death): `ewJfBody` (pivot at the bell's
  middle, y 0.25) > `ewJfBell` (the bell's triangles cut from the body by position: above y 0.17, or above the rim y 0.03 and out past
  r 0.215; pivot at the rim so a squeeze grows up, not onto the shoulders) + `ewJufRobot` (rigid) + the tentacle chain roots,
  renamed `ewsway_c<k>_<j>` so THE SWAY trails them. The file's Sway clip no longer binds (dropped on purpose).
- `_jfClip` takes `R.bell` (the squeeze's strength, 1 = a living bell): the UFO uses 0.55 (metal flexes less, same rhythm).
- The bell cut needs the file's own root node: the loader puts `JellyfishUFO` under its scene, so parts move under `body.parent`
  (the first try used the scene root, left the body in place and drew two bells).
- Proof: project files `jellyfish-ufo-swim/` (contact sheet + gif, the creator stage).

## THE GOD OF DOORS (2026-11-28, thread "god of doors")
mondo: "a god of doors ... an archway for their legs, a door body with a portal, keys for arms, and 2 opposite facing floating heads. Inspired by the god Janus ... as impressive looking as the demiurge with separate animated parts and everything." His own picture is the design (project files `door-god/ref/mondo_ref.jpg`); he picked "the grander and split into parts", cut the shoulder pieces ("I want him to throw his keys out"), had the keys raised to shoulder height, then "go ahead and build it". His lore the same day: the Janitor / Doorman IS Janus (Saturn's moon; god of gates, beginnings, endings; the mop is his staff, the key ring his keys; the two faces = the Janitor AND the Doorman; he serves Saturn and is not the Demiurge). FIRST PASS: every name and number is his to change. The plan he approved: https://claude.ai/artifact/75W8Cy4ghRZMUPP3BuTGFE.
- **THE STALKER, the body since 11-28 afternoon** (mondo, after two rounds of "more menacing" concepts: "no he still has the same basic shape/sillhouette", then of three new silhouettes "i like the first one ... make the parts ... maybe you can still use some of the parts from the current janus. Dont want you to reinvent the whell with the animations and spells and stuff but definitely gotta make them work with this new model now"). Concept `door-god/concepts/s1_stalker.png`. Model `janus2.glb` (+ `.opt`; `janus.glb` = the first body, left on R2, not loaded), built by `door-god/tools/assemble2.py` from 6 new Meshy parts (`q_leg`, `q_door`, `q_leaf`, `q_key`, `q_head_open`, `q_head_closed`) + the kept keystone, small doors and banners. Taller and thinner (4.6 model metres, `heightRatio` 2.3): two long stilts with spiked feet under half a pointed arch each, a coffin for the door body, its lid cut into the two leaves, FOUR keys with blade teeth, two bronze heads with spike crowns back to back. SAME node names, so the rig, the fifteen clips, the eight spells and the effects are the first build's. What changed in the code: (1) `ewDgKeyL2` / `ewDgKeyR2` = the UPPER pair of keys; no clip names them: `_jnKey2` gives them the lower pair's pose of a moment earlier, softened (0.07 of the clip behind, x0.6), so they trail like a spider's limbs; a thrown key is always a lower one; (2) the leaves open to the FRONT and rest 58 degrees open (`_JN_LEAF`; `_jnTick`'s signs turned); (3) the death reads how far each piece falls off the body's own rest places (`RR.n`), not fixed numbers; (4) No Exit drives the keys lower, Grand Opening sets them into the coffin's sides; (5) `ewDgHalo` is an empty node (no halo on this body). The effects' heights are fractions of the unit's height and were left alone. THE HEADS (mondo 16:15, the same day: "what happend to using 2 heads? can you use the heads from the prior janus"): the crowned heads were cut and fused back to back and read as ONE head; the body now wears the FIRST body's two heads (`p_head_open`, `p_head_closed`, white masks on gold), whole, back to back with a gap, so two heads show (`q_head_*` are unused). NOT done: the arch block reads wide and round next to the concept's tall pointed one; the banners are the first body's clean ones (the concept's are tattered); no staff.
- **Race** `janus` (label Janus, divine, specialist, price 900, playable; the plan's defaults: one body with two faces, door leaves added). Sprite `janus_px.png` = a render of the model.
- **The model**: 10 Meshy part models (ONE archway leg, the star keystone, the door frame, ONE door leaf, ONE key, the Open head, the Closed head, the halo, ONE small door, ONE banner; ~300 credits + pictures; project files `door-god/models`, `gen.py`, `model.py`) put together by `door-god/tools/assemble.py` (bpy) into ONE GLB of 37 named nodes, no bones: `Assets/characters/races/janus/male/janus.glb` (+ `.opt`). Nodes `ewDg*` (three-renderer.js `_JN_NODES`): legs with hip pivots, the door body with its two leaves on hinges, two portal sheets (material made in code, `_jnPortalMake`), the keys (pivot = the bow), four banners in three pieces, the heads on one turning node, the halo, seven small doors on an orbit (the seventh hidden until won).
- **The rig**: procRig `doorGod` (three-renderer.js THE GOD OF DOORS, `_jnBuild`): clips made from pose functions (`_JN_POSES`, `_abClip`): idle, walk, castMelee, cast, castSupport, hit, death + his own dgKey, dgSlam, dgRevolve, dgBolt, dgDoors, dgNoExit, dgOpening, dgLockdown (`animSlot` on the eight rows). `_jnTick` runs after the mixer (the board's unit loop, his rig only, no scene walk): the heads turn to the face that leads (the status `faceClosed`, or the playing clip's face for 1.6 s), the leaves swing, the portal breathes and goes dark in death, the seventh door shows when `unit._jnDoors > 0`. `ThreeRenderer.dgPose(slot, dur, pose)` adds a clip; `ThreeRenderer.dgGate(uid, closed, ms)` holds a face (the execution uses it). Names in the file are `_jn*` (`_dg*` is the shovel dig's).
- **The rule, TWO FACES** (data.js `jnTwoFaces`; battle.js THE GOD OF DOORS `_jnAfterCast`): a row's `jnFace` is the face that casts it and that face leads after the cast. STATUS_DEFS `faceOpen` (+1 Move, `moveDelta`) / `faceClosed` (+1 DEF, +1 M.DEF), one at a time, dispelProof. Open rows leave `ajar`, Closed rows leave `locked` (2 rounds); the two are one mark (applyStatusPayload: the one that lands takes the other off) and each face's rows pay x1.4 on the OTHER face's mark through `bonusVsStatus`. All state: the guest gets it from the sync.
- **The kit** (every tree rung = one spell of each face): Skeleton Key / Slam, Revolving Door / Deadbolt, Door to Door / No Exit, Grand Opening / Lockdown. New engine fields, small and general: `swapDmg` (a swap's enemy partner takes the row as a damage row), `doorExitStatus` on a `deployPair` (an enemy that comes out of the pair wears it; the door keeps `exitStatus`), `linePullIn` on a `linePush` (the line draws its victims toward the caster, nearest first, never through him).
- **The effects** (three-vfx-effects.js THE GOD OF DOORS, kill-switch `window.EW_NO_JANUS_VFX`): doors and keys built in code (`_jnDoor`, `_jnKey`), a keyhole that turns (`_jnTurnAt`); six quick looks on `_PZ_SIGS`; Grand Opening and Lockdown are set pieces on the Demiurge's relayed beats (`_DX_SPELLS`); the execution SHOWN THE DOOR = battle.js `shownTheDoor` + `_sigShownTheDoor3D` (the victim's double is drawn into the chest, the leaves shut, a great key turns twice, a small door rises to the ring; `_jnDoors` counts them).
- **The probe**: `playtest_janus.js` (`SPELLS=… TIMES=c800,h150 TAG=a`, `UNMADE=1` the real finisher, `PIECE=1` the set piece on its own clock). Checked 11-28 on WebGL in the cloud: a whole VS CPU fight with four of him (no errors), every spell cast, the marks and the x1.4 in the log, the finisher to its kill.
- **NOT done / not proven**: the cloud draws 1 to 2 frames a second, so the finisher's pull and the key's two turns were seen only as far-off stills; no picture on WebGPU (the cloud cannot draw unit bodies there); no sound of his own; no staff (the mop of his lore); the AI casts the kit by its plain kinds and does not plan the Ajar / Locked alternation; balance never run in the lab; `?FX` mode of the probe fires nothing useful (left in, marked).

## SATURN (2026-11-28, thread "Design the Saturn boss")
mondo 11-28: "a large black cube with saturn's rings and a few moon, with one moon being janus, made of who faces smushed back to back in a moon shape. Custom animations and spells and all that like the demiurge and janus"; he picked the plain Monolith cube and the white-and-gold mask moon; the rings "more red/orange like a black hole secretion disk"; "make sure janus is ... the biggest moon"; and gave a picture for "one spell or his finisher": the cube over the world, lightning on it, a light at each corner, beams coming down. Story (his, by the story thread): Saturn IS time and limit, never speaks, fights like an office and goes after the clock; his moons can be knocked out one at a time; the fight is on the path where Dorian's last shot is fired.
- **The race** `saturn` (label Saturn, divine, family `limits`, price 900, pickable; a boss sheet for the story fight is a later pass). FIRST PASS: every name and number is mine, not canon.
- **The model**: one GLB of 28 named nodes, no bones (`Assets/characters/races/saturn/male/saturn.glb` + `.opt.glb`), put together by project files `saturn-boss/tools/assemble.py` (cube plates retextured in Meshy, the disk = Meshy banding x a heat ramp, four moons = equirect maps on code balls, the Janus moon = ONE Meshy mask dome stood back to back with itself, radius 0.46 = the biggest). sprites.js `procRig: 'saturnCube'`, `heightRatio: 2.1`.
- **The moving parts** (three-renderer.js SATURN, `_sa*`): 15 clips made by `_abClip` from `_SA_POSES` (idle, walk, hit, death, three cast defaults and one clip a spell: `saNotice` the front plate stamps, `saShot`, `saTape`, `saHorizon`, `saDeadline`, `saBorrow` the cube opens, `saEclipse`, `saRings`); `_saTick` after the mixer owns the orbits (four moons a quarter turn apart, the small one alone on the gap), the disk's spin, the glow (the control node `ewSaCtl.p = [orbit, spin, power]`) and the lift. THE LIGHTS ARE UNLIT (`_saLight`): the unit pipeline's lit materials left the disk dark in the game, so the edge lines, the core and the disk are MeshBasic (the disk from its own sheet, its alpha = the gaps). API: `saPose`, `saLift(uid, ms, metres)`, `saCubeAt(uid)`, `saInfo(uid)` (the probe's read).
- **The rule, FIVE MOONS** (data.js passive `saMoons`; battle.js `_saMoons` / `_saMoonMult`, in applyDamageToUnit): moons left = ceil(5 x hp / maxHp); every moon still up takes 6 % off what he is dealt. No new state: both sides and the guest read it from his HP, and the renderer throws a moon off its track as each fifth of his HP goes (Janus is the last).
- **The kit** (a tree rung = two spells): Final Notice / Moonshot, Red Tape / Event Horizon, Deadline / Borrowed Time, Total Eclipse / Rings of Saturn. Deadline stuns a slowed target; Event Horizon is an `aoePull`; Borrowed Time a `lifeDrain`.
- **The effects** (three-vfx-effects.js SATURN, kill-switch `window.EW_NO_SATURN_VFX`): six quick looks (`_PZ_SIGS`), two set pieces on the relayed windup / burst beats (`_DX_SPELLS.saEclipse`, `.saRings`), textures drawn in code (`_saDiskTex`, `_saStampTex`, `_saClockTex`).
- **The finisher THE HARVEST** (`fin_saturn`, sig `theHarvest`; battle.js director after `shownTheDoor`; `_sigTheHarvest3D` + `_FIN_STAGE.theHarvest`): his whole body goes up (`saLift`), the sky's eclipse comes, lightning crawls over the Cube, six corners light one after another each in its own colour and a beam comes down from each round the victim, the sixth onto it; the victim's double goes up the last beam.
- **THE HOURGLASS** (11-28, mondo: "an hourglass that revolves around the cube ... its own custom animations and at least one spell that features it (saturn god of time), and i want to be able to see sand actually fall and pile up inside of it"): the frame is in the model (`ewSaOrbGlass > ewSaGlass > ewSaGlassFrame`, made by project files `saturn-boss/tools/glass_shape.py`, retextured by Meshy as `glass_frame`, sized back to 1.0 m in assemble.py because Meshy hands it back bigger), on its own tipped orbit 4.3 m out, going round the other way. The glass and the sand are made in three-renderer.js (`_saGlassKit` / `_saGlassMake`, once per model: an entry can be made again over the same model, which first built it six times): 49 fills of each bulb worked out once from the glass's curve, swapped as the sand moves (top drains with a funnel, a stream and grains fall through the neck, the pile grows), 22 s a turn at rest, faster while he casts; when the top is empty it turns over (1.1 s). Its moves: sways in every clip, spins once on a cast, is knocked on a hit, jolts with Deadline's ticks, tips over and drops in death. Its spell is BORROWED TIME: `ThreeRenderer.saGlassTo(uid, x, y, z, ms)` sends it over the target half again its size, their time rises into it in a column of motes and the sand pours through at once; then it goes home and turns over. The game's glass must wear the frame's render layers (set after the model loads, copied in the tick). Proofs: project files `saturn-boss/proof/hourglass_sand_levels.png` (the game's own sand code at four levels) + `hourglass_ingame.jpg`.
- **The probe**: `playtest_saturn.js` (the Janus probe's switches: `SPELLS=… TIMES=c1900,h250 TAG=a`, `IDLE=1`, `FX=1`, `PIECE=1` the set piece alone, `UNMADE=1` the real finisher, `EVAL=<js>`). Checked 11-28 on WebGL in the cloud at HEAD b452fce + this change: he stands and glows, all eight spells cast and land in a real VS CPU match, Rings of Saturn and Total Eclipse read, the real finisher runs to its banner with the beams on the victim.
- **NOT done / not proven**: the cloud draws 1 to 2 frames a second, so the quick looks (the stamp, the thrown moon, the clock, the stream) were seen only as far stills and their timing against the hit is not judged; no WebGPU picture; in the finisher the Cube can leave the top of the frame (lift cut to 2.2 squares for that, not re-shot); no sound of his own; the AI plays him like any caster; no balance run; the story fight (moons as targets, the turn-clock attacks, the Janus moon thrown loose) is not built.

### SATURN, THE LOOK PASS (2026-11-29, mondo: "his hourglass is way off into the distance, it needs to be closer in. The hourglass and the janus moon need to be clearly visible. ... the rings/acretion disks ... looks too fake ... make like actually glow or look like plasma")
three-renderer.js only (+ sprites.js heightRatio 2.1 -> 2.25 so the cube keeps its size in the taller bounds). The GLB is unchanged.
- **THE CLOSE SKY** (`_SA_NEAR`, `_saNear`, run in `_saBuild` on the cached root before the clips and the bounds read it): the hourglass
  orbit is level, 1.62 m up, 1.9 m out (was tipped, 4.3 m out): it goes round the cube's crown, clear of the cube and the disk.
  Janus rides a LEVEL orbit of its own (its orbit's rest turn = the disk's tilt undone, then its own yaw), 3.25 m out, 0.85 m up: it
  never dips under the cube's foot or out of a stage's frame. Ice / Titan / Two closed up to 3.0 / 3.15 / 3.3. The death drop of
  the glass falls the extra height.
- **THE PLASMA DISK** (`_SA_DISK_VS/FS`, one ShaderMaterial a band, made per model in `_saState`): heat ramp white-hot inside to a dull
  red rim, three noise layers sheared Kepler-wise (inner gas laps outer, `uTime` = flow), lanes, soft band edges, Doppler beaming
  (the side turning to the camera brighter and whiter), the old Meshy band sheet read only as a density mask. Premultiplied blend
  (One, OneMinusSrcAlpha): adds light, darkens a little behind. THE GLOW (`_SA_HALO_FS`): a card turned to the camera, pushed
  0.75 m behind the cube, 6 m wide: an orange rim round the black cube's edges, a violet haze past it. NO TIMER LIGHT: the old
  sine flicker on the edges/core/disk is gone; brightness follows only `uPow` (cast power, lift, death).
- **EVERY STAGE** (party builder, creator, dock, team room, editor, the portrait studio): two 1 cm cards in the cube, armed on each
  clone by `_cloneMorphGuard`: `ewSaDrive` (opaque, no colour, renderOrder -10000) ticks the sky in its onBeforeRender when no
  board loop has this frame (orbits, sand, glow materials), `ewSaHalo` turns the glow card to whichever camera draws it. The board
  still ticks from its unit loop (`_saTick` -> `_saStep`); the state lives on `ewSaAll._ewSa`.
- WebGPU: TSL twins 'saturn disk' / 'saturn glow' in `_ewProgsInit` (the board probe on WebGPU dressed 4 + 1, no errors; the cloud
  WebGPU picture is black, so the look itself was judged on WebGL).
- Known: on the board the nameplate (at the bounds' top) can sit over the hourglass from the high camera.

## THE OPHAN, THE CHERUB + THE SERAPH (2026-11-28, mondo's divine creatures)
mondo pasted a "biblically accurate angels" guide and asked for new divine creatures in moving parts. Concepts (two passes, 24 looks)
in project files `divine-creatures/` (gen.py, sheet_all.jpg, sheet_v2.jpg, PARTS_PLAN.md). His picks: the Cherub Gatekeeper (pass 1),
the Seraph Space Age (pass 2); the old Seraphim to look like the ophan (two interlocking rings of eyes); the man-shaped angel skipped.
- **THE OPHAN** = the race id `seraphim`, renamed in RACE_PROFILES only (label 'Ophan'; mondo: "should our seraphim be renamed to ophan
  so the new seraph can be seraph?"). Its spells, stats and saves keep the id. Model: ONE Meshy hoop of eyes
  (`Assets/characters/races/seraphim/ophan_hoop.glb`, thinned by divine-creatures/tools/ophan_hoop.py). three-renderer.js seraphRings:
  B is the same hoop at the SAME size (SER_B 1), side-on to A (a quarter turn about the shared upright), and both ROLL in their own
  planes, so they stay square to each other through every clip (two equal hoops tumbling would pass through each other). New pose
  field `bt` tips B (the halo: flat over the crown); death folds B into A's plane (`by`). The ring of loose eyeballs stays on R2.
  Its kit still holds Seraphic Fire (Live Coal, Holy Holy Holy), which is Isaiah's seraph: moving it to the new Seraph is his call.
- **THE CHERUB** (race `cherub`, divine, tank, price 600): Meshy body rigged by Meshy (`cherub_Running.glb`) on the shared library,
  wearing THE UNIT GEAR: the upper wings (`wings`), a NEW second pair hung lower over the body (`wings2` + `wing2Len`, `wing2Drop`,
  `beat2`; same hinge names, so the beat and the loose-wing bones drive it), the flame sword (`held`). Rule: eagleEyed (never Blind).
  Kit (family `gatekeeper`): Flaming Sword, Turned Every Way / No Admittance, Four Faces, East of Eden.
- **THE SERAPH** (race `seraph`, divine, caster, flies, price 600): procRig `seraphBody` (three-renderer.js THE SERAPH, `_sfBuild` /
  `_sfClip`): the core (`seraph_core.glb`), ONE wing file (`seraph_wing.glb`) hung six times (SF_PAIRS: F over the face, M to fly, B
  over the feet), the tongs + coal (`seraph_tongs.glb`, deps). Clips: the flight pair beats, castAOE / castUltimate open every pair
  (the face pair last: be not afraid), castSupport folds them round it, cast thrusts the tongs. Rule: thermalRegen. Kit (family
  `burningone`): Unclean Lips, With Twain He Covered / The Posts of the Door, Purged, The Burning One.
- FIRST PASS: no own finisher (the divine type's default), no own spell VFX (the elements' looks), no balance run. Probe:
  `RACES=seraphim:male,cherub:male,seraph:male node playtest_wings.js`; `playtest_divine.js` (RACE=) for casts.

FIX (11-28, mondo: "the seraph is facing sideways, and i dont see the middle eyeball of the ophan in the party builder"):
- The Seraph's core faces +Z in its file: `yawOffset` is 0. (A battle probe with the probe's string facing makes a unit face its
  nearest foe, +X; that looked "sideways" from above and I wrongly set PI/2. Judge facing on the party builder stage,
  playtest_writhe_stage.js RACES=..., not the battle probe.)
- The Ophan's middle eye is OPEN at rest now (`_serClip` eye = 1 + 0.3 x the key's `eye`; the fall's keys shut it with -3.4).
- The party builder stage tracks it (`v.procEye`, `_procRigEyeTrack(v.procEye, v.cam)` in `_cvFrame`); it showed its white back.
- `ewSerEye.userData.eyePush` sets the ball out toward the viewer; a hoop exactly edge-on still crosses in front of it for a moment.

## THE INTERFACE (2026-11-29, thread "transhumanist unit"; mondo named her and OK'd the kit: "Yeo thats good, build it")
Race `interface` (female only), human + tech, a caster. A girl in torn bandages, asleep, hung on wires under a server cube with a
green pixel face. The kit doc he approved: https://claude.ai/artifact/NZv5KPHBja5Bceud2isCLP. Concepts, models and the sprite's
source: project files `unit-concepts-20261129-transhuman/`.
- THE WIRES (battle.js "THE WIRES"): 4 working wires (`IF_WIRES_MAX`). Plug In (`ifPlug`, a `procedure` + `anyTeam` + `noSelf`
  row) on an enemy = 70 lightning + status `plugged` (Lagging, `stageMod spd -1`); on an ally = status `uplink` (`mpCostMult
  0.75`); 3 rounds. `unit._plugSrcId` = her id, `_plugSeq` = the order; one wire a unit. A fifth plug pulls the oldest home.
  `_ifCheckWires` pops a wire past 6 squares (Manhattan, `IF_WIRE_REACH`) or when she is down: called after a walk, a shove, a
  cast, in checkWin and at round's end; it reads the units only.
- Power Surge (`ifSurge`): a `hitsStatusOnly: 'plugged'` barrage from her, through cover; `surgeMp: 30` to each ally on a wire
  (`_ifAfterCast`). It needs a wire in an ENEMY (the barrage path refuses a cast with no victim).
- Load Balance (`ifBalance`, kind `selfHeal` + `loadBalance: { cap }`): `_ifLoadBalance` sets her and every unit on her wires,
  both teams, to the mean HP share; nobody moves more than 25 % of max HP; the loss is exact and stops at 1 HP.
- Upload (`ifUpload`, `plugTarget`): one of HER Plugged enemies, 150 + `uploadPer` 30 a wire she has in another unit
  (`_ifCastRow` in doSpell), through cover; the wire rips out; on a kill +60 MP and every wire still out is back to 3 rounds.
- `spellBlockReason`: "No wire out" / "No wire in an enemy" (`needsWire`). ai.js: a fresh wire is worth 45, Load Balance is
  scored by the HP it moves her way.
- Two Interfaces on ONE team: Surge hits every Plugged enemy, whoever plugged it (not split by owner). Left as is.
- NOT DECIDED (asked mondo, no answer yet): her home zone (EW_RACE_BIOMES has `neon_city`, `clandestine` as a stand-in), whether
  enemies can cut a wire (they cannot), her height (about 4.6 m with the cube).
- THE BODY (three-renderer.js "THE INTERFACE", procRig `interfaceBody`): two Meshy files, `interface_body.glb` (Meshy's own rig)
  and `interface_cube.glb` (the builder's dep). The builder hangs the armature under the cube (ewIfSwing > ewIfLag > ewIfHang),
  says its own fit box (`root._ew_fitBox`: the loader's measure caught the cube on some loads and not on others, twice the
  size), and makes clips from `_IF_POSES` (idle, walk, castMelee, ifPlug, ifSurge, ifBalance, ifUpload, hit, death). Every wire
  is made in code each frame in ONE mesh a unit (`_ifState` / `_ifStep`): wires held to her bones, loose ones, and the 4 working
  wires that fly to the unit they are in (read from `_plugSrcId`, so the guest draws them off the snapshot). The cube's face is
  a 32 x 24 canvas (`_ifFaceDraw`): calm, loading, surge, balance, progress, hurt, dizzy, frozen, no signal, dark; dots = free
  wires. Board units step in the unit loop (`_ifUnitTick`; her root is found once, `_ifRootOf`, because `entry.model` is the
  wrap); every other stage steps from the wire mesh's draw hook. The cast's clip starts the pulses, so no relay of its own.
  Kill switches: `window.EW_NO_IF_WIRES`, `window.EW_NO_IF_VFX`.
- VFX (three-vfx-effects.js "THE INTERFACE"): lines, rings and sparks on top of the wires; her green, side colours in the rings.
- Finisher `fin_interface` "Upload Complete" borrows the `corruptedSave` staging; its own staging is not built.
- Probe: `TAG=a SHOTS=2 ZOOM=2.4 FLAGS=__pgTilt=62,__pgDy=-0.6,__keep=1,__noCine=1 ACTS=ifPlug,ifPlug:ally,ifPlug:foe2,idle,ifSurge,ifBalance,ifUpload,hit,death node playtest_interface.js`
  (`__keep` keeps statuses between acts, `:ally` / `:foe2` aim Plug In at a second unit, `state` prints the wired units).
- BODY SLAM (11-29, mondo: "for its basic attack can it just swing the body and slap people with it"): the basic attack is melee
  now (RACE_KITS range 1, was a wire lash at reach 3; sprites.js `basicAttackKind: 'melee'`). `_IF_POSES.castMelee`: the cube
  pulls back, then lunges and whips her forward like a flail, legs straight. The probe's `attack` act stands her one square off.
- BODY SLAM, BIGGER (11-29, mondo: "way bigger and wilder ... the wires are long enough to make her reach 2 at least"): reach 2.
  `castMelee` (1.35 s): the cube rises and pays the wires out (`up` -2.3 m), swings her out sideways (`sz`) and whirls her twice
  round itself (`spin`, new on ewIfSwing: -4.5 PI, so she ends pointing straight ahead), then drops and lunges for the blow at
  about 0.84 s. WHY THE FIRST SWING NEVER SHOWED: a non-shot basic attack is a strike LEAP, and on her rig the leap's 'jump'
  state held the body in the walk pose and the clip never read. battle.js `BASIC_ATTACK_STAYS` (`interface: { leadMs: 840 }`):
  `_meleeStrikeAnim` calls `animateStrikeLeap(..., { stay: true })`, which only starts the attack clip; `stay` rides the
  strike-leap relay (online.js) so the guest plays it. `_attackStrikeLeadMs` gives the lead less the leap's time, so the damage
  lands on the blow. Probe: act `swing` = the clip alone; `TRACE=3800 PIC=2300,2500,…` = pictures of a real attack with no hold
  (`ThreeRenderer.ifClipOf` reads the clip). In the cloud the hit text can come a beat before the blow; not checked on his Mac.

## VENUS + THE EMPEROR (2026-11-30, thread "Build Venus and Emperor spells"; mondo: "start some fable threads to make their spells and animations and vfx")
FIRST PASS, kit = the thread's design, waiting for mondo's look. Lore checked on the live board: only "Aphrodite or Venus may be
added later"; nothing on an Emperor. No story, home or faction invented (biomes are stand-ins: `EW_RACE_BIOMES`).
- **Races** `venus` (female, concept 21, on her shell) and `emperor` (male, concept 9, the plump Caesar). Both support casters,
  basic attack = a magic gesture at range 3, no weapons. Models: Meshy rigs on the shared animation libraries (sprites.js
  `RACE_MODELS_3D`); sprites `venus_px.png` / `emperor_px.png` (Sprite AI restyle of a front render of the model).
- **VENUS** (HP 940, MP 240, INT 165, MDEF 150, SPD 110; water resist, lightning weak). She never walks: her idle clip is also her
  walk and run, so she GLIDES on the shell. Passive `vnAdored` Adored: the first enemy within 2 squares that hits her each round is
  Charmed 1 round (battle.js `_veAdoredHit`, the round kept in `_vnAdoredRound`).
  `vnKiss` Blow a Kiss (25 MP, reach 4, any unit but herself: enemy 70 magic + Charm 1; ally heal 90 + cleanse 1).
  `vnApple` Golden Apple (50 MP, CD 2, 3x3 within 4: 60 magic, Discord 2, x1.5 on a Charmed unit).
  `vnFoam` Sea Foam (75 MP, CD 3, round her, radius 2: 80 water, push 1, Wet 2; her own side in it heals 110 + cleanse 1, `_veAfterCast`).
  `vnDesire` Heart's Desire (100 MP, CD 4, reach 4: Possessed, 1 activation, x2 chance on a Charmed unit).
  Finisher `fin_venus` Fatal Attraction.
- **THE EMPEROR** (HP 1250, MP 210, INT 155, DEF 105, SPD 70; poison resist, metal weak). Passive `emAve` Ave, Imperator: every
  other ally within 3 squares deals 10 % more damage (`_veAveMult`, in applyDamageToUnit beside the Gladiator's Favor).
  `emThumbsDown` (25 MP, reach 5: 60 psychic, Marked 2). `emThumbsUp` (50 MP, CD 2, reach 5: heal 100, Indomitable 1; a Gladiator
  it lands on gains 2 Favor). `emBread` Bread and Circuses (75 MP, CD 3, round him, radius 3: allies heal 90 + Regen 2, enemies
  Slow 2). `emRome` Rome Burns (100 MP, CD 4, radius 2 within 5: 140 fire, Burn 2, scorched ground, x1.5 on a Marked unit).
  Finisher `fin_emperor` Damnatio Memoriae.
- **Only new rules**: the two passives and the three after-cast riders (`_veAfterCast`: Sea Foam's heal, Thumbs Up's Favor, Bread's
  heal + Slow). Everything else is an existing kind / status. Row fields: `vnFoamHeal`, `vnFoamCleanse`, `emFavor`, `emBreadHeal`, `emBreadSlow`.
- **THE SHELL** is a separate part: THE MOUNT in THE UNIT GEAR (models-assets.md "THE MOUNT"). Its lid is on a hinge and moves by
  itself: breathes, opens on a cast, flinches on a hit, claps on Sea Foam (`ThreeRenderer.wingAct(uid, 'clap')`), shuts on her death.
- **Her veil**: Meshy painted the sheer veil as a solid surface with almost no legs under it, so it cannot be made see-through
  without a new model; it reads as a white sheer skirt. Left as is; a regenerate is mondo's call.
- **VFX** three-vfx-effects.js "VENUS + THE EMPEROR" (`_BUG_ON_WINDUP` travel + `_CHPG_ON_BURST` hit; side colour on the rings by
  `_hdSide`; kill switch `window.EW_NO_VE_VFX`). Props reused from the model list: the garden apple (gilded), `icon_like` (the thumb),
  `icon_heart`, the laurel wreath, the lyre, the Greek column. The windup's `holdMs` is longer than the real hit in the cloud, so
  the travel looks run on a part of it.
- **Probe**: `playtest_interface.js` with `FLAGS=__pgRace=venus,__pgGender=female,__pgSelf=1` (or `emperor` / `male`); for spell
  looks use `TRACE=3200 PIC=500,900,…` (real-time pictures): the held `MARKS` pictures stop the frame but not the clock, so a 1 s
  effect falls between them.
- **Not done / open**: no unique finisher staging (the rows borrow existing signatures); the AI plays the rows by their kinds, not
  trained on them; guest view untested; names, numbers, homes and passives wait for mondo.
## SOPHIA + THE ARCHON (2026-11-30, thread "Build Sophia and Archon spells"; mondo: "start some fable threads to make their spells and animations and vfx")
Two races from the 11-29 ten-unit concepts, each ONE race with TWO forms on the gender slot (the Demiurge / Bear pattern:
`labelMale` / `labelFemale` / `coats`, `RACE_GENDER_SPELLS`, `RACE_GENDER_STATS`, both labels start with the race's word so the
party builder shows one double-wide panel). The gender slot has no rule on it, so both Sophias being women costs nothing.
The kit doc posted to mondo (names, kits, three questions): https://claude.ai/artifact/VfqjfoQWivJqV7rFEDet7G. The names and
kits are THE THREAD'S DESIGN and wait for his look. No lore written: neither is on the Relationship Web (the board only says the
Demiurge's maker is "a fallen angel or Sophia. Unknown for now"); bios say Gnostic basics only. Every row uses rule fields that
already exist: no new combat rule, no battle.js change, so online needs no new relay (stock casts; the parts play off the cast's
windup beat, which the guest gets with every cast).
- `sophia` (divine, a caster, reach 3). SOPHIA RADIANT (male slot; healer): `soDivineSpark` heal 110, `soGnosis` 115 + Blinded,
  `soWisdom` warCry r2 Blessed 2 + cleanse 1, `soPleroma` self burst r2 130 + 110 to allies. SOPHIA FALLEN (female slot; drain +
  control): `soTears` water 85 + Slowed, `soGrief` psychic burst + mdef -1, `soKenoma` lifeDrain 130 at 50 %, `soTheFall` 170
  burst + Rooted, grounds flyers.
- `archon` (divine + anomaly, a specialist, reach 2). ARCHON WARDEN (male slot; a chain bruiser): `arShackle` 85 + Rooted,
  `arChainHaul` pull 3 + 100, grounds flyers, `arLionsRoar` barrage r1 105 + Staggered + atk -1, `arHeimarmene` aoePull r2 125 +
  Rooted. ARCHON JAILER (female slot; a lockdown caster): `arGateToll` 85 + Staggered, `arCupOfForgetting` Silenced 2,
  `arPrisonOfFlesh` 120 + Rooted 2, `arHebdomad` seven hits of 26.
- Finishers `fin_sophia` "Return to the Pleroma" (borrows `ascensionDay`), `fin_archon` "The Seventh Gate" (borrows
  `ascensionDenied`); their own stagings are not built.
- STAND-INS, asked mondo: home zones (`EW_RACE_BIOMES` divine + astral / astral + space), terrain preference, prices (700 / 600),
  element sides, whether Sophia flies (she walks).
- THE PARTS (three-renderer.js "THE GNOSTICS", `procRig: 'unitGear'` + `gear: { gn: { form } }`): the Meshy bodies were generated
  bare, so every halo, sphere, wing, chain and key is made in code once on the cached root (`_gnBuild`, in `_gearBuild`) and
  moved in `_swayTick` (`_gnTick`). Radiant = three gold rings turning on three axes behind the head; Fallen = one cracked halo
  that hangs tilted and wobbles like a coin + two wings of light that only open on a cast; Warden = a dark disc with the seven
  spheres going round + a broken chain on each wrist (a verlet pendulum in world space, so it swings on a walk and whips on a
  cast); Jailer = the pale disc + a ring of seven keys at the hip that jangles. Body clips are the shared library
  (`animSlot` rows); a cast calls `_gnWindup` (three-vfx-effects.js `_GN_SPELL_ACTS`) -> `ThreeRenderer.gnAct(uid, act, ms)`.
  Nothing scans: the parts are found once in `_gnInit`. Kill switches `window.EW_NO_GN_PARTS`, `window.EW_NO_GN_VFX`.
- VFX (three-vfx-effects.js "THE GNOSTICS", 16 `_gnx…3D`): gold / white for Radiant, violet / black for Fallen, iron + ember
  for the Warden, pale gold for the Jailer; the rings and threads wear the side colours (`_hdSide`).
- NOT DONE: the Jailer's four wings are fused to her robe (they do not move); own finisher stagings; ai.js has no row for them
  (stock scoring).
- Probe: `TAG=sr SHOTS=2 ZOOM=15 FLAGS=__pgRace=sophia,__pgGender=male,__pgTilt=28,__noCine=1 ACTS=idle,soGnosis,soPleroma,soDivineSpark:ally,soWisdom node playtest_interface.js`
  (the probe is the Interface's; `__pgRace` / `__pgGender` pick the unit).
## THE OUROBOROS (2026-11-30, thread "Build Ouroboros spells and ring rig"; mondo 11-29 picked the day and night dragon and asked for it straight, "so you can bend it and animate it and curve it later"; the KIT is a first pass he has not OK'd)
Race `ouroboros` (one body, under male), anomaly, a bruiser. The snake that eats its own tail: a black dragon with its white tail
in its jaws, stood on edge like a wheel, about 2.6 m across, always turning. Concepts + the straight Meshy model: project files
`unit-concepts-20261129-ten/`; the baked files, the sprite and the proof pictures: `ouroboros-unit/`. No lore: the board and the
notes had nothing on an Ouroboros (checked 11-29 and 11-30), so no home, faction or story was written.
- THE BONES (repo tool `bake-ouroboros.py`, numpy, no Blender): the trunk behind the shoulders is shortened to 0.75 (so the ring
  is as thick as his concept), scaled to metres, and the one mesh hung on ONE chain tail to head: `ewOrS0` (the tail's tip) …
  `ewOrS23` > `ewOrHead` (the skull, stiff) > `ewOrJaw`; `ewOrWingL / R` on `ewOrS20`. Bind pose straight, REST pose the ring
  (the tool walks the curve until the tail's tip sits in the mouth). Meshy's texture is kept byte for byte. The mesh has a few
  small holes from Meshy (left as they are).
- THE MOVES (three-renderer.js "THE OUROBOROS", procRig `ouroboros`, `_orBuild`): a clip is keyframes on the bones (`_abClip`);
  a pose returns the snake's SHAPE and `_orPose` turns it into bone turns: `coil` (1 = ring, 0 = straight, > 1 = it swallows
  more tail and the ring shrinks; a number or fn(joint)), `bx` / `wy` (extra bend in / out of the ring's plane per joint), `spin`
  (the wheel's turn; `hs` = the same said by the HEAD's heading, so the head holds still while the coil lets out), `tilt` (PI/2
  lays it flat), `turn`, `c` (its middle), `piv`, `jaw`, `wl / wr / wf` (wings), `hb` (head nod). `_orWave` = a ripple of whole
  waves round the ring, so the tail stays in the mouth. The ring's numbers are read off the rest pose, so the optimized copy
  works without the tool's extras. The loader's fit box is said by the builder (`root._ew_fitBox`: the wings made it wider than
  tall). Clips: idle (one slow turn, 9 s), walk (it drops to the floor and rolls), castMelee (the neck comes off the top of the
  wheel and strikes), cast, castSupport, hit, death (it tips over like a dropped hoop and goes slack), orWheel, orCoil,
  orDevour, orReturn.
- THE KIT (data.js RACE_ABILITIES `ouroboros`, a first pass): basic attack = the bite, reach 2. Turn of the Wheel (`orWheel`,
  a plain `dash` 4, 70 to everything on the path), Constrict (`orCoil`, 100 + the game's Root 2 rounds, reach 2, CD 2), Eat the
  Tail (`orDevour`, pays 20 % max HP: +1 ATK, +1 SPD stage, cleanse 2, CD 3), Eternal Return (`orReturn`, pays 15 % max HP: 160
  to every enemy within 2, CD 4). HP 1250 MP 150 ATK 135 DEF 105 MDEF 95 SPD 110; poison resist, ice weak; price 500.
- THE CYCLE (battle.js "THE CYCLE"): the one new rule. Every point of HP one of its own spells costs it (the game's
  `selfDamagePct` price, paid after the cast) goes in `unit._orEaten` (a number) and the status `cycle` goes on; when its next
  turn starts (`_orCycleReturns`, beside Dominion in the turn-start rules) it heals that much (`applyHealingToUnit`, so Gooed and
  Drought cut it) and the status comes off. Dead = nothing back. The guest has it all off the snapshot; the heal's text and
  light ride the game's own relays.
- VFX (three-vfx-effects.js "THE OUROBOROS"): all rings. Its own colour is old gold, the side reads in the rings (own cyan /
  enemy pink-orange, `_hdSide`). Kill switch `window.EW_NO_OR_VFX`.
- Finisher `fin_ouroboros` "Full Circle" borrows the `devoured` staging; its own staging is not built.
- NOT DECIDED (asked mondo): the kit itself; its home zone (EW_RACE_BIOMES has `ancient` as a stand-in, terrain `wasteland`);
  whether it should count as a flyer (it does not: it rolls).
- Probe: `TAG=b SHOTS=2 GAP=2200 ZOOM=2.4 FLAGS=__pgTilt=62,__pgDy=-0.6,__noCine=1 ACTS=idle,walk,attack,orWheel,orCoil,orDevour,orReturn,hit,death node playtest_ouroboros.js`.
## THE ARTIST + THE TAROTDACTYL (2026-11-30, thread "Build Artist and Tarotdactyl spells"; mondo: "start some fable threads to make their spells and animations and vfx")
First pass, built on the kit plan posted to him (https://claude.ai/artifact/EAJFXKJ8HGPFztDLivfZxf); he had NOT yet answered it
when this merged, so the kits, the names, the home zones and any tie to the Fortune Teller are his to change. The live
Relationship Web has no row for either (searched: tarot, artist, paint, pterod), so no lore was written.
- THE ARTIST (`artist`, male, types human, class caster, range 3; family `artist`): he paints the fight.
  SPLATTER (T1, 80 magic, range 4, Blind 1) · STILL LIFE (T2, Root 2, range 4, CD 2) · SELF-PORTRAIT (T3, CD 3: a painting
  on a square next to him, 100 HP, blocks the square, draws melee and ranged attacks, taunts within 2 for 2 rounds, one at a
  time; the object is the city's `painting_portrait.glb`, `_DEPLOY_3D_BUILDERS.arSelfPortrait`) · MASTERPIECE (T4, CD 4,
  130 magic on a 3x3 at range 5, x1.5 on a Blinded or Rooted body). All of it is existing spell fields: no new rule.
  Body: Meshy model on the shared animation library (procRig `artistBody` returns null = the centaur way) + THREE BRUSHES
  made in code that float by his shoulders (`ewArBrushes`; `_arTick` reads the one-shot clip's name and they flick / draw /
  stand as an easel / sweep, table `_AR_CAST`). Kill switch `EW_NO_AR_BRUSH`.
- THE TAROTDACTYL (`tarotdactyl`, male, types anomaly, class support, range 3, a sky race; family `tarotdactyl`): a deck of
  four cards, each a `procedure` row (the Plastic Surgeon's rule: `anyTeam` + `onAlly`, `noSelf`): UPRIGHT on a foe, REVERSED
  on an ally. THE SUN (T1: 80 fire + Burn 2 / heal 90 + cleanse 1) · THE MOON (T2, CD 2: Sleep 1 / Invisible 2) ·
  THE TOWER (T3, CD 3: 130 lightning + Stagger 1 / Protect 2) · DEATH (T4, CD 4: 165, executes under 20 % after the hit /
  cleanse all + Regen 3).
  Body: Meshy rigged it as a man, so `bake-tarot.py` re-weights the wings to `ewwing_L/L1/R/R1` (models-assets.md "THE
  TAROTDACTYL'S WINGS"); procRig `tarotBody` builds every clip in code (`_TD_POSES`: idle, walk, castMelee, hit, death; one
  deal clip a card `tdDeal0..3`, each row's `animSlot`) and THE CARD FAN (`ewTdFan`, four cards cut from one sheet
  `tarot_cards.png`): a card on cooldown is missing from the fan (`_tdTick`). Kill switch `EW_NO_TD_FAN`.
- VFX (three-vfx-effects.js "THE ARTIST + THE TAROTDACTYL"): paint strokes in the caster's side colours (`_axStroke`), a
  grey pencil frame (Still Life), a gold frame on the 3x3 (Masterpiece, an `aoe` def with `geom3D`); the dealt card flies,
  stands over the head, turns over (upside down on an ally) and reads (`_tdxRead`). Kill switches `EW_NO_AR_VFX`, `EW_NO_TD_VFX`.
- THE PROBE: `playtest_interface.js` with `FLAGS=__pgRace=artist|tarotdactyl,__pgGender=male` and `OUTDIR=<shots folder>`.
  New act forms: `<spell>:foe|ally` (a real cast), `<spell>@dx_dy` (cast at a square beside the caster), `geo:<spell>:foe|ally[:radius]`
  (the 3D effect alone, the probe's camera held), `<act>~<ms>` (ONE picture that long after). A held picture stops the frame
  but NOT an effect's clock, so only the first picture after an act is true: use `~ms` once an act, and `FLAGS=__slow=0.2`
  (effects in slow motion) to land on a moment.
- UNSEEN / OWED: the Self-Portrait's painting on its square was not caught in a picture; no finisher scene beyond the data
  row; the AI has no special scoring for either kit; portraits are the 128 px pixel sprites only (no HUD `RACE_PORTRAITS`).

### THE OUROBOROS, THE TAIL CHASE (2026-11-30, PR after #2781)
mondo: "in the party builder i want it facing sideways ... make it look less like it's autofellating itself ... maybe if it was
chasing its tail and its body made like an infinity pattern instead of a circle". Done in three-renderer.js THE TAIL CHASE:
- THE EIGHT: the idle is a figure eight laid nearly flat (`_orTrack`, `_orEight`, `R.lean`); the body is 0.84 of a lap, so the
  head runs after the tail's tip and never reaches it; its back is up all the way round. A pose that returns `eight: 1` uses it.
- THE GAP: every ring pose (walk, casts, hit, death, the spells) is 0.9 shut (`R.gap`): the mouth is off the tail. Only Eat the
  Tail closes it, for the bite.
- `showYaw` (sprites.js RACE_MODELS_3D, any race): an extra turn in the menu viewers only (party builder stage, dock, tiles);
  the Ouroboros has PI / 2 so its shape faces you. Battle is untouched.

## THE WIZARD SPLIT (2026-11-30, thread "Split the Wizard into three"; mondo's Hyperbolea plan https://claude.ai/artifact/NTGDv3f8SQnu2qLTYnRvrU, "The magic split", approved 11-30)
One race (`wizard`, the man labelled Wizard, the woman Witch, one kit) became three that play apart. No spell left the game:
every one of the old seven sits on the race it suits. Kits and numbers are a FIRST PASS, his to change.

| | Wizard (`wizard`) | Witch / Warlock (`witch`) | Sorcerer / Sorceress (`sorcerer`) |
|---|---|---|---|
| Magic | learned | bought from a demon (the board: "Witch makes pact with demons") | born in the blood |
| Own rows | Counterspell, Magic Missile, Arcane Sigil, Spellsteal, NEW The Last Page | Polymorph, Hocus Pocus (moved, unchanged), NEW Familiar, NEW Cauldron; Hex of Agony borrowed | none: Absolute Zero (moved) + Ice Spear, Static Shock, Combust, Chain Lightning, Inferno borrowed |
| Tree | Arcane Sigil · Spellsteal / Counterspell · Magic Missile · The Last Page | Familiar · Hex of Agony / Cauldron · Polymorph · Hocus Pocus | Ice Spear / Static Shock · Combust · Chain Lightning · Absolute Zero / Inferno |
| Families | highwizardry, arcane, ancientknowledge | thepact (new, unique), witchcraft, blackmagic, poison, demonicabilities | lightning, fire, ice, blood |
| Rule (passive) | THE SPELLBOOK `wzSpellbook` | THE DEBT `wtDebt` | THE BLOOD `scBlood` |
| Home | Came A Lot, Stonehenge | Fairy Forest | Hyperbolea (Hollow Earth); villains |

- THE SPELLBOOK: each different spell cast writes a page (`unit._wzBook`, ids, max 5); every page = 6% off all his MP costs
  (getSpellMpCostFor `_wzCostMult`). The Last Page (`wzLastPage`, `wzPageMult` 0.15) = HEAVY single target +15% a page.
- THE DEBT: the passive's `spellCostMult` 0.25 (the engine's own cost hook, as the Cyborg's Power Core); each cast adds a mark
  (`unit._wtDebt`, max 5); at the round end (`_nrRoundEnd` -> `_wsRoundEnd`) she loses 5% max HP a mark, never the last 1 HP;
  a kill clears it (`_wtDebtPaid` in applyDamageToUnit's kill block).
- THE BLOOD: `unit._scBlood` +1 at every round end (max 5) unless Hexed; his spell hits (opts.spellId, not DoTs) x(1 + 0.08 a
  point) in applyDamageToUnit (`_wsDmgMult`); at 5 it bursts: 90 magic on every unit beside him (both sides), back to 0.
  Immune to Silence (immuneStatus).
- The ring falls out of the rules: Counterspell Silences a Witch, a Hex stops the Blood, nothing of the Wizard's Silences a Sorcerer.
- Familiar = `summonUnit` key `crow` (three-renderer.js `_SUMMON_ANIMALS.crow`, the crow animal file), pecks 35 + Hexed 2.
  Cauldron = a poisoned 3x3 aoe (Miasma's `leaveTerrain`).
- Moved with the Witch: her Meshy model + MPFB remade look, sprite sheets, portrait, staff hold, DOOR roster lines (`witch`),
  residents (`witch f` in Came A Lot's Orchard, Stonehenge's Avenue, the Fairy Forest's Wishing Pool), and a `witch` row beside
  every `wizard` row in Came A Lot's old encounter pools. Finishers: the typed defaults (no own row yet).
- Online: the three counters are plain numbers/arrays on the unit (state sync); every text is showFloatingTextForUnit (relayed).
- Concepts: /mnt/project-files/wizard-split/ (sheets 1-2, items.py, gen.py). mondo's picks 11-30: 2 (the horned Warlock of the
  woods), 4 (the green-rune Sorcerer), 5 (the serpent-queen Sorceress), 7 (the blue-hat female Wizard). Models (models.py: Meshy
  image-to-3d + Meshy's own rig; the Running GLB is the unit file, as Venus): R2 `Assets/characters/races/witch/male/Meshy_AI_warlock_Running.glb`,
  `sorcerer/male/Meshy_AI_sorcerer_Running.glb`, `sorcerer/female/Meshy_AI_sorceress_Running.glb`, `wizard/female/Meshy_AI_wizardf_Running.glb`,
  each with its `Assets/opt/` copy. sprites.js RACE_MODELS_3D 'witch'.male, 'sorcerer', 'wizard'.female. A Warlock resident stands
  at the Fairy Forest's Fairy Ring by night; the Sorcerers' residents are Hyperbolea's (thread 9).
- NOT DONE: own finishers (typed defaults), own cast clips, a HUD counter for the Debt / Blood / pages (floating texts only),
  pixel sprites + portraits for the four new looks, AI rows untrained on the new kits.


### THE WARLOCK FIX + THE PIXEL SPRITES (2026-12-01, mondo: "the warlock is messed up and they till need their sprite ai sprites")
- What was wrong: the Warlock's floor-long cloak hangs beside his hands in the A-pose, so Meshy's auto-rig gave the cloak and the
  feather mantle to the ARM bones (and the cloak's sides to the legs). In the game his arms drop and his feet spread, and the cloak
  webbed out to his hands like two wings. The rig, the clips and the idle stance (the shared UAL combat stance, the Sorcerer stands
  the same) were fine.
- Fix: `bake-cape-fix.py` (repo tool, numpy, no Blender) moves every arm weight farther than 3.5-6 cm from the arm (bare skin only
  past 14-20 cm, found by the texture) to the torso bone at that height, every leg weight farther than 11-16 cm from the leg to
  Hips, gives bare forearm + hand skin fused to the cloak wholly to its arm, and cuts the 204 triangles that still webbed a hand to
  the cloak. New file `races/witch/male/Meshy_AI_warlock_Running_v2.glb` (+ its KTX2 copy); the old file stays on R2. In the game
  the cloak now hangs straight in idle and attack. Proof: /mnt/project-files/wizard-split/warlock_fix_proof.jpg.
- Pixel sprites (models-assets.md "THE PIXEL SPRITES FROM SPRITE AI"), restyles at 128 of mondo's four picked concepts:
  `witch/male/warlock_px.png`, `sorcerer/male/sorcerer_px.png` (sprites.js _NEW_MALE_SPRITES), `sorcerer/female/sorceress_px.png`,
  `wizard/female/wizardf_px.png` (_NEW_FEMALE_SPRITES). The Witch keeps her black mage sheet, the male Wizard his.
- Probe help: probe-fast.js `EW_PROBE_SWAP="<regex>=><local glb>"` answers a model URL (and its optimized copy) from a local file,
  so a fixed GLB is seen in the game before it is uploaded.
## THE BARBARIAN + THE AMAZON (2026-11-30, thread "Build the Barbarian and the Amazon"; Hyperbolea thread 4)
mondo approved the Hyperbolea plan (https://claude.ai/artifact/NTGDv3f8SQnu2qLTYnRvrU) and picked the looks from concept sheet 3
(project files `barbarian-amazon/sheet_3_round2.jpg`: 10 him, 12 her, 14 the Amazon, 16 the greatsword; spear 8 + shield 9 from sheet 2).
His look rules (11-30): fewer accessories, the women brunette, "basically a bikini", no capes or flowing parts. Genre only: no Conan / He-Man names or looks.
- THE BARBARIAN (`barbarian`, male + female, bruiser, range 1). The plan's line: "No magic at all. No MP bar and cannot be Silenced. Hits
  harder the lower his HP falls, and a kill gives the action back."
  - MP 0: every spell `cost: 0, manaCostOverride: 0` and waits on a cooldown. A no-MP race (base mp 0) gets no MP from a birth sign
    or gear either (data.js computeUnitStats, map.js the gear bonus), and a unit with maxMp 0 draws NO MP bar (three-renderer.js plates,
    hud.js panels; was a full blue bar).
  - Untamed (`bbUntamed`): `immuneStatus: ['silence']`.
  - Fury (`bbFury`): battle.js `_bbFuryMult` from applyDamageToUnit: x(1 + 0.5 x the share of his HP that is gone), against enemies; not DoTs, not echoes.
  - Spells: Cleave (aoe 1, bleed, a kill refunds the AP: `onKillRefundAp`), Skull Splitter (leap 3, push 1, stagger), Blood Up (ATK +2, SPD +1,
    taunt radius 2), Red Whirlwind (self aoe 165, bleed). Finisher `fin_barbarian` "Head Taken".
- THE AMAZON (`amazon`, female, tank, range 2). "Spear and round shield ... Holds ground. Enemies who step out of the squares beside her take a free hit."
  - Hold the Ground (`amHoldGround`): `oppAttackChance: 1.0, oppAttackMult: 1.5` (the Gangster's Shank engine).
  - Spells: Spear Thrust (line 2, bleed), Shield Wall (DEF +2, MDEF +1), Javelin (range 5, root), Charge of the Steppe (tackle 4, push 2). Finisher `fin_amazon` "Run Through".
- LOOKS: MPFB creator looks (sprites.js RACE_CREATOR_LOOKS, `EW_CREATOR_LOOK_RACES`); weapons held by RACE_CREATOR_LOOK_DEFS `hold` / `hold2`
  (the Amazon's shield on the left forearm, `open: true`). Meshy T2 outfits baked with bake-outfit.py; Meshy fused skin into the bikini shells,
  so those shells are dropped (`DROP=`) and the bikinis are the pack's `mhw_punkduck_bikini02_*` tinted fur / bronze. Weapons = Meshy
  `world/props/meshy/weapons/greatsword.glb`, `amazon_spear.glb`, `amazon_shield.glb` (the PSX Melee pack has only modern tools).
- Both are first passes: numbers, names and looks are mondo's to change.
## THE HYDRA (2026-11-30, the Pit Hydra boss; Hyperbolea plan)
mondo picked concept 3 of four (the Pit Hydra: rust-red, iron collars, broken chains). The kit is a FIRST PASS, his to change.
- Race `hydra` (male only, sprite `hydra_px.png`), 1500 HP, bruiser, fire weak / poison resist, range 2 basic bite. Spells: Bite
  (hyBite), Venom Spit (hyVenom, poison 3), Coil Lash (hyCoil, pull 2), Thrash (hyThrash, all enemies within 1).
- THE HEADS (battle.js): starts with 3 heads (each 15 % of max HP), up to 7. The body's own turn is the first activation of the
  round (2 AP as usual). After it, every other living head takes its OWN turn: 1 AP, no walking (`headturn` greys MOVE), its id moved
  in `state._blitzTurnOrderIds` after the next unfinished unit, so heads interleave with the other side. State lives on the unit
  (`_hyHeads` [{hp,max,s}], `_hyStumps` [{s,seared}], `_hyActs`, `_hyActive`, `_hyHeadTurn`) and rides the normal state sync.
- A PHYSICAL hit cuts into the most-hurt head; past its HP the head falls and leaves an open stump. At the body's next turn start
  every open stump grows TWO heads (cap 7) unless the Hydra is Burning, which sears it. A FIRE hit sears every open stump at once.
  Water's douse takes the Burn off, so the stumps grow again. Magic that is not fire hurts the body but cuts no head.
- No heads and no open stumps left: the hit kills it. VFX `hyCut` / `hyGrow` / `hySear` go through V.fire('impact') (relayed).
- Probe: `playtest_hydra.js` (acts `cut`, `grow`, `sear`, `heads:N`, `strike:N`); `window._hyDebug` = init / turnStart / nextHead / hit.

## HYPERBOLEA'S BEASTS: THE RIDER, THE MAMMOTH, THE BEAST TAMER (2026-11-30, thread "Build Hyperbolea's beast units"; Hyperbolea plan thread 6; mondo picked concepts 1, 3, 5, 7; the KITS are Claude's first pass, waiting for his look)
Three new races in AVAILABLE_RACES (data.js + server.js), each with stats, class, affinity, profile, terrain, biome (`inner_earth`), family,
finisher (borrowed stagings), price, a passive and four tree rows. battle.js block "HYPERBOLEA'S BEASTS" (after VENUS + THE EMPEROR).
- THE RIDER ('both': the tribe's man and woman on a feathered raptor). Passive `rdMount` A MOUNT YOU CAN LOSE: the raptor's own HP is
  `unit.rdMount / rdMountMax` (55% of max HP, set at the first hit; the HUD chip RAPTOR n/m, hud.js). While it stands EVERY blow lands on it
  (`_rdMountTake`, applyDamageToUnit after the Abomination's line; the killing blow's overflow is lost, never the rider's). At 0,
  `_rdDismount`: `appearance.form = 'foot'` (sprites.js getRace3DModel → RIDER_FOOT_3D, the Meshy rigged rider on the shared library;
  three-renderer.js hashes the form into the structural serial so the body swaps at once), status `rdOnFoot` (kind 'state': no cleanse,
  steal or dispel; MOV -2, for the fight), the killer Marked 3 rounds, and the four rows swap slot for slot like THE RAT KING
  (`RIDER_FOOT_SWAP` through `_ratSwapKit`): Pounce → Bolas, Tail Sweep → Quick Step, Run Them Down → Avenge, Pack Roar → Last Stand.
  The on-foot rows are data.js `RIDER_FOOT_SPELLS`, outside RACE_ABILITIES (no pool, no borrow). All plain values: rides the state sync.
- THE MAMMOTH (one body, under male). Passive `mmThickWool`: 20% less physical damage (`_mmWoolMult`). 6,000 kg = colossal: no push
  moves it (getUnitPushDistance). ONE SQUARE for now; the four-square body (walks through small units, carries an ally) is its own engine
  job (no unit in the engine has more than one square). Rows: Tusk Toss (push 2), Stampede (dash 4), Trumpet (self 5x5, push 1, Feared),
  Ice Age Stomp (3x3, Slow).
- THE BEAST TAMER (female). Rows: Call the Lion (new summonDef key `lion`: three-renderer.js `_SUMMON_ANIMALS.lion` draws the animals'
  PSX lion, SUMMON_LOOK 🦁 mauls), the handler's Wolf Pack and Elephant (shared rows), Sic 'Em (`btSicEm: 6`: after the hit every summon
  of hers within 6 of the target leaps to a free square beside it and bites, `_btSicEm` from the after-cast hooks). Passive `btBeasts`:
  her summons bite 20% harder and take one more hit (`_btBeastJoin` in the summonUnit block).
Models: models-assets.md "HYPERBOLEA'S BEASTS' BONES".
- THE MESHY LOOKS (11-30, mondo: "give me the meshy looks as options too"): whole Meshy models (t2.5, a-pose, rigged by Meshy) from the same
  picked concepts, `Assets/characters/races/barbarian/{male,female}/Meshy_AI_barbarian_{m,f}_Running.glb`, `amazon/female/Meshy_AI_amazon_Running.glb`
  (+ KTX2 copies), in sprites.js RACE_MODELS_3D with the same held weapons. The creator look stays the default; the party builder's
  USE ORIGINAL MODEL now works for a race in EW_CREATOR_LOOK_RACES (it was a no-op there) and puts the Meshy model on that slot.

## THE TANGRAM (2026-12-02, thread "Plan the Tangram unit")
mondo: "Would like to make a tangram unit, similar to origami girl ... seven flat polygons, called tans, which are put together to form
shapes. Want his home to be inside the DUMB class room". His sizes, exact (the square is 1 x 1). Plan approved 12-02 (artifact
"Tangram Unit Plan"): no backstory ("some characters dont need a backstory, they are just cool and self explanatory"), painted wood,
one colour a piece, kit as planned, male only. Race 'tangram', class specialist, fire weak, home Classroom 7 (D.U.M.B. district R).
- THE LOOSE TANS (battle.js "THE TANGRAM"): `tgLoose` rows leave tans on squares (unit._tgLoose [{k, x, y, t}], plain values on the
  unit, so the guest has them from the sync). When his NEXT turn ends (_tgTurnEnd, on the blitz turn-end next to astralSpendActivation)
  every tan thrown on an earlier turn flies straight home; each enemy on its line (its own square + _ewLineTiles to him) takes 30
  physical, allies skipped. `tgUses` = the tans a move needs: out ones come home first (their hit lands right then). Incomplete
  (tgIncomplete: -1 DEF stage, +1 MOV) while any is out.
- THE SHAPES = statuses held to his next turn's end (unit._tgShapeAt = his turn count): tgSquare (Square One: +2 DEF stage,
  cleanse 3, the hit aimed at the ally right BEHIND him (his facing) lands on him: _tgGuardOf in applyDamageToUnit, before Chivalry),
  tgFish (Arrowfish: no push / pull, unitResistsDisplace), tgPinwheel (an enemy that ends a move next to him takes 30:
  _tgPinwheelStep after _magicianVanish), tgScattered + Invisible (Dissection: his body is gone, single-target moves cannot pick him).
- Kit (first pass): Tan Toss T1 (multiHit 45+45, range 4, SA + SB to the 2 squares past the target), Rocket T2 (chargeToTarget 95,
  range 5, the fins SB / Q / P onto squares round the target), Arrowfish T2 (dash 80 a body, range 4), Square One T3, Pinwheel T3
  (aoe self r1, 85, push 1), Dissection T4 (aoe r1 within 4, 110, all seven on the 3 x 3). Finisher SEVEN BOARDS OF SKILL
  (overlay 'sevenBoards', sig thousandCuts): VFX3D.fire('tgact', fx 'sevenboards') -> ThreeRenderer.tgAct cuts the VICTIM's own
  body (seven THE REAL BODIES doubles, each clipped to one tan's prism, square to the viewer's camera), bright cuts along the lines,
  the pieces fall flat and slide into the solved square, sink after ~4 s.
- Looks: 'tgact' fx 'home' (a streak in his side colour along a tan's line home), 'blade' (the pinwheel's cut). His rows play no
  stock burst (ogQuiet_fx): the tans are the effect. Kill switch window.EW_NO_TANGRAM_VFX.
- Probe: playtest_tangram.js (marks c / h / e: e600 = 600 ms after his turn ends, the tans fly home). Numbers wait the balance lab.

**THE CLIP'S OWN POSE BACK (2026-12-24, mondo: "he's just spinning around really fast when he should be idle").** three.js' mixer
writes a node only when the clip's value CHANGES. The Tangram's idle holds `ewTgBody` still, so the turn to the camera
(`premultiply` in `_tgTick`) piled up every frame. A tick that turns / moves / scales a node "on top of the clip" now opens with
`_tkBase(store, nodes)` and closes with `_tkKeep` (three-renderer.js, above `_tgTick`). Same fault, same fix: Saturn's moons, his
lift in the finisher and his hourglass (`_saStep`), the Hydra's lunging neck (`_hyTick`). Use the pair in any new body tick.

## THE BLACK GOO, A SHAPE-SHIFTER (2026-12-02, thread "Rework the Black Goo as a shape-shifter")
mondo approved the plan (https://claude.ai/artifact/MeRLfwmz3cR9JuphwCtN6n): the body pours into a shape for every cast; the model
side is models-assets.md "THE SHAPE KEYS". His calls the same evening: it walks on its legs and reshapes only to cast; the finisher
is "him stretching out over the whole board"; Eyes Go Black is CHANGED (not reworded: the Goo rides no hosts), and he picked Reel In.
- three-vfx-effects.js THE GOO'S SHAPES (`_gooStage`, off fire()'s windup / burst, relayed): `_GOO_PLAN` times its own rows by hand
  (Goo Shot spout, Corrosive Splash column -> spout, Ooze Trail spout + puddle, Icky Surprise puddle -> column, Splash ring, Toxic
  Nova column -> ring, Absorb maw gulps, Engulf wave -> puddle, Mitosis split, Reel In spout); any other spell it casts gets one by
  its kind (`_gooPlanFor`: drain maw, summon split, ground puddle, self-area ring, buff column, area column -> spout, else spout).
  Only a unit whose model has the keys answers.
- REEL IN (`sigReelIn`, replaces `sigEyesGoBlack`; T2, 50, 1 AP, cooldown 3, family blackoil): kind `pull`, range 3, pullDistance 2,
  Goo 2 rounds, no damage. Its tether is the new `goo` kind (three-renderer.js _TETHER_SPRITES, drawn on a canvas; battle.js
  _tetherKindForSpell: any blackoil row). The black-eyes look (`_afBlackEyes3D`) is gone. Family text: "it pours out of itself,
  drags the coated in, then engulfs them" (identity no longer "rides other bodies").
- THE FLOOD (finisher Assimilated): `_gooFlood` -> the caster's own body melts, floods (`flood` key, ~5 squares round), slides its
  middle (the eye) 80 % of the way to the victim, holds while the victim goes under (the old pools, tendrils and sinking double
  stay), drains home and stands. THE MANY (nine figures wearing the victim's face) are gone. The camera's last beat before the hit
  is a high god shot over the board. Codex: "The ooze spreads over every square on the board. When it pulls back, the victim is gone."
- Probe: `UNITS="black goo:male" SPELLS=raceGooShot,… EARLY=300,700 node playtest_kitfight.js` (the probe now aims `pull` rows).

## THE STAINED GLASS SAINT (2026-12-03, thread "Design the Stained Glass Saint"; mondo picked look C: "lets go ahead and go with the original C with the helmet")
Race `glass saint`, female only, label "Stained Glass Saint", divine, specialist, home the Vatican (a post in the Basilica's north aisle,
`docs/areas/afterlife/districts/B.js`, no lines). Weak sonic + earth, resists light. Plan doc: https://claude.ai/artifact/N4PwPoPUsVCcvMpQUjaccT.
THE RULE, CRACKS (battle.js "THE STAINED GLASS SAINT"): her spells with `gsCrack` crack her (up to 3, status gsCracked1-3: she takes
+10 % a crack) and every crack adds +15 % to what she deals; at her turn start the cracks WELD (the body's pieces fly back) and heal 4 % of
her max HP a crack. THE KIT (the kit is Claude's first pass, waiting for his look): T1 Shard Lance (line shot, Bleed) · T2 Rose Window (burst
round her, 1 crack) / Refraction (light line, Blind) · T3 Stained Shield (200 shield on an ally, 1 crack) / Kaleidoscope (Blind blast) ·
T4 The Shattered Saint (radius 3, 3 cracks). Finisher "Canonized". Every spell is a BREAKABLE BODIES act (three-renderer.js `_BK_RACES.glass`,
acts dart / burst / fan / shieldOut / kaleido / shatter / weld): her own glass pieces fly out and weld back; the wings and the halo are
pieces too. ~~Spell looks reuse existing keys (three-vfx-effects.js aliases).~~
- HER OWN LIGHT (2026-12-03, mondo: "wtf she doesnt even have spell fx?"): the borrowed looks are gone; three-vfx-effects.js `_gsStage`
  (beside the Hourglass's `_hgStage`, on fire()'s windup + burst, relayed) paints LIGHT THROUGH COLOURED GLASS from her own panes (cobalt,
  gold, white, black lead), canvases drawn once (`_gsDappleTex` the light a few panes throw on the floor, `_gsRoseTex`, `_gsMandalaTex`,
  `_gsArchTex` + `_gsArchLineTex`, `_gsBeamTex`), chips of glass (`ice-shard` sprite in her colours), white glints; every aim mark / hit ring
  in her side's colour (`_tgSideCol`: own cyan, enemy pink-orange). No models, no text, only floor cards, thin outlines, beams, particles.
  Shard Lance: a glint trail follows the feather, chips + coloured light splash at the hit. Rose Window: a gold shaft of light down on her
  throws a turning rose window over her 3 x 3, chips on every square next to her (more on an enemy's). Refraction: the sun comes down into her,
  she splits it into cobalt / gold / white beams down the line, each square takes the coloured light in turn, an enemy flashes white (the
  Blind). Stained Shield: the lancet window's outline stands where her panes stand (between ally and her), its coloured light lies over the
  ally. Kaleidoscope: two mirrored glass wheels turn against each other on the 3 x 3, spin up and flash. Shattered Saint: she lights up white
  through every crack, then glass + coloured light fly over the whole area (7 x 7 card), enemy squares ring, the glints come home on the weld.
  Her turn-start weld (`gsact` fx 'weld') draws glints home too (`_gsWeldFx`). Her rows play no stock burst (`gsQuiet_fx`). Footprints come
  from the windup's `tiles`. Off: `window.EW_NO_GLASS_SAINT_VFX`. Probe: `FX=1 SLOW=20 node playtest_glass_saint.js` (the page clock 20x slow).
  Also fixed: the Hourglass read `u.owner` (units carry `player`), so her enemy casts drew own-cyan rings.
## THE BALLOON DOG (2026-12-02, the Clown's Big Top; mondo picked "decoy that pops", red, marker face drawn on after)
- data.js `sigBalloonDog` (Big Top, Tier 2, 50 MP, cooldown 2): a `summonUnit` (`summonDef.key 'balloondog'`, move 4, nip 40, ONE hit).
  `summonDef.decoyTaunt { radius, duration }`: every enemy within 2 of where it lands is Provoked toward the SUMMON (`unit._tauntSummonId`
  = the turret id, since it walks; battle.js `getTauntDecoy` resolves it, doAttack binds the blade to it, ai.js scores a swing at it 900).
  `_clearSummonTaunts` ends the Provoked when the dog goes down or is dismissed. `summonDef.popBlast { radius, dmg, status }`: battle.js
  `_summonPop` as it goes down (damageTurretAt): every enemy in the 3x3 takes 110 physical and is Blinded 1 round. Any summon can carry
  either field. VFX `sigBalloonDog:pop` (flash, red rubber scraps, side ring) + `sigBalloonDog` aura (three-vfx-effects.js).
- The model: `Assets/world/animals/balloon_dog.glb` (Meshy, project files clown-balloon-dog/), cut at the knots into `bd_body > bd_head,
  bd_tail, bd_leg_fl/fr/bl/br`. three-renderer.js `_ANIMALS.balloondog` proc 'balloon' (`_bdTick`: float, trot, nip, squeaky wobble) and
  `procSlots` (a clipless animal answering play/has). THE MARKER FACE `_bdFace`/`_bdFaceDraw`: a canvas per dog on a thin curved sheet on
  each side of the snout, 'grin' / 'toothy' (the nip) / 'wince' (hit). Display only.

## THE HOURGLASS (2026-12-03, thread "Design the Hourglass unit")
mondo picked pitch 11 of the shape-shifting pitches ("make the hourglass fan servicey, like a girl with an hourglass body"), then 12-03: "maybe we
could use all 3? B is her base form, E is her future form, and D is her past form, similar to how the time cop works"; "kit okay as is and flip
clearing cooldowns is fine"; home THE DESERT. Plan doc https://claude.ai/artifact/Y2kTUbgVvcbXHf2KigXARz; sources project files hourglass-unit/.
- Race id `hourglass girl` (NOT `hourglass`: that word is the Keys' status + pickup in code). On screen "The Hourglass". Female only.
- THREE FORMS = the Time Cop's swap: a row's `hgForm` (present / past / future) -> battle.js UNIT_ANIM_OVERRIDES['hourglass girl'] ->
  sprites.js HOURGLASS_LOOKS (each form's 128 px Sprite AI sprite) -> RACE_MODELS_3D overrideForms (three Meshy image-to-3d bodies, Meshy's
  rig: `races/hourglass_girl/female/Meshy_AI_hourglass_<form>_Running.glb`, optimized copies in Assets/opt/). Present = sand siren (B, her
  base), past = desert girl (D), future = chrome future (E). A fresh life is the present form (map.js resetUnitPowerState drops `_hgTop`).
- THE SAND RUNS (passive hgSandRuns; battle.js "THE HOURGLASS"): `unit._hgTop` = grains on top (10 when unset). `hgGrains` runs grains
  down after the cast (_hgAfterCast); _hgCastRow bakes +5% damage a grain at the bottom (Last Grains: x(1 + 10% a grain still on top), then
  all spent). 0 on top = STATUS hgRunOut, every hg row but Flip greyed ("⌛ Run out: Flip", TargetQuery.spellBlockReason). Flip refills and
  clears `_spellCooldowns` (its own is stamped after, so it keeps its 4). Sandblast Blinds the first enemy on its line (_hgBlindFirst);
  Bottom Heavy's hgHeavy (+1 DEF stage) holds her against push/pull (unitResistsDisplace).
- Kit: T1 Sandblast (present) · T2 Pour (past) | Bottom Heavy (past) | Fast Forward (future) · T3 Flip (present) | Pinch the Waist (future)
  · T4 Last Grains (present). Finisher "Time's Up" (borrows the petrified set piece). Fire resist, water weak. Pour dropped the plan's sand
  heap on the square (no sand terrain in the game): it Roots 1 + Slows 2 instead.
- Post: the Sand Sea in Giza (docs/areas/desert/districts/G.js, `native('hourglass girl', …)`), EW_RACE_BIOMES desert + ancient.
- THE SAND IS OFF (12-04, mondo: "make the hourglass girl look the way she did before, adding the actual hourglass did not work, the
  cuts are all jagged"): sprites.js drops `hgGlass` from her three forms, so she wears her Meshy bodies as before PR #2890 (no glass cut
  out, no sand bulbs). The renderer code below stays asleep (runs only for a def with `hgGlass`; the values to bring it back are in the
  sprites.js comment). A cleaner try needs a real glass cut (Blender, along her waist, not a UV mask's pixel edge). Spell VFX + death
  never used it and stay.
- THE SAND (12-03, mondo: "make the sand actually fall and fill up and stuff" / "saturn uses an hourglass already"): three-renderer.js
  "THE HOURGLASS GIRL'S SAND" (`_hgTick`, from the unit loop for a def with `hgGlass`, sprites.js `HG_SAND` per form). THE GLASS: a 512 px
  mask over the model's own UVs (`races/hourglass_girl/female/hourglass_<form>_glass.png`, white = glass; baked by project files
  hourglass-unit/glassmask.py from the body: torso weights, height band, the texture's colour) splits her one mesh at load into the body
  without the glass + the glass triangles as a second skinned mesh on the same bones (the body's material, see-through, front side only,
  so its stencil keeps the team outline round her whole shape). The x-ray twin takes the body without the glass. Geometry only, no shader:
  WebGL and WebGPU the same. THE SAND = Saturn's kit (`_saGlassKit`: the 49 fills a bulb, stream, grains), not a copy: two bulbs at her
  waist on Spine02 (`neck` = waist in model metres, `top`/`bot` = [height, half width, half depth, forward]), sand colour a form (present
  gold, past deep gold, future blue). The level = `unit._hgTop` (state sync carries it, so the guest sees the same): a spell's grains run
  down over a moment (the whole glass in 5 s, on real time), Flip turns the sand over (0.9 s), Last Grains empties the top; a thin stream
  always falls while there is sand on top. Kept per model in a WeakMap (never userData: a clone would copy it). Proof: project files
  hourglass-unit/proof/ (probe `SHOW=1 node playtest_hourglass.js`: her three forms full / running / half / empty / turning, drawn by a
  close camera on her own render layer).
- HER SPELL VFX (12-03, mondo: "she doesnt even have spell fx?"): three-vfx-effects.js "THE HOURGLASS" (`_hgStage`, hooked in fire()'s
  windup + burst beside the Goo's, so online.js's relay draws them for the guest). Her rows map to `hgQuiet_fx` (no stock burst). The
  grains are the spell's form's sand (present gold 0xd09a38, past 0xc98a2e, future blue 0x3f9fe0); rings, the clock and aim marks
  are her side's colour (`_tgSideCol`, own cyan / other side pink-orange). Particles, rings and flat canvas cards only (no models).
  Sandblast: sand gathers in her palm, a jet down the line of 4 with a sand streak and a puff on each square. Pour: sand turns in
  the air over the victim, a column drops, a heap card grows round the rooted feet. Bottom Heavy: the sand runs down into her hips,
  the hit bursts sand off the victim + a thud ring at her feet. Fast Forward: she blows away toward the victim as blue sand, a blue
  streak where she went, the grains gather at the victim. Flip: sand spirals up round her, a ring turns over, sand rains back down.
  Pinch the Waist: a grain ring closes on the victim, then the grains hang still over a clock on the floor whose hand stops. Last
  Grains: every grain runs into her fists, one sand ball flies and bursts (heavy shake). Off: `window.EW_NO_HOURGLASS_VFX`. Her
  finisher Time's Up still borrows the 'petrified' look. Probe: playtest_hourglass.js (a copy of playtest_tangram.js; SPELLS=all
  TIMES=c1600; SHOW=1 = the sand close up; FX=1 SLOW=20 TIMES=c11000,c23000 = the effects alone, the page's clock 20x slow so the
  cloud's 1 fps shows them: the particle step is capped at 50 ms a frame, the effect clocks are not).

## THE TOPIARY (2026-12-03, thread "Build the Topiary unit")
The plan mondo approved 12-02 ("The Topiary: concepts and kit plan", https://claude.ai/artifact/1WPDASpXpyr72nPzTKyHhg) and his
picks: the hedge knight with its square base taken off is the rest form, the lion / swan / elephant as drawn, the wild hedge man is
Overgrown ("i didnt want you to change overgrown"), no pot anywhere, no gender (race 'topiary', its def under male). FIRST PASS
numbers for the balance lab (hp 1300, atk 150, def 150, spd 90, bruiser, grass, weak to fire, resists water).
- THE RULE, GROWING BACK (passive `tpGrowingBack`, battle.js "THE TOPIARY"): a turn it ends with no clip grows it a step
  (`unit._tpGrowth`, max 3, chips `tpGrow1..3`): each step takes 5 % off every hit (`_tpGrowMult` in applyDamageToUnit) and heals
  3 % of max HP at its turn start (`_tpTurnStart`). A row with `tpClip` spends it all at the cast (`_tpBeginCast` → `unit._tpSpend`):
  +10 % damage a step on that spell's hits (`_tpSpendMult`), cleared in `_tpAfterCast`. Overgrown spends it, then sets it to 3.
- THE SHAPES (`tpForm`): UNIT_ANIM_OVERRIDES.topiary.castSprite puts the shape on at the cast (sprites.js TOPIARY_LOOKS → the
  def's overrideForms, each shape its own rigged model), `_tpAfterCast` adds its status, `_tpTurnEnd` ends it when its NEXT turn ends
  (status off, roots gone, `_spriteOverride = null` → the knight). tpLion +1 ATK stage, jump +1 (getUnitJumpStat); tpSwan +2 MOV and
  Levitating (flight; `_tpSwanLev` marks ours), landing shoves each adjacent enemy 1 square for 40 (`_tpSwanShove`); tpElephant +2 DEF
  stage, -1 MOV, cannot be pushed (unitResistsDisplace); tpOvergrownForm blockMove + thorny roots on every free adjacent square
  (`state._deployedObjects` rows `tpRootWall`, 60 HP, the Woods' Meshy thornvine via _DEPLOY_3D_BUILDERS).
- THE KIT (data.js RACE_ABILITIES topiary; tree [[Clippings, Lion Clip], Swan Clip, Elephant Clip, Overgrown]): basic attack is named
  Hedge Slap; Clippings (T1, three-wide line 3), Lion Clip (T1, chargeToTarget 3, slot tpPounce), Swan Clip (T2, leap-teleport 4, slot
  tpGlide), Elephant Clip (T3, range 1 push 2, slot tpThrow), Overgrown (T4, self 3x3, Root 1 round).
- THE LOOKS (three-vfx-effects.js "THE TOPIARY"): `tpLeafBurst` on every shape swap (three-renderer.js `clipFx`, host + guest each off
  the synced look); fire('tpact') relayed: 'heap' = the death (map.js, after unit:died), 'bestinshow' = the finisher FINISHERS.topiary
  "Best in Show" (overlay `bestInShow`: the victim's own body double tinted into a hedge statue mid-scream, leaves off the shears, a
  drawn prize rosette pinned on). Leaves, petals, rosette are flat sprites; no modelled stand-ins. Kill switch window.EW_NO_TOPIARY_VFX.
- ITS SPELL VFX (12-03, mondo: "she doesnt even have spell fx?"; the five spells fell back to the stock nature look): three-vfx-effects.js
  "THE TOPIARY'S SPELLS" (`_tpStage`, hooked in fire()'s windup + burst next to `_hgStage`, relayed by online.js; the rows play no stock
  burst, `tpQuiet_fx`). Every windup = the shears' white snips round the body with a cut leaf dropping from each, the aim ring in the
  side colour. Clippings = leaves shiver loose toward the lane, then a spray of leaves + twigs fans down all nine squares and lies there
  (a litter card a square, small side-colour rings). Lion Clip = a leaf mane swirls round its head, leaves strew the leap, three leafy
  claw rakes (green core, side-colour glow) cross the victim. Swan Clip = leaves + white feathers lift like a wingbeat, drift down along
  the glide, a ring of leaves blows out from the landing with the shove ring. Elephant Clip = a thud of dust under it, the throw bursts
  leaves off the victim and tears a streak of leaves along the floor out to the square 2 back, a ring there. Overgrown = the ground
  cracks under it and the leaves run in, then thorny roots (painted floor cards) burst into all eight squares, brambles rise on the
  FREE ones only (never in front of a body). All painted cards + sprites, no models. Same kill switch. Probe `playtest_topiary_vfx.js`
  (`SLOW=20`: the cloud's 1 fps caps each step at 50 ms, so the effects need the slowed clock to be seen at their real moments).
- HOME: The Lawn, Looking-Glass Garden (Came A Lot district L, `docs/areas/camelot/districts/L.js`, square 1, 36, west hedge, looking
  over the board), baked into `site_prebuilt_camelot_ow_garden`.
- OPEN: balance numbers; the shapes' own spell-cast clips are the bake tool's (Pounce, Glide, Throw); mondo's look.
## THE NEON SIGN GIRL (2026-12-03, thread "Design the Neon Sign Girl"; mondo picked look 8A, approved the plan: "alright looks good, continue")
Plan (Claude Doc) "Neon Sign Girl: build and kit plan" https://claude.ai/artifact/TvcKS9UkcLrL5G3SD4BkrB; mock-ups + Meshy box in
project files `neon-sign-girl/`. Female only, race `'neon sign girl'`. Home: the Strip, outside the Casino (Disaster City E).
- THE BODY READS FROM EVERY SIDE: 8A is a flat outline, so her outline is drawn OFF A HIDDEN BODY (three-renderer.js THE NEON SIGN
  GIRL, `def.neon`): `ns_body` / `ns_head` / `ns_hair` draw depth + stencil only; four inverted-hull layers each (the team
  outline's material: wide glow, glow, pink tube, white core; body + hair unmasked so folds inside the outline show, the head
  stencil-masked so its face is its own tubes); `ns_tubes` (blue swimsuit, pink face / knees, dark cables) unlit; her team rim
  widened behind the pink tube, no depth. Layers are `_ew_neonTwin`, NOT `_ew_silhouette` (the walk and the cine gate hide
  those); they dim with the cloak (`_setEntrySpriteOpacity`) and hide with `cineSetUnitFade`. rig.neonMats rescale + dispose.
- THE TRAPS (found on the board): (1) she draws in the TRANSPARENT queue at renderOrder 60+ (`NS_RO`), after the ground: drawn
  first, her depth-only body let the ground skip her pixels and the black clear colour showed through. (2) three-post.js's style mask
  inks every `_ew_modelSkin` mesh black (THE BOLD UNIT LINE): her parts get `_ew_modelSkin = false`, `_ew_pixelTagged`, layer 7 off.
  (3) the hull widths are the mock's x1.5-2 (`NS_LAYERS`): the mock's widths vanish at board zoom, x2.5 blobs. (4) r186 numbers a new
  Mesh's morph keys: the sign copies the loaded mesh's `morphTargetDictionary`. (5) the sign's upright shapes take the camera's whole
  quaternion (a yaw-only turn reads skewed from the board's top-down camera).
- THE LIGHT: three-post.js gives her unit lamp her pink (0xff3fae, x1.6), steady (no timer), 0 while she is invisible.
- THE SIGN TUBE: `neon_sign_tube.glb` = one tube + its glow tube with shape keys (outline = her front outline, arrow, heart, open,
  closed). A row's `nsShape` (battle.js _nsBeginCast -> VFX3D.fire 'nsact', relayed) hides her body, stands the tube where she
  stands as her outline facing the camera, bends it into the shape where the shape goes (arrow flat down the lane, heart flat on
  the zone, OPEN / CLOSED over her, outline grown for Blowout `nsBig`), holds `nsMs`, bends back, lights her up again.
- KIT (first pass for the balance lab): basic attack = magic default (range 1; the plan's Zap reach 2 not yet: RACE_KITS row
  is a one-liner if mondo wants it). T1 Rebend (dash 4, 60 lightning a body), T2 Neon Heart (zoneHeal 3x3 within 3, 70 x 2
  rounds) | Flicker (invisible 1 + ATK +1), T3 OPEN (pull everyone within 3 in by 2, 60) | CLOSED (adjacent 80, push 2, Blind 1),
  T4 Blowout (within 2, 150, Blind 1, she is Silenced 1). Rule THE GLOW = passive nsTheGlow (`revealInvisibleWithin: 1`; the round-end
  sweep skips her while she is invisible). Weak water + sonic, resists lightning. Stats 820/230/92/58/98/118, vision 5.
- FINISHER Sign of the Times (`overlay: 'neonSign'`, the lastCall casino staging): a double of the victim (THE REAL BODIES) is drawn
  as a pink neon outline of itself, then goes dark (three-renderer.js SIGN OF THE TIMES).
- Build: `python3 -I bake-neon-girl.py charactercreation <out.glb> --box <box_1.glb> --sign <tube out.glb>` (models-assets.md).


### THE NEON SIGN GIRL'S OUTLINE, SEEN (2026-12-03, thread "Fix Neon Sign Girl's pink outline"; mondo: "im not seeing the pink outline for the neon sign girl")
- THE STAGE (party builder, forge, creator): EWCharViewer showed her raw GLB (a grey MPFB body, lit tubes). three-renderer.js charViewer
  now runs `_nsTag` + `_nsWear(m, def, 1 / UNIT_SPRITE_SIZE_RATIO, 1)` on the viewer-owned copies (the stage body is `h` tall, so the
  same metres); the hidden parts stamp stencil 1 (the stage has no team rim to do it) so her head's inner lines stay masked; the
  stage renderer asks for a stencil buffer; the stage style (ink) is skipped for her (no mask there).
- THE NEON TAKES NO INK (board + rooms, both renderers): the Entropy Style's ink read a depth break all over her see-through body
  (it writes depth so her layers are cut against it) and drew her solid black inside a thin pink rim. `_nsWear` lists her hidden
  parts (`window._ewNeonMask`, layer 10); three-post.js `_renderPixelMask` draws each one alone in the grass's no-ink colour
  (green 4/255 = "grass at any depth"), so her pixels take the grade alone: no bands, no line; the room shows through her.
  Old look, live: `window.EW_INK_ON_NEON = true`. SIGN OF THE TIMES' victim double is listed while it glows.
- The CDN was checked first: R2 matched main and the GLB + its opt copy keep the `ns_*` names (not a missing upload).
- Probe: playtest_neon.js `URLQ='?ew_gpu=webgl2'` (the node renderer, as on WebGPU) + `VARS='js;;js'` (a picture after each snippet).
  Real WebGPU loses its device in the cloud's headless Chromium, so the node renderer was proven on its WebGL 2 backend.
### THE NEON SIGN GIRL'S HITS (2026-12-03, thread "Give Neon's Rebend and Blowout their own effects"; mondo: "she doesnt even have spell fx?")
- Before: the tube bent into each shape (THE SIGN TUBE) but nothing happened where the light landed; Rebend + Blowout got only the stock
  lightning cage + scar (`_lzBurstMark`), OPEN / CLOSED nothing on the bodies. three-vfx-effects.js THE NEON SIGN GIRL'S HITS (`_nsStage`,
  on fire()'s windup + burst, relayed): Rebend = the lane buzzes on as a floor tube in her side colour (pink core), on the hit a bar of
  pink light (white core, blue floor line) is left down the lane, the head racing ahead, then it flickers out like a dying sign and drops
  glass glints · Blowout = a marquee of bulbs round the 5 x 5 (frame line in her side colour) that chase; on the hit every bulb at once,
  the floor flares pink, white + side rings run out, the bulbs pop their glass, and she smokes and sputters (burnt out) · THE SHORT
  (`_nsShort`) on every enemy Rebend / OPEN / CLOSED / Blowout hits: stuttering pink arcs on the body, sparks, a side-colour ring; found
  on the footprint's own squares. Her four lightning rows are in `_LZ_OWN` (no stock cage). Flat cards, glow sprites, sparks only.
  Off: `window.EW_NO_NEON_HIT_VFX`. Same PR: the Hourglass's side colour read `u.owner` (units carry `.player`): an enemy Hourglass
  showed cyan; fixed. Probe: playtest_neon.js.
## THE CLAYMATION KID + GIRL (2026-12-03, thread "Build the Claymation Kid unit"; mondo: "i want kid a and girl a, they can live in the north pole too. make sure the girl a model doesnt have a stand", and for the finisher "the last 2 with the head growing off their side")
- ONE RACE `claymation`, male = the Kid (1.2 m, knit hat, scarf), female = the Girl (a clay skater, white hat, braids, teal dress; the
  display stand cut off). Plan doc: https://claude.ai/artifact/LDzaJgFv8icj9xj79o8cbo. Anomaly bruiser, weak to fire, resists water.
  Stats first pass for the balance lab (RACE_BASE_STATS); families plasticine (his own), christmasspirit, dirtyfighting, stagepresence.
- SOFT CLAY (passive `ckSoftClay`; battle.js THE CLAYMATION KID): every hit with a source leaves a dent (fire: two; max 4) =
  `unit._ckDent` + status ckDent1-4 (dispelProof, the guest's look reads the status). -5 % dealt a dent (`_ckOutgoing`, next to the
  Saint's hook in applyDamageToUnit). Re-sculpt (`ckSmooth`, `ckPerDent` 0.06 in selfHealAmountFor) heals 6 % max HP a dent and clears
  2 debuffs; Squash (`ckSpend`) counts its dents at begin cast (`_ckSpendN`), +15 % a dent, then spends them (`_ckAfterCast`).
- THE KIT (RACE_ABILITIES `claymation`): Hammer Fist T1 (melee, -1 DEF), Stretch T2 (pull from 3), Squash T2 (round him, push 1),
  Re-sculpt T3, Ball Up T3 (a ricochet: the stock bounce, then `_ckBallHops` one more hop, he lands next to the last one hit through
  animateDisplacement + resolveTileArrival; ckBall until his next turn: area hits on him x0.7 in `_applyAoeDamage`), Claysaurus T4 (3x3
  within 3; then ckSaurus: +2 ATK stage, -1 MOV until his next turn).
- SAY CHEESE (FINISHERS `claymation`, sig `sayCheese`, battle.js finisher table + three-vfx-effects.js `sigSayCheese3D` / `_FIN_STAGE.sayCheese`):
  he smiles, the camera pushes in; the demon head (Meshy, jaws open) grows out of the LEFT side of his head (the `split` key) on ONES
  (`entry._ew_onesUntil` lets the mixer run smooth), gets bigger than his head, the victim's double is pulled into its mouth
  (`ThreeRenderer.ckMouth`), it snaps back on twos, the Animator's Hand smooths him. NO words on screen.
- THE LOOK (three-renderer.js THE CLAYMATION KID, `_ckTick`, off the statuses + VFX3D.fire('ckact'), both relayed): stepFps 12 steps
  the mixer; the shape keys are held between steps; every step BOILS (the Hips turn and swell a hair); the dents press in; the ball holds;
  the Claysaurus (bake-claysaurus.py) stands in his place at twice his height while ckSaurus is on (from the stomp's hit: `ckAct
  'saurus'`), its bones moved in code on his steps; the Animator's Hand (Meshy) comes down for Squash ('press'), Re-sculpt ('smooth')
  and his death ('death': he slumps into a lump and the thumb presses in). Cast shapes: three-vfx-effects.js THE CLAY SHAPES (`_CK_PLAN`,
  every other spell by its kind). Kill switches: `EW_NO_CLAYMATION`, `EW_NO_CLAY_BOIL`, `EW_NO_STOP_MOTION`.
- HOMES: Stage 1 inside Calamity Pictures' Film studio (Disaster City E, `b:P11-05-B1`; HQ_SPAWN_RULES people rows, home the Crew house);
  the North Pole village (HQ_NPC_PLACES: the Kid by the Workshop, the Girl skating the Frozen Lake).
- THEIR SPELL VFX (12-03, mondo: "she doesnt even have spell fx?"): three-vfx-effects.js "THE CLAYMATION KID + GIRL, THEIR SPELL VFX"
  (`_ckStage`, hooked in fire()'s windup + burst beside the Hourglass'; `_ckBolt` on the bolt; ckact 'bounce' flies the clay ball; all
  relayed). The six rows map to `ckQuiet_fx` (no stock burst). Made of their own clay colours (`_CK_PAL`: Kid blue / red / cream, Girl
  teal / orange / white), stepped ON TWOS (83 ms, a boil on every step); rings + aim marks in the side colour (`_tgSideCol`). Flat
  canvas cards + sprites only: clay chunks (`_ckChunks`: thrown, land, squash flat, sit, fade), splats that stamp down in three steps
  (`_ckStamp`, a thumbprint pressed in), the coil, the raptor print, the striped ball. Hammer Fist: splat + chunks under the victim.
  Stretch: a clay snake coils and tightens round the victim, the reel-in smears clay toward him. Squash: a flat clay wave spreads out
  from under him in steps, chunks at all sides, a ring on each body beside him. Re-sculpt: shavings peel off on the windup and roll
  back in, two smoothing swipes, a glint. Ball Up: he flies as a striped clay ball (each hop, its position on twos), a splat on every
  landing (once a square). Claysaurus: a big splat with the raptor's footprint pressed in, small splats on the 3x3, chunks. Say Cheese
  keeps its own set piece. Off: `window.EW_NO_CLAY_VFX`. Probe: `FX=1 SLOW=20 TIMES=c13000,c22000 [GENDER=female] node playtest_clayfx.js`
  (a copy of playtest_hourglass.js; the looks alone, the page's clock 20x slow).


## THE SHAPE-SHIFTER POLISH PASS (2026-12-03, thread "Polish the new shape-shifter units")
Every spell, finisher and death of the Topiary, Black Goo, Stained Glass Saint, Tangram, Claymation Kid, Neon Sign Girl, Clown (Balloon Dog)
and the Hourglass (finisher + death; her spell looks are another thread's) watched on a real board (`playtest_spellpolish.js`, now with
`ACTS=OWN`, `FIN=1`, `DIE=1`, `ACTWATCH=n` = the breakable pieces' spread each 0.7 s, `AFTEREVAL`, and an empty-square retry for blinks /
summons). Fixed:
- THE STAINED GLASS SAINT'S PANES NEVER CAME HOME: three-renderer.js `_bkTick` refreshed the bones' worlds through the MESH'S parent only;
  on her Meshy file the skeleton hangs beside the mesh, so it read last frame's WRITTEN worlds and every act's push piled onto the last
  (Rose Window / Kaleidoscope left her body scattered 1-3 squares round her, only the wings on her square; spread 233 units and staying).
  Now the bones' own top (`B.boneTop`, found once) is refreshed too. Spread after every act: back to 12 (the stand).
- THE TOPIARY'S DEATH: it fell over like a body; now it slumps down into its heap of clippings in 0.7 s (`tw.tpCrumble`, the group's y
  scale only: the Minimize ease resets a changed x), the heap lies, then fades (kill switch `EW_NO_TOPIARY_CRUMBLE`).
Seen and fine: the Goo's flood finisher covers the board (the shapes run on the game clock: a slow cloud browser at 2-3 fps shows them
4x late, not stuck); the Claymation thumbprint death; the Tangram's tans falling; the Saint's glass pile; Canonized; Best in Show.
Dev read added: `ThreeRenderer.hq.dev.unitEntry(uid)`.
THE HOURGLASS + NEON DEATHS (same day, second PR): both used to fall over like a body.
- Hourglass (her plan: "cracks, sand heap"): map.js `defeatUnit` fires `VFX3D.fire('deathlook', 'hgDeath', {fx: her form, tx, ty, owner})`
  (relayed). three-vfx-effects.js `_deathLookFx`: crack lines drawn on a sprite over her (`_hgCrackTex`, 0-0.9 s), a burst of glints and a
  side-colour ring at 0.62 s, her sand pours down into a heap card in her form's sand colour (`_HG_SANDC`), lies, then goes (3.7 s).
  three-renderer.js: she slumps down into it (`tpCrumble` with `crAt` 640 / `crMs` 550, the Topiary's slump on a delay).
- Neon Sign Girl: `fire('deathlook', 'nsDeath')` = sparks (white + pink) at each dropout and a wisp of smoke at 1.1 s; three-renderer.js
  `tw.nsSputter` blinks her whole group on and off at the cut times 0/160/330/520/640/820/1000 ms, then she stays dark (no fall).
Kill switch for both body moves: `EW_NO_GLASS_NEON_DEATH`. Probe: `FX=deathlook:hgDeath`. No modelled props: flat sprites and the unit's own body.

## STRIKE MODE DELETED (2026-12-05, mondo: "delete it")
The real-time deathmatch (first to N kills, over-the-shoulder shooter camera) had been out of the game for months (no
MULTIPLAYER_MODES row) but its code stayed. Gone now: battle.js ShooterControls + StrikeEngine (~2,900 lines), state.js
`_isStrikeRT` / `_isShooterMode`, every `_isStrikeRT()` / `_shooterCamOwns()` gate (battle.js, map.js, ui.js), the gamepad hand-off
`_shooterPadFrame`, three-renderer.js's real-time unit driver (`_rt*`, `ThreeRenderer.strikeRT`), the shoulder rig's boom collision
in three-camera.js (`cam._tpsCollide`: the dolly-in at walls), and the `.strike-*` HUD CSS. The probes' clip call is now
`ThreeRenderer.playUnitAnim(uid, slots)`. NOT touched: Entropy Strikes, the field strike that starts a fight, `_strikeTweens`
(the basic attack lunge), the sniper POV first-person eye (`cam._fpEye`), `hubFreeRoam`. Older notes that name Strike Mode are history.

## THE ONE AIM (2026-12-24, mondo: "the preview shows me walking over to the reptilian and attacking him, but the attack arrow preview still shows me striking the superhero ... i had to press on reptilian like 3 times for it to confirm")

What is aimed at has ONE answer, read by every arrow, badge, green !, HP-bar forecast, lit plate, CONFIRM and the cast itself.
- **The cause (Horn Toss, any `throwAnyDirection` toss).** Its victim is held in `state._spellPick1`, and the forecast, the walk
  finder and doSpell all read the HELD body whatever row was pressed. A row for another unit moved the ✓ and the walk only, and
  its confirm walked, then cast at the old body ("out of range"): the step was spent and nothing happened.
- **Naming a unit holds it** (battle.js `_tossHold`, from `selectTargetFromMenu(x, y, z, { row: true })` = a list row or a click on a
  body; `_tossBoardPick` = the board, host and guest). Aimed straight back at once; a tile beside the body re-aims the throw; the
  next press throws. A held body a step away walks first (`_moveThenCast` carries the hold over the step). Two presses, always.
- **A row or hover that only ASKS about another unit** runs in `_tossFresh` (reads as if nothing were held; synchronous).
- **One painter for a hovered target** (`_aimHoverPaint` / `_aimHoverBack`, `window._ewAimHover`; attacks too): it paints all a pick
  would, names itself in `window._ewHoverAim`, and leaving puts the ✓ pick back whole. `window._ewAimNow()` = the hovered target,
  else the pick: read THAT in anything new that shows the aim, never `state.pendingTarget` alone.
- **The ✓ pick outlives a board hover** (`_standingPick`): it used to be dropped, CONFIRM with it.
- **The still click** (three-renderer.js `_stillPick`): a board pick swings the camera, so a second click with the mouse at rest
  (4 px) confirms that pick instead of whatever slid under it.
- **Allies a walk away** (heal, buff, shield) preview their walk and take the board click like enemies do (`_approachAimOk`).
Checked by comparing, over 1,068 spells + the basic attack, what is drawn for "pick A, then hover / pick B" with a clean pick of B,
and "hover left" with a clean pick of A. Known non-matches: casts that go on an empty tile (a body is no target on the board).

## THE BODY IS THE CLICK (2026-12-08, mondo: "my mouse is on the vampire (bats). Yet it's showing the tile behind/beneath him")

What a pointer names on the board, one rule for the hover and the click, every unit and every form.

**What was wrong (measured with `playtest_pick.js`, never guessed):**
1. **The hover and the click followed two rules.** A click on a body has always named that body's square (three-renderer `_screenClick`).
   The hover did so only with a unit-aimed verb armed; with no verb, or Move, a body lit the square the ray met on the ground BEHIND it,
   and a flyer over open air lit nothing.
2. **The pick pillar.** Every model carried an unseen cylinder of a GUESSED height (`_ew_pickPillar`, 0.26 squares wide, sprite size x
   heightRatio). It answered where nothing was drawn (over a short body's head, under a flyer) and took the pointer from the body
   standing behind it. A swarm (the Vampire's bats) had no pillar at all: between two bats the pointer named the ground.
3. **The HUD over the board.** The score strip (912 px wide), the match line and the combat log's whole 340 px box (mostly empty air)
   took every hover and click; the canvas hears nothing under an element that takes the pointer.

**The rule now:**
- `ThreeCamera.screenToUnit` asks twice along the same ray. (1) WHAT IS DRAWN: the nearest drawn triangle of any body (a rig in its
  live pose, a sprite's opaque texels); the pillar, the shadow's stand-in and undrawn materials never answer. (2) THE HULL, only when
  no drawn triangle was met: an ellipsoid fitted to what the unit draws right now (bones as they stand + a tenth of the height for the
  flesh, loose pieces by their own boxes, every bat of a swarm), never thinner than 0.2 of a square, never wider than 0.8. Fitted on
  demand, kept 150 ms on the group (`_ew_hull`). Body nodes = under the child flagged `_ew_facingSprite` (the model's wrap, the sprite
  card) or `_ew_batSwarm`; rings, plates and marks beside them are not the body. A NEW KIND OF BODY that hangs straight off the unit
  group must wear one of those flags, or its hull is fitted to the whole group.
- A body whose model is still streaming answers by its pillar's box, as before. Decoys (their meshes do not raycast) answer by the hull.
- three-renderer `_resolveHoverAt`: in a fight the hover lights the square of the body under the pointer in EVERY mode
  (`_boardPickBody`, the click's own function). `window._ewHoverBodyId` stays the armed unit verbs' own.
- battle.js `_ewPickSkipsUnitId`: Move / Jump / Climb / Build look past the ACTING unit's own body too (it can never be the answer,
  and at 1.4x it hid the squares behind it).
- hud.js / styles-hud.css: `.ew-scoreboard` and `.ew-matchmeta` let the pointer through (the weather chip, the zodiac's hover line and
  the menu button keep it); `.ew-clog` takes it only on a written line, the NEW button and its title bar. The Entropy gauge's hover
  title on the score strip is no longer reachable (the strip is not a control).
- NOT changed: the Horologe's bays (command list, actor plate, the text box) are framed panels and still take the pointer.

**The probe:** `RACES=vampire,tangram,kraken RACES1=jellyfish,... TAG=a node playtest_pick.js` (needs `npm start`). For each body:
the pixels that change when that body alone is hidden (clock frozen, its shadow off) = what is drawn; at each, what
`ThreeRenderer.pickAtScreen` names (green / red on `shots/pick/<TAG>_<n>_<race>.png`). `HULL=1` paints every point of its box that names
it (blue); `HOVER=1` puts the real mouse on its middle and prints the lit square (`ThreeRenderer.hoverTile()`); `WHAT=1` lists what the
ray meets at a miss. It also prints THE DEAD ZONES: every page element over the board that takes the pointer, by area. A unit that
animates on its own clock (the Tangram) reads as noise in its neighbours' rows ("other"). Bat form in a probe: lift the Vampire's `z`
over its floor and `ThreeRenderer.invalidateUnits()`.

## THE FAIR MATCHUPS, STEP 1: THE TYPE PAYS +1 (2026-12-20, mondo)
mondo: "too many battles are determined by the 6 types from the type chart and ap refund". The 11-08 labs (8,418 matches): a big type
edge won 64%, a big deficit 36%; the type chart was ~78% of every press source. Plan doc (options, the element ring, the 114
element-type units): https://claude.ai/artifact/FiZBMgZW8ft9y2wHAtGwGn. His answers: elements become a unit type (step 2, the 114
units with a clear main element, a 12-element ring: lightning > water > fire > ice > wind > poison > metal > nature > blood > psychic >
sonic > earth > lightning, resist own + prey, hand rows win); KEEP the mirrored type resist; no hidden PvP picks; the light/shadow
affinity rows go.
- STEP 1 (built): battle.js `PRESS_TYPE_AP = 1`. `_pressHitInfo` adds a hit's worth (type 1, element weak / combo / crit 2 each), the
  press = min(2, worth) − resistances; a type-only hit is PRESS_OUTCOME.HALF (+1, the hollow !). Worth past +2 vents 8 Entropy a point
  (`_pressBestExtraAp`, result.extraAp; was 16 per extra source). The AP tally hands each source its own worth (type +1, element +1 of
  its 2, the rest to the gauge). ai.js `pressEV` prices the same worth. Tutorial THE PRESS copy says +{{TYPE_AP}} / +{{PRESS_AP}};
  its press goal takes 'half'.
- NOTE: +1 AP still buys one more 1-AP strike after a damaging action (spendAllAP leaves 0, +1 = 1); what it takes away is the move
  before that strike. The lab measures whether that is enough; the fallback is D (gentler 1.30 / 0.75) in the plan doc.
- STEP 1 LAB (12-21): 382 matches vs 387 before. A big type edge won 69.6% (was 63.4%, inside noise); AP refunded a match 34.1 -> 22.6
  but presses a match 18.2 -> 18.1. The refund was not the lever; the 1.30 / 0.75 damage swing is.

## THE FAIR MATCHUPS, STEP 1b: THE SOFTER CHART, x1.2 / x0.8 (2026-12-21, mondo: "those numbers are ugly, just do 1.2 and 0.8")
- data.js `TYPE_WEAK_MULT = 1.2`, `TYPE_RESIST_MULT = 0.8` (was 1.30 / 0.75) next to STAB_MULTIPLIER. Every reader takes them from
  there: state.js getTypeDamageMultiplier, the tutorial (TUTORIAL_MECHANICS.types.mults, the copy shows 1.2 / 0.8 not 1.20), the
  bane's forced 'super' callout (battle.js), the party builder's type ring tips. The element share (ELEMENT_AFFINITY_MULT 1.25 / 0.75)
  is NOT changed. The +1 type press (step 1) stays.
- STEP 1b LAB (12-21): 382 matches (4v4 + 5v5 mixed): a big type edge won 60.9% (before 63.4%, step 1 69.6%): a little better, inside noise.

## THE FAIR MATCHUPS, STEP 2: THE ELEMENT TYPES (2026-12-21, mondo: "hurry")
- data.js `RACE_ELEMENT_TYPE` (114 races: the clear main element = 2+ damage spells of it; a tie = the first listed, his pick:
  bigfoot earth, werewolf nature, cyborg fire, nephilim blood, superhero fire, dinosaur nature, dragon fire, gnome metal,
  sorcerer ice). `ELEMENT_RING` (each beats the next, earth > lightning). `getRaceElementAffinity` = the hand row, else the ring:
  weak to the element before ours, resist ours + the one after (`elementRingAffinity`). Every reader already went through
  unitElementAffinity, so the hit, the forecast, the press, the green !, the AI and the element box all follow;
  `raceElementAffinityRow` feeds the inspect card's affinity rows (ui.js _elemAffinityRows).
- ELEMENT STAB: `unitElementStab(unit, el)` = ELEMENT_STAB_MULT 1.25 on the ELEMENT SHARE only (elemSplitFactor's 4th arg) in
  battle.js _hitDamageMath, ui.js's preview, ai.js estDamage.
- The chip: `ElemTypeChip` (element icon + name, ELEMENT_TYPE_COLORS) beside the type badges in the party builder (ident, stage
  card, locker name bar) and the battle panel (hud.js hrlg-typerow). Races without a row show none (he picks theirs later).
- Not done yet: the Data Panel race editor field for the element type (edit RACE_ELEMENT_TYPE in data.js for now).
- THE ELEMENT BADGE (12-21, mondo: "the elements need type badges just like the original 6, in all of the places the type badges show
  up"): the element type is one more solid pill after the type badges, the same look (hud.js ElemTypeChip = typeBadgeStyle;
  ui.js _elemTypeBadgeHtml; data.js elementBadgeColor = the spell element badge colours). Where: the battle panel (hrlg-typerow + the
  deck badges), the quick card (hrlg-qtypes / qp-types), the unit card (DeckUnitCard), the 3D nameplates (three-renderer tp-types,
  both builders), the roster lists (renderTypeBadges with the race), the codex dossier, the party builder. A new type-badge row adds it.
- TWO TYPES MAX (12-21, mondo: "units are not supposed to have 3 types. 2 max. that rule wasnt supposed to change"): the element
  type counts as a type. `raceElementType` returns null for a race with two types, so 48 of the 114 rows sleep (table kept until his
  call on them: drop the element, element replaces the 2nd type, or per unit); 66 single-type units have an element type.
- THE TWO-TYPES PASS (12-22, mondo: "just do whatever makes the most sense ... do a pass of all units like this"): 47 two-type units
  now have ONE type + their element (data.js RACE_PROFILES types edited, each row notes what it was); Superhero keeps human / alien.
  Rule + the whole list: docs/notes/two-types-pass-20261222.md. 113 units have an element type; no unit has more than 2.

## THE MUSIC PRODUCER ON REAL HANDS (2026-12-22, mondo: "its a meshy body so the hands/fingers arent rigged and he holds the board in his hand but its clipping")
His default body is now an MPFB creator look (sprites.js RACE_CREATOR_LOOKS['music producer'], in EW_CREATOR_LOOK_RACES): his own head (character-creator.md "THE
SCULPTED LIKENESS"), black tee, black jeans, black shoes. The Meshy body stays as the "original model" pick. The pad is catalogue row `wp_beat_pad`, held by THE CARRY.
THE CARRY (three-renderer.js `_carryPose` / `_carryTick`): a flat thing LIES on the forearm and the open palm, its far edge in the fingers. A hold with
`carry: { up, fore, tip, curl, grip, gap }` sets that arm once from the bind pose and puts it back after every clip, so the pad never swings through the body; the other arm,
the chest and the legs keep the clip. Use it for any tray, tablet, book or board. Off: `window.EW_NO_CARRY`. On the board and in DOOR HQ it runs from the unit's record (`entry._ew_carry`, kept with
the kept rig).
FOUND, NOT CHANGED: the board's and DOOR HQ's frame loops ask for `entry.appearanceRig`, which nothing ever sets there, so the creator rig's per-frame pass (skirt against the legs, head size,
arm clearance) runs in the creator, the party builder and the team room only.
THE GLOW WEARS THE FACE TOO (same day): on the board and in DOOR HQ a unit's glow (its picture again at 0.3) kept the stock MakeHuman face after a look put another on, so a beard or a
painted face was washed out with bare skin. `setLook`'s `wear` now changes the glow's picture with the skin's. It holds for every creator unit.

## NO GUNS ON BLADE UNITS (2026-12-23, mondo: "why does the amazon have access to the double pump and other gun spells? that is retarded")
The Gun Training family (`weaponstraining`: Double Pump, Crossfire, Dead Eye, Incendiary Rounds, Extended Clips, Scatter Shot)
had been put in the RACE_FAMILIES pool of four sword/spear units. Swapped in data.js RACE_FAMILIES: Amazon -> Hunting Skills,
Barbarian -> Athleticism, Gladiator -> Athleticism, Shogun -> Martial Arts. Gun Training stays only on units that carry guns
(Cowboy, Gangster, General, Marksman, Spy, Police Officer, Sheriff). Rule: a race gets a weapon family only for the weapon it holds.

## FINISH ONE PVP MATCH (2026-12-29, performance plan job 05)
- **A draw is a decided match.** A draw is `winner: 0`, which is falsy: every test on `winner` alone read a drawn match as still running (the room never ended, both rematch votes were dropped, leaving the result
  screen was a forfeit). Online code asks `window._ewDecided(state)` (online.js) and the server `matchDecided(data)`; never test `state.winner` alone there. Ranked points still move only for winner 1 or 2.
- The result screen says DRAW for a draw; NO CONTEST is only for a match voided because nobody fought.
- **Nobody left.** In a mode without respawns (Clash, Gauntlet) one blow can take the last unit of both sides: `_nobodyLeft` (battle.js `checkWin` / `checkWinConditionOnly`) makes it a draw, the rule Free-For-All had.
- **After the last blow** the host takes no more orders and no forfeit for that match (`_executeRemoteAction`); a forfeit that crossed the last blow on the wire used to overwrite the winner.
- **Keys nobody found.** Each snapshot carried every Key's square with `visibleTo {2: false}` beside it. `_guestKeyFilter` (online.js, inside `_guestTrapFilter`) sends square -999 for a Key the guest has not found, and
  empties the host's own `scannedByPlayer` / `foundByPlayer`. A new hidden thing on the board gets its mask there.
- **Each seat's own camera.** The host's hand zoom, drag and hover flags rode every snapshot and replaced the guest's. They are in the `_serializeState` skip list AND `_guestUIKeys`; a new camera or pointer field on `state` goes in both.
- **The lamp guard** (three-renderer.js) never reloads the page while a room is open: it closed the match for both players.
- Probe: `node playtest_match.js` = squad desk, room, READY, fight with opposite action cameras and fog, an interruption, result, rematch, a draw, rematch. `MODE=tdm|arena SECS= DROP=guest|host|reload|hostreload|none DRAW=1`. It prints
  lost / refused / late orders, the same beat twice, beats that never came, squares of unseen enemies in a packet, and picture gaps apart from order times. Known harmless LEAK lines: `spawnZones`, painted / timed / burning ground,
  log words about the guest's own unit, and `camera-events srcX` (whoever hits a seen unit shows where the blow came from).

## PROTECT THE TURN (2026-12-28, performance plan job 04)
- **The CPU's timers.** `maybeTriggerComputerTurn` arms a 3 s DECISION timer: it covers thinking only. Every CPU action calls `finishComputerActionAfter(ms)` (never `setTimeout(finishComputerAction)`): that drops the
  decision timer, ends the action at its own length and arms a recovery 4 s later that takes no AP. A ticket {seq, gen, unitId} makes old callbacks do nothing. Counters: `state._aiSafetyFires`, `state._aiRecoveries`.
- **After a step.** `_afterStep(unit, ms, next, stop)` for anything that follows a walk or jump in one order: it waits for the walk tween, then checks the unit still lives and still has the turn.
- **Online, one order at a time.** An attack pays AP at the impact, so the host holds the guest unit's order (`_remoteBusy`) until `spendAP` / `spendAllAP` ran for it (`_ewApSpends`), and refuses others (relay `act-refused`).
  A new engine action the guest can send that pays late must return its length in ms and go through `_runRemoteOrder`. TRAP: while a remote order runs the guest's seat is set to LOCAL, so `_isOnline()` reads false on the
  host; test `state._remoteAction` first.
- Probe: `node playtest_turn.js cpu | walk | online` (`CASES=01` picks cases).

## THE VIEW OWNER (2026-12-29, performance plan job 06, the tactical camera)
mondo OK'd the plan ("Build it as planned"; plan + pictures: https://claude.ai/artifact/S9JsCwzYxFQmKFBXgcSkbP). The view a player sets by hand (place, height, heading, pitch, zoom) has ONE
home, `camera._ownView`, and one thing at a time may borrow it. Each viewer's own, nothing relayed. Kill switch: `window.EW_NO_VIEW_OWNER = true` (live; the camera from before).
- **The loan** (battle.js `camera` "THE VIEW OWNER"): `_takeView(unit)` writes the view down when a pick, a tile pick (`_viewLend`) or the end-of-round tour takes the lens. A borrowing `moveTo` says `_menuShot` or `_borrow`;
  any other move ends the loan. A NEW automatic camera move must do one of the two. A borrower never starts while a hand is on the camera and is never replayed later.
- **BACK** (`_ewMenuCamHome`, `_ownViewReturn`, `softResetToUnit`, the settle) lands on the exact view. A second Escape at the root menu moves nothing (`_tpsTurnShot`). After an action the place comes back too while the unit stands where it stood and that view shows it; else the unit.
- **A pick keeps the heading** (`_viewPickPose`): the close two-shot on the player's own yaw. It looks further down first, then turns, only as far as a wall, a body or the two standing in one column needs (`VIEW_PICK_*`).
  At most 1.35 x closer than his zoom (or the turn's zoom if he plays further out).
- **Only a click, a confirm or the strike turns the unit.** A list step, a hover, Tab and a list's first row pass `{ browse: true }` (they used to call doFaceUnit, which moved the unit's back for back hits).
- **The hand's zoom sticks in AND out** (`camera._handZoom`, `handZoom()`, `handZoomBase()`; state.js wheel / pinch / triggers). `isUserZoomEngaged` used to count only a zoom 5 % closer than the default, so a zoom out was gone at the
  next turn. A wheel notch inside a two-shot moves the shot and his own zoom by the same share. The overview button and the C presets let it go.
- **A turn start** (`_turnKeepView`; the guest's follow asks `_ewTurnKeep`): the camera stays when the unit is on screen, clear of the command menu and not behind a wall; else THE TURN OPENS ON ITS UNIT as before. A click on a unit still goes to it.
- **The round's end** (`eorFocusCamera`, `showEndOfRoundOverview`): a beat already on screen moves nothing, so units side by side share one move, and an offline beat with no travel waits 180 ms, not 650 (`_eorLead`). Online the waits
  stay, the other seat may have to travel. Burning / poisoned units tick in the rules' own order: never sort them for the camera (a stacked or growing tick can kill, and who falls first can decide a match). The shot focus was relayed twice (its inner dive too): once now (`_inner`).
- **One thing kept on purpose:** a turn's or a return's travel to a unit still finishes under a wheel or an orbit (THE GLIDE SURVIVES THE HAND, 11-09: stopping it left the camera halfway). A pick's glide does stop.
- Probe: `playtest_viewowner.js` (`CASES=more` = wheel / orbit in a shot, Move, a spell, an attack, a round end); `playtest_match.js` prints OWN VIEW per seat.

## ONE ATTACK, START TO FINISH (2026-12-29, performance plan job 07)
Ki Wave (down a slope, against a wall) and Double Pump, timed part by part on the page's clock with `playtest_attack.js`. Looks and timing only: no damage, cost or rule changed.
- **One beam** (three-vfx-effects.js `_oneBeamSig`, `_F4_LINES`). Ki Wave and Entropic Beam were drawn twice: the beam kit on the real squares, and the painted line (`_PZ_SIGS.f4*`) at full range and one height,
  so it went through the wall. Ki Wave's painted line is now the body, on the kit's two ends (slope included, up to the wall's face); the kit keeps the clash, the ring and the splash, in the same colour (its look since 12-29: spells-vfx.md "KI WAVE, THE ANIME BLAST"). Entropic Beam keeps the kit's violet body and drops its line, which washed out to white (`kitBody`). Last Light, Blue Wave and Bone Lance's
  line end where the cast ends too. An EMPTY `hitTiles` array means the line is shut at once: the beam reaches the first square's face, never the full range (no array at all = the old rebuild from `range`). Freeze Breath had copied
  Ki Wave's beam row and wore the gold wave; it has its own row. Kill switch: `window.EW_NO_ONE_BEAM = true`.
- **The hit on the beam.** battle.js passes `arriveMs` (launch to damage) with the line cast; any kit beam now leaves so that its front is at the aimed body when the damage lands. Ki Wave's kit beam used to start after the damage.
- **One hit, one recoil** (battle.js `_realFlashUnit_impl`, `state.hitFlashSeq`; three-renderer.js `_hitSeqSeen`, `_recoilHeld`). A flash lasts 420 ms and Double Pump's second hit lands at 340, so it moved nobody, and the first hit's timer
  ended the second's flash. Each hit has a number: the body answers when it moves, and only the newest hit's timer ends the flash. A guard break, a fall, a block or a death is never cut short by a small second hit. Online the flash is its own relay (`unit-flash`, fog-gated;
  the guest replays it without touching its unit card) and the hit sends the board at once: both used to wait for the next snapshot, so the guest's body often never moved and its HP fell up to a second after the number.
  Kill switch: `window.EW_NO_HIT_SEQ = true`.
- **One sound a blow** (online.js `_orderSfx`). The guest played a swing or a HIT sound at its own order, then the host's relayed ones. The order now answers with the button's sound, and the caster no longer casts once at the order and again with the spell. The AP tally's ticks play on each screen by themselves (`ownSeat`), not relayed as well. The host's own menu clicks are no longer relayed, and a
  hit that brings its victim's card up makes no menu click (`focusUnitPanel`). Kill switch for the first two: `window.EW_NET_OLD_SFX = true`.
- **Stale callbacks.** A later hit and a line's damage do nothing once the match is over or the body has left it; no second shell flies at a body already falling.
- Probe: `node playtest_attack.js` (`CASES=ki,pump,killki,fastki,fastpump,death,leaveki`, any spell id, `ki:EW_NO_ONE_BEAM` = the old way in the same match; `LIVE=1` keeps the match open; `SEATS=2` online; `CLOCK=1` + `pics_ki` = pictures).
