---
name: sewer-manholes-20261130
description: mondo 11-30 rule: the Sewers are entered from city streets by manholes only, never a door in a building; PR #2785, the `manhole` way kind
metadata:
  type: project
  modified: 2026-11-30T04:52:00.269Z
---
mondo 11-30 (Bayside): "You dont get to the sewers by a random door in a random building ... The entrance to the sewers needs to be a man hole." "Everything needs to make sense."

PR #2785 (merged, live, token 20261130-manholes-04-cors): new way kind `manhole` (data.js DOOR_HQ.ways, three-renderer.js _hqWayBuilders.manhole). All four street ways into the Sewers use it: `sewer` (pavement before the Pump court), `sewers_power` (Power station yard, now placed by bake-disaster-city.js JOIN), `stadium_sewers`, `docks_sewer`. Notes: docs/notes/areas-complexes.md "THE MANHOLES".

**Why:** the "building" he saw was a stranded link door (hand-written coordinates not carried by THE SPREAD) plus the sprite building the engine stands behind every free LEAF door in a city room (`_hqBuildCityEntrances`).
**How to apply:** a link end in the city room must be placed by the bake's JOIN list, never by hand coordinates; a free leaf door in a city room grows a fake building, so use a `way` or `noEntrance`. The cloud browser ran out of memory in the city room on 11-30 (three crashes); the manhole was photographed in the Garage with a `--pre` test row. mondo has not yet seen it in the city. See [[open-doors-disaster-city-20261123]].
