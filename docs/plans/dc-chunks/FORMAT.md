# THE CITY IN CHUNK FILES: the file format + the hand-off to the loader half

2026-12-19, thread "Bake Disaster City into chunk files". Plan: https://claude.ai/artifact/PZZ5gBgQjg2oZZYfejXuCC.
The tool is `bake-city-chunks.js` (+ `bake-city-chunks.page.js`, the part that runs inside the game's page).
This is the OFFLINE half. No game code reads these files yet: the loader half is its own thread, after Job 03 leaves three-renderer.js.

## What the tool does

It enters the room in a real browser by the game's own builder, waits until the room stands and its first merge is done,
then reads what the renderer draws (the static batch's merged pieces, the instance pass, the prop chunks, the loose pieces)
and files every piece into a 96 m square by the centre of its bounding sphere: `cx = floor(x / 96 m)`, `cz = floor(z / 96 m)`,
the same rule the game's shell cells use (`HQ_BATCH.cellM`). Nothing is rebuilt from data.js, so a chunk cannot drift from the game.

For a square it writes two files into `<out>/` (default `shots/chunks/<room>/`, gitignored):

- `c_<cx>_<cz>.glb` = the near version, everything that stands in the square
- `f_<cx>_<cz>.glb` = the far version: only what the game still draws from 150 m or more, each model at its lowest LOD,
  prop shapes thinned (0.1 m; 2 % for a copied model). Walls and ground are never thinned.
- `index.json` = the list of squares with bytes, sha, draws, triangles.

## The file

A standard GLB (glTF 2.0), `EXT_meshopt_compression` on every buffer view (with the fallback buffer), floats rounded by
meshopt's EXPONENTIAL filter (position 20 bits, normal + tangent 12, uv 20; `--exact` writes them whole). Any glTF viewer opens
it and shows grey shapes; what the game needs is in `extras.ew`.

Root `extras.ew`:

| key | what |
|---|---|
| `v`, `room`, `cell: [cx, cz]`, `cellM`, `units` (73 a metre) | which square |
| `origin: [x, y, z]` | the square's corner in scene units; every position in the file is relative to it |
| `far`, `farM` | true + the distance for an `f_` file |
| `looks` | id → the look as a RECIPE (below) |
| `tex` | id → one picture's settings (repeat, offset, wrap, filter, colour space, flipY, channel) + `src` |
| `src` | id → where the picture lives (below) |
| `sprites`, `lights` | the square's sprites and real lights (place, look, numbers) |
| `live` | what the tool did NOT bake, by name + place: doors, cars, signals, animals, flora cards, skinned, anything moved by code. The loader keeps building these the old way |
| `walk` | a first cut of the walk data: ground height every 1.75 m + the blockers near the square |
| `stats` | counts |

One glTF node = one draw.

- A merged piece: a mesh with one primitive. `primitive.extras.ew` = `{ attr, look, obj, far, pieces, sorted }`.
  `attr` maps the glTF attribute names back to the game's (`_AAO` → `aAo`, `_APAINTA` → `aPaintA`, …). `obj` = the object
  settings the look does not hold (renderOrder, layers, shadows, frustumCulled). `far` = hidden beyond this many metres (`_ew_ckFar`).
- A table of copies: the node has `extras.ew.copies = { count, matrix, color, name }`; `matrix` is an accessor of 4 x 4 places
  in the square's frame, `color` an optional accessor of per-copy colours. The shape stays in the MODEL's own space.

A look whose shader reads the model's own space (wind, fluid, a layered hook) is never laid into the square's frame:
it is written as a table of copies even when there is one copy. (`worldSafe` in the page lib; three swaying trees were the bug.)

### A look

`{ type, p, ew, node, layers, hook, progKey, userData }`: the three.js material type, its plain properties (colours as
`{$color}`, pictures as `{$tex: id}`), the game's `_ew*` flags, the `_ewNode` descriptor (the node renderer's recipe:
terrain, wind, fluid, stack …) and, for a classic-renderer hook, its NAME (`_hqAoHook`, a layer's name). The loader makes the
material from the recipe and takes the hook by name from the game's own code; a hook is never stored as text.

### A picture is a pointer, never a copy

`src[id]` is one of:

- `{ k: 'file', url }`: a loose sheet on the CDN (calm/, textures/, urban/)
- `{ k: 'glb', path, tex, image, w, h }`: texture `tex` / image `image` of the model file at `path` on the CDN (checked: the
  tool reads the file's JSON chunk and the image's magic and size). `fileW/fileH` = the file holds it bigger than it was drawn
  (the game drew a lower level).
- `{ k: 'pic', file: 'pic/<sha1>.png' }`: a picture the game PAINTED IN CODE (a sign, a front). Saved once beside the chunks,
  byte for byte as painted; the loader should give it a KTX2 twin at upload time (`bake-sheet-copies.js` does that for sheets).

His textures are never re-baked or repainted: a chunk holds no picture of his at all.

## The trial squares (cloud, WebGL, 12-19)

`(3,-1)` = the Bayside marina + lighthouse (x 288..384 m, z -96..0), `(2,-1)` = the street square west of it.

| file | size | draws | triangles | looks |
|---|---|---|---|---|
| `c_3_-1.glb` | 4.1 MB | 119 (68 merged + 51 tables, 258 copies) | 241 K | 91 |
| `f_3_-1.glb` | 1.2 MB | 68 | 83 K | 59 |
| `c_2_-1.glb` | 5.2 MB | 195 (155 merged + 40 tables, 336 copies) | 723 K | 180 |
| `f_2_-1.glb` | 1.8 MB | 148 | 178 K | 136 |

## The whole city in chunk files (cloud, 12-19, `--cells=all`, about 40 min)

141 squares, no pointer errors. Near files 543 MB in all (358 MB gzipped), far files 122 MB, 535 code-painted pictures (14 MB).
11,326 draws and 34 M triangles over the whole city near; 23,180 prop copies in tables. The heaviest squares are 20-22 MB
(`1,2`, `2,2`, `-1,-3`); the most draws in one square 438 (`1,-3`). The worst ring of 3 x 3 near squares (`0,-2`): 2,370 draws, 103 MB.

What these numbers say (read before the loader half):

- **Draws are over the plan's budget (under 400).** A square keeps every look apart (up to 180 looks a square), and the same look in two
  squares is two draws. The game's sheet stack joins many looks into one on WebGPU; the chunks do not yet. The next bake step is
  to join looks that differ only by their sheet into one stacked look per square (or per ring) at bake time.
- **The download is not smaller yet.** 543 MB of shapes against 761 MB the city asks for today (shapes AND pictures). Two causes:
  merged walls and ground are written whole (they are small in data.js, big once built), and a model is stored once per square.
  The shared shape library (below) and keeping repeated wall modules as tables of copies are the two cuts.
- What the chunks DO remove already: the build from rows and the merge in the browser (the 28 ms a frame static batch, the
  11,500-piece shell recorded again and again), which is what made 2 FPS.

The whole city today: 2,219 asset responses, 761 MB asked from the CDN; 15,200 wall and ground pieces merged in the
browser at every load, 23,300 prop copies.

## The proof

`node bake-city-chunks.js --cells="3,-1;2,-1" --proof --views=docs/plans/dc-chunks/trial-views.json` holds the game's clock
still, hides the HUD and takes each view four times: the live city, the squares' pieces taken out, the chunk FILES read back
and stood in their place (new materials made from the recipes, pictures loaded through the pointers), the live city again.
It prints, per view, how many pixels differ (over 16 / 255) for live vs live again (the noise floor) and live vs chunk, and
writes `proof/<view>_side.png` (live | chunk | difference x 4). The reader in the page lib (`CK.stand`) is a PROOF reader,
not the loader: it shows the file holds everything.

Result on main 94ff7fb (12-19, cloud WebGL), six views: live vs live again 0 to 0.08 % of pixels, live vs chunk files 0.02 to 0.12 %,
the squares' pieces taken out 0.8 to 17 %. Pictures: project files `dc-chunks/proof/`, the four trial files + the whole city's `index.json`: `dc-chunks/trial/`.

## What the loader half must do (not built)

1. Read `index.json`, load the ring of `c_` files round the player and `f_` files beyond; never build those squares from rows.
2. Make each look from its recipe ONCE per id across squares (ids are content hashes, the same look has the same id in every
   square), each picture once per `src` id, through the game's own asset store (so near sheets, one copy a picture, sheet
   parking keep working). The sheet stack: the recipes carry single sheets; build the stack from the ring's looks.
3. Still build the `live` list the old way (doors, cars, residents, signals) and the square's rules from data.js.
4. Collision + nav: `walk` is a first cut. Decide whether the loader keeps reading data.js for blockers (cheap, no meshes) or
   the bake writes the full grid.
5. Upload: chunk files are NOT on R2. They go up only when the loader exists, with a manifest row each.

## Open points

- A model that stands in several squares is stored once per square. A shared shape library (`lib_<hash>.glb`) would cut
  the total; do it if the whole-city size asks for it.
- The bake ran on the classic WebGL renderer in the cloud. A look's `_ewNode` recipe is saved, so the node renderer can
  dress it, but a chunk has not been drawn on WebGPU yet.
- A piece is filed by its centre, so a long piece (a road strip, a quay) lies in one square and reaches into its neighbours.
  The ring must be one square wider than the view needs, or the far file of a neighbour covers it.
- A page that ran the proof is never baked from (the proof's switching makes the game mark the pieces as changers, `_ew_bunOut`,
  and they fall to the live list: a square lost 253 of 258 copies that way). The tool bakes first and proves after; `CK.bake` refuses the other order.
- Rebake after any city bake (`bake-disaster-city.js`): about 3.5 min to stand the city, then a few seconds a square.
