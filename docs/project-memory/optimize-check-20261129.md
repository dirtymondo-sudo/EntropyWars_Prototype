---
name: optimize-check-20261129
description: 11-29 every new unit/prop/spell GLB got its optimized copy (PR #2759); find-unoptimized.js + RULE #1f keep future uploads covered
metadata:
  type: project
  modified: 2026-11-29T07:11:46.515Z
---
mondo 11-29: "make sure any new unit models or props or meshy models for their spells get their optimized versions".
- PR #2759 live (token 20261129-optnew-01-cors): 363 copies on R2 Assets/opt (units KTX2+meshopt ~4.8 -> ~1.8 MB; creator files + retro foliage trees lossless), ASSET_MANIFEST alt rows; OPTIMIZE_KEPT.json = files looked at and kept.
- Tool: `node find-unoptimized.js` (lists gap, exit 1) / `--fix [--keys k..|--since day]` (download, optimize, KTX2-fail -> lossless retry, put, manifest rows). CLAUDE.md RULE #1f: every PR uploading a GLB runs it.
- Proof sheet: project files optimize-models/new_units_original_vs_optimized_20261129.jpg.
Related [[lossless-opt-pass-20261114]]
