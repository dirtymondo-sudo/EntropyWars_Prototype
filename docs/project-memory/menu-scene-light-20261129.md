---
name: menu-scene-light-20261129
description: Main menu scene dark / headlights off to the side / door lamp off until Continue / lag on the door walk — fixed PR #2758 11-29, waits his look
metadata:
  type: project
  modified: 2026-11-29T06:47:44.337Z
---
(thread in the owner project). PR #2758 live 11-29 (token 20261129-menulight-01-cors; map.js 1a3f25d1, three-renderer.js 20606845).

- Headlights: the menu Sedan is the Sedan Bot car since 11-27 (nose +Z, yawOffset 0); the menu still placed glows for the old -X nose. Now follows yawOffset. Any code placing parts on the 'honda civic' car by the old -X nose has the same bug.
- Brighter hemi/sun in `_MENU_BIOMES`; door lamp `MENU_DOOR_LAMP` 1.0 when shut (was 0.16).
- Lag: `_goToPlayHub` started `_hqWarmArrival` (GLB parse + survey of every room) under the 2.1 s door beat; now disk-only fetch during the beat, full warm at its end. Cloud: 240-300 ms blocked -> 0-19 ms.
- Cloud frame timing on llvmpipe is useless (rAF stalls seconds); measure main-thread lateness with a 10 ms setInterval instead.
- Pass 2 PR #2760 ("one headlight still a little off"): car width counts wing mirrors, lamps at 0.27*wid, halo at lamp depth; three-renderer 1ce0b851. Left lamp looks dim in close views only due to the menu text scrim.
- (Superseded by pass 3 below: do NOT lower hemi/sun, the vistas go dark with them.)
- Pass 3 PR #2768 (11-29, his rebuke: "now too bright but the background and the sky is too dark. wtf"), (thread in the owner project): ground COLOUR 30 % down (not the lights: the vistas go dark with them), lamp 0.75, `air: 0.32` (menu's share of the one air; his green fog at full strength was a dark wall on the horizon), night 0.34 + still dusk `M.clock`. Token 20261129-menudusk-01-cors, three-renderer 5b047777. Waits his Mac look; if still bright lower ground colours, then lamp. Cloud WebGL and cloud WebGPU measure the same; real WebGPU pictures: `EW_MENU_GPU=webgpu EW_PROBE_GL=webgpu EW_PROBE_HEADFUL=1 xvfb-run -a node playtest_menu.js desert`. Live tuning: `EW_MENU_VARIANTS`.
