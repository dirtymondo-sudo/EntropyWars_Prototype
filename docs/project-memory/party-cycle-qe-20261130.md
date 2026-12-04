---
name: party-cycle-qe-20261130
description: 11-30 story walk keys - Q/E cycle the party lead (PR #2777); E still interacts when something is in front; Q no longer opens DISPATCH
metadata:
  type: project
  modified: 2026-11-30T04:10:40.423Z
---

mondo 11-30: "in story mode q open up a dispatch menu, get rid of that completely. I want q and e to cycle between party members instead". PR #2777, live.

Q = previous, E = next first-shift member takes the lead (data.js hqPartyCycle rotates the shift; down skipped). E with a target in front (talk/door/seat/car) still interacts; Enter always interacts. Offered him moving interact off E entirely if he prefers; waits his answer.

**How to apply:** never re-bind Q to an overlay in the walk; new walk prompts can keep saying [E]. Notes: docs/notes/ui-menus-audio.md "THE PARTY CYCLE". Related [[back-keys-rule]].
