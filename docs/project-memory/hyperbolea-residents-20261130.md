---
name: hyperbolea-residents-20261130
description: 11-30 Hyperbolea residents (47 HQ_NPC_PLACES rows), board places/units, side quest q_hyperbolea in Story planner Ch2; waits mondo's look
metadata:
  type: project
  modified: 2026-11-30T18:36:12.797Z
---
(thread in the owner project) (Hyperbolea thread 9; plan [[sword-sorcery-plan-20261130]], room [[hyperbolea-room-20261130]]).
- data.js HQ_NPC_PLACES.site_prebuilt_hollow_earth_ug_hyperbolea: 47 people by district (bosses `stay`: Hydra + Minotaur in the Pit, Ouroboros, Sorcerer, Tarotdactyl, Golem, Draconians, Shaman F). Nephilim NOT placed (secret board member only).
- Live board written via Cloudflare D1 MCP (guarded json_patch, set `t`): place Hyperbolea (parent Hollow Earth) + 5 districts chyb_steppe|giant|jungle|city|crag, 13 new unit cards, 50 ties, Agartha note. Planner: chapters[1] (Ch2) side quest q_hyperbolea "The Land the Flood Missed". Backups D1 `backup/20261130T1840Z/*`.
- Cloudflare REST token has NO D1 access (code 7403); only the MCP tool writes D1.
- Skull Crag district letter is R since PR #2828 (was K, clashed with The Cavern); board place chyb_crag src map:cavern:R.
- Notes: areas-complexes.md "HYPERBOLEA, THE RESIDENTS + THE QUEST". Files /mnt/project-files/hyperbolea-residents/.
