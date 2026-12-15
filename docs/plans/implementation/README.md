# Entropy Wars · Master implementation plan

**14 December 2026 · Current job 01 · Planning only**

The first milestone is a match that feels steady while you think, move the camera, attack and wait for the other player. Keep the PvP demo small. Give the story a separate weekly session in the Story Planner. Finish Orientation and one trip to the Bayside Mall entrance before expanding the campaign.

## How to use this with Claude

Start one implementation conversation on the latest main branch. Point it to `docs/plans/implementation/README.md` and name the job. The first assignment is self-contained. Keep the other reports for the job that needs them. Start a fresh conversation when the work moves to a different system or the current conversation gets unwieldy. Carry forward the last completed job, build and evidence.

**One person or agent writes the game at a time.** Other threads can review a proposed change, compare captures, plan shots, or work on story ideas. Have one thread integrate and verify the result. Eleven of the twelve Markdown audits reference `three-renderer.js` and nine reference `battle.js`. Even edits that merge cleanly can change the same behavior. Overlapping performance changes also make it hard to identify what helped.

### Prompt for the first thread

> Work on **job 01 only** in `docs/plans/implementation/README.md`. Read the current project rules and inspect current main before editing. Use the findings as leads and verify they still apply. Correct the frame accounting in the existing reporting path while keeping rendering, pacing, gameplay and visuals unchanged. Follow the project's delivery rules. Return the before and after counts, build or commit, checks actually completed, any outstanding verification and the recommended next job. Stop after 01. If a fix already exists, show the evidence and avoid duplicating it.

## 01 · Make the frame numbers trustworthy

**Start with the [frame-counting comparison](references/Entropy-Wars-performance-second-pass.md#count-the-right-frames-before-comparing).** The [frame stability review](references/Entropy-Wars-frame-stability.pdf) covers pacing and longer stalls. Its proposed changes start after job 01.

**Reason to start here.** The Shasta PC report had 133 logged intervals over 50 ms and 51 over 100 ms in a minute. The cap was absent from the report. An isolated clock check at 120 callbacks per second with a 30 FPS cap produced 300 F3 frames but 1,200 automatic report entries in ten seconds. That error can make an optimization look successful just by counting skipped frames.

**Read first.** Check `AGENTS.md`, `CLAUDE.md`, `docs/notes/claims.md`, `docs/notes/owner-rules.md` and the relevant sections of `docs/notes/rendering-loading-perf.md`. The audits were based on [2b006570](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/commit/2b006570adf28b2fc9c18c5ba45160349b30a1af). Follow function names if main has moved.

1. Trace [renderFrame](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68734), [the walking loop](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L114812), [F3](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68385), [the gap history](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67676) and [the automatic report](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67806).
2. Count one successfully submitted main picture independent of F3. A split screen counts once. Offscreen preparation, shadows, portraits and post passes cannot inflate that count. A submission does not prove the monitor displayed the frame. Keep callbacks, cap skips, deliberate holds and failed draws separately observable.
3. Use the same picture timestamps for the counter, F3, dip history and automatic summaries. Keep each window's duration explicit. Keep long visible pauses, label loading and switches, reset comparisons across hidden tabs and report the build, cap, room or arena, local role and phase. Keep reporting anonymous, bounded and compatible with the [existing server](https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/server.js#L731). Avoid per-frame scans, new network requests and unbounded lists.
4. **Finish when** equal windows agree on picture count and frame intervals with F3 on and off. For an isolated ten-second input containing exactly 300 admitted pictures and 900 skips, require 300 pictures, 1,200 callbacks and 900 skips. Show that a 3.5 second visible stall remains identifiable. Distinguish a hidden-tab pause. Check 30, 60 and uncapped. The walk currently ignores the cap, so record what it actually does. A live comparison on target hardware remains necessary before claiming smoother play. If the clock check passes but the hardware comparison is pending, report those outcomes separately.

**Leave for later.** No limiter changes, new scheduler, batching, shader work, camera moves, visual redesign, room handover, balance or network changes in job 01. No performance gain is expected from fixing the measurement itself.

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
