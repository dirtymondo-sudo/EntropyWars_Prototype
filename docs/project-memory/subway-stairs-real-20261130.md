---
name: subway-stairs-real-20261130
description: Disaster City subway stair heads are real walked wells since 11-30 (PR #2788); sea-level stations only 1.4 m; how it is built and what is unproven
metadata:
  type: project
  modified: 2026-11-30T05:07:38.370Z
---
(thread in the owner project) "Make metro stairs lead to the subway". mondo 11-30: no stairs down to the metro that cannot be physically walked.

- Cause: kiosks stood over painted steps on flat ground; the stair door's crossing (three-renderer.js `_hqTickPassages`) needs feet within 2.5 m of the passage floor, which was 2.75 m under the walker, so it never fired.
- Fix (PR #2788, live, data.js d95b2fb8, token 20261130-metrostairs-02-cors): bake-disaster-city.js `stationWell` cuts two squares per stair head (`lvCut`), a `ramp` stairs row w = one square (3.5, so THE STRAIGHT SIDE gives vertical sides; 3.4 gave leaning banks), ghost walls, door passage `{len 7, deep 5.2, rise -well/7}`. H.js `KIOSK(open, well)`, C.js Civic well. Six doors: metro, metro_hero, metro_hero_east (the once shut kiosk), metro_bayside, metro_industrial, metro_sports. Notes: areas-complexes.md "THE SUBWAY STAIRS ARE REAL".
- SEA LIMIT: ground under -1.5 reads as sea all over the room and one sea sheet is drawn room-wide, so Bayside + Industrial wells are only 1.4 m deep. Full depth needs a dry hole in the sea (~20 reads of sea.y); not built, told mondo.
- Proven in browser: walk down at Hero Plaza and Bayside reaches the platform. Not walked: Civic, hero east, Industrial, Sports; coming back up; the moved Civic lamp has no new picture.
- Probe tip: city probe survives with flags EW_HQ_NO_SURVEY,EW_HQ_NO_ENCOUNTER,EW_HQ_NO_TRAFFIC,EW_HQ_NO_EDGE_LAND,EW_HQ_NO_PROPS and nothing else running (a bake beside it gets the browser OOM-killed).
