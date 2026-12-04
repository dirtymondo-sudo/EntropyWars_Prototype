---
name: saturn-look-20261129
description: Saturn unit look pass 11-29 (PR #2770 live): hourglass + Janus close in, plasma accretion disk shader + glow card, sky ticks on every stage; waits his look
metadata:
  type: project
  modified: 2026-11-29T14:36:18.052Z
---
mondo 11-29 asked: Saturn's hourglass too far away, hourglass + Janus must be clearly visible, rings/accretion disk looked fake, make it glow/plasma, improve overall.
Done PR #2770 (live on R2): three-renderer.js `_SA_NEAR`/`_saNear` (glass level orbit 1.9 m out over the crown, Janus level orbit 3.25 m out 0.85 m up), `_SA_DISK_FS` plasma disk + `_SA_HALO_FS` glow card with TSL twins, `ewSaDrive` card ticks the sky on non-board stages; timer flicker removed; sprites.js heightRatio 2.25. Proofs in /mnt/project-files/saturn-look/. Known: board nameplate can cover the hourglass. (thread in the owner project); waits his look. Notes: champions-combat.md "SATURN, THE LOOK PASS". See [[no-light-breathing-20261129]].
