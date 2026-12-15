# Entropy Wars · Master implementation plan

**14 December 2026 · updated 15 December 2026 · Job 01 done (PR #2997) · Current job 02**

The first milestone is a match that feels steady while you think, move the camera, attack and wait for the other player. Keep the PvP demo small. Give the story a separate weekly session in the Story Planner. Finish Orientation and one trip to the Bayside Mall entrance before expanding the campaign.

## How to use this with Claude

Start one implementation conversation on the latest main branch. Point it to `docs/plans/implementation/README.md` and name the job. The first assignment is self-contained. Keep the other reports for the job that needs them. Start a fresh conversation when the work moves to a different system or the current conversation gets unwieldy. Carry forward the last completed job, build and evidence.

**One person or agent writes the game at a time.** Other threads can review a proposed change, compare captures, plan shots, or work on story ideas. Have one thread integrate and verify the result. Eleven of the twelve Markdown audits reference `three-renderer.js` and nine reference `battle.js`. Even edits that merge cleanly can change the same behavior. Overlapping performance changes also make it hard to identify what helped.

### Status board

| Job | Status | Record |
| --- | --- | --- |
| 01 · Make the frame numbers trustworthy | **Done 15 Dec 2026**, PR #2997. Clock check and cloud browser check passed. The comparison on the M1 and the PC is pending. | [Job 01 record](#job-01-record) |
| 02 · Pace the frames | **Next.** Not started. | [Prompt for job 02](#prompt-for-job-02) |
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

1. **Target hardware.** Play a few minutes on M1 Firefox WebGPU (and the PC) on token `20261215-framemeter-01-cors`: a walk, a VS CPU match at cap 30 and at 60, F3 closed. The report rows arrive by themselves in D1 `perf_beacons`; read them with the query in the notes. Confirm that `hz` reads the real screen, that `fm` shows cap skips only in fights, and that `late` at cap 30 shows the limiter's beat. This is also job 02's baseline.
2. **PvP seats.** The first online match should produce `battle host` rows from one machine and `battle guest` rows from the other. Verified by code only.
3. **Not built in job 01**, left as proposals: telling idle, moving and acting apart inside settled play; timing the portrait renderer's own loop and the work before a callback; a reader that flags a regression from the table by itself; command latency for PvP (job 05).
4. **Old rows.** Rows before this build used `battle` and `battle online` and counted callbacks. Do not compare them with new rows.

## Prompt for job 02

> ENTROPY WARS — JOB 02 — Pace the frames
>
> Read `docs/plans/implementation/README.md` in full, including the Job 01 record. Read `CLAUDE.md`, the project rules, `docs/notes/rendering-loading-perf.md` "THE FRAME METER" and "THE PERF BEACON", and pages 2 and 4 of `docs/plans/implementation/references/Entropy-Wars-frame-stability.pdf`. Start from the latest main.
>
> Implement JOB 02 ONLY. Frame stability is the priority: a consistent 30 FPS beats an inconsistent 60. Stable 60 is the later goal.
>
> First read the baseline. Query D1 `perf_beacons` for rows with `tok` `20261215-framemeter-01-cors` or newer (the query is in the notes) and write down, per mode, the cap, the screen's refresh, the middle gap, `late` and the long gaps. If there are no rows from my machine yet, say so and ask me to play five minutes, do not guess. Run `node playtest_meter.js --clock`: its whole-millisecond line shows 100 of 300 pictures late under a 30 cap. That is the limiter's 50 / 17 / 33 beat and it is the number to fix.
>
> Then fix the pacing at its root, as one shared timing rule for walking and battle, not a second limiter beside the first: use the animation callback's own timestamp; allow for clock rounding; advance to the next future slot and discard missed slots so a hitch is never followed by a catch-up burst; reset on resume from a hidden tab, on a cap change and on a loop switch. Make the walk obey the cap setting (today it ignores it; job 01 recorded 0 cap skips with 30 saved). Keep gameplay updates, input, networking and audio independent of skipped draws, and check that walking speed, casts, timers and both PvP seats behave the same at 30, 60 and uncapped. Verify the audit's claims against current code before relying on them.
>
> Do not change rendering quality, graphics settings, camera behavior, gameplay rules or content. Do not start batching, shader, loading or scheduler work: those are job 03.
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
