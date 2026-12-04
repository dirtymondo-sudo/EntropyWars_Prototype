---
name: dumb-crash-blockfit-20261202
description: 12-02 D.U.M.B. crash (KTX2 block fit, PR #2869) + whole-game memory pass (GPU copies, menu sweep, unseen mirror, PR #2871) live
metadata:
  type: project
  modified: 2026-12-02T13:40:52.581Z
---
(thread in the owner project).
- CRASH, PR #2869: KTX2 cap (`_capCompressedTexture`) kept a 226x512 mip of the tape recorder; WebGPU needs whole 4x4 blocks. Fixed + guard in `_ewGpuSafeTextures`.
- MEMORY, PR #2871 (token 20261202-gpumem-01-cors, three-renderer 09164d54, manifest 0ba1247f). mondo 12-02: "22 mb for a texture? surely that can be compressed ... for the entire game".
  - THE GPU GAIN: find-unoptimized kept 615 files without KTX2 because download wasn't smaller; now `--gpu` mode. 254 files with sheets >= 1024 px + 13 never-optimized got KTX2 (ETC1S colour, same as rest of game). PSNR 32-37 dB on samples; proof /mnt/project-files/dumb-memory/gpu_copies_before_after.jpg. Cloud D.U.M.B. models 1913 -> 1288 MB. The before run with originals crashed the cloud browser 3x.
  - THE MENU SWEEP: budget now runs with no room up (menu/team rooms/off-walk battles), every 20 s, only over budget. Title menu alone = 697 MB.
  - THE UNSEEN MIRROR: reflectors (puddles/barber mirror) rendered the whole room twice every frame; now only when in view within 40 m. Main suspect for post-GO stalls ("mirrors" led every dip).
- Not proven on his Mac: stall length after a map GO. Budget stays 700 (trigger, not cap).
