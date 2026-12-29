# Notes: story-party-progression

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Tutorial, party, bag, levels/XP, intake, debrief, capture.
Append new notes for this system at the end of this file.

## THE TUTORIAL — ORIENTATION, DAY 1 (HQ plan 4.3) — shipped 2026-09-13
Main menu → **Tutorial** (`_goToTutorial`, index.html `.mm-btn-tutorial`)
→ `#tutorialPage` THE SHELF (map.js `_renderTutorialPage`): the ORIENTATION
TAPE, three CORE tapes (1 FIRST STEPS · 2 THE PRESS · 3 THE THREE WAYS OUT)
and six OPTIONAL ones (high ground · fog · facing/overwatch · abilities/MP ·
items · the HUD tour), each stamped FILED off `profile.door.tutorial`
(data.js `tutorialProgress` / `tutorialMarkDone`). Completely optional,
unscored, nothing recorded. In the building the RANGE console (Room 64)
offers the same (`data-tutorial="tape"` → the tape + lesson 1, returning to
the console; `_goToTutorial` → the shelf). **CONTENT = data.js** (the block
after `DOOR_TEXT`): `TUTORIAL_TAPE` (the beats; `draft: true` — the
narration is Claude's DRAFT for the user to rewrite, A11/A15),
`TUTORIAL_LESSONS` (board · order · steps: `say` / `hint` / `focus` /
`allow` / `goal` / `cpu` / `enter` / `auto` — the header comment is the
schema), `TUTORIAL_MECHANICS` (THE DRIFT REGISTER, below), `tutorialFacts`
(the `{{numbers}}` in every copy string, read LIVE from the engine through
ui.js `_tutEngineFacts`, else from the pins). **RUNTIME = ui.js "THE
TUTORIAL RUNTIME"**: a lesson is a REAL VS-CPU match on `prebuilt_training`
(the spell lab's recipe: `applyGameMode` + pinned partyBuilds / partyMeta
`customSpells` + `applyPartyBuild(false)` + `startMatch()`; intro cine off;
no party builder, no match select), the dummies are CTRL.AI units whose
activation runs `_tutCpuTurn` (hold / approach / attack / guard / pass)
instead of aiTakeTurn, the player's verbs are gated by the step's `allow`
(`_tutActionAllowed` at doMove / doAttack / doSpell / doItem / doInspect /
doGuard / triggerEndTurn / channelNexus / chooseActionMenu; hud.js
`_tutFilterBlades` greys the ladder LATER and `b.tut` glows the taught
verb), the engine reports through `_tutEvent` (activation · move · attack
· press · spell · item · inspect · guard · endTurn · channel · entropy ·
cube), a 200 ms poll judges `goal` (`_tutGoalMet`), THE COACH (`#tutCoach`,
styles-base.css "THE COACH", `.tut-glow` = the pointer) says the step, the
lesson's `order` is the initiative (state.js `buildBlitzTurnOrder` →
`_tutTurnOrder`), `checkWin` / `checkWinConditionOnly` never end a lesson,
leaving = `backToMainMenu()` → `window._tutReturnPage` (map.js
`_hqReturnOrMenu`) or the console. **THE TAPE** = ui.js `doorTapePlay()`
(`#doorTape`, styles-cinematic.css "THE ORIENTATION TAPE": the ident kit's
power-on / tracking bar / OSD round drawn SVG slides `_TAPE_ART`, a typed
caption, SPACE next / ESC skip / reduced-motion). Dev: `Tutorial.start(id)`
· `Tutorial.skipStep()` · `Tutorial.state()` · `doorTapePlay()`.
**THE RULE — a mechanic change must flag its tape.** `TUTORIAL_MECHANICS`
names, per mechanic, the numbers the copy states (`pins`: name · file ·
value, read from SOURCE by `check-tutorial-drift.js` / load-data
`extractConst`) and the rule functions the lesson describes (`watch`: file ·
fn · `hash` = sha1 of the whitespace-collapsed body). `npm test`
(tutorial.test.js) FAILS on any drift, naming the lesson. When you change a
pinned constant, a watched function, the type wheel or the arena row: RE-READ
the named lesson (copy, steps, board), fix it, then update the pin's value /
`node check-tutorial-drift.js --stamp`. Adding a lesson = a `TUTORIAL_LESSONS`
row + its mechanics in the register (`teaches` ↔ `lessons` must agree — the
test checks). Never edit a hash without re-reading the lesson. Viewer-local,
VS-CPU only (RULE #2 has nothing to relay). UNSEEN LIVE (RULE #1c): the
coach's placement over the HUD, the tape's timing, the dummies' pacing.

## THE FINDS + THE TAPES (HQ plan 9.1 stage 1) — 2026-09-15 rev 12, local delivery
Glowing objects the walker TAKES, and THE HUNDRED TAPES. **Data (data.js,
the block after `hqCaveFitRooms()`)**: `HQ_TAPE_SHEET` → **`DOOR_TAPES`**
(T001…T100 — two per built site in `siteRooms.built` order, one per
complex part, one per exploration-floor room; NEVER the hall, the foyer, a
lobby or a corridor; `where` = the room, `site` for the hint rule, `clip:
null` until the user's file is on R2 `Assets/door/tapes/` — `hqTapeClipUrl`
never invents a path; titles + captions are Claude's DRAFT, `draft: true`,
A15). **`DOOR_HQ.finds` is GENERATED** by `hqBuildFinds()` — never
hand-edit a row: per tape room a `tape:Tnnn` row + ONE `pay:<room>` row
(`daily: true`; `HQ_FIND_RULES.pay` 30 on a board room's walkway,
`payDeep` 45 elsewhere). Spots: `hqFindSpot(roomId, salt, avoid)` = the
free 0.5 m grid point FARTHEST from the way in (`hqFindFree`: inside the
walls, off every floor prop's footprint, native / agent / counter reach /
door landing / spawn / mast, a walkable cell the first door reaches in a
cave, off the board + moat on a board room; `HQ_FIND_RELAX` loosens twice
for a small room); a site's SECOND tape is ON THE BOARD
(`hqFindBoardSpot`: a wall cell two levels up → **`hard: true`** — the
walker never reaches it, 9.5's door gun will; else a climbed cell; `cell`
+ `y` = the cell top); **`DOOR_HQ.findSpots[roomId] = { tape, tape2,
pay }`** pins a spot by hand (the cold room; a `y` = a shelf). RESERVED
kinds `potion` / `item` / `cube` are refused by the collector until an
inventory owner exists — never fake a reward. **Rules**: `hqFindsInRoom
(roomId, profile, now)` (the taken and the dark dailies removed;
`hqFindLiveToday` = `hqHash(date|id) % dailyMod === 0`),
**`hqCollectFind(profile, id, now)`** writes the claim AND the pay into
the profile OBJECT handed in (`door.hq.finds = { taken: { id: true |
date }, tapes, pay }`, `account.gold += amount`) and returns the beat —
THE CALLER SAVES ONCE (map.js `_hqTakeFind`: load → collect →
`saveProfile` → `_refreshWallets`; never `creditLocalGold` inside the
take — one transaction), `hqTapeCount`, `hqTapeShelf` (found / `hint` =
another tape of the same SITE is on file / room / clip). **Renderer
(three-renderer.js)**: procs `find_tape` / `find_pay` / `tape_shelf`;
`_hqPlaceFinds(room)` after the props → each row under `_hqFindSparkle`
(ring + core + six motes on a ticker + a point light, `HQ_FIND_LIGHT_MAX`
4), a walkway row nudged by `_hqSettingFreeSpot`, a board row on its cell
top, a cave row on `_hqCaveTop`; `_hq.finds`; `_hqFindTarget` offers kind
**`find`** within `HQ_FIND_REACH` 1.6 m and |Δy| ≤ 1.8; `hq.takeFind(id)`
drops it with a burst, no rebuild; `hq.finds()` lists them. Dev
`EW_HQ_FINDS_ALL` / `EW_HQ_NO_FINDS`. **Flow (map.js)**: `_hqInteractTarget`
→ `window._hqTakeFind(t)` (no panel), the prompt verb TAKE, `_hqToast`
(`#hqToast`, index.html / styles-base.css), the strip pill `#hqTapes`
(`_hqOpenTapes`), the OFFICER sheet's THE TAPES row. **THE SHELF** = Room
360's counter `shelf` (east wall; the south `metal_shelving` became the
`tape_shelf` prop) → `overlay: 'tapes'` → `_hqTapesHtml` (the CRT set: a
found tape's clip as `<img>` / `<video loop muted>`, a blank cassette =
STATIC, the 10 × 10 spines, `[data-tape]` re-renders the panel in place,
`_hqTapeSel`). ONE home (hq-floors.test.js). Viewer-local (RULE #2).
`npm test` runs `hq-finds.test.js`. Adding a tape = a `HQ_TAPE_SHEET` row
(the count must stay 100 — the test insists); adding a find kind = the
collector's branch + a proc + `HQ_FIND_COLORS`. Unseen live (RULE #1c).

## THE PROMOTION LADDER + THE STABILIZATION CHECKLIST + the door gun standard issue — 2026-09-15 rev 15, local delivery
**Why nobody ranked up**: `door.clearance` was only ever written by the dev
hook `window._doorPromote(n)` (the story track that was to promote never
landed), so every officer stayed L1 DOORMAT and every `minClearance` gate
(the rank leaves, the penthouse, the Bureau, the garden, 4B) was dead.
Clearance is FIELD WORK now: data.js **`HQ_PROMOTION`** (right before
`doorClearance`) = per rung `{ level, stabilized, keys }` (L2 1 site · L3
3 + 12 Keys · L4 6 + 24 · L5 12 + 48 · L6 20 + 96 — tune the table, nothing
else); **`hqFieldClearance(profile)`** = the highest rung met by
`hqMasteryCount(profile).mastered` + `hqKeys(profile).keys`;
**`doorClearance`** reads the HIGHER of the story number and the field
rung (a chapter can promote early, the field never demotes; the building's
ceremony `_hqCheckPromotion` fires on its own when it climbs);
**`hqRankProgress(profile)`** = the ONE "how do I rank up" read (`level,
title, stabilized, total, keys, next { level, title, stabilized, keys },
missing [{ what, need, have, short }], met, rows, note`). **THE
STABILIZATION CHECKLIST**: **`hqSiteChecklist(mapId, profile, { modes })`**
(data.js, after `hqSiteMastery`; `HQ_MASTERY_HOW` = the copy) = per
`masteryConditions` row `{ cond, label, name, done, how, modes }` — the
modes come from `MULTIPLAYER_MODES.winConditions` (Wipeout: Arena · TDM ·
Simul · Clash · Gauntlet; the Cube and the Keys: Arena only; the dungeon
never), the Keys row states `keysToWin` of `keySpawnCount`; a Δ id resolves
to its site. Readers: match-select.js `SiteChecks` (`.ms-tty-checks`, on
EVERY variant now, the officer's next rung under it), map.js
`_hqChecklistHtml(id, profile)` inside `_hqThresholdPanelHtml` — so the
hall's threshold door, the CROSSING console and the BATTLE marker all show
it — the pause menu's OFFICER row (the next rung) and `_hqGateText` (a red
lamp says what L-n costs and what you have). **THE DOOR GUN IS STANDARD
ISSUE** (the user's call, for the test): `HQ_PORTAL_RULES.free: true` (cost
0, rank 1) → `hqPortalStatus(...).issued` for everyone; `free: false, cost:
24, rank: 4` brings the Quartermaster's signature back (KEYHOLDER is L4 —
the old `rank: 2` was DOORSTOP). `npm test` runs `rank-ladder.test.js`.
Unseen live (RULE #1c): the checklist's grid on the CRT at narrow widths,
the promotion notice firing on the first arrival for a profile that
already has stabilized sites.

## 5v5 THE DEFAULT — TWO SHIFTS OF FIVE (2026-12-16)
mondo 12-16: "let's make 5v5 the PvP default, and for story mode too (so two shifts of 5 i think). Try to account for
everything this change would affect, like the spawn zones and stuff". What changed, all of it by the rule tables:
- **The party** is ten: `HQ_PARTY_RULES.roster` 8 -> 10, `shift` 4 -> 5 (members[0..4] FIRST SHIFT = the board, [5..9] SECOND
  SHIFT = the bench). `RESERVE_RULES.roster` 10, `deploy` 5 (the same bench in a VS CPU RESERVES match). A party filed before
  the change is not rewritten: its fifth member simply stands on the board now, and two slots are free.
- **A fight in the walked room** seats five a side: `HQ_FIELD_RULES.teamSize` 5 (hqEncounterSeats), `HQ_ENCOUNTER_RULES.teamSize` 5.
  The enemy is still the native you hit + its own group (never padded to five). A party fight always fields the first shift
  (map.js `_hqEncounterStart` lifts `L.teamSize` to `party.deploy`): the size the terminal last filed no longer shrinks it, and
  the sticky key is new (`ew_hq_encounter_cfg5`) so a 4 filed under the old default does not hold.
- **A crystal's fight** (hqMarkerLaunch) of five a side takes the site's own 5v5 arena (its 11×11, else its 9×9: the 2×3 spawn
  blocks), not the 12×12's row of four. A quest fight keeps the board its row names; a quest's guest and allies are still seats
  beside the shift (5 + them), laid by the row rule.
- NOT changed, on purpose: the tutorial tapes (their own scripted 4v4 boards), Clash (4v4, its fixed stage), Gauntlet (roster
  8 / deploy 4, the mode's own row), the HQ desk's CROSS ▸ Δ crossings and the Training Room / Holo Sim presets (4v4, their boards).
- PvP side of the same change: docs/notes/editor.md "5v5 THE DEFAULT".
- Cost to know: ten bodies on the board instead of eight (and ten vessels' models and sheets held for a story fight instead of
  eight) is more GPU memory and more skinned bodies a frame; the streaming / texture threads own that budget.

## THE PARTY — TWO SHIFTS, THE HEALTH THAT CARRIES, FIELD MEDICINE (the JRPG party, 2026-09-19, local delivery)
The user: "a party like a standard JRPG — the units you have unlocked are on call / off duty; four including yourself on
FIRST SHIFT (sent out first), four more on SECOND SHIFT (switching in and out during battle), eight in all; encounters in the
explorable areas do not respawn; health carries over between encounters; heal the party from the pause menu with their heal
spells; no levels / XP yet." **THE RECORD** (data.js "THE PARTY", the block after `hqEncounterWakeRoom`; `HQ_PARTY_RULES` =
the numbers: `roster` 8 = RESERVE_RULES.roster, `shift` 4 = RESERVE_RULES.deploy, `lossRestore`, `restRoom` / `restCounter`,
`healKinds`, `itemKinds`, `officerRace`): `door.hq.party = { v, at, seq, members }` — **THE ORDER IS THE SHIFT**
(members[0..3] FIRST SHIFT = the board, [4..7] SECOND SHIFT = the bench), member 0 is THE OFFICER (`you: true`: the mirror's
look → a Homosapien in the creator's clothes, the barbershop's race pick, else the DOOR Agent; never relieved, never moved),
a member `{ id, cls, name, meta { race, gender, secondaryJob?, customSpells?, zodiac?, appearance? }, loadout, hp, hpMax,
mp, mpMax }` with **`hp === null` = FULL and `hp === 0` = DOWN** (a KO stays down until a revive or the ward). LOCAL like the
punch clock (nothing on `state`, nothing relayed — RULE #2). Reads: `hqPartyRecord` / `hqPartyShifts` / `hqPartyVitals(m,
unit)` / `hqPartyFit` (`ready` = anyone fit) / `hqPartyOnCall` (the unlocked not on the books; `hqPartyUnlocked` = the
account's `unlockedUnits`, the starters offline, the 3D-only rule, `_DEV_UNLOCK_ALL`). Writes (pure over the profile handed
in — THE CALLER SAVES ONCE, map.js `_hqPartyTx`): `hqPartyEnsure(profile, { last })` (THE SEED: the officer + the last
roster one vessel per race, else the officer + three starters), `hqPartyEnlist(profile, { race, gender, cls })` (the first
free slot; one vessel per race; `full` / `dup` / `locked`), `hqPartyRelieve`, `hqPartySwap(profile, a, b|index)` (a shift
change is a swap across the line; an empty slot = to the end of the order; slot 1 refuses), `hqPartyRestore` (THE COT),
`hqPartyAfterMatch(profile, { won, units: [{ partyId, hp, maxHp, mp, maxMp, dead }] })` (THE COMMIT: a dead body is DOWN; a
loss with `lossRestore` wakes the party treated). **THE LAUNCH**: `hqPartyForLaunch(profile)` = the fit of the first shift,
then the fit of the second (a downed member stays home, the bench steps up), each member's vitals + id on its identity
(`meta.hp / hpMax / mp / mpMax / partyId`) — map.js `_hqPartyLaunch()` is `_hqEncounterStart`'s party source (the last
roster stands in only without a profile), `_hqEncounterFire` refuses a strike when nobody is fit (THE PARTY IS DOWN toast);
`_msConfirm` peeks the party BEFORE the reserves block: a party encounter is a RESERVES match (`state.reserves`, roster 8 /
deploy 4, the Gauntlet plumbing) with **`state.noRespawns = true`** (map.js `defeatUnit` sets `_respawnIn = null`; a fallen
seat is filled the Gauntlet way — the replacement modal / the AI's healthiest — `_gauntletQueueReplacement`'s gate reads
`state.noRespawns && _benchOn()`; reset beside `state.reserves` at every site), the enemy is the native's group at the
encounter's team size (P2 truncated after the draw), and the human seat is EXACTLY its members (`party.exact` — never padded;
`window._ewPartySlots` caps `repairPartyBuilderState`'s pad for that build only). map.js `createUnit` reads
`identityOverride.hp / hpMax / mp / mpMax` LAST (after the gear tops the max off), scaled to the build's own max, never under
1; state.js `repairPartyBuilderState`'s whitelist keeps `partyId` + the four. battle.js's commit gathers the human seat's
bodies (`state.units` + `state.bench[seat]`), maps each unit's index to `state.partyMeta[seat][i].partyId` and calls
`hqPartyAfterMatch`; the result carries `party` (the return toast reads it: n DOWN / THE PARTY WAS TREATED). TDM's
`wipeout` win condition ends a no-respawn fight; the round cap still decides by kills. **THE PAUSE MENU · PARTY** (map.js
`_hqPausePartyHtml` / `_hqPauseMemberHtml` / `_hqPartyAct`; `_hqPause.member` is a member ID now, `arm` = the armed action,
`msg` = the one-render result line — the HQ toast sits UNDER the pause overlay): FIRST SHIFT · SECOND SHIFT as four-slot
grids (a card wears HP / MP bars off `hqPartyVitals`, a DOWN stamp, YOU), ON CALL with ENLIST ♂ / ♀, the member sheet's DUTY
row (⇄ SWAP SLOT arms a swap — pick a card / TO THE END OF THE ORDER; RELIEVE OF DUTY), **FIELD MEDICINE**: USE on a heal /
healAll / selfHeal / revive row (`hqPartyFieldSpells`; `hqPartyFieldTargets` = the rule; `hqPartyCast(profile, units,
casterId, spellId, targetId)` — the battle's own arithmetic without the board: `(base + healBonus) × supportScale(the
recipient's level)`, the low-HP rider, `selfHealPct` / `revivePct`; the caster's OWN MP) and USE on a potion chip
(`hqPartyUseItem`: healPct / mpPct of the target's max, one fewer in the owner's pocket). **THE COT** (Medical, counter `cot`,
a by-id panel → `[data-party-rest]` → `window._hqPartyRest` → `hqPartyRestore`): the free inn. The console's crossings keep
THE LAST ROSTER (the forge); the party is the encounters'. `npm test` runs `hq-party.test.js`; hq-encounter.test.js's two
result-literal pins read `party: partyRes`. NOT built: levels / XP (the user's call), a synced party (D5-style union), the
party in the forge / a console crossing, gear or spell editing from the sheet (the forge still owns loadouts), a flee verb.
UNSEEN LIVE (RULE #1c): the two grids at the pause frame's width, the armed card's glow, the replacement modal firing in a
no-respawn TDM, the enemy's size against a five-man launch, the carried HP on the first frame, the cot's panel.

## THE PARTY'S QUICK ACTIONS + THE BAG + THE DISPENSARY + AUTO HEAL (the JRPG inventory, 2026-09-20, local delivery)
The user: "quick actions on the party in the pause menu — click on them and swap / relieve / use any heal
spells they have; an auto heal button that uses any existing potions or MP and spells; an inventory to
collect potions and stuff; a room that is a shop that sells potions; heal in the medical bay." **THE BAG**
(data.js, the block after `hqPartyFieldItems`; `door.hq.bag = { items: { key: n }, at }`, LOCAL like the
party — RULE #2): `hqBagRecord / hqBagCount / hqBagAdd (capped at HQ_PARTY_RULES.bagStack 20) / hqBagTake /
hqBagList / hqBagTotal`. Things go IN three ways: every PAY CACHE drops ONE potion beside the Hazard Pay
(`HQ_FIND_RULES.potionDrop` weights, seeded by the day + the row; `hqCollectFind` returns `potion` and the
toast names it), a find row of kind `potion` / `item` with an `item` key goes straight in (the collector no
longer refuses the kind — a row WITHOUT `item` still reads `unsupported`), and THE DISPENSARY sells them.
Things go OUT two ways: a FIELD USE (`hqPartyUseItem(profile, units, 'bag', key, targetId)` — the bag is an
owner beside a member's pockets) and **THE POCKETS**: `hqPartyStock(profile)` tops every FIT member's battle
pockets up to `HQ_PARTY_RULES.pocket` (2 heal · 1 mana) from the bag — map.js `_hqPartyLaunch` runs it in a
transaction before every encounter and the pause menu's RESTOCK POCKETS button runs it by hand; the commit
(battle.js, the vit rows carry `items`) writes each unit's battle items back onto its member, so what a fight
spent stays spent. **TWO FIELD-ONLY ITEMS** in ITEM_RULES / ITEM_META: `reviveTonic` (a down member up at
half) and `elixir` (full HP + MP, wakes the down) wear `fieldOnly: true` — `normalizeLoadoutForClass` (battle.js
AND state.js) caps a field-only key to 0, `hqPartyForLaunch` strips them from the pockets, the forge's item
picker (party-builder.js `allItemKeys`) never offers them; `HQ_PARTY_RULES.itemKinds` lists all four.
**THE DISPENSARY** = `DOOR_HQ.rooms.dispensary` · ROOM 911, a box room off THE MEDICAL WING's north wall at
x 2.2 (`leaf_hospital`; hq-suites' SUITES table lists it): counter `pharmacy` → `overlay: 'pharmacy'` → map.js
`_hqPharmacyHtml` (THE HATCH: `HQ_DISPENSARY.stock` at each row's `shopPrice`, BUY 1 / BUY 5, SELL 1 at
`sellBack` 0.5; re-renders in place), counter `bag` = a by-id panel. THE GOLD: `hqShopQuote` (a read) → profile.js
**`ProfileSystem.spendGold(amount, reason)`** (the server's wallet through the NEW server.js
`POST /api/economy/spend` — an atomic `gold >= amount` debit, a NEGATIVE amount is a refund capped by
`SPEND_REFUND_CAP`; no token → `localSpendGold` on the mirror) → `hqShopBuyApply` puts the goods in the bag
ONLY after the wallet answered; a sell is `hqShopSell` then a negative spend. RULE: never touch `account.gold`
for goods except through spendGold (a local write is overwritten by the next server sync). **AUTO HEAL** =
`hqPartyAutoHeal(profile, units)`, a greedy planner over the two verbs (`hqPartyCast` / `hqPartyUseItem` — the
arithmetic is one): the DOWN first (a revive spell from the fit caster with the cheapest cost, then a Revival
Tonic, then an Elixir; none → a `skip` step naming them), then the HURT lowest-first (a healAll when two or
more are hurt, the single heal from the caster with the most MP, the member's own selfHeal, a Healing Potion
from the bag then from anyone's pockets, a Mana Potion on a dry caster ONLY when a heal is wanted and nobody
can pay, an Elixir last), `autoHeal.maxSteps` 64; returns `{ steps, before, after, healed, revived, still, did,
note }`. **THE PAUSE MENU** (map.js): every party CARD is a `<div role="button">` now and wears a QUICK STRIP
(`_hqPauseCardQuickHtml`: ⇄ SWAP · RELIEVE · one ♥ button per heal spell the member can cast here (a
single-target heal arms the pick, healAll / self cast at once) · their pocket potions and the bag's potions
used ON THAT MEMBER at once (`itemon:<owner>:<key>:<target>`) · SHEET ▸); THE QUICK BAR over the shifts
(`_hqPauseQuickBarHtml`: ♥ AUTO HEAL · 🎒 RESTOCK POCKETS · THE BAG · 🛏 THE COT · 🧪 THE DISPENSARY — a
`data-pause-room` button drops the menu and walks you there through `_hqDoAction`); the new command **ITEMS**
(`_hqPauseBagHtml`: the bag's rows with USE ▸ = `bag:<key>` arms a target pick on the party sheet, THE
POCKETS per member, the same bar). THE COT (Medical 1111) is unchanged — the free inn. CSS at the END of
styles-base.css ("THE PARTY'S QUICK ACTIONS"). `npm test` runs hq-party.test.js (14). NOT built: a synced bag
(the party is local too), the bag in a console crossing (the forge still owns loadouts), a shop for gear,
selling from the pause menu (the hatch only). UNSEEN LIVE (RULE #1c): the quick strip's wrap on a 300 px
card, the ITEMS sheet, the hatch's rows, the pharmacist's chair behind the counter, the wallet round-trip on
a server account.

## THE EARNED DOORS + THE ROSTER LOCK (2026-09-20, local delivery)
The user: "get rid of any doors in DOOR HQ that lead straight to battle sites — the only
exception is Room 64; the player must explore and discover the sites by natural means, and only
once they have cleared the site (all 3 win conditions) does the area stabilize and Otto builds a
door to it; lock all the units except online PvP (the whole roster) and VS CPU (testing) —
otherwise only what you unlocked through Hazard Pay or a ticket." **THE EARNED DOORS** (data.js,
the block before `hqMissionPool`): a BAY THRESHOLD (`action.mission`) is EARNED only for a
STABILIZED site — `hqSiteEarned(mapId, profile)` (the free list `HQ_EARNED_DOOR_RULES.free` =
`prebuilt_training`; dev `?alldoors` / `EW_HQ_ALL_DOORS`; else `hqMapMastered`) is the ONE read;
`hqApplyEarnedDoors(profile)` stamps `hidden` on every threshold row (map.js `_hqEnter` runs it
on EVERY entry before the room builds; three-renderer.js `_hqBuildDoors` builds NOTHING for a
hidden door — no frame, no plate, no record, so the scan / the walk-in / the rounds never see
it; the run of wall is blank). The map treats an unearned threshold as a SECRET edge
(`hqWorldGraph` edges carry `mission`, `hqMapGraph` edges `threshold`; `hqMapModel` /
`hqWorldOverview` pose no `?` through it — a site behind a facility SEAM (the mirror, the
natatorium, the screen, H-Wing) is still posed: that IS the exploration). The star chart's stars
wear `chart: earned | charted | uncharted` (`hqSiteSeen` = a room of the site stood in): an
uncharted star is a nameless dot, a charted one is named with its checklist and no POINT, only an
earned one opens its door (`_hqOpenThreshold` refuses the rest). The bay door's panel in the hall
lists EARNED thresholds only (+ a count of the unbuilt); `_hqThresholdPanelHtml` reads `earnedDoor`
(the CROSSING console / the crossing panel pass `inSite: true`); **`_hqLaunchMission` refuses a
wild site unless you stand IN it** (`_hqRoom().site` — the BATTLE marker / the console are the
natural way to file the three wins) or `o.variant === 'full'` (Room 64's RANGE console = every
site, the exception); DISPATCH's desk passes `pre.allow` (earned sites + the range's boards) and
match-select.js's card filter / initial pick honour it. **OTTO BUILDS A DOOR**: map.js
`_hqCheckEarnedDoors` after the promotion check — `hqEarnedDoorsNew(profile)` (stabilized, not
yet in `door.hq.earned`) → `hqEarnedDoorsStamp` (ONE write, the caller saves) → the PA chime + a
toast per site naming its bay. **THE ROSTER LOCK**: `ACCT_STARTER_UNITS` is `door agent` +
`homosapien` + the user's three free hires `catgirl` · `bigfoot` · `honda civic` on BOTH sides (server.js unions starters into an account on login and never
removes — an account that already holds the old all-3D roster keeps it until its `unlockedUnits`
row is reset); `unitRosterScope()` = `'all'` for `_DEV_UNLOCK_ALL`, an online seat
(`isOnlineMatch` / `_NET.online`) or `window._ewRosterScope === 'all'` (set by `_goToVsCpu`,
`_goToQuickPlay`, `_goToFriendlyMatch`, the RANGE console's `scope: 'all'`), else `'owned'`
(`_hqEnter`, `_hqLaunchMission`, the desk); `isUnitOwned(race)` = the LEDGER (never the scope —
the shop + the codex read it); `isUnitUnlocked(race)` = 3D-ready AND (scope all OR owned). THE
PARTY's seed fills from what the account owns (the five starters fill the first shift).
`npm test` runs `earned-doors.test.js`; champ-rework / hq-party amended. Ship data.js to R2 AND
Render (server.js reads it). UNSEEN LIVE (RULE #1c): the blank runs of ring wall, the ceremony's
toasts, the chart's dots, the desk's shortened deck, the forge's 🔒 wall in the building.

## THE OWNED SEED + THE MARKER'S FIGHT + THE DEFEATED LEDGER + THE HEALING ZONES (2026-09-20, local delivery)
The user's four. **THE OWNED SEED**: data.js `hqPartyEnsure` seeds the party from what the account OWNS — a last-roster
member joins only when `hqPartyUnlocked` names its race (a VS-CPU test roster is scope 'all': its martian / knight were
leaking in), the starters + the owned fill the first shift when the roster gave nothing; **`hqPartyPrune(profile)`**
relieves a stranger already on the books (never the officer) and every `hqPartyEnsure` on an existing record runs it.
**THE MARKER'S FIGHT**: E on the floating crystal (`proc: 'battle_marker'`) opens ITS OWN panel (map.js `_hqMarkerHtml`:
the party's vitals, the site's natives, the checklist, ⚔ FIGHT ▸ WIPEOUT · TDM / ⬡ FIGHT ▸ THE CUBE · THE KEYS · ARENA —
the two modes the three win conditions need) → `window._hqMarkerFight(gm)` → data.js **`hqMarkerLaunch(roomId, cfg,
{ gm, codeRed })`** (the encounter's launch shape, the first native as the lead, `doorId: 'battle'` so the return lands at
the marker) → `_hqEncounterStart(L, null, null)`: the officer's PARTY seated, no terminal, no builder, no roster wall.
`_hqInteractTarget` routes the marker BEFORE the console branch (doorhq's pins on that branch hold); the CROSSING console
and DISPATCH still open the terminal. **THE DEFEATED LEDGER** (the user: "a unit shouldn't become available for purchase
until the player has defeated one in battle"): `{ '<race>': 'YYYY-MM-DD' }` in TWO places like the cleared rooms —
`door.hq.defeated` + the SYNCED `progress.hq.defeated` (`mergeProgressBlobs`, the EARLIER day wins, `ACH_MERGE_CAPS.
defeated` 256; `hqDoorSyncFold` folds; **ship data.js to Render — the server merges off it**); `hqDefeatedMark(profile,
races, date)` is the ONE write — battle.js's commit marks every ENEMY body that DIED in a standard match (VS-CPU, online,
the areas; win or lose; `unitHomePlayer` ≠ the viewer) and schedules the push; `hqDefeatedRecord` / `hqUnitDefeated` /
**`hqUnitBuyable(profile, race)`** (a starter or an owned vessel always; else defeated; `_DEV_UNLOCK_ALL` opens all) are
the reads. The shop (ui.js `_shopLockReason` → 'model' | 'defeat' | null; `_shopBuyable` = no reason; the card / hero /
action bar say DEFEAT ONE FIRST), the local mirror (profile.js `localPurchaseUnit`) and server.js `/api/economy/purchase`
(a non-starter needs `player_progress.data.hq.defeated[raceKey]` — 403 "defeat one in battle first") all refuse an unmet
vessel. **THE HEALING ZONES**: data.js `HQ_HEAL_ZONE` + `hqHealZoneRooms()` / `hqBuildHealZones()` (run at load after the
areas + the entries) put ONE counter `healzone` (`proc: 'heal_zone'`, verb REST, `action: {}`, `hub`) in every
`DOOR_HQ.hubs` anchor room — 2.8 m BESIDE the room's BATTLE marker where it has one, else 2.2 m in front of the spawn on
its pad; `HQ_HEAL_ZONE.rooms` overrides three (the HQ hub's in THE FOURIER FOYER at x −3.3 — the hall is polar; the city's
west of the plaza's marker — east was the fountain; the deep's at the slope's foot) — all eleven measured on the compiled
field: reachable from the spawn, dry, flat (a scratch probe; the compile is 1–26 s a room). The
panel is THE COT's (map.js `if (c.id === 'cot' || c.id === 'healzone')` → `[data-party-rest]` → `hqPartyRestore`: HP / MP
full, the down back up, free); three-renderer.js `_hqBuildHealZone` = a green floor ring + a column + a turning cross of
light + a point light (the marker's `{ icon, ring2, y }` record so the marker ticker turns it; no blocker — walked onto).
Adding a hub = its zone appears; a hub whose anchor is no place for it = a `HQ_HEAL_ZONE.rooms` row. `npm test` runs
`party-hubs.test.js`; hq-party / achievements amended. PRE-EXISTING at HEAD, not touched: doorhq 84 / 85, hq-astral 6,
hq-deep 15, hq-dumb 18, hq-floor-plan 29, hq-terrain 38 (the fountain). UNSEEN LIVE (RULE #1c): the green ring on each
hub's ground (a spot that lands on a slope or in the water is a `HQ_HEAL_ZONE.rooms` row edit), the marker panel's two
buttons, the shop's DEFEAT ONE FIRST tags, the 403 on a server account before the first sync lands.

## THE DEBRIEF — the result screen rebuilt: the party posed in 3D, one layout, three sheets (2026-09-21, local delivery)
The user: "a classic JRPG victory / defeat screen with the party flexing on the map; achievements and
rewards overlap, it's a mess — visual weight, AAA UX". **THE STAGE** (battle.js `_stageVictoryPodium`):
the VIEWER'S party (never the winner's — a defeat used to show the enemy flexing) teleported into a
chevron at board centre, the lead one row toward the camera; on a WIN each unit plays a one-shot then
HOLDS a loop, on a LOSS the survivors kneel / shake their heads / sit and the fallen are re-spawned
holding their own `death` clip (they lie back down). **THE POSES** = sprites.js `PODIUM_POSES` (`vicCheer`
UAL2 Yes · `vicDance` UAL1 Dance_Loop · `vicArms` Idle_FoldArms · `vicStance` Idle_10 · `vicJump`
Regular_Jump · `defKneel` Crouch_Idle · `defNo` Idle_No · `defSit` Sitting_Idle; neither library has a
named victory clip) baked ON DEMAND by three-renderer.js `_podiumBakePoses` (the same retarget as the
load-time bake, cached per model — NEVER a `UAL_SLOTS` row: that bakes on every rig at load) through
**`ThreeRenderer.podium`** `{ bakePoses, hold, release, has, play(uid, slots, maxMs) }`; a HELD pose
(`entry._ew_hold`) plays under the one-shots in the clip picker; `_maybeStartModelAnim` takes `maxMs`
(the board's 1400 ms cap stays its default). The camera frames the lineup in the LEFT two thirds (the
target sits `offX` east of the party; a loss looks down at tilt 52); `_teardownVictoryPodium` releases
every hold and restores every field. **THE LAYOUT** (index.html `#resultOverlay`, styles-cinematic.css
"THE DEBRIEF" — the file's first block, replaced whole): `.vic-stage` (left; THE HEAD = `#vicKicker`
match · mode · site, the title, `#vicSubtitle`, `#vicMatchInfo` as fact pills, `#vicFieldReport` = what
the crossing filed — `_stampHqSite` RETURNS its line now and the stamp's own tag is hidden; THE PLATES at
the foot = `#vicMvpTag` + the CASE CLOSED stamp in flow), **`.vic-debrief`** (right, `--vic-panel-w`; the
HUD's `--ew-*` tokens; three sheets behind tabs — REWARDS `#vicGoldBreakdown` (the pay as a LEDGER, the
total counts up at 1.5 s) · `#vicEloBadge` · `#vicAwards` (unlocked · records · almost there · career);
HONOURS `#vicHonours` (`_vicBuildHonours`: the MVP card + `buildVicAwards` rows); PERFORMANCE the team
damage split · `#vicModeTally` (`_vicBuildModeTally`: Arena's columns, the kill / point / capture line) ·
the stats table), `.vic-bottom` (the bar; ids unchanged — ui.js / online.js / map.js wire them). A tab
with an empty sheet is not offered (`_vicLayoutSync`, `_vicSetTab`, ← → / [ ] step them; `_vicPrepare`
empties every sheet first). The campaign and dungeon result cards write the same ids and call
`_vicPrepare` / `_vicLayoutSync` — a new result path must too. Under 900 px the panel is the lower half.
Everything is viewer-local (RULE #2: the match is over; both seats stage their own party). UNSEEN LIVE
(RULE #1c): all of it — the poses on the cast / Meshy rigs (`PODIUM_POSES` ts is the edit), the cheer
→ dance hand-off, the corpses' fall on a loss, the framing offset (`offX` in `_stageVictoryPodium`),
the panel's width against the stage, the pay count-up's timing, the stamp's size at the foot.

## THE THREE DOORS — PLAY = STORY · ONLINE · PRACTICE + THE SUPPLIES SHELF (2026-09-21, local delivery)
The user: "separate online and story mode — Play leads to story mode (D.O.O.R. HQ); Online PvP from the
main menu; a new Practice mode = VS CPU on Arena and Team Deathmatch; Online and Practice have every
champ unlocked, story mode only what you have unlocked; add Revive as an item in the shop in story
mode." index.html's main menu wears three doors: **PLAY** (`_goToPlayHub` → the building, scope
`owned` as before), **ONLINE** (map.js `_goToOnline` → the old play hub page, retitled ONLINE, Quick
Play + Friendly Match, scope `all`; its VS CPU row shows only on the classic `?nohq` route, where Play
still falls back to it — `_showPlayHubPage({ classic })` is the ONE writer of the page's title / row)
and **PRACTICE** (`_goToPractice` → the classic desk with `_hqPreselect = { practice: true, modes:
PRACTICE_MODES }`, scope `all`, no pool / Code Red / site pin; BACK and the result return to the MAIN
MENU — `_msBack` reads `practice`). match-select.js: a FULL desk honours **`pre.modes`** (the list stays
whole — `_msSelectedGM` indexes MS_GAME_MODES — the rows, the first pick, `selectMode` and RANDOMIZE read
`modeOk`); `pre.practice` labels the head PRACTICE TERMINAL and drops the DISPATCHED line. **THE SUPPLIES
SHELF**: the Quartermaster's shop (ui.js `_renderShop` → `_shopSuppliesHtml`, `#shopSupplies` over the
featured strip) sells THE DISPENSARY's stock (data.js `HQ_DISPENSARY.stock`, the Revival Tonic FIRST —
`_SHOP_SUPPLY_FIRST`) through the hatch's own path (`window._shopBuySupply` → map.js `_hqShopBuy`;
`_hqShopTakeMsg` hands the hatch's verdict to the strip) into THE BAG; Room 911's hatch is unchanged
(it stocked the tonic already). CSS: styles-hud.css `.shop-supplies*`, styles-base.css the two menu
buttons. `npm test` 1816 / 0 / 67 skipped. UNSEEN LIVE (RULE #1c): the three buttons' fit in the
column, the ONLINE hub's title swap, the two-row mode list on the practice desk, the strip's width
over the vessel wall (a BUY on a server account round-trips the wallet). **rev 2 (same day)**: the SUPPLIES shelf shows only when the shop was entered
from the building (`_hqIsHome()` in `_shopSuppliesHtml`); the roster scope goes back to `owned` on
every way out of Online / Practice (`_playHubBack`, `_msBack`, `_hqReturnOrMenu`'s menu fallback —
the online hub itself keeps `all`), so the Party Builder / the Shop opened from the menu field what
you own. Token `20260921-threedoors-02-cors`.

## THE LEVELS — story mode starts at 5, the party's XP ledger, the adaptive enemy level, THE EXPERIENCE on the debrief, the group size (2026-09-21, local delivery)
The user: "re-examine the EXP curve, levelling and stats now that there is a story mode; start at level 5;
see the stats go up with a satisfying AAA-JRPG level-up sequence; a satisfying experience gain on the
victory screen; the NPCs' level as an adaptive range round the player's; attack one NPC and only 1–2
come with them, a roaming group is more." **THE CURVE stays** (data.js `XP_CURVE` → `xpThreshold(L)` =
round(12 × (L−1)^1.9), `xpLevelFor(xp)`, `xpToNext(xp)` = `{ lvl, into, need, left, pct, max }` — the ONE
read of a bar; battle.js's `XP_THRESHOLDS` is the same formula; measured: a level is 3–5 same-level kills
from 5 to 90, the pacing computeKillXP was tuned to). **THE ADDITIVE STATS ARE STRAIGHT** (`LEVEL_STAT_GAIN_EXP`
1.0 for atk / def / mdef / int in `levelStatGains` + `levelGrowthDeficit`; HP / MP keep `LEVEL_SCALE_EXP`) —
cosmetic in combat by construction (every formula reads `levelPowerStat` = the cap equivalent;
party-levels.test.js proves it at five levels) so a level-up card always shows a stat move. **THE LEDGER**
(data.js THE PARTY block, `HQ_LEVEL_RULES`): a member carries `xp` (cumulative) and `lvl` (= xpLevelFor,
derived on every `hqPartyNormMember`); a fresh member / the seed start at `start` 5, an ENLISTED vessel at
THE PARTY LEVEL (`hqPartyLevel` = the first shift's mean; `enlist: 'party'`); `hqPartyXp(m)` the read,
`hqPartyGrantXp(m, gain, base)` the ONE write (the beats back: before / after / `levels[{ lvl, stats,
milestone }]` via `hqPartyLevelGains`); `hqPartyForLaunch` puts **`meta.storyLevel`** on the identity →
map.js `createUnit`'s STORY-LEVEL branch (before the PvP cap; the campaign's recipe) builds the unit at it;
state.js's repair whitelist keeps it; the pause menu builds a member at its level and wears the LV chip +
an EXP bar on the card and `EXP · NEXT IN n` on the sheet. **THE ENEMY LEVEL** = `hqEncounterLevels(partyLevel,
site, n, seed)`: the party level + the site's `tierOffset` (EW_MAP_META tier 1 −1 · 2 +1 · 3 +3) or an
`HQ_AREA_LEVELS[site]` override (`offset` / `min` / `max` — the story's hook, only Room 64 today), the LEAD
jittered inside `lead` (−1…+3), the rest inside `band` (−3…+2), clamped to `maxBelow` 6 / `maxAbove` 8 of
the party level — the user's ±10 is `band`'s edit (1.08^10 = a 2.16× swing). `hqEncounterLaunch` /
`hqMarkerLaunch` take `opts.partyLevel` (map.js `_hqPartyLevelNow`) and return `levels` (the lead's first) +
`enemyTeam`; `_hqEncounterStart` rides them on the party (`enemyTeam` / `enemyLevels`) and `_msConfirm` writes
`storyLevel` on every native's identity. **THE GROUP** (`hqEncounterGroup`, seeded by the target): a lone
native brings `group.solo` 0–2 companions by `soloWeights`; a ROAMING GROUP — `hqRoomPopulation` binds
`roamSize` 2–3 of a wild room's extras when the seeded coin (`groupP`) says so (`draw[i].group`,
`pop.group`); three-renderer.js `_hqSpawnRounds` stands them at ONE stop on ONE loop seed (`ch.group`, the
sub ONE OF n · TOGETHER) and `_hqEncounterAim` reports the companions in the room (`target.group`) — fights
as its members (their own races / genders / names seat 2..k in state.js `optimizeRandomizeParty` off
`encounter.members`) + `roamExtra`. `L.teamSize` stays the OFFICER's deploy; never the enemy's. **THE FIGHT**:
battle.js `xpProgressionActive` honours `_encRun()`; in a party fight `grantXP` HOLDS the trickle on the
unit (`_xpHeld`) and never levels mid-battle — the kills float `+N XP` over the killer and are THE POOL:
`_encXpPool` = Σ `computeKillXP` over the natives that fell against a pseudo-killer at the party level; the
commit's vit rows carry `xpHeld · bench · baseHp · baseMp · unitId` and `hqPartyAfterMatch(p, { won, units,
xpPool })` shares the pool (`share`: the board 1 · the bench 0.5 · a member DOWN 0) + the held trickle,
moves the ledger and returns `xp` (the beats) / `pool` / `leveled` / `partyLevel`. **THE EXPERIENCE** (the
debrief, REWARDS sheet, first — index.html `#vicExperience`, battle.js `_vicBuildExperience` /
`_vicPlayExperience` / `_vicXpLevelBeat`, styles-cinematic.css "THE EXPERIENCE"): a row per member (the
portrait, the LV chip, +N XP, the bar of the current level), THE FILL plays the rows one after another —
the bar and the number climb, a crossed threshold BUMPS the chip, flashes LEVEL UP! across the row, plays
the levelUp cue, makes the 3D party member on the podium JUMP (`ThreeRenderer.podium.play`, vicJump over its
held pose) with `_vfxLevelUp` at its feet and lands that level's stat chips (HP +4 · ATK +1 …) + the
milestone line (SECONDARY JOB UNLOCKED at 15, THE SPELL SHOP OPENS at 10); DOWN = dim, NO SHARE; the bench
HALF SHARE; reduced motion = the end state. Viewer-local (RULE #2: VS-CPU). NOT touched: Online / Practice /
the console's crossings (no `storyLevel` → the cap as before), the marker's line (4, the checklist's fight),
XP-to-gold, a synced ledger (the party is local). `npm test` runs `party-levels.test.js`. UNSEEN LIVE (RULE
#1c): the fill's pace (`VIC_XP_ROW_MS`), the flash over a narrow panel, the jump on the cast rigs, a level-5
fight's numbers (57 HP), the group walking together, the tier offsets against real natives.

## THE INTAKE — a new profile creates its agent first; the officer is a FREELANCER D.O.O.R. AGENT; the sockets read the ledger; THE STORY LEVEL (2026-09-21, local delivery)
The user: "I started a new profile but it still starts me at level 100. Make the first thing you do when you start a new
profile is create a character — a Freelancer DOOR agent — but you can only learn spells of units you have unlocked in your
roster." **WHY 100**: THE LEVELS built the PARTY at 5 for an ENCOUNTER only; a crossing filed from the building's consoles /
DISPATCH / the RANGE went through `_msConfirm` → the forge → map.js `createUnit`'s CAP branch (PvP normalisation, 100 both
sides). **THE STORY LEVEL**: `state.storyLevel` (state.js literal; online.js skip list) is set by `_msConfirm` in STORY SCOPE
(`_hqHome` + `unitRosterScope() === 'owned'`) to THE PARTY LEVEL (`_hqPartyLevelNow`, 5 on a fresh profile) and to 0 at every
other launch reset beside `trainingMatch`; createUnit's cap branch reads it (`_storyLv || pvpNormalizedLevel`); an encounter's
own `meta.storyLevel` still wins (its branch is earlier). **THE INTAKE**: map.js `_goToPlayHub` → after the door beat, a profile
with no officer on file (`_hqIntakeNeeded` → data.js `hqOfficerOnFile`) opens the creator OVER THE MAIN MENU (`_hqIntakeOpen`:
`_menuSceneLeave` — the creator's stage owns its own renderer — then `_mountReactCreator({ intake: true, onDone, onCancel })`);
party-builder.js `OfficerCreator` reads `arguments[0]` (the pinned `function OfficerCreator()` signature stays): intake mode =
THE INTAKE head + the brief, the name seeded from the callsign, ENLIST · FILE THE AGENT → `window._hqIntakeEnlist(look)` (ONE
profile transaction → data.js **`hqOfficerEnlist(profile, look)`**: `hqSetLook`, the chair `'look'`, `door.hq.officer =
{ created, at, race, cls, name }`, and MEMBER 0 OF THE PARTY rewritten IN PLACE — id / ledger / vitals kept, a race or job change
drops the old customSpells — else `hqPartyEnsure`) → `props.onDone` → `_goToPlayHub({ afterDoor: true, enlisted: true })`; BACK
TO THE MENU / ESC → `_hqIntakeCancel`. The mirror mode (no props) is the barbershop's as before, and its SAVE re-files an
enlisted officer's look on the party (`hqOfficerEnlist(profile, { name })` — no appearance = keep the look just filed). Off:
`?nointake` / `EW_HQ_NO_INTAKE` / `HQ_OFFICER_RULES.intake = false`. **THE OFFICER** (data.js `HQ_OFFICER_RULES` `{ race: 'door
agent', cls: 'Freelancer', intake, labels }`; `hqPartyOfficer` reads the record FIRST — a profile without one keeps the legacy
seed: the agent in its own job, the mirror's look = a homosapien): sprites.js **`EW_CREATOR_LOOK_RACES`** = `['homosapien', 'door
agent']` — `getCharacterAppearanceModel` dresses the agent on the creator base and keeps the race's own `hold` (the door gun) +
`basicAttackKind`; state.js `resolveIdentityForBuild` keeps a look on those races; map.js `_hqAvatar`'s look mode walks the
building as the OFFICER'S race in the look (homosapien the fallback); the party card wears THE PHOTO. **THE SOCKETS READ THE
LEDGER**: data.js `flPoolOwnedOnly()` (= `window._ewRosterScope === 'owned'` AND `unitRosterScope() === 'owned'` — the sandbox /
no scope / Online / Practice / the range / the dev switch see the whole catalogue) → `flOwnedRaces()` (`isUnitOwned`, never the
scope) / `flOwnedJobs()` (`RACE_DEFAULT_JOBS` of the owned races): `flRacePool` offers the owned races' trees, `flWildcardPool`
the owned vessels' jobs' trees; `buildFreelancerTree`'s `poolOf` leaves an unowned id `unplaced`, so `treeLegalSubset` drops it
at the build (never a lock on a saved row; the online host validates in scope 'all'). On a FRESH profile the ledger is the five
starters (the agent · homosapien · catgirl · bigfoot · honda civic — the user's free hires) — "none" = cut `ACCT_STARTER_UNITS`
to the agent on BOTH sides (`npm run test:parity`). `npm test` runs `hq-intake.test.js`; character-creator.test.js's avatar
pin re-pointed. Ship data.js to R2 AND Render (server.js reads it). UNSEEN LIVE (RULE #1c): the creator over the menu (its
stage on a cold cache, `.pb-officer.intake` z 99990 over the menu's motes), the hand-off into the building, the agent's creator
rig holding the gun on the board and in the hall, the shrunken socket windows, a level-5 console crossing's numbers both sides.

## THE LEVEL'S MAX — 800 HP on a level-5 card (2026-09-21, local delivery)
The user: "I am level 5 with 800 HP." The curve was right (data.js `levelStatGains`: a level-5 unit is ~57 HP off a
550 base — level 1 ~46, level 10 ~79, level 20 ~139, level 50 ~380, the cap 910); the 800 was a MEMORY: `hqPartyVitals`
read the member's STORED `hpMax`, filed by the commit of a fight at the cap before THE LEVELS landed, beside a body now
built at level 5. RULE: a stored max is the last fight's build, the built unit's max IS the level's — `hqPartyScaledVitals
(m, unit)` reads the stored numbers as a FRACTION of the old max laid on the unit's (full stays full, hurt keeps its
share, DOWN stays 0), `hqPartyVitals(m, unit)` returns that (+ `rescaled`; no unit = the stored numbers as before), and
**`hqPartyResync(profile, units)`** writes it back (ONE write, the caller saves) — map.js `_hqPauseUnits` runs it once
per pause-menu open when any member's stored max differs from its built unit's (`_hqPause.resynced`; the unit cache is
kept). The launch was never wrong (createUnit scales the carried hp by the ratio) and the next commit files the level's
max. Ship data.js to R2 AND Render. The 57 is the July curve (`EW_L1_FRAC` 0.05 → ~50 HP at level 1 for Mystery
Dungeon); a level-5 of ~100 HP is `EW_L1_FRAC` ≈ 0.1 — one constant, the user's call. hq-party.test.js (15).

## THE SOAK ORDER + THE SOAK FLOOR — why a level-5 S-tier swing landed for 1 (2026-09-21, local delivery)
The user: "a neutral basic attack at level 5 is doing like 1 damage … catgirl with S-tier attack hitting a
homosapien for 1." MEASURED with the REAL `applyDamageToUnit` run headlessly (a scratch vm harness over
battle.js + state.js + data.js, real `computeUnitStats` / `_recomputeStatsForLevel`, every cosmetic helper
stubbed): on flat ground a level-5 catgirl deals 7 of a level-5 homosapien's 60 HP (the door agent 4), the
intended eighth — but the HIGH GROUND soak (`HIGH_GROUND_DEF_BONUS` 5 per tier) was subtracted RAW while
the whole hit had been scaled to ~10 points, so a target ONE tier up took the swing to 2 and two tiers (or
a tier + Guard) to 1; the areas are all tiers and slopes. THREE RULES NOW (battle.js `calcDamageResolution`
+ the chokepoint in `applyDamageToUnit`): (1) **every flat soak rides `defenseScale`** — `heightSoak:
Math.round(_heightSoak * _defLs)` beside Bulwark and the hourglass (at the cap 5 → 9 per tier); (2) **THE
SOAK ORDER**: data.js `offenseMagnitude(src, tgt)` = the victim's `levelScale` × the pace WITHOUT the gap
(`offenseScale` = that × `levelGapMult`, every other reader unchanged); the chokepoint scales by the
magnitude (`levelMult`), subtracts the soaks, then `gapMult` lands on the NET hit — the gap used to shrink
the hit before flat armour came off; (3) **THE SOAK FLOOR** `SOAK_FLOOR_SHARE` 0.35 (`p.soakFloor`; 0 /
absent = the old rule, `preScaled` hits pass 0): the soaks never remove more than 65 % of a hit, so a 1
means a feeble attacker, never a good one behind a kerb. The floor binds at the cap too (a weak spell on a
Tank: 28 − 40 was 1, is 10 now) — a PvP change, documented. ui.js `getPreviewEffect`'s attack branch mirrors
all three (`window.SOAK_FLOOR_SHARE`); the spell preview and ai.js's estimate still read `offenseScale`
whole (a small drift at unequal levels only). damage.test.js pins the stages. THE PACE ITSELF is untouched:
a same-level basic attack is ~12 % of a bar at level 5 (the door agent's 48 ATK ~7 %) — `EW_COMBAT_PACE`
(1.75) or the basic attack's 0.65 coefficient are the dials if that is still too slow.

## THE CIRCUIT IN THE FIELD — equip abilities from the pause menu's party sheet (2026-09-21, local delivery)
The user: "I need a way to equip spells / abilities in the party menu / pause menu in story mode just like in
the party builder." The forge's tree UI (party-builder.js `computeTreeEquipPath` / `treeNodeState` /
`treeDropIds`) lives inside its IIFE and is never a global, so the pause menu reads THE SAME RULES through PURE
data.js helpers (the block right after `hqPartyResync`, all on `window`): `hqPartySpellIds(m)` (meta.customSpells,
else loadout.spells), `hqPartySpellTree(m)` (buildUnitSpellTree + `_treeSealedIds`), `hqPartyTreePath` (the
forge's BFS: root → the connected frontier → the target; [] connected, null unreachable), `hqPartyTreeNodeState`
(root · socket · empty · sealed · equipped · swap · reachable · far · blocked), `hqPartyTreeDropIds` (THE
CASCADE), **`hqPartyTreeCircuit(m)`** = THE MODEL (`HQ_CIRCUIT_LANES` P · R · S, ring 4 → 1, each node's `st` /
`need` (the path's cost) / `over` (past the cap) / `drop` (the cascade's size) / `alts` (a fork's two options
with their own state) / `socket` `{ tiers, pool }`; `used / cap / isFreelancer / unplaced`),
**`hqPartySetSpells(profile, id, ids)`** = THE ONE WRITE (dedupe, the cap, `isTreeLoadoutLegal` else
`treeLegalSubset` — a stale list is repaired, never refused; lands in BOTH `meta.customSpells` and
`loadout.spells`), **`hqPartyTreeClick(profile, id, key, altId)`** = the forge's click as one rule (equipped →
the cascade; a fork's worn option → the swap in place; reachable / far → the whole path in one click; a socket →
`reason: 'socket'` so the caller opens the picker; the rest refuse with the forge's own notes),
`hqPartySocketPool(m, key)` (flSocketPool at the socket's tiers via `_flTierOf` — THE STORY ROSTER's ledger rule
rides inside) + `hqPartySocketEquip`, `hqPartySpellsDefault` (the job pillar + race r1–r2, repaired) /
`hqPartySpellsRandom` (buildTreeLegalLoadout) / `hqPartySpellsClear`. **map.js**: the member sheet's ABILITIES
header wears `✎ EDIT · THE CIRCUIT` (`data-party-act="circuit:<id>"` → `_hqPause.circuit`); `_hqPauseCircuitHtml`
draws the pips, DEFAULTS / RANDOM / CLEAR / ◂ DONE, the three lanes (a node = disc · name · type + meta · the
verdict: `+N` the path, `−N` the cascade, `⇄` a swap, the socket's pool + tier, `NO ROOM`), a fork as two option
buttons, the root, and THE SOCKET PICKER (`_hqPause.socket` / `sockQ`, a search input `data-circ-search`
re-filtered in place, a row per pool ability); `_hqPartyCircuitAct` dispatches `circuit · node · sock ·
sockclose · spelldef · spellrnd · spellclr` — every write one `_hqPartyTx` (the unit cache drops, the stats and the
equipped list re-read); `P.keepScroll` keeps the sheet where it stood; ESC closes the picker, then the circuit.
CSS "THE CIRCUIT IN THE FIELD" at the END of styles-base.css. Viewer-local (RULE #2: the party is local; the
console's crossings still take the forge). NOT built: a secondary-job pick, gear, hover-painted paths, the stage
preview (the forge's). `npm test` runs hq-party.test.js (18). UNSEEN LIVE (RULE #1c): the three lanes at the pause
frame's width (one column under 900 px), the fork's two options in a lane, the picker's 200-row scroll.

## THE SHARED BAG + THE UNDISCOVERED DOOR + THE SUSPICIOUS ANGLE + THE PLAIN NAMES (2026-09-21, local delivery)
The user's three. **THE SHARED BAG** (story mode): data.js `HQ_PARTY_RULES.bagStack` **0 = unlimited** (`hqBagCap()`;
a positive number caps a key), `sharedBag: true`; **`hqPartyStock` POOLS every member's pocket items INTO the bag**
(same name / shape — the pause menu's button reads POOL POCKETS); `hqPartyForLaunch` hands every member EMPTY pockets
and returns **`bag`** (the battle keys — a field-only tonic / elixir stays home); map.js `_msConfirm` sets
**`state.partyBag = { seat: 1, items }`** for a party fight (null at every other launch reset; state.js literal;
online.js skip list — VS-CPU only); battle.js **`_partyBagBind()`** (after the build + in `startMatch`) makes every
human-seat unit's `items` THE SAME OBJECT — the board AND the bench — so a potion drunk by anyone leaves the bag and
hud.js's panel reads 🎒 THE BAG from every seat; `getItemCapForClass` → 9999 and `unitItemsFull` false under the bag
(no 3-item slot cap: the units were built with nothing); the commit hands the bag home (`hqPartyAfterMatch(p, { …, bag })`
→ `hqBagSet`; the per-unit `items` write is skipped). RULE: never read `unit.items` as a unit's own in a story fight.
**THE UNDISCOVERED DOOR**: data.js **`hqDoorPlateFor(door, profile)`** is the ONE plate rule — the room directly
through the door (`hqDoorThrough`) STOOD IN (`hqRoomSeen`) → `{ known, label, no }`; not yet → `label '?'`, no number,
no sub, no why, no desc; a page / overlay / street / collar / portal door keeps its own name; a found draught reads the
room's. three-renderer.js `_hqPlateHtml` on every door / way plate (`_hqPlateFor`); **no plate prints a `sub` any
more** (the user: "get rid of the descriptors"); map.js's prompt (`_hqPlateFor`), the door panel's head and its GO
THROUGH read it. **THE SUSPICIOUS ANGLE**: an unmeasured `secret` door (a door row's, or a links row's — ONE angle at
both ends, key `link:<id>`; a door row's `<room>:<door>`, `hqAngleKey`) is a GLIMMER on the wall (three-renderer.js
`_hqAngleGlimmer`, three additive sprites on a ticker), no plate, no swing, no walk-in (`rec.angle` — `_hqTickDoors`,
`_hqTickAutoEnter`, map.js `_hqDoorDirectAction` refuse it); the target reads `SUSPICIOUS ANGLE · [E] MEASURE IT`;
map.js **`_hqMeasureAngle`** → THE PROTRACTOR toast with a seeded off-square reading (`hqAngleReading(key)`, never 90°),
`HQ_PROTRACTOR_MS` 1500, then **`hqAngleMark(profile, roomId, door)`** (the ONE write: `door.hq.angles.found` + the
SYNCED `progress.hq.angles.found` — `mergeProgressBlobs` (the EARLIER day wins, `ACH_MERGE_CAPS.angles`) and
`hqDoorSyncFold` carry it; **ship data.js to Render too**) and `hq.revealAngle(doorId)` (the glimmer goes, the plate
comes, the slab swings from now on). Reads: `hqAngleFound` / `hqAnglesRecord` / `hqAnglesAll()` (61). **THE PLAIN
NAMES** (the user: "why is the elevator called the car?"): THE CAR → THE ELEVATOR, CENTRAL EGRESS → THE MAIN HALL, THE
FOURIER FOYER → THE FOYER, THE CAFETERIUM → THE CAFETERIA, THE OBSERVATORIUM → THE OBSERVATORY, THE NATATORIUM → THE
SWIMMING POOL, THE MIDWAY → THE CARNIVAL, THE DOOR WORKS → THE WAREHOUSE, the lobbies THE BASEMENT / THE SECOND · THIRD
· FOURTH FLOOR — ROOM LABELS only (ids untouched; `hqReplateDoors` re-plates every door). `npm test` runs
`hq-angles.test.js`. UNSEEN LIVE (RULE #1c): the glimmer's size under each room's light, the protractor beat, the '?'
plates in the hall on a fresh profile, THE BAG panel on the bezel, the bench drinking from the bag.

## THE LEAD WALKS · THE GAUGE CARRIES · THE LEVEL'S REST (the party, 2026-09-23, local delivery)
The user's four. **THE LEAD**: SLOT 1 of THE PARTY is the walker — data.js `hqPartyLead(profile)` /
**`hqPartyLeadAvatar(profile)`** (`{ race, gender, appearance?, name, you, id }`) are the ONE read, and map.js
`_hqAvatar` reads it right after the dev override: a member that is not the officer walks as its own vessel (its
rig, a look on it if any; no rig = the officer walks and a `[HQ]` warn says so), the officer's own row (`you`)
keeps the chair's / the mirror's rules as before. `hqPartySwap` no longer refuses slot 1 (`HQ_PARTY_RULES.leadWalks`;
the result carries `leadChanged` / `lead`) — the pause menu's SWAP offers every card, the DUTY row names slot 1
THE LEAD, a swap that changes it calls `_hqRefreshAvatar` (the rig swaps in place under the menu); RELIEVE still
refuses the officer (`you` is the profile's agent wherever it stands — `hqOfficerEnlist` re-files the `you`
member, never `members[0]`). The launch order is untouched (the fit of the shifts), so a fit lead is P1 seat 1
= the walker's cell; a DOWN lead still walks but stays home from the fight. **THE GAUGE CARRIES**
(`HQ_PARTY_RULES.carryGauge`): the commit hands the human seat's Entropy Gauge to `hqPartyAfterMatch(p, { …,
gauge })` → `door.hq.party.gauge` (win or lose; a strike's 0 carries; THE COT never touches it); `hqPartyGauge`
reads it, `hqPartyForLaunch` returns it, map.js `_msConfirm` files **`state.partyGauge`** (state.js literal;
online.js skip list; 0 at every other launch reset beside `partyBag`), battle.js `startMatch` opens
`state.entropyGauge[seat]` at it after the reset. **THE LEVEL'S REST** (`HQ_LEVEL_RULES.levelHeal`): a level-up
restores HP and MP all the way — battle.js `grantXP` on the board (every progression mode; the card says so) and
the ledger at the debrief (a member whose beat crossed a level comes home `hp / mp = null` = FULL; a body dead
at the end stays DOWN). hq-party.test.js (21). Ship data.js to R2 AND Render. UNSEEN LIVE (RULE #1c): the swapped
rig under the pause menu, the opening gauge on the bezel, the mid-fight heal's pop.

## THE BAG'S TABS + NO RESTOCK + THE SPOILS (the story-mode inventory, 2026-09-23, local delivery)
The user's three: "a crap ton of items in my bag — don't restock between battles; organize the bag by tabs
(healing / banes / battle items); enemies sometimes drop items on the victory screen, rarities, no per-unit
drop rates". **NO RESTOCK** (the cause, read off the code): battle.js `syncPartyBuildsFromInputs` gives every
EMPTY loadout a potion + a mana potion + a panacea (the forge's courtesy), `hqPartyForLaunch` hands every
member EMPTY pockets on purpose, and `_partyBagBind` merged "what the unit was built with" into the shared bag —
three items a member a fight. Now the staple grant SKIPS the bag's seat (`_bagSeat` off `state.partyBag`, set
before the build) and the bind hands a unit the bag and adds NOTHING. RULE: the bag is the ONLY source of a
story fight's items — never merge a built unit's items into it. **THE BAG'S TABS**: data.js `HQ_BAG_TABS`
(all · healing · battle · banes) + **`hqBagCategoryOf(key)`** = ONE rule off the ITEM_RULES row (a typed
bane → banes; heal / mana / revive / cure / field-only / panacea → healing; else battle — the grenade's
`baneType: 'none'` is a battle item); `hqBagList(profile, { tab })` sorts by category then the shelf's order
and carries `cat`; `hqBagTabs(profile)` the counts. map.js `_hqPauseBagHtml` draws the strip
(`data-party-act="bagtab:<id>"`, `_hqPause.bagTab`), hud.js `_hrlgItemBlades` orders the battle rows the
same way and paints every row its category's colour. **THE SPOILS**: data.js `HQ_DROP_RULES` = `chance` (0.6,
the SAME for every unit — never a per-race table), `weights` (healPotion 42 · manaPotion 30 · panacea 16 ·
bane 8 · reviveTonic 4), `rarity` (common / uncommon / rare); **`hqEncounterDrops(fallen, { rng })`** (pure:
[{ race, name, types }] → { items, rows, total }; a bane is the fallen unit's OWN first type with a bane row,
none → a potion); battle.js's commit rolls `_encFallenEnemies(seat)` on a WIN and hands `drops` to
`hqPartyAfterMatch`, which puts them in the bag AFTER the fight's bag came home (a loss = nothing) and returns
`drops`; the debrief's REWARDS sheet wears THE SPOILS card under THE EXPERIENCE (`#vicDrops`, `_vicBuildDrops`,
styles-cinematic.css "THE SPOILS"); the return toast counts them. Tune the table, never the roller.
`npm test` runs hq-party.test.js (27). Ship data.js to R2 AND Render. UNSEEN LIVE (RULE #1c): the tab strip's
fit on the pause frame, the card's stagger, the category colours on the blades.

## THE ONE-WAY DOOR — the story-mode capture mechanic (CAPTURE_PLAN.md, 2026-09-23, docs only)
`CAPTURE_PLAN.md` is THE doc for capturing enemies in story mode — read it before building any of
it. The rule it sets: a CAPTURE DOOR is a bag ITEM (never a spell, never Online / Practice) placed
on an EMPTY tile by the door gun's shot; an enemy that ARRIVES on it by any means (a step in THE
CHAIN REACTION after the fuses) is HELD in the void (realm-shielded, the `exited` status's shape)
under a DETERMINISTIC seal time shown as pips (§2.3, no roll); its allies break the door (a structure
attack) to free it, the seal makes it SEALED (off the board, counted gone for Wipeout), victory
enlists every sealed / held unit into THE PARTY, else the roster (a synced `hq.captured` ledger the
server unions into `unlockedUnits`), else a bounty. §5: every encounter is at least two bodies; THE
SWARM (6–8 low-level bodies + 1–2 elites) is the last phase.
**Phase 0 THE RULES built 2026-09-25** (`capture-door.test.js`; the full list is CAPTURE_PLAN.md §8): `CAPTURE_RULES`
+ `captureSealFor` in data.js, four story-only door items (three tiers + ONE tuned door — §7.3's default), the bag's
DOORS tab, the `captured` / `sealed` statuses, the synced `hq.captured` ledger, `hqCaptureEnlist`. `hqPartyUnlocked`
now counts captured races as owned (the prune keeps them). The `story: true` gate lives in both normalizers
(`_storyLoadoutOn`), the forge list and the random CPU loadout. hud.js's `_catOrder` does not know 'doors' yet
(Phase 2 adds it with the item row).
**Phase 1 THE DOOR ON THE BOARD built 2026-09-25** (`capture-board.test.js`; CAPTURE_PLAN.md §8 lists every hook).
battle.js "THE ONE-WAY DOOR" block: place / take / hold tick / seal / break / match end; a SEALED body leaves
`state.units` for `state.sealedUnits` and rides `state.captures` to the commit's `hqCaptureEnlist`. The user's
answers (§7): a captured race is owned at once (isUnitOwned reads the captured ledger), natives never capture the
party (`CAPTURE_RULES.playerOnly`), no healing a held unit, a lone enemy seals at the round's end. Next: Phase 2
THE DELIVERY (the ITEMS row, the tile menu, the gun, the look).
**Phase 2 THE DELIVERY built 2026-09-25** (`capture-delivery.test.js`; probe `playtest_capture.js`). The door reaches the
player: the ITEMS row (doItem's `captureDoor` branch, a tile aim reading PLACE THE DOOR, the painter lights
`captureDoorLegalTiles`; the row greys with the reason), the TILE MENU row per door in the bag (best tier first;
out of reach → `findCaptureDoorApproachTile` + `_moveThenCaptureDoor`, the board click does the same), the tuned door
auto-tunes to the type of the enemy nearest the tile (`captureDoorTuneFor`). THE LOOK: `_buildDoor3D`'s capture
dress (leaf open 150°, jamb lamps in the owner's / the type's colour, T2 a second pair, T3 the vault leaf, the void
pane + violet rim while holding, the plate with hits + hold pips + the captive's name; no standing PointLight — a
light-count change recompiles every shader), the door held back until the comet lands (`door._revealAt`), the held
body's model hidden (`_updateEnemyConcealment`), and five recipes `raceCaptureDoor:open / take / seal / break / fold`
in three-vfx-effects.js (pooled flash lights, sparks, rings, the recall comet on the seal). Next: Phase 3 THE AI.
**Phase 3 THE AI built 2026-09-25** (`capture-ai.test.js`; live probe `playtest_capture_ai.js`). ai.js "THE ONE-WAY DOOR"
block (`CAP_TUNE`, beside aiHazardPenaltyAt): natives never WALK onto or THROUGH a door that would take them
(`_aiMoveTiles` drops every tile whose engine `findMovePath` crosses it — every scorer reads it instead of the raw
`TargetQuery.moveTiles`; the execute `move` case refuses such a walk as a last gate); ending on one costs 260 × (1 + the
seal steps the body would lose), ×2 for its team's last free body, and 60 / 20 one / two tiles off it in a line (×0.35
with no hostile pusher on the board) — through `aiHazardPenaltyAt`, so tileDangerCost, the safety moves and the final
ranking all see it; a teleport / dash / swap landing on it and a rally pull beside it are refused, a shove whose collision
would slide an ally in costs 220 (`_capSpellFeeds`); a HELD ally leaves `v.allies`. THE RESCUE: a swing at the door
holding one of ours (`_capDoorAttacks` in scoreAttacks, the joint move×attack search, a `free_captive` move goal) is
worth the ally's kill value ÷ the door's hits, ×1.6 / ×1.25 at 1 / 2 seal rounds left, + half the worth for the
breaking hit, + focusCommitBonus when the team can break it this round, + half the worth when no round is spare,
×0.25 when it cannot fall before it seals; an empty door is a spare 30-point swing. Kill-switch
`window.EW_AI_NO_CAPTURE`. AI version `v4.12-2026-09-25-capture-door`. Next: Phase 4 THE PRIZE (server union, debrief).
**Phase 4 THE PRIZE built 2026-09-25** (`capture-prize.test.js`). After a WIN every sealed native goes through
data.js `hqCaptureEnlist` in the encounter commit (battle.js): THE PARTY (a free slot, race not in the party — at the
party's level), else THE ROSTER (a race the account did not own: the captured ledger is the claim), else A BOUNTY
(`CAPTURE_RULES.bounty[tier]`). THE BOUNTY LEDGER: `hq.bounties = { 'YYYY-MM-DD': [t1, t2, t3] }` (local door.hq +
the synced blob; per-tier max per day, `bountyPerDay` 12, the newest `ACH_MERGE_CAPS.bounties` 64 days kept) — the
commit credits the local mirror, server.js /api/progress/sync pays the ledger's growth (`hqCaptureBountySyncPay`,
beside the finds' Hazard Pay; idempotent, pays on the first sync). THE SERVER UNION: `getOrBackfillEconomy(player,
progress?)` → `unionCapturedUnits` adds every race on the synced `hq.captured` ledger to `unlocked_units` (persisted —
the ranked party guard and the purchase's "Already owned" see it; data.js `hqCapturedUnlockUnion`). THE MIRROR:
profile.js `localCaptureUnit(race, profile?)` (the commit adds a new race to p.account.unlockedUnits) and
`_unionCapturedIntoMirror` (backfillProfile + `_syncEconomyToLocal` keep ledger races over a server overwrite).
THE CAPTURES card: battle.js `_vicBuildCaptures` into index.html `#vicCaptures` under THE SPOILS (portrait, name +
race, JOINS THE PARTY · LV n / ON YOUR ROSTER · OWNED, NEVER BOUGHT / BOUNTY +n, the door's tier; teal
`.vic-cap-*` in styles-cinematic.css). The return toast (map.js) adds "… JOINED THE PARTY · … ON YOUR ROSTER ·
CAPTURE BOUNTY". Trust note: the captured ledger is client-written (story fights run client-side), so a hand-edited
blob can claim a race; the bounty is bounded by the daily ceiling. Next: Phase 5 THE ECONOMY (doors on shelves, drops).
**The user's fixes after Phase 4 (2026-09-25, token 20260925-capture-06-cors):** a capture keeps the level it was
fought at (`hqPartyEnlist` `spec.lvl`); the PLAYER picks a tuned door's type (tile menu row per type, the pick in
`window._ewCapDoorType`; no more nearest-enemy guess); the Room 911 hatch sells all four doors and `hqCaptureDoorIssue`
puts 3 One-Way Doors + 1 Tuned Door in the bag once (`door.hq.capIssue`).
**Capture Phases 5 + 6 (2026-09-25, token 20260925-capture-07-cors):** doors are never loot (the user) — the shop and
the one-time issue only; a brand-new profile gets the issue at its first party filing (`hqPartyEnsure` →
`hqCaptureDoorIssue`). Never one enemy: `HQ_LEVEL_RULES.group.solo [1, 2]`. THE SWARM: `HQ_LEVEL_RULES.swarm` — a roaming
group's second coin (or a lone native's strike, the same coin) makes it 6–8 bodies: the target + the rest ONE race drawn
from the room's natives (`hqRoomNatives`; the user, rev 2 / token -08: "attack a ghoul and a swarm of skeletons show up,
or more ghouls"). The room's sub says A SWARM OF n (the room still walks 2–3), 1–2 elites at the encounter level, the
grunts 4 under the party level, all on the board (no enemy bench), every turn animated in full (the user rejected the
turbo: "why would I want the player to experience a dev tool"). CAPTURE_PLAN §8 has the hooks; test `capture-swarm.test.js`.


## THE XP RULE + THE CURVE rev 2 (2026-09-30)
The user: "the only thing that should reward exp points are kills, victories, and successfully capturing enemies; my units
level up way too fast; every unit should offer the same exp, based on level; a standard curve, easier at first and harder to
get to 100, like pokemon; level up during battle; heal on level-up mid-battle or after the match, whatever you think is best."
**THE CURVE** (data.js `XP_CURVE` { k 1, exp 3, v 2 } → `xpThreshold(L)` = L^3, Pokémon's medium fast; battle.js
`XP_THRESHOLDS` now reads `xpThreshold`). **THE KILL** (data.js `KILL_XP` { perLevel 10, gapExp 2.5 } → `killXpFor(v, k)` =
floor(10 × v × ((2v+10)/(v+k+10))^2.5); battle.js `computeKillXP` calls it): no race yield (`getRaceXpYield` unused now), no
boss ×1.5. A level costs ~3L² against a ~10L same-level kill: 1.8 kills a level at 5, 3.3 at 10, 6 at 20, 15 at 50, 30 at 99;
~160 fights (3 foes, 4 on the board) from 5 to 49, ~660 to 99. **THE RULE**: battle.js `XP_REASONS` { kill, capture } —
`grantXP` drops every other reason (damage, heals, buffs, rounds, casts, ASSISTS, objectives: the call sites stay, they pay
nothing). **THE CAPTURE** pays the capturer a kill live at the seal (`captureDoorSeal` → grantXP 'capture'; CAPTURE_RULES.xpShare
1) and counts in the victory pool like a fallen native. **THE VICTORY SHARE** unchanged in shape, `share.poolMult` 0.5.
**THE HEAL** (the call made for the user): `HQ_LEVEL_RULES.levelHealBattle` false — a level-up in battle adds only the level's
HP / MP growth (the _recomputeStatsForLevel delta), the full heal waits for the debrief (`levelHeal`, as before). **OLD LEDGERS**:
`hqPartyNormMember` re-seats a member without `xpCurve` 2 at its stored level's new threshold (keeps the level, loses the bar).

## THE FAINTED LEAD (2026-10-06)
mondo: a grey in slot 1 at 0 HP was still the walker. Cause: `hqPartyLead` = `members[0]` with no DOWN check, and the
commit (`hqPartyAfterMatch`) never reordered. Fix (data.js `hqPartyDownBack`, run on every `hqPartyRecord` read, in the
commit and in `hqPartySwap`): when slot 1 is DOWN and anyone is fit, the fit keep their order at the front and the down
drop to the back in theirs. Whole party down = untouched (loss / ward flow). The commit sets `leadChanged`, the return
toast says "X LEADS THE PARTY"; a swap of a DOWN member into slot 1 is refused (`reason: 'down'`).

## ONE OF EACH — no team fields the same unit twice (2026-10-20)
mondo: "disallow more than one of the same unit on a single team. In the story mode, i guess make it to where you cant
capture a unit you already own. For PvP, make sure the random buttons and ai sims also dont allow more than one of the
same unit on a team". A unit = its race (units are named after their race; a gender or a creator look is the same unit).
- state.js `teamDuplicateRaces(races)` is the one read. `randomizeIdentity(ownedOnly, forceRace, exclude)` skips
  `exclude`; `randomizePartyIdentities` passes the races already rolled, so 🎲 ALL, the VS-CPU opponent roll, Dev Sim,
  AI training (`_mirrorRandomizeTeams`) and the Balance Lab never repeat a race. A pinned pool (`_hqCpuPool`, the story's
  enemies) keeps its order: story swarms / encounter groups are untouched. battle.js `randomizeUnitSlot` (🎲 ONE)
  excludes the other slots. `ownedRaceForSlot` / `cpu3DRaceForSlot` take the taken races (default parties, + SLOT).
- party-builder.js: the wall greys a race another slot holds ("ON TEAM", click refused with a toast); a sheet saved
  before the rule keeps its slots (never rewritten) but they wear a red TWICE badge, the archive / LOAD rows say
  "TWICE: X", and SEAL YOUR FATE / START refuse it. THE PICK (choose N of a bigger sheet) refuses a second of a race.
- map.js Squad Desk: `_sqTwice(t)` — a team whose deployed members repeat a race says "Same unit twice: X · Edit the
  team" and Deploy is disabled; THE PICK opens on the first different races and refuses a second one.
- battle.js `captureRaceOwned(unit)`: `captureDoorCanTake` refuses a race the account owns (data.js `hqCaptureOwned`:
  starters, bought, captured before) or one another door holds / sealed this fight. The door is open floor for it (no
  stop, no hold); arriving on it shows "🚪 ALREADY OWNED" once. ai.js reads the same rule through captureDoorCanTake.

## THE TUTORIAL PLAN — fixes + the new core tapes (2026-10-23, PRs #431 + this one)
mondo approved the tutorial review (https://claude.ai/artifact/D2f39zkciSXETotan9x8Tw). PR #431: the ABILITIES gate
(ui.js `_tutActionAllowed` with no spell id opens the list), the eleven stale lines, no random weather or celestial
event in a lesson unless it sets `weather: true` (`window._tutWeatherOff`, state.js spawnWeather / rollSkyEvent), the
coach top-left and click-through (fades while aiming), the shelf footer's npm-test line gone.
This PR — THE CORE is now 8 tapes, the optional shelf renumbered 9-13:
- Tape 4 HEIGHT, JUMP, CLIMB, FLIGHT (was THE HIGH GROUND; Holo Sim): riser + downhill shot, the JUMP stat, the Grey
  (JUMP 1, ranged) presses 🧗 CLIMB onto the z7 pylon (goal `climb`), the Angel presses ⬇ LAND then ⬆ TAKE OFF (the
  flyer's own 1 AP pusher, `focus.hud: 'fly'`; goals `landed` / `airborne`), next round the Grey stands on the pylon
  (`stand` z 7) and shoots DUMMY A from it (+1 reach). Dummies Unholy only so no press refunds a turn mid-script.
- Tapes 5-8 are REAL MATCHES (`cpuAi: true`): Stonehenge Arena 10×10 (the playtests' board), 4v4, fog on, weather on,
  SPD turn order, the CPU's own AI (`_tutCpuTurn` returns false). ui.js `_tutOutcome` mirrors checkWin's order (wipeout,
  Cube, Keys, + the lesson's round limit); a win → banner + the tape's finish step (goal `win`), a loss → LOST coach with
  RESTART TAPE. Mid-match starts are first-step `enter` effects: `down` (defeatUnit without the close-up, optional
  timer), `carry` (Keys into a pocket, Inspect bookkeeping), `nexus` (a held zone), `cube` (Cube HP share).
  5 THE NEXUS AND RESPAWNS (Ghoul + Demon down; goals nexus → hold across a round end → respawn), 6 WIN BY CUBE (centre
  held, Cube 20%, the refund trick), 7 WIN BY KEYS (4 carried, the 5th hidden north of the marked tile), 8 WIN BY
  WIPEOUT (two down on 3-round timers, two hurt and out of sight, gauge full: eyes on both, then the Strike).
- battle.js `_achLivePoll` stays quiet in a lesson (an Inspect had popped "Cartographer +100" though nothing commits).
- RULE (the plan's drift note): a PR that changes a function named in data.js TUTORIAL_MECHANICS re-reads that tape's
  steps in the same PR. No test, no tool.

## THE QUESTS — the quest system + the first quest (2026-11-12, mondo)
mondo: "Can we implement a quest system in the story mode? ... Our first quest i think should be walking to the training room to do
the first couple tutorials, which turns into the Catgirl appearing from a portal that forms in the room as she is chased by two shadow
beings, which you must defeat together." His spec docx (Entropy_Wars_Quest_System_Vertical_Slice_Spec) gave the system; its own first
quest was ignored on his word. Reward (his pick on the card): THE CATGIRL JOINS YOU, and in story mode she is locked until then.
R2 files: data.js, map.js, ui.js, battle.js, three-vfx-effects.js, styles-base.css.
- **Data (data.js, after the tutorial block)**: `STORY_QUESTS` rows `{ id, v, title, summary, start, stages, reward }`; a stage is
  `{ id, objective, done }` with `done` = `{ on: 'room', room }` | `{ on: 'lesson', lesson, filed? }` | `{ on: 'fight', fight }`.
  `QUEST_FIGHTS` rows `{ quest, site, room, gm, label, guest, enemies, portal, seats }`. A new quest = a row (no code).
- **Progress**: `profile.door.quests = { v, q: { <id>: { status, stage, done[], at, doneAt, reward } } }`. `questEvent(profile, ev)` is
  the ONE writer (`ev.type` hq | room | lesson | fight + outcome). A stage moves only from its own stage; only a WIN of THAT fight
  counts; the reward is stamped before it is paid. Reads: `questTracker`, `questJournal`, `questFightPending`, `questLockedUnits`.
- **The lock**: `hqPartyUnlocked` drops a quest's `reward.unit` until that quest is complete (story party only; Online / Practice and
  the account's ownership are untouched). `questGrantReward` enlists her (a full party leaves her ON CALL).
- **The building (map.js "THE QUESTS")**: `_questEvent` (one profile transaction + the toasts), THE TRACKER `#hqQuest` (the plate
  under the strip, click = the journal), THE JOURNAL = the pause menu's QUESTS command (`_hqPauseQuestsHtml`), the Range Console's
  row (`data-quest-fight`, the retry), `_questFightGo` → `_hqEncounterStart` with `L.quest` (the guest spliced in after the first
  shift, `party.questDeploy` = one seat more in `_msConfirm`; the run marker carries `quest`). `_hqEnter` fires the room event.
  Dev: `Quests.state()`, `Quests.reset()`, `Quests.event(ev)`, `Quests.fight(id)`.
- **The lesson turns into the fight (ui.js `_tutFinish` → `_tutQuestPortal`)**: the tape's event; when it makes a quest fight the
  objective and the lesson came from the building, the Department's door stands up on the portal tile of the lesson's board
  (`ThreeVFXEffects.questPortal` = `_sigDoorPortal3D`), a black card covers the cut, the lesson is torn down and the fight starts on
  the same board (`window._questFightPending` keeps `_hqReturnOrMenu` from re-entering the building in between).
- **The fight (battle.js `_questFightSeat` / `_questFightArrive`)**: the guest (the human seat's one body with no partyId) and the
  enemies stand on the fight's `seats`, the door stands open on `portal`, they leap out of it, the camera opens on them. The commit
  files the outcome (`questEvent`), `_hqEncounterResult.quest` carries the changes home for the toast.
- **The first quest** `orientation` (title ORIENTATION until mondo names it): walk to Room 64 → Tape 1 (a tape already filed
  counts) → Tape 2 (must be played: the portal opens at its end) → `orientation_portal`: the party + the Catgirl against two Shadow
  Entities on `prebuilt_training`, TDM, story rules.
- The lessons, their steps and TUTORIAL_MECHANICS are untouched. VS-CPU only (RULE #2 has nothing to relay).

### THE FIRST QUEST HOLDS (2026-11-12, mondo: "I shouldnt have anyone at all in my roster except for me (door agent). The whole quest is about getting a first party member")
- A quest row may carry `holds: { party, range }`; `questHolds(profile, key)` is true while that quest is not complete.
- `party`: `hqPartyUnlocked` returns only what the doors sealed, so the first filing is the officer alone and the prune relieves
  the starters from a party filed earlier. Online / Practice / ACCT_STARTER_UNITS untouched. After the quest the account's units
  are on call in the pause menu as before; nobody but the reward joins by itself.
- `range`: map.js `_hqConsoleTerminal` returns false for the Range Console (the tapes' panel shows, never the terminal with its
  game modes and party builder) and `_hqTrainingHtml` leaves out SPARRING / PRACTICE.
- THE FREE STARTERS STAY LOCKED (same day, mondo: "They should stay locked until later"): in `hqPartyUnlocked` a unit in
  ACCT_STARTER_UNITS counts only once a finished quest rewarded it (`questRewardedUnits`) or a door sealed it. Bought units stay.
  A later quest hands one over with `reward: { unit }`.

### THE TUTORIAL GATE, EVERY BUTTON (2026-11-12, mondo: "if its telling me to move then everything besides move needs to be greyed out")
- The step's `allow` list already blocked the actions and greyed the mapped rows (ui.js `_tutFilterBlades`); END TURN, BUILD,
  the pushers and the unmapped rows (climb, tactics, escape) had stayed lit and a press did nothing.
- Now: hud.js greys END TURN, BUILD and every pusher with LATER through `window._tutVerbOk` / `_tutToolOk`; climb counts as move;
  battle.js `setActionMode` asks `_tutModeOk` (keyboard shortcuts). Land / Take Off pushers keep their own state (scripted steps).
- Tape 1: `scope` allows only attack, `guard` only guard. Other tapes still allow MOVE beside the taught action where the unit
  may need to step into range (not walked through; tighten per tape with a playthrough).
- THE MIDDLE, THEN THE CORNER (2026-11-12, mondo): a read-and-continue panel (ack step, LESSON COMPLETE, LOST) gets `.center` (centre screen, z 99990, dimmed board, bigger text); action / watch steps and the quest portal card keep the corner. ui.js _tutRender, styles-base.css '#tutCoach.tut-coach.center'.
- THE AIM TIP (2026-11-12, mondo): a lesson step may carry `aim: { <actionMode>: html }`; while that mode is armed the coach shows
  it under the body and does not fade (ui.js _tutPoll, `#tutCoachAim`). Tape 1 MOVE: "Yellow tiles are ones you can attack from."
- THE QUICK LISTS (2026-11-12, mondo): a clicked enemy / ally / square list keeps only the rows the step allows
  (hud.js `_tutQuickRows` over the three `_compute*Actions`, ui.js `_tutQuickOk`; a row that walks first needs MOVE allowed too).
- THE MOUSE COMES BACK (2026-11-12): ui.js `_tutFreeMouse` releases a pointer lock at a lesson's launch and (every poll) while it boots, is finished, or a panel waits for CONTINUE; the HQ walk's late lock had stayed on the shared canvas between Tape 1 and Tape 2 (not reproduced headlessly).
- Tape 2 'press' step: aim tip on ATTACK (green, `aim: { attack: { t, c } }`: a tip may be a string or {t: html, c: colour}) says the green ! = super effective and basic attacks follow the type chart; the step's say now reads 'A green ! on a target row marks a weakness' (was 'means the refund is guaranteed', untrue on that step: the press is already spent).

### THE FIRST FIGHT'S TEAM + THE ONE TARGET (2026-11-12, mondo)
- "my team for the first fight should be me (door agent), agent locke (also door agent, level 25 or something, on auto), and
  catgirl": QUEST_FIGHTS rows take `allies: [{ race, name, level, tactic, gender? }]` (data.js `questAllyMembers`). map.js
  `_hqEncounterStart` seats them after the first shift, the portal guest after them; battle.js `_questFightAllies` /
  `_questFightAuto` put each on its Tactic (matched by no partyId + race, like the guest). Nothing of theirs is written back.
- "it gives me bigfoot and honda civic out of no where": a party filed before the starters were locked was pruned only on a NEW
  filing. map.js `_hqPartyLaunch` now runs `hqPartyPrune` before every story fight.
- "nothing stopping me from smiting dummy A ... no way to progress": a lesson step may name its target, `only: '<unit key>'`
  (an attack goal's `target` counts too). ui.js `_tutTargetOk` (engine gate in battle.js attack + spell, nudges) and
  `_tutTargetIs` (hud.js: the target list and the clicked-unit quick list show only that target). Set on Tape 1 `scope`,
  Tape 2 `cast` / `press` / `resist`.

### AGENT LOCKE IS HERSELF (2026-11-12, mondo: "i thought agent locke was a woman? ... She already has her own model. She walks around in the DOOR HQ")
The first fight's ally (PR #1207) was a generic Door Agent with the race's default look: WRONG. Agent Locke is the story's own
character (DOOR_STORY.md "Agent Locke", data.js DOOR_CAST.locke, sprites.js DOOR_CAST_MODELS.locke). Now the ally row is
`{ race: 'door agent', gender: 'female', cast: 'locke', ... }`: `cast` rides as `meta.appearance = { cast }` (data.js
questAllyMembers), state.js keeps it on the unit (it is NOT a creator look: normalizeCharacterAppearance returns null for it),
and sprites.js getRace3DModel returns DOOR_CAST_MODELS[cast] plus the race row's `hold` (the gun) + `basicAttackKind`.
state.js keeps it through the party repair too (rebuiltMeta). battle.js _questFightAuto sets it again as a backstop. Off switch: window.EW_DISABLE_CAST. Any quest ally can use `cast`.
LESSON: a name mondo uses is an EXISTING character until DOOR_STORY.md / DOOR_MASTER.md / DOOR_CAST say otherwise. Search those first.

### NEXT TAPE from the Range Console: the black board (2026-11-12, mondo)
"the second tutorial shows an all black screen, HUD and everything still there and responsive but nothing showing on the board."
Cause: NEXT TAPE / RESTART on a lesson started at the Range Console (`_tut.from === 'hq'`) tore the lesson down through
backToMainMenu, whose way home (map.js `_hqReturnOrMenu`) re-entered the building (`_hqEnter`, from 'return'); the next lesson's
match started in the same breath, under the building's load, and the building then owned the canvas: the board was never drawn.
Seen on WebGPU (headless Chromium, SwiftShader): DOOR HQ > Room 64 > Tape 1 > NEXT TAPE = canvas 0,0,0 with the HUD up; the same
two tapes from the main menu shelf draw fine. Not the Entropy Style (still black with the style Off) and not PR #1215 (his console's line
numbers were the build before it). Fix: ui.js `_tutChain` sets `window._tutChainPending` round the teardown and `_hqReturnOrMenu`
returns early on it (as `_questFightPending` does for the quest's fight); a lesson that cannot start falls back to `_hqReturnOrMenu`.
Harness note: a real WebGPU canvas in headless Chromium here needs `--enable-unsafe-webgpu --use-webgpu-adapter=swiftshader
--use-angle=swiftshader --use-vulkan=swiftshader --enable-features=Vulkan --disable-vulkan-surface` (without the Vulkan pair the
swap chain's shared image cannot be made and the device is lost every second); one WebGPU browser at a time.

### THE CUTSCENES — the director + C · THE AMBUSH (2026-11-12, mondo: "cinematic, think like a director in terms of shots, framing, composition, using the camera as a character ... should include subtitles, no voice audio yet")
The plan of record (the 6 scenes A-F, his decisions, HIS lines word for word): the Claude Doc "Entropy Wars Quest System and First
Quest Cutscene Plan" (https://claude.ai/artifact/Dsf1QbZQmTCroHe7XZLvG8). Storyboards he approved: project files
`first-quest-cutscenes-20261112/storyboard_[B-F].jpg` (his two changes: B4 Locke on the far side of the TV cart; F the player alone until F4).
- **In engine, never a film**: a scene plays on the live game with ROLES (`player` = the officer he made, `locke`, `guest`, `foe1/2`),
  so the created character and the party are always in it.
- **The rows**: data.js `STORY_CUTSCENES` (`storyCutscene(id)`). A row = BEATS; a beat = ONE SHOT that opens with a cut:
  `dur` (a spoken beat holds its reading time when left out), `shot { look, from, az, el, h, dist, over, fov, track, to }`,
  `say { who, text }`, `act [{ at, do, who, ... }]`, `slow { at, scale, ms }`, `hold` (a click cannot hurry it). Shots are written
  against SUBJECTS (`unit:<role>`, `seat:<role>`, `portal`, `tile:x,y`, `{ mid: [..] }`), lengths in BODIES (1 = a standing body, 1.75 m: `ThreeRenderer.bodyUnit()`); `from` = a
  second subject the angle counts from (`over` = that far behind it: the over-the-shoulder), so a row fits any party and layout.
- **The director**: three-camera.js `EWScene.play(row, host, onEnd)` on THE SCRIPTED EYE (`EWCine.enter({ script: true })` +
  `EWCine.pose()`: no panel, no mouse capture, no keys of its own). Overlay `#ewScene` (styles-cinematic.css): letterbox 12vh,
  the words bottom centre (black, white outline, the speaker over the line), HOLD ESC TO SKIP. A line holds 0.06 s a character
  (1.6 s least); click / SPACE / ENTER moves on. The grammar is the spell camera's (a beat cuts in, a move changes one thing).
  The HOST is the scene's hands: `unit`, `point(ref)`, `act(a)`, `slow()`, `finish()`. Dev: `EWScene.state()`, `.next()`, `.stop()`.
  Off: `window.EW_NO_CUTSCENES` (the old portal arrival plays).
- **C · THE AMBUSH** (`orientation_ambush`, QUEST_FIGHTS.orientation_portal `scene`): plays on the fight's OWN board before its
  first turn, in place of the dash-in / `_questFightArrive` / the arrival crane (battle.js `_questSceneRow/Hide/Host/Play`). Every
  body is already on its seat in the engine; Kit and the two Shadow Entities are only hidden (`window._ewSceneHid`, the renderer's
  unit sync) until the scene brings them out of the portal. Six shots: behind the recruit's head as the portal forms, Locke
  ("That is not part of the training."), Kit bursts out low at the lens, the two shapes come through, Locke and the recruit
  ("Unauthorized doorway. Recruit, on me. Orientation is over."), the pounce at quarter speed from behind Kit, then a HARD CUT
  to the fight's frame. `finish()` (the end and a skip alike) unhides everybody, drops a leap still in the air
  (`ThreeRenderer.cancelJumpTween`), the slow motion (`clearTimeWarp`) and shuts the portal (`_sigRun` `skip`), then
  `encounterOpening(() => maybeAdvanceTurn())`. ui.js `_tutQuestPortal`: a fight with a scene skips the lesson-board portal (the
  portal forms IN the scene) and the black cover lifts as the scene starts. Viewer-local, VS-CPU only: nothing relayed.
- **Found on the way** (all on screen, headless): a match starts a few frames before its 3D board (the scene waits for
  `ThreeAnim.isActive()`); the match start sweeps effects made in its first moments (the host watches the door and stands it up
  again); the fog / the Shadow Realm hid the Shadow Entities (`window._ewSceneCast`: a scene's cast is drawn whatever the fog
  says); the HUD is rebuilt under a scene (`.ew-scene-hid` sweep 4x a second); and THE CARRIED BODY: `_rigRescale` scaled by
  `ts` alone, so the walker's body carried onto a 3.5 m-square board stood TWICE the size of Locke and Kit (rig `bodyK` now).
- **Rev 2 (2026-11-13, PR after #1244, mondo: "a little laggy, especially the first part ... replay just the cutscene ... the
  portal to form in the air, which a door emerges from, which swings open and catgirl jumps out, she does the injured/getting up
  animation from battle, then the shadow entities pounce forward out of the door, and they spawn right in front of you ... the
  floating portal door can just be a prop ... when you defeat the shadow entities the portal closes")**:
  THE AIR DOOR = three-vfx-effects.js `_sigAirDoor3D` (`questAirDoor`: a portal of two turning rings in the air, `emerge()`,
  `open()`, `close()`), sized to the bodies, owned by battle.js `_questDoor` (`_questDoorUp/Watch/Drop`): it stands for the whole
  fight, is stood up again if swept, closes when no enemy stands, drops with the fight. Actions `portal` / `door` / `open`;
  `out` leaps from the door's sill and `knock: true` = the board's knockdown + get-up (Kit). The Shadow Entities' seats are
  (2,5) (3,5), one open square from the recruit and Locke; they come out of the door in the slow-motion beat and the cut
  lands them there, facing the party. THE WARM-UP: a scene opens on black and starts its clock once 12 frames run under
  45 ms (0.4 to 3 s). THE REPLAY: pause menu > QUESTS, a finished fight stage with a scene shows REPLAY (map.js
  `data-quest-replay`, `_questFightGo(id, { replay: true })`, console `Quests.replay()`); the party's own Catgirl sits it out.
- **Rev 3 (2026-11-13, mondo: "tension building shot, after kit falls out of the door. The camera needs to slowly zoom in on
  the door, ominous smoke and energy emanating from it, then all of a sudden the shadow entities jump out, like a jump scare ...
  The shadow entities are floating at different heights ... The portal+door should be floating higher")**: 7 beats. C5 THE
  TENSION = a 5 s push-in on the door (dist 8.5 to 3.2 bodies), action `menace` (`off: true` ends it) = the air door's
  `menace(on)`: the doorway light dies to a black-violet void, black smoke rolls out and down, sparks crawl the frame, the
  rings bruise to violet and spin up over 3 s; the two `out` leaps fire in the beat's last 0.35 s (the jump scare), C6 lands
  them in slow motion. Locke's closing line is his new one ("Alright rook, you're officially hired. Your first shift starts
  now."). The height bug: a cut leap left the body in the air; three-renderer.js `cancelJumpTween` now LANDS the leap.
  The sill = battle.js `QUEST_DOOR_SILL` (1.0 body off the floor).
- **THE STAGES AFTER THE FIGHT (2026-11-13, build step 2, the part with no HUD)**: ORIENTATION has 6 stages now: after the
  fight `desk` ("Escort the Catgirl to the front desk.", `done: { on: 'talk', who: 'rhonda' }`) and `office` ("Walk to your
  office.", room `office`). New in data.js: stage end `talk` (map.js `_hqNpcPanelHtml` files `{ type: 'talk', who }` when a
  cast member's panel opens), `reward.at` (the stage whose end pays the reward: Kit joins at the desk, not at the win;
  questLockedUnits / questRewardedUnits read the `pr.reward` stamp), `holds.until`, and a cast spot's `after: { quest, stage }`
  (Kit's chair at the counter is empty until `desk` is done). Scenes D / E / F will hang on these stages. The world flag is
  the existing `hqStoryFlags` / `hqStoryFlagSet` (profile.door.hq.flags): `office_door` goes there with scene F.
- **SCENE D, THE AFTERMATH (2026-11-13)**: data.js `STORY_CUTSCENES.orientation_aftermath` (8 beats: his 6 shots, the two long
  speeches over two cards each; his lines word for word) + QUEST_FIGHTS `after` / `afterSeats`. battle.js `_questAfterPlay`:
  finalizeMatch reads the run's quest BEFORE commitAchProgress files it away, and a WIN plays the scene on the same board
  in place of the 50 ms wait before the result overlay. Roles by the ids taken at the fight's start (`er._roleIds`); the
  three are stood on `afterSeats` (someone down is on their feet for it; the record is already written). Extra action
  `walk` (who, path). A shot's `h` is the LOOK height in bodies and `el` the eye's elevation in degrees: an
  over-the-shoulder wants h ~0.85 and el 6-7, not a high h. Headless stills only; Locke's walk-out unseen in motion.
- **THE QUEST MARKER (2026-11-13, mondo on the mock-up: "quest marker looks good")**: a stage's `mark` = `{ room }` or
  `{ cast, room }`. map.js `_questMarkTick` (rAF, `#hqQuestMark`, styles-base.css `.hq-qmark*`): in the mark's room the
  target is the cast member, elsewhere the door of the room stood in that leads there (data.js `hqRouteNext`, a BFS
  over the doors' `action.room`). three-renderer.js `hq.questMark({ cast | door })` projects it. In view = a gold diamond
  over it with a black plate (NAME + metres); out of view = it slides to the screen edge with an arrow. The tracker's
  bullet is the same diamond. Hidden under a panel and in a scene. `window.EW_NO_QUEST_MARK`. Never write
  `window.fn = function () { return fn(); }` for a data.js global: the global IS window.fn (it recursed).
- **SCENE E, RHONDA LETS HER STAY (2026-11-13), the first HQ scene**: data.js `STORY_CUTSCENES.orientation_desk`; the `desk`
  stage carries `scene` + `sceneAt`. map.js `_questTalkScene` (from `_hqInteractTarget`): E on the cast member the stage
  ends on stands the officer on `sceneAt` (teleport + the body's group set by hand: the walker's tick is still under
  EWCine), plays the scene and files the talk at its END (a skip lands the same). Shots are PLACED CAMERAS, `cam: [x, y,
  z, yawDeg, pitchDeg, fov]` in the room's metres, `to.cam` to move (three-camera.js; `EWCine.unit`): the storyboard's
  own frames. Kit stands at the counter WHILE the stage is current (cast spot `during`), sits on her chair after it
  (`after`). `hq.sceneCull(on)` = nobody culled by a bind-pose sphere while a scene plays. Dev: `Quests.talk('rhonda')`.
  Headless: after a container restart the cast models took ~2 min to land; empty first shots were that, not the scene.
- **EVERY SCENE REPLAYS (2026-11-13, mondo on E: "can i not replay it? we literally added a replay system so i can check these
  things")**: the quest card (pause menu > QUESTS) lists one REPLAY button per cutscene of a finished stage, in play order
  (map.js `_hqPauseQuestsHtml`, `.hq-qj-replays`). The fight's opening scene = `data-quest-replay` (scene + fight, as before).
  Its `after` scene = `data-quest-only="after"` -> `_questFightGo(id, { replay, only: 'after' })` -> the run's `sceneOnly`
  -> battle.js `_questAfterOnly`: the board comes up, the enemies are taken off it, the aftermath plays and its end goes
  straight back to the room through `backToMainMenu` with a result stamped `sceneOnly` (no turn dealt, no finalizeMatch, no
  commit, no XP, no toast). A stage's own scene (a talk, a room) = `data-quest-stage="quest/stage"` -> map.js
  `_questStageReplay`: `window._ewSceneReplayStage = { quest, stage }` makes that stage count as current for the cast's
  posts (data.js `_hqCastSpotReplay` in `_hqCastSpotDuring` / `After`: Kit stands at the counter, Locke at the office door),
  the room is entered again (`_hqEnter` now takes `onReady`), the scene plays once its cast is in the room, nothing is
  filed, and the room is entered once more at its end so everybody is back at today's post. Console: `Quests.replay(id,
  'after')`, `Quests.replayStage('orientation', 'desk' | 'office')`.
- **SCENE F, THE OFFICE (2026-11-13)**: data.js `STORY_CUTSCENES.orientation_office` (9 beats: the approved storyboard's
  frames, his 5 lines word for word, the recruit ALONE until F4); the `office` stage carries `scene`. map.js: a stage that
  ends on a ROOM and has a scene is not filed on entry (`_questRoomSceneDue`); `_questRoomSceneGo` plays it once the room
  stands and its cast is in (`_questRoomScene` -> `_questHqScene`, the host E uses too) and the scene's END files the room
  (the quest completes there). Locke has a post in the office `during` that stage (a `during` post now wins over the
  everyday posts in `hqCastInRoom`); the scene hides her at F1, shows her at F4, takes her out under the fade.
  New in the director (three-camera.js): THE CHOICE BOX (`choice: { options: [{ label, set, clear }] }`: the beat holds
  on its shot until one is picked by click, LEFT / RIGHT + ENTER, or 1 / 2; host `choose` files the option's world flags;
  a skip never passes an unanswered choice, it lands on that beat with every action on the way done), `fade` (the second
  of a beat the picture goes to black), row `end` (where everybody is left: a skip lands the same), `EWScene.pick(i)`.
  New HQ scene actions: `place` (who, x, z, face), `show`, `hide` = three-renderer.js `hq.scenePlace(who, o)`.
  The pick is saved as `office_door_open` | `office_door_closed` (hqStoryFlags); nothing reads it yet (the door leaf
  does not stand open). Dev: `Quests.roomScene()`.
- **SCENE A, THE DROP-OFF (desert half, 2026-11-13)**: his OK on storyboard_A_desert.jpg + "when the door opens there can
  be either darkness or light inside of it" (white light chosen). data.js `STORY_CUTSCENES.orientation_intro` (9 beats, no
  lines) plays in its own scene room `intro_desert` (data.js, `sceneRoom: true, noWalkers: true`, sky `scenery: 'none'`, a
  road strip at x -6, never saved as the last room: map.js `_HQ_SAVE_SKIP`). Sedaniel's post there carries
  `live: '_ewIntroLive'` (hqCastInRoom: a spot that only exists while window[live] is truthy). map.js `_introDue()` (quest
  row `intro`, stage `walk`, flag `intro_seen` unset) sends a story entry from the menu into the room first; `_introStart`
  waits for Sedaniel + the officer's clips (`hq.sceneReady`), plays the scene, files `intro_seen`, enters the foyer.
  Replay: quest card button REPLAY THE DROP-OFF (`_introReplay`, `Quests.intro()`), back to the room it was asked from.
  Renderer: `hq.sceneDoor({x,z,face} | {open,ms} | {remove})` stands the main menu's free-standing door (`_introBuildDoor`,
  seal + CROSSING sign on its local -Z = `face: 0` shows them to a camera south of it) with an unlit white sheet + lamp
  in the doorway that come up with the swing; scene action `door`. `hide`/`show` of the player is held every frame
  (`_scenePlayerOut`). `scenePlace` now cancels a running `sceneWalk` of the same body. `hq.dev.playerAnim()` = the
  officer's clip. Off switch: `window.EW_NO_INTRO = true` (harnesses that enter story fresh need it). My picks: daylight;
  a passenger-side travelling shot instead of the windscreen (Sedaniel's glass is solid). NOT BUILT: the elevator descent
  + the lift doors on the foyer (needs his OK on frames first).
- **THE ROAD'S LINES (2026-11-29)**: mondo "The opening cut scene has no lines on the road". `intro_desert` `terrain.marks`: a white line down each
  edge (x -8.15 / -3.85) and a dashed yellow middle line (x -6, 1.75 m dash every 3.5 m), the Desert highway's own paint (bake-desert.js YEL / WHITE,
  14 cm). Data only; proof `/mnt/project-files/intro-road-lines/`.
- **THE DROP-OFF, HIS NOTES (2026-11-13)**: "I am already standing by the door before sedaniel drops me off" = the walker's
  tick re-showed the body every frame; `_scenePlayerOut` is now read inside `_hqTickChars`, and `_introStart` hides the
  officer while it waits. "He is also too small" = a unit's battle size; `place` takes `scale` (Sedaniel 1.45 = 1.4 m tall,
  4.2 m long; held for the room's life). "shake my head no after he drives off" = `place` takes `clip` + `ms` (the officer
  plays a rig clip once: `hqNo`, UAL2 Idle_No_Loop) in the close-up A8. `hq.sceneReady(who)` also wants the model's meshes.
- **SCENE A, THE RIDE DOWN + THE FOYER (2026-11-13)**: his OK on storyboard_A_elevator.jpg + "just get rid of the front
  door and make the lift the front door": the foyer's `street` door (south wall) is now `proc: 'elevator'`, label THE FRONT
  LIFT, still sealed (id kept: the evacuate button lands at `foyer@street`). After the desert, map.js `_introStart` chains
  `sceneIn('car', 'orientation_ride')` (the building's own car; act `shaft` = hq.sceneShaft(k), the shaft window's speed,
  minus = the landings rise past = going down) and `sceneIn('foyer', 'orientation_arrive')` (act `door` with `id` =
  hq.sceneDoor({ id, open }): a ROOM door held open, locked or not, its cross braces hidden while held; the recruit steps
  out to (0, 0.9) and keeps the walk). No foyer (`_hqArrivalRoom()` not the foyer) = the ride, then the hall. A replay
  plays all three and goes back to the room it was asked from.
- **SCENE B, THE TV CART (2026-11-13)**: data.js `STORY_CUTSCENES.orientation_tv` (12 beats, his lines word for word,
  the two long ones over two cards); it hangs on the `walk` stage (`scene`), so it plays the moment the recruit first
  stands in Room 64, and the stage's `then: { lesson: 'first_steps' }` starts Tape 1 when the scene ends (map.js
  `_questRoomScene` -> `_tutorialStartFromHq`; a replay never starts the tape). The recruit is sat at the desk in front
  of the cart (`place` with `sit`), Locke wheels the AV cart in from the west (`props`: three-renderer.js
  `hq.sceneProps({ keys, near, r, at, ms, light })` slides the room's own `decor_av_cart` + TV + VHS models from an
  offset back home; `walk` = `hq.sceneWalk`) and stands on its FAR side (his storyboard note), the TV snaps on (a point
  light on the tube) and the picture goes to black. Locke keeps a post by the cart through `walk`, `tape1`, `tape2`
  (`during.stages`, `hqCastSpotStageIs`). Row `cast` = the only cast people drawn while the scene plays (`hq.sceneCast`).
- **HIS NOTES ON E + F (2026-11-13)**: (1) NOBODY WALKS INTO A SCENE: `hq.sceneCast(ids)` is now held for the scene's length
  (`_hq._sceneCastIds`, `_hqSceneCastApply` every frame after the rounds), so a walker or traveller that comes in by a door
  mid-scene is out the same frame; scene E got `cast: ['rhonda', 'kit']`. The office is `noWalkers: true` (data.js room row:
  hqRoomCrowdCap 0, hqRoomPopulation n 0, no traveller arrives); the janitor's own post there stays (story cast), the scene
  hides him. (2) FACES: shot `eye: { who, dy }` = the camera's height is that body's head + dy (`hq.sceneHead`, the Head bone,
  re-read every 400 ms while the scene plays); Kit's two close-ups and the keys shot use it. (3) THE KEYS: E6 is on the
  recruit's face and plays the battle's key celebration in the room (act `key` -> `hq.sceneKey` -> keyPickupFx `opts.at`).
  (4) KIT IS THE CATGIRL: sprites.js CAST_CREATOR_LOOKS.kit = `{ race: 'catgirl' }` (getCastLookModel returns the race's own
  model: the remade look, else the saved look, else its rig); DOOR_CAST_MODELS.kit (the old placeholder) is only the fallback.
  (5) THE RECRUIT WALKS OUT: a WON quest fight stands the officer back up on 1 HP (battle.js `reviveYou` ->
  hqPartyAfterMatch), and while a quest marked `officerUp` (ORIENTATION) is unfinished hqPartyRecord keeps the officer up
  and in slot 1, so a save where the fight already dropped him heals on the next read (no second Catgirl in scene E).
- **HIS 14 NOV NOTES ON B, D, F (2026-11-14)**: B: the VHS deck + tape are cut to real size (training props `span` 0.34 /
  0.19); "Welcome..." and "Under my watch..." frame the TV and Locke centred; "I'm Agent Locke..." cuts to a straight-on
  close-up of her face (`eye`). The TV no longer loses its picture: act `screen` = three-renderer.js `hq.sceneScreen({ x, y, z,
  w, h, face } | { off })`, a static plane on the tube's glass (rolling band, repainted every 45 ms; the old scene point
  light is gone); row `end` turns it off. D: Locke faces the Catgirl on the line before, turns to the recruit on "You stood
  your ground"; Kit: "Deportation? No! Please. You can't send me back." / "Those monsters... destroyed everything."; Locke:
  "The rules are the rules." E: the keys shot no longer bobs: map.js `eyeFit` fits a shot's `eye` height once, before the
  beat plays, never again while it is on screen. F: no floating door text in any scene (`hq.sceneCull(true)` hides every
  `hq_plate`); new opening: a low shot of the recruit's legs walking in by the egress door, two slow pans over the desk,
  bed and sink, the recruit walks forward to camera, Locke comes in behind him on "Your office. Hope you like it." (him in
  front, the door and locks behind), then he turns to her for the rest.
- **HIS 15 NOV EDITOR NOTES (2026-11-15, export Entropy_Wars_Cutscene_Notes_20261115-1300.json)**: the standing camera
  rules he gave are in team memory `cutscene-camera-rules` (a cut changes the angle >= 30 degrees, walks never slide, turns
  are smooth, a push centres on its object, a line said walking away is shot from the listener). What changed:
  A1 `shot.sky: true` = map.js `skyFit`: the first frame aims at ThreeRenderer.getSkyLightDir('hq') (sun by day, moon by
  night), then tilts down to the car. THE HOLLOW-CORE DOOR IS DELETED (his "delete this door and replace it from
  everywhere"): catalogue row gone, CLEARANCE L2 DOORSTOP + `_doorLeafFor` + the capture door + `hq.sceneDoor` default + the
  menu's Giza/Antarctica biomes wear `leaf_wooden`; the R2 GLB stays (never delete R2 files). A7 = `place ... turn: 1100`
  (three-renderer.js `_hqTickSceneMoves` eases a heading over ms; a scene walk also eases into its heading and turns to its
  `face` over 450 ms). A8 head shake: the player def merges `hqNo` from `_CAST_POSES` (the idle "no"). A9: the opening door
  goes BLACK (sceneDoor glow 0x000000, no light). B: the push into the tube ends square on the glass, VHS low shot.
  D8: Locke walks off slowly (`mps: 1.15`) saying "The rules are the rules.", shot over Kit's shoulder (`from: 'unit:guest'`,
  `track`). Walk pace: HQ scene walks and board `walk` acts with `mps` scale the walk clip to the real speed
  (`HQ_SCENE_WALK_MPS` 1.4 = clip speed 1.0; board `startWalkTween(unit, path, done, { mps })`). F: slower walk-in, a close
  desk pan, a CUT to the cot, no cut under 30 degrees (scratch audit over STORY_CUTSCENES).
- **THE SHAFT + THE BIGGER FOYER (2026-11-15, his OK on plan_15nov_ride.jpg + plan_15nov_foyer.jpg, project files
  first-quest-cutscenes-20261112/)**: THE RIDE DOWN no longer plays in the HQ's own car: scene room `intro_shaft` (data.js,
  `sceneRoom`, a 7 x 7 m diamond-plate deck = the open cage, rails on three sides, yellow posts, the desert sky) with a `drop`
  row: three-renderer.js `_hqDropBuild` builds the shaft (rock walls 160 m long from 14 m up) and a GLIMPSE window per slice
  (`at` m down; its zone's own floor / wall sheets, catalogue props built straight from the catalogue, `lit` boxes for strips,
  lines and water, one point light). The rig rides UP past the still cage: act `drop` = `hq.sceneDrop({ from, to, ms, ease })`,
  ticked by `_hqTickDrop`; `hq.sceneDropAt()` reads the depth. The five glimpses are his zones by name: THE SEWERS, THE
  D.U.M.B., THE CAVERN, ATLANTIS, LEYLINES (where the car brakes). Six shots R1-R6, 17.6 s. THE FOYER is 17.5 x 10.5 m with a
  7 m ceiling (every prop kept and moved out with its wall, two more saucers, a second plant by the doors; the healing zone by
  the bench); new proc `door_logo_wall` = a 9 x 3 m black sign band over the double doors (their panel is 3.7 m) carrying
  HIS full lockup for dark backgrounds (`DOOR_TEXT.LOGO.onDark`, never redrawn), the seal is 5.2 m (`door_seal` row `size`).
  THE ARRIVAL is four shots: from inside the front lift the doors part on the logo wall, a crane up from the seal, the big
  close pan down the lockup, over the shoulder. The arrival mark is now (0, 5.0).
- **THE THREE OPEN SHOTS, CHECKED IN THE CODE (2026-11-15, second side; no browser run, so still to be SEEN by mondo)**:
  (1) THE LIFT DOORS: the foyer's south wall was one whole slab behind the lift, so the camera in the cab saw the back of the
  wall, never the leaves. `_hqBuildBoxShell` now cuts the doorway of a `sealed` `proc: 'elevator'` door (the door's black back
  plate fills it when the cab is down); the amber indicator bar goes with the cage (it hung in the open doorway); a scene-held
  lift parts over 1.25 s (was 0.4 s); the row's `end` puts the recruit on (0, 1.2), so a skip never leaves them in the doorway.
  (2) THE HALL AND THE ATRIUM (THE CUT BESIDE, rewritten): the hall's mezzanine slab (underside 3.8 m) and upper drum run
  2.8 m into the foyer's 7 m air. `clipBeside` is now `{ wall, above: 3.75, reach: 2.9 }` (3.95 left the slab's underside
  hanging over the double doors, hiding the bottom of the logo wall). In the foyer the hall is cut there; IN THE HALL the
  foyer's own top is cut within `reach` of its wall (it stood across the mezzanine's walkway). The record is the module's
  (`_hqCb`), not the part's: it used to travel with the part over the crossing, so the hall stayed cut, with stale planes,
  after the walk from the foyer into it. Only pieces that reach the cut corner get a material copy (the hall keeps its
  batches); the copy keeps `onBeforeCompile`, `_ewNode`, `ewCol`. ON WEBGPU (his default) `_ewNodeClip` was a union of
  the planes, so the cut took the whole hall above the line: it now honours `clipIntersection`.
  (3) LOCKE'S WALK-OFF: a paced walk (`mps`) ran on the cubic ease (three times the pace mid-way, the feet slid);
  `_updateWalkTweens` + the facing read are linear for a paced walk. She also turned back to the recruit when she stopped:
  battle.js `walk` act sets her facing to the way she walked.
- **Not built yet**: A the intro (Sedaniel = DOOR_CAST.sedaniel, the roster Honda Civic; the foyer's entrance lift).

## THE SAVE — the walk autosaves where you stand; CONTINUE lands there (2026-11-12, mondo)
mondo: "there needs to be a save feature so that i am not always loading in the foyer every time".
- **What was already saved**: the profile (`ew-profile-<slot>` in localStorage) holds the quests (`door.quests`), the party, the
  bag, the levels, the rooms seen, the last DOOR used (`door.hq.lastDoor / lastRoom`, never read on arrival). Only the PLACE was lost:
  Play always entered `_hqArrivalRoom()` (the foyer).
- **The record**: `ew-hq-save-<slot>` = `{ v, room, x, z, y, face, t }` (room metres, goTo's free-spot form). Its own small key, not
  the profile blob, because it is written every few seconds. map.js "THE SAVE": `_hqSaveWrite` files it when a room is READY
  (onReady arms `_hqSaveArmed`), every 4 s while the feet moved (0.25 m / 8°), and on `visibilitychange` hidden / `pagehide`.
  Never in the car, in the air, in the editor, under a load card, or off the walk (a fight, a screen).
- **The room it names** is the renderer's own (`ThreeRenderer.hq.pos()` now also returns `room, face, air, edit, ready`): a stage
  crossing rebases the metres, so the record is only filed when the renderer's part and map.js `_hqCurRoom` agree.
- **CONTINUE**: `_goToPlayHub` passes `resume: true` when the story was already started; `_hqEnter` then takes the record's room and
  hands the spot to `ThreeRenderer.hq.goTo` as `opts.at`. It is still a FRESH arrival for everything else (`returning` is computed
  before the spot is set): the visit count, the punch clock, the variants' roll, the day's sheet. The menu's arrival warm warms the
  saved room instead of the foyer. NEW GAME (story not started, or straight out of the intake) drops the slot's record: the foyer.
- **A fight**: nothing is filed during one; a reload mid-fight continues in the room at the last filed spot.
- Off: `?noresume` / `window.EW_HQ_NO_RESUME` (the record is still filed). Console: `_hqSaveState()`.
- No new UI. Not built: a manual Save / Load page in the pause menu (needs his OK on a mock-up first).

### THE CUTSCENE EDITOR (2026-11-15, mondo: "a cutscene editor so I can change the dialogue easily and give notes and export it all for you to work with and implement")
His tool for the story cutscenes. Plan + mock-up approved 11-15 (project files `cutscene-editor/`).
- **Where**: Settings > Developer > Open Cutscene Editor, and an EDIT button beside every REPLAY on the pause menu's QUESTS page
  (`data-scene-ed="<scene id>"`). `window.EWSceneEd.open(sceneId)`.
- **The record** (data.js `sceneEd*`): ONE localStorage key `ew_scene_editor_v1` (never IndexedDB), his device only:
  `{ bar, scenes: { <id>: { lines: { <beat>: { was, text, cut } }, adds: { <beat>: { was, list: [{ who, text }] } }, notes: { <beat>: [{ tag, text }] }, note } } }`.
  `was` = the shipped words an edit was made against; an edit whose `was` no longer matches the row is dropped on load, so a
  baked export clears itself. Tags: `SCENE_ED_TAGS` (CAMERA, ACTING, TIMING, DIALOGUE, OTHER).
- **The live layer**: `storyCutscene(id)` (what every host calls) returns the row WITH his words: a changed line, a cut line
  (a beat that was only that line goes; one with actions keeps its time), a line added after a shot (it plays on that shot's
  last frame, `_sceneEdEndShot`). The untouched row = `storyCutsceneShipped(id)`. Edited beats carry `_src` (the shipped beat)
  and `_add`. Camera / acting / timing notes change nothing in the game.
- **The page** (map.js `_sed*`, `#ewSceneEd`, styles-cinematic.css): scenes in play order (`sceneEdList()`: the quest's `intro` +
  `introThen`, then each stage's fight `scene` / `after` / own `scene`), every shot with what it is (`sceneEdShotInfo`, read off
  the numbers), the line as a text box, + NOTE, + ADD A LINE AFTER, CUT / RESTORE, SPLIT AT THE CURSOR, RESET LINE, a note for
  the whole scene, CLEAR (two clicks). Typing never redraws the page. PLAY THIS SCENE / PLAY FROM HERE run the journal's own
  replays (`_introReplay`, `_questStageReplay`, `_questFightGo`) and only work in the building on a finished part of the quest.
- **In a playing scene** (three-camera.js EWScene, bar on = `sceneEdBarOn()`, first opened editor turns it on): `#ewSceneDev` =
  PREV SHOT / NEXT SHOT (also the arrow keys) / N · NOTE and the shot number. N freezes the SCENE'S CLOCK (the camera and
  the cues; bodies already walking finish their step) and opens the note box: tag, note, and the line (saved = on screen at
  once). ESC cancels, SHIFT+ENTER saves. `EWScene.from(id, beat, chain)` = the next play of that scene opens on that shot (every
  action before it done at once; an earlier scene of the same chain is skipped). Dev: `EWScene.note()`, `.step(d)`, `state().shot`.
- **The export** (`sceneEdExport()` / `sceneEdExportText()`): `Entropy_Wars_Cutscene_Notes_<stamp>.json` + the same as text
  (copied): per scene, per shot: shot number, what it is, the shipped line, the new words / cut / added lines, the notes, and
  the shot's camera. **Bake**: `node bake-cutscenes.js <export.json> [--dry-run]` writes the changed lines into data.js word
  for word and prints the cuts, the added lines and the notes as the to-do list (those are done by hand).
- **PLAY FROM THE EDITOR, ANYWHERE (2026-11-15, same day; mondo: "obviously if I need a cutscene editor i need to be able to play the
  cutscenes from it")**: PLAY no longer asks for story mode or a finished stage. map.js `_sedPlay`: from the menu the building is
  entered first (`_hqEnter({ from: 'play', room: arrival })`: no opening, no resume), then the journal's own replay runs. While it
  runs `window._ewSceneEdPlay` is up: `_questEvent` files nothing, no live room scene starts, `_introDue` is false (a profile
  mid-quest is left where it was). A fight's opening scene plays ALONE (battle.js `sceneOnly: 'scene'` -> `_questSceneOnlyBack`).
  The opening is a chain (road, car, foyer): `EWScene.from(id, beat, chain)` skips the chain's other scenes before AND after the
  picked one; `window._ewIntroChain` is up from `_introStart` to its `done`. The watch (`_sedRun`, dev `EWSceneEd.run()`) brings the
  editor back over the pause menu when the scene is over and the room stands; a building paused under it ends the run too.
- **THE POINTER (a bug of the first delivery)**: in the building a pointer lock that just goes away IS the walker's ESC (the pause
  menu, three-renderer.js `_hqOnLockChange`). The notes bar freed the mouse with a plain `exitPointerLock` and paused the building
  under the scene. Free it only through `ThreeRenderer.hq.sceneFreePointer()` (inside the stale window, pauses nothing).
- **THE RUN, REWRITTEN (2026-11-15, third pass; mondo on his Mac: "I picked the foyer ... it showed it for like half a second then loaded
  me in the desert ... trying to play a different cutscene ... the buton isnt doing anything")**. What was wrong: the foyer scene ran the
  WHOLE opening chain and skipped its way there, so anything that paused the building on the way dropped it in the desert without a word;
  and a run that never reached its scene held `_sedRun` for 90 s while PLAY refused every press. Now (map.js `_sedPlay`):
  the opening's three scenes each play ALONE in their own room (`_SED_OPENING`: desert / car / foyer, the marks of `_introStart`, straight
  into `_questHqScene`; no chain, no `EWScene.from` skipping); the way in is no arrival (`_ewSceneEdPlay` guards in `_hqEnter`: no variants
  roll, no visit record, no Code Red, no promotion, no earned doors) and never moves his CONTINUE spot (`_hqSaveWrite` guard +
  `_ewSceneEdNoSave` until `_hqLeave`); a new PLAY, or the editor opening, ENDS whatever run was up; one 250 ms `tick` owns the run
  (phases enter -> ready -> scene -> back), a load never times out, a paused building is woken once, and a run that cannot reach its scene
  puts the editor back with "THE SCENE DID NOT PLAY: <why>" in its top line. After the scene he is put back in the room he was in (never
  the desert or the car). LESSON: prove a tool on a FINISHED-quest profile and with the button pressed TWICE; scratch harness `menu2.js`.
- **THE COVER (2026-11-15, fourth pass; mondo: "trying to the drop off cutscene from the editor, why does it let me move around and move my
  camera and stuff")**: on his Mac the desert stood in two seconds and the run then waited the FULL cast timeout with the room uncovered
  (it asked `hq.sceneReady('sedaniel')`, which wants an idle clip a car never has; the cloud never showed it because its load card was
  still up). Now `_sedCover`: one black window ("PLAYING <SCENE>", what it waits on, red CANCEL (ESC)) from the press until the scene is
  on screen and again until the editor is back; the cast check is "his model is in the room" (8 s cap); a scene torn down without its
  end is ended after 3 s; CANCEL or a failure in a scene room walks him back first; each phase logs `[SCENE ED] <id>: <phase>`.
  LESSON: the cloud's long load card hides every wait a fast machine shows. Look for what stands between the card and the scene.
- Harness: scratch `menu.js` (project files `cutscene-editor/tools/`): main menu -> Developer -> editor -> PLAY each scene. A cold
  cloud browser needs ~10 min per room load; one browser at a time.


## THE STORY PLANNER (2026-11-22)
mondo: a Chapter/Quest planner with the game map, made easy to fill from the chapter-by-chapter guide. It lives in the Relationship Web
page (Settings > Developer > Relationship Web > **Story planner**), one plan saved on the game server as `story/plan`. Map + chapter
beat-chart cards + quests with pins, Beat chart (with what it notices), Spine (bands + the guide's questions). Chapter 1 = ORIENTATION
from STORY_QUESTS. Planning only: nothing in the game reads the plan. Full notes: docs/plans/story-web/README.md "The Story planner".

## THE PARENTS' EXECUTION + THE BAYSIDE MALL, CANON (2026-11-24)
mondo wrote the parents' death (a late game cutscene or mission) and the Bayside Mall incident (the opening) as 15 scenes:
DOOR_STORY.md §7, word for word. It replaces the older death accounts (house fire, home invasion, Glass shooting the father,
"Dorian does it"): Locke orders the mother pushed back into a collapsing reality and the father into the Void Door, Dorian stays
silent to keep his cover, August escapes with jellyfish oil to the future Bayside Mall and the Shadow Beings follow. At the mall
a Mini Black Cube manifests, DOOR uses it to finish the door-gun prototype Locke hands the player; Dorian takes August out
through a mall closet into the future and gets the finished future door gun. Claude's suggestions + open points: the doc
"Story arcs in detail" https://claude.ai/artifact/MGAzmypWQUqxdAPhBq1btX (thread cmsg_01XWpxyTn3nnw98znVzKdFjsHE2iMd4AQqW2Vqh9Nw8cdt).

## STORY SPELL LEARNING (2026-11-25, mondo; plan https://claude.ai/artifact/HvDgiBR7Q6A71zLtMjBrUJ)
mondo: "Learn spells by leveling up ... choose from any family but you have to climb up each tier in order ... Units should never
forget spells/abilities and the player should never have to choose to delete them." His answers: all learned by level 64; 3
spells at level 1, 4 at level 5; the SP budget climbs with level; a captive teaches a SHARED family (not a signature one) for its
freedom; Gear in the DOOR HQ shop and Training from someone at DOOR (later; both stay open until then); no cap on taught families;
Adaptable leaves story mode.
- **THE RULES** data.js `SPELL_LEARN_RULES` (start 3 · maxGap 4 · finish 64 · floors III 16 / IV 32 · taughtGap 2 · sp 5 + 1 per 5
  levels, max 16). A unit's learnable spells = its families' members (`spellLearnFamilies`, the same pool as `raceFamilyPoolIds`).
  `spellLearnStart` = the level-1 three (lowest tier first, one family after another); `spellLearnPickLevels(N)` spreads N − 3
  picks to 64, never more than 4 apart (12 spells → 5, 9 … 37); `spellLearnOptions` = THE LADDER (a spell opens when a spell of the
  family's next-lower tier is known; the floors hold unless nothing else is open); `spellLearnAutoKnown` = a native's known list
  (seeded draw).
- **THE LEDGER** `member.meta.learn = { known, used, taught: [{ fam, from, ids }], taughtAt }` (`hqLearnLedger` makes / repairs it
  on every record read; no old-save migration: an old member starts with the three and every earned pick to spend). `known` only
  grows. Recruits, captures and rewards (`hqPartyEnlist`) arrive knowing what their level gives them (`hqLearnSeedMember`, picks
  spent); the officer starts with the three + his earned pick. `hqPartyLearnSpell` = THE PICK, the only write of `known`.
- **THE GATE = ONE SCOPED CONTEXT.** `_ewLearnCtx` (beside SPELL_SP_MAX) is set by `withSpellLearnCtx(ctx, fn)` around a synchronous
  call: `unitSpellPoolParts` then returns only the known (and taught) spells, no borrow window, no Adaptable; `spBudgetNow()`
  replaces SPELL_SP_MAX in every verdict / legality / repair / random-kit / upgrade check. The party's spell functions
  (`hqPartySpellTree`, `hqPartyTreeCircuit`, `hqPartySetSpells`, `hqPartyTreeClick`, `hqPartySpellsDefault` / `Random`,
  `hqPartyUpgradeClick`) are thin wrappers over `_…Raw` that run inside the member's context; `hqLearnFitKit` trims a kit on every
  read; `hqPartyForLaunch` fills an empty kit from what is known. map.js createUnit's STORY branch builds a story native / quest
  ally / guest (no partyId) under `spellLearnNativeCtx`. Online, Practice, the forge, the Balance Lab and the online host never set
  the context: whole pool, 16 SP, exactly as before.
- **THE SCREENS** map.js `_hqPauseLearnHtml` (the member sheet's ABILITIES › EDIT: families side by side, KNOWN / OPEN / LOCKED with
  the reason; `learn:<member>:<spell>` spends a pick, `learnview` shows the grid when no pick is due); the card's `✦ n NEW SPELLS`
  chip (`_hqPauseLvChip`); the ABILITIES line `KNOWS n OF N · m TO LEARN`. The debrief: `hqPartyGrantXp` marks a level that brings a
  pick (`b.learn`, the milestone line NEW SPELL TO LEARN). CSS "STORY SPELL LEARNING" at the end of styles-base.css.
- **THE CAPTIVES (step 4)** data.js: with learning on, `hqCaptureEnlist` no longer enlists; every sealed native becomes a captive in
  `door.hq.captives` (row `to: 'captive'`, `captive: 'c<n>'`, ids from `H.captiveSeq`); the old enlist body is `_hqCaptureEnlistNow`.
  `hqCaptives(profile)`, `hqCaptiveFamilies(profile, id)` (its non-universal families, `st` ok | signature | known; a signature =
  `spellFamilyIsUnique`, never taught, mondo 11-25), `hqCaptiveKeep` (the old enlist for that one unit: party / bench / bounty, returns
  `gold`), `hqCaptiveTeach(profile, id, fam)` (pushes `{fam, from, ids}` on the agent's `meta.learn.taught`, its lowest-tier spell known
  at once, `taughtAt` = his level, the captive walks free; no limit on families). map.js `_hqPauseCaptivesHtml` on THE PARTY sheet
  (KEEP · `capkeep:<id>`, the families · `capteach:<id>:<fam>`); the bounty gold + `localCaptureUnit` run inside the `_hqPartyTx`
  callback. battle.js: the debrief dest CAPTIVE, the capture toast "X CAPTIVE · SEE THE PARTY". CSS `.hq-cap*` (styles-base.css).
- **CAPTIVE PORTRAITS (11-27, mondo: "this captives thing needs to have their portraits"):** each captive card leads with the party
  card's round face (`_hqPausePortrait`, CSS `.hq-cap-face` / `.hq-cap-body`); the KEEP explainer line is gone (no panel flavour text, 11-26).
- **STEP 5, THE FIRST QUEST RE-CHECK (11-25):** Tapes 1 + 2 build their own fixed units (ui.js lesson board, no `storyLevel`), so the
  learning never touches them; no TUTORIAL_MECHANICS `watch` function changed. ORIENTATION's fight: the officer brings his 3 known
  spells (Swing Door, Elbow Grease, Air Mail, 4 of 5 SP); Agent Locke (level 25) and the Catgirl guest are natives built by
  `spellLearnNativeCtx` at their level; no scene or coach line names a spell. Adaptable's desc + the borrow note no longer say
  "in story mode" (it is Online / Practice only now).
- LATER (mondo 11-25, undecided): Gear sold in the DOOR HQ shop; Training passives from a teacher at DOOR. Until then both stay
  open to every story unit as before.

## THE FIRST QUEST ON A NEW ACCOUNT (2026-11-25, mondo on a new account, Mac / Firefox / WebGPU)
Two bugs, both proved on a fresh profile in the cloud browser (before + after pictures: project files `first-quest-fix/`).
- **The desert + the ride were skipped.** map.js `_introDue` asked `questTracker` for ORIENTATION on stage `walk`, but a brand new
  profile has NO quest record yet: the quest starts with the first room event, which `_hqEnter` files AFTER the opening check. So a
  new account never saw the opening; every older test profile already had the quest on file. Now "no ORIENTATION record at all" is
  due too (`questProgress(p, 'orientation')` null).
- **Tape 1 after Locke's TV scene was black with only the HUD.** `_questRoomScene`'s `then: { lesson }` launched the tutorial with
  the building still up (gameState HQ, the walk's stage over the board). The Range Console's tape row always did `_hqLeave()` +
  MAIN_MENU first; the scene's `then` now does the same (and sets `_hqLastDoor = 'range'` so the match returns to the console).
  Not WebGPU-only: it reproduced on WebGL too. Neither bug came from the spell learning or mystery dungeon PRs.
- Harness used: a scratch fresh-profile probe (probe-fast.js; `_hqIntakeEnlist(null)` then `_goToPlayHub({ afterDoor: true, enlisted: true })`;
  `EW_NO_INTRO` + `_hqEnter({ room: 'training', from: 'walk' })` for the tape). Desert -> shaft -> foyer takes ~3 min, the TV scene
  to the board ~2 min.

## THE DESERT DROP-OFF POLISH (2026-11-25, mondo after the first-quest fix)
Proof pictures: project files `desert-dropoff-polish/`.
- **The loading card holds until the first shot.** It used to drop as soon as the room stood, so the walk's top-down road showed for a
  long time while the cast loaded. `_hqEnter(opts.holdCard)` keeps the card up and hangs `window._hqLoadRelease` (the note says
  "setting the scene…"); `_introStart` calls it right after `_questHqScene` starts (350 ms in). A 60 s cap lets go anyway. The intro
  entry, `sceneIn` and `_introReplay` all pass `holdCard: true`.
- **The tip.** `_CAST_POSES.hqTip` = MAL6 `Checkout_Gesture` (lib 9, trim 1.8-3.8 s: the arm out, palm up; the same clip a spell
  already uses as "the hand out for the money"). The bills = PSX Mega Pack `psx_cash_2`. New scene act `hold`
  (`{ do: 'hold', who, key, bone, pos, rot, h }`; no key = put it away) -> three-renderer `TR.hq.sceneHold`: it stashes and hides the
  hand's own prop (the door gun) and brings it back on the empty `hold`. The scene's `end` puts it away too. Dev hook:
  `window.EW_HQ_SCENE_CLIPS = ['slot', …]` bakes extra `_CAST_POSES` slots into a cast's clips for a probe.
- **No DOOR marks.** The seal plate, the seal and the CROSSING line on `_introBuildDoor` are named `introDoorMark`; `sceneDoor` hides them
  unless the act passes `marked: true` (a secret organisation's door is a plain door).
- **The dark fills the doorway.** It was a flat plane; now a black BOX in the door proper's frame (`introDoorProper`), its sides in the
  jambs, its top in the lintel, 0.6 tile deep behind the leaf. It must WRITE DEPTH: with `depthWrite: false` the sky and the far sand
  drew after it and painted over it (the doorway showed the desert though its opacity read 1).
- **The sunset.** A shell's `sky.hold` (data.js `hqRoomClock` -> `hold`; three-renderer `_hqClockVals`) stands the room at that hour
  like `sky.lock`, but lit by the clock (low warm sun, dusk haze), where `lock` keeps the authored day light. `intro_desert` holds
  18.85 h with a warm mood + orange fog. Not 18.95: at <1 deg sun the A1 `skyFit` shot falls back to its 58 deg tilt and opens on
  empty sky.

## THE STORY LEVEL PLATE — the battle panel shows the level, mastery is PvP only (mondo 2026-11-25)
mondo: "In story mode, can we make the battle panel display the levels instead of the mastery? Mastery is PvP only."
data.js `ewStoryBattle()` = a story fight (state.storyLevel > 0, or a unit built at its story level: `u._storyLevel`), never
online. In one, hud.js `_mlChipEl` (every battle-panel spot the mastery plate stood: the acting unit's card, the deck's unit
card, the quick menu header, the quick panel) draws the same plate as "LV n" (`ml-chip lv-chip`, white edge; data.js
`unitLevelChipHtml` for HTML screens), battle.js `_mlStampUnit` stamps no `ulv` (so the pause menu's party cards and the
result list lose the M plate; they already print the level), and the result screen's "Unit Mastery" block is skipped (THE
EXPERIENCE rows cover it). Online, Practice and VS-CPU keep the mastery plate as before. Mastery XP still accrues (unchanged).
- **Follow-up (same day, mondo: "The cash ... clipping inside it, and there's a gap b/w the top of the door and the frame").** The bills
  sat inside the hand: the Meshy rig has no finger bones, so the palm's facing was MEASURED in the Checkout_Gesture pose (world up in
  LeftHand's frame = (-0.87, 0, 0.49), the fingers along +Y). The hold is now `pos [-0.017, 0.085, 0.009]`, `rot [-90, 0, 119]`: the
  bills' face on that normal, their length down the fingers, ~2 cm off the bone. The crossing door's leaf (`_introBuildDoor`) stood
  0.03 tile short of the lintel; it is fitted to `oh + 0.012 tile` now, its top tucked into the lintel (every crossing door).

## THE SHARED POCKETS FREEZE (2026-11-27, fixed)
mondo's crash trail: story mode, Inspect on a fallen party member's square = the tab froze and died. Cause: in a story fight
every member's `items` IS the party's one bag (`_partyBagBind`), so battle.js `lootCorpseItems` added one to the bag and took
one from the bag on every pass of its `while`, the count never moved, the bag's cap (9999) never came: an endless loop.
Fix: `lootCorpseItems` returns 0 when the searcher and the body hold the same items object; the Inspect's "can't carry"
line skips it; ai.js's loot search skips a body whose pockets are the searcher's own. Probe: `TAG=x node playtest_deadtile.js`
(VS CPU, the story bag bound the way a story launch binds it, a P1 unit killed by a real attack, the real mouse opens the
body's square and clicks Inspect; `BAG=0` = a plain match). Before: the Inspect click never came back (12 min). After: 26 ms.
The trail's 4.2 GB model memory, the 3-7 s stalls (before battle) and the NaN geometry lines were not part of this freeze.

## PRISON OR PLAYGROUND, THE COSMOLOGY + THE 14 CHAPTERS, CANON (2026-11-28, mondo)
His notes + his answers the same day; he said "everything is good now". Written to the live board, planner and cast
(D1 `story_web_docs`; backup rows `backup/20261128T1522Z/boards_main|story_plan|story_cast`). The review doc with the
reasoning: https://claude.ai/artifact/S1UrwLtgr7imtefS38kYAf. This REPLACES the 11-25 line "the Doorman may be the Demiurge".
- THE QUESTION of the game: is the world a prison (Dorian) or a playground. The player never fully sides with Dorian: his view is flawed.
- SATURN = time, physical limit, harvest. Not made: it IS. Natural, not malevolent, part of the cosmic game; the forgetting is
  Saturn's. Gods ARE their phenomena. THE BLACK CUBE = Saturn's machine, needed for reality, cold and bureaucratic. Neither is the jailer.
- THE DEMIURGE = a creature, not a god; the jailer; lives inside the Cube ("his home"). His maker is UNKNOWN for now.
  ARMOURED form = the physical creature. COSMIC form = what he becomes if the Cube breaks: a "god" who starts a war with the angels.
- THE DOORMAN and THE JANITOR = JANUS, one of Saturn's moons (mop = staff, key ring = keys, two faces). Serves Saturn, not the
  Demiurge. He gave the parents' execution order himself. THE GOD OF DOORS (race `janus`) is his true form and the LAST BOSS ON EVERY PATH.
- DORIAN: his daughter (10 to 12) died of the sickness he now has; a living version of her was in a reality DOOR burned, and
  finding that out turned him on DOOR. DOOR has two rulebooks: Saturn's (close doors) and the jailer's (burn the witnesses).
- THE ENDING, 14 chapters. Ch12 Saturn: Dorian, then THE MAIN CHOICE as he dies, fire his last shot at the Cube or not. Fired:
  the SATURN / BLACK CUBE boss (break path only), Janus's moon falls on DOOR HQ, the Cosmic form rises. Ch13 "The Creature"
  (Armoured, inside the Cube; kill him or leave him) or "The God" (Cosmic at Heaven's Gate; WINNABLE, beaten he drops back into
  his Armoured form in the Cube; he brings Dorian's daughter back as a gift). Ch14 H-Wing: Janus, his opening face set by the path.
  Endings: Your Own Door / Closed Door / Open Door. Bosses of the path not taken = optional fights behind a postgame H-Wing door.
- A boss fight is always winnable (mondo: "why would I want a boss fight where the player can't win?").
- New quest The Night Ward (ch 5). Left alone: Olympus and the Giants (he may add Zeus, Poseidon, Hades, Aphrodite later).
- NOT DONE: the room inside the Cube still has the Cosmic form as its boss (the story wants the Armoured one there). Dorian's
  daughter has concepts only: `/mnt/project-files/dorian-daughter/concepts/` (Meshy refuses the usual A-pose wording for a
  child; `dorian-daughter/gen.py` has the wording that passes). No model, no name yet.

## THE QUEST STATES (2026-12-02, mondo: "make sure we have these quest systems set up and implemented, and what specifically we would need for Entropy Wars and what would work best, and make it easy to add future quests too")
He sent a veteran RPG designer's quest model (a talk transcript). What the game had (THE QUESTS, 11-12): a quest was `active` or
`completed`, stages strictly in order, one event writer, progress on the profile. What it has now (data.js "THE QUEST STATES", over
questRecord), one-for-one with the model:
- **Five states, forward only**: unknown → mentioned → accepted → achieved → completed. `questSetState` refuses any step back and
  anything once completed ("quests only move forward", "completed"). Record `profile.door.quests.q[id].state`; `status` is derived
  for the older readers ('active' = accepted or achieved and not botched).
- **The botched flag**: `questBotch` / `questUnbotch`, any state but completed; a botched quest moves no further until unbotched and
  keeps its state underneath. `questGetState` answers 'botched' while it is up, EXCEPT for an unknown quest, which answers 'unknown'
  (the designer's "you're never told" choice; a row's `botchShown: true` = tell them anyway; `{ raw: true }` = the truth).
- **Achieved vs completed**: every stage that is not `optional` done = ACHIEVED; a stage with `turnIn: true` opens only then and its
  end COMPLETES the quest; a quest with no turn-in stage completes the moment it is achieved ("some quests those may be the same").
  `questSetState(…, 'completed')` is refused while a needed objective is left.
- **Multiple objectives**: the row's `stages`; `order: 'strict'` (default: a stage opens once every non-optional stage before it is
  done) or `'any'`; `optional: true`. `questAchieve(profile, id, stage)` = "set state achieved with the objective": refused out of
  order ("in order: an earlier stage first"), before accepted, or while botched.
- **The script calls**: a STORY FLAG named `quest:<id>:<verb>[:<stage>]` IS the call (verbs mentioned · accepted · achieved:<stage> ·
  completed · botch · unbotch). Every flag writer already in the game is therefore a quest script with no code: the editor's TALK
  form (`set` on an NPC's conversation or choice: the passer-by's "I heard there's bandits down by the river" = mentioned; the
  dialogue's YES = accepted) and a cutscene beat's `choice` option `set`. map.js `_questFlagEvent` files every raised flag as a
  quest event. Console: `Quests.get(id[, raw])`, `Quests.set(id, state[, stage])`, `Quests.achieve(id, stage)`, `Quests.botch(id)`,
  `Quests.unbotch(id)`, `Quests.journal()`.
- **Triggers on the row** (each the shape of a stage's `done`, or a list): `mention`, `accept` (`start: 'hq'` still means accept on
  { on: 'hq' }), `botch`, `unbotch`. New `done` kinds: `{ on: 'hq' }`, `{ on: 'flag', flag }` (a flag already up counts),
  `{ on: 'quest', quest, state }` (another quest reached that state, 'botched' = its flag; chains quests). `giver` = a DOOR_CAST id.
- **The manager / save + load**: the records live on the profile, so the profile's save writes every quest's state + botched flag
  and its load reads them back; questEvent stays THE ONE WRITER of events; the calls are pure over the profile (the caller saves).
- **The first quest on it**: ORIENTATION `accept: { on: 'hq' }`, `giver: 'locke'`; walk → tape 1 → tape 2 → the portal fight →
  the desk (Kit joins there, `reward.at`; ACHIEVED) → the office is its TURN-IN (`turnIn: true`; COMPLETED). Same scenes, holds and
  reward as before. Proof (fresh profile, the real portal fight): /mnt/project-files/quest-states-20261202/.
- **Adding a quest without code**: in the Story planner (Relationship Web > Story planner) a quest has an IN THE GAME block (game id,
  steps in order / any order, mentioned / accepted / botched / unbotched when) and every step a DONE WHEN row (script only, in the
  building, walk into room, finish tape, win fight, talk to, story flag up, quest reaches) + Optional + Turn-in. Export the plan,
  `node bake-quests.js <export.json> [--dry-run] [--only id,…]` writes data.js STORY_QUESTS_PLANNED (between the BAKE-QUESTS lines,
  rewritten whole) and prints a CHECK line for every id it cannot find (room, tape, QUEST_FIGHTS, DOOR_CAST, quest). A hand-written
  STORY_QUESTS row with the same id wins (scenes, fights, holds, unit rewards stay hand-written). Page rebuilt from build/app.js
  (`node build.js` with roster.json pulled from the built page, README).
- **Waits on mondo (the quest log is a design change)**: the journal still shows ACTIVE + COMPLETE only, and a mentioned / botched /
  unbotched change shows no toast (map.js `_questShow` filters them). The mock-up of the HEARD OF + BOTCHED sections, optional and
  turn-in marks and the two toasts: /mnt/project-files/quest-states-20261202/quest_log_mockup.png.
- **THE QUEST LOG, BUILT (12-03, mondo on mock-up v2: "yes looks good"; v1 was "super wordy like ai slop")**: map.js
  `_hqPauseQuestsHtml` = sections ACTIVE / HEARD OF / BOTCHED / COMPLETE, no sub lines; a card = title + one tag (ACTIVE, TURN IN when
  achieved, HEARD OF, BOTCHED, COMPLETE) + its steps (none for heard-of / botched; an optional step blue ◇ "(optional)"); no summary,
  no reward line. The REPLAY / EDIT buttons stay. Toasts: NEW LEAD · <title> (mentioned), BOTCHED · <title> (botched, only if the player
  knew it). CSS styles-base.css "THE QUEST LOG". ORIENTATION's step names shortened ("Finish Tape 1."). Proof built_quest_log.png.

## ORIENTATION, PLAYED THROUGH (2026-12-29, perf plan job 09)
Probe `playtest_orientation.js` (a fresh profile held open; `OP.follow` walks by the gold marker alone, `OP.draw(false)` for the walks: a room's load card only drops with the drawing ON).
- **THE MARKER WALKS THROUGH THE DOOR**: data.js `hqRouteAim(from, to, x, z, mem)` says where the diamond stands. The Lobby's level is joined with no card and the feet change room at the FAR end of a passage,
  so a diamond on the door fell behind the walker. Now: at the opening, past its far end once you are in it, a stretch ahead round the Ring; Lobby <-> Ring = the opening with the shortest walk (`hqRouteNext` knows the bay
  openings too, `hqDoorLeadsTo`). A door it does not know keeps the diamond on the door. three-renderer.js `hq.questMark` takes `{ door, x, z, dist, room }` and `{ counter }`.
- **A STAGE'S MARK MAY BE A COUNTER**: `mark: { counter: 'range', room: 'training' }` (tape1, tape2, portal). The Range Console shows QUEST ▸ TAPE n for a tape the quest waits on, QUEST ▸ THE PORTAL for the fight. The DEFEATED toast
  names that counter (`_questRetryLine`) and waits for the load card to go (`_hqAfterCard`). A new quest fight wants a `mark` on its stage.
- **TAPE 1**: battle.js `_tutPickList` holds the armed pick, Tab and CONFIRM to the dummy the step names, as the rows already were. The `attack` event is sent once nothing can refuse the swing; a `spell` goal wants the cast paid for (`_tutCastPaid`).
- **NO MENU MUSIC**: battle.js `backToMainMenu` leaves the song alone while `_tutChainPending` / `_questFightPending` is up; a next match that cannot start gets the song of where it lands (ui.js).
- **THE ONE YOU WERE SENT TO**: map.js `_hqDeskWanted`: while the step is to speak to a person across a desk, that person wins E over another person nearer, unless the camera aims nearer to the other.
  `hq.castRepost` moves the bodies to today's posts at the cut out of the desk scene (Kit).

