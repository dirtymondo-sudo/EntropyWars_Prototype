# Notes: world-layout — the whole world, its doors, and which zone comes next

**SUPERSEDED 2026-11-17 by THE ONE WORLD (mondo's approved map v13): the world's layout is `docs/plans/one-world/` now (README.md, BUILD_PLAN.md, `plots.json`), and every room's place is its `wx, wy` in data.js `HQ_ZONE_MAP` (areas-complexes.md "ONE WORLD, THE ZONE MOVES"). Layout 3 below is history; the door survey (section A2) is still true until each zone moves.**


Survey of 2026-11-16 (a thread on the SECOND side; first signed "owner" by mistake, corrected the same day), at main `afbbd24` (PR #1548). Nothing was built or rebaked for it.
**Where the docs and the data disagree, the data is the truth**; each such place is marked DATA below.

**THE MAP: `docs/plans/world-zones/world_state_map.png`** (drawn by `docs/plans/world-zones/draw-world-state.js`, which
writes an SVG; render it in a browser to a PNG). Built zones at their real size from the data, unbuilt zones placed as on
layout 3, every way between zones, the DOOR HQ doors, the missing ways in red, the proposed order as 1, 2, 3.

How it was read: `load-data.js` (the real data.js), `hqWorldGraph()` for every door and link, `hqHubOf()` for the zone a
room belongs to, `DOOR_HQ.retired` for the rooms a rebuilt area replaced. To redo it: load the data, walk
`hqWorldGraph().edges`, drop every room that is a key of `DOOR_HQ.retired`.

Sources for the plan side: `docs/plans/world-zones/world_layout.png` + `zone-layout-proposals.md` (LAYOUT 3, mondo's
"okay that's good" 11-15 19:37), `docs/plans/world-areas/world-areas-proposal.md` (revision 2, his answers),
`docs/project-memory/world-zones-plan-20261115.md`, ZONES_PLAN.md §3 (the zone graph), `docs/notes/claims.md`.

---

## A. The world as it stands

Numbers: 255 rooms in `DOOR_HQ.rooms`; about 148 are DOOR HQ, 105 are `site_*` rooms; 18 rooms are retired but still in the data (17 site rooms + the old `carnival`;
kept as the rooms the PvP boards are cut from). 76 links. 9 rooms are plot-built.

### A1. Every zone, how you get in, and its state

State words: **PLOTS** = rebuilt on 12 x 12 plots. **OLD** = still its handmade rooms. **PLAN** = a plot plan picture and
layout json exist in `docs/plans/world-zones/`, not approved zone by zone, nothing built. **INSIDE** = a handmade room kept
as the inside of a plot-built place.

| Zone | Room(s) today | State | Ways in (from) | Holder |
|---|---|---|---|---|
| DOOR HQ | 148 rooms, hub `central_egress` | handmade, stays handmade | | owner |
| Disaster City | `site_prebuilt_downtown_streets` (144 plots + THE HOLLYWOOD HILLS, 39 plots on its north side, one room since 11-16: you walk or drive up the mountain road or from the boardwalk's north end, no door) + INSIDE lobby, showroom, platform, mall, closet, stadium bowl | PLOTS | HQ garage taxi; the Harbour (walk on: the Long Pier off the Shore's sand, since ONE BEACH 11-20; was a door on the boardwalk); the Coast Road (walk on, the port's south end); Desert highway Exit 1; the Mountains (doors `shasta` + `ridge` on the Hills' west side); Woods storm drain; Sewers (pump court, dock) | owner (Civic Center + frame rate: second) |
| The Woods | `site_prebuilt_fairy_forest_plots` (36) | PLOTS | HQ stair (`woodstair`); HQ tunnel; city drain; Sewers drain; Camelot (trail + dead tree); Mountains snowline; Estate gate | owner |
| Camelot Kingdom | `site_prebuilt_camelot_kingdom` (64) + `site_prebuilt_camelot_palace`; OLD `site_prebuilt_camelot_sky` | PLOTS (sky castle OLD, waits mondo) | Woods (two ways); North Pole sleigh road; Haunted House upstairs (hidden); bay | owner |
| The Mountains | `site_prebuilt_shasta_mountains` (12 x 8), `site_prebuilt_northpole_plots` (16). (The Hollywood Hills left this zone on 11-16: they are Disaster City's north district; the old room `site_prebuilt_shasta_hills` is retired) | PLOTS | Woods snowline; Disaster City's Hills (doors `hills` + `saddle`, east side of Shasta); Camelot into the North Pole; Vatican cortile + Heaven cloud fields onto Olympus; Agartha (Lemuria stair); the Lodge | second |
| The Estate | `site_prebuilt_skinwalker_estate` (36) + INSIDE the Haunted House's five floors | PLOTS | Woods gate; the Cavern (two wells); the Lodge; hidden: Camelot, North Pole, Astral attic | second |
| The Desert | `site_prebuilt_area51_desert` (144) + INSIDE Hangar 18, inside the Great Pyramid (the White Rooms moved to the D.U.M.B. 11-16) | PLOTS | city highway; HQ tunnel (the Circus) + HQ `mandela` mirrors; Leylines robbers' tunnel; D.U.M.B. up through Hangar 18 | second |
| The Beach = THE HARBOUR since ONE BEACH (11-20: the beach itself is Disaster City's east coast; this room holds no shore) | `site_prebuilt_bermuda_beach` (8 x 10, a sea room: the Long Pier, the Quay, the Dutchman, the near Ocean) + INSIDE the Flying Dutchman's four decks | PLOTS | the city's Long Pier (walk on); HQ pool; the Dutchman; Atlantis whirlpool | second |
| The Sewers | `site_prebuilt_downtown_underworld` (a maze of 6 x 5 plots since 11-16: 24 + district R, the radioactive drain under the Power station; its own place) | PLOTS (first build 11-16, `bake-sewers.js`) | city pump court, dock, platform; stadium; Woods drain; HQ dungeon cells, garden well, tunnel; the Cavern oubliette (the Strip's and Cyberpunk's gutters dropped) | second (tool), districts free |
| The Cavern | `site_prebuilt_hollow_earth_cavern` (36 plots, one room since 11-16: the Cavern, Hollow Earth, Agartha; the Crystal City is a district now) | PLOTS (first build 11-16, `bake-cavern.js`) | Sewers old workings (the Oubliette); HQ dungeon (hidden); Estate wells (the Crossroads, the Mouth); Hell fissure; D.U.M.B. Level −6; Mount Shasta (the Lemuria Stair) + the Woods' trail; Tenochtitlan (the East Gate); Antarctica (two ways); Bay 3 (two doors) | second (tool), K the pilot STOPPED, H + A free |
| The D.U.M.B. | `site_prebuilt_dumb_base` (49 plots, one room since 11-16: the six old parts, CERN's ring and the White Rooms) | PLOTS (first build + the pilot Sub-Level 7, 11-16, `bake-dumb.js`) | HQ bays Room 555 (the Freight Lift) + Room 999 (the Ring's blast door); Hangar 18's floor lift (the tunnel's west end); HQ garage (the Ramp, secret); the Cavern (Level -6); the Astral Realm (the Ward's dream screen); the Desert's yard gate + storm drain and Hangar 18's white door + vent (the White Rooms) | second |
| Heaven + Hell + Vatican | Vatican x5, Hell x2, Heaven x2 | OLD + PLAN (3 rooms of 16) | HQ `continuity` painting; the Cavern fissure; Olympus (two ways); Camelot's sky castle | free |
| Leylines | ley tunnels, Stonehenge, Göbekli Tepe, Babel; Tenochtitlan is its own site | OLD + PLAN (45) | Giza robbers' tunnel; Tenochtitlan; bays | free |
| Heaven + Hell + Vatican | `site_prebuilt_vatican_plots` (6 x 4), `site_prebuilt_vatican_under` = the Catacombs (3 x 2), `site_prebuilt_hell_plots` (4 x 4), `site_prebuilt_heaven_plots` (4 x 5); the nine old rooms are retired (11-16) | PLOTS (66, a redesign) | HQ `continuity` painting (the Square's north colonnade); Mount Olympus two ways (the Pilgrim Stair from the Vatican's north wall, the Grand Stair from Heaven's east side); the Cavern's fissure (Hell's west wall); Camelot's sky castle (Heaven's west side); three bay doors; a CLOSED gate toward Disaster City in the Vatican's east wall | second |
| Leylines | `site_prebuilt_gobekli_ancient` (63: Göbekli Tepe, Bug Colony, Stonehenge, The Ley Line, Babel, Tenochtitlan) | PLOTS (11-16) | the Desert's Giza robbers' tunnel (west wall); Agartha under the Ball Court; DOOR HQ Rooms 9600, 56, 11, 2012 | second |
| The Deep (with Atlantis) | `site_prebuilt_atlantis_deep` (8 x 5, a drowned room) + INSIDE the Temple of the Deep (`site_prebuilt_atlantis_pocket`) | PLOTS (11-16; the old Abyss + Temple retired, kept as PvP board sources) | Beach whirlpool -> the Upwelling; the Dutchman's hold -> the wreck's hatch; HQ Room H-20 -> the Temple's inside | second |
| Outer Space | `site_prebuilt_moon_plots`: ONE room since 11-17, the whole solar system you fly the Spaceship through (46 x 19 plots since 11-17 "far apart + bigger"; the balls hang in a far bigger box of open space, `space.box`) + the Spaceship x4 (handmade, stays). THE ROUND WORLDS (11-17): EVERY world is a ball you walk all the way round: the Moon (6 x 4 plots, R 53 m), Mars (9 x 6, R 80 m), Saturn (12 x 8, R 107 m, the Hexagon on its north pole, its ring), the Singularity (9 x 6, R 80 m, the Drop on its south pole, its accretion disc); new planets after. Hub `space` | PLOTS (one room 11-17; all four worlds round 11-17; the Spaceship handmade) | the ship's collar (every landing; and Antarctica); fly the ship into a beacon to land; the bore (Moon <> Mars) and the frame (Saturn <> the Singularity) are door pairs in the room; HQ `observatorium` to the Singularity; four bays | second (tool), district M piloted, nine districts free |
| Antarctica | `site_prebuilt_antarctica_plots` (6 x 6 = 36, a sea on its south side; 11-16, `bake-antarctica.js`, plot plan 2). Hub `antarctica` | PLOTS (first build 11-16; the Station is the pilot, 3 passes) | the Cavern twice (the Polar Opening to the Inner Sun, the Admiral's Tunnel to Agartha: both hidden); the Spaceship's airlock (the Collar, behind the Ice Wall); HQ bay door 90S (on the Station Yard) | second (tool STOPPED; S stopped at 3 passes; H W C O F free) |
| The Astral Realm | `site_prebuilt_lookingglass_realm` (36 islands over the void, one room since 11-16) + INSIDE the Waiting Room + THE CUBE (a floating Rubik's cube over the Cloud Bridge, fought on all six faces; battle + placement built 11-17, a rising stair of its broken pieces from the Cloud Bridge: areas-complexes.md "THE CUBE") | PLOTS (first build 11-16, `bake-astral.js`; the old sea, nightmare and library are retired) | HQ `dreamlab` (into the Waiting Room, which has a frame to each district); Camelot's Looking-Glass Garden mirror (two-way, onto the Sea's Mirror island); D.U.M.B. dream lab (the Library's Ward Screen); the Haunted House attic (the Nightmare's Attic Screen) | second (tool STOPPED, waits mondo's look), S piloted, L + N free |

UPDATE 2026-11-16 (the old-sites PR, areas-complexes.md "THE OLD SITES RETIRED"): the garden, the Grove, the Lodge, the Strip and the stadium below are RETIRED now (their ways land in the plot rooms); only Cyberpunk City is still its own place. The table is the state before.

Loose sites that the world plan folds into a zone but that still stand as their own OLD rooms:

| Room | The plan says | Today |
|---|---|---|
| `site_prebuilt_lookingglass_garden` | a district of Camelot Kingdom (it IS in Camelot's layout) | still live beside the district: see A2 no. 2 |
| `site_prebuilt_bohemian_grove_grove` | part of the Woods' Ritual Ground | still live; reached from the Lodge and a bay |
| `site_prebuilt_lodge_halls` | the inside of Financial's Members club | still live; a junction of four hidden ways (Woods, Estate, Olympus, the Grove) |
| the Strip (streets, chapel, casino) | insides of Entertainment's Casino + Wedding chapel; the boulevard a PvP board | still live and still joined to the city (`link_downtown_strip`, `link_streets_strip`) |
| Cyberpunk City (streets, noodle bar) | later: a reskin of the whole city, not a place | still live; reached by the HQ tunnel and the Sewers |
| `site_prebuilt_agartha_crystalcity` | a district of the Cavern | live, no hub claims it (the map files it alone). `site_prebuilt_technoticlan_templecity` is retired into Leylines (11-16) |

(11-16: Outer Space has a hub now, `space`, anchored on the Spaceship's airlock. Antarctica has one too, `antarctica`, anchored on its one room.)

DATA: mondo's zone list in owner-rules.md has 16 names. The game's map (`DOOR_HQ.hubs`) has 15 hubs and they do not match
one to one: The Mountains and The Astral Realm are hubs but not on the list; Fairy Forest and Atlantis are on the list but
are a district (Camelot) and part of The Deep; Outer Space and Antarctica have no hub at all.

### A2. The door check

The good news first: **no door leads to a room that does not exist, and every live zone room can be reached from DOOR HQ
and has a way back.** The problems are all loose ends from the rebuilds.

| # | Problem | Where | What a fix would change |
|---|---|---|---|
| 1 | Three doors still name a retired room. The game sends you to the new room, but with no arrival spot, so you land at its default spawn, not at the matching door. | HQ `ritual` > the old Ritual Ground (link `woods_ritual`); the old Looking-Glass Garden > the old Ritual Ground (`deadtree_lookingglass`); the sky castle's `keep` + `chimney` > the old Keep | point each at a door of `…fairy_forest_plots` / `…camelot_palace` (Woods + Camelot bake tools, owner) |
| 2 | The Looking-Glass Garden exists twice: as a Camelot district and as the old room. Camelot's `oldgarden` door goes into the old room and nothing there leads back to Camelot. The HQ barbershop mirror and the Astral waiting room still open on the old room. | `site_prebuilt_lookingglass_garden` | retire it to Camelot (rule: rebuilt areas replace their old rooms); re-point the barbershop mirror and the waiting room's `garden` door at Camelot's district (owner) |
| 3 | CLOSED 11-16 (the Astral Realm zone thread): Camelot's mirror opens on the Sea of Possibility's Mirror island and that island's mirror leads back; the Waiting Room's `garden` frame opens on Camelot's mirror too. | `…camelot_kingdom.mirror` <> `…lookingglass_realm.mirror` | done |
| 4 | Two Woods trails are one-way. Each arrives at a door that belongs to another link, so walking back puts you somewhere else. | Woods `lemuria` > Agartha (walk back = the Mountains); Woods `lodge` > the Lodge (walk back = Bohemian Grove) | give each its own return door, or drop the trail: the Mountains now own the Lemuria stair (mondo's call) |
| 3 | Camelot's mirror into the Astral Realm is one-way: the waiting room's way back opens on the old garden, not Camelot. | `…camelot_kingdom.mirror` | solved by no. 2 |
| 4 | Two Woods trails are one-way. Each arrives at a door that belongs to another link, so walking back puts you somewhere else. | Woods `lemuria` > Agartha (walk back = the Mountains); Woods `lodge` > the Lodge (walk back = Bohemian Grove) | give each its own return door, or drop the trail: the Mountains now own the Lemuria stair (mondo's call) | UPDATE 11-16: the Cavern's room has the return door now (`woods`, at the Lemuria Stair, back to the Woods' `lemuria`); the Woods' own door still has to name it (`at: 'woods'`, owner side, note on the board). |
| 4b | CHECKED 11-16 (the D.U.M.B. zone thread): all ten ways into the new D.U.M.B. room land on their own spot (the bake walks to each): the two bays, `area51_dumb`, `garage_motorpool`, `cave_dumb`, `dumb_astral`, the White Rooms' four. `links.dumb_cern` went (one room). The Desert's four doors to the White Rooms name the new room. | `site_prebuilt_dumb_base` | none |
| 5 | Retired rooms still carry doors (old Keep 4, old Clearing 5, old Flight Line 4 and others, 25 in all). Nobody can enter them, so it is clutter, not a bug. | 10 retired rooms | empty their door lists when their zone is next rebaked |
| 6 | `DOOR_HQ.retired` names two rooms that are already deleted (`…camelot_hall`, `…camelot_castle`). Harmless. | data.js | none needed |
| 7 | Three rooms have no door at all: the old Downtown (`…downtown_oldstreets`), the Bermuda island, the Fairy Forest glade. All three are PvP board sources, kept on purpose. | | none; listed so nobody "fixes" them |
| 8 | One HQ door arrives at a door id that does not exist: `records.tapes` > `observatorium@projector`. | DOOR HQ | add the arrival door or fix the id (owner, HQ) |
| 9 | Every one of the 76 links is still flagged `draft: true`. | `DOOR_HQ.links` | nothing, unless the flag is meant to end one day (question for mondo if it matters) |

Not a problem, for the record: the bay thresholds are one-way out of the bay rooms by design (`ring_m` / `ring_g` take
the way back).

### A3. Districts, and one file per district (added 2026-11-16)

Relayed to this thread as mondo's order of 2026-11-16: "every single zone needs to be like that [one file per district,
like Disaster City's `docs/disaster-city/districts/`]. now. so we can work in parallel". Set-up threads are splitting the
six built zones into `docs/areas/<zone>/districts/<letter>.js`; each replaces its zone's board row with one row per
district. State below is main at `b055c5b` (PR #1551); recheck with `ls docs/areas/*/districts`.

| Zone | Districts (letter in its layout json) | District files |
|---|---|---|
| Disaster City | S Southside, C Civic Center, F Financial, U University, H Hero Plaza, E Entertainment, I Industrial, R Sports + Culture, B Bayside, N The Hollywood Hills (file `N.js`, on the rows north of the plots; 11-16) (+ L, Q shared files) | YES, `docs/disaster-city/districts/` |
| The Woods | T The Redwood Trail, G The Ritual Ground, C The Clearing, M Dead Man's Cave | yes since 11-16: `docs/areas/woods/districts/C.js T.js G.js M.js` (areas-complexes.md "THE WOODS, THE DISTRICT FILES") |
| Camelot Kingdom | K The Castle, T The Village, N The Snowy Pines, F The Fairy Forest, L The Looking-Glass Garden, W The Forest | not yet |
| The Desert | R The Highway, C The Circus, W Western Town, A Area 51, G Giza | not yet |
| The Estate | C The Corn Fields, R The Ranch, H The Haunted House + Graveyard, L The Lake | not yet |
| The Mountains | N The North Pole village, P The Snowy Pass, K The Ski Lodge + slopes, S Mount Shasta, O Mount Olympus (H The Hollywood Hills moved to Disaster City as its district N, 11-16) | not yet |
| The Beach | S The Shore, H The Harbour, O The Ocean, T The Bermuda Triangle | not yet |
| The Sewers (PLAN) | W The Sewers, O The Old Workings, T The Running Tunnels | none: not built |
| The D.U.M.B. | K CERN, The Ring, P Level P3, S Sub-Level 7 (the pilot: 3 passes), R Research (with the White Rooms), C Command | yes since 11-16: `docs/areas/dumb/districts/K.js P.js S.js R.js C.js` (areas-complexes.md "THE D.U.M.B. ON PLOTS") |
| The Cavern | K The Cavern, H Hollow Earth, A Agartha | yes since 11-16: `docs/areas/cavern/districts/K.js H.js A.js` (areas-complexes.md "THE CAVERN ON PLOTS") |
| The Deep | C Atlantis, the Citadel (pilot: 3 passes), R Atlantis, the Rings, S The Sea Floor, T The Trench | not yet |
| Heaven + Hell + Vatican | Vatican: B The Basilica (PILOT, 4 passes), S The Square, P The Palace, C The Cloister, G The Gardens · K The Catacombs · Hell: R The Rim, D The Descent, L The Bowl, W The Walkways · Heaven: T The Stairway, A The Gate, F The Cloud Fields, Y The City | yes since 11-16: `docs/areas/afterlife/districts/<letter>.js` (areas-complexes.md "HEAVEN + HELL + VATICAN ON PLOTS") |
| Leylines | G Göbekli Tepe, B Bug Colony, S Stonehenge (the pilot, 5 passes), Y The Ley Line, T Babel, Z Tenochtitlan | S done; the other five: first build only, rows free |
| Outer Space | the Moon: M The Mare, C The Crater, F The Far Side · Mars: Y Cydonia, V The Canyon, R The Rover Bay · Saturn: H The Hexagon, G The Ring Shard · the Singularity: D The Drop, A The Accretion Rim | yes since 11-16: `docs/areas/space/districts/<letter>.js` (ten files, the letters unique across the four rooms) |
| Antarctica | H The Hull in the Ice, W The Ice Wall, C The Crevasse, S The Station (pilot: 3 passes), O The Polar Openings, F The Shelf Ice | yes since 11-16: `docs/areas/antarctica/districts/<H W C S O F>.js` |
| The Astral Realm | S The Sea of Possibility (16), L The Library of Unthought Things (10), N The Nightmare (10) | yes since 11-16: `docs/areas/astral/districts/S.js L.js N.js` (areas-complexes.md "THE ASTRAL REALM ON PLOTS") |

**Rule for every zone not yet on plots:** its FIRST PR lays down the plots, the districts and one empty file per
district (`docs/areas/<zone>/districts/<letter>.js`) with the bake tool reading them, and puts one row per district on
the board, so district threads can start side by side at once. No zone starts as one big layout file again.

---

## B. The layout: how the zones sit

The approved picture is LAYOUT 3 (`docs/plans/world-zones/world_layout.png`). Disaster City is the middle; its four edges
decide the rest.

### B1. What borders what, and whether the game agrees

| Side | Layout 3 says | DATA |
|---|---|---|
| North | The Mountains run east to west; the Hollywood Hills over the city; the North Pole far north-west | built: the Hills are the city's own north district (no door: the mountain road and the cove are ground), the Hills' west doors up to the range, Woods snowline, Camelot's sleigh road |
| North-west | The Vatican at the foot of the mountains, a gate into Civic Center, Hell under it, Heaven over it, Olympus above | the Pilgrim Stair and the Grand Stair exist (to the OLD Vatican and Heaven rooms). The Civic gate is a closed gate with no door behind it |
| West | The Woods on the city's forest edge, Camelot beyond | built; the only city > Woods way is the hidden storm drain |
| South-west | The Estate under the Woods, the Ranch meeting the Desert | Woods gate built. No way between the Estate and the Desert |
| South | The Desert down the highway; the D.U.M.B. under Area 51 | built: Exit 1 to the city, Hangar 18 down to the (OLD) D.U.M.B. |
| South-east | Leylines east of Giza | built 11-16: the robbers' tunnel lands on the new room's west wall, where the Ley Line starts |
| East | The Beach off Bayside, The Deep under the sea | built: the quay, the whirlpool down to the OLD Abyss |
| Under | Sewers under the city's south side, then the Cavern, which opens on the D.U.M.B., Hell, Leylines | all there as OLD rooms |
| Far south | Antarctica | reached only from underground and the ship |
| Off the map | DOOR HQ, Outer Space, the Astral Realm | as drawn |

So the surface ring (Mountains, Woods, Camelot, Estate, Desert, Beach, city) is built and joined. **Everything still on
old rooms is below, above or beyond that ring**: the underground (Sewers, Cavern, D.U.M.B., Hell), the sky (Vatican,
Heaven), the sea floor (The Deep), the far east (Leylines), and the three off-map places.

**What each zone SHOWS past its line** (the land, the sky landmarks) against this table: `docs/plans/world-edges/edges-plan.md` (2026-11-16, the edges
thread). The Desert's sides and the city's Cove are fixed; the Mountains, the North Pole, the Woods, Camelot and the Estate are listed there, not built.

### B2. What is inconsistent or missing, with a fix each

1. **The underground plans are out of date.** The Sewers and Cavern plan pictures were drawn before the city's district
   move; their exits were never re-pointed (the memory file's own TODO). Fix: redraw `sewers_plot_plan.png` so its doors
   come up where the built city has them (the gutter, Church strip and Canal walk in Southside's south-west; the Pump
   court and drowned manhole in Industrial's south-east; the metro stair), then the Cavern's.
2. **Two finished surface zones point into old rooms on their far side.** The Mountains reach the old Vatican and old
   Heaven; the Beach reaches the old Abyss; the Desert reaches the old D.U.M.B. (Leylines is built since 11-16: its tunnel lands in the new room). Not broken, but each
   is the seam where a plot-built place drops you into a room at the old scale. Fix: only by building those zones.
3. **The Looking-Glass Garden stands twice** (A2 no. 2). Fix: retire the old room into Camelot.
4. **The Lodge and Bohemian Grove are not folded in.** The plan puts them inside Financial and the Woods; in the data
   they are still two old rooms carrying four hidden ways. Fix: fold them in (city + Woods, owner) and re-home their ways,
   or mondo says they stay as they are.
5. **The Strip is still a place.** The plan makes its casino and chapel the insides of Entertainment's buildings. Fix:
   re-point `link_downtown_strip` / `link_streets_strip` at those buildings and keep the boulevard as a PvP board.
6. **The Estate's Ranch touches the Desert on the map but no way joins them.** Fix: a gate or road between the Ranch and
   the Desert's highway (both rooms are the second side's), or leave it a border. mondo's call.
7. **The Vatican gate in Civic Center is a gate to nothing** until the Vatican is built. Nothing to do before then.
8. **Outer Space has one way in that the plan does not want as the first**: the ship docks at Antarctica; ZONES_PLAN's
   default is Hangar 18. Open question below.
9. **The zone list and the map disagree** (A1, DATA). Fix: once mondo confirms the merges, rewrite the zone-name line in
   owner-rules.md §2 to the real set and give Outer Space and Antarctica a hub row.

---

## C. Which zone next

### C1. What was weighed

- **His rules:** every area is plot-built; each zone needs its own plot plan picture and his explicit OK before any build;
  a rebuilt area retires its old rooms in the same change.
- **Not built:** The Sewers, The Cavern, The D.U.M.B., Heaven + Hell + Vatican, Leylines, The Deep, Outer Space,
  Antarctica, The Astral Realm. All nine are `free` on the board.
- **Who holds the neighbours** (this thread is on the second side): the Estate, the Desert, the Mountains, the Beach
  and Civic Center are held by sibling threads on this account, which can be told directly. Disaster City, the Woods,
  Camelot and DOOR HQ are the owner side's: this side cannot edit their rooms or bake tools, only leave a note on the
  board. So a zone whose doors land in owner rooms costs a board note and a wait; one whose doors land in second rooms
  does not.
- **Waiting already:** five built zones wait for mondo's look; Camelot's next four pieces, the HQ elevator and several
  city districts wait for his answers. A new zone adds a sixth thing to look at.
- **What unlocks most:** counted as ways into zones that are already built on plots.

| Zone | Plots | Ways into built zones | Neighbour held by | Blocked by |
|---|---|---|---|---|
| The Sewers | 16 | 7 (city x3, Woods, HQ x3) + the Strip, Cyberpunk, stadium | owner (the city) | its plan picture must be redrawn for the moved districts |
| Heaven + Hell + Vatican | 48 in 3 rooms | 5 (Olympus x2, Camelot's sky castle, HQ painting, the Civic gate) | second (Mountains, Civic) | the sky castle waits mondo; two neighbours to coordinate |
| The D.U.M.B. | 36 | 2 (Hangar 18, HQ garage) | second (Desert) | the White Rooms question (the plan moved them down; the Desert kept them up) |
| The Deep | 40 | 3 (the whirlpool, the Dutchman, Room H-20) | second (Beach) | BUILT 11-16 (areas-complexes.md "THE DEEP ON PLOTS"); no way to Area 51 (mondo); `world_state_map.png` not redrawn for it yet |
| The Cavern | 36 | 3 (HQ dungeon, Estate wells) | second (Estate) | wants the Sewers first (its main way in); plan exits out of date |
| Leylines | 63 | BUILT 11-16 | second | five districts wait their threads; the Bug Colony needs models |
| The Astral Realm | 36 | 3 (HQ, Camelot mirror, attic) | owner / second | A2 no. 2 first |
| Outer Space | 144 | 0 walked (HQ observatorium only) | | where the ship leaves from; flying is a new system |
| Antarctica | 12 | 0 | | story: the foyer reveal comes late |

### C2. The ranked shortlist

1. **The Sewers (recommended).** It is the smallest zone in the plan (16 plots) and it has more doors into built places
   than any other unbuilt zone: three city doors, the Woods drain, three HQ ways. It is also the gate to the whole
   underground: Woods > Sewers > Cavern > D.U.M.B. / Hell. The first quest's lift ride shows the Sewers first on the
   way down. Cost of entry: redraw its plan for the moved districts, show mondo, wait for his OK. Its first PR sets up
   three district files (W, O, T) per A3, so three threads can build at once. The catch: every one
   of its doors lands in an owner-side room (the city, the Woods, DOOR HQ). The old rooms can be retired so those doors
   still arrive in the new room, but landing each at its matching manhole needs the owner side's bake tools, by a board
   note, or mondo hands the Sewers to an owner thread.
2. **Heaven + Hell + Vatican.** The most visible gap: the Mountains' two stairs, the city's Civic gate and Camelot's
   sky castle all end at it. Three rooms make it the bigger job, but its main neighbours (the Mountains, Civic Center)
   are sibling threads on this side; only the sky castle and the HQ painting are the owner side's.
3. **The D.U.M.B.** The Door Agent's own point of entry, behind the HQ garage and under the built Area 51. Needs the
   White Rooms answer; the Desert's holder is a sibling thread on this side.

After those: the Cavern (straight after the Sewers), The Deep (once mondo has seen the Beach), Leylines, the Astral
Realm, Antarctica, Outer Space last.

### C3. Questions only mondo can answer

1. The pick: The Sewers next? (Then a redrawn plot plan picture comes first, for his OK.)
2. His stated goal is a PvP demo plus the first quest's polish. Does a new zone go ahead now, or after the five built
   zones have had his look?
3. The Sewers: stay their own zone by name, as on his list, or count as Disaster City's lower level, as the world plan
   proposes? (Either way one room of 16 plots.)
4. The old Looking-Glass Garden: retire it into Camelot's district? The Lodge and Bohemian Grove: fold into Financial
   and the Woods as the plan says, or leave them?
5. The Strip: its casino and chapel into Entertainment, the boulevard kept only for PvP?
6. Still open from layout 3: the Ice Wall round the world's rim; The Deep to Area 51; where the Spaceship leaves from
   (Hangar 18, Antarctica, or both).
7. A way between the Estate's Ranch and the Desert, or only a border?

---

## D. mondo's answers of 2026-11-16 (after the survey) and what was started

- The eight zones still on old rooms get a thread each and are REDESIGNED on plots and districts, not ported
  (`docs/plans/ZONE_THREAD_BRIEF.md` holds his words and the method).
- The White Rooms go to The D.U.M.B. The Deep is an underwater room. NO way between The Deep and Area 51.
- A door from Camelot's Looking-Glass Garden to the Astral Realm's Sea of Possibility. BUILT 11-16 (the mirror, two-way).
- Where the Spaceship leaves from and how the player reaches it: undecided, "let's just get the world built".
- Antarctica as the late-game reveal is only a possibility: build it like any zone.
- Exits may move with a redesign ("it's not that big of a deal"). New models come after, from the threads' lists
  (`docs/plans/MODEL_WISHLIST.md` is the first collected list).
- Earlier the same day: the Hollywood Hills became Disaster City's district N; The Sewers were built (five districts);
  every district of every built zone got up to five passes (`docs/plans/DISTRICT_THREAD_BRIEF.md`).
- **Outer Space built (11-16, the zone thread):** four rooms, one a world, on plots (plan 3); the Spaceship untouched. Door check: every bay, collar course and link lands at its own door in the new rooms; `hqWorldGraph()` has no edge into the four retired space rooms. Where the ship leaves from is still open; flying it is listed, not built (areas-complexes.md "OUTER SPACE ON PLOTS").

### Heaven + Hell + Vatican is on plots (2026-11-16, the zone thread)
- Built as four rooms (plan 2, `docs/plans/world-zones/heaven-hell-vatican_plot_plan_2.png`): rows A1 and A3 above are updated. B2's item 2 is half closed: the Mountains' two
  stairs now end in the NEW Vatican and the NEW Heaven. Item 7 stands as it was, from the other side: the Vatican's gate is built, in its east wall, CLOSED; the link is the
  Disaster City holder's to add (a board note names the place).
- THE DOOR CHECK for this zone (`hqWorldGraph` + each room's doors read after the bake): every one of the seven links and three bay doors resolves to a room that exists, both
  ways; the Vatican and its Catacombs are joined by two door pairs (`crypt` <> `stair`, `well` <> `well`). Loose ends: the Cavern's end of `cave_hell` still stands in the old
  vent room's frame until the Cavern thread re-points it (their end; a board note); `skycastle_stair`'s far end is Camelot's old sky castle room (owner side, waits mondo).

## ONE WORLD, THE TEST SLICE IS BUILT (2026-11-17)
The first zones stand at their One World (v13) places: the Clearing, Dead Man's Cave (the dry creek), the Corn Fields with County Lane, County
Lane's road, the wild link L8 and the Lake are six rooms of their own on the world grid (data.js `room.world`). The Woods' old room id is the
Redwood Trail + the Ritual Ground now and the Estate's is the Haunted House + the Ranch (6 x 3 plots each, not moved, joined to the slice by
interim doors). The Stair lands in the Clearing (`hubs.woods.room`). Sections A and B above describe the 36-plot rooms as they were on 11-16:
for these two zones read `docs/plans/one-world/TEST_SLICE_REPORT.md` and areas-complexes.md "ONE WORLD, THE TEST SLICE" instead.

## ONE WORLD, BUILT (2026-11-17, BUILD_PLAN phase 5: the whole-world pass)
Every zone (phase 3), every route, walk and island (phase 4) stands at its One World (v13) place and the whole-world pass has walked the seams.
Sections A to D above are the 11-16 world (zones behind doors) and are HISTORY; this section is the world as it stands. The plan and its sheets:
`docs/plans/one-world/` (README, BUILD_PLAN, plots.json). The pass's own notes: areas-complexes.md "ONE WORLD PHASE 5".

**How the world is walked.** A plot is 42 m; a place's corner is given in plots, x east and y south, the city's north-west corner near 0,0.
Two places that touch are joined by a ROAD or TRAIL that runs off the edge: you walk on, one loading card, and stand on the same road on the
other side (seam doors `ow_v_<x>_<y>` / `ow_h_<x>_<y>`, the same id on both sides). What you see past an edge is the neighbour's ground
(`terrain.edges.world`). The underground (Sewers, Catacombs, Hell, the tunnels, the Cavern, Agartha, the D.U.M.B.) lies under the surface at the
same plot numbers and is reached by stairs, wells, gutters and lifts; the Deep is under the sea, reached by the Beach's submarine and the Bermuda
upwelling; Heaven is over the Vatican (the observatory, the Pilgrim cloud from Olympus); the islands and Antarctica are reached by boat; the Astral
Realm and the Internet by a screen in the D.U.M.B.; Outer Space by the rocket. The map's GO to a zone lands at that zone's hub place
(`DOOR_HQ.hubs`), and an old save in a room that no longer exists lands in the room that replaced it (`DOOR_HQ.retired`).

**The long walks, in loading cards** (shortest way by road, phase 5): Camelot to the Beach 5 (the Old Road, the Vatican, the River Road, the city,
the harbour); Camelot to Giza 11 by the south (Clearing, Corn Fields, County Lane, the Ranch, Ranch Road, Western Town, the Desert Highway, the
Circus, the Highway again); the Snowy Pass (Ski Lodge) to Area 51 11; Stonehenge to the North Pole 7; the North Pole to Antarctica 4 (the Frozen
Sea, the Looking-glass Garden's boat, Pirates' Cove, the boat south).

**Joined in phase 5** (two road rooms that belong together and are smaller than the city = one room): the Polar Trail (`site_ow_r5`, was two),
the Coast Road (`site_ow_r10`, was two), the River Road + the Shasta Road (`site_ow_r1`, R2 folded in). Districts of one zone were NOT joined:
measured memory of a single district is already at the 1.4 GB line (the Ranch, Western Town, Area 51). **Taken away in phase 5** (stand-in doors
from before the routes): Shasta to the Hills and to the Woods, the Redwood Trail to Shasta, the Vatican's Pilgrim Stair to Olympus, the North
Pole's sleigh door to Camelot. Kept on purpose (story doors, not stand-ins): the lodge painting to Olympus, the Grove's lodge door, the Ranch's
Room 1954, the looking-glass / dead tree pair, the wells.

**Every place, where it stands, how you leave it** (written by the pass from data.js; plots x east, y south):

**DISASTER CITY**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| DISASTER CITY | `site_prebuilt_downtown_streets` | x 0..16, y -3..14 | 183 | THE RIVER ROAD (walk on); THE HARBOUR (walk on, the Long Pier); THE COAST ROAD (walk on); DISASTER CITY (a door); THE RANCH (a door); THE RITUAL GROUND (a door); THE BADLANDS HIGHWAY (road); THE VALLEY ROAD (road); THE CLEARING (gutter); MOUNT OLYMPUS (painting); + 8 doors to insides / DOOR HQ |

**HEAVEN + HELL + VATICAN**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| HEAVEN | `site_prebuilt_heaven_plots` | ABOVE THE VATICAN | 26 | MOUNT OLYMPUS (cloud); THE VATICAN (cloud); + 2 doors to insides / DOOR HQ |
| THE VATICAN | `site_prebuilt_vatican_plots` | x -12..-7, y -9..-3 | 33 | THE RIVER ROAD (a trail gap); THE OLD ROAD (a trail gap); THE PILGRIM WAY (a trail gap); THE CATACOMBS (a door); HEAVEN (telescope); + 2 doors to insides / DOOR HQ |
| THE CATACOMBS | `site_prebuilt_vatican_under` | under, x -10..-8, y -5..-4 | 6 | THE VATICAN (a door); THE TUNNEL-WAY TUNNEL (a trail gap); HELL (a door) |
| HELL | `site_prebuilt_hell_plots` | under, x -10..-7, y -10..-7 | 16 | THE CATACOMBS (a door); THE CAVERN (tunnel); + 1 door to insides / DOOR HQ |
| THE RIVER ROAD | `site_ow_r1` | x -6..1, y -14..-3 | 38 | THE VATICAN (walk on); DISASTER CITY (walk on); MOUNT SHASTA (walk on) |

**THE MOUNTAINS**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE NORTH POLE | `site_prebuilt_northpole_plots` | x 0..3, y -28..-25 | 16 | THE POLAR TRAIL (walk on); THE FROZEN SEA (trail); + 2 doors to insides / DOOR HQ |
| THE SKI LODGE · THE SNOWY PASS | `site_prebuilt_shasta_ow_lodge` | x -23..-14, y -22..-14 | 29 | THE TRAIL (a trail gap); MOUNT OLYMPUS (a trail gap); THE TRAIL (walk on); THE POLAR TRAIL (walk on) |
| MOUNT OLYMPUS | `site_prebuilt_shasta_ow_olympus` | x -14..-5, y -18..-13 | 19 | THE SKI LODGE (a trail gap); MOUNT SHASTA (walk on); THE PILGRIM WAY (a trail gap); HEAVEN (cloud); DISASTER CITY (painting); + 1 door to insides / DOOR HQ |
| MOUNT SHASTA | `site_prebuilt_shasta_ow_shasta` | x -4..2, y -21..-15 | 20 | MOUNT OLYMPUS (walk on); THE RIVER ROAD (a trail gap); AGARTHA (a door); + 1 door to insides / DOOR HQ |
| THE PILGRIM WAY | `site_ow_r3` | x -11..-9, y -13..-10 | 10 | THE VATICAN (a trail gap); MOUNT OLYMPUS (a trail gap) |
| THE POLAR TRAIL | `site_ow_r5` | x -13..-1, y -27..-21 | 36 | THE SKI LODGE (walk on); THE NORTH POLE (walk on) |

**THE WOODS**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE CLEARING | `site_prebuilt_fairy_forest_ow_clearing` | x -17..-6, y 0..4 | 19 | THE CORN FIELDS (a trail gap); THE OLD ROAD (a trail gap); THE RITUAL GROUND (a trail gap); THE TRAIL (a trail gap); THE VALLEY ROAD (a trail gap); THE TUNNEL-WAY TUNNEL (well); DISASTER CITY (trail); DISASTER CITY (trail); + 3 doors to insides / DOOR HQ |
| THE REDWOOD TRAIL | `site_prebuilt_fairy_forest_ow_redwood` | x -17..-16, y -9..-2 | 9 | AGARTHA (trail); THE OLD ROAD (a trail gap); THE TRAIL (a trail gap) |
| THE RITUAL GROUND | `site_prebuilt_fairy_forest_ow_ritual` | x -22..-17, y 2..10 | 18 | THE FOREST (a trail gap); THE CLEARING (a trail gap); THE HAUNTED HOUSE (a trail gap); DISASTER CITY (trail); + 2 doors to insides / DOOR HQ |
| THE TRAIL · THE SNOWLINE TO THE TREE LINE | `site_ow_l3` | x -17..-17, y -14..-10 | 5 | THE REDWOOD TRAIL (a trail gap); THE SKI LODGE (a trail gap) |
| THE TRAIL · WEST TO CAMELOT | `site_ow_l4` | x -19..-17, y 0..0 | 3 | THE CLEARING (a trail gap); THE FAIRY FOREST (trail) |
| THE VALLEY ROAD | `site_ow_r6` | x -12..-1, y 3..5 | 26 | THE CLEARING (walk on); DISASTER CITY (road) |

**CAMELOT KINGDOM**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| CAMELOT KINGDOM | `site_prebuilt_camelot_kingdom` | x -29..-24, y -3..2 | 36 | THE SNOWY PINES (a trail gap); THE LOOKING-GLASS GARDEN (a trail gap); THE FAIRY FOREST (a trail gap); THE FOREST (a trail gap); THE OLD ROAD (walk on); THE STONE PATH (a trail gap); + 7 doors to insides / DOOR HQ |
| THE SNOWY PINES | `site_prebuilt_camelot_ow_pines` | x -27..-24, y -10..-4 (three plots wide since 11-20) | 22 | CAMELOT KINGDOM (a trail gap); THE TRAIL (a trail gap) |
| THE LOOKING-GLASS GARDEN | `site_prebuilt_camelot_ow_garden` | x -33..-30, y -1..1 | 6 | THE ASTRAL REALM (a door); CAMELOT KINGDOM (a trail gap); THE FROZEN SEA (boat); PIRATES' COVE (boat); + 1 door to insides / DOOR HQ |
| THE FAIRY FOREST | `site_prebuilt_camelot_ow_fairy` | x -23..-20, y -1..2 (13 plots since 11-20) | 13 | CAMELOT KINGDOM (a trail gap); THE TRAIL (trail) |
| THE FOREST | `site_prebuilt_camelot_ow_forest` | x -27..-23, y 3..7 (three plots wide since 11-20) | 21 | THE RITUAL GROUND (a trail gap); CAMELOT KINGDOM (a trail gap) |
| THE TRAIL · THE PINES TO THE SKI LODGE | `site_ow_l6` | x -25..-23, y -16..-11 | 8 | THE SNOWY PINES (a trail gap); THE SKI LODGE (walk on) |
| THE STONE PATH | `site_ow_r12` | x -30..-28, y -6..-4 | 8 | STONEHENGE (a trail gap); CAMELOT KINGDOM (a trail gap) |
| THE OLD ROAD | `site_ow_r4` | x -23..-13, y -5..-1 | 26 | CAMELOT KINGDOM (walk on); THE VATICAN (walk on); THE REDWOOD TRAIL (a trail gap); THE CLEARING (a trail gap) |

**THE ESTATE**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| COUNTY LANE · THE LAKE | `site_prebuilt_skinwalker_ow_lake` | x -14..-10, y 10..17 | 25 | THE CORN FIELDS (walk on); THE RANCH (walk on) |
| THE RANCH ROAD | `site_ow_r8` | x -10..-3, y 20..25 | 23 | THE RANCH (walk on); WESTERN TOWN (walk on) |
| THE CORN FIELDS | `site_prebuilt_skinwalker_ow_corn` | x -14..-13, y 5..10 | 12 | THE CLEARING (a trail gap); COUNTY LANE (walk on); THE WEST TUNNEL (well) |
| THE HAUNTED HOUSE | `site_prebuilt_skinwalker_ow_house` | x -22..-20, y 11..16 | 9 | THE RITUAL GROUND (a trail gap); + 2 doors to insides / DOOR HQ |
| THE RANCH | `site_prebuilt_skinwalker_ow_ranch` | x -12..-10, y 18..22 | 10 | COUNTY LANE (walk on); THE RANCH ROAD (walk on); DISASTER CITY (a door); + 1 door to insides / DOOR HQ |

**THE DESERT**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE CIRCUS | `site_prebuilt_area51_ow_circus` | x 6..8, y 21..23 | 9 | THE DESERT HIGHWAY (walk on); THE DESERT HIGHWAY (walk on); THE BADLANDS HIGHWAY (walk on); + 2 doors to insides / DOOR HQ |
| WESTERN TOWN | `site_prebuilt_area51_ow_town` | x -4..-1, y 26..29 | 16 | THE DESERT HIGHWAY (walk on); THE RANCH ROAD (walk on); THE DESERT HIGHWAY (walk on) |
| AREA 51 | `site_prebuilt_area51_desert` | x 2..5, y 33..36 | 16 | THE D.U.M.B. (a door); THE DESERT HIGHWAY (walk on); THE DESERT HIGHWAY (walk on); + 1 door to insides / DOOR HQ |
| GIZA | `site_prebuilt_area51_ow_giza` | x 13..16, y 29..32 | 16 | THE DESERT HIGHWAY (walk on); THE DESERT HIGHWAY (walk on); THE COAST ROAD (walk on); THE DELTA CAUSEWAY (walk on); LEYLINES (a door); + 4 doors to insides / DOOR HQ |
| THE DELTA CAUSEWAY | `site_ow_r11` | x 17..20, y 31..33 | 8 | GIZA (walk on); LEYLINES (walk on) |
| THE BADLANDS HIGHWAY | `site_ow_r9` | x 6..7, y 12..20 | 18 | THE CIRCUS (walk on); DISASTER CITY (road) |
| THE DESERT HIGHWAY | `site_ow_dh1` | x -2..5, y 22..25 | 20 | THE CIRCUS (walk on); WESTERN TOWN (walk on) |
| THE DESERT HIGHWAY | `site_ow_dh2` | x -2..1, y 30..34 | 14 | WESTERN TOWN (walk on); AREA 51 (walk on) |
| THE DESERT HIGHWAY | `site_ow_dh3` | x 6..12, y 31..34 | 18 | AREA 51 (walk on); GIZA (walk on) |
| THE DESERT HIGHWAY | `site_ow_dh4` | x 9..14, y 22..28 | 22 | GIZA (walk on); THE CIRCUS (walk on) |

**THE BEACH**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE HARBOUR (the Beach's sea room; no shore since 11-20) | `site_prebuilt_bermuda_beach` | x 12..19, y 2..11 | 80 | DISASTER CITY (walk on, the Long Pier); THE VOLCANO ISLAND (boat); LEYLINES (boat); THE BERMUDA TRIANGLE (boat); + 1 door to insides / DOOR HQ |
| THE BERMUDA TRIANGLE | `site_prebuilt_bermuda_ow_triangle` | x 32..40, y 0..6 | 63 | THE DEEP (whirlpool); THE BEACH (boat); + 2 doors to insides / DOOR HQ |
| THE VOLCANO ISLAND | `site_prebuilt_bermuda_ow_volcano` | x 22..27, y -19..-14 | 36 | THE BEACH (boat); THE FROZEN SEA (boat) |
| PIRATES' COVE | `site_prebuilt_bermuda_ow_cove` | x -31..-27, y 30..33 | 20 | THE LOOKING-GLASS GARDEN (boat); ANTARCTICA (boat) |
| THE FROZEN SEA | `site_prebuilt_bermuda_ow_frozen` | x -1..4, y -31..-29 | 18 | THE VOLCANO ISLAND (boat); THE LOOKING-GLASS GARDEN (boat); THE NORTH POLE (trail) |
| THE COAST ROAD | `site_ow_r10` | x 15..17, y 12..28 | 38 | DISASTER CITY (walk on, the port quay's south end; since ONE BEACH 11-20); GIZA (walk on) |

**LEYLINES**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| LEYLINES · THE LINE | `site_prebuilt_gobekli_ow_line` | x 19..30, y 29..31 | 18 | LEYLINES (walk on); THE DELTA CAUSEWAY (walk on); GIZA (a door); + 1 door to insides / DOOR HQ |
| LEYLINES · BABEL + TENOCHTITLAN | `site_prebuilt_gobekli_ow_babel` | x 28..34, y 29..36 | 29 | LEYLINES (walk on); AGARTHA (a door); ANTARCTICA (boat); THE BEACH (boat); + 2 doors to insides / DOOR HQ |
| STONEHENGE | `site_prebuilt_gobekli_ow_henge` | x -31..-29, y -9..-7 | 9 | THE STONE PATH (a trail gap); + 1 door to insides / DOOR HQ |
| BUG COLONY (moved 12-24, beside the Woods) | `site_prebuilt_fairy_forest_bugs` + inside `site_prebuilt_fairy_forest_nest` | x -22..-18, y -7..-3 | 25 | THE OLD ROAD (walk on); THE REDWOOD TRAIL (walk on); the Long Tunnel (from the nest) |

**ANTARCTICA**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| ANTARCTICA | `site_prebuilt_antarctica_plots` | x 0..5, y 46..51 | 36 | AGARTHA (a door); THE CAVERN (a door); PIRATES' COVE (boat); LEYLINES (boat); + 2 doors to insides / DOOR HQ |

**THE SEWERS**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| DISASTER CITY · THE SEWERS | `site_prebuilt_downtown_underworld` | under, x 1..17, y 1..16 | 65 | DISASTER CITY (a door); THE D.U.M.B. (a trail gap); THE DEEP (a trail gap); THE TUNNEL-WAY TUNNEL (a trail gap); THE CLEARING (a door); THE CAVERN (a door); + 4 doors to insides / DOOR HQ |

**THE CAVERN**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE CAVERN | `site_prebuilt_hollow_earth_cavern` | under, x -8..-3, y 7..12 | 24 | THE WEST TUNNEL (a trail gap); THE TUNNEL-WAY TUNNEL (a trail gap); ANTARCTICA (a door); DISASTER CITY (a door); HELL (tunnel); THE D.U.M.B. (a door); + 3 doors to insides / DOOR HQ |
| AGARTHA | `site_prebuilt_hollow_earth_ow_agartha` | under, x -19..-15, y -12..-9 | 15 | THE REDWOOD TRAIL (trail); THE LONG TUNNEL (a trail gap); MOUNT SHASTA (a door); ANTARCTICA (a door); LEYLINES (a door); + 1 door to insides / DOOR HQ |
| THE WEST TUNNEL | `site_prebuilt_hollow_earth_ow_west` | under, x -15..-9, y 2..12 | 18 | THE CAVERN (a trail gap); THE LONG TUNNEL (a trail gap); THE CORN FIELDS (well) |
| THE LONG TUNNEL | `site_prebuilt_hollow_earth_ow_long` | under, x -15..-15, y -8..1 | 10 | THE WEST TUNNEL (a trail gap); AGARTHA (a trail gap) |
| THE TUNNEL-WAY TUNNEL | `site_prebuilt_hollow_earth_ow_tunnelway` | under, x -9..0, y -4..9 | 34 | THE CAVERN (a trail gap); DISASTER CITY (a trail gap); THE CATACOMBS (a trail gap); THE CLEARING (well) |

**THE D.U.M.B.**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE D.U.M.B. | `site_prebuilt_dumb_base` | under, x 0..6, y 11..17 | 49 | DISASTER CITY (a trail gap); AREA 51 (a door); THE ASTRAL REALM (screen); THE INTERNET (screen); THE CAVERN (a door); + 6 doors to insides / DOOR HQ |

**THE DEEP**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE DEEP · ATLANTIS + THE TRENCH | `site_prebuilt_atlantis_deep` | under, x 35..42, y 1..16 | 31 | THE DEEP (a door); + 2 doors to insides / DOOR HQ |
| THE DEEP · THE SEA FLOOR | `site_prebuilt_atlantis_ow_floor` | under, x 18..20, y 5..7 | 9 | THE DEEP (a door); DISASTER CITY (a trail gap); THE BERMUDA TRIANGLE (upwelling); + 1 door to insides / DOOR HQ |

**OUTER SPACE**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| OUTER SPACE | `site_prebuilt_moon_plots` | THE SOLAR SYSTEM | 600 | ; + 17 doors to insides / DOOR HQ |

**THE ASTRAL REALM**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE ASTRAL REALM | `site_prebuilt_lookingglass_realm` | off the map | 45 | THE LOOKING-GLASS GARDEN (a door); THE D.U.M.B. (screen); + 4 doors to insides / DOOR HQ |

**THE INTERNET**

| Place | Room id | Where it stands (plots: x east, y south) | Plots | Ways out |
|---|---|---|---|---|
| THE INTERNET | `site_prebuilt_internet_web` | BESIDE THE ASTRAL REALM | 71 | THE D.U.M.B. (screen) |

**Known and left** (phase 5, for mondo to rule on): the city's own horizon (north mountains, west forest, south desert) and the Beach's and
Antarctica's are still hand-set, not the neighbours' ground (the row "THE WORLD'S EDGES" on claims.md holds them); the Shasta Road's old stubs in
the Hills and on Shasta, the Pilgrim Stair's foot on Olympus and the Pole's south sleigh road end without a door now; Giza's east road arrives
3.7 m from the Great Pyramid's foot; the Beach's and Leylines' zone sheets on the map span far islands.

**2026-11-18, THE ESTATE IS ONE PLACE**: the Corn Fields, County Lane, the Lake and the Ranch rows in the table above are one room now,
`site_prebuilt_skinwalker_ow_lake` (THE ESTATE, x -14..-9, y 5..23, 47 plots); ways out: the Clearing (the Woods Gate, north), the Ranch Road (east),
the well, the lodge door, the stable door. See areas-complexes.md "A ZONE'S DISTRICTS ARE ONE PLACE".



## THE DOOR AUDIT (2026-11-18, owner side; mondo's order and his OK the same day)

mondo: "I think there are too many connections and ways out of DOOR HQ ... a lot of those doors were placed before we did this whole one world
map rework. Like all of these bay doors I want gone, they just look like random doors in the middle of areas and they all have this ugly frame
around them, and you don't have to work for them at all because they are just out in the open. Secret doors/shortcuts should be hard to find or
mundane and hard to spot, like a random janitor's closet down a sideway in a building, or a random bathroom in a building, or down a small side
trail that wouldn't get noticed at first glance, or somewhere where it is hard to reach vertically or at the end of a maze ... I just really want
to tighten them up and only have the necessary ones and ones that make the most logical sense." On the list below: "looks good".

**The count before:** 54 ways out of DOOR HQ (36 bay doors + 18 others); 84 door ends went in all (88 with old Cyberpunk City's own).

**THE RULES (they bind every zone and every thread):**
1. One World is WALKED: roads, trails, boats, and stairs or wells down to what lies underneath. A door that jumps across the map is not built.
2. DOOR HQ has three public ways out: the Stair (the Woods), the Taxi (Disaster City), the Subway (the train to the platform under Downtown).
   `HQ_EXIT_RULES.open` names them.
3. No bay doors, at either end. Nothing is earned by stabilizing a site any more (mondo: "We aren't really doing the stabilizing a site
   anymore, so nothing"): no threshold in the Containment Ring, no Otto ceremony (`HQ_EARNED_DOOR_RULES.thresholds / entries: false`).
4. A secret is never a free-standing door (every free door wears the same frame). It is a closet, a manhole, a well or a hatch in a real wall,
   down a side way or at the end of a maze.

**How it is built (data.js; nothing was deleted, one line brings a way back):**
- `DOOR_HQ.cut.links` = link rows that are never live (`hqLinkLive`): no door at either end, no line on the map. `DOOR_HQ.cut.doors` = door
  rows dropped from their rooms at load (`hqApplyCutDoors`), both ends of a pair. `DOOR_HQ.cut.scenery` = cut link ends whose way is the
  room's own furniture and is still DRAWN, with nothing to press (`hqApplyCutScenery` -> `room.wayProps` -> three-renderer.js
  `_hqBuildDoors` / `_hqBuildWay` `door.inert`): the Bureau's painting, the barber's mirror, the Observatory's screen, the garden's well, the
  mall's time machine, the two hearths (the Haunted House hall, the North Pole), the attic's screen.
- The bay doors: `hqApplySiteEntries` makes no door; a `DOOR_HQ.siteRooms.entry` row is now only the site's ROOM and its LANDING SPOT
  (`hqSiteEntry`: 2.4 m out from where a free door stood, the room's spawn for a wall one). **Every zone tool still writes and checks its
  entry rows and its link rows exactly as before: do not remove them from a tool.** `hqSiteEarned` is false for every site but Room 64.
- The link rows, the baked door rows and the tools are untouched on purpose, so a rebake neither fails nor brings a cut door back.
- Old Cyberpunk City (`site_prebuilt_cyberpunk_streets`, `_noodle`) is in `DOOR_HQ.retired` (to Disaster City): its four ways in are cut; it
  stands only as the fight board's source. The new Cyberpunk City is a reskin of the whole Disaster City (its own plan thread). The plan: `docs/plans/cyberpunk-city/PLAN.md` (11-18, waits his answers).
- New link `tunnel_downtown`: the train at DOOR HQ's platform (`tunnel`) to the platform under Downtown (`site_prebuilt_downtown_subway`)
  and back; both trains stand where they stood.

**The ways out of DOOR HQ now (7 doors):** the Stair `woodstair` > the Clearing · the Taxi `garage` > Disaster City · the Train `tunnel` >
the Downtown platform · the platform's Track `tunnel` > the Sewers' Running Tunnels (the subway's own tunnel) · SECRETS: the Dungeon's fourth
wall > the Sewers' holding cells, the Garage ramp > the D.U.M.B. motor pool, the Dream Lab's screen > the Astral Realm's waiting room.

**Cut, out of DOOR HQ:** the Bureau painting (Vatican), the barbershop mirror (Looking-Glass Garden), the Infinity Pool weir (Bermuda
Triangle), the plunge pool (the Dutchman's hold), the Observatory screen (Outer Space), the garden well (Sewers), the Dungeon's moving wall
(the Cavern), Room 333's chalk circle (Ritual Ground), the Tunnel's storm drain (the Clearing), the Tunnel's Room 1893 and the Mandela Room's
mirrors (both to the Circus, and both stood open from the first minute against the two-exits rule of 09-29), the train to old Cyberpunk.

**Cut, jumps across the map:** the Members club's painting (Mount Olympus), back door (the Estate) and tunnel (Ritual Ground); the city gutter
to the Clearing; the dead tree (Ritual Ground <> Camelot's Forest: they touch by a trail); the Redwood Trail's Lemuria trail to Agartha (Mount
Shasta's hidden adit stays); the mall time machine and the Downtown platform's train to old Cyberpunk; Area 51 <> the D.U.M.B. is two ways now
(the floor lift, the hidden vent; the white door, the yard gate and the storm drain went); Antarctica <> the Cavern is one (the Polar Opening;
the Admiral's Tunnel went); the Haunted House keeps the cellar well and the wardrobe (the hearth and the attic screen went).

**Checked on the door graph after the cuts** (`hqWorldGraph`, retired rooms dropped): every live place is reached from DOOR HQ and has a way
back (the Bermuda island has no door, as before: a board source); no live door leads into a retired room; no bay door stands in any room.
Outer Space is reached only by the Spaceship now, boarded at the hull in the Antarctic ice.

**NOT DONE, for the zone threads (each in its own district file / tool, when that zone is next worked):** the dressing that was built round a
door that is gone still stands and should be reworked or taken away where it reads as a door: the D.U.M.B.'s freight-lift cage (P.js,
`ctx.way('bay')`), Giza's stone mouth for the Tomb Door (G.js), Camelot's portcullis bay in the south forest (W.js: also the room's spawn),
Olympus' amphitheatre anchor (O.js), Saturn's airlock on the south rim and the Singularity's standing frame (H.js, A.js), the Deep's bulkhead
surround in the Temple (C.js), the Station Yard's door spot in Antarctica (S.js), the Vatican / Hell / Heaven spots (P.js, R.js, Y.js), the
Members club's three door spots on the road's dead end in Financial. A trail spur that ran to a cut door (the Clearing: the hollow tree path,
the storm-drain spurs; the Ritual Ground: four spurs; the Redwood Trail's Lemuria spur; Camelot's Forest dead tree; Agartha's trail up) may
need a `HQ_DEAD_ENDS` row (mondo 11-18: a road or trail never just ends). Seen on screen so far: the Ritual Ground's four spots, the city's
bay and Members club spots, and DOOR HQ's barbershop, Tunnel and Mandela Room.

**The two mock-ups waiting for his OK** (`docs/plans/door-audit/`, drawn by `draw-hq-redesign.js` / `draw-subway-plan.js`, which write an SVG):
`door_hq_redesign_mockup.png` = the Main Hall's ground floor from 12 doors to 8: the Cafeteria, the Barbershop, the Medical Wing and the Records
Wing move onto the ground Ring's outer wall with a plain stair down to the subway; the Ring's two doors (the old Bay 4 and Bay 1 doors) stay; the
four mezzanine bay doors and the mezzanine ring close. `subway_station_plan_mockup.png` = one loop under Disaster City with five stations
(Civic Center's Transit square, where the stair stands today; Hero Plaza's Transit court; Bayside by the boardwalk; Industrial's Rail service;
Sports + Culture's Bus stop court), a spur to DOOR HQ's platform, the dead track to the Sewers' ghost station, the Freight Line to the D.U.M.B.
FOUND: DOOR HQ's platform (`tunnel`) is reached today only through two hidden hatches (the garage's and the stairwell's draughts), so the
third public way out is not public yet: the redesign's stair in the Ring is what opens it.

**THE EIGHT DOORS, BUILT (11-18, mondo on the mock-up: "there are 8 doors inside, they should all be equally spaced apart").** The Main Hall's
ground floor has eight doors, one every 45 degrees, clockwise from the north: the Ring (0), the Quartermaster (45), Reception (90), Your Office
(135), the Training Room (180), the Foyer (225), the Ring's west door (270), the Stair to the Woods (315). The two flights to the mezzanine ran 44
degrees of wall each and stood where two doors had to go: they are 24 degrees now (the same 24 steps, a 0.35 m tread; `stairs` 10-34 and 350-326).
The Cafeteria, the Barbershop, the Medical Wing, the Records Wing and a plain stair down to the subway stand on the ground Ring's outer wall (18,
346, 282, 250, 314 degrees): a Main Hall door row with `onRing: { level, deg }` is authored in the hall and moved into the ring room at load
(`hqRingRoom` reads it, `hqRingMoveDoors` takes it out of the hall and re-points the room's own way back; `ringProps` hangs wall pieces beside it:
the barber's pole). The ring is THE RING (was the Containment Ring); it makes no thresholds, no bay guards and no bay lines while
`HQ_EARNED_DOOR_RULES.thresholds` is false. The four mezzanine bay doors are in `DOOR_HQ.cut.doors` and `ring_m` is retired. The platform room is
THE SUBWAY (was THE TUNNEL); its door `ring` (north wall) is the stair back up. Wall dressing moved with its door: the reception desk group and the
clerk (30 degrees back with Reception), the lockers, the vending machine, cameras, cabinets, a clock; the man waiting outside your office.
Seen on screen: the eight doors, both stairs from the mezzanine, the Ring's five doors, the platform's stair door.

**THE SUBWAY, BUILT (11-18, mondo on the station plan: the five stations "that's fine", "One room with the name changing on the signs", outside the
city "Just The DUMB").** One loop under Disaster City, five stations, plus DOOR HQ's own platform (the Freight Line to the D.U.M.B. is the Sewers'
own late-game door, not a stop).
- **The table:** data.js `DOOR_HQ.subway` (`platform`, `city`, `hq`, `link`, `first`, `stations: [{ id, label, sub, door }]`): CIVIC CENTER (Transit
  square, the old `metro` door), HERO PLAZA (Transit court), BAYSIDE (the Boardwalk exit), INDUSTRIAL (Rail service), SPORTS + CULTURE (Bus stop court).
- **One platform room** (`site_prebuilt_downtown_subway`) is every city station. The station you came down at or rode to is on file
  (`hqSubwayRecord`: the officer's card `profile.door.hq.subway`, the session with no card); `hqSubwayApply(profile)` (at load and on EVERY entry,
  map.js `_hqEnter`) writes it into the room: the three name boards (prop `station_sign`, three-renderer.js `_hqProcBuilders.station_sign`, reads its
  row's `text`), the room's plate line, and where the stair up comes out (the `street` door > that station's stair head in the city).
- **The train** (link `tunnel_downtown`; its two doors are stamped `subway`) is never a direct door: E opens THE LINE (map.js `_hqSubwayHtml`, the
  elevator panel's rows): DOOR HQ and the five stations; YOU ARE HERE, RIDE, or NOT WALKED TO YET. `window._hqSubwayRide(id)` files the station
  and goes to the far platform's train door; two city stations are the same room entered again.
- **A station opens once you have walked to it:** a stair head taken from the street (`door.station`, map.js `_hqSubwayStair` > `hqSubwayArrive`)
  puts its station on the line, with a toast the first time. Civic Center is open from the start (`first`).
- **The stair heads in the city** (bake-disaster-city.js `STATIONS`): each is Hero Plaza's green iron and glass kiosk built OPEN (H.js `KIOSK(open)`;
  `ctx.stationKiosk` hands it to the tool) on two yard squares, its mouth to the north or the south only, with a `stairway` door in its mouth
  (`metro_hero`, `metro_bayside`, `metro_industrial`, `metro_sports`). Hero Plaza's is its own west kiosk, opened (its east one stays shut). To add
  a station: a row in `STATIONS` + a row in `DOOR_HQ.subway.stations`; `STATIONS_DUMP=1 node bake-disaster-city.js --dry-run` prints a plot's squares.
- **THE STAIRS ARE REAL (11-30):** every stair head stands over a well cut in the ground with a flight in it; you walk down the steps and the
  platform comes in near the foot. Hero Plaza's east kiosk is open too (`metro_hero_east`). Notes: areas-complexes.md "THE SUBWAY STAIRS ARE REAL".
- DOOR HQ's platform (THE SUBWAY) wears two fixed boards (`station_text`).
- Seen on screen: the four new kiosks (Hero Plaza, Bayside, Industrial, Sports + Culture), THE LINE at both platforms, the name board reading HERO
  PLAZA after the station was filed on a card (and the stair then set to `metro_hero`), DOOR HQ's boards. An arrival stands 0.9 m out of the
  kiosk's mouth (read off the HUD: 211.75, 72.8 at Bayside). NOT seen: the first second after coming up (the boom starts inside the kiosk),
  and a walk INTO a kiosk by hand (the same `stairway` door as Civic Center's, shorter: `len 7, deep 5`).
- NOT DONE: the departures boards and the tube map still list the old routes; Civic Center's entrance is still C.js's own (a canopy, a painted well
  and a sign pylon that stands on the door's square), not the kiosk: the second side's district.

**Still to come (mondo's answers, 11-18):** (1) each kept secret out of DOOR HQ (the Dungeon's fourth wall, the Garage ramp, the Dream Lab's screen)
moves to a hidden spot, one picture each. (2) The dressing left round the cut doors, zone by zone (the NOT DONE list above). (3) The new Cyberpunk
City: its own plan thread (started 11-18, session "New Cyberpunk City: the plan").

## THE WORLD AUDIT + THE POLISH PLAN (2026-11-19; in progress: thread 1, the Desert, is built)
Every plot of the 62 plot-built rooms measured for space (path width, does an 8 x 8 board fit), height (relief, ledges, ramps, falls) and dressing:
`docs/plans/world-polish/WORLD_POLISH_PLAN.md` (START HERE, the ranking, what to grow, the verticality kit, the thread table) + `AUDIT_DATA.md` (the tables) + `need-map.svg`.
Rerun `node docs/plans/world-polish/audit.js` after a zone's pass: its tables are the before / after. Read it before picking which zone or district to polish.

## CUT 2026-11-20: AGARTHA'S WAYS TO ANTARCTICA AND TENOCHTITLAN (world polish thread 9)
mondo 11-20: "are there other ways to get to antarctica or tecnoticlan? if so then cut them I guess". The approved underground layout
(`docs/plans/world-polish/plans/underground.js`) gives Agartha two ways only: the Lemuria adit (the Mountains) and the Long Tunnel.
Links `antarctica_polar` (the Admiral's Tunnel) and `technoticlan_agartha` (Xibalba, under the ball court) are CUT (their data.js rows
are a comment now; `bake-antarctica.js`, `bake-leylines.js`, `bake-cavern.js` no longer ask for them). Antarctica keeps four ways in (the
Spaceship's airlock, Hollow Earth's Polar Opening, the boat from Pirates' Cove, Babel); Babel + Tenochtitlan keep four (the Ley Line, the
Bug Colony, Antarctica, the Beach). The Admiral's Tunnel mouth on Antarctica's west wall is a dead end now (the Antarctica thread may dress
or close it).


## THE CONNECTED UNDERGROUND + THE POLAR HOLES (2026-11-30, mondo's order; plan approved the same day)
mondo 11-30: "i want to make an entry point into the earth at the north pole and in antarctica. In antarctica this is what their base and
equipment would be set up around ... the DUMB should be connected to the cavern, and the cavern should have a path to hollow earth and/or
agartha. I dont care if the underground doesnt match up perfectly with the surface world ... The way the underground is on the map right now
its just a bunch of randomly placed disconnected zones." Plan doc: https://claude.ai/artifact/T5tMofwgWzsXi2JE6KmMKi (pictures + the two
build briefs: `/mnt/project-files/underground-plan/`). He approved LAYOUT A and the recommended pick on every call ("okay that all looks good").
- **THE LAYOUT (A): one land under each pole, the Cavern in the middle.** The North Hole (North Pole) goes down to AGARTHA first; the South
  Hole (Antarctica) goes down to HOLLOW EARTH first; THE CAVERN between them is the crossroads (the D.U.M.B.'s blast door, Hell's fissure,
  the Sewers' workings, the wells). Pole to pole: North Hole, Agartha, the Long Tunnel, the West Tunnel or the Tunnel-Way, the Cavern,
  Hollow Earth, South Hole. It is his own board note ("Routes in from the North Pole and from Antarctica, through Hollow Earth and the
  Cavern") and no door between two underground rooms moves.
- **His calls:** no direct way between Agartha and Hollow Earth for now; the North Hole is fenced and watched (the North Pole is a
  surveillance state on his board), the South Hole is the open pit the Station rings; the adit from the Ski Mountain into Agartha stays
  (link `shasta_lemuria`; Mount Shasta itself left the game 11-20, only the ids keep the name); the Admiral's Tunnel comes out on a ledge
  inside the South Hole.
- **BUILT (this thread): THE UNDERGROUND'S OWN SHEET.** data.js `HQ_UNDER_SHEET` = each underground room's place on THE MAP's underground
  sheet (north up, rooms that open into each other touch) + `links` (ways that are not a shared wall: a dashed line). map.js `_zmAt(row)`
  reads it for every `layer: 'under'` row; the sheet no longer draws the other layer's rooms as ghost boxes (nothing is over or under
  anything on it now). A room's `world.wx / wy` and the One World index (`hqOwIndex`) are UNCHANGED, so no bake tool changed. A NEW
  underground room adds its row to `HQ_UNDER_SHEET.rooms` (the shafts: the North Shaft at about [1, 0], the South Shaft at about [9, 18]).
- **NOT BUILT YET (two build threads, briefs in `BUILD_BRIEFS.md`):** the South Hole (Antarctica's Station re-laid round a pit about 70 m
  across, the South Shaft, Hollow Earth's south landing by the Inner Sun, `hollow_byrd` re-pointed off the east wall door) and the North
  Hole (the North Pole room grows two columns east, the fenced hole about 60 m across, the North Shaft, Agartha's north gate). Each shows
  him a height plan first.
