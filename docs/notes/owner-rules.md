# MONDO'S RULES — the standing rules of the game's owner

mondo owns the game and decides its design. These rules came out of his own words over many weeks and used to live
only in his Claude project's memory. They hold for EVERY developer and every Claude account that works on this repo.
Where a line names a PR, that PR is where the rule was built. The dated memory files behind each rule are in
`docs/project-memory/` (start with `INDEX.md`; grep it by topic).

If a rule here and mondo's newest word disagree, his newest word wins. Then fix this file in the same PR.

## 1. Hard rules

- **Never delete content he didn't name.** If your diagnosis disagrees with his, re-investigate before arguing.
- **Never remove a broken setting: make it work.** Never swap a site's board for another.
- **Never invent game rules, characters, names or puzzles.** Story characters already have notes and models: search first
  (DOOR_MASTER.md, DOOR_STORY.md, NEW_CHARACTERS.md, MODEL_LIST.md).
- **Fix everywhere.** A fix lands in every place the thing shows: creator, board, HQ, team room, dock, editor.
  "Fix for all spells" means audit every spell.
- **Rebuilt areas replace their old rooms** (11-15). When a plot-built area ships, retire or delete its old rooms in the
  same change (data.js `DOOR_HQ.retired`) and point saves, map and doors at the new one.
