---
name: finisher-text-pass-20261202
description: 12-02 finisher "show it, not say it" pass - captions off (Sedan NO WITNESSES kept), slanted bars + name bottom-left, no code-made 3D models, 4 batches
metadata:
  type: project
  modified: 2026-12-02T15:42:37.698Z
---
mondo, 2026-12-02 ((thread in the owner project)): finishers had too much on-screen text. His rule is "show it, not say it". The ONLY text he likes is the Sedan's (honda civic) "NO WITNESSES", and it stays. Florida Man's news chrome on his SPELLS stays (that is a different system).

**Done:**
- PR #2873: all finisher captions are off (battle.js `_finKeepText`). `EW_FIN_TEXT=true` brings back the old look. Nine Lives now uses soul flames. Added the audit (`docs/plans/finisher-text/AUDIT.md`) and the probe `playtest_finishers.js`.
- PR #2875: THE SLANTED BARS, his own design. There is no centre name banner. The letterbox bars are tilted, and the name sits bottom-left in the bottom bar, never over the board. Batch 2 of the floating 3D words is cut (`_finMute`).

**His rule (12-02):** NO code-made 3D models in finishers ("not trying to replace text slop with 3d slop"). Use particles, light, the camera, or R2 pack props only.

**Open:** batches 1, 3 and 4 run in sibling threads. Each waits for his look.
