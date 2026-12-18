# Entropy Wars · Master implementation plan

**14 December 2026 · updated 18 December 2026 · Job 01 done (PR #2997, checked again 18 Dec on the PC's own rows) · Current job 02, after the Disaster City frame-rate fix**

The first milestone is a match that feels steady while you think, move the camera, attack and wait for the other player. Keep the PvP demo small. Give the story a separate weekly session in the Story Planner. Finish Orientation and one trip to the Bayside Mall entrance before expanding the campaign.

## How to use this with Claude

Start one implementation conversation on the latest main branch. Point it to `docs/plans/implementation/README.md` and name the job. The first assignment is self-contained. Keep the other reports for the job that needs them. Start a fresh conversation when the work moves to a different system or the current conversation gets unwieldy. Carry forward the last completed job, build and evidence.

**One person or agent writes the game at a time.** Other threads can review a proposed change, compare captures, plan shots, or work on story ideas. Have one thread integrate and verify the result. Eleven of the twelve Markdown audits reference `three-renderer.js` and nine reference `battle.js`. Even edits that merge cleanly can change the same behavior. Overlapping performance changes also make it hard to identify what helped.

### Status board

| Job | Status | Record |
| --- | --- | --- |
| 01 · Make the frame numbers trustworthy | **Done 15 Dec 2026**, PR #2997. **Checked again 18 Dec** against the PC's own report rows: two faults of the meter found and fixed (a hidden tab in Firefox, the screen's rate on a slow page). Nothing of job 01 is left to build. | [Job 01 record](#job-01-record), [the 18 Dec check](#job-01-the-18-december-check) |
| 02 · Pace the frames | **Next.** Not started. Start it once the Disaster City thread has landed its frame-rate fix (same file, one writer at a time). Job 02 itself does not need the city. | [Prompt for job 02](#prompt-for-job-02) |
| 03 to 12 | Not started. | |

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

## Prompt for job 02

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
