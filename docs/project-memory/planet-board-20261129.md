---
name: planet-board-20261129
description: 11-29 fights on round worlds (Moon, Mars, Saturn, Singularity) use the WHOLE planet as one board with no edge; the design (a frame of six faces re-laid round the acting unit), its limits, how to probe it
metadata:
  type: project
  modified: 2026-11-29T12:28:49.402Z
---
mondo 11-29: "i want the fight to cover the entire planet with no edges at all, thats how it was supposed to be in the first place!!!!" (after PRs #2766/#2767 made a 24x24 patch with an edge). (thread in the owner project).

DESIGN (notes: docs/notes/areas-complexes.md "THE WHOLE PLANET IS THE BOARD"):
- The engine has ~2,000 inline flat x/y sites (battle.js, ai.js), no shared distance layer. So rules stay flat and the BOARD is a frame of the ball: six faces laid as a cross 3N x 4N (Moon 72x96), re-laid round the acting unit's face at every activation and when a human's unit stops on another face. Same rule as THE CUBE (`_cubeRemapState`).
- data.js `hqRoundFrame / hqRoundFrameMap / hqRoundFrameDir`; battle.js `planetFocus / _planetRelay / planetFieldApply / _planetCarryCamera`; `state._planet = {N, basis, ver}`; three-renderer `planetRelaid`, `_ewPlLightTurn`; three-camera `carryFrame`; ai.js `aiFrameRelaid`, `_aiDriftSquare`.
- Off switches: `EW_NO_ROUND_FRAME` (back to the patch), `EW_NO_ROUND_PATCH`.
- Anything that remembers SQUARES outside `state` (module-level maps, camera, lights, loose scene pieces) must be carried in the relay or it goes stale. That was the cause of every bug found (camera glide, sun side, AI forgetting last-seen).
- An AI goal of "the board's middle" is meaningless on a planet; it drifts to the nearest enemy there.

LIMITS: two arms meet across a blank corner (a blast crossing arm to arm is cut there until the frame is re-laid); minimap shows the whole cross; node renderer (his Mac's WebGPU) branch is written as a TSL twin but could not be run in the cloud.

**How to apply:** never rewrite spell rules for a ball; extend the relay to carry new square-keyed memory. Probe: `EW_PROBE_EVAL=playtest_planetfight_drive.js node playtest_planetfight.js site_prebuilt_moon_plots --at=750,147 --tgt=-7,0 --race=grey --flags=EW_PL_LOG --steps=<json>` (`__pl.go/hold/meet`); `planetDevRelay(k)` + `EW_PL_HOLD=1` to test a relay in place. Related: [[perf-fight-start-20261122]].