- **No tests.** No test files, no CI. Proof is a real browser picture of the real game, and every setting is proven on
  screen. Browser runs and screenshots are allowed without asking for anything visual (mondo 11-15); no browser run for
  non-visual changes, and a full match playtest only when he asks (CLAUDE.md RULE #1c). A playtest runs at a computer
  screen size (1920x1080 or bigger, mondo 11-22: he plays on a computer; text and HUD overlaps seen on a small window do
  not count).
- **Never rebake or repaint his textures.** Never use AI-made logos: the official DOOR logo is his files in
  `Assets/ui/brand/door_logo/`.
- **THE MODEL LIST FIRST (mondo 11-16, after a graveyard was built without the game's own corpses, body parts and coffins: "every thread working
  on a district needs to know it needs to look at the model list").** Before you build or dress ANY room, district or zone: open `MODEL_LIST.md`
  and search it for your theme (every word a player would use for the place), read the sections of every pack that fits, and list the pieces of
  the pack FILES themselves (a pack file often holds more pieces than the prop catalogue has rows: section 7e, `node list-models.js --r2`). A
  piece with no catalogue row gets one (then `node list-models.js`). "The catalogue had nothing" is never a reason: the catalogue is not the list.
- **Art sources.** Reuse what is on R2 first (MODEL_LIST.md, `node list-models.js --r2`, packs first). Never generate or
  download art, except Meshy pieces he approved. No SFX generation. Character bodies are MPFB2 only. CC0 / CC-BY is fine.
  Buildings are walk-in architecture, not single Meshy props.
- **Never delete his IndexedDB / local saves from code**, and never reset the AI's trained weights.
- **Balance:** stats first; never remove a spell.

## 2. The world

- **Zones, no open world.** DOOR HQ is the hub; zones sit behind doors. The zone names, word for word: DOOR HQ, The Woods,
  Fairy Forest, Came A Lot Kingdom (was Camelot Kingdom; see the renames below), Disaster City, The Beach, The Desert, The Sewers, The Estate, The D.U.M.B., Atlantis,
  The Deep, Outer Space, Heaven + Hell + Vatican, The Cavern, Leylines. H-Wing = the backrooms.
- **THE DOORS (11-18, the door audit; the full list is `world-layout.md` "THE DOOR AUDIT").** One World is walked: roads, trails, boats,
  stairs and wells down to what lies underneath; no door jumps across the map. DOOR HQ has three public ways out (the Stair to the Woods, the
  Taxi to Disaster City, the Subway) and a few secrets. **No bay doors** ("they just look like random doors in the middle of areas ... you
  don't have to work for them"), and nothing is earned by stabilizing a site. **A secret or shortcut is hard to find or mundane**: "a random
  janitor's closet down a sideway in a building, or a random bathroom in a building, or down a small side trail that wouldn't get noticed at
  first glance, or somewhere where it is hard to reach vertically or at the end of a maze"; never a free-standing framed door out in the open.
  A new way between two places needs his OK and a row in data.js beside `DOOR_HQ.cut`'s rules.
- **THE PARODY RENAMES (11-18, mondo: "to avoid copyright and because i think it's funny").** On screen the Men in Black are the
  **Men in Slacks** (one: Man in Slacks) and Camelot is **Came A Lot** (Came A Lot Kingdom, Came A Lot Castle, Walls of Came A Lot).
  Display text only: the race id stays `'men in black'` and every room id stays `site_prebuilt_camelot_*`, so saves, plots and
  marker comments (`CAMELOT-KINGDOM-BEGIN`) are unchanged. New player-visible text uses the new names.
- **THE BRANDING (11-20).** Signs carry real in-universe business names, never a bare BANK or HOTEL: the list he approved is `docs/notes/branding.md`. The Hollywood Hills are **Disaster Hills** on screen; the bank is **Calamity Mutual** ("Too big to fail."); any recording studio or label is **Mid Records**. **No Bangers font** on any sign.
- **World vision (11-15).** The world is a parody of the real world; each area is the ULTIMATE form of its idea. DOOR HQ
  is the subconscious. Every area is plot-built (12x12 plots, districts) like Disaster City; only DOOR HQ stays handmade.
  Cyberpunk City is a future reskin of the WHOLE Disaster City, not a district. The Desert = Western Town + Giza + Area 51.
- **THE KATANA EMPIRE IS MORE THAN ONE ISLAND (11-20, his newest word on the island):** "let's keep volcano island as a part of the empire, like how Japan is made up of
  multiple islands". The Volcano Island stays as it is; Katana Island is a NEW island just south of it (`bake-katana.js`), joined to it by a boat.
- **MOUNT SHASTA GOES, KATANA ISLAND COMES (11-20).** mondo: "we are getting rid of Mt Shasta. Instead volcano island is gonna be remade to Katana
  Island, which will be like feudal Japan. Still with volcano/mountain, but it might have to be a little bigger"; "Katana Bay" is one of its
  districts; it keeps dinosaurs, a jungle and a (Japanese) village, has cherry blossoms, and is "basically a love letter to anime and Japan", on 25 to 30
  plots. Shasta's plots are renamed and swallowed by the other mountain districts. **The Mountains are one real ski mountain** (11-20: "The ski
  trails should be all over the mountain ... easy trails ... towards the base and double black diamonds towards the top. I should be able to ski
  all the way from the top of mt Olympus to the base ... That is the level of detail we are going for"). You ride it on the board ("board on snow for now") and the lifts carry you up. **The Woods are a horror wood** (11-20: "think like horror game and silent hill and Blair witch"). **Every room is built to Disaster
  City's standard, and the standard is variety, not a formula** (11-20). All three: `docs/plans/world-polish/WORLD_POLISH_PLAN.md` START HERE.
- **Disaster City** (`site_prebuilt_downtown_streets`, 144 plots + the Hollywood Hills on its north side, one room: "the whole point is to be able
  to look over the city", 11-16): the ocean stays by Bayside + the Beach; the other map
  edges may change. PvP Downtown keeps the old board. Notes: `areas-complexes.md`.
- **Place names are plain and cheap (11-16).** mondo: "just call them woods 1 2 and 3 for all I care ... we are just trying to build the areas right now ... simple
  names instead of ... deep ai slop psuedointellectual names ... that im just gonna have to rename later". Name a plot for what stands there ("The Rocks", "The Dry
  Creek"); never spend a question to him on a name while an area is being built.
- **NPC counts depend on the space** (mondo 11-16: "the fewer npcs rule was meant for small indoor rooms, not for big outdoor
  spaces"): FEWER NPCs in small indoor rooms; MORE are wanted in big outdoor spaces ("Disaster city feels dead right now. There need
  to be more NPCs"). **Outdoor areas show 20 bodies, the nearest to the player, and a race may stand more than once** (11-18: "raise the body cap, I thought
  it was 20 anyway? and there is no one per race rule, there are already multiple of the same units in disaster city"; `npc-system.md`). None ever blocking a path. No followers. **NPC behaviour is the same on every machine** (11-17: "if you have a bad pc
then tough shit. The player experience should be the same"): no weak-PC cut may change who sees you or who fights. Units are named after their race. No factions. The NPC spawn system: `npc-system.md`.

## 3. Visuals

- Bloom OFF by default. FOG ON by default (mondo 11-25: "turn fog back on by default. bloom should stay off"; shipped Scene Fog on at the factory density, index.html SHIPPED-KEYS ew_retro). Far things lose some colour with distance (THE FAR COLOUR, his OK 11-25). Real lights. No placeholder geometry, no procedural stairs, no grass blades.
- THE MOOD (mondo 12-28 on the mood mock-ups): "softer, and there are already vhs settings in the pause menu, so dont add mroe on top. you can add to those settings or improve them, but we dont need to reinvent the whole wheel". Improve the setting that exists before adding one. How it is built: rendering-loading-perf.md "THE ZONE MOODS".
- ONE FOG SYSTEM (mondo 11-20): the fog settings change the whole game the same way. Never give a room, zone or map its own fog amount, density, height or band; the one row is three-renderer.js `EW_AIR` (rendering-loading-perf.md "THE ONE AIR"). ONE EXCEPTION, decided by the Outer Space fix thread 11-20 and told to mondo: a room whose sky says `vacuum` (Outer Space) has NO air at all, because worlds kilometres apart cannot be seen through any haze; it is not a fog amount of its own. If he says no, remove `vacuum` in bake-space.js.
  Generated shapes are always textured. PS1-style window UI.
- **Squares:** one tile per square; battle squares are 3.5 m ("2x everywhere"; 1.75 m is the old tile and the texture
  tile). Heights step one square per block. Textures are sized in metres.
- **Gold:** never the old flat gold texture; use the better gold.
- **Smoke is never modelled in 3D** (11-16: "don't 3d model smoke, it looks terrible"). **Torches are variants of the torches already in
  the game** (`cave_torch`, `wall_torch`, the taller `tiki_torch`), never drawn stand-ins. **A model never stands cut off by water or
  ground**: tentacles are the symbiote's black spell tendrils (the catalogue's `goo_tendril`, as in the Sewers' sludge and the Beach's sea), never the Meshy kraken arm models (`tentacle`, `tentacle2`: "messed up").
- **TRAILS ARE LAID ON THE BATTLE GRID (mondo 11-20).** A trail is whole 3.5 m squares: straight legs along the grid, right-angle turns, whole cells wide ("Those zig zag
  trails follow the square tile grid of the game/combat? Are you sure?"; "let's not make trails that completely disregard the combat system and movement"). A main trail snakes from row to
  row of plots and climbs by switchbacks, never straight down a row ("like the routes in Pokemon"). A plan for a room is drawn square by square, never as lines over plot boxes.
- **A LEDGE (mondo 11-20):** "It's a ledge. You walk off it and fall. It's not that difficult. The ledge should be tall enough that you can't jump up to it from below. That is the
  whole point. Making a shortcut on the way down so you don't have to go through the windy trail." Plain ground with a drop, no new mechanic: one level (1.75 m) or more, over the
  walker's jump (1.46 m, three-renderer.js `HQ_JUMP_V`) and step (0.62 m, `HQ_STEP_TOL`). Never a way up. Never ask him how ledges work.
- **Trees** stand only on grass, dirt, sand or in planters, never on concrete.
- **Prop placement (all interiors too):** barriers and blockers snap centred on whole 3.5 m squares, and multi-square
  pieces fill whole squares. Walkways are whole cells wide, nothing half across two cells. Cosmetic decor sits OFF
  centre, placed freely. Plot borders are creative mixed edges.
- **Buildings:** each one unique, purposeful and recognizable, with varied materials and real geometry. Interiors get
  working swinging doors like DOOR HQ. Big windows, but ground floors are not all window. He likes dark glass.
- Terrain: cliffs `rocks_5` (`cliff.png` is banned), lawns `grass_2`, forest floor `grass_dark_fantasy` / `dirt_2`.
  Most trees are the retro pixel trees. Nexus and spawn zones paint on the ground, never on bridge decks.
- **No Meshy trees** (10-04: "i dont even want to use that meshy tree anywhere in the game"; trees are the retro / kit trees).
  ONE EXCEPTION (11-20): he OK'd Meshy for bamboo, the giant redwood, a jungle tree and a Joshua tree in the Katana + flora
  batch (`docs/plans/meshy-flora-katana/BATCH1.md`). Any other Meshy tree still needs his say-so.
- **Gore** ("Mortal Kombat"): hits spray blood away from the attacker and stain the floor for the match; crits throw
  chunks; a kill is a gore burst with a pool and a shake. Four shared death clips. A grave or bone pile goes the moment its unit is alive again (mondo 12-25). Only with a
  Necromancer (or a unit carrying Cannibalize / Carrion Feast) in the battle do the fallen also leave limb piles that stay until used (mondo 12-25).
- **VFX** follow the Riot VFX style guide: own side cyan-blue, enemy pink-orange. Never hide the caster, target, hit or
  number. Basic attacks never use the fist sprite. A unit turns to face its target. EXECUTED shows only on a kill.
- **A SPELL PASS INCLUDES THE COMBOS (mondo 12-02):** "how many times have i asked you to improve the spell vfx and animations and you
  never touch the combo attacks?" The 21 dual techs (data.js `COMBO_REGISTRY`) are not in the spell list, so every "all spells" /
  VFX / animation pass also walks three-vfx-effects.js `COMBO_PIECES` and checks them with `playtest_combos.js`. Their standard is the
  Demiurge and the Entropy Strikes; they are paced slow ("they go by way too fast"). Notes: spells-vfx.md "THE DUAL TECH SET PIECES".

## 4. Combat rules he set

- **AP:** a damaging spell and a basic attack cost 1 AP. Super effective TYPE gives +1 AP (12-20); element weak, combo and
  crit each give +2; a hit's sources add up to +2 (type + element weak = +2), once per turn; every AP of worth past +2 pays
  8 Entropy a point; each resist takes 1; absorb / immune block the refund. Mirrored type resist stays (no one-way chart).
  Fair-matchups plan (elements as unit types, the element ring): https://claude.ai/artifact/FiZBMgZW8ft9y2wHAtGwGn
- **TYPES + ELEMENT TYPES (12-21):** the type chart is x1.2 super effective / x0.8 resisted (he: "those numbers are ugly": keep
  round numbers). 114 units also have ONE ELEMENT TYPE (data.js RACE_ELEMENT_TYPE) on a 12-element ring (lightning > water >
  fire > ice > wind > poison > metal > nature > blood > psychic > sonic > earth > lightning): weak to the one that beats it,
  resists its own + the one it beats; hand rows in RACE_ELEMENT_AFFINITY win; own-element spells get x1.25 on the element share.
  TWO TYPES MAX, the element counts as one (12-21): a two-type unit gets no element type.
- **Status:** lasts until the caster's next turn ends. A killing hit applies no status. 0 HP = down. Charm: can't move but
  acts. Minimized: -2 ATK + 25% dodge. Marked: the next physical hit. Move-spells are blocked while Rooted, Charmed,
  Roped or Frozen. Possessed stays on its own team. Blind cuts own vision only.
- **Elements:** FROZEN IS A STUN (mondo 11-22: "how are you supposed to move or act if you are frozen?"; this replaces
  the older "Frozen never stuns"): a frozen unit skips its turn. Ice + heat = water. Water and rain put out fire. Liquid fills AoE squares, runs
  downhill and fills holes. Reactions R1-R16 (`champions-combat.md`).
- **The honda civic (the Sedan) IS the car** (mondo 11-22): a spell or finisher of his that uses a car uses his own model
  (Vehicular Manslaughter = his own dash, Hit and Run = his own body), never a second sedan model.
- **Forced movement** is one shared system (push, pull, knockback, fling, slide, ice, bombs, tornado). Airborne units skip
  traps and bombs. The preview draws the whole chain. A push with no picked direction goes straight away from the caster.
- **Every lost fight costs money** (11-17: "every loss should lose you money"). Story fights, quest fights too: 8 gold x the strongest
  enemy's level, never more than held; a retreat costs nothing. BUILT 11-18 (NPC encounters step 4: data.js `hqNpcLossGold`,
  `HQ_NPC_TEMPERS.lossGoldPerLevel`; battle.js the encounter commit). The party is still healed after a loss.
- **NPCs start fights** (11-17/18, replaces "never random"): Brutes at sight, a Territorial after its warning, muggers (a flat chance per
  game day, PAY or FIGHT). Never one 8 or more levels under the party, never in DOOR HQ, a cutscene or online (`npc-system.md` "NPC-STARTED FIGHTS").
- No self-combo. Own summons are never hit by own spells. Jump is 1-3. Never write "armour".
- Celestial arrives round 4, then every 5. The Nexus bar is 8. Preview tiles are green / red. Auto tactics turns off
  with one click. Day / night runs on a clock.

## 5. UI and input

- **Text cut off is a high-priority bug.** No sideways scrolling.
- Panels are black with a white outline. BACK is red, CONFIRM is green. One battle panel. Default theme "My Theme 3".
  Battle portraits face straight on. The party builder holds one of each unit.
- HUD: minimal, bare icons. Turn order portraits left, AP right. The action menu shows only when usable and hides for a
  whole action's animation. The combat log sits on the right, collapsible, hidden during animations.
- **Back keys (11-15):** Escape closes what is open. E leaves what E opened. Right click is the universal back button.
  Every new menu, panel or dialogue box obeys all three.
- The UI Maker (end of hud.js) themes every screen: extend it, never rebuild it (`ui-menus-audio.md` "THE UI MAKER").
- The map editor can place every model in MODEL_LIST.md.

## 6. Camera

- Persona 5 is the reference. The menu camera frames unit + target in the screen area the menus leave free. A basic
  attack gets a slight push-in, never a spin. No far zoom-outs. After a death close-up it glides, it does not cut.
- The action camera is ON by default.
- **The spell shot grammar** (he approved it 11-10; code in battle.js "THE SHOT GRAMMAR", notes in `spells-vfx.md`):
  four shots only (cast, hit, follow, reveal); cut OR move, never both; a shot opens with a cut; cut on the release and
  land on the impact; hold the hit for at least 1 s; a kill keeps the close-up; cuts at least 0.5 s apart; the 180° rule;
  one cut back home. Shared code only, never per-spell hacks.

## 7. Story

- The first quest: DOOR HQ, Room 64, Tape 1 + 2, the portal, Catgirl chased by two Shadow Entities, the fight in the
  Training Room, escort Catgirl to Rhonda (reception), Kit joins, "Walk to your office". The team is the Door Agent,
  Agent Locke and Catgirl. Notes: `story-party-progression.md`.
- Cutscene lines are his words: bake his Cutscene Editor export with `node bake-cutscenes.js`, never rewrite them.
- Unit remakes: creator clothes first, Meshy only for missing pieces, no weapons in outfits, female units as attractive
  as the originals (`meshy-remake-plan.md`).

## 8. Working with mondo

- He reads short, plain answers. Lead with the result. Own mistakes in one line.
- **He cannot see the repo's files** (11-17: "if you need my answer or approval of something then you need to send it in chat, i cant see the plan"): put every question, table, line or picture that needs his OK in the chat itself, in full; a path to a doc is not asking him.
- **Check before you claim.** Never say a fix is in the game until the live R2 files match main (CLAUDE.md RULE #1).
- Design work on UI, HUD, VFX, camera or maps: a plan and a mock-up first, then WAIT for his explicit OK.
- UI work without an on-screen proof picture gets sent back.
- He tests on Firefox on an M1 Mac (it renders brighter than the cloud browser) and plays keyboard-first. A friend plays
  online on a weak Chrome PC, so performance on weak machines matters.
- Never tell him to redeploy on Render: it deploys itself from main. If it sticks, the cause is a hung "Building" row in
  the Render dashboard, which only the dashboard owner can cancel.
- The goal right now: a PvP-only demo, plus polish on the first quest (the "vertical slice") and its cutscenes.
- NO LIGHT BREATHES ON A TIMER (11-29, mondo: "why would you make the light breath on a timer???? take that out everywhere"): never drive a light's intensity or its glow from the clock (no sine flicker, no pulse). A one-time fade in/out is fine. Notes: ui-menus-audio.md "NO LIGHT BREATHES ON A TIMER".
