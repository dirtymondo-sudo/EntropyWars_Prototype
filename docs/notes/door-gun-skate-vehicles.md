# Notes: door-gun-skate-vehicles

Moved verbatim from CLAUDE.md on 2026-09-24 (sections in original order). Door Gun revs, skateboarding revs, vehicles.
Append new notes for this system at the end of this file.

## THE DOOR GUN — THE PORTABLE THRESHOLD (HQ plan 9.5 stage 1) — 2026-09-15 rev 13, local delivery
Two freestanding DOOR-issue doors the walker PLACES. **F** draws / holsters
(**Q** holsters a drawn one before it rings the bell; RIGHT CLICK too); a
GHOST frame follows the aim — three-renderer.js **`_hqPortalAim`**: the
camera's own ray marched against the room's WALKABLE SURFACE SET
(`_hqPortalSurf` = `_hqSurface(x, z, null, true)` lifted to
`_hqBlockerFloor`; the ray ends at a wall / rock / off the room and at a
blocker's side via `_hqAirClearOfBlockers`), green legal / red refused
(`fluid` · `near` 1.2 m · `twin` 1.6 m · `door` a room door's lane · `room`
the frame's footprint). **LEFT CLICK** places: `_hqPortalPlaceAim` →
`opts.onPortalPlace(spec)` (map.js `_hqPortalPlaced` — ONE profile
transaction: load → data.js **`hqPortalPlace`** → save) → the slot →
**`_hqPortalBuild(slot, spec)`**: the DOOR frame + seal + THRESHOLD A / B
+ the catalogue leaf on a swing pivot, pushed into `_hq.doors` as a FREE
box-wall record (`_hqBoxWall(room, 'free', …)`, `door.portal`, `verb:
'STEP THROUGH'`, `action: { portal }`) so the scan / swing / press-in /
`_hqGoTo` / `_hqCamInDoorway` read it unchanged; three discs on the leaf
line (`blocker.portal = slot`) make the shut door a wall from behind.
PORTAL'S RULE (data.js `hqPortalNextSlot`): an empty slot first (A, then
B), else the OLDER moves. ONE record, `door.hq.portal = { issued, a, b,
last }` — **`hqPortalStatus(profile, { force })`** is the ONE read;
`hqPortalRecord` / `hqPortalIssue` (KEYHOLDER + `HQ_PORTAL_RULES.cost` 24
Keys spent from the issued ledger `door.hq.keys`) / `hqPortalClear` (a
fresh arrival from Play, map.js `_hqRecordVisit(null)` — the rope is for
one visit) / `hqPortalLeaf(roomId)` (a site room's own threshold leaf when
it swings, else `leaf_coffee`, NEVER a rank leaf) / `hqPortalDoorsIn` /
`hqPortalSafeRoom` (= not `hqRoomSite`). The renderer rebuilds the pair's
doors in the current room on every entry (`_hqBuildPortals(room, opts)`,
`opts.portal` from map.js `_hqPortalOpts` — a fresh arrival hands none).
Walking into one (E or the press-in; `_hqInteractTarget` /
`_hqWalkThroughDoor` read `t.door.portal` FIRST) → map.js
`window._hqPortalStep(slot)`: the twin in this room → `hq.portalHop`
(`_hqGoTo('portal:<slot>', true)` + the latch, no rebuild); another room
→ `_hqGoRoom(twin.room, 'portal:<slot>')`. ISSUE = the QUARTERMASTER door
panel's row (`[data-portal-issue]` → `window._hqPortalIssue`, then
`hq.portalIssued(true)` — no rebuild); dev `?portal` / `EW_HQ_PORTAL`
(`_hqPortalForce`). Strip pill `#hqPortal` (click = draw), OFFICER sheet
row, `.hq-hints.portal`. API: `hq.portalDraw / portalDrawn /
portalIssued / portalAim / portalPlace / portalHop / portalRemove /
portalDoors`. Viewer-local, nothing on `state`, nothing relayed (RULE #2);
the Door Agent's Knock Knock stays the race's own object on the board.
`npm test` runs `hq-portal.test.js`. RULES: the walker's key line is
pinned by hq-floors.test.js (`… || k === 'q' || k === 'p') return k;` —
add a key BEFORE q); anything new `_hqEnter` (map.js) references must be
guarded with `typeof` — scene-lifecycle.test.js evals it alone. Unseen
live (RULE #1c): the ghost, the frame's scale, the swing, the hop's flash,
the cross-room landing.

## THE DOOR GUN rev 2 — ANY SURFACE, TWO BUTTONS, TWO COLOURS (2026-09-15, local delivery)
The user's brief: "it should place a door on whatever surface you aim it
at — walls and ceilings — FLAT on the surface, so I can fall down two
portals forever; two buttons for Door A and Door B; always two different
colours." All of it, in the same three files. **THE AIM** takes THREE
surface kinds now (three-renderer.js `_hqPortalAim(slot)`): the room's own
CEILING plane (`_hqPortalCeil` — a box room's `shell.h`, a bay's `wallH`;
an OPEN room and the hall's dome have none), the walkable FLOOR set
(`_hqPortalSurf`, unchanged) and the WALL — the first point the ray cannot
occupy (`_hqPortalSolidAt` = no surface / inside the ground / a blocker's
side), bisected by **`_hqPortalWallHit`**, whose normal comes off the
SOLIDNESS GRADIENT either side in x and z (falling back to the ray's own
heading). Refusals unchanged but for two: a CEILING is never refused for
being close (that is the trick), and the twin gap is **3D** — a floor
hatch under a ceiling hatch is a COLUMN, not a clash. `_hqPortalFits`
carries the footprint rule per kind (a floor level either side; solid
behind and clear in front at every corner of a wall / ceiling opening).
**THE DOOR LIES FLAT ON THE SURFACE**: `_hqPortalBasis(face, surf)` =
local +Z = the surface normal, local +Y = the door's own up (world up on a
wall, the officer's heading laid flat otherwise) → a quaternion off
`makeBasis` (verified headlessly against real three: right-handed in every
case, and the WALL case reproduces the old `rotation.y` with zero pitch,
so a wall door is the standing door it always was, dropped to the floor
when the aim is low). The opening's CENTRE lands on the aim, 4.5 cm clear
of the surface. A flat door keeps its leaf standing open (`_hqTickDoors`),
wears no sill / cap / seal plate, and lays **NO blockers** — you walk onto
a hatch; a wall door keeps its three discs. The record carries
`portalSurf` / `px,py,pz` / the normal. **THE CROSSING**: a wall door is
still walked into (the press-in / E — it is skipped by `_hqTickAutoEnter`,
`_hqCamInDoorway` and the box branch of `_hqFindTarget` for a flat one). A
FLAT door is crossed by TOUCH — **`_hqTickPortalCross`** (run from
`_hqFrame` right after the walker's tick) reads the FEET against a floor
hatch and the HEAD against a ceiling one (`_hqPortalInMouth`), remembers
the entry speed and reports it (`opts.onPortalCross` → map.js
`_hqPortalStep`). **`_hqPortalHop(slot, opts)`** leaves along the twin's
OWN normal: out of a ceiling hatch you come out below it still falling
(the entry's speed, ≥ 2 and ≤ 18 m/s — the clamp is the terminal velocity
that keeps a 60 fps step inside the 1.6 m mouth band), out of a floor
hatch you are thrown UP when you came in fast and stand on it when you did
not, out of a wall door you step clear as before. The mouth you came out
of is **HELD** (`H.portal.hold`) until the body leaves it, so the pair
never re-fires on itself. Simulated headlessly with the shipped numbers
(scratch harness, not a playtest): floor at 0 + ceiling at 2.7 m = a fall
that never lands, terminal in ~1 s. map.js throttles the crossing's SFX to
one every 260 ms (the loop crosses ~30×/s — the beat sang thirty times).
**TWO BUTTONS**: LEFT CLICK places THRESHOLD A, RIGHT CLICK places
THRESHOLD B (right-click no longer holsters — F and Q do). The slot is
explicit end to end: `_hqPortalPlaceAim(slot)` → `spec.slot` → data.js
`hqPortalPlace` (`spec.slot` / `opts.slot`, else the old Portal order), so
a named slot MOVES ITS OWN ROW and never blocks itself in the aim.
**TWO COLOURS, ALWAYS**: `HQ_PORTAL_COLORS.a` cyan `#49b0ff` / `.b` amber
`#ff8a2b` paint the frame's tint, both jamb lamps, the mouth glow and THE
APERTURE (a new additive pane + rim filling the opening — the read that
says A from B across a room); `HQ_PORTAL_RULES.colors` / `colorNames` /
`buttons` / `surfaces` are the words for them, and the CSS plate wears
`.hq-plate-portal-a` / `-b`. A row filed before rev 2 has no `surf` and
reads as a floor door. `npm test` runs `hq-portal.test.js` (11 tests).
UNSEEN LIVE (RULE #1c): all of it — the ghost on a wall and a ceiling, the
aperture's brightness, the hatch's leaf standing open in the floor, the
fall's speed in a tall room (a cave chamber, the hall), a wall door's drop
to the floor, and the two colours against each room's own light.

## SKATEBOARDING — THE SCORE STANDS ALONE (no panel; the number never moves sideways) — 2026-11-20
mondo: "get rid of the score and stuff showing inside a panel. It should be its own thing and I don't like how that 'off the
ground' scoots the number to the left." `#hqTrick` has NO plate, frame, glow box or padding any more (styles-base.css "THE SCORE
STANDS ALONE": one `!important` rule over the base card, `.bank`, `.bail` and the `#hqPage` theme; `.hq-trick` is out of the
theme's panel group and out of hud.js UI Maker's `panel` selector). The number, its words and the chips float on text shadows.
The combo's and the bail's head row is `.hq-trick-head.col` (map.js `_hqComboCard`, the bail line): a COLUMN, the number alone
on the centre line (46 px), "× n · OFF THE GROUND 4.2 S" on a line under it, so words can never push the number. A one-row beat
(the lap timer) keeps the plain `.hq-trick-head` row. RULE: never put this line back in a panel; never put words beside the number.
Proof picture taken (training room, HEAD 484f6b9 + this change).

## SKATEBOARDING — THE RAIL ON ITS LINE (grinding in the air beside a rail) — 2026-11-22
mondo (the Badlands Highway): "these rails that when i grind on them im like a whole foot or two off to the side grinding in the air".
**Cause**: a pack railing (data.js `HQ_STAIR_PACK.railings`, drawn by three-renderer.js `_spBuildRailings`) was stood with the MIDDLE OF
ITS BOX on the row's line (`_spSoup` frame `c`), and the box takes in whatever the pack drew beside the rail. The grind (`info.rails`)
and the walker's wall run on the row's line. Measured in the pack file, the top rail's middle off the line: `guard` 0.553 m (it stands
at the edge of a 1.19 m kerb; the highway's guard rails), `pipe` 0.181 m (the skate parks' pipe rail), `glass_panels` 0.050, `double`
0.045, `bars_curb` 0.029, `wall_handrail` 0.025, `handrail` 0.017, `glass` 0.015, the other 20 under 2 mm.
**Fix**: `_spRailCentre(soup, spec, unit)`, once per railing kind when its piece is cut: the middle of the TOP RAIL (the top 6 % of its
height) is moved onto the line, so the drawn rail, the grind and the wall are one line for every railing and any railing added later.
The drawn model moves, never the grind or the wall (rows, walls and the nav stay where they were). Kill-switch for a before picture:
`window.EW_NO_RAIL_CENTRE`.
**Audited, already on their line** (drawn and registered from the same numbers): the bridge rails, the ring bridges' arcs, the decks'
rope rails, the cave bridge rails, the mezzanine / gallery arcs, the escalator handrails, flights' cheeks, the prop rail `railing_1m`.
**THE SECOND PASS, every rail in height too** (mondo: "can you check this for like every rail in the game?"). Measured from the model
files: all 28 pack railings' `top` = the model's top within 1 cm; the escalator's handrails ±2.74 ft / 3.40 ft over the pitch = the table
(±2.75 / 3.3 + the 0.1 m it stands sunk); the grating flight's handrails 1.7 cm outside the grind (left) but 0.77-0.91 m over the fitted
flight's line, the grind was 0.95: `flights.grate.handrail` 0.86; the prop `railing_1m` centred on its line but 0.846 m tall at its 1 m
span, the grind was 0.98: `rail.h` 0.85 (121 placed). Not seen in a browser (model measurements only).
Proof: `/mnt/project-files/grind-rails/badlands_guard_rail_before_after.jpg` (the grind line drawn red; HEAD f5a9153 + this change).

## SKATEBOARDING — THE GRINDS, THE BALANCE METER, THE WALLS — 2026-11-20
mondo, from the list of ideas after the off-ground clock: "Let's do 3, 4, and 6." All three in three-renderer.js "SKATEBOARDING",
tables in data.js `HQ_SKATE_RULES` (renderer fallbacks in `HQ_SKATE_DEFAULT`, keep the keys in step).
- **THE GRINDS** (`grinds`, `grindSwitchMs`): a rail is no longer one grind. `R.grind.kind` is picked AT THE LOCK by the arrow held
  (↑ `nose` · ↓ `five0` · ← `board` · → `lip`; none = `fifty`, the old labels) and changed ON THE RAIL by an arrow's press
  (the grind branch) or a flick of the stick with a mouse button held (`_hqRideStickMove` → `_hqRideGrindFlick`; the diagonals =
  `crooked` · `overcrook` · `smith` · `feeble`). `_hqRideGrindSwitch` is the ONE change. Per kind: `pts` (its chip), `per` (× the
  grind's points a second), `bal` (× the rail's push), `tuck` / `spin` (the deck's pose, eased into `R.deckTuck` / `R.deckSpin`,
  zeroed when the grind ends). A kind pays its chip ONCE per rail (`g.used`), so switching back and forth cannot farm the
  multiplier. Tricks out of a grind were already there (SPACE hops off, then the stick); nothing changed.
- **THE BALANCE METER** (`balance`): the grind branch sends a `balance` beat `{ k: R.bal / grindBalance, hard, label }` every
  `tickS`; map.js `_hqBalMeter` draws `#hqBal` (index.html, CSS `.hq-bal` in styles-base.css: the bar, red ends, the needle, the
  grind's name + "A / D"; `.warn` past 0.65). No beat for 600 ms hides it (no "off" beat exists). The rail pushes harder by the
  kind and by the off-ground clock: drift × `bal` × min(`rampMax`, 1 + `R.offT` × `rampPerS`).
- **THE WALLS** (`wall`, `tricks.wallride` / `tricks.wallplant`): a move refused IN THE AIR goes to `_hqRideWallTouch` before the
  old stop (`_hqRideSlide`). `_hqRideWallNormal` reads the wall's face with twelve `_hqAirOK` probes round the body, `wall.tall`
  over the feet (a kerb is no wall); it runs only on a refused frame (RULE #1e: no scan). Glancing = THE WALLRIDE (`R.wall =
  { nx, nz, t, side }`: the heading turns along the wall, gravity × `grav`, paid `perSec`, the body and the deck lean `lean`,
  no steering, no tricks; SPACE jumps off; ends when the wall runs out, at `maxS`, or too slow). Near square-on with SPACE held =
  THE WALL PLANT (the heading mirrored, `plantV` up). `wall.max` wall moves per stretch off the ground (`R.wallN`; a rail's lock
  or the ground zeroes it). Both keep `pl.air`, so the line stays open and the off-ground clock runs.
New beats: `balance`, `grindswitch`, `wallride`, `wallplant`. `hq.ride()` now carries `grind.kind`, `grind.bal`, `wall`.
PROBED (HEAD aab65ce + this change, training room, `playtest_city.js`): an arrow's press changed NOSEGRIND to BOARDSLIDE and added
the chip; the wallride locked on the +z wall (heading turned along it, chip, the clock running, the deck under the feet on the
wall); the wall plant mirrored the heading and added the chip; the meter drew. NOT SEEN: a real mouse flick on a rail, the feel
of the numbers, the nose / 5-0 tilt's sign on the deck (small on the picture), any of it in Disaster City.
PROBE TIPS: `playtest_skate_offline.js` no longer loads (it predates the three.js upgrade): use `playtest_city.js training` with
`"eval"` views and `ThreeRenderer.hq.dev.rideRaw()` (the live `R`, `pl`, `keys`, `shell`; new this day). The training room plays
its intro cutscene some seconds in and that pauses the ride: put the view that matters FIRST. The screenshot holds the game loop,
so a HUD piece that hides on a timer (the meter) is gone on the picture unless the eval holds it.

## SKATEBOARDING — THE FLOOR IS LAVA (the off-ground clock pays the line) — 2026-11-20
mondo: "can we make it to where not touching the ground continues your combo/score? Like the floor is lava, the longer you can
stay doing tricks in the air or grinding on rails and not touching the ground, it keeps adding to your score."
three-renderer.js, beside `_hqRideComboAdd`: **`R.offT`** = the seconds since the wheels left the ground, ONE clock for air and
rails (`_hqRideLava(R, dt)`, called once a frame from the air branch and the grind branch; the step zeroes it when the rider is
on the ground and not on a rail). While a line is open every second pays `lava.perS` points × (1 + offT × `lava.ramp`) and every
`lava.multEveryS` seconds adds one to the multiplier. The score is ONE read now: `_hqRideComboScore` = pts ×
`_hqRideComboMult` (tricks + `_hqRideLavaSteps`); `_hqRideComboEmit(R, tick)` is the ONE `combo` beat (the five inline copies
are gone). New fields on the beats: `combo` carries `offT`, `lava` (the steps), `tick` (the 10 Hz refresh, `lava.tickS`);
`bank` carries `mult` + `offT`; a new beat `lava` when the multiplier steps. map.js: `_hqComboTick` rewrites only the number and
the head words on a tick (no rebuild, no pop); `_hqLavaTail` prints "OFF THE GROUND 4.2 S" from one second on (mondo 11-20: the word "lava" is NEVER shown to the player; it is a code name only); the
banked card adds "6.2 S OFF THE GROUND" from two seconds; the step plays `skateTrick`. Table: data.js `HQ_SKATE_RULES.lava`
`{ perS: 30, ramp: 0.25, multEveryS: 2, tickS: 0.1 }` (renderer fallback `HQ_LAVA_DEFAULT`). What still ends a line: any clean
touchdown (banks it), a bail (loses it). A ramp's surface is ground. The clock starts at take-off, so air before the first trick
counts toward the steps but pays no points until the line opens. `ranks` were NOT retuned: long rail lines now score far higher.
NOT RUN IN A BROWSER: checked with `node --check` only; the card's head row at a long line and the numbers' feel are unseen.

## SKATEBOARDING rev 3 — SEAMLESS: ONLY A FAILED TRICK BAILS, THE FITTED STANCE, THE FALL + THE GET-UP (2026-09-17, local delivery)
The user's brief: "way too easy to fall — running into objects makes me fall;
riding should be as seamless as walking (Tony Hawk / Jet Set Radio); only fall
on a failed trick; after a fall get back upright on the board (the character
got stuck sideways until a landed trick); the character runs the whole time
when it should idle on the board and only kick now and then." All of it in
three-renderer.js's "SKATEBOARDING — THE RIDER" block, data.js `HQ_SKATE_RULES`
and sprites.js. **THE BAIL RULE**: `_hqRideBail` is reached ONLY by a rotation
still turning at the touchdown (`unfinished`), a spin landed off-axis
(`offaxis`) and the balance lost on a rail (`balance`) — a wall / a prop / a
blocker is **`_hqRideWall`** (head-on = the speed scrubs to `wallScrub` 0.15 of
itself, glancing keeps the share it made, a door's lane a walking pace), a
walk-off DROP of any height is a landing, a CAR KNOCKS the rider along its
heading (`R.hd` / `R.v`, the hop) still on the deck; `bailV` / `bailDrop` stay
in the table as retired keys. **THE LATE LANDING**: a trick ≥ `landGrace` (0.8)
done when the ground comes up is snapped complete through `_hqRideTrickDone`
(the one finisher the trick tick and the landing share); a queued trick never
started is dropped. **THE SIDEWAYS BUG**: the bail never reset `flip` / `roll` /
`deckRoll` / `spinAcc` / `stance` — a bail mid-corkscrew left the root half
turned until the next clean landing wrote zeros. It resets every one now, the
roll runs out under the slide (0.35 ×, then 0.93 / frame), no root tumble. **THE
BAIL IS TWO CLIPS**: sprites.js `HQ_SKATE_CLIPS` (baked onto the walker's rig
beside `hqRide` like the gun clips) — `hqFall` = UAL2 `Slide_Start` (a run
into a slide on the floor) for `bailFall` 0.6 of `bailMs` 1400, then `hqGetup`
= `Slide_Exit` for the rest, each ONE playthrough sized to its share
(`_hqRideBailPhase` → the clip picker); THE SKID: the deck is never hidden —
it shoots 1.6 m out ahead on a sine and slides back under the feet by
`deckBackMs`. **THE STANCE IS FITTED** (`_hqRideFitStance`, every 0.25 s while
the ride clip plays): the LeftFoot / RightFoot bones measured in the model's
frame → the pose yaw that lays the foot LINE along the deck (the candidate
nearest `stanceYaw`: regular / goofy) and the deck CENTRED under the feet's
midpoint (`R.fit`, eased; `R.deckOx / deckOz` in the group's frame) — a flat
−90° put Idle_10's forward foot half a metre off the deck's side (measured).
**THE CADENCE**: `pushEvery` 0.85 s / `pushV` 4.2 / `friction` 0.993 (four
strokes to cruise, a long Tony Hawk roll), the stride is `hqPush` = UAL1
`Jog_Fwd_Loop` for `pushMs` 520 (the Running sprint is gone from the deck);
above **`cruiseV`** 10.5 W only HOLDS the speed (no friction, no stride — the
rider stands on the deck, `kickEvery` [2.5, 5.5] the occasional kick);
`turnMin` 0.4 = the carve's floor at a crawl; the grind's drift 0.25 /
balance 0.75. **THE COPING** check moved BEFORE the move (`here.t ≥ qpTop −
0.2` with the next step at / past the lip): the ground probe's body pad left
the curve a frame before the feet reached `qpTop`, and at a cruising pace that
read as a walk-off into the air and a "wall" inside the pipe. **THE PROBE**:
`node playtest_skate_offline.js <room> '<steps>' [tag]` (repo tooling — the
gun probe's mirror: every repo GLB from disk, the deck at the repo root, the
walker a POSED rig; `hq.skate(true)` + `hq.dev.press` + `hq.dev.lookAt` for a
side view; PLAYTEST_NOTES "THE SKATE PROBE") photographed the stance from two
sides, the stride, the fall lying on the floor and the rider back upright on
the deck. `npm test` runs hq-skate.test.js (16; hq-city.test.js reads the
knock). UNSEEN LIVE (RULE #1c): the clips at 60 fps (the slide's run-in, the
get-up's speed — `bailFall` / `bailMs` are the edits), the jog stride's read
against the deck, the fit on the CAST rigs (the probe posed the creator base).

## SKATEBOARDING — THE WAY ROUND + THE THIN BODY (invisible walls on the board only) — 2026-11-15
mondo: "things will block my movement when skateboarding, but then when i get off and walk i can walk past them just fine. Why are
there invisible walls for skateboarding only? Make these lamp collision boxes thinner" (the Main Hall's globe lamps).
**Cause**: the board and the feet read the SAME colliders (`_hqSurface`). Two things made a wall of them on the board only:
(1) the response: a walker brushing a collider's edge slides round it; the board STOPPED DEAD on any touch (`_hqRideWall`, 15% of the
speed a frame). `_hqRideObstacleSlide` (the glance) skips every blocker with a mesh collider (`b.mc`), which is most props now.
(2) the reach: `_mcFeet` asked the model's spans over the whole body disc (0.34 m) from a step up to the head (1.75 m), so the globe
lamp's globe (r 0.2 m at 1.5 to 1.9 m, measured off the GLB) on its 1 cm pole was solid about 0.5 m out from the pole, down to the floor.
**Fix** (three-renderer.js; nothing on `state`, nothing relayed; every room, every prop):
- THE THIN BODY: `HQ_MC.shoulder` 1.3 / `headR` 0.14, `_mcBodySolid(b, x, z, lo, feet)`: full disc up to the shoulders, only the
  head's width above them. `_mcFeet` (walker, rider, the people's nav) and `_hqAirClearOfBlockers` (jumps, ollies) use it. A span that
  reaches under the shoulders (wall, counter, car) is unchanged. Cost: shoulders may brush a part that starts over 1.3 m.
- THE WAY ROUND (in `_hqTickRide` after `_hqRideObstacleSlide`): a ground step that made under 30% of its way tries the same step
  turned 0.3 / 0.6 / 0.9 / 1.2 rad to either side (the keys' side first); the first free one is taken, the heading turns onto it, the
  speed keeps its cosine. Square-on finds none and still stops; a door ahead (`_hqFindTarget`) keeps the press-in; not on a profiled ramp.
UNSEEN LIVE (RULE #1c).

## SKATEBOARDING — THE WAY OUT OF A COLLIDER (stuck in a fence after a grind) — 2026-11-15
mondo: "got stuck clipped inside this fence after i was grinding on it, i cant move" (Disaster City, a curved-top bars fence by the water).
**Cause**: a blocking railing is a GRIND (its top, sloped y0 → y1 with the ground) plus a WALL to the walker (data.js hqTerrainCompile
`pushRun`: 0.12 m thick, cut in 1.2 m pieces, each piece's top = the HIGHER of its two ends). Every grind exit left the body ON the
rail's own line. Where the rail's height at that point is under the wall piece's top (any fence down a slope, a fence beside a taller
wall), the landing's free ground read answers the wall's top, which is over the feet, so the landing falls back to the bare ground:
the body comes down INSIDE the wall's reach (0.06 + body 0.34 m), where hqTerrainFeet refuses every step. A headless count over the
city's blocking rails: 683 of 2,665 sample points along them did this.
**Fix** (three-renderer.js, block "THE WAY OUT OF A COLLIDER" before `_hqTickRide`; nothing on `state`, nothing relayed):
- `_hqRideClearSide(pl, R, rail, s)`: the side of the run with ground to come down on (least drop, never deep water). A grind that
  ends ON the run leaves sideways by it: too slow (the hop turns across the run at 2.2 m/s), the balance bail (1.8 m/s), the board
  put away on a rail (the body steps 0.8 m beside it). The end of the run and an ollie off keep going along the run as before.
- `_hqStuckFree(pl)`: the body is put on the nearest spot it can stand and walk from (rings of 16 out to 8 m; first pass its own
  level: not over +0.5 m (never up onto the fence's top), not under −2.5 m, dry ground; second pass anything standable).
- `_hqStuckLanded(pl)`: every landing (the rider's `_hqRideGravity`, the walker's) whose spot refuses the body runs it at once.
- `_hqStuckWatch(H, pl, dt)` (top of `_hqTickWalker`, so on foot and on the board, every room): a movement key / the touch pad held,
  the body not moved 3 cm for 0.45 s, and its spot refused (`_hqSurface(x, z, y) === null`) runs it. Not in the air, swimming,
  climbing, seated, dashing, at a helm, grinding or bailing. A body pressed against a wall on a valid spot costs one surface read.
Covers every rail in `_hq.rails` (the pack fences, flights' handrails, escalators, guard rails, bridges, the gallery, the mezzanine arcs,
prop rails) because the exits and the net read only `_hqRailAt` / `_hqSurface` / `_hqAirOK`. UNSEEN LIVE (RULE #1c).

## SKATEBOARDING rev 2 — THE RIDE STANCE, FAKIE, THE KICK, HOLD TO JUMP — 2026-09-15, local delivery
The user's brief: Idle_10 on the deck with the feet on the board, the
occasional run/kick, skate backwards with S, jump higher the longer SPACE is
held. **THE RIDE CLIP**: sprites.js `HQ_RIDE_CLIP` (= the library's Idle_10,
lib 2); three-renderer.js `_hqSpawnCharacter` bakes it onto the WALKER's rig
only as slot `hqRide` (a clone of the def — never the shared table; a def
without the library keeps its idle, `_playUnitModelAnim` falls `hqRide` →
idle); the clip picker plays `hqRide` on the deck, `run` for the stride.
**THE STANCE**: `_hqRidePose` turns the body `stanceYaw` (HQ_SKATE_RULES,
−π/2 = regular, chest to the right of travel; +π/2 = goofy) INSIDE the
travel frame — `e.model.quaternion = Euler(flip, yaw, roll + lean) ·
RotY(poseYaw)` — so Idle_10's feet-apart stance lies ALONG the deck and a
front flip still turns about the travel's lateral axis; `R.poseYaw` eases to
0 for the push / the kick / the bail (squared up for the stride). **FAKIE**:
S rolling forward is the brake; from a stop S is the fakie push (`R.v`
NEGATIVE along `hd`, `reversePushV` per cadence, capped `reverseMaxV`; W
while backwards brakes first); every speed read in the tick is `Math.abs`
now (the wall rule's progress carries the roll's sign, the grind lock's
direction folds it in, the door hand-off caps both ways). **THE KICK**:
coasting ≥ `kickMinV` the rider throws in a stride every `kickEvery` [lo,
hi] s (`pushAnim`, +0.25 m/s, beat `kick` → map.js plays `skatePush` low).
**HOLD TO JUMP**: the press pops `ollieTapV` (4.6 → ≈ 0.6 m); SPACE held
keeps lifting `ollieHoldAcc` (13 m/s²) for up to `ollieHoldS` (0.42 s) —
`R.holdOn` / `R.holdT`, cleared by the release, the cap, a grind hop-off;
a full hold ≈ 1.65 m (the old fixed ollie was 1.46). `ollieV` now only
sizes the grind's hop-off. hq-skate.test.js rev 2 (four tests) proves the
tap < half < full apexes, the fakie roll + the wall behind, the kick
cadence, the stance sites. UNSEEN LIVE (RULE #1c): Idle_10 turned sideways
on the deck (if the feet hang off, `stanceYaw`'s sign is the edit), the
squat during the hold (`scale.y` 0.94), the stride's ease.

## SKATEBOARD CONTROL CORRECTION — 2026-09-15, local delivery
First-push camera yaw must be converted to +Z-front rider yaw with
`atan2(sin(cam.yaw), -cos(cam.yaw))`. A/D subtract the right-minus-left
input from rider yaw. `_hqRideTurn` applies the inverse shortest heading delta
to camera yaw, keeping mouse-look offset through carves and rail bends.
Airborne stance/spin does not steer the camera. The grind branch updates the
rider group position and yaw before returning. Regression checks live in
`hq-skate.test.js`; cache token `20260915-skate-controls-02-cors`.
Local changes only; no browser playtest or upload.

## SKATEBOARDING — THE RIDER (HQ plan 9.8 stage 1) — 2026-09-15 rev 23, local delivery
A walker MODE, never a game mode: nothing on `state`, nothing relayed
(RULE #2; hq-skate.test.js reads the block for `state.` and online.js for
the word). **B** drops the deck / picks it up (three-renderer.js
`_hqRideToggle`; the arrows are their OWN keys now — `up / down / left /
right` — the walker reads them as WASD, the rider as tricks; B sits before
V in `_hqKeyName`'s line so the door gun's and P's pins hold). The block
"SKATEBOARDING — THE RIDER" (before the per-frame section) owns `_hq.ride`:
`_hqTickRide` takes the frame from `_hqTickWalker` while `ride.on` —
momentum (`v` along `hd`; W pushes on a cadence, S brakes, A / D carve,
time-based friction), THE OLLIE (SPACE = HQ_JUMP_V), GRINDS (an ollie
coming down within `grindSnap` of a rail in **`_hq.rails`** locks —
`_hqRailAt` / `_hqRailNearest` are ONE geometry for a straight run
`{ x0, z0, x1, z1, y }` and an arc `{ arc: true, r, a0, a1, y }`; A / D
balance; the end hops off), RAMPS (**`_hq.ramps`**: a `prof: 'qp'` row
is a SURFACE — `_hqRampSurfaceAt` is a layer of `_hqSurface` after the
gallery's and a mass in `_hqAirOK`; the coping launches; a flat register
turns a rise taken at speed into a hop), TRICKS (← kickflip · → heelflip
· ↑ front flip · ↓ backflip · W corkscrew · A / D a 180 each, an odd
count lands FAKIE · SHIFT the grab — rotations on the rider's model
(order YXZ about its centre, `_hqRidePose`) and the deck, no new clip),
THE COMBO (pts × tricks, live on `#hqTrick`, BANKED on a clean landing;
a trick still turning / a spin off-axis / a head-on wall at speed
(progress along the heading — the axis slide cannot see a wall) / a rail
lost = BAIL, the line lost). **THE REGISTERS (THE PARK RULE)**: `_hq.rails`
/ `_hq.ramps` start empty in `_hqEnter`'s literal and every builder
pushes — the mezzanine's rail arcs (`_hqBuildShell`), the gallery, the
cave, and `_hqRegisterPropPark` at BOTH prop-placer sites for a catalogue
`rail: { h }` (`railing_1m`) / `ramp: { w, len, h, prof? }` (`riser_*`,
`quarter_pipe` — a new proc; two face each other in Room P1). **THE
TABLE** is data.js `HQ_SKATE_RULES` (`_hqSkateRules` merges it over the
renderer's `HQ_SKATE_DEFAULT` — keep the keys in step, the test diffs
them); `free: true` = STANDARD ISSUE (the user's rule, the door gun's
precedent) — `free: false` puts THE DECK in Room 26 as a find of kind
`deck` (`hqBuildFinds`, `find_deck`, `hqCollectFind` → `door.hq.skate.
deck`). `hqSkateStatus(profile, { force })` is the ONE read (map.js
`_hqSkateOpts` → `opts.skate.issued`; the strip pill `#hqSkate`, click =
B; the OFFICER sheet's THE BOARD row); `hqSkateBank(profile, ev)` the ONE
write (map.js `_hqSkateFile`, one transaction per banked line / bail:
`door.hq.skate = { deck, since, best: { score, text, date }, total,
lines, bails }`). Beats reach map.js through `opts.onSkate` (`_hqSkateEvent`:
the trick line, six audio.js recipes `skate*`, the books). THE DECK is
the user's GLB (`_MISC_GLB.skateboard`, MODEL_INDEX §3d; `_hqRideDeckBuild`
fits it by span to 0.84 m, pre-turned π/2 to the rider's +Z, over a
stand-in). `_hqRideMem` carries the board through a door (`_hqRideArm`
after the population; `_hqGoTo` keeps it rolling at ≤ 2.5 m/s). Dev:
`?skate` / `EW_HQ_SKATE` = issued, `EW_HQ_NO_SKATE` = off; API
`hq.skate / skating / skateIssued / ride / rails / ramps`. `npm test` runs
`hq-skate.test.js` (the ride itself in a vm sandbox). UNSEEN LIVE (RULE
#1c): everything — the deck under the feet, the flips' pivot, the grind
height on the mezzanine arc, the quarter pipe, the trick line, the sounds.

## THE VEHICLE BATCH + THE TRAIN WAY (HQ plan 9.3 `train`) — 2026-09-15 rev 21, local delivery
Nine Meshy vehicles on R2 `Assets/misc/` (MODEL_INDEX §3c). Renderer:
`_MISC_GLB` rows `suv · cadillac · copcar · cybercar · firetruck ·
schoolbus · ambulance · subway_front · subway_cart`; **`_VEHICLE_KIT`**
(after `_hzMiscKit`) = per vehicle `m` (length, fitted `span`), `yaw`
(the pre-turn that puts the NOSE at +Z — a TARGET, unmeasured: a nose
that lands backward is `yaw: Math.PI` on that row, sideways ±π/2),
`foot`, the stand-in box, `lift`, `beacon`; **`_hzVehicle(kind, o)`** is
the ONE placer (`_hzVehicleProc` fallback = a lit box on wheels, so
EW_PERF_LOW still shows a car; the beacon pulse on the board only).
Placed with `_nrProp` in the URBAN settings (Nuketown's yellow boxes are
gone; Cyberpunk, the Stadium, the Strip, Downtown's EVACUATION) — the
site rooms inherit them. Room P1 parks five cars: the Sedan +
`DOOR_HQ.catalogue` rows `car_suv / car_cadillac / car_cop /
car_ambulance` (`base: 'misc'`, **`vehicle: true`** — map.js's booth
counts that flag); `car_cyber` / `fire_truck` / `school_bus` are
catalogued, unparked. **THE TRAIN** is the THIRD `way` kind:
`DOOR_HQ.ways.train`, `routes.subway`, link `tunnel_cyberpunk` — Room 2's
tunnel (a FREE end on the track bed, doors facing the platform; the
`train_car` prop is retired, never re-add it) ⇄ Cyberpunk's north wall x
−10 (the body half inside the wall — the wall is the tunnel).
`_hqWayBuilders.train` = the subway front (nose −X, doorway at x 0) + the
cart (the FREE end only — a wall end stands the front car alone so the
body never crosses the next lane's door) through `_hzVehicle`, THE
ARRIVAL ticker (26 m in over 3.2 s, nose first), the door leaves on the
way tick; **a way builder may return `blockers`**
(discs in its own frame — `_hqBuildWay` places them in the room's).
audio.js `wayTrain`. Downtown's / CERN's platforms wait on a free north
lane. `npm test`: misc-models.test.js (the vehicle block), hq-world,
hq-stage2. Unseen live (RULE #1c): every facing, the beacons, the
arrival, the half-buried body.

## THE DOOR GUN rev 3 — THE MODEL, THE SHOT, THE RECALL (Phase 9 Delivery 3 — THE GUN READS) — 2026-09-16, local delivery
The user's retro ray gun (R2 `Assets/door/models/Meshy_AI_a_retro_gun_that_
shoo_0916054449_texture.glb`, repo `doors/`; MODEL_INDEX §3b) is
`DOOR_HQ.catalogue.door_gun` (data.js; `span` 0.62, `gun: true`). **ONE
tuning row**: `HQ_PORTAL_RULES.gun = { key, bone, span, pos, rot, muzzle }` —
the grip in the hand bone's frame (metres / degrees) and the barrel's end in
the gun's own frame (metres from the instance's base centre, +X the barrel —
the Meshy long-on-X convention, muzzle read as −X UNMEASURED: a barrel that
lands backward is `rot[1]` ± 180). **THE BUILDING** (three-renderer.js, the
gun helpers right after `_hqPortalRules`): `_hqGunAttach` parents it to the
walker's RightHand through `_hqAttachHeld` (the Janitor's-mop holder), shown
only while DRAWN (`_hqGunShow` from `_hqPortalDraw`); `_hqGunMuzzle()` is
the ONE origin (world metres; the chest + half a metre while the GLB streams).
Drawn: THE LASER SIGHT (`_hqPortalSight`, a 1 px additive Line muzzle → hit
+ a dot; white while F is held), THE STANCE (standing, the officer squares up
on the aim), THE WORD (D3a: `_hqPortalGhostLabel` — `HQ_PORTAL_RULES.reasons
[reason]` over the ghost's lintel in red, the surface + `A / B` in green).
**THE SHOT**: `_hqPortalPlaceAim` files the record at the click as before
and builds with `{ fresh, flight: { from: muzzle } }` → `_hqPortalFlight`
hides the frame, flies a tumbling miniature + a comet trail on a shallow arc
(`HQ_PORTAL_RULES.shot`: msPerM / minMs / maxMs), then UNFOLDS it about the
opening's centre (ease-out-back, `unfoldMs`) over `_hqPortalLandBeat` (the
old mote ring + a shock ring in the surface's plane + a 600 ms PointLight +
`doorGunLand`); `_hqGunFire` at the trigger = muzzle flash + sparks + the
camera's pitch kick (`shot.kick`, eased back over `kickMs`) + the walker's
ranged clip (`_attackChainFor('ranged')`) + `doorGunShot`. A slot removed
mid-flight kills the projectile. **D3b THE SHAPES**: `HQ_PORTAL_RULES.
shapes` — the placed frame's aperture rim is a circle (A) or a four-segment
ring turned a quarter (B, a square), the jamb-lamp caps a ball / a cube.
**D3c**: a mouth re-arms only `rearmMs` (250) after its last crossing
(`rec.lastCrossAt`, the hatch-loop cap); **F is a TAP on the release** (the
press stamps `H.portal.fAt`, `_hqPortalTickHold` runs from
`_hqPortalTickAim` every frame) and a HOLD of `recallMs` (600) with a door
placed = **THE RECALL** — `_hqPortalRecall` drops both records at once
(`_hqPortalRemove(slot, { keep: true })` keeps the group), flies each frame
home to the muzzle shrinking on its own comet, `doorGunRecall`, then
`onPortal({ kind: 'recall', n })` → map.js clears the pair on the profile
(`hqPortalClear`, one transaction) + the toast. **D4**: `_hqPortalHop` out of
a flat twin nudges the body along the twin's normal up to `exitNudgeM` (0.6)
until `_hqAirClearOfBlockers` passes at the feet and the head. API:
`hq.portalRecall()`, `hq.gunMuzzle()`. **THE BOARD**: sprites.js
`RACE_MODELS_3D['door agent']` (both genders) carries `hold:
_DOOR_AGENT_HOLD` (sprites.js loads before data.js — the row is the
fallback; three-renderer.js `_unitAttachHeld(m, hold, ts)` merges the live
`HQ_PORTAL_RULES.gun` over it at attach time, parents the catalogue GLB to
the rig's hand bone at real scale (`ts / HQ_TILE_M` px per metre, the bone's
world scale undone), `_ew_noTwin`, and it rides the rig cache with the body;
any def may carry `hold` now). Every placement is a SHOT from the gun:
three-vfx-effects.js `_sigDoorGunShot3D` (registered `raceDoorGun:shot` —
a folded frame in the agent's teal on a comet trail from the caster's hand
to the tile, the muzzle flash, a shock ring on landing, the two cues voiced
INSIDE the recipe so the guest hears them — `playDoorSfx` is never relayed)
fired by battle.js through `window._doorGeom` (relayed `vfx3d-x`, RULE #2)
before Knock Knock's two doors (the second `delay: 140`), Breaking and
Entering's door, EXIT and the Trapdoor; the door recipes rise under it. The
basic attack stays the punch (the Closer's kit). audio.js: `doorGunShot`
(a ray-gun zap) / `doorGunLand` (the unfold) / `doorGunRecall` (the zap in
reverse) in `_DOOR_SFX_RECIPES` + `_DOOR_SFX_GAIN`. NOT BUILT: D3d (the
boom's pitch clamp in a loop, the fade after the third crossing — playtest
first), the `hard` reachability test (item 9), a holstered gun on the hip.
`npm test` runs hq-portal.test.js (14 tests: the hold's arithmetic in a vm).
UNSEEN LIVE (RULE #1c): the grip and the muzzle on the Player / Belle rigs
(`HQ_PORTAL_RULES.gun.pos / rot / muzzle` are the edits), the gun's scale in
a unit's hand at tile scale, the flight's arc and the unfold's overshoot,
the sight's brightness under each room's light, the three cues' loudness.

## THE DOOR GUN rev 4 — THE HOLD, THE HAND, ONE TRIGGER, THE WALL, THE CARRY (Phase 9 polish) — 2026-09-16, local delivery
The user's five fixed and MEASURED with `playtest_gun_offline.js` (repo tooling: the
offline HQ harness + every repo GLB served from disk, so the walker is a POSED rig
holding the real gun; keys through `hq.dev.press`, pointer lock stubbed — see
PLAYTEST_NOTES "THE DOOR GUN PROBE"). **THE HOLD**: `HQ_PORTAL_RULES.gun` = `rot
[0, −90, 90]` (the gun's +X barrel down the hand bone's +Y fingers, its +Y top along
−Z), `pos [0, 0.05, 0.06]` (the grip in the palm), `span 0.36` (`_hqGunAttach` passes
`h: G.span` — the holder read the catalogue's 0.62 before); a held prop is never
frustum-culled. **THE ANIMATION**: sprites.js `HQ_GUN_CLIPS` (UAL1 `Pistol_Aim_Neutral`
+ `Pistol_Shoot`) baked onto the walker's rig as `hqAim` / `hqShoot` (the `hqRide`
pattern); drawn + standing = `hqAim`; the shot plays `hqShoot` first. **THE HAND**:
in first person the gun is a VIEWMODEL under the camera (`_hqViewmodel` /
`_hqViewmodelTick`: the GLB at the rules' span, a black glove round the grip, the
cuff off the corner; `viewmodel.pos` / `adsPos` / `rot` / `bob` / `kick` in the rules;
the camera is added to the scene for it; `_hqGunMuzzle` answers its muzzle in FP).
**ONE TRIGGER**: LEFT CLICK shoots the SELECTED threshold (`H.portal.slot`, A first —
the ghost / sight / word wear its colour and the ghost judges THAT slot), a shot
auto-advances to the other, R flips, 1 / 2 pick (`_hqPortalSelect`, `_hqPortalFire`;
`buttons: { fire, aim, select, a, b }`); RIGHT CLICK held = AIM DOWN SIGHTS
(`_hqPortalAds` → `adsK` eased over `ads.ms`: the lens to `ads.fov`, the mouse ×
`ads.sens` via `_hqLookGain`, the boom to `ads.boom`, the viewmodel to the centre).
`_hqKeyName` knows R / 1 / 2 (before Q — the pinned line). **THE WALL**:
`_hqPortalWallSnap` moves a hit within 0.6 m of a box room's perimeter (or a
rotunda's drum) ONTO the shell plane (the march reads the walkable set, which stops a
body short of every wall — the frame floated and its back read as air); the aim
computes the wall door's OWN centre (on the floor in front when low, under the
ceiling when high) and the fit tests the FRAME's corners with a frame-sized front
(`_hqPortalFrontSolidAt`, a 6 cm pad, 0.45 m out) — never the walker's body pad; TOO
CLOSE is a floor door under you only; the wall lane is 1.45 m; in third person the
march starts at the officer's head. **THE CARRY** (no new physics engine — gravity
existed, horizontal momentum did not): `_hqTickWalker` measures `velX / velZ / velY`
off the frame and `pushX / pushZ` (the intended walk); a WALL door is crossed by
TOUCH (`_hqPortalWallTouch`, `carry.touchM` 1.05 past the discs, moving or pushing
in); `_hqPortalMapCarry(v, A, B)` (pure; `_hqPortalFrame` = the plain twin of
`_hqPortalBasis`) maps the entry vector through the pair — into A → out of B, up
stays, sideways mirrors, ≥ `carry.minOut` out of a wall, ≤ `carry.max`; the walker
keeps it as `pl.mvx / mvz` (`_hqTickCarry`: the walk's own slide / step rules, run
off over `carry.groundS` on the ground, kept in the air); `_hqPortalWallExit` stands
you clear of the twin's discs; wall → wall keeps the look's offset; across a room
change map.js calls `hq.portalCarryFor(twin)` before `_hqGoRoom` and
`_hqGoTo('portal:x')` spends `_hqPortalCarryMem`. Probe-only dev reads:
`hq.dev.walk()` / `playerGroup()` / `press()`, `hq.portalViewmodel()`. `npm test`
runs hq-portal.test.js (20). UNSEEN LIVE (RULE #1c): the grip on the CAST rigs
(the probe posed the creator base; `gun.pos` is the edit), the ADS feel, the
viewmodel's scale at the real lens, the fling through a ceiling hatch at speed.

## THE DOOR GUN rev 5 — THE NEW MODEL, PORTAL'S TWO BUTTONS, THE FAR PREVIEW, THE LEAF, THE FLING — 2026-09-18, local delivery
The user's brief, straight from Portal. **THE GUN** is `DOOR_HQ.catalogue.door_gun` = `Meshy_AI__0916054803_texture.glb`
(`base: 'misc'` — R2 `Assets/misc/`, repo root; MODEL_INDEX §3b). MEASURED (the vertex profile along X): its GRIP hangs at
+X, the opposite end from the first gun, so **`HQ_PORTAL_RULES.gun.turn` (degrees about the gun's own up) pre-turns the
INSTANCE in every holder** — three-renderer.js `_hqAttachHeld` (the walker), `_unitAttachHeld` (the Door Agent), `_hqViewmodel`
(first person); the glove / the muzzle / the shot keep the +X-barrel frame. A future gun that lands backward = that ONE field.
**TWO TRIGGERS** (rev 4's selector + aim-down-sights are GONE — `_hqPortalSelect` / `_hqPortalAds` / `_hqLookGain` / R · 1 · 2 /
`adsK` / the lens + boom pull / `ads` + `viewmodel.adsPos` no longer exist; never bring a right-click aim back): `H.onMouseDown`
→ **`_hqPortalFire('a')` on LEFT, `_hqPortalFire('b')` on RIGHT**; `HQ_PORTAL_RULES.buttons = { a, b }`; the ghost judges the
surface for EITHER button (`_hqPortalAim(null)`) and wears `HQ_PORTAL_COLORS.ok`. **THE REACH**: `reach` 160 m; `_hqPortalAim`'s
step grows with the distance (`HQ_PORTAL_STEP_K` × t ≤ `HQ_PORTAL_STEP_MAX`) and a floor hit is stepped back onto the surface —
the preview shows on any surface the eye can see. **THE LEAF**: `leafOpenDeg` 150 / `leafAlways` — a placed wall door swings
near flat and stands open from the landing (`_hqTickDoors`); the room's own doors are untouched. **THE FLING**: out of a floor
hatch the whole entry speed comes out (`C.max`, not 12). `npm test` runs hq-portal.test.js (22). UNSEEN LIVE (RULE #1c): the
grip / barrel on the rigs (`gun.turn` / `pos` / `rot`), the leaf at 150°, the far ghost, the fling.

## SKATE + PORTAL MOVEMENT INTEGRATION — 2026-09-18, local delivery (not uploaded)
Main bb51ae4 base. three-renderer.js: `_hqTickRide` substeps `_hqTickRideStep` at
≤ 1/120 s and records velocity; A/D flip for R.v < 0. `_hqRideSlide` retains the
free tangent; `_hqRideObstacleSlide` follows circular props/NPCs without overlap.
Body-centre ground probes retain the surface's existing body-radius collision pad.
`_hqPortalSweep` checks movement before collision/gravity, including grinds and the
walker, with full rectangular `_hqPortalInMouth` geometry. Wall mouths now hold exits
until the body leaves. `_hqPortalRideExit` puts mapped carry into signed R.v / R.hd
and clears the unused walker impulse. `_hqPortalRideState` keeps plain trick/queue/
combo/stance data through `_hqPortalCarryFor` → `_hqGoTo` on room changes, never rail
objects. Floor hatches do not prematurely bank/bail a trick. Raised wall exits fall;
flat exits keep mapped normal velocity. See the HQ plan/DOOR_MASTER build logs and
hq-skate.test.js regressions. R2: three-renderer.js; Render: index.html with fresh
20260918-skate-portals-0545-cors token; tests/docs repo-only. No browser playtest or
live upload; hands-on feel and cross-room scene-load pauses remain unverified.

Validation completed for this delivery: 49/49 skateboard + portal tests passed,
including 11 new movement/traversal regressions; edited JavaScript syntax and diff
whitespace checks passed. Full-suite attempt: 1642 passed, 6 skipped, seven assertion
failures reproduced on untouched main bb51ae4 (hq-stage2, hq-terrain, hq-urban), and
one interrupted hq-map-remembers process after ~8 minutes. Its seven non-exhaustive
checks subsequently passed; the exhaustive hard-find reachability check remains
unverified. No browser playtest. Full details are in the ZIP's README.txt.

## SKATEBOARDING rev 4 — THE STICK, THE CROUCH POP, AIR CONTROL, THE COMBO CARD (2026-09-19, local delivery)
The user: "impossible to move after I jump because WASD is used for tricks — click and drag for tricks like a hit stick;
WASD still steers in the air; hold SPACE to crouch, release to jump, a meter for the max; a long line's points get cut
off; make it fun, add juice." three-renderer.js "SKATEBOARDING — THE RIDER": **THE STICK** — on the deck the mouse
buttons are the trick stick (`_hqRideStickDown / Move / Up`, read in `H.onMouseDown` / `onMouseMove` BEFORE the strike
and the camera): a button held in the air accumulates the mouse travel and at `flickPx` the flick's DIRECTION fires the
trick (`_hqRideFlickDir` → `_hqRideFlick`; the accumulator resets, a second flick chains) — LEFT ← → ↑ ↓ = kickflip ·
heelflip · front flip · backflip, ↖ ↗ corkscrew, ↙ ↘ VARIAL kick / heel (new, the deck spins as it flips); RIGHT ← → =
180s, ↑ NOSEGRAB / ↓ indy grab (grabs are timed tricks). On the ground the travel is thrown away and the mouse aims;
there is NO strike from the board. The arrows + SHIFT still fire the flips / a grab for a keyboard-only rider. **AIR
CONTROL**: in the air A / D turn the heading (`airTurn`, the camera follows), W / S nudge the speed (`airAccel`) —
never a trick. **THE CROUCH POP** (`_hqRidePop`): SPACE held on the ground charges `R.crouch` over `crouchS` (the body
squats, the `charge` beat feeds THE METER `#hqOllie` — map.js `_hqOllieMeter`, gold + MAX at the top, red past
`crouchMaxHoldS`); the RELEASE pops `ollieTapV` → `ollieMaxV` by the charge; a release inside `popPerfectMs` of the top
= PERFECT POP (`tricks.pop` on the line, a flash). The rev 2 held boost is retired (`ollieHoldS` / `ollieHoldAcc` are
dead keys in the table). **THE COMBO CARD** (map.js `_hqComboCard` / `_hqComboChips`, CSS `.hq-trick-head` /
`.hq-trick-list`): the score pops on every add, the tricks are WRAPPING chips (repeats fold to ×n, the oldest past
nine to "+n MORE" — nothing clips), a banked line wears its RANK (`HQ_SKATE_RULES.ranks`). **THE JUICE**: the landing
squashes the body by the fall (`R.squash` / `R.landK`), a dust puff, a camera dip (`_hqRideCamDip`); four new cues
(audio.js `skateCharge` / `skatePop` / `skateTrick` / `skateSick`). The table keys are in data.js `HQ_SKATE_RULES`
(`flickPx` is the one to tune if flicks fire too eagerly). `npm test` runs hq-skate.test.js (29). Unseen live (RULE
#1c): the flick threshold at a real mouse, the meter's spot, the squat on the cast rigs, the dip's size.
**rev 4b (same day)**: THE CROUCH HOLDS FOR EVER (no deflate; `crouchMaxHoldS` retired), ONE TRICK PER FLICK
(`flickCoolMs` — the stick's travel is discarded for 220 ms after a flick fires), THE FIT (`_hqRideFitMs`: a rotation
started in the air is sped up to end inside `trickFitShare` of the air left, floored at `trickFitMin`; too little air =
REFUSED with the `late` beat, never a bail — `_hqRideAirLeft` is the ballistic estimate off `_hqSurface`; a queued trick
carries its fitted ms) and THE TUCK (`R.grabTuck` / `R.deckTuck` pitch the body + the deck on a grab). hq-skate.test.js (30).

## THE PAUSE MENU BACK + SKATEBOARDING rev 5 — HOLD TO JUMP (2026-09-19, local delivery)
**THE BLANK PAUSE MENU**: the party upload dropped map.js `_hqPauseHeadHtml` / `_hqPauseNavHtml` (the
overlay's title + vitals row and the command column) while `_hqPauseRender` still called them — a
ReferenceError on the first line, nothing landed. Both are back (before `_hqPausePartyHtml`), and the
render is FAULT-TOLERANT now: each section (head · nav · party / member · officer) renders inside its own
try, a throw prints a DID NOT RENDER plate naming the error instead of a blank frame. hq-pause.test.js
guards that every `_hqPause*Html` / `_hqParty*` the menu calls is defined. **SKATEBOARDING rev 5** (the
user: "change the jumps back to a normal jump with holding it to jump bigger; no crouch and release"):
rev 2's HOLD TO JUMP is the rule again — the PRESS leaves the ground at `ollieTapV` at once, SPACE held
keeps lifting `ollieHoldAcc` for `ollieHoldS` (the air branch), a tap ≈ 0.6 m, a full hold ≈ 1.65 m;
`_hqRideAirLeft` counts the lift still to come from a held jump, so a flick thrown on the way up is judged
against the jump it will be. The rev 4 crouch / `_hqRidePop` / the `#hqOllie` meter / PERFECT POP are
retired (the function and the element stand unused; `ollieMaxV` / `crouchS` / `popPerfectMs` are dead
keys in `HQ_SKATE_RULES`, `ollieHoldS` / `ollieHoldAcc` live). hq-skate.test.js's crouch test is the
hold test. `npm run test:quick` + hq-skate / hq-pause / hq-party green. Unseen live (RULE #1c): the
pause frame with the party grids, the hold's feel at 60 fps.

## SKATEBOARDING rev 6 — WASD LIKE WALKING, THE CAMERA IS THE MOUSE'S, THE KICK (2026-09-20, local delivery)
The user: "my character does a pushing animation with his arms instead of a kick animation; I want
AWSD movement with the skateboard just like walking; I don't want the camera to move with A and S —
I control the camera with the mouse, just like walking." **THE ARM PUSH** was a slot collision: the
walker is the Player CAST rig, which already carries `_CAST_POSES.hqPush` = `Push_Loop` (leaning into
a mop handle), and rev 3's bake guard `!def.libClips.hqPush` left the stride unbaked — the mop push
played on every stroke. The skate push is slot **`hqSkatePush`** now (three-renderer.js's bake,
`_playUnitModelAnim`'s fallback → `castKick` → run, the clip picker) and the clip is **THE KICK**:
sprites.js `HQ_SKATE_CLIPS.push` = MAL1 `Spartan_Kick` (lib 2) `trim: [0.4, 1.0]` at ts 1.15 — one
stroke fills `pushMs` (a libClips row may carry `trim`; the bake copies it). RULE: never bake a walker
slot under a `_CAST_POSES` name. **WASD IS A DIRECTION**: `_hqRideWantHeading(H, k, arrows)` = the
walker's own camera-relative input (forward / right flattened; the arrows count on the ground, in the
air they are tricks), `_hqRideDelta(R, want)` the shortest turn from the ROLL's direction (a negative
`R.v` travels along hd + π); on the ground the board CARVES toward it (`turn` at ≥ 3 m/s, up to 3.5×
tighter below — `turnMin` the crawl's floor), pushes on the cadence, a key more than 0.62π off the
roll is THE BRAKE, from a stop (|v| < 0.3) the heading snaps to the keys and the first push goes there
(S with the camera ahead turns the board round and rolls toward the camera — the rev 2 FAKIE PUSH is
retired, `reversePushV` a dead key; a negative `R.v` is only a portal exit's or a bail's); in the air
the heading turns toward the keys at `airTurn` and the speed is nudged by `cos(delta) × airAccel`.
**THE CAMERA NEVER TURNS**: `_hqRideTurn(R, heading)` wraps and writes the heading ONLY — no carve,
rail bend, wall slide or air control touches `_hq.cam.yaw` (hq-skate.test.js scans the block for a
yaw write). hq-skate.test.js (30). Unseen live (RULE #1c): the kick's read on the deck (`trim` / `ts`
are the edits), the carve's tightness at a crawl, the turn-round on S.

## THE LIGHT PASS + THE SUBTITLE + SKATEBOARDING rev 7 (no push clip) — 2026-09-20, local delivery
The user's three: "the skateboarding uses a weird kick to push — I'd rather have no kick animation at
all; character dialogue should still look like subtitles, black bar with white text; the map looks
setting resets between zones and the night mood is too aggressive — more torches or a key light, and the
brightness I set in a dark area blows out the battle". **THE CYCLE BUG (the root of "it resets")**: the HQ
never wrote `document.body.dataset.cycle`, so every room inherited the LAST BATTLE's day / night — a night
map left the night grade (`uNightGrade` × the look's `nightMood`) and the night exposure over a room that
lights itself, a day map left none; the same room read dark one visit and fine the next. Now
three-renderer.js `_hqEnter` writes **`HQ_LIGHT_RULES.cycle`** (`'day'`: no grade, exposure 1 — a room's
mood is its own lights, its fog, its look's retro preset); the battle rewrites the cycle from its map as
before. **THE NIGHT CAP**: `_sceneLookOf` clamps a look's `nightMood` to `HQ_LIGHT_RULES.nightCap` (0.45)
wherever it is worn (a battle's `env.look`); the `HQ_ROOM_LOOKS` table keeps its authored values (tests
pin them) — a mood, never the darkness. **THE KEY LIGHT**: data.js **`HQ_LIGHT_RULES`** (beside
`HQ_SKATE_RULES`, on `window`; three-renderer.js `_hqLightRules()` merges it over `HQ_LIGHT_DEFAULT` — keep
the keys in step) = `ambientFloor` 0.55 (a box room's `mood.ambient` never dims the fill below it — the
torches carry the vibe on top), `fill` / `fillColor` (a cool fill light from behind the key in every box
and open room — no black side on a face), `open` (an outdoor room's hemisphere / sun / lamps by day and
night: the night keeps a real MOON key — nightHemi 0.62 / nightSun 0.4, was 0.42 / 0.22). **THE TWO
BRIGHTNESSES** (three-post.js, the block after `EXPOSURE_MAX`): the Brightness slider is PER PLACE —
`ew_exposure` the battle's (the old key), `ew_exposure_hq` the building's (follows the battle's until
moved); `ThreePost.setExposureContext('hq' | 'battle')` (`_hqEnter` / `_hqLeave`) swaps the active value
and **`_expLk()`** eases the swap over ~0.4 s (`EXPOSURE_EASE_K`) — it is the ONE read every
`toneMappingExposure` write goes through (never `_lkNum('exposure', …)` directly again); a slider move
lands at once and files under the active place; ui.js's slider is labelled `Brightness · EXPLORING /
BATTLE`. **THE SUBTITLE**: map.js `_hqOpenPanel` toggles `hq-panel-say` on `#hqPanel` for every target
that is a PERSON (not a door / counter / notice); styles-base.css "THE SUBTITLE" (appended at the END, after
the HUD pass) makes the card a black bar along the foot of the screen — the name small above, the line
in white — the plate rules never reach it. **SKATEBOARDING rev 7**: NO push clip and NO kick — a push is
the speed + the sound (`R.pushAnim` stays 0; the picker never plays `hqSkatePush`; sprites.js
`HQ_SKATE_CLIPS` = the two bail clips only; the bake guard is `hqFall`); `pushMs` / `kickEvery` /
`kickMinV` are dead keys. hq-skate.test.js (30) pins it; the quarter-pipe test took a longer run-up and
the air-control test judges S while airborne (the retired kick's bump had hidden a landing inside its S
phase). PRE-EXISTING at HEAD, not touched: doorhq.test.js 60 / 61 (the Δ area pass's board reads).
UNSEEN LIVE (RULE #1c): every room under the day cycle (a room that now reads FLAT wants its own lights,
not the grade back), the moon key on the night areas, the eased swap through a door, the subtitle bar
against the walk.

## SKATEBOARDING rev 8 — THE RAMPS (the tangent, the lip, vert, the transition landing) + THE RUN-UP + THE TURNED RECT + THE TRACED WALL (2026-09-21, local delivery)
The user: "the ramps and slopes need to actually be functional — rotate the character back as they go
up, like the board sticks to the curve and then shoots the player up; right now nothing happens; no
reward, no mechanic, no juice; research how old school Tony Hawk games did it; no flower pots / fire
hydrants / trash cans in front of ramps; weird invisible walls in the garage and the cities." **THE
RAMPS** (three-renderer.js "SKATEBOARDING — THE RIDER", the block THE RAMPS after `_hqRideAirLeft`;
the numbers in data.js `HQ_SKATE_RULES`): THPS's transition model on the height field. `_hqRideGrade`
reads the ground `slopeProbe` (0.6 m) ahead and behind the feet along the heading — THE TANGENT IS THE
ROLL: the surface speed runs along it (the horizontal step is v·cos θ; the wall rule wants that share —
it used to compare the shortened step against the full speed and scrubbed the rider on every slope),
`slopeG` (3 m/s² along the incline — gentle, never a simulation) costs a climb and pays a descent, and
a stall on a wall steeper than `rollbackGrade` is THE ROLLBACK (the board turns round and rolls back
down FACING DOWN, `rollback` beat — never a stop on the wall; the crawl clamp leaves an incline
alone). THE LEAN: `R.pitch` eases to the grade (`pitchMax`) and `_hqRidePose` turns the body AND the
deck about the FEET on the roll's lateral axis (`qP`), over the centre-pivot flips. THE LIP
(`_hqRideSetY`): the ground falling away under a CLIMBING rider (`R.gradeBack` = the last probe-length
behind the feet) throws it along the tangent × `kickLaunch` (2.0), capped by the climb's own energy
(`R.rise` — a cinder block is a curb hop) — a kicker launches, a crest at a walk is followed, a flat
walk-off is the drop it was; a prop's flat register (a riser) keeps THE RISE hop. VERT: the coping's
check launches `qpLaunch` (1.15) of the surface speed straight up with `qpCarry` (0.15) of the roll as
drift, `R.vert` turns the heading π over `vertTurn` (0.6) of the estimated hang (`_hqRideTurn` — the
camera never), so the rider comes back down the same wall facing down; THE TRANSITION LANDING
(`_hqRideGravity`) projects the fall onto the surface under the feet (`R.v = v·cos θ + vy·sin θ`) —
down a wall you come out fast (the pump loop), onto a bank facing up you come out slow. SPACE inside
`lipOllieS` of a launch is THE LIP OLLIE (+`lipOllieV`; `ollie` beat with `lip`). THE REWARD: a launch
that hangs `airMinS` LEADS the line (`_hqRideComboLead`) with `tricks.vert` VERT AIR / `tricks.launch`
AIR + `tricks.air.perM` a metre over the launch point (`R.airApex − R.launchY`); the camera kicks up
(`_hqRideCamKick`, `launchKick`); `launch` carries `vert` / `big`; map.js plays audio.js `skateLaunch`
(+ `skateVert` on a coping); `friction` 0.996. `_hqRideLaunch` is the ONE launch (the record, the beat,
the kick). **THE RUN-UP** (data.js `HQ_TERRAIN_RULES.rampRunUp` 10 / `rampLanding` 6): `hqTerrainRunUps
(room, features)` = the lanes before every kicker's foot and past its top (a terrain `ramp` that is not
stairs / an escalator / a helix segment; a PROP ramp — a quarter pipe, a riser — at its approach side,
local +Z of `π − face`), `hqTerrainCompile`'s scatter refuses them, `hqTerrainRunUpOffenders(room)`
lists authored props (their own foot as the tolerance) / counters / spots / trees in one and
hq-skate.test.js FAILS naming them for the garage, the three cities and the mall — ADDING A RAMP = run
the test. Moved: the garage's kickers (both run ALONG the lane now — the west one ran into a pillar
and the south pipe's back), the half-pipe 0.9 m out, a barrel, a sign; Downtown's Cadillac, the SUV /
taxi, the boxes, the church square's tree; two natives. **THE TURNED RECT**: `_hqBlkContains` reads
`b.yaw` (the prop placer files `grp.rotation.y`) — a catalogue rect is in the PROP's frame; read in
room axes every car at 60° / 90° / 270°, every bus shelter, the truck, the train car blocked as an
unturned box (a 5–12 m wall ACROSS the lane). **THE TRACED WALL**: a halls / ley plan's walls are
drawn inside the mask by their chain's reach (`row.push`; `info.gen.wallSlack` the largest — 0.6 m on
the garage's drum) — `hqTerrainSolidAt` lets the walker in that far and `hqTerrainWallAt` (bucketed
on a 3 m lattice, `_hqTWallIndex`) reads the plan walls as walls INSIDE THAT BAND ONLY (never on floor
the mask has always allowed — the motor pool's door onto THE PLATFORM leaves by a half-metre sliver
that clips a wall by 9 cm, and every halls / ley room was solved against that; a plan wall is never a
floor, not even to a free query), so the body stops at the DRAWN face. The city's `solidPad` stays 0.3
(0.05 was tried: the Grid grew a rescue ramp, the kerb scatter moved). `npm test` runs hq-skate.test.js (34). UNSEEN LIVE (RULE #1c): the
lean on the cast rigs at a coping (`pitchMax`), the vert's height (`qpLaunch`), the kicker's pop
(`kickLaunch`), the turnaround's timing (`vertTurn`), the two cues, the cars' footprints, the drum's
wall under the hand.

## THE DOOR WHEEL IN THE ROOM (DOOR_GUN_PLAN.md Phase 3) — 2026-09-25, local delivery
Full log in DOOR_GUN_PLAN.md §11. HOLD MIDDLE CLICK (`DOOR_GUN_RULES.wheel.holdMs` 140 ms) in the room opens
`#hqWheel` (index.html, styles-base.css `.hq-wheel*`): eight wedges from data.js `doorGunWheel(profile, { room: true })`
— the Threshold, then Gust, Archers, Hell, Maw, Frost, Laser, Light. The room runs at `wheel.slow` (0.15) while it is
open (never paused); the RELEASE takes the wedge under the mouse; a pause or a blur closes it untaken. Taking a door
draws the gun. `H.gun.door === 'threshold'` is revs 1–5 exactly. A standing door: LEFT CLICK stands it on the floor
under the aim (walls / ceilings refuse), RIGHT CLICK turns the lane 45°, the default faces away from the officer.
Two stand (the battle's per-player cap), the oldest folds. The record is `profile.door.hq.gunPlaced.list`
(`hqGunDoorPlace` / `hqGunDoorClear` / `hqGunDoorsIn`; NOT `door.hq.gunDoors`, the earned ledger), filed by map.js
`_hqGunDoorPlaced` and cleared on a fresh arrival from Play with the pair. Live acts (`_hqTickGunDoors`): the gust
blows the walker (the carry `pl.mvx / mvz`) and the kickables along its lane all the time it stands, and the maw
draws them in. Hell and frost dress their lanes, the laser marches to the first solid, and the light door is a real
SpotLight (`EW_HQ_NO_GUN_LIGHT`). Every door pulses each `HQ_GUN_RULES.actMs`, and the archers' arrows fly at the
nearest native (visual only until Phase 4's strike). Probe API: `ThreeRenderer.hq.gunSelect / gunWheelOpen /
gunDoorAim / gunDoorFire / gunDoorTurn / gunDoors`. Headless probe gotcha: the aim's march treats a roaming native as a
wall, so a shot from where a native stands in front reads "A STANDING DOOR NEEDS A FLOOR". Test: hq-gun.test.js.

## THE ENGAGEMENT + THE CARRY-OVER (DOOR_GUN_PLAN.md Phase 4) — 2026-09-25, local delivery
Zip `door-gun/ENTROPY_WARS_DOOR_GUN_4.zip`, token `20260925-door-gun-05-cors`. **THE STRIKE** (three-renderer.js
"THE STRIKE"): every frame `_hqGunStrikeScan` looks for a roaming native (`hqEncounterCharOk`) inside a standing
door's act: the gust / hell / frost / light lane (`hqGunDoorCovers`), the maw's disc, the laser to its wall. The
archers strike when their arrows land (the pulse's timer). The report is the swing's own `onEncounter` with
`gesture: 'door'` and `door: { key, at, x, y, z, face }`, and map.js `_hqEncounterFire` lets it through with the gun
drawn (`if (drawn && !ev.door)`). Gates: map.js `_hqGunOpts().strike.ok` (a wild room, the encounter switch),
`HQ_GUN_RULES.strike` = armed `armMs` 3000 after entry (a fight's return never re-engages at once), the native within
`maxM` 12 m of the walker, one strike per `cooldownMs` 4000, and a refused launch (the party down…) backs off 11 s more.
**REPLACED 2026-11-17 (NPC encounters step 3): a standing door's hit is ONE STRIKE OF THE NPC'S LADDER (mondo: yes), not a fight at once: a Civilian runs from the first, Talks at the second. Notes: `docs/notes/npc-system.md` "THE STRIKE LADDER".**
**THE CARRY** (data.js `hqGunDoorCarry`, filed by map.js `_hqEncounterStart` on `_hqEncounterRun.carry`): every
standing door on the fight's board (`hqFieldTransform(field.board).inside`, same floor ±3 m) goes onto its cell with its
hits and its facing (`hqGunDoorBoardFace`: board x = room x, board y = room z). No board (a rotated-seat fight) carries
nothing. battle.js `encounterCarryDoors(free)` runs from map.js `_encounterPlaceSeats` BEFORE `hqEncounterSeats`, and
the seats use `freeSeat` (no seat on a door). Records are `kind: 'standing'` / `'capture'`, `owner` = the party's seat,
`ownerId` = its Door Agent (else null), `_roomAt` = the room record's `at`. **THE OPENING** (`hqGunDoorOpening`, battle.js
`encounterOpening`, run on the arrival's landing before the first activation, and after the ROUND 1 card when there
is no arrival): when the striking door was carried and covers the native lead, the door's own act runs on it
(`_gunDoorGust(door, lead)`… so the chain runs: a native blown onto the carried capture door is TAKEN on the first
frame). Otherwise the act lands as numbers from the battle row: the hit(s), the status, the gust's shove along its
lane, the maw's one tile toward the door. **AFTER** (the commit, `hqGunDoorsAfterFight(p, carry, _encDoorResults(carry))`):
each carried door gets the hp the board left it, a broken or folded one is removed, and a carried capture door is
spent. **THE ONE-WAY WEDGE**: the room wheel is now nine wedges (`wheel.wedges: 9`; the capture wedge after the
Threshold). LEFT CLICK stands a capture door from the bag (`hqGunCapturePlace`, one at a time, a second returns the
first), and RIGHT CLICK cycles the kind the bag holds (`hqGunCaptureChoices`; a Tuned Door is one choice per type, so
the player picks it). The record is `profile.door.hq.gunPlaced.capture`, and every room entry runs
`_hqGunCaptureSettle` (`hqGunCaptureRefund` unless it stands in that room), as does `hqGunDoorClear`. Probe API:
`ThreeRenderer.hq.gunCaptureSel / gunStrikeCheck`. Not browser-probed this delivery. Test: hq-gun-carry.test.js.

## DOOR DASH IN THE ROOM + THE PUZZLES DEFERRED (DOOR_GUN_PLAN.md §5.1 / §5.4) — 2026-09-25, local delivery

The user: "make door dash an actual dash, like double tapping w or pressing c or something to dash, not on the door
wheel but still with the door gun animation", and no puzzles from this plan ("an entirely other beast of a project
that will need human planning and its own specific plan"). DOOR_GUN_PLAN §5.4 and Phase 5 are marked DEFERRED;
nothing puzzle-shaped was built or stubbed. **The dash** (three-renderer.js): on foot, **C** or **W / ↑ tapped twice**
inside `HQ_GUN_RULES.dash.tapMs` calls `_hqDash`: the way is the held keys (camera-relative, the walk's maths), else
the camera's forward; the gun comes out if holstered (`_hqGunShow`, put back 380 ms after the landing unless drawn
meanwhile), `_hqGunFire` plays the shot (the `hqShoot` clip as `pl.strike`, the flash, the kick, `doorGunShot`), and
`_hqDashDoor` unfolds an upright frame (`_hqGunFrame` + a lit pane, the Door Dash colour) half a metre ahead.
`_hqTickWalker` hands the frame to `_hqTickDash` while `pl.dash` is set: the walk's axis-separated slide at
`m / ms` (5.25 m in 200 ms), no gravity (an air dash holds its height), a glow trail, a wall ends it, a Threshold in
the path is crossed (`_hqPortalSweep`). `_hqDashEnd` leaves the officer at `exitV` (THE CARRY eases it) through a
second door. Cooldown `dash.cooldownMs` (800). `_hqDashCan` refuses on the board, at the helm, swimming, climbing,
seated, in the slide, with the wheel open, and without the issued gun (C then says NOT ISSUED; a double-tap stays
silent) — so C keeps diving / descending (the key falls through to `H.keys.c`). The battle row `raceDoorDash` is
unchanged. HQ-only, never online. API: `ThreeRenderer.hq.dash()` / `dashing()`. Test: hq-gun.test.js "Door Dash".

## THE CAR PACK (2026-10-04, thread "Car pack")
mondo's eight low-poly cars on R2 `Assets/vehicles/Car 01` … `Car 08` (Car 01 = `Car.obj` + `car*.png`; Car N = `CarN.obj` +
`carN*.png`, Car 08's textures are `Car8*.png`). Paints found on R2: 1 '' blue gray red + snow_* / snowcovered_*; 2 '' red black;
3 '' red yellow; 4 '' grey lightgrey lightorange; 5 '' grey green taxi police police_la (taxi + police wear Car5_Taxi.obj / Car5_Police.obj); 6 ''; 7 '' grey red green black brown; 8 '' grey purple mail. Measured: every
OBJ is centred, Y up, NOSE +Z, ~6 units long, one mesh / one material, wheels painted into the body (the pack's `Wheel/` OBJ is
unused). `Shadow (3D)/car_shadow.png` is drawn as a blob plane under each car. `Sound effects/` is mondo's (no SFX work).
- three-renderer.js `_CAR_PACK` (the cars, real lengths), `_CAR_PACK_POOLS` (suv / sedan / taxi / police / van / old / wreck /
  car01..car08), `_carPackModel(pool, unitsPerMetre, o)` (one shared material per paint), `_carPackSnowy(room)`.
- `_VEHICLE_KIT` rows suv, cadillac, taxi, copcar, truck carry `pack` → every `_hzVehicle` caller (HQ traffic, battle backdrops,
  the garage taxi, the spells' `ThreeRenderer.vehicle`) draws the pack. New kit kinds: oldcar, wreck, car01..car08. Kept Meshy:
  cybercar, ambulance, firetruck, schoolbus, subway. The Honda Civic sedan (parked_car, the race, the spells) is untouched.
- data.js catalogue: car_suv / car_cadillac / car_cop / car_taxi / car_truck / crashed_car(_2) gained `pack`; new rows
  car_pack_1..8 (editor palette, Vehicles). A row may set `paint`; else the paint is seeded off the row's spot.
- Snowy rooms (id/look matching northpole/polar/antarctic/snow/winter) put the generic pools on car 1's snow paints.
- Kill-switch: `window.EW_NO_CAR_PACK = true` → the Meshy files again.
- Body paint on the tyres, a tyre on a wing = the sheet upside down (Chrome only, fixed 2026-12-28 in the loader): rendering-loading-perf.md
  "THE SHEETS THE RIGHT WAY UP". The pack's own files were always fine.
- THE TURN (2026-10-04, mondo: cars "instantly rotate 90 degrees"): `_hqRoutePose` rounds every route corner (a loop's
  closing one too) with a quadratic curve r = HQ_TRAFFIC_TURN_R (7 m, ≤ 45 % of either leg); the pose's `turn` (0..1)
  makes `_hqTickTraffic` ease the car down to half speed into a bend and back up after (car.vNow).
- THE LAMPS: `_CAR_PACK[n].hl / .tl` = measured headlamp / tail lamp [|x|, y] in OBJ units; `_carPackModel` exposes
  `g._ew_lamps` (world units) and the traffic hangs its glows there (the wreck has none).

## THE DOOR GUN IN THE FIST (2026-11-02, mondo: "fix the door gun to fit in the hands like the revolver does for the cowboy ... scaled down ... place it in the hand's finger grip properly")
- data.js `HQ_PORTAL_RULES.gun`: `span` 0.36 -> **0.21 m** (its handle is now the cowboy revolver's size in the fist, both ~6 cm).
  The board/forge never read `span` (`_unitAttachHeld` fitted `hold.h` else the catalogue's 0.62): it now reads `hold.span`
  too, so the Door Agent's gun in battle shrank from 0.62 m. `grip` = the handle measured off the GLB (Meshy_AI__0916054803:
  c [0.36, -0.16, 0], down [0.225, -0.974, 0], barrel -X), the revolver's seat (character-creator.md "THE SEAT").
- Creator bodies (MPFB, finger bones): `_gripHand` curls the fist, `_gripFrame` seats the handle (`depth` 0.1, `back` 0.22),
  the index finger at the trigger guard. The HQ walker (`_hqAttachHeld` via `_hqGunAttach`) now seats it too, not only the
  board + forge. The hold's `turn` (180) stays on the instance and the grip vectors turn with it (`_gripTurnTo`, `_gripCentre`),
  so `muzzle` keeps its +X barrel frame; `pitch` is skipped when seated (the hand sets the angle).
- Meshy rigs (the cast Player / Belle: no finger bones): `_gripFrameMesh` reads the hand off its own skin (vertices weighted
  to RightHand in bind space: longest spread = wrist -> fingertips, next = across the palm, the thumb's bulge = the index
  side), puts the handle on the palm's face (`meshAt` 0.46, `meshUp` 0.06 hand-lengths), barrel forward. The fingers stay
  open as modelled (no bones to close them). `pos` / `rot` / `pitch` are now only the fallback if that read fails.
- `muzzle` = the dish at the new size [0.105, 0.101, 0] (it was [0.5, 0.11, 0], ~30 cm past the old gun's dish).
  The first-person viewmodel keeps its own size and muzzle (`vmSpan` 0.36, `vmMuzzle`): its glove is built round the gun.
- Close-ups (forge stage, probe camera on the gun's flanks): /mnt/project-files/door-gun-grip/.

## TWIN DOORS CATCH FLYERS (2026-11-07, zones/traps playtest D: Swing Door + Twin Doors)
- Seen: Swing Door knocked the flying Fairy onto a free Twin Doors mouth; she stopped on it and stayed (desc: "anyone
  ... knocked, blown or pulled into it comes out of the other").
- Cause: resolveForcedSlide stops ANY body on an open transit mouth, but battle.js resolveTileArrival's sky branch (A)
  returned before step T (the transit doors), so an airborne flyer never went through. A walking flyer already did
  (doMove -> doorStepThrough has no flyer gate).
- Fix: the sky branch runs the same step-T check (forced arrivals only: not move / teleport / self) after its gravity
  check. The exit is doorStepThrough's, unchanged (the body comes out on the far mouth's ground, like a walker).
- "pushed 1, not 2": the push stops on the mouth by design (the slide's remaining tiles are spent going through); no change.
- Other door / portal rows checked: Tunnel Network / Grave Passage (walk-only pairs, no `transit`), Door Dash, Drop In,
  Breaking and Entering, Air Mail, Trapdoor, Door Slam don't link through a pair; the warp rune skips flyers on purpose.

## THE SKATE PARK (Disaster City, Bayside beach) — 2026-11-16
mondo, on the map pass audit (the plot-built world had 5 skate pieces in all): "yeah add a skatepark". The new units thread's plan homes the
Skater here (a beach skate park by the boardwalk). Written by `docs/disaster-city/districts/B.js` `skatePark()` (called at the end of
`beach()`, Bayside's home frame squares cx 146-150 x cy 99-110; in the room today about x 259-277, z -73.5 to -31.5): a concrete pad at the
boardwalk's level (0, absY) over the sand, the boardwalk's spear rail open along its whole side; a round sunk bowl (r 6, 1.2 deep, floor over
the sea's -1.45) with a coping ring; a funbox (0.6 m, half-square banks) with a pipe rail along its top; a flat bar (0.4 m) down column cx 150;
two `quarter_pipe` props facing each other (rows 107-110); a two-square bank down to the sand with a handrail; a SKATE PARK sign. Every rail
is a terrain `rail` row with no model and `h` < 0.7 (the pipe rail: a grind, never a wall), on a square line or a square's middle, whole
squares long: the Skater unit's grind reads these rows + `city_bench` props (new units thread). A rail row is straight between its two ends'
ground, so a rail over a hump must be cut at the hump's corners. Moved for it: three umbrella sets, the lifeguard chair, the rowboat, the
first beach ramp (row 8N+6), two Miami lifeguard towers (to rows 114 and 135), the volleyball net (one square south). Seen on screen (llvmpipe).

## THE CAR — every parked car is driven like a car (2026-11-22)
mondo: "In the city, all of the cars have the option for me to press e to use them, but they act like a boat instead of a car ...
Simple arcade mechanics, like the skateboarding. Since we dont have a car interior, just make it to where the player character is
hidden when they are driving".
CAUSE: since the flown spaceship (11-17) the file-prop placer registers every catalogue `vehicle` with the helm. The cars carry
`vehicle: true` (the garage booth's count), which was no kind the helm knew, so each took the skiff's rules: a hull that needs water.
THE FIX (three-renderer.js "THE CAR", after `_hqTickVehicle`): `vehicle: true` registers as kind `car` (`_hqVehicleRegister`, with its
own block and its rect's half sizes). `_hqTickCar`: W gas, S brake then reverse, A / D turn the front wheels (they ease over and turn
less with speed), SPACE handbrake; the car turns about its back axle (speed / wheelbase x tan(wheel angle)), 60 Hz sub-steps.
`_hqCarHits`: a ring of points round the body asks the walker's own floor (`_hqSurface` with the blockers, on the rider's grid: no
whole-room read, RULE #1e); a wall, a building, a prop taller than `clear`, a person, another car, a kerb over `step`, a drop over
`drop` (a retaining wall), water over `wet` stop it with a small bounce; a car that starts touching something may only move where it
touches no more. The four wheels read the ground: the body pitches and rolls with it, slows uphill, runs on downhill. The driver is
not drawn (`_hqTickCast` + the frame's end, as aboard the ship). E gets out by the driver's door (the left), else the first clear
side, else the roof; the car's block stands again where it is left. The prompt reads `▸ <car> [E] DRIVE` and nothing else; NO CONTROLS anywhere (mondo 11-22: "its a fucking car, its the same
controls every racing game ever, get rid of them"): no key list on the walk-up box, no toast on getting in, no box while driving
(map.js `_hqSetPrompt` hides it as aboard the ship; E still gets out). Never put the key list back. Numbers: data.js `HQ_SEA_RULES.car` over `HQ_SEA_DEFAULT.car` (keep in step). `noDrive: true` on a catalogue
row = a prop only (car_pack_6, the shell with no wheels). The skiff, the bathyscaphe and the ship are untouched (their kinds are
strings). Viewer-local, nothing relayed (RULE #2).
SEEN in the cloud browser (HEAD on ba7c051 + this change): a Disaster City taxi: E in (real key), the officer hidden, 0 to 13 m/s,
a right turn, stopped by the Hero Plaza pillar with a bounce, reverse with the wheels turned, E out beside the car. `hq.dev.carRun(id)`
= how far a parked car can roll ahead / back and what stops it (of the city's 95 cars, 77 can move at once; the rest stand inside a
building's mass, on a deck edge, or against a wall and need to back out).
THE HILL + THE TIGHTER TURN (2026-11-22, mondo: "need to make the car be able to turn tighter, and i cant drive up these roads to the disaster
hills. Should feel as fluid as riding the skateboard. The skateboard has no problem going up a hill, so why does the car?").
CAUSE: `_hqCarHits` held every point of the body against ONE height, the car's middle, as if it stood on a level floor. The Canyon Road
climbs 0.3 to 0.5 m a metre, so the nose's points (2 m ahead) lay 0.6 to 1 m over the middle: more than `step` (0.34 m, a kerb), and the
road itself was read as a wall. The board asks only the ground under its own feet, so it never had the problem.
THE FIX: `_hqCarWheels` asks the four wheels first; the body's points are held against the PLANE the wheels stand on (`ref`), so a slope
is ground at any height. What stops the car now: a wheel with no floor; a wheel that would rise over `step` or fall over `drop` from where
THAT wheel stands (`V.wg`, kept each sub-step: a high kerb, a retaining wall, a ledge); a plane steeper than `grade` (0.9); a body point
over `step` above the plane or with no floor (a wall, a building, a bank beside the road); blockers as before, measured from the plane.
Each wheel is asked from ITS OWN last height (`_hqSurface`'s curY = `V.wg[i]`): the floor refuses a spot more than a climb (0.62 m) over the asker, and
up a hill the front wheels stand that far over the car's middle (seen in the probe: `wheel 0 no floor` at 10 m/s on the slope's first metres; `hq.vehicle().bumpWhy` under EW_HQ_DEBUG = what stopped the car).
SEEN in the cloud browser (HEAD 776d7eb + this change): the taxi up the Canyon Road (x 63, 0.38 m a metre) from 9.7 to 15 m/s with no stop, y 23 to 33 m, and west up the canyon road from the mountain road (x 100 to 88).
The body rides the ground with no lag (`V.y` follows at 45 a second, was 18: at speed up a hill it sank 0.4 m into the road), `hill`
0.55 -> 0.3 (a climb costs little speed). THE TURN: `steer` 0.62 -> 0.88 rad standing, `steerHi` 0.13 -> 0.22 at top speed, `steerIn`
5.5 -> 10 (the wheels come over twice as fast), `steerMax` 1.1 caps the handbrake's lock: the turning circle's radius is about 2.3 m
crawling (was 3.9), 5.5 m at half speed (was 8.9), 12 m flat out (was 21). A probe stands the driven car anywhere with
`hq.dev.ship({ x, z, yaw, v })` (it finds the ground itself).
NOT SEEN (the cloud browser crashed on three runs): the school bus, the fire truck and the ambulance moving (Meshy files with
`turn: 90`: if one drives tail first, give its catalogue row the other turn). NOT BUILT: engine sound, turning wheel models (the pack's
wheels are painted on the body), traffic cars cannot be taken, no damage, cars do not stay moved after leaving the room.

## THE BUS RIDE — a city bus is boarded at its door and ridden (2026-11-30)
mondo: "the bus in disaster city has an actual interior, so it's door should be able to hop on and i should be able to ride it. If there
are bus stops in the city then make an actual bus route that the busses take".
WHAT WAS THERE: the traffic's `citybus` already drove bus routes and waited 8 s at the stops (areas-complexes.md "THE TRAFFIC"), but it was
scenery: no prompt, and it threw a walker who touched it. The file (`ebd_busstop_transit_bus.glb`, one mesh) has a real inside: floor
0.71 m up, an aisle (z -0.87..0.22), seats, poles, two doors on its right (-Z) at x -3.78 and +2.21, nose at -X. The door leaves are part
of the one mesh (they cannot swing).
THE BUILD (three-renderer.js "THE BUS RIDE", after `_hqTickTraffic`; numbers `_HQ_BUS`):
- A `citybus` on a `bus` route is kept in `H.buses` when the traffic is built (4 rows; the prompt reads that list, never the room).
- THE PROMPT: on foot at the bus's DOOR side (its right), within 2.4 m of its side, while it stands still (at a stop, or at a red light):
  `▸ BUS LINE 2 · <the stop it is at | NEXT STOP · name> [E] BOARD` (the helm's own `kind: 'vehicle'` target, so map.js needed no new
  branch). A bus at a stop waits up to 16 s longer for a walker within 10 m.
- ABOARD = `H.vehicle` of kind `'bus'` (so every "aboard?" rule holds: no walk, no board, no door gun, no climb). The rider STANDS inside
  by the front door (`spot`), drawn (idle clip), carried by `_hqBusSeat` in the frame the bus moves; the eye sits 2.6 m behind him INSIDE
  the bus and turns with it (the mouse still looks round). The bus drives its line as ever: lights, queues, every stop.
- No box while aboard (mondo's rule for every vehicle). A toast names the line + next stop on boarding and each stop the bus pulls up at
  (map.js `_hqSeaEvent` `board` / `busstop`). E GETS OFF AT ANY TIME: the pavement by the front door, else by the rear door, else the road,
  else the other side (first spot that is ground at the bus's level and clear of blockers); the eye is set along the street.
- The traffic never waits for, or throws, a rider (`busV` in `_hqTickTraffic`); for 2 s after stepping off no car throws him.
- THE GLASS: `_VEHICLE_KIT.citybus.glass` + `_hzVehicleGlassPick`: the bus keeps its file's see-through panes (the lit pick paints every
  other vehicle's glass solid), so the city is seen from inside and the rider from the pavement.
- Viewer-local like every vehicle: nothing on `state`, nothing relayed (RULE #2). Probe: `hq.dev.bus()` = every boardable bus;
  `hq.dev.bus(i, 'stop' | 'go' | 'board' | 'off')`.
SEEN in the cloud browser (HEAD 5044d87 + this change, Disaster City): the prompt at a Line 2 bus's door, a real E in, the view from inside
(aisle, poles, seats, the street through the windscreen), the rider carried as the bus pulled away, E out onto the pavement by the rear
door (the front door's spot was taken by a lamp post). NOT SEEN: a whole ride between two stops (the cloud browser draws the city at well
under a frame a second), the stop call toast, a turn, a hill. NOT BUILT: sitting down, walking about inside, opening door leaves (one
mesh), fares, other passengers drawn inside, the parked `transit_bus` prop (it is still driven by hand like every parked car).

## THE SEDAN BOT — a Meshy sedan that is driven with the driver seen, and turns into a robot (2026-11-27)
mondo: "a more realistic meshy sedan model with separate moving parts so it can actually transform ... i want it to be a sedan and
ideally the interior actually be able to be used to let the character sit inside and drive the car". His guide was a toy's folding
booklet: used for the folding ORDER only; the car and the robot are our own design (no brand, no known character).
WHAT MESHY CANNOT DO: one closed shell a model, no hinges, no inside, parts that do not fit each other. So:
- FOUR Meshy models (image-to-3D off our own concept pictures; `/mnt/project-files/sedan-robot/` gen.py + model.py, about 190 credits
  in all): `sedan_car`, `robot_core` (a bare frame in A-pose, Meshy rig + its walk / run), `sedan_interior`, `steering_wheel`.
- `bake-sedan-bot.py <models dir> <out.glb> [--shots <prefix>]` (bpy) CUTS the one sedan by planes into 15 panels that fit because
  they are one car: chest (hood + nose), roof (with windscreen + rear glass), floor, 4 doors, 2 fenders, 2 rear halves (`leg`), 4
  wheels. Glass is found BY PLACE (Meshy paints reflections on it and a flat pane is a few big triangles: the planes cut the panes'
  edges first), material `ew_glass`. Each panel's origin is its hinge. It writes for every part three nodes: `p_<part>` (the car),
  `o_<part>` (swung open on the hinge), `r_<part>` (its place on the robot, a child of the bone that carries it: hood on the chest,
  front doors as wings behind the shoulders, fenders + front wheels on the shoulders, roof on the back, rear doors at the hips, the
  rear halves turned round onto the shins with the tail lamps to the front). The layout tables (PIV, OPEN, ROBOT) are at the top of
  the tool: change a panel's place there, rerun, look at the `--shots` pictures, upload under a NEW file name (the CDN keeps the old).
- three-renderer.js "THE SEDAN BOT" (before THE VEHICLES): catalogue `bot` → `_sbotModel` loads the file itself (`_asGltf`), keeps
  the parts apart, one ticker a bot (`_sbotTick`, its own nodes only). `t` 0 = car, 1 = robot, `bot.morph` seconds; `_SBOT_A` = each
  panel's share of t for the hinge swing, `_SBOT_B` = its share for the trip onto its bone; the core grows out of the cabin from t 0.2.
  The interior shrinks into the back (a cheat, as in the films).
- DRIVEN like every car (THE CAR). THE DRIVER IS DRAWN in this car only: `_sbotSeated()`; he plays `hqDrive` (Driving_Loop), his hips
  pinned on `bot.seat`, his legs turned forward to the pedals (`_sbotDriverLegs`: the clip sits on a chair, its feet went through the
  floor). The front wheels steer, all four roll, the steering wheel turns.
- F AT THE WHEEL = car <-> robot (the door gun's key is free while driving). As a robot (see FIXES 2: by the camera now): W / S walk, SHIFT runs, A / D turn on the
  spot; the driver is inside, not drawn; E gets out in either form. No prompt, no key list (mondo 11-22: no controls on a car).
- Numbers: data.js `HQ_SEA_RULES.car.bot` over `HQ_SEA_DEFAULT.car.bot` (keep in step). Viewer-local (RULE #2).
- One stands in the DOOR HQ garage (x 9.6, z 3.4, clear of the deck: the robot is 4.6 m). Any room: a row `{ key: 'car_sedan_bot' }`.
- Meshy's metal maps read black with no sky to mirror: the tool's file keeps them, the loader drops them and lifts the colour a little.
SEEN in the cloud browser (HEAD on 7e98a0d + this change), `penthouse_city` and `garage`: the driver at the wheel through the glass
from four sides; t held at 0.16 / 0.30 / 0.45 / 0.60 / 0.75 / 0.9 / 1; the robot from front and back; W walks it (4.2 m/s, the walk
clip); F back toward the car. Probe hooks: `hq.dev.spawnProp(row)`, `hq.dev.board(id)`, `hq.dev.bot()` / `bot(t)` / `bot('go')`.
NOT DONE: no headroom check (under a 3.5 m deck the robot goes through it); the robot does not fight (not a unit); no sound (never
generate SFX); sparks / dust on the change; the panels are sheets with no thickness and pass through each other on the way; the
robot's idle is its rest pose; traffic and other cars are untouched; first person (V) at the wheel not looked at.
FIXES 2 (2026-11-27, mondo after driving it: "the seats are facing backwards and ... the front console is backwards too in the
backseat ... I transformed and the car parts stayed on the ground and didnt transform with me. The car and the robot dont move with
the direction of my mouse like other units and cars do"):
- THE INTERIOR was baked back to front (the tool's turn was -90, it is +90: dash at the nose, its dials on the driver's side). New
  file `ew_sedan_bot_c.glb` (a changed model always gets a new name).
- THE PANELS LEFT BEHIND: not reproduced in the cloud (WebGL llvmpipe shows them fold and walk; WebGPU on SwiftShader draws black, its
  counts read right). Two holes closed all the same: (1) its car group is `_ew_bunOut` + `_ew_mover` from the moment it is placed,
  so on WebGPU its panels are never part of the prop group's recording (before, it went out only after the recorder had seen it
  change three times: THE CHANGERS OUT); (2) while it is driven `_hqTickCar` lays the parts itself every frame (`_sbotTick`), the
  room's ticker only while nobody is at the wheel, so a ticker list of a room that is no longer the walked one cannot leave them.
- THE MOUSE STEERS (`bot.mouse`, off = the old keys): the camera is the mouse's alone in this car. Rolling, the front wheels turn
  toward where the camera looks (`bot.mouseK`); A / D steer as before with the eye going round with them. The robot walks as the
  officer does: W / A / S / D by the camera, it turns to face its way (`bot.turn` rad/s), SHIFT runs. Other cars are unchanged.
ROUND 3 (2026-11-27, mondo: "is it using meshy animations? ... make sure it can jump and everything. This should be like any other
character ... it will replace the current sedan unit in the game. ... start in the fetal position and stand upright as it's growing
... the license plate say DOOR"):
- THE SHARED LIBRARY ON THE CORE: `_sbotLib` bakes the unit's own library clips (idle, walk, run, jump: the robot form's def in
  sprites.js `honda civic`) onto the garage bot's rig with the units' own baker (`_animLibBakeForModel0`, a `{ root }` stand-in for the
  model entry). The file's Meshy walk / run are the fallback until they land. Standing it idles; SPACE jumps (`bot.jump` / `bot.grav`,
  `V.jy` lifts the group and the eye; no ceiling check).
- THE CURL: `_sbotCurl(B, k)` lays a curled pose over the REST pose each frame of the change (knees to the chest, back and head bowed,
  arms in, hips down by `curl.drop` of their height), k = 1 - the core's growth, so it uncurls as it grows and curls up going back.
  Numbers: `car.bot.curl { drop, back, thigh, shin, arm, fore }` (radians), defaults in the function.
- THE PLATES: the tool builds a white plate with raised dark letters DOOR (Blender's own font, no texture) on the car's own skin by
  a ray: the front one is joined to the hood part (it rides on the robot's chest), the rear one is its own part `plate` (over the
  plate Meshy painted; on the robot it sits high on the back, bone Spine01). File `ew_sedan_bot_d.glb`. The tool also strips Meshy's
  metal maps now and makes the glass a plain pane in the file.
- THE UNIT: `bake-sedan-bot.py ... --unit <prefix>` also writes `<prefix>_car.glb` (the panels + cabin + plates as a car, no bones)
  and `<prefix>_robot.glb` (the core with every panel SKINNED to the bone that carries it, weight 1: an ordinary Meshy-rig unit).
  sprites.js `honda civic`: the car form's model = `ew_sedan_unit_a_car.glb` (yawOffset 0), the robot form's = `ew_sedan_unit_a_robot.glb`
  (R2 `Assets/characters/races/hondacivic/`; the old two files stay on R2). The library moves it like every unit (45 slots baked in
  the probe). In a fight the change is still the old pop (transformFx): the folding change is the garage car's only.
SEEN (garage probe, WebGL): the plates on the car front and back; the core curled in the cabin at t 0.24 / 0.34 / 0.44, upright by 0.56;
the robot idling (library idle), SPACE lifting it with the jump clip; both unit forms stood in the room by `hq.dev.spawnChar`
(`form: 'robot'`), the robot unit idling with its panels on. NOT SEEN: the unit in a real fight (cast, hit, death with the panels).

ROUND 4 (2026-11-27, mondo: "yes i want the folding change in battle. Also that license plate looks really bad ... add more details ... It needs to at least cover up the original one fully").
THE PLATE, REMADE (bake-sedan-bot.py `plate()`): the plate Meshy painted between the tail lamps measures 0.655 x 0.16 m at z 0.775 (an ortho render, 1 mm a pixel); the new one is 0.70 x 0.22 at z 0.782, so nothing of it shows. Built in code, no texture: a dark raised frame of four bars, the pale face sunk inside it, a ruled navy line, a navy band at the left with a small door on it, DOOR pressed out thick (Blender's own font, `offset` for weight, a bevel), DISASTER CITY small over it, two bolt heads on washers, a red year tag. Same plate front and rear; the front one is joined into the chest panel, the rear one is the part `plate` (the robot's back). New files (a changed model always gets a new name): `ew_sedan_bot_e.glb`, `ew_sedan_unit_b_car.glb`, `ew_sedan_unit_b_robot.glb`.
THE FOLD IN A FIGHT (three-renderer.js, beside THE SEDAN BOT): the battle unit's two forms carry `foldFx` (the transforming file's URL; `foldBot` on the robot). `_sbotFoldWarm` parses one copy of that file a unit at its first attach (`_sbotModel` with `url`, `noTick`, `noLib`); `_attachUnitModel`'s model-swap spot (where the ring pops) calls `_sbotFoldStart`; `_updateUnitModels` calls `_sbotFoldTick` only while a change runs. The copy stands in the unit's group over the hidden wrap (`entry.model.visible = false`, the stand-in sprite too), follows its place and facing, runs t 0 -> 1 or back over `HQ_SEA_RULES.car.bot.fold` (2 s), is sized from the car form's fitted height to the robot form's (each form's own bbox and heightRatio), wears the unit look (a Lambert with the sheet read raw, the self glow, the unit pop: in the garage's MeshStandard it stood near black on a board), and leaves three frames after the new form's body is shown and its stand-in sprite gone (or after 10 s). A Transform cast again mid-change turns it round where it stands. Nothing relayed, nothing on state: the swap is the synced `_spriteOverride`, so the guest plays it from its own rebuild, as it did the ring. Not in a dev auto-sim. Off: `window.EW_NO_FOLD`.
Probe: `UNITS="honda civic:male,…" SPELLS=raceTransform REPEAT=2 FRAMES=11,1100 TAG=fold node playtest_kitfight.js` (REPEAT, FRAMES and the `transform` pick are new there).

## THE SEDAN'S IDLES + THE PLATES (2026-11-28)
mondo: "idle animations for the sedan like it's wheels turning or doors opening or it's hood or trunk popping and smoke coming out of
it like a vape hit ... make it's license plate better ... a texture and not just plain color, maybe a different font ... sedans that
aren't sedaniel and are out in the wild ... need a different license plate maybe a generated one".
- THE LIDS (bake-sedan-bot.py): the hood's top skin (y -2.06..-1.02) and the trunk's (y 1.56..2.12, two halves L / R, they become
  the shins) are cut out as their own panels `hood`, `trunkL`, `trunkR`; under them `bay` (an engine in code) and `boot` (a floor).
  In the change the hood rides the chest, a trunk half its leg; bay + boot shrink into the torso with the cabin.
- THE IDLE POSES: `i_<part>` empties = a door, the hood, a trunk half opened for an idle; `fx_hood`, `fx_trunk`, `fx_pipe` = where
  the smoke leaves. Files (new names): `ew_sedan_bot_f.glb` (garage + the fold), `ew_sedan_unit_c_car.glb` / `_robot.glb` (the unit).
- THE PLATES: `bake-plate.py` draws the sheets in Pillow, Barlow Condensed (OFL, a road-sign / plate face; fonts not in the repo,
  from github.com/google/fonts ofl/barlowcondensed): `plate_sedaniel.png` (reflective film, grain, grime, scratches, a pressed rim,
  DOOR embossed, the D.O.O.R. band with its door, DISASTER CITY, MOTOR POOL, a red '19 tag: his registration ran out in 2019) and
  `plate_kit.png` (a blank plate, 0-9 A-Z embossed on white, the frame's plastic and the bolts' zinc). The model's plate face is
  ONE quad wearing material `ew_plate` (SEDANIEL's); frame, backing, bolts, bay and boot wear swatches of `ew_plate_kit`.
- three-renderer.js THE SEDAN'S IDLES + THE PLATES (before THE FOLD IN A FIGHT): `_sbotPlateOf(unit)` = null for SEDANIEL (id or
  name), else 'LLL DDD|tint' hashed from the unit id (no vowels: no words), the same on every screen; `_sbotPlateTex` writes it on a
  512 x 161 canvas from the kit (blank + characters multiplied on, a sheet tint); `_sbotPlateWear` swaps it onto the `ew_plate` face
  before the model's materials are dressed (battle unit, the fold copy). Parked `parked_car` props get one too (their matPick).
- THE IDLES: `_sbotIdleWire` reads the i_ / fx_ nodes once; `_sbotIdleTick` every few seconds picks one: `steer` (front wheels left
  and right), `rev` (rear wheels spin, grey exhaust puffs), `door` / `doors` (one, or all four one after another), `hood` / `trunk`
  (the lid jumps off its catch, lifts, a thick white cloud rolls out in 30 sprite puffs, the lid falls shut). Moving shuts it all at
  once and the wheels ROLL with the ground covered. Where: the garage bot (its ticker, only while nobody is at its wheel and it is a
  car), the battle unit's car form (`_updateUnitModels`, only while no walk / strike / dash / death / flash tween), and SEDANIEL or
  any car a room character wears (`_hqTickChars`). Viewer-local (Math.random), nothing on state, nothing relayed. No sound.
  Off: `window.EW_NO_SEDAN_IDLE`. Dev: `EW_SEDAN_IDLE = 'hood'` plays that one again and again, `EW_SEDAN_IDLE_AT = 0..1` holds it.
- Probe: `playtest_sedan.js` (two sedans on P1 in a VS CPU fight; each idle held; a drive). Seen 11-28: garage + fight on WebGL
  (hood, trunk, doors, steer, cloud, rolling wheels, three different plates PHH 305 / BTD 437 / TLL 829); WebGPU (headful xvfb) shows
  doors, lids and the cloud, but draws ~0.25 frames a second in the cloud, so the cloud was aged by hand for its picture.
- Not seen: the guest online (it runs its own idles from its own clock), SEDANIEL in the intro scene (his car is the same unit file).
