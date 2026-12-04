---
name: no-light-breathing-20261129
description: mondo 11-29 hard rule, angry: no light may breathe/flicker/pulse on a timer anywhere; all timed light intensity removed PR #2763
metadata:
  type: feedback
  modified: 2026-11-29T09:46:44.927Z
---
mondo 11-29: "why would you make the light breath on a timer???? take that out everywhere" (after the menu door lamp, made brighter, visibly breathed).

**Why:** a light growing/shrinking on a sine reads as a bug to him, not atmosphere.
**How to apply:** never drive a light's intensity or its glow from the clock (no sine flicker, pulse, alternator). One-time fades in/out are fine; flame meshes may move. When raising an existing light, check whether its code modulates it. PR #2763 made steady: menu door lamp/headlights/beam/glow accents, torches, aura, key pickup, ward/street-lamp/lava/unit lights (three-post.js). NOT changed: glowing-material accents (_hzGlowPulse / _hq.fxPulse outside the menu, emissive pulses on signs/orbs) and the CRT look's 0.6 % screen flicker — ask him before touching those. Rule is in docs/notes/owner-rules.md. (thread in the owner project), see [[menu-scene-light-20261129]].
