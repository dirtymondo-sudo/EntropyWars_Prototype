# Entropy Wars · Master implementation plan

**14 December 2026 · updated 29 December 2026 · Job 01 done (PR #2997) · Job 02 built and live 19 Dec · Job 03 built 21 Dec: the leak fixed, a unit's twin draws joined, the rain in one draw, flat effect cards drawn once; 22 Dec: the short sight list, the animals off the screen (PC: 10 to 17 FPS became 20 to 24), the empty recordings (PC: 17 to 28), the marks in one piece, the badge, the looks behind the card (23 Dec), the tree follows the ground: the 1 to 2 FPS stretches in spell shots (the PC's rows on that build are pending) · Job 04 live 28 Dec · Job 05 live 29 Dec · Job 06 live 29 Dec · Job 07 live 29 Dec · Job 08 live 29 Dec · Job 09 live 29 Dec · Job 10 live 29 Dec · Job 11 live 29 Dec**

The first milestone is a match that feels steady while you think, move the camera, attack and wait for the other player. Keep the PvP demo small. Give the story a separate weekly session in the Story Planner. Finish Orientation and one trip to the Bayside Mall entrance before expanding the campaign.

## How to use this with Claude

Start one implementation conversation on the latest main branch. Point it to `docs/plans/implementation/README.md` and name the job. The first assignment is self-contained. Keep the other reports for the job that needs them. Start a fresh conversation when the work moves to a different system or the current conversation gets unwieldy. Carry forward the last completed job, build and evidence.

**One person or agent writes the game at a time.** Other threads can review a proposed change, compare captures, plan shots, or work on story ideas. Have one thread integrate and verify the result. Eleven of the twelve Markdown audits reference `three-renderer.js` and nine reference `battle.js`. Even edits that merge cleanly can change the same behavior. Overlapping performance changes also make it hard to identify what helped.

### Status board

| Job | Status | Record |
| --- | --- | --- |
| 01 · Make the frame numbers trustworthy | **Done 15 Dec 2026**, PR #2997. **Checked again 18 Dec** against the PC's own report rows: two faults of the meter found and fixed (a hidden tab in Firefox, the screen's rate on a slow page). Nothing of job 01 is left to build. | [Job 01 record](#job-01-record), [the 18 Dec check](#job-01-the-18-december-check) |
| 02 · Pace the frames | **Built and live 19 Dec 2026.** One timing rule for the fight and the walk; the walk obeys the cap. Proven on the clock and in the cloud browser. The PC's cap 30 fights (rows 300 to 307) ran under 30 by themselves, so the cap had nothing to skip there: no harm, no proof. **Pending:** a cap 30 walk row from the PC, and mondo's yes or no on cap 30 as his default. | [Job 02 record](#job-02-record) |
| 03 · Remove the worst repeatable stall | **Built and live 21 Dec 2026.** The stall: a fight's frame costs too much on the PC (15 to 26 FPS), and it follows the draw count. Shipped: the counters, the self test, the effect-batch leak fixed (PR #3023), each unit's see-through and outline twins joined into one pair (THE ONE TWIN; read on the PC: 17 to 24 FPS), THE RAIN IN ONE DRAW + THE ONE SIDE (PR #3034). THE SHORT SIGHT LIST (22 Dec; a fight's busy minutes), THE ANIMALS OFF THE SCREEN (22 Dec; read on the PC in Atlantis: 10 to 17 FPS became 20 to 24), THE EMPTY RECORDINGS (22 Dec), THE TREE FOLLOWS THE GROUND (22 Dec; the drops in spell shots), THE MARKS IN ONE PIECE + THE DENT IN PLAIN NUMBERS (22 Dec; the zones' draws, and the stall when a spell dents the ground), THE BADGE, NOT THE PLATE (22 Dec; the name plates; read on the PC in Atlantis: 18 FPS became 23, not a clean comparison), THE LOOKS BEHIND THE CARD (23 Dec; known looks built behind the loading card, and the card counted as loading). **Pending:** the PC's fight rows on that build. "Steady 30" is NOT met yet; another pass of job 03 is recommended before job 04. | [Job 03 record](#job-03-record), [the first pass](#job-03-the-first-pass) |
| 04 · Protect the turn | **Built and live 28 Dec 2026.** The CPU keeps a refunded action, a blow after a walk waits for the walk, the host refuses a second order while the first is unpaid. **Pending:** a real online match between two people. | [Job 04 record](#job-04-record) |
| 05 · Finish one PvP match | **Built and live 29 Dec 2026.** Two browsers go from the squad desk to a result and a rematch, through a dropped connection, and stay in agreement. Fixed: a drawn match locked the room, unfound Keys were in the guest's data, the host's zoom replaced the guest's. **Demo ready for an invited two-person test**, not yet for strangers. **Pending:** that match between two people. | [Job 05 record](#job-05-record) |
| 06 · Prove the tactical camera | **Built and live 29 Dec 2026**, on mondo's OK of the plan. Each player's view has one owner: Back returns it exactly, picks keep the heading, the zoom sticks in and out, the round's end moves only for what is off screen. **Pending:** his look on the PC. | [Job 06 record](#job-06-record) |
| 07 · One attack from start to finish | **Built and live 29 Dec 2026.** Ki Wave is one beam that follows the slope, stops at the wall and reaches the body when the damage lands; every hit of Double Pump flinches the body; the second player hears each blow once. **Pending:** his look on the PC. | [Job 07 record](#job-07-record) |
| 08 · Expand selectively | **Built and live 29 Dec 2026.** Dragon Slash's heavy cut and 29 other spells' blows land with their damage; SFX at 0 % is silent; the 21 combos checked on the hit. **Pending:** his look on the PC. | [Job 08 record](#job-08-record) |
| 09 · Orientation | **Built and live 29 Dec 2026.** Played from the front door to the finished quest: the gold marker leads through every door, Tape 1 aims at the dummy it names, no menu music between the tapes and the fight, a lost fight says where to try again, Rhonda answers with Kit beside you. **Pending:** his look on the PC. | [Job 09 record](#job-09-record) |
| 10 · Walk into battle | **Built and live 29 Dec 2026.** A strike no longer stops the picture: the walk draws on while the fight is made in steps, then one step hands the same canvas and the same room to the fight. The party's leap-in plays every time. A win comes back to a spot you can stand on. **Pending:** his look on the PC. | [Job 10 record](#job-10-record) |
| 11 · Match the room | **Built and live 29 Dec 2026.** A fight keeps the light of the room it began in: Room 64's main light no longer jumps to the other side, dusk stays dusk, the ambush scene plays under the ceiling instead of a blue sky, and feet in scenes keep pace with the ground. **Pending:** his look on the PC. | [Job 11 record](#job-11-record) |
| 12 | Not started. | |

### Prompt for the first thread (job 01, done)

> Work on **job 01 only** in `docs/plans/implementation/README.md`. Read the current project rules and inspect current main before editing. Use the findings as leads and verify they still apply. Correct the frame accounting in the existing reporting path while keeping rendering, pacing, gameplay and visuals unchanged. Follow the project's delivery rules. Return the before and after counts, build or commit, checks actually completed, any outstanding verification and the recommended next job. Stop after 01. If a fix already exists, show the evidence and avoid duplicating it.

## 01 · Make the frame numbers trustworthy (done, see the Job 01 record below)

**Start with the [frame-counting comparison](references/Entropy-Wars-performance-second-pass.md#count-the-right-frames-before-comparing).** The [frame stability review](references/Entropy-Wars-frame-stability.pdf) covers pacing and longer stalls. Its proposed changes start after job 01.

**Reason to start here.** The Shasta PC report had 133 logged intervals over 50 ms and 51 over 100 ms in a minute. The cap was absent from the report. An isolated clock check at 120 callbacks per second with a 30 FPS cap produced 300 F3 frames but 1,200 automatic report entries in ten seconds. That error can make an optimization look successful just by counting skipped frames.

**Read first.** Check `AGENTS.md`, `CLAUDE.md`, `docs/notes/claims.md`, `docs/notes/owner-rules.md` and the relevant sections of `docs/notes/rendering-loading-perf.md`. The audits were based on [2b006570](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/commit/2b006570adf28b2fc9c18c5ba45160349b30a1af). Follow function names if main has moved.

1. Trace [renderFrame](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68734), [the walking loop](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L114812), [F3](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68385), [the gap history](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67676) and [the automatic report](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67806).
2. Count one successfully submitted main picture independent of F3. A split screen counts once. Offscreen preparation, shadows, portraits and post passes cannot inflate that count. A submission does not prove the monitor displayed the frame. Keep callbacks, cap skips, deliberate holds and failed draws separately observable.
3. Use the same picture timestamps for the counter, F3, dip history and automatic summaries. Keep each window's duration explicit. Keep long visible pauses, label loading and switches, reset comparisons across hidden tabs and report the build, cap, room or arena, local role and phase. Keep reporting anonymous, bounded and compatible with the [existing server](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/server.js#L731). Avoid per-frame scans, new network requests and unbounded lists.
4. **Finish when** equal windows agree on picture count and frame intervals with F3 on and off. For an isolated ten-second input containing exactly 300 admitted pictures and 900 skips, require 300 pictures, 1,200 callbacks and 900 skips. Show that a 3.5 second visible stall remains identifiable. Distinguish a hidden-tab pause. Check 30, 60 and uncapped. The walk currently ignores the cap, so record what it actually does. A live comparison on target hardware remains necessary before claiming smoother play. If the clock check passes but the hardware comparison is pending, report those outcomes separately.

**Leave for later.** No limiter changes, new scheduler, batching, shader work, camera moves, visual redesign, room handover, balance or network changes in job 01. No performance gain is expected from fixing the measurement itself.

<!-- the three sections below had dropped out of this file during job 01; put back 28 December from commit c58b9ff66, word for word -->

## Implementation order

Use the rows as priorities. Where a row has several changes, ship the smallest independently reversible piece, compare it to the preceding build and continue from that result. Fix a confirmed progression blocker, incorrect match outcome or hidden-information leak as soon as it appears.

### A · Stabilize a repeatable match

| Job | First change | Evidence to move on |
| --- | --- | --- |
| **02 · Pace the frames** | After 01, use a shared timing rule for walking and battle. Try clock-rounding tolerance and discard expired draw slots. Separate gameplay updates from skipped draws. | In the rounded 60 Hz clock example, the same 300 draws at a 30 cap should land 33–34 ms apart. Verify recovery after a hitch without catch-up bursts. Check walking speed, input, casts, audio and both seats. |
| **03 · Remove the worst repeatable stall** | Compare standing still, moving and the first cast against a repeat. Choose one branch below. | Keep the change only if the same workload has fewer or shorter stalls, with identical settings and content. Record what remains unexplained. |
| **04 · Protect the turn** | Check the 1× Blitz CPU Press refund against its recovery timer. Then check a move into a counter, and host versus guest acceptance. | A valid second action survives. A rejected action spends nothing. Both seats agree on HP, AP, turn and result. Keep Simul behavior separate. |
| **05 · Finish one PvP match** | Follow one matchup from selection to rematch with opposite camera settings, partial fog and an interruption. Prioritize lost commands, repeated events and leaked information. | Both players can finish and rematch. Record frame gaps independently from command latency. Decide demo readiness here. The campaign can continue privately. |

**How to choose job 03**

- **Late models or cleanup coincide with the pause.** Start by giving ordinary battle model arrivals the same deadline discipline as walking. Then move optional animation preparation, texture uploads and cleanup under a shared allowance as needed. Split oversized callbacks, prioritize required actors, cancel stale jobs and dispose owned resources. Check that the first usable frame has the actors it needs.
- **Only the first cast or entry stalls.** Identify the actual material and pipeline key first. Prepare the required variant early. Compare the proposed shared final shader calculation separately if the same pipeline remains costly. Measure first use and warm play separately.
- **Every settled frame costs too much.** Time the work outside named sections and the cost of individual draws. Try compatible character or wall batching one at a time. If graphics work dominates, inspect grass and full-screen passes before changing geometry. Preserve appearances, visibility, settings and shared assets.
- **A pause has no measured owner.** Capture a short browser profile around it and line it up with the game report. Distinguish memory collection, graphics queue delays, page layout, portrait work and online state handling. A long timer can include an interruption inside a cheap function. Check released render-group links over repeated transitions.

Use **steady 30 FPS first** as a proposed milestone on compatible displays. During settled play aim for 99% of gaps at or below 35 ms, fewer than three gaps above 50 ms per minute and none above 100 ms. Report the worst transition and first cast separately. Preserve 60 and uncapped settings. Stop the performance pass when the current route meets the target. Reopen it for measured regressions.

### B · Make tactics and dramatic attacks work together

| Job | First change | Evidence to move on |
| --- | --- | --- |
| **06 · Tactical camera** | Give each viewer one owner of the final view. Prove orbit, preview, cancel, recenter and round handoff on one turn before migrating other paths. | Cancel restores the chosen view. Manual input wins. Menu changes, reactions and end-of-round events cannot start a second unwanted move. |
| **07 · One attack from start to finish** | Use the existing action identity and resolved hit times for the camera, animation, VFX, damage text and sound. Pilot Ki Wave on a slope against a wall. Add Double Pump for multiple hits. | One path, one visible impact per hit and one return to the tactical view. No duplicate guest sounds, hidden targets, early numbers or stale callbacks. Check accelerated playback, skip, death and interruption. |
| **08 · Expand selectively** | Carry the proven pattern into Dragon Slash, Crusader’s Charge and other effects. Fix SFX mute independently. Verify combos in batches. | Preserve the host result, player-specific visibility, camera options, original spell content and resource limits. Review slow frames before expanding. |

### C · Finish the first story route

Start writing and planning this route immediately. The small Orientation fixes can move up after job 05 while a shot design awaits approval. There is no need to polish every combo before making another quest.

| Job | First change | Evidence to move on |
| --- | --- | --- |
| **09 · Orientation** | Follow the Lobby marker, Tape 1 target selection, both tapes, portal loss and retry, then Rhonda and your office. Fix the first broken step. Keep the menu music out of lesson transitions. | Confirm targets the visible dummy. A loss has a discoverable retry. The desk awards Kit once. The office completes the quest. Save and resume each side of that handoff. |
| **10 · Walk into battle** | Prove one encounter on the Disaster City bridge. Keep the world root, room, canvas and drawing loop alive. Prepare the grid in slices. Move only the battle layer. | Continuous camera motion, intact bridge levels and correct targeting. A win returns to the leader’s valid end square. Verify loss, cancellation, blocked returns and ten repeated entries. Keep direct CPU and PvP arena startup independent. |
| **11 · Match the room** | Compare Room 64 lighting before and after the switch. Check Locke’s TV-cart and office walks. Verify dusk outdoors. Improve one crossing only once geometry and visibility are reliable. | Floor, shadows, faces and feet remain readable and grounded. Check walking, tactical and return views. Preserve lights and materials. |
| **12 · Bayside entrance** | Start the next assignment after Orientation reaches `completed`. Preserve the door stage IDs `encounter` and `pass`. The current exporter uses positional IDs such as `s1`. | A perimeter win opens four public entrances. Staff access remains separate while the quest is active. Check both directions, retry and reload from inside. Stop at this milestone before expanding the mission. |

After that, continue the story with one rough playable route to credits. Keep optional districts, wider NPC schedules and large material or effect passes available for later. Use the existing Story Planner for continuity. Missing future quests are planned content.

## Keep each handoff small

**Every implementation thread** starts from current main. One thread owns the merge, cache token and applicable delivery steps. Follow current repository and owner instructions. Obtain the requested design approval before changing camera, UI, VFX or map appearance. The reports are proposals. Keep settings and content, preserve fog and multiplayer authority, release owned resources, and report repository and live status separately.

Compare the same view, cap, resolution, roster and build conditions. Include a warm Shasta idle, a Disaster City walk, first and repeat spell, CPU and both PvP seats when relevant. Use M1 Firefox WebGPU and the weaker PC where available. Mark unperformed checks as pending. Keep story planning moving while a hardware check is pending.

**End each job with this five-line record.**

- Job number, status and next recommended job
- Starting commit, resulting commit and live build if verified
- Exact change and how to undo it independently
- Same-scene before and after numbers or behavior, including cold versus warm
- Remaining risks, approvals and checks still pending

## Reference map

These reports describe the review build. Check current code before treating a proposed change as outstanding.

| Jobs | Reports to open as needed |
| --- | --- |
| 01–03 | [Frame stability](references/Entropy-Wars-frame-stability.pdf) · [Performance second pass](references/Entropy-Wars-performance-second-pass.md) · [Frame loop audit](references/Entropy-Wars-frame-audit.md) |
| 04–05 | [Combat feel](references/Entropy-Wars-combat-feel-audit.md) · [Battle camera and PvP](references/Entropy-Wars-battle-camera-audit.md) · [Audio on both seats](references/Entropy-Wars-audio-audit.md) |
| 06–08 | [Battle camera](references/Entropy-Wars-battle-camera-audit.md) · [Animation](references/Entropy-Wars-animation-audit.md) · [VFX](references/Entropy-Wars-VFX-audit.md) · [Audio](references/Entropy-Wars-audio-audit.md) · [Combat feel](references/Entropy-Wars-combat-feel-audit.md) · [Visual review, pages 5–6](references/Entropy-Wars-visual-review.pdf) |
| 09 | [Navigation](references/Entropy-Wars-navigation-audit.md) · [NPCs](references/Entropy-Wars-NPC-audit.md) · [Audio](references/Entropy-Wars-audio-audit.md) · [Combat feel](references/Entropy-Wars-combat-feel-audit.md) · [Orientation checklist, page 2](references/Entropy-Wars-production-plan.pdf) |
| 10–11 | [Walk to battle and back](references/Entropy-Wars-transition-audit.md) · [Lighting](references/Entropy-Wars-lighting-audit.md) · [World art](references/Entropy-Wars-world-art-audit.md) · [Animation](references/Entropy-Wars-animation-audit.md) · [Visual review, pages 1–4](references/Entropy-Wars-visual-review.pdf) |
| 12 and beyond | [Production plan, pages 4–8](references/Entropy-Wars-production-plan.pdf) · [NPCs](references/Entropy-Wars-NPC-audit.md) · [Navigation](references/Entropy-Wars-navigation-audit.md) · [World art](references/Entropy-Wars-world-art-audit.md) |

The reference set contains twelve Markdown audits, the frame stability diagnosis and two supporting PDFs. This plan resolves the differing “first fix” recommendations using the latest priority of stability over peak FPS. It does not authorize every recommendation for implementation.

## Job 01 record

**Five lines.**

- **Job 01, done. Next: job 02 (pace the frames).**
- **Start** main `263f90b`. **Result** PR #2997 merged to main, page token `?v=20261215-framemeter-01-cors`, renderer stamp `12-15 the frame meter`. Live on the CDN (each uploaded file re-read and matched). Not yet seen on target hardware.
- **Change** `three-renderer.js` THE FRAME METER (`_fm*`, between `/*EW-FM-BEGIN*/` and `/*EW-FM-END*/`) and its readers (`_tickFpsCounter`, `_lensEnd`, `_dipEnd`, `_dipSteadyLines`, `_perfBeaconFrame`, `_perfBeaconSend`), the old overlay in `ui.js`, the probe `playtest_meter.js`. Measurement only. **Undo** by reverting PR #2997; nothing else reads the meter.
- **Before and after, same input** (10 s, 120 callbacks a second, cap 30): the automatic report said 1,200 frames, middle gap 8.3 ms, 1.5 ms of JS a frame; it now says 300 pictures, 1,200 callbacks, 900 cap skips, middle gap 33.3 ms, 6.0 ms a picture. A 3.5 s freeze with the tab showing: was in no number (17 ms worst); now the worst gap (3,517 ms) and a listed long gap. The same pause with the tab hidden: left out and counted.
- **Pending** the same-scene comparison on M1 Firefox WebGPU and the PC; a live PvP host + guest pair (the seat label is verified by reading the code only); see "Outstanding" below.

**The audit findings, checked against main `263f90b`.**

| Finding | Verdict |
| --- | --- |
| The battle wrapper opens the dip log and F3 before the cap check, so a skipped callback reaches both end handlers. | Confirmed. |
| F3's headline rejects a callback with no renders. | Confirmed, with a correction: "renders" was any `renderer.render` call, so a walk callback under a held load card that drew a mirror or an impossible door still counted as a frame. |
| The steadiness ring and the automatic report count every callback, which dilutes JS a frame under a cap. | Confirmed (120 Hz, cap 30: four times too many frames, a quarter of the JS). |
| The ring drops gaps of 3 s+, F3 drops 2 s+. | Confirmed. The dip history dropped them too, and `perf()` dropped 1 s+. |
| The online label is one for both seats. | Confirmed. Also one label (`battle`) for VS CPU, a fight from the walk and the board drawn behind the menus before a match. |
| The walk ignores the FPS cap. | Confirmed and recorded as it is: with 30 saved, a walked room made 0 cap skips. Job 02 owns it. |
| "The main counter updates about twice a second." | Incomplete. There are two counters. The Video setting's counter counted the battle's admitted callbacks and every callback of the walk (held ones too). An older overlay in `ui.js` (`ew_showFps`) ran its own loop and counted the screen's refreshes, so it read 60 under a 30 cap. |
| Not in the audits | The report's `fps` divided the frames outside the load by a window that held the load. Nothing told a hidden tab from a freeze. The battle renderer runs behind the menus before a match, and those callbacks were reported as battle frames. Under a 30 cap the dip log's own rules (50 ms, under 30 FPS) would fire on every second once the gaps are true. |

**What the game reports now.** One meter counts callbacks, pictures, cap skips, load-card and way-back holds, dev-sim ticks, other callbacks without a picture and failed frames. A picture's gap is never dropped and carries a phase: `play`, `load`, `switch`, `warm` (a room's first 3 s) or `fight` (a fight's first 6 s). Steadiness numbers are settled play only; the other phases are told beside them with their worst gap. A hidden tab breaks the chain and is counted. Gaps of 500 ms+ with the tab showing are listed. The target gap is the cap's in a fight and the screen's refresh elsewhere; a settled picture later than 1.25 times the target is "late". The report's `mode` is `walk`, `battle cpu`, `battle story`, `battle host`, `battle guest`, `battle local`, `battle lab` or `pre-match`, and each line carries the build token, the cap, the refresh, the late count, the phases and the long gaps. Details and the query: `docs/notes/rendering-loading-perf.md` "THE FRAME METER".

**Verification done** (logs and the picture: project files `frame-meter/`).

| Check | Result |
| --- | --- |
| Clock check, `node playtest_meter.js --clock` (the meter's own code, a mock clock, the battle's cap gate) | 120 Hz + cap 30: 300 pictures, 1,200 callbacks, 900 skips. 120 Hz + cap 60: 600 / 1,200 / 600. 120 Hz uncapped: 1,200 / 1,200 / 0. 60 Hz + cap 30: 300 / 600 / 300. 60 Hz + cap 60 and uncapped: 600 / 600 / 0. All exact. |
| Whole-millisecond clock, 60 Hz, cap 30 | 300 pictures, 100 of them late (50 ms gaps). This is the limiter's 50 / 17 / 33 beat from the frame stability review, now visible in the numbers. It is job 02's "before". |
| 3.5 s freeze, tab showing | Worst gap 3,517 ms, listed as a long gap, hidden count 0. In the browser: 3,537 ms, and the dip history carries it. |
| 3.5 s with the tab hidden | No gap recorded, hidden 1 time, 3,500 ms. In the browser: 3,505 ms, no long gap from it. |
| F3 on and off, cloud browser, VS CPU match, 10 s windows | Cap off, 60 and 30, F3 closed and open: the meter's callbacks and pictures equal a count the probe keeps by itself in all six windows (cap 30: 62 refreshes, 43 pictures, 19 cap skips on both sides, twice). The counter, F3's FPS and the report's line agree with those pictures. |
| The walk | A room's load: 2,008 callbacks, 63 pictures, 1,945 held (the old log would have called them 2,008 frames). Cap 30 saved and cap off: every callback a picture, 0 cap skips. |

The cloud browser is a software GPU at 4 to 5 pictures a second on WebGL, so it proves the counts and nothing about speed.

**Outstanding.**

1. **Target hardware (done 18 Dec from the PC's rows, see the 18 December check).** Was: play a few minutes on M1 Firefox WebGPU (and the PC) on token `20261215-framemeter-01-cors`: a walk, a VS CPU match at cap 30 and at 60, F3 closed. The report rows arrive by themselves in D1 `perf_beacons`; read them with the query in the notes. Confirm that `hz` reads the real screen, that `fm` shows cap skips only in fights, and that `late` at cap 30 shows the limiter's beat. This is also job 02's baseline.
2. **PvP seats.** The first online match should produce `battle host` rows from one machine and `battle guest` rows from the other. Verified by code only.
3. **Not built in job 01**, left as proposals: telling idle, moving and acting apart inside settled play; timing the portrait renderer's own loop and the work before a callback; a reader that flags a regression from the table by itself; command latency for PvP (job 05).
4. **Old rows.** Rows before this build used `battle` and `battle online` and counted callbacks. Do not compare them with new rows.

## Job 01, the 18 December check

**Question asked:** is job 01 done, and is the game ready for job 02? **Answer:** job 01 is done. Its numbers had two faults on the PC, both fixed on 18 December. Job 02 can start; one thing should land first (below).

- **The machine.** The Mac is gone. The target is the Windows PC: Firefox 162, WebGPU, Radeon RX 470 4 GB, 60 Hz, 1920 x 995. Its rows arrive by themselves (D1 `perf_beacons` 252 to 282). **The FPS cap is off in every row.**
- **Outstanding item 1 of job 01 (target hardware): done from those rows.** `mode` reads `walk` and `battle cpu`, the counts agree, the screen reads 60 Hz wherever the page keeps up. No cap skips anywhere, because no cap is set.
- **Fault 1, fixed.** Firefox keeps running a hidden tab's loop, 1 s apart, then 2, 4 ... 512 s. The meter took those for pictures, so F3 said "527 s of the last 60", a worst gap of 482,347 ms and a dip 1,250 s long while the tab was simply behind another. A callback behind a hidden tab is now counted as that and nothing else.
- **Fault 2, fixed.** On a slow page the meter read the screen's rate off the game's own slowness ("screen ~15 Hz", target 66.7 ms; report rows with `hz` 13 to 38). It now keeps the fastest rate the page was ever given, so the target stays the screen's 16.7 ms and "late" means late.
- **Verification.** `node playtest_meter.js --clock`: all twelve cases pass, two of them new (17 minutes hidden with Firefox's ten slow callbacks: 600 pictures, worst gap 17 ms, hidden once; a 60 Hz screen with the page at 4 a second: screen 60 Hz, 240 of 240 late). Not run: a real Firefox window on the PC. His next F3 or report row after a spell in another tab shows it (`hid[3]` above 0, no gap of minutes).
- **Baseline for job 02, from the rows.** VS CPU, 16 Dec, cap off (rows 255 to 258): 24 to 28 pictures a second, middle gap 28 to 35 ms, 1 % worst 125 to 166 ms. DOOR HQ rooms: 13 to 57 (the lobby 13 to 26, the training room 57). So on this PC a fight does not reach 60 with the cap off, and nothing has been measured at cap 30 yet, which is the setting job 02 repairs.
- **Disaster City at 2 to 4 FPS is not a measuring fault and not job 02's.** His F3 and row 282 agree: 382 ms of the game's own JS a picture. Classic draws 169 ms (about 4,100 separate draws: the city's shell is not merged while its batch is still building), the static batch's build step 62 to 74 ms every picture and not finishing, the whole shell group (11,514 pieces) recorded again about once a second, the bundle check walking that group every picture (21 to 29 ms), residents 24 ms. Row 281 (the build before sheet parking) was 9.8 FPS with the build step at 0.6 ms, so the parking PRs (#3011, #3012) made the batch and the re-records far worse. The 308 skipped draws ("texturesTextureData.bindGroups is null") and the destroyed-texture error are that parking too. It belongs to the Disaster City thread. The rows that said "58 FPS in the city" on 16 Dec (265 to 278) were the black screen: no draw work in them.
- **Why wait for it.** Job 02 edits the same file the city thread is in the middle of, and the plan's rule is one writer at a time. Job 02's own proof (cap 30 in a DOOR HQ room and a VS CPU match) does not need the city.
- **Still not built** (unchanged from job 01's list): idle / moving / acting told apart; a reader that flags a regression by itself; PvP host and guest rows (no online match has been played on a metered build). New: a picture handed to a lost device still counts as a picture (read the parts and `ge`, not `fps` alone).

## Prompt for job 02 (done, see the Job 02 record below)

> ENTROPY WARS — JOB 02 — Pace the frames
>
> Read `docs/plans/implementation/README.md` in full, including the Job 01 record and "Job 01, the 18 December check". Read `CLAUDE.md`, the project rules, `docs/notes/rendering-loading-perf.md` "THE FRAME METER" (with its 12-18 check) and "THE PERF BEACON", and pages 2 and 4 of `docs/plans/implementation/references/Entropy-Wars-frame-stability.pdf`. Start from the latest main. My machine is the Windows PC (Firefox, WebGPU, Radeon RX 470 4 GB, 60 Hz). Never mention the Mac.
>
> Implement JOB 02 ONLY. Frame stability is the priority: a consistent 30 FPS beats an inconsistent 60. Stable 60 is the later goal.
>
> First read the baseline. Query D1 `perf_beacons` for my newest rows (the query is in the notes) and write down, per mode, the cap, the screen's refresh, the middle gap, `late` and the long gaps. Every row of mine so far has the FPS cap OFF, and a VS CPU fight ran at 24 to 28 FPS, so there is no cap 30 baseline from my machine: if there is still none, tell me exactly which setting to change and what to play for five minutes (a DOOR HQ room and one VS CPU match at cap 30), do not guess. Run `node playtest_meter.js --clock`: its whole-millisecond line shows 100 of 300 pictures late under a 30 cap. That is the limiter's 50 / 17 / 33 beat and it is the number to fix.
>
> Then fix the pacing at its root, as one shared timing rule for walking and battle, not a second limiter beside the first: use the animation callback's own timestamp; allow for clock rounding; advance to the next future slot and discard missed slots so a hitch is never followed by a catch-up burst; reset on resume from a hidden tab, on a cap change and on a loop switch. Firefox keeps calling a hidden tab's loop 1 to 512 s apart: decide what the gate does with those and say so. Make the walk obey the cap setting (today it ignores it; job 01 recorded 0 cap skips with 30 saved). Keep gameplay updates, input, networking and audio independent of skipped draws, and check that walking speed, casts, timers and both PvP seats behave the same at 30, 60 and uncapped. Verify the audit's claims against current code before relying on them. Tell me, from my rows, whether cap 30 should become my default: do not change the default without my yes.
>
> Do not change rendering quality, graphics settings, camera behavior, gameplay rules or content. Do not start batching, shader, loading or scheduler work: those are job 03. Disaster City's own frame rate is another thread's work: do not touch the static batch, the bundles, sheet parking or the memory budget, and do not use the city as the proof room.
>
> Evidence to finish: in the clock check with the real gate, 300 pictures in 10 s at a 30 cap land 33 to 34 ms apart with 0 late, at 60 and 120 Hz and on a whole-millisecond clock; a 100 ms hitch recovers without a burst; the browser probe still shows the meter equal to its own count; and beacon rows from my machine after the upload show `late` near 0 in settled play at cap 30. Report cloud results and hardware results separately, and mark anything not run as pending.
>
> Follow the repository delivery rules. Update the master plan's status board with a Job 02 record (status, findings, changes, verification, outstanding) so the next thread starts from the repository. When finished, summarize in plain English, say whether we are ready for job 03 and which branch of job 03 the numbers point to, and give me the prompt for that thread. Do not start job 03.

## Job 02 record

**Five lines.**

- **Job 02, built and live. Next: job 03 (remove the worst repeatable stall), once the PC's cap 30 rows are in.**
- **Start** main `e318cdc`. **Result** PR #3017 merged to main, page token `?v=20261219-pace-01-cors`, renderer stamp `12-19 the pace`. Live on the CDN (each uploaded file re-read and matched). Not yet seen on the PC.
- **Change** `three-renderer.js` THE PACE (`_fpGate`, between `/*EW-FP-BEGIN*/` and `/*EW-FP-END*/`), called from the fight's `_renderFrameBody` and the walk's `_hqFrameGuarded`; the meter's target and the report's `capOn` now count the walk as capped; the probe `playtest_meter.js` (`--clock` runs the game's own gate, `--clock --old` the old limiter, `--walk --pace` the browser check). **Undo** in the console with `window.EW_PACE_OLD = true` (the old limiter, the walk uncapped), or revert the PR.
- **Before and after, same input** (10 s, 60 Hz, cap 30, a clock rounded to the millisecond like Firefox's): the old limiter drew 300 pictures with 100 late, gaps of 50 / 17 / 33 ms; the new rule draws 300 pictures 33 to 34 ms apart, 0 late. The same at 120 Hz, at 59.94 Hz and with callbacks 2 ms off. After a 100 ms hitch: one long gap, then full 33 ms gaps (the old one followed it with 17 ms gaps). The walk at cap 30: was 0 cap skips (60 pictures a second), is now 30 a second.
- **Pending** cap 30 rows from the PC (none exist, before or after); the cap skipping seen in a browser FIGHT (the cloud's fights never reach 30 callbacks a second); both PvP seats (read in the code only); mondo's answer on cap 30 as the default.

**The audit's claims, checked against main `e318cdc`.**

| Claim (frame stability review, pages 2 and 4) | Verdict |
| --- | --- |
| The limiter compares a clock read in the callback against an exact 33.33 ms grid, so a rounded clock skips the on-time callback and beats 50 / 17 / 33. | Confirmed (`node playtest_meter.js --clock --old`: 100 of 300 late). |
| After a hitch the limiter draws every refresh until its grid catches up. | Confirmed: it only starts again when over 250 ms behind, so a 100 ms hitch was followed by short gaps. |
| The walk ignores the cap. | Confirmed (job 01 recorded it). Fixed here. |
| Gameplay must be separated from skipped draws. | Already so in a fight (battle.js runs on timers; a skipped callback returned before the frame's body, then as now). In the walk a skipped callback runs nothing and the next frame moves everything by the real time since the last one (at most 50 ms), so the speed is the clock's: measured the same at off, 60 and 30. Nothing had to be split. |
| A second limiter beside the first. | Not done: one function, both loops. The old code stays only behind `EW_PACE_OLD`. |

**The rule, in short.** The time is the animation callback's own timestamp. Where the cap divides the screen's rate (30 or 60 on 60, 120, 240 Hz) a picture is due a whole number of refreshes after the last drawn one, with half a refresh of give, anchored on the picture that was drawn: a late picture is followed by a full gap, never a short one. On other screens (144 Hz with a 60 cap) the slots are a grid with 1.5 ms of give for clock rounding, and a picture more than a refresh late throws the missed slots away. A cap at or above the screen's rate skips nothing. It starts again on a cap change, a change of loop (walk to fight and back) and after a hidden tab. **Hidden tab decision:** Firefox's slow hidden callbacks pass the gate as they always did (timers and the online relay may lean on them), the meter counts them as hidden, and the first callback back draws. **The walk's load is never capped** (the load's work is sliced by callback). The menu's and the team room's loops are not capped, as before. Details: `docs/notes/rendering-loading-perf.md` "THE PACE".

**The baseline from the PC** (D1 `perf_beacons` rows 285 to 290, 19 Dec, build `20261218-planter-01`, Firefox 162, WebGPU, 60 Hz, **FPS cap off in every row**).

| Mode | Cap | Screen | FPS | Middle gap | 1 % worst | Worst | Late for 60 Hz | Long gaps |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| walk, DOOR HQ Central Egress (row 285, part of it loading) | off | 60 | 18.8 | 44 ms | 220 ms | 828 ms | 613 of 737 | six load gaps of 1.1 to 2.3 s |
| walk (row 286) | off | 60 | 30.5 | 29 ms | 105 ms | 559 ms | 1,001 of 1,326 | 5 of 0.5 to 0.9 s |
| battle cpu, first minute (row 287) | off | 60 | 24.4 | 28 ms | 269 ms | 5,734 ms | 1,390 of 1,416 | 2.2 s at the fight's start, 5.7 s eight seconds in, 0.5 s |
| battle cpu, settled (rows 288 to 290) | off | 60 | 33 to 39 | 25 to 28 ms | 37 to 71 ms | 139 to 205 ms | 2,213 of 2,345 | none |

No GPU error in any row. There is still **no cap 30 row from the PC**, from before or after this job. To make them: Settings, Video, FPS Cap 30, then a few minutes in a DOOR HQ room and one VS CPU match.

**Should cap 30 be the default on the PC?** The rows say a fight cannot hold 60 there (33 to 39 with the cap off, so the gaps wander between 17 and 50 ms) and can hold 30 with room to spare (17 to 21 ms of JS a picture). So a 30 cap should turn that wobble into even 33 ms gaps, which is the plan's "steady 30 first". DOOR HQ's lobby at 19 to 31 is under the cap much of the time, and no cap fixes that. Recommendation: yes, try 30; **the default was not changed** and waits for mondo's yes and for the cap 30 rows.

**Verification done** (logs: project files `frame-pace/`).

| Check | Result |
| --- | --- |
| Clock check with the game's own gate, `node playtest_meter.js --clock` | All 25 checks pass. Cap 30 on 60 Hz, 120 Hz and 59.94 Hz, exact clock, whole-millisecond clock, callbacks 2 ms off: 300 pictures in 10 s, 33 to 34 ms apart (29 to 38 with the 2 ms jitter), 0 late. Cap 60 on 120 Hz: 600, every gap 16.7 ms. Cap 60 on a 59.94 and a 60.05 Hz screen: 0 skips. |
| A 100 ms hitch at cap 30 (60 and 120 Hz, whole-millisecond clock) | One gap of 133 ms, no gap under 33 ms after it, 300 pictures. |
| Cap 30 changed to 60 mid-run; back from 3.5 s hidden at cap 30 | 150 + 300 pictures, no gap over 33.4 ms; after the hidden tab no late picture and no short gap. |
| 144 Hz screen, cap 60 | 600 pictures, 13.9 or 20.8 ms apart (two or three refreshes; that screen cannot show an even 16.7). |
| The walk on the clock, cap 30, 4 s of load card then 6 s | 4 pictures and 236 held under the card (never capped), then 180 pictures and 180 cap skips, 0 late. |
| Browser, the walk, `node playtest_meter.js --walk --pace` (cloud Chromium, the draw swapped for nothing so callbacks come at 60 a second; Central Egress, W held 3 s from one spot) | Walking speed: off 2.378 and 2.400 squares a second, cap 60 2.399 and 2.401, cap 30 2.397 and 2.412. At cap 30: 180 callbacks, 90 pictures, 90 cap skips, middle gap 33.4 ms, 1 late (a 53 ms callback of the cloud machine). |
| Browser, a VS CPU match, `node playtest_meter.js` | Cap off, 60 and 30, F3 closed and open: the meter's callbacks and pictures equal the probe's own count in all six windows. The 3.5 s freeze is kept, the hidden pause is left out. |
| The old limiter on the same cases, `--clock --old` | 60 Hz whole-millisecond clock at cap 30: 100 of 300 late, worst gap 50 ms. |

**Outstanding.**

1. **The PC at cap 30.** Rows with `cap` 30 in `walk` and `battle cpu`: `late` near 0 in settled play, `fm` showing cap skips in both. Cloud results say nothing about his frame rate.
2. **The cap in a browser fight.** The cloud's fights never get 30 callbacks a second, so the gate skipping inside a fight is proven by the clock check and by the walk (the same function), not watched in a fight.
3. **Casts, timers, both PvP seats at 30 / 60 / off.** By reading the code: a fight's skip returns at the same place as before, before any of the frame's body, and battle.js and online.js run on their own timers. Not played online.
4. **Work that rides the walk's frames by count** (the static batch's steps, chunk attaches, texture uploads) gets half the turns at cap 30 on a 60 Hz screen, as on a machine that draws 30 by itself. Not measured. If a room streams in visibly slower at cap 30, that is job 03's scheduler.
5. **The meter's screen rate in headless Chromium** read 75 Hz for a 60 Hz loop. The gate was built to stay right when that number is wrong (it falls to the grid rule); the PC's rows read 60.
6. **Seen in row 285, not job 02's:** before the DOOR HQ minute the same page logged a Disaster City dip 209 s long with one gap of 152 s (Bayside). For the Disaster City thread.

## Job 03, the first pass

**Status: diagnosis done, measurement live, the fix not built.** Branch chosen from "How to choose job 03": **every settled frame costs too much**, in a fight.

- **Start** main `4eedd4c`. **Result** PR #3018, page token `?v=20261219-draws-01-cors`, renderer stamp `12-19 whose draws`. Measurement and one test switch only: no change to what a player sees or plays.
- **The PC's rows** (D1 `perf_beacons` 291 to 307, 19 Dec, cap 30 from row 293):

| Rows | Build | Fight | FPS | Middle gap | Game's JS a picture | Graphics side (`gw`) | Draws a picture (`gq.dc`) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 288 to 290 | old, cap off | Atlantean, Cowboy ... | 33 to 39 | 25 to 28 ms | 17 to 21 ms | 37 to 45 ms | 115 to 122 |
| 294 | old, cap 30 | a light fight's first minute | 29 | 33 ms | 10 ms | not read | not read |
| 295 to 299 | old, cap 30 | Clown ... | 16 to 19 | 39 to 55 ms | 40 to 49 ms | 73 to 90 ms | 167 to 262 |
| 300 to 306 | job 02, cap 30 | Mad Scientist, Swordfighter ... | 20 to 24 | 34 to 44 ms | 29 to 36 ms | 61 to 71 ms | 171 to 199 |

- **What they say.** These fights run under 30 by themselves, so a cap cannot steady them. Two things are over budget at once: the game's own JS (26 to 36 ms a picture; `scene: classic draws` alone is 10 to 15 ms) and the graphics side (`gw`, a picture's end to the card being done: 60 to 90 ms, longer than the gap, so pictures queue). Both follow the draw count: across the rows `gw` is close to 0.35 ms a draw. The cap-off fight with 115 draws ran 39 FPS, the fights with 170 to 260 ran 16 to 24. Fight starts also froze 2.0 to 5.7 s (rows 287, 295, 300); not looked at yet.
- **What the draws are** (cloud, `node playtest_perf.js --spells=none --idle=12 --idlewait=30 --draws --gpucount --nodraw`, Mount Shasta's arena, four units a side): 165 of a standing picture's 180 draws are in the scene pass, and about two thirds of those are the units. **Every mesh piece of a unit is drawn three times**: its body, its see-through twin (the hologram behind cover, `renderOrder` 1) and its team-outline twin (`renderOrder` 3). A one-mesh unit is 3 draws plus its markers. The Sedan (31 loose pieces) is 16 + 15 bodies and 62 twins: about 110 draws by itself. A creator-built unit (body, clothes, hair, weapon as separate skinned pieces) multiplies the same way. That is why one party runs at 39 and another at 18 on the same PC.
- **Built in this pass (measurement only).** The report's `gq` now carries `tw` (twin draws a picture), `ub` (unit body draws) and `sk` (skinned ones among both); a fight's row carries `arena` (its room) and `party` (the races). A test switch, `?twins=off` in the address (that page only, nothing saved, the row says `two: 1`): no see-through twin and no team outline is drawn. It exists to answer one question on the PC before the real build: how much of the frame the twins are.
- **Verification.** `node --check`. Cloud fight: the new fields read `tw` 31.6, `ub` 22.3, `sk` 7.6 of `dc` 101.7, `arena` `site_prebuilt_shasta_slopes`, the party listed. With `--q=twins=off` the fight starts and plays with no error; its picture was not judged (the cloud had not drawn the bodies yet when it was taken).
- **The fix this points to (not built).** Draw each unit's twins as one piece, not one a mesh: one merged see-through twin and one merged outline twin on the unit's own skeleton (rigid pieces weighted whole to the bone they hang on). A unit of N pieces goes from 3N draws to N + 2 with the same picture. It has to carry the face and body shapes the twins follow today, the pieces a unit hides and shows (forms, held weapons) and the outline's stencil order, so it is its own careful build, a unit kind at a time, each checked by picture.
- **Pending.** One fight on the PC with `?twins=off` beside a normal one (same party, same arena) to size the gain before building; the merged twins; the fight-start freezes (their own pass).

## Job 03, the twins reading + the self test (12-19, later)

mondo played two VS CPU fights on the PC, same team, Gobekli Tell, cap 30: rows 308-310 as shipped, rows 311-313 with `?twins=off`.

| | draws a picture | twin draws | FPS | JS a picture | GPU wait |
|---|---|---|---|---|---|
| as shipped | 99 to 140 | 19 to 25 | 22.1 to 24.4 | 24 ms | 57 to 65 ms |
| twins off | 71 to 103 | 0 | 22.8 to 25.2 | 23 ms | 52 to 59 ms |

A quarter of the draws gone bought about one FPS. THE TWINS ARE NOT THE STALL; merging them is not worth its risk and is dropped. What the rows do show: the browser calls the game only about 30 times a second on a 60 Hz screen (JS is 24 ms of each picture, of which drawing is about 15), the pace then skips a quarter of those calls, and the graphics side answers 52 to 65 ms after a picture is handed in. Whether the card (fill, the post passes), the JS, or the cap itself holds the fight under 30 cannot be told from these rows, and the cloud's software card cannot tell either.

THE SELF TEST (`?bench=1`, a test page, nothing saved): 25 s into a fight the game times itself under eight set-ups, 7 s each, and puts everything back: yours / cap off / cap 30 old limiter / cap 30 the pace / no twins / half size / no post / yours again. The rows ride the automatic report as `bench` ([name, pictures a second, middle gap, worst gap, callbacks a second, GPU wait, pictures]). Checked in a cloud WebGPU fight: all eight ran, everything restored, no error. Waits one fight from mondo on that link; the fix is chosen from its rows.

## Job 03, the self test's reading + the head count (12-19, evening)

mondo's self test fight (rows 314-318, Gobekli Tell, 5v5): the first 30 s held cap 30 exactly (30.4 FPS, middle gap 33 ms, worst 51) and ran 40.3 uncapped; a minute in, the same settings gave 17.4, no twins 19.1, half size 27.5, no post 17.5, yours again 17.1. Over the fight's rows JS a picture went 23 to 40 ms, draws 82 to 159, twin draws 16 to 44, the mask pass on the card 0.6 to 20 ms.

Read: THE PACE holds when the machine can; the fight itself gets heavier as it runs. NOT PROVEN a leak: units coming into view, the aura shells (`_ew_lsAura`, a third shell a piece on a unit that wears one) and spell lights all add cost by design. Half size giving back 10 FPS says the card's per-pixel work grew (lights are the suspect). Twins: about 2 FPS in the heavy state, stays on the list (mondo: every FPS counts).

THE HEAD COUNT (beacon `hc`, fights only, one read of the fight's scene a report): [objects, meshes seen, unit pieces seen, twins seen, aura shells seen, lights lit, point lights lit, sprites seen, particles, top-level groups]. A fight's rows side by side say what grows. Cloud start of a fight: [1374, 397, 34, 68, 0, 21, 15, 17, 1, 37].

## Job 03, the match of 12-19 night + who the groups are

mondo's normal match (rows 319-323, Skinwalker Fields, 5v5: lifeguard, butterfly girl, gladiator, mummy, glass saint vs quetzalcoatl, ai, cowboy, hollow, nordic; cap 30): 8 to 13 FPS, no cap skips. Head count by minute: top-level groups 37, 69, 206, 208, 207; meshes seen 239, 324, 454, 469, 452; draws a picture 87, 132, 221, 364, 315; scene draws JS 16 to 50 ms; lights flat (18-19), aura shells 0, unit pieces flat after all came into view (35-37). So about 170 top-level groups joined the fight's scene in rounds 1-2 and STAYED: that is a pile-up, by count. Not named yet: the cloud's own party casting every spell leaves 37 effect batches of which 2 are shown, nothing like it.

WHO THE GROUPS ARE (beacon `hk`, fights only): the ten most numerous top-level group names = [name, groups, groups shown, meshes seen]. The next fight's rows name the left-overs.

## Job 03, the leak named + the idle batch leaves (12-20)

mondo's next match (rows 324-328, Olympus Summit, another party; his read: "a general memory leak", not the team or the map). `hk` names the groups: `fxBatch` 8, 28, 53, 57, 57 by minute, of which 0 to 12 shown. three-vfx.js makes one instanced group per effect picture (`_batchGroup`) and kept every one for the whole match. FIX: a group empty for 20 s leaves the scene and frees its own GPU things; the next particle of that picture makes it again (off `window.EW_FX_KEEP_BATCHES`). Cloud, every spell of the default party cast twice: 37 groups left at the end before, 10 after, no error.

HONEST SIZE: the empty groups are hidden, so they were never drawn; this fixes the leak, it is not expected to move the FPS by itself. What the same rows say about the FPS: the fight ran 15 FPS from its first minute at 95 draws, `scene: classic draws` 13.8 ms, 26.5 ms at 207 draws: about 0.13 ms of JS A DRAW on his Firefox (the cloud's slow CPU does a draw in a third of that), and the graphics side waits 110 to 140 ms. On his browser every draw costs, so the draw count is the lever: the merged twins (3 draws a piece to 1 + 2 a unit), the aura shells (21 by minute 3), the mask passes (each redraws the unit pieces, up to 3 a picture). That is the next build.

## Job 03, the one twin (12-21)

**Start** main `26dc0b3`. **Result** PR #3024, page token `?v=20261221-onetwin-01-cors`, renderer stamp `12-21 the one twin`.

THE ONE TWIN (three-renderer.js `_oneTwinWear`, notes rendering-loading-perf.md "THE ONE TWIN"): the pieces of one body that can share a draw wear ONE see-through twin and ONE outline twin between them, drawn as one skinned mesh (a skinned piece keeps its bones and weights; a loose piece, a car panel or a held weapon, is weighted whole to itself as a bone). Same two materials, colours, stencil, depth rules and draw order as before. A body of N pieces costs N + 2 draws in place of 3N. A piece with shape keys, a one-piece body and the Neon Sign Girl keep a pair a piece, as before. A hidden piece leaves the joined twins; a piece that changes is seen and the twins are laid again. The Last Stand aura hangs on the joined hull (3 shells a unit, not 3 a piece). Lazy: a body whose twins nobody draws (a walker, a townsperson) never builds the joined geometry. The old way: `?twins=old`.

Verification (cloud, Chromium WebGPU, `playtest_onetwin.js`: one page, the clock held, the SAME standing frame joined / old way / joined again):

| Fight (Training Room, 4 v 4) | draws a picture, old way | joined | twin draws, old way | joined |
| --- | --- | --- | --- | --- |
| Bigfoot, Catgirl, Sedan, Door Agent (the cloud's own party) | 201.6 | 129.2 | 81.6 | 9.4 |
| Sedan, Floating Brain, Succubus, Demiurge | 262.8 | 159.6 | 112.8 | 9.6 |

Firefox WebGPU (his browser, cloud, `EW_PROBE_GL=firefox`), the same party, the Sedan and the Demiurge half behind a wall: 253.2 draws a picture the old way, 150 joined; the see-through hologram through the wall and the rim are the same (proof picture: project files `job03-merged-twins/before_after_firefox_webgpu.png`).

By unit, twin draws a picture: Sedan (31 pieces) 74.4 to 2.4, Demiurge (9) 21.6 to 2.4, Floating Brain (5) 12 to 2.4, Succubus (2) 4.8 to 2.4; a one-piece unit 2.4 both ways. The pictures: joined twice = 0 pixels apart on the board; joined against the old way = 44 to 231 pixels of 921,600, all on a rim where two pieces' rims cross (which rim is drawn first; the old order followed the camera, the joined order is fixed). Not visible at any zoom tried.

Cost: the joined geometry is a copy of the pieces' positions, normals and weights (the Demiurge 132,000 vertices, about 7 MB; the Sedan 92,000, about 5 MB), made only for a body whose twins are drawn, freed with the rig. Joining one body took about 12 ms on the cloud's CPU, one body a task, off the frame.

What it is worth on the PC, from his own rows (not measured there yet): rows 319 to 328 had 33 to 74 twin draws of 95 to 364 a picture with ten units in view. Joined, ten units are about 24 plus the few that keep their own, so 10 to 50 draws fewer a picture: at his 0.13 ms a draw, 1 to 6 ms of the game's JS, and the same number fewer for the graphics side.

## Job 03, the rain and the one side (12-21, later)

**Start** main `913e296`. **Result** PR #3034, page token `?v=20261221-oneside-01-cors`, renderer stamp `12-21 the one side`.

**What the one twin bought, from the PC's rows 329 to 340** (5 v 5, Bermuda, cap 30): twin draws 4 to 26 a picture (33 to 74 before), so the join works there. The fight ran 22.4 to 24.2 FPS while dry and 17.9 to 21.4 while it rained, 23.6 when the rain stopped, 16.9 in the last row. An earlier fight in another arena ran 11 to 16, so the two are not like for like. Dry: 142 to 150 draws, 27 to 30 ms of JS a picture (10 in the scene's draws). Raining: 204 to 299 draws, 35 to 43 ms (15 to 22 in the scene's draws). `gw` 64 to 85 ms.

**Changes** (notes rendering-loading-perf.md "THE RAIN IN ONE DRAW + THE ONE SIDE"): every rain drop and splash goes into one instanced batch per picture (it was a draw a piece); a see-through two-sided piece whose two sides cannot overlap (a flat card), or whose order cannot show (light added to light), is drawn once, not twice. Live switches `window.EW_NO_FX_BATCH`, `window.EW_TWO_SIDES`. Beacon `gq.os` (pieces drawn once) and `gq.db` (still drawn twice).

**Verification** (cloud, Firefox WebGPU, `playtest_oneside.js`, one held frame), draws a picture before and after: thunderstorm 553 to 322, blizzard 576 to 349, blood rain 563 to 336, tesseract 611 to 329. The pictures differ by no more than two shots of the same build do. Chromium WebGPU, a running thunderstorm fight: the rain itself 209.6 single draws to 2. **Not measured on the PC.** Only the rain rows are expected to move much.

**What the card pays for** (`playtest_fill.js`, the software card's time; shares only, never FPS; Mount Shasta arena): the whole picture 1,518 ms; half size 852; without the arena's room 943 (38 % of the cost, the largest share); without the grass 1,324; without the units 1,351; without the twins 1,420; without the overlays 1,506.

**Tried and dropped: THE NEAR FIRST.** The room's recorded groups were replayed nearest first, so covered pixels would be thrown away before their lamps and fog are worked out. The picture was the same, but ten timed pairs in turn gave 1,280 ms the old way and 1,287 sorted: no gain, so it is not in the game. The software card may hide a gain a real one would show; the patch is kept in the project files, `job03-near-first/near_first_dropped.patch`, for a timed try on the PC if the rows ever point there.

## Job 03, the busy minutes (12-22)

**What PR #3034 bought, from the PC's rows 347 to 354** (5 v 5, North Pole Village, dry, cap 30, one match). The board standing still (rows 348 to 351, nobody acting): **33.3 to 33.7 FPS, middle gap 29 ms, p99 42 to 45 ms, 3 to 9 gaps over 50 ms a minute**, 102 draws, JS 21 ms, `gw` 42 ms. No like-for-like row from before it. Units acting (rows 352 to 354): 26.8, 20.2, 16.5 FPS, 109 to 167 draws, JS 25 to 40 ms, `gw` 52 to 88 ms, gaps of 500 to 1,265 ms, 26 to 31 new shader builds and as many pipelines a minute. So what is left is the action, not the standing picture.

**Named in the cloud** (`playtest_action.js`, new: the AI plays both seats, WebGPU with the passes empty, a CPU profile):
- *What blocks the view* (three-renderer.js `_occComputeBlockers`): in a spell shot up to 45 sight lines every other frame, each walking the whole board again. 3.2 of 15.7 s of the frames' JS in one run, 0.9 of about 10 in another. It was in no named part of the beacon: a share of the "13 ms nobody names".
- *Shadows compiled in the frame*: 33 pipelines in two minutes (24 of them shadow passes of new effects) made with the call that waits.
- *The CPU's thinking*: up to 97 ms in one timer on the cloud. The PC's dips hold 460 to 570 ms of timers, the slowest being the CPU's turn.

**Changes** (notes rendering-loading-perf.md "THE SHORT SIGHT LIST"): (1) the board is walked once a reading, a line asks only the pieces it can meet; (2) a fight's pipelines are made off the frame in every pass, as the walk's are; (3) ai.js forecasts a beam only in headings with an enemy near them; (4) the beacon names the fight's own steps (`fight: …` parts) and each dip's worst frame (`wj` JS, `wt` timers, `wo` outside, `wl` landings). Off: `EW_OCC_LONG_LIST`, `EW_SYNC_FIGHT_PIPES`.

**Verification** (cloud): the short list against the long one on the same reading, 1,300 real readings and 430 with a random camera in shot mode over four boards: the same pieces every time. A shot's reading 3.7 to 0.6 ms and 6.8 to 0.9 ms. Pipelines made in the frame 33 to 0. Beam headings: 24,000 random forecasts, no tile outside the short test, so the CPU's choices are the same. Firefox WebGPU pictures of a running fight: shadows stand both ways. **Not measured on the PC.**

## Job 03, the animals off the screen (12-22, later)

**The PC's rows 355 to 365** (Atlantis arena, 5 v 5, cap 30, 11 minutes, the short sight list in): 10.5 to 17 FPS, middle gap 50 to 52 ms, JS 41 to 53 ms a picture, `gw` 80 to 108 ms, 147 to 276 single draws, mask JS 4.2 to 7.4 ms, mask passes on the card 7 to 23 ms, `fight: what blocks the view` 1.7 to 3.6 ms. Another arena than rows 352 to 354, so they do not size the short sight list. The CPU's thinking (`wt`) is not the main cause: 92 ms of the worst frame.

**Named in the cloud** (`playtest_action.js` with `CENSUS=1`: every single draw by pass, owner and look, in his own room): of 125 to 200 draws a picture, 72 were 31 rigged sea animals drawn into the units' outline mask, whatever the camera saw; 0 to 5 of them were in the picture.

**Changes** (notes rendering-loading-perf.md "THE ANIMALS OFF THE SCREEN"): (1) a room animal outside the view is not drawn into the mask; (2) shield walls and start zones are one draw a look; (3) tall and wet squares fold into the merged board (plain block boards only: custom maps, the Temple, an arena whose room could not be read). Off: `EW_MASK_ALL_ANIMALS`, `EW_ZONES_APART`, `EW_TERRAIN_TALL_APART`.

**Verification** (cloud): the mask pass 75 draws to 6 to 24 in the running fight. 1,240 readings of the animals in motion: no part of one ever left the ball it is judged by (the widest reached 0.66 of it). Firefox WebGPU, the same held frame old and new: Atlantis 194 draws to 106 and 186 to 124, only the HUD's clock and spinner differ; the plain board 0 pixels apart. **Not measured on the PC.**

**Probe trap:** an arena match plays its real walked room only once the arena is surveyed (`hqArenaOf(id).ready`). Started sooner, a probe plays the plain block board (`terrainMergeStats().tiles` 144, not 0) and counts another fight. Both fill and action probes now wait.

## Job 03, the empty recordings (12-22, the fourth pass of the day)

**The PC's rows 366 to 370** (Atlantis again, 5 v 5, cap 30, the animals build; another party than rows 355 to 365): 15.1 FPS in the first minute (a 4.8 s gap in it), then 20.2, 23.9, 20.5, 21.5. Before: 10.5 to 17. Single draws 112 to 143 (were 147 to 276), JS 30 to 40 ms a picture (41 to 53), mask JS 1.4 to 2.2 ms (4.2 to 7.4), `gw` 60 to 104 ms. So the last pass bought about 5 FPS there. p99 after the first minute 128 to 179 ms: **steady 30 not met.**

**What they point to:** `gq.bn`, the recorded groups replayed, 188 to 244 a picture at 3.7 to 4.0 ms of JS, against 24 at 0.9 ms in the North Pole. Atlantis' room stands in 406 pieces, a recording each. Counted in the cloud: about half of the replays held nothing (a holder whose pieces all went into a merged mesh), and about 60 to 70 moving pieces (fish, glow cards) were refreshed wherever the camera looked, because only held-still pieces were ever tested against the view.

**Changes** (notes rendering-loading-perf.md "THE EMPTY RECORDINGS"): (1) an empty piece is not replayed; (2) a moving piece whose every part is outside the view this picture is not replayed; (3) an animal in the units' outline mask is one draw, not one a look; (4) a unit's ring asks for the ground reader once a ring, not once a step. Off: `EW_BUN_KEEP_EMPTY`, `EW_BUN_KEEP_MOVERS`, `EW_MASK_EACH_LOOK`.

**Verification** (cloud, `playtest_replays.js`, Firefox WebGPU, the same held frame, three camera angles): replays 218 to 74, 160 to 43 and 163 to 46; draws 115 to 110 and 103 to 96. The old and new pictures differ by no more than two new ones do (the HUD's clock and spinner). Of the moving pieces skipped, about 13,000 corners were asked a picture as posed, while the camera turned: none in the view. **The time it saves is small:** in a running cloud fight, the two ways turn about every 8 pictures, a picture's JS went from 23.0 to 21.6 ms and from 25.6 to 24.9 ms (two runs, about 1 ms, close to the noise). An empty replay was cheap; what is left in the replays (about 2.6 ms) is pieces really in view. **Not measured on the PC.**

## Job 03, the tree follows the ground (12-22, the drops during spells)

**The PC's rows 389 to 392** (Atlantis, 5 v 5, the empty recordings build): 20.8, 22.6, 27.7, 16.6 FPS, middle gap 31 to 36 ms (rows 371 to 388, the build before: 6 to 19 FPS, 36 to 62 ms; another party, so rough). Replays 45 to 81 a picture (were 116 to 217). What is left of the feel is stretches at 1 to 2 FPS during action shots, and one part owns the worst of them: `fight: what blocks the view`, 5.2 of 6.2 s of JS over 8 pictures (about 650 ms each) in row 392, 1.8 of 2.8 s in row 391, 35 of 65 s in rows 376 to 377.

**Cause** (repeated in the cloud with both of his parties): a spell that dents the ground rewrites the floor's and the water's points. Each had a fast index for sight lines (the BVH); it was thrown away and not allowed back for 0.5 to 8 s, so a shot's up to 45 sight lines each read all 30,000 triangles of both.

**Change** (`_bvhRefit`, `_bvhBuild`; notes "THE TREE FOLLOWS THE GROUND"): moved points = the index is measured again in place (about 2 ms); triangles cut out = a new index at once (about 15 ms, the price of two slow sight lines). Off: `EW_BVH_NO_REFIT`.

**Verification** (cloud, his party of rows 371 to 387, a 200 s fight each way): that part 27.2 s to 3.4 s in all, its worst picture 808 ms to 79 ms, all of the frame's JS 58.9 s to 33.3 s, pictures over 1 s: 12 or more to 1 (two fights, not the same moves). The kept index and a fresh one gave the same hits on 4,000 of 4,000 rays; in two fights 1,651 sight lines matched the slow way. **Not measured on the PC.**

## Job 03, the marks in one piece (12-22, evening)

**The PC's rows 393 to 398** (Atlantis, 5 v 5, still the empty recordings build): 12 to 21 FPS, p99 147 to 1048 ms, `gq.dc` 152 to 275, classic draws 12 to 19 ms, name plates 2.8 to 10.8 ms. No row yet of the tree follows the ground.

**Counted, not guessed** (`CENSUS=1 playtest_action.js`, his map and both parties): the bodies were not the largest. In the last ten seconds 82 of the scene's 176 draws were ZONE marks, five pieces for each square of a delayed blast. The same run's list of long pictures showed a second thing: 300 to 700 ms each time a spell dents the ground.

**Change 1, the marks in one piece** (off: `EW_MARKS_APART`): a zone's pieces, and the lit squares of a move or an aim, that share a look are one draw each. A lit square was also drawn twice a layer. **Change 2, the dent in plain numbers** (off: `EW_DENT_SLOW`): the floor's normals and bounds, measured again at each dent, are summed on the raw numbers. Notes: "THE MARKS IN ONE PIECE", "THE DENT IN PLAIN NUMBERS".

**Verification** (cloud, `playtest_marks.js`, one held clock, old way and new way of the same frame). Training Room, Firefox WebGPU: zones 312 to 121 draws, move 146 to 110, aim 240 to 115, glow 131 to 107, ring 139 to 106. Mount Shasta's slopes, Chromium WebGPU: zones 506 to 119, move 170 to 110, aim 364 to 119, glow 110 to 107. The old and new pictures differ about as much as two new ones do (clock, spinner, dust). His Atlantis fight, last ten seconds: scene draws 176 to 115, zone pieces gone from the list (two fights, not the same moves). The dent: 29,241 points give the same numbers to the bit, about 12 ms to 2 ms; the ground's rebuild in a profiled Atlantis fight 2.2 s (150 s) to 0.9 s (120 s, on a busier machine). The first dent of a fight still costs more (the paint on the floor is cut then, about 180 ms in the cloud). **Not measured on the PC.**

## Job 03, the badge, not the plate (12-22, night)

**The PC's rows.** 399 to 411 (Fairy Forest Glade, `refit-01`): 23.6 FPS on average, 264 gaps over 50 ms a minute, 35 over 100, JS 30.4 ms, 128 draws. 412 to 423 (Atlantis, `marks-03`, 5 v 5): 15.5 to 21.8 FPS, 18.1 on average, 457 gaps over 50 ms a minute, 50 over 100, JS 38.7 ms; `gq.dc` 83 to 121 (152 to 275 in rows 393 to 398, 12 to 21 FPS); classic draws 8.6 ms, **name plates 6.4 (3.2 to 9.2)**, what blocks the view 3.7, matrix walk 3.0, bundle replays 2.4, rings and fog 2.1; `gw` 64 to 95. The 650 ms sight line stalls are gone from the dips' tops. The first minute had a 7.2 s freeze.

**The change** (off: `EW_PLATE_WHOLE`): a badge that glows for ever (zodiac sign, sky event, FLOW STATE, "strong") made its whole plate be painted and sent ten times a second. Each step of the glow is now drawn once and reused, and only the badge's corner is sent; a plate off the screen waits with its animation. Notes: "THE BADGE, NOT THE PLATE".

**Verification** (cloud): plate for plate in Firefox and Chromium, the kept pieces against a whole drawing of the same moment: at most 3 of 255 apart in Firefox. On a standing Atlantis board in Firefox, zodiac badges glowing: about 190 repaints took 1,130 ms the old way (198, ten seconds) and 47 ms the new way (186). In a running AI fight the steps were seldom met again at first, for two reasons, both fixed: the kept steps were dropped at each HP change, and `<body data-cycle>` (written every second, same value) plus four camera classes made every plate be read again. **Not measured on the PC**, and that these badges are what repainted his plates is an inference from the rate of texture sends.

## Job 03, the looks behind the card (12-23)

**The PC's rows.** 424 to 429 (`badge-01`, Atlantis, 5 v 5, the arena of 412 to 423): 14.5, 25.3, 24.3, 23.4, 27.5, 24.4 FPS; 23 on average against 18.1, about 25 without the first row. Gaps over 50 ms about 230 a minute (457 before); JS 26 ms a picture (38.7); name plates 0.5 to 3.4 ms (3.2 to 9.2); classic draws 3.8 to 6.7; what blocks the view 1.5 to 2.2; matrix walk about 2; `gw` 45 to 57; `gq.dc` 74 to 97. Every part was about a third cheaper, so not all of it is the name plates. The two freezes of about 3 s in row 424 were most likely the loading card: the meter counted it as play.

**The change.** (1) A match's loading card is `load` in the meter; a battle row whose window holds one also carries `old`, the numbers by the old rule. (2) The looks this browser met in earlier fights are built behind the card (off: `EW_NO_CARD_WARM`). (3) A fault that made many saved looks with a picture miss after a reload. Notes: "THE LOOKS BEHIND THE CARD".

**Verification** (cloud Firefox, his party, second visit): looks built in the first minute of play 67 -> 29, known ones built again 25 -> 0, pipelines 73 -> 34; the card no longer when run alone (about 24 s). The meter's clock check passes; a match's first row read 5.7 FPS of play, 22 s of load, `old` 5.0. **Not measured on the PC.**

## Job 03, the speed check (12-23)

**The PC's rows.** 430 to 443 (`ready-01`, Atlantis, 5 v 5, other units than 424 to 429). The start: 43 s of card, then no gap over 304 ms in settled play and 537 in the first 6 s; the freezes of 3 s were the card. Standing in round 1 (431 to 433): 35.6 to 37.2 FPS, p99 35 to 47. The action (435 to 441): 15.2 to 21.7, 19.6 on average, about 380 gaps over 50 ms and 52 over 100 a minute, JS 33 to 45 ms. **Standing in round 3 (442, 443): 19.2 FPS, JS 37.8**, almost every part 1.6 to 2 times dearer than in round 1.

**The change.** `spd` in the beacon: a fixed sum timed every 5 s, so a row says whether the machine or the game was slower. No drift in the cloud through round 5. The 18 to 23 FPS of the badge pass is therefore not a clean comparison. Notes: "THE SPEED CHECK".

## Job 03, the audit + batch 1 (12-23)

**The audit.** mondo 12-23: "do an audit ... list everything that possibly could be making the fps bad" and "research video games and three js too". The doc: https://claude.ai/artifact/4XypSuWDH86meKbVZdJZAj (20 costs, card side and code side, with sources). His rows 430-444: the card's scene pass 20-78 ms in the action (beacon `gp`), so the card is the bigger wall; JS 33-45 ms. Cloud census of his Atlantis party: 1.74 M skinned indices a picture in the scene pass (the twins are 2/3), 0.64 M in the mask pass.

**Batch 1 (this PR).** (1) THE CARD'S NAME AT LOAD: the beacon's 1 px WebGL context that names the card is opened 6 s after load and let go at once (it froze a fight 1.4 s on first send). (2) THE PORTRAIT'S SHADERS UNCHECKED: the unit card portrait's own WebGLRenderer no longer reads back every shader's log (a 1.78 s compile freeze); `window.EW_CV_CHECK_SHADERS` = the old way. (3) THE PORTRAIT AT THE BOARD'S PACE: it draws at most once a board picture. (4) THE SMALL PIECES GET TREES TOO: `BVH_MIN_TRIS` 256 -> 32, so the sight lines' 144-triangle pieces are walked by a tree (`window.EW_BVH_MIN_TRIS`). Cloud rerun: sight rays about 10x cheaper each (25,301 in 757 ms against 13,383 in 3,903), the portrait 2,320 -> 430 ms, worst frame 1,782 -> 137 ms, no freeze over 1 s. Not measured on his PC; no playtest asked (batch 2 first).

**Batch 2, first part: WHAT THE CARD PAYS FOR.** A GPU call count of his fight in the cloud (every WebGPU call wrapped): 16 render passes, about 91 indexed + 18 plain draws, 135 bind groups, 321 vertex buffers a picture. Skinning is NOT the card's cost: 1.7 M skinned vertices a picture is well under 1 ms of an RX 470's shader time, so "skin once" (three's `computeSkinning`) was taken off the plan's top. What the scene pass's 20-78 ms is spent on is still not known, so each timed frame (one every 2 s) now files what that picture held (`gx`: scene / mask / rest ms beside the units' screen share, draws, see-through draws, camera distance, lit point slots). His next normal match gives a few hundred of them; read `gx` in rows after id 444 and fit the scene ms against each. Firefox presents WebGPU without a read-back only for a `bgra8unorm` canvas (three's default there) and only when WebRender runs on the card; a failure writes "WebGPU: disabling SharedTexture swapchain" in about:support's log. Asked him (card) whether fights may drop toward 75 % resolution in heavy moments (dynamic resolution); half size was +10 FPS on his PC (rows 314-318).

**Batch 2b: THE DYNAMIC RESOLUTION** (mondo picked "Yes, fights only" on the card, 12-23). In a fight only, the 3D picture steps 100 % -> 87.5 % -> 75 % of his own Render Scale while the card falls behind (the queue's answer over 40 ms for 2 s and pictures slower than the target), back up after 6 s under 24 ms; steps 4 s apart, no step up within 10 s of a step down; put back at once out of a fight. HUD is DOM, stays sharp. Off: `localStorage ew_dynres = '0'`, `?dynres=0`. Beacon `dr` = [scale, downs, ups, s below 100 %]. Cloud: steps to 75 % in a heavy fight (the cloud's card is slow), the picture draws whole (proof /mnt/project-files/perf-job03/dynres-fight-75pct.png). Not measured on his PC: read `dr` beside `fps` in rows after id 444.

**His match on the dynamic resolution build (rows 445-455, Atlantis, 12-23):** 21-27 FPS (15-21 before in the action), JS 25-36 ms, the resolution sat at 75 % yet the card's lag only went 60 -> 55 ms. `gx`: the card's 35-45 ms a timed picture lands on ONE pass and does not move with the units' screen share, draws or see-through draws. His about:support: WebRender Layer Compositor (hardware), WebGPU on D3D12, no swap-chain failure: no read-back (the guess was wrong).

**Batch 2c: THE CARD'S OWN CLOCK.** His adapter offers `timestamp-query` (three asks for every feature), Firefox 162 in the cloud writes and reads them cleanly. The timed frame's render passes get begin / end stamps (`_gtArm` / `_gtEnd`), beacon `gt` = [frames, [pass, card ms a frame, passes a frame] ...], `gt0` = the frame's span on the card. Off for good after any GPU error in a stamped frame or a lost device right after one (`gtOff` says why); `?gputs=0` / localStorage `ew_gputs = '0'`. Cloud Firefox (lavapipe, not his card): post passes 13 ms, SMAA 6, scene 3.6, mask 1.1, shadow 2.8 a frame. NEXT: read `gt` in his rows after 455, cut what it names.

**His card's own clock (rows 462-473, Atlantis, 75 %):** the card works only about 7 ms a picture (scene 5.0-5.6, post 0.7, canvas 0.3, masks 0.1), while the picture's passes are spread over 26-35 ms (`gt0`): the card waits for the page. The wall is the main thread (game JS 24-30 ms + the browser's own handing over), NOT the card. Dynamic resolution therefore bought nothing and is now OFF by default (`ew_dynres = '1'` turns it on). NEXT: cut the JS per picture to about 20 ms (three's per-draw path ~14 ms: fewer draws, the mask pass's 25 draws first).

**Batch 3 (12-23, after the card clock: the wall is the page's own code).** His rows 474-478 (same build, Atlantis): card 7 ms, JS 28-34 ms, 20-25 FPS. A cloud CPU profile of his party's fight (Chromium WebGPU, same arena) lists the frame's code piece by piece; three cuts with the same picture: (1) THE MASK'S ONE BODY: the outline mask draws a body's skinned pieces through THE ONE TWIN's joined geometry, one draw a body (`window.EW_MASK_EACH_PIECE` = the old way); held frame, cloud Firefox, pictures within the noise floor (A vs B 586-1450 px, A vs C 650-1575). Smaller than hoped: most creator pieces carry shape keys and keep their own draw. (2) The beacon's own unit measure (batch 2's `gx`) skinned every vertex of every new body once (20-40 ms hitch each, 0.3 s in a cloud minute): gone. (3) THE STILL ROOTS STAY MEASURED: the view-blocker fade no longer re-measures fight-room pieces the freeze says cannot have moved (cloud: 9,184 measures skipped, 4,256 made; `window.EW_OCC_REMEASURE_STILL` = old way). Expected on his PC: about 1-2 ms a picture, not yet the steady 30; no match asked for this batch alone.

**Batch 3b (12-23).** The mask's one body also takes the unit pass (rigid pieces riding a body: the Snowman's 23, the Sedan's panels, the Brain's eye and lids), one hull a mask layer. Cloud Firefox, held frame, a party of Snowman / Sedan / Brain / Music Producer: mask draws 14.4 -> 9.6 a picture, all draws 250 -> 244, pictures within the noise floor.

**Batch 4 (12-23): the CPU's turn in pieces.** His profile showed the CPU thinking in one task of 75-230 ms a step (the look, the side's plan once a round, the spell and move scorers, then the act), a held picture every CPU step. ai.js `aiTakeTurn` is now a list of 26 steps in the order they always ran, run about 10 ms at a time, each go right after a picture is handed in (three-renderer.js `ThreeRenderer.afterPicture`, fallback timer 150 ms); battle.js waits 120 ms before a CPU step instead of 200 so the pace stays the same. No picture lately (hidden tab, labs, turbo sim) = one go as before; `window.EW_AI_ONE_PIECE = true` = the old way. Proof (cloud Firefox, his party, Atlantis, AI vs AI, `window.EW_AI_PIECE_CHECK` re-ranks in one go on the board as it stands and compares the top six): top picks identical in every check (28/28, 28/28, 28/28, 41/41, 28/28); small score wobbles further down appear just as often in the old way (43 checks, 3 wobbles, the AI's own caches). Longest held picture from the think: 201 ms one go -> 62 ms in pieces; the act itself (up to ~60 ms) is still one go. Beacon `ai` = [CPU steps, split, goes, longest go, longest think, mean think, mean wait].

**Batch 5 (12-23): the copy stays built.** A fresh cloud profile of his fight showed the Skinwalker's double (any copy: Shed Skin, Mimicry, Stuffed Double, Cloning Machine) thrown away and built again, rig, twins and all, on every change of the deployables' serial, which folds in the caster's HP, MP, AP and statuses (so every spent AP), plus a 21,000-point bounds read bone by bone on the next lens read. three-renderer.js `rebuildDeployables` now keeps a copy whose body would come out the same (`_decoyBodyKey`) and only makes its plate again (`_decoyPlateOn`). Cloud, 60 s with a double on the board: old way 11-12 full rebuilds and 18 skinned bounds reads, now 0 rebuilds and 3. Old way `window.EW_DECOY_REBUILD = true`.

**Batch 6 (12-23): the body's one draw.** The census of his fight: 96 scene draws a picture, the Snowman alone 23 (a draw a rigid piece), the Floating Brain 5. Each piece wears its own copy of the unit's material, kept alike. three-renderer.js now draws a unit's rigid pieces that share a look (same material kind, picture and vertex lists, equal in every setting this pass) as one skinned mesh whose bones are the pieces (`_bjMake`, `_bjLay`, `_bjTake` in the `_projectObject` wrapper; mask passes keep THE MASK'S ONE BODY). Checked every pass, piece by piece (shown, opaque, same settings, same layers / order / shadow flags, even size; mirrored pieces laid turned). Cloud Firefox, held frame, Snowman / Brain / Sedan / Music Producer: all draws 147.6 -> 102 a picture; pictures within the noise floor (A vs B 624-1501 px, A vs C 802-1314). 90 s AI fight: no errors. Off: `window.EW_BODY_EACH_PIECE = true`.

**Batch 7 (12-24): the mid-fight hitches, THE PIPELINE BOOK.** His new PC (rows 479-493): 38-54 FPS, steady 30 met, and 20-30 pictures a
minute over 50 ms, worst 0.3-0.6 s. The long ones follow the count of new GPU pipelines (24 = 4.4 s held): Firefox compiles a shader on
the line that takes the pictures. Done the way shipped games do it (a list of every finished pipeline, made on the loading screens):
three-renderer.js names each shader, layout and pipeline by its content, hands the same one over when it is asked for again, keeps the
list in the browser, and makes them under the title, behind the walk's card and behind the match's card, never in play. Cloud Firefox,
the same match twice: pipelines made in play 54 → 1 (58 before on a second visit). Really drawn: 14 → 2, no GPU errors. A first visit
gets a list gathered by `bake-pipe-book.js` over every unit, spell and map (`Assets/data/pipe_book.json` on R2). NOT measured on his PC yet: read
beacon `bk` (6th number = made in play) and the dips' `pp`. Still open: his 80-230 ms gaps with no pipeline; the dips' new `hb` says
whether the page's thread or the browser's graphics side held them. Notes: rendering-loading-perf.md "THE PIPELINE BOOK".
*The list is up:* 717 pipelines over every unit and 22 maps; a first visit in cloud Firefox made 9 in play (58 without it). The small gaps
are likely Firefox's garbage collection over 4.3 M live objects (a quarter = every room's data); read `hb` in his next rows before cutting
that. Found by the gathering and fixed: a dash aimed at a body off the board looped until the tab died (map.js `getLinePoints`).

**Batch 8 (12-24, later): ONLY WHERE THE GROUND MOVED.** His Atlantis match on the pipeline book (rows 519-536, 19:32-19:50Z, 12 rounds): 42-54 FPS,
steady 30 met; new pipelines in play 7-31 a match against 62-141 the session before, so the book works on his PC. What was left: 14-46 pictures
a minute over 50 ms, worst 93-295. A dozen of the worst named one place: a spell denting the ground ('fight: units + turns' 47-134 ms + 'what
blocks the view' 15-62). three-renderer.js now lays only the squares that changed (floor, paint, normals, liquid sheets), makes the first
dent's work behind the match's card, and keeps the sight lines' trees. battle.js no longer colours the whole combat log again at every
unit's turn. The room's animals are measured one in 100 ms, not all in one picture. Cloud (WebGPU, his party, Atlantis, AI against AI, 300 s
before / 240 s after; two matches never play the same): ground rebuild 648 -> 165 ms, longest 330 -> 36; log 761 -> 357 ms, longest 96 -> 15.
Proof: 83 old-beside-new checks, 0 differences. NOT measured on his PC yet. The dips now carry `wd` (what the worst picture alone sent to the card)
and `wn` (the pipelines made in it by name): READ THEM for the 160-270 ms gaps where the page's thread was free (`hb` 17-50), the biggest class
left. Notes: rendering-loading-perf.md "ONLY WHERE THE GROUND MOVED".

**Batch 9 (12-24, 21:00Z): THE SUREST FIRST.** His next two Atlantis matches (rows 537-574): 42-55 FPS, and 72-93 effects built in play again. The
book knew them. His card WANTS 447-464 pipelines, a pipeline costs his PC ~150 ms, and the card's 20 s made 129-133. What it made first was
wrong: everything ever met on Atlantis counted as Atlantis' own, other parties' looks included. (The one visit whose title stood long enough
to make 820 had 31.) three-renderer.js now gives each one its odds and makes them in that order, and keeps what the browser saw apart from
the shipped list. Replayed on three recorded matches (cloud, three parties, the other two matches in the browser's memory, 129 made):
58, 52 and 78 needed effects not ready before, 27, 26 and 49 after. Of the 5 gaps over 200 ms in rows 556-563, 4 had a new pipeline in the
worst picture or beside it; the smaller ones held outside our code (93-166 ms) mostly had none: still open. NOT measured on his PC. READ `bk`: [6th] = built in play, [8th] = [wanted, made, ms].
Notes: rendering-loading-perf.md "THE SUREST FIRST". Next: the shipped list gathered again with every map and every caster on each row (`s`).

**Batch 10 (12-24, 22:00Z): WHAT LEFT THE SCENE LEAVES THE LIST.** The end of the same match (rows 564-580) named the freezes with no work in them:
141 ms at 8 minutes, 218-257 at 17, 424-442 at 21 (103-354 in the ten minutes after), 55 FPS at the start and 40-49 from minute 21 on. three r186 keeps a draw record for every object ever drawn, for good, unless
it is disposed; effects are only taken out of the scene. three-renderer.js now lets go of a fight's records whose object left the scene 20 s ago, a few
a frame. Cloud, one page, off then on: records of things in no scene 184 -> 1, 5.0 MB back. NOT measured on his PC. READ `ro` = [records, let go, laps,
slots in use] over a long match: it should stay level, and the silent gaps should stop growing. Notes: "WHAT LEFT THE SCENE LEAVES THE LIST".

**Batch 11 (12-25): WHOSE BODY.** The looks still made in play were mostly drawn on one unit's own body but filed under whoever stood there. The pipeline
list now carries the owner (`.b`), all 219 units recorded again with it. Replay of three recorded matches: 97 of 191 looks missed -> 31. NOT measured on his PC:
read `bk`. Next in his rows (556-566): 'fight: name plates' 5-9 ms a picture in busy moments (`_pmPaint`, ~3 ms a plate; a time budget instead of
a plate count is the idea). Notes: "WHOSE BODY".

## Job 03, his rows of 25 to 28 December (read at the start of job 04)

D1 rows 589 to 890. Fights 40 to 57 FPS, over 30 in every minute really played. `ro` level over 32 minutes and the silent gaps no longer grow with the match: batches 9
and 10 held. Pipelines made in play: Giza 10, Stonehenge 24 in 32 minutes (was 72 to 93). **Still open, a small job 03 follow-up:** the new PvP maps
make 65 to 79 in play (Western Town, Looking-Glass, North Pole). **Followed up 29 Dec:** the list already knows 97 % of what a new map uses; a quick start left no time to make them. They are now made on still menu pages too
(notes "THE STILL PAGE"; read `bk`, 6th and 10th). A few 100 to 480 ms pauses a minute remain.

## Job 04 record

- **Job 04, done. Next: job 05 (finish one PvP match), on mondo's go.**
- **Start** main `4a0e139`. **Result** the PR "Protect the turn", page token `?v=20261229-turn-01-cors`.
- **Change.** (1) `battle.js finishComputerActionAfter` + `ai.js`: once the CPU's action is under way its 3 s decision timer is replaced by a recovery 4 s past the action's own length; finish and
  recovery share a ticket, so an action ends once. (2) `battle.js _afterStep`: the blow or cast after a walk or jump waits for the walk itself (was a fixed 450 ms; three squares take 675) and does not come
  if the step killed the unit or passed the turn. (3) `online.js _runRemoteOrder` / `_remoteBusyNow`: the host remembers the guest unit's order until its AP is paid and refuses another (relay `act-refused`);
  END TURN waits for it; an order from a unit whose turn it is not is refused; `state._remoteBusyId` keeps the guest's menu shut meanwhile. AI weights, Press rules and Simul untouched.
  **Undo** by reverting the PR, or live: `EW_AI_OLD_GUARD = true` (1), `EW_NET_OLD_ORDERS = true` on the host (3).
- **Before and after** (cloud, probe `playtest_turn.js cpu | walk | online`): CPU turns cut by the timer in 100 s 11 -> 0, a refunded action lost 1 of 8 -> 0 of 6; a CPU stuck on purpose while thinking or
  in its action still goes on. Two attacks sent 150 ms apart by the guest: two blows for one payment -> one blow, one refusal, nothing spent. A counter: one hit, one riposte, AP 0. A dodge, a kill, a walker killed on the way: right.
  Both browsers agreed on HP, AP, round and result state at the end of every case.
- **Pending.** The walk fix is proven by the numbers and the code only: the cloud page is too slow to show the 225 ms overlap. No match between two real players yet. His rows: beacon `ai` now ends with [CPU turns cut, actions recovered]; both should be 0.

### Prompt for job 05

> Work on **job 05 only** in `docs/plans/implementation/README.md` (finish one PvP match). First `git fetch origin main && git merge origin/main`; read the job 04 record and `docs/notes/champions-combat.md` "PROTECT THE TURN". Read the newest D1
> `perf_beacons` rows and say whether the last two numbers of `ai` are 0. Then follow one matchup from selection to rematch with two browsers (`playtest_turn.js online` boots a pair): opposite camera settings, partial fog, one interruption.
> Prioritize lost commands, repeated events and leaked information. Record frame gaps apart from command latency. Do not start job 06.

## Job 05 record

- **Job 05, done. Next: job 06 (tactical camera), on mondo's go.**
- **Start** main `7443def`. **Result** the PR "Finish one PvP match", page token `?v=20261229-match-02-cors`. Notes: `docs/notes/champions-combat.md` "FINISH ONE PVP MATCH".
- **His rows.** The newest `perf_beacons` row (895, 28 Dec 23:56 UTC) is still on a build from before job 04, so it has no [CPU turns cut, actions recovered] pair yet: not readable, neither good nor bad. No row on record is from an online
  match (`battle host` / `battle guest`).
- **The route** (cloud, `playtest_match.js`, two pages, real buttons): squad desk, room code, both READY, 5 v 5 on a 13 x 13 board, fog on, action camera on for the host and off for the guest, one dropped connection, result screens, rematch, a draw, rematch.
- **Orders and beats.** Before the fixes, two matches: 104 guest orders, none lost without an answer (2 refused while an order was still being paid, 1 too late for its turn), 1,901 effects, the seats never apart in 789 looks. After the fixes, with the host's
  effects numbered: 50 of 50 orders arrived over two Arena matches, 386 effects, none twice, none missing. The lost connection was back in 4 to 7 s with both seats in agreement. Rematch after a win and after a draw: yes, yes (before: yes, no).
- **Picture gaps (apart from the above).** Cloud only, about 5 pictures a second for two games in one machine: middle gap 150 to 283 ms, worst 5 to 9 s. They say nothing about the PC. Order times in the cloud carry the same slowness:
  to the host 151 to 197 ms (middle), the answer on the guest's screen 0.8 to 1.1 s (middle). On the PC the order time has never been measured with a second person.
- **Found and fixed.** (1) A draw (winner 0) never closed the match on the server: both rematch votes were dropped and leaving counted as a forfeit. (2) In Clash and Gauntlet one blow taking the last unit of both sides left the match standing
  still for good; it is a draw now. (3) The guest's data held the square of every Key nobody had found. (4) The host's zoom and camera drag replaced the guest's own at every update. (5) A forfeit crossing the last blow turned a win into a loss.
  (6) The lamp guard could reload the page in the middle of a room. **Undo:** revert the PR.
- **Demo readiness.** Ready for an invited test between two people who can report back. Not ready for strangers until one such match has been finished on real connections and its two rows (`battle host`, `battle guest`) read.
- **Pending.** That match. The unit positions, words and beats the guest gets were scanned for squares of unseen enemies; what is left is on purpose (ground everyone sees change, and where a blow on a seen unit came from).

### Prompt for job 06

> Work on **job 06 only** in `docs/plans/implementation/README.md` (tactical camera). First `git fetch origin main && git merge origin/main`; read the job 05 record, `docs/notes/champions-combat.md` "FINISH ONE PVP MATCH" and the battle camera audit
> in the reference map. Read the newest D1 `perf_beacons` rows (the last two numbers of `ai` should be 0; are there `battle host` / `battle guest` rows yet?). Then give each viewer ONE owner of the final view. Prove orbit, preview, cancel, recenter
> and round handoff on one turn before moving other paths over: cancel restores the chosen view, manual input wins, and menu changes, reactions and end-of-round events cannot start a second unwanted move. Camera design changes need mondo's OK
> on a plan first; keep his saved zoom and options. Check both seats with `playtest_match.js` (each seat keeps its own camera). Do not start job 07.

## Job 06 record

- **Job 06, done. Next: job 07 (one attack from start to finish), on mondo's go.** mondo OK'd the plan and its pictures before anything was built ("Build it as planned", 29 Dec): https://claude.ai/artifact/S9JsCwzYxFQmKFBXgcSkbP
- **Start** main `fdc43e7`. **Result** the PR "The tactical camera: one owner for the view", page token `?v=20261229-view-02-cors`. Notes: `docs/notes/champions-combat.md` "THE VIEW OWNER".
- **His rows.** The newest `perf_beacons` row is still 895 (28 Dec 23:56 UTC), from before job 04: the last two numbers of `ai` stay unread, and there is no `battle host` / `battle guest` row.
- **Before and after** (cloud, the real game, 1920 x 980, `playtest_viewowner.js`, Area 51; Stonehenge the same after):

| What | Before | After |
| --- | --- | --- |
| Picking a target turns the field | 39° to 111° | 0°; 15° to 30° only where a stone or a body hides one of the two |
| Stepping between two opposite targets | flips 180° | 0° |
| Back / Escape out of a pick, Move or a ground spell | 1.0 to 1.4 squares off | the exact view (0 squares, 0°, x1.00) |
| Next turn after a zoom out | x4 to x5 closer | his zoom stays |
| A preview while the hand holds the camera | moved the camera | no move |
| Looking through the target list | turned the unit (matters for back hits) | the unit stays |
| Round end | 9 moves | 0 at a wide zoom; 6 at a close zoom with three groups far apart |

- **Both seats** (`playtest_match.js`, one whole match, 6 rounds, fog, opposite camera settings): host set zoom 0.45 and heading 85°, guest 1.6 and -25°; both still held theirs at the end. 0 automatic moves under a hand on either
  seat, 0 round-end beats sent twice, 0 orders lost, 0 of 458 state checks apart, no page errors.
- **Seen on the way, not job 06:** a guest's snapshot still carries `units[]._aiRecentTiles`, squares an unseen enemy lately stood on (59 packets in that match). No screen shows it; it belongs with the next anti-cheat pass.
- **Undo:** live with `EW_NO_VIEW_OWNER = true` in the console, or revert the PR.
- **Left as it was, on purpose.** The action camera and every spell shot (job 07). A glide to a unit at a turn start or after an action still finishes under a wheel or an orbit (stopping it left the camera halfway, mondo 9 Nov).

### Prompt for job 07

> Work on **job 07 only** in `docs/plans/implementation/README.md` (one attack from start to finish). First `git fetch origin main && git merge origin/main`; read the job 06 record, `docs/notes/champions-combat.md` "THE VIEW OWNER" and the camera,
> animation, VFX, audio and combat feel audits in the reference map. Read the newest D1 `perf_beacons` rows. Then take ONE attack, Ki Wave on a slope against a wall, and drive its camera, animation, VFX, damage text and sound from the action's
> own identity and resolved hit times; add Double Pump for multiple hits. Accept: one path, one visible impact per hit, one return to the player's own view; no duplicate guest sounds, hidden targets, early numbers or stale callbacks; check
> accelerated playback, skip, death and interruption. Shot and VFX design changes need mondo's OK on a plan with a mock-up first. Do not start job 08.

## Job 07 record

- **Job 07, done. Next: job 08 (expand selectively), on mondo's go.** Timing, duplicates and one wrong path were fixed; no shot was redesigned.
- **Start** main `2d9103d`. **Result** the PR "One attack from start to finish", page token `?v=20261229-attack-01-cors`. Notes: `docs/notes/champions-combat.md` "ONE ATTACK, START TO FINISH".
- **His rows.** Nothing newer than row 895 (28 Dec 23:56 UTC). Still no `battle host` / `battle guest` row.
- **Before and after** (cloud, the real game, `playtest_attack.js`, Area 51: the caster one level above the victim, a wall 3 squares out, a second foe behind it; ms from the order):

| What | Before | After |
| --- | --- | --- |
| Ki Wave, beams drawn | 2 (one 5 squares long, level, through the wall and over the victim's head; one 3.35 squares on the slope) | 1, 3.35 squares, on the slope, ends at the wall |
| The beam that meets the body starts | 1485, after the damage at 1466 | 1397, at the body when the damage lands at 1466; the number at 1616 |
| Double Pump, flinches for two hits | 1 | 2 (each about 40 ms after its damage) |
| Menu clicks inside a hit | 1 | 0 |
| The second player's own cast | a hit sound and a cast pose at the order, then the real ones | the button's sound, then each sound and the cast once |
| The second player's screen, HP after the flinch | about 0.8 s after the number, often no flinch | with the flinch, before the number (within about 0.1 s) |
| Freeze Breath, Entropic Beam | the gold Ki Wave on top; a second level beam | their own single beam |

- **Both seats** (two browsers in one online match, WebGPU, each seat casting both attacks): the same beam on the same two ends on both screens, one sound a blow, the flinch and HP on the second player's screen within 0.1 s of each other. The first run
  found the recoil and HP waiting for the next board update; the hit now sends its own beat and the board. The cloud draws the two games at a few frames a second, so in one of four casts the guest's two flinches fell into one frame.
- **Interruption** (same probe): four times the speed, both hits still flinch and count; a target killed between two hits takes no third number; a last hit that kills hands over to the death; leaving the match drops the rest of the cast.
- **Undo:** live in the console with `EW_NO_ONE_BEAM`, `EW_NO_HIT_SEQ` or `EW_NET_OLD_SFX` = true, or revert the PR.
- **Left as it was, on purpose.** The pause between the blow and its number (the hit freeze, 90 to 170 ms). The action camera's shots. Fractal Stitch still draws its needle line and its zigzag together (they follow the same bodies). A line cast on your
  own turn frames an unseen enemy it is about to hit about half a second before the hit shows it.

### Prompt for job 08

> Work on **job 08 only** in `docs/plans/implementation/README.md` (expand selectively). First `git fetch origin main && git merge origin/main`; read the job 07 record and `docs/notes/champions-combat.md` "ONE ATTACK, START TO FINISH". Read the newest D1
> `perf_beacons` rows and review slow frames before expanding. Carry the proven pattern (one path, one flinch a hit, the light at the body when the damage lands, one sound a blow) into Dragon Slash, Crusader's Charge and the other line, dash and
> multi-hit spells in batches; time each with `playtest_attack.js` (any spell id is a case, `SEATS=2` for the guest). Fix the SFX mute on its own. Then verify the combos in batches. Keep the host's result, each player's own sight, camera options, every
> spell's own look and the resource limits. Shot and VFX design changes need mondo's OK on a plan with a mock-up first. Do not start job 09.

## Job 08 record

- **Job 08, done. Next: job 09 (Orientation), on mondo's go.** Timing, one doubled look, one skipped combo look and the SFX mute; no look or shot was redesigned.
- **Start** main `3597df2`. **Result** the PR "Expand selectively: every blow on its damage", page token `?v=20261229-strike-01-cors`. Notes: `docs/notes/spells-vfx.md` "THE STRIKE ON THE HIT", `docs/notes/ui-menus-audio.md` "THE SFX MUTE".
- **His rows.** Nothing newer than row 895 (28 Dec 23:56 UTC, 54.5 FPS on Area 51 against the CPU). No `battle host` / `battle guest` row yet.
- **The search.** `playtest_attack.js` (`CLOCK=1`) fired every mapped hit look alone (774 single-target, 513 area, 17 falling) and listed when each strikes. 43 struck 120 ms or more after their damage; the ones with their own bolt already land by it.
- **Before and after** (cloud, the real game, Area 51; ms from the order):

| What | Before | After |
| --- | --- | --- |
| Dragon Slash, the heavy cut | 2892, its damage at 2055, its number at 2261 | 2131, its damage at 2133, its number at 2366 |
| Brave Charge, the last cut | 1616, its damage at 996 | 995, its damage at 997 |
| Every cast spell of the 30: blow to damage | up to 1080 late | within about 60 |
| Thousand Cuts, the first hit | its look drawn twice | once; 6 hits, 6 flinches |
| Eightfold Lash | (already right) | 4 hits, 4 flinches, 4 numbers |
| The 21 combos | already on the hit | within 10 of the damage; Hybrid Assault's five hits each flinch |
| SFX at 0 % | Fireball, the burn, the AP tick still played | silent; a sound already playing goes silent at once |

- **Interruption** (same probe): four times the speed, a kill, a death during the cast. The blow, the damage and the number keep their order each time, and a kill hands over to the death.
- **Both seats** (two browsers in one online match, WebGPU, each seat casting): Dragon Slash's and Brave Charge's blows fall on both screens before the number, one swing and one hit sound each, one flinch each. The cloud draws two games at a few frames a second, so the guest's times lag the host's by up to 0.4 s there.
- **Undo:** live in the console with `EW_NO_STRIKE_LEAD` or `EW_OLD_SFX_LEVEL` = true, or revert the PR.
- **Left as it was, on purpose.** Looks with their own bolt (Mind Shatter, Shared Ego Death, Time Rewind, Absolute Zero), Black Hole's long pull, Feeding Frenzy, Air Mail, Trapdoor. A thrown body tumbles in place of a flinch. Ki Wave's look has its own thread.

### Prompt for job 09

> Work on **job 09 only** in `docs/plans/implementation/README.md` (Orientation). First `git fetch origin main && git merge origin/main`; read the job 08 record and the reports listed for 09. Follow the Lobby marker, Tape 1's target selection, both tapes, a lost
> portal fight and its retry, then Rhonda and the office. Fix the first broken step, then go on. Keep the menu music out of the lesson transitions. A lost fight must show how to try again. Never invent rules or characters. Do not start job 10.

## Job 09 record

- **Job 09, done. Next: job 10 (walk into battle), on mondo's go.** No line of any scene, no rule and no character was changed.
- **Start** main `1fe45c8`. **Result** the PR "Orientation, played through", page token `?v=20261229-orientation-01-cors`. Notes: `docs/notes/story-party-progression.md` "ORIENTATION, PLAYED THROUGH".
- **How it was played.** `playtest_orientation.js`, the real game in a cloud browser on a fresh profile. The walks were steered by the gold marker alone. The tapes and the retry were played through the game's own actions; the two results of the portal fight (one loss, one win) were forced.
- **Before and after:**

| Step | Before | After |
| --- | --- | --- |
| Follow the marker out of the Foyer | behind you 21 times in 30 s, never got out | straight through, 0 times |
| Lobby to Training Room | hung on the door behind you, pointed through the Ring's wall | through the north passage and in |
| Rhonda to the office | the long way, by the north passage | the east passage, then round the Ring |
| Tape 1, SCOPE's shot with DUMMY A wounded | the pick stood on DUMMY A under a list that showed DUMMY B | DUMMY B on the first pick and on Tab |
| A swing or cast the game refuses | passed the lesson's step | passes nothing |
| Tape 1 to Tape 2 to the fight | the menu's song in between | battle music only |
| After a lost portal fight | no marker, no word | "TRY AGAIN AT THE RANGE CONSOLE", the marker from Medical to the console, its QUEST row |
| A tape left half way | no marker | the marker and a QUEST row for that tape |
| E at Rhonda's desk with Kit beside you | talks to Kit | talks to Rhonda; look at Kit and it is Kit |
| Kit after the desk scene | in front of the counter until the next visit | at her own post at once |

- **The handoff.** Kit joins once (speaking to Rhonda again adds nothing). Reloaded before the desk, after the desk and after the office: each time the quest stood where it was left, and the office completed it.
- **Undo:** revert the PR. `EW_NO_QUEST_MARK` hides the marker.
- **Left as it was, on purpose.** The marker goes straight across the Lobby, over the desk. While a room is still settling after a load the step into the next room waits; the marker now leads on meanwhile.

### Prompt for job 10

> Work on **job 10 only** in `docs/plans/implementation/README.md` (Walk into battle). First `git fetch origin main && git merge origin/main`; read the job 09 record and the reports listed for 10. Prove one encounter on the Disaster City bridge: the world root, the room,
> the canvas and the drawing loop stay alive, the grid is prepared in slices, only the battle layer moves. Then loss, cancellation, a blocked return and ten entries in a row. Keep the direct CPU and PvP starts independent. Camera or look changes need mondo's OK on a plan first. Do not start job 11.

## Job 10 record

- **Job 10, done. Next: job 11 (match the room), on mondo's go.** No camera shot, no look and no battle rule was changed.
- **Start** main `4d38548`. **Result** the PR "Walk into battle", page token `?v=20261229-walkin-02-cors`. Notes: `docs/notes/seamless-field-encounter.md` "THE WALK-IN".
- **What changed.** The strike used to stop the walk, hide the canvas, make the whole fight in one go and wait for a 250 ms timer to start drawing it. Now the walk draws on while the fight is made in steps, and one step at the end hands over the canvas and the room. **Undo:** revert the PR, or live `EW_NO_WALK_IN` (the old start), `EW_FW_CARRY_ALL` (every far square moved at once), `EW_NO_SPOT_FREE` (the return stands in the square's exact centre).
- **Before and after**, the North highway bridge, cloud browser, WebGPU, the same probe (`playtest_perf.js ... --nodraw --fight`). Cloud milliseconds: read them against each other, not as his PC's.

| | Before | After |
| --- | --- | --- |
| Longest stop between the strike and the fight's first picture | 654 ms, canvas hidden for about 200 of it | 297 ms, canvas never hidden |
| Strike to the battle phase | 1,206 ms | 371 ms |
| Longest single step of the launch | 280 ms | 42 ms, then the switch |
| Registering the grid | 13 to 19 ms | 4 to 10 ms, the boards identical at 7 spots |
| Laying the room on the board | 112 ms | 71 ms |
| Starting the fight's scene | 102 ms | 55 ms |

| Checked on the bridge | Result |
| --- | --- |
| Upper road and the road under it | each fight stands on its own level; the win returns to the leader's square on that level |
| Picking squares on the upper road | every square asked for was the square picked |
| Ten fights in a row, levels mixed, five of them on one square | the city stands round all ten (each picture looked at) and all came home. The first try found a real bug: a second fight on the SAME square showed no city, only its sky; fixed; one grid record kept (it was one more each fight); memory level |
| A blocked return | nine squares under the highway have a pillar on their centre: each now lands in the same square, about 1.3 m aside |
| A start that fails | back in the walk on the same spot, and it walks |
| Retreat · loss | the room at the strike's spot · Medical |

- **Remaining risks.** (1) Not measured on his PC. (2) The first fight after a load still has one long frame in the cloud (5.0 s, was 6.0 s), nearly all of it the software graphics card taking pictures for the first time; his card does this in far less, how much is not known. (3) The room is still laid into the board's frame under one holder. "Only the battle layer moves" is not literally true yet: turning it round touches fog, outlines, lamps, wall cuts and shadows, and is a job of its own. (4) FIXED the same day, on mondo's OK: a fight on the road UNDER the bridge was seen through the deck; the deck is now opened over the fighters (notes "THE ROAD UNDER A ROAD"). (5) Ball worlds, ship voyages and quest fights that begin with no strike keep the old start.

### Prompt for job 11

> Work on **job 11 only** in `docs/plans/implementation/README.md` (Match the room). First `git fetch origin main && git merge origin/main`; read the job 10 record and the reports listed for 11. Compare Room 64's lighting before and after the switch into its fight. Check Locke's walks round the TV cart and in the office. Verify dusk outdoors. Improve one crossing only once geometry and visibility are reliable. Floors, shadows, faces and feet stay readable and grounded in the walk, the tactical view and on the way back; lights and materials are preserved. A change of look needs mondo's OK on a plan first. Do not start job 12.

## Job 11 record

- **Job 11, done. Next: job 12 (the Bayside entrance), on mondo's go.** Nothing is a new look: every number is one the walk already used.
- **Start** main `47a3aa8`. **Result** PR #3282, page token `?v=20261229-matchroom-02-cors`. Notes: `docs/notes/seamless-field-encounter.md` "MATCH THE ROOM". A follow-up PR (token `20261229-matchroom-02-cors`) keeps the ceiling whole in the ambush scene: its fade read the parked battle camera, not the scene's.
- **Undo:** revert the PR, or live `EW_FIELD_OWN_RIG` (the fight's old light), `EW_FIELD_DUSK_OLD`, `EW_CUT_IN_SCENES`, `EW_SCENE_FEET_FIXED`.

| | Walk | Fight before | Fight now |
| --- | --- | --- | --- |
| Room 64, soft light | 0.78, warm | 0.485, grey | 0.78, warm |
| Room 64, main light: strength · side | 0.42 · 330° | 0.34 · 124° | 0.42 · 330° |
| Dusk 19:30, how dark (0 day, 1 night) | about 0.8 | 1 | 0.82 |
| Dusk, the walk's sun and horizon glow in the sky | yes | no | yes |
| The ambush scene in Room 64 | | walls 2 m high under a blue sky | walls and ceiling whole |
| Locke's feet at 1.25 m/s (the cart) | | steps for 2.0 m/s | 1.25 m/s |
| The recruit's feet at 1.25 m/s | | steps for 2.8 m/s | 1.25 m/s |

- **Checked** (cloud): Room 64 walk, scene and tactical view on both renderers; dusk on the Estate's road: strike, the round turned to day and back, a win, and the walk's light after it.
- **Remaining risks.** (1) Not seen on his PC. (2) The tactical view still shows a blue backdrop round Room 64, where the cut takes the walls and ceiling; changing that is a look, so it waits for mondo. (3) Fights on the road under the bridge were fixed the same day by their own thread (PR #3281).

### Prompt for job 12

> Work on **job 12 only** in `docs/plans/implementation/README.md` (Bayside entrance). First `git fetch origin main && git merge origin/main`; read the job 11 record and the reports listed for 12. Start the next assignment after Orientation reaches `completed`. Preserve the door stage IDs `encounter` and `pass` (the exporter writes positional IDs such as `s1`). A perimeter win opens the four public entrances; staff access stays separate while the quest is active. Check both directions, a retry and a reload from inside. Story facts come from the Story Planner and the Relationship Web only; never invent rules or characters. Stop at this milestone.
