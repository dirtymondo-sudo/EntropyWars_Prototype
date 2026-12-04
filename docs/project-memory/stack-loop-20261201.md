---
name: stack-loop-20261201
description: 12-01 Bayside 2 FPS: refused sheet stack looped the whole Disaster City merge; PR #2847 live, waits mondo's F3
metadata:
  type: project
  modified: 2026-12-01T10:59:57.676Z
---
(thread in the owner project) "Fix 2 FPS in Disaster City's Bayside". mondo's F3 12-01 10:44Z (Firefox M1 WebGPU): 2 FPS for good, "Static batch: build 0→0 · props scan 0→0", 9,175 terrain unmerged, shell 11,374 re-recorded cold each frame.

Cause (from reading, not seen live): the only walk path that nulls both `_hq.batch` and `_hq.batchP` is `_hqStackFill`'s refused-stack error scope. `_hqStackPrep` re-stacked the dead stack's sheets into a NEW stack, refused again, so the merge looped forever. Probable trigger: the stack split counted bytes only, not WebGPU `maxTextureArrayLayers` (256 default). The cloud city had 204 sheets of 256 px before every model landed.

PR #2847 merged + live (three-renderer 08a25ab5, token 20261201-stackloop-01-cors): layer cap `_hqStackLayerCap`, resized layers skipped, `_hqStk.refusedImg` + `_hqStackForget`. Lens Static batch line shows "REFUSED …". Notes rendering-loading-perf.md "THE REFUSED STACK LOOP".

**How to apply:** if he reports it again, read the Static batch line. Still 0→0 with no REFUSED means another path is resetting the merge. Not done: a bundle group marked miss re-records whole once a frame while builds are held (1 build a frame), so a burst of new looks costs (new looks) × (big group re-record).
