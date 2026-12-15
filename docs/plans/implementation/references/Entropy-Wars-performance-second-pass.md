# Entropy Wars performance audit, second pass

**14 December 2026 · Firefox WebGPU on M1 · Source review and isolated checks**

**Test a smaller final shader first.** The two longest first-time builds in the supplied PC report were the menu’s RenderPipeline at **734 ms** and the fight’s at **433 ms**. When the final effects are active, the source builds the same cinematic calculations in two branches of the shader. Sharing one copy could shorten those stalls without changing the picture. The test also needs a reliable count of drawn frames. In a counter check with a 30 FPS cap, the automatic report counted 120 callbacks per second while F3 counted 30 drawn frames.

This review uses [revision 2b006570][revision] and the supplied 16:42:45 UTC Mount Shasta capture. No repository edits, gameplay, browser runs or new device measurements were made. The checks below use Node 24.24 and isolated functions. The earlier audit’s character and wall batching recommendation still addresses sustained CPU submission cost.

## Where the build time went

The [first-use timer][timer] wraps Three’s `_nodes.getForRender` and logs elapsed time when a builder was created. It records GPU pipeline creation in a separate counter. The 433 ms is elapsed time on the calling thread, including any pauses. The timer cannot isolate time spent by the GPU or by one shader function.

The [session record][slow] retains the sixteen longest events. The fight build occurred at 16:41:33 UTC. The first listed dip starts at 16:41:37. That build predates the dip’s 822 ms worst gap. The later F3 window had zero builds per second and 24.5 ms of frame JavaScript. A shorter first build alone leaves that warm frame above the 16.67 ms target.

The final readout showed `off|off|-DSF`. The [pipeline key][key] identifies anti-aliasing, ambient occlusion and bloom as off, with tilt-shift, style and the final frame enabled. It describes the sampled chain. The build log lacks the key at the earlier stall. Record it during the next comparison, including whether this was the first draw of the [prebuilt spell variant][warm]. That variant is deliberately drawn once to avoid a freeze during a later cast. If the slow build used a key without the final frame and did not warm its variant, look elsewhere for the cause of that stall.

The [walking renderer][walk] and [ordinary battles][battle] both reach this [same node pipeline][node] with postprocessing active. That includes each PvP client. [Eligible split screens][split] also use the chain. The direct-render fallback bypasses it. The project’s [earlier city records][city] used a 3456 × 1812 canvas with the final frame enabled. That’s 6.26 million pixels, 3.28 times the PC capture’s 1.91 million. This makes a full-screen change worth checking on the Mac even when it saves no scene draws.

## What the shader constructs

In [the final stage][route], the retro path snaps the sample coordinate if needed, then calls `cineAt` when cinematic effects are active. The alternate path calls `cineAt` on the original coordinate. Both calls construct shader expressions. **Only one path supplies a pixel.** The duplication occurs in the shader definition. Each copy contains [four potential colour fetches][fetch], each with a base sample and an [optional eight-sample motion blur][blur], plus [24 light-ray samples][rays].

I compared the original function with an in-memory rearrangement. A symbolic stand-in for Three’s shader API counted calls to construct texture samples by visiting each branch once. It treated the already prepared light-ray texture as an input. The separate pass that builds that texture stays unchanged.

| Sample expressions in the final stage | Current | Shared |
| --- | ---: | ---: |
| Frame colour, including blur branches | 74 | 37 |
| Light rays | 48 | 24 |
| Pixelation mask | 2 | 2 |
| **Total** | **124** | **63** |

I then ran the two versions through all 1,024 on/off combinations of cinematic, retro, pixel snapping, motion blur, radial colour shift, colour grade, dither, rays, screen grade and filmic tone. For each combination, the stand-in compared the ordered expression for the returned colour, including sample coordinates and constants. **All 1,024 matched.** This checks branch routing. Three’s generated shader, driver optimizations, precision and final pixels remain unverified.

There is a smaller possible benefit during play. The current function initializes two colours with texture reads that the cinematic path overwrites. With both halves active, no motion blur and no radial shift, the source describes five frame-colour samples versus three in the rearrangement. At the earlier city resolution those two calls represent 12.5 million potential samples per full frame. A compiler may already remove the redundant reads. Neither this calculation nor the graph count predicts an FPS gain.

## One change to try

Keep the work inside `_ngFrame` in `three-post.js`. Use the existing controls in this order.

1. Start at the original screen coordinate. Apply the current pixel snap only when retro is active and the pixel size exceeds one. Preserve the two mask reads, threshold and vertical flip.
2. At that coordinate, choose either the cinematic result or the plain texture. Construct `cineAt` once. In `fetchC`, choose either the eight clamped blur taps or the single unblurred tap. Keep the first blur tap’s edge clamp intact.
3. Only then apply the retro grade, dither and grain using the same snapped coordinate. Preserve alpha, HDR cleanup, ripple, chromatic offsets, light rays, spell tints and all sliders.

Use a temporary switch selected before pipeline creation so a fresh page can run either version. Keep the [existing pipeline cache and warm-up][warm], exposure input, masks and pass order. Add no textures, targets or persistent camera references. Keep [disposal][dispose] with the pipeline’s existing owner. Retain the [synchronous node build safeguard][sync] that prevents material bindings changing mid-build. No changes to match state, CPU decisions, relays, fog or the player’s settings are needed.

## Count the right frames before comparing

The [battle wrapper][cap] starts the dip log and F3 before checking the [saved cap][setting]. A skipped tick still reaches both end handlers. [F3’s headline][headline] rejects a tick with no renders. The [steadiness ring][ring] records the interval and the [automatic report][beacon] counts the callback. This dilutes [reported CPU per frame][totals] whenever skips occur.

I ran the extracted cap gate, dip recorder, F3 accumulator and report calculations against ten seconds of evenly spaced timestamps. Each admitted callback received a synthetic six milliseconds of work and one render marker. A mock clock supplied the time. No reports were sent.

| Callback rate | Cap | F3 frames | Report frames | Report median | Report CPU/frame |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 60 Hz | None | 600 | 600 | 16.7 ms | 6.0 ms |
| 60 Hz | 30 | 300 | 600 | 16.7 ms | 3.0 ms |
| 120 Hz | 60 | 600 | 1,200 | 8.3 ms | 3.0 ms |
| 120 Hz | 30 | 300 | 1,200 | 8.3 ms | 1.5 ms |

Counting only marked frames in the last case restored 300 frames, 33.3 ms median and 6.0 ms CPU. In a separate uncapped 60 Hz run, adding a 3.5 s pause left the reported worst interval at 17 ms. The ring excludes intervals of three seconds or more. Admitting that gap in the fixture yielded 3,517 ms. [F3’s short window][headline] separately excludes intervals of two seconds or more. The PC headline of 28.9 FPS still measures callbacks with [render activity][meter]. Its cap remains unknown.

For the comparison, mark one completed main picture per callback independently of F3. The [recorder][ring] has no `renders` field of its own when F3 is closed, so copying F3’s guard would discard real frames. Count a composed split screen once. Keep separate totals for callbacks, cap skips, loading holds and failed draws. Record long visible pauses separately from hidden-tab time. Capture the build key, variant, cap and local role alongside frame times. The [online label][role] currently combines both seats. Keep the report anonymous. Use [queue completion times][queue] to flag possible backlog. Firefox can deliver several together, obscuring individual pass costs.

## How to decide

Alternate baseline and candidate on the same M1 Firefox WebGPU setup. Keep resolution, effects, camera path, weather, units and actions fixed. Compare at least three fresh launches per version, then three warm 60-second runs per route. Separate Disaster City walking, the fight in the retained room, a copied arena against the CPU, and online host and guest. Include a stationary view, rotation, movement, a spell and a split-screen strike.

Compare the first matching pipeline build, time to the first usable picture and longest visible pause. For warm play compare drawn FPS, median, p95, p99 and intervals over 33, 50 and 100 ms with F3 closed. Target 60 drawn frames per second at a compatible cap. Check both players’ captures at matching effect times, especially silhouettes in fog, pane edges, motion blur and bright hits. Repeat ten transitions and confirm pipeline, texture and buffer counts settle.

Keep the change only if the first-use improvement repeats without visual differences or worse warm intervals. Inspect the generated shader and compare build duration before attributing any gain to fewer samples. The counter correction remains useful for judging the earlier draw-batching plan.

[revision]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/index.html#L2263
[timer]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L59819-L59853
[slow]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L59697-L59702
[key]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3943-L3960
[warm]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L4033-L4063
[walk]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L115034-L115044
[battle]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L69087-L69098
[node]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3997-L4015
[split]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L40780-L40804
[city]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/docs/notes/rendering-loading-perf.md#L5697-L5704
[route]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3910-L3941
[fetch]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3830-L3836
[blur]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3801-L3810
[rays]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3869-L3881
[dispose]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-post.js#L3632-L3643
[sync]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L58450-L58462
[cap]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68734-L68762
[setting]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L3421-L3433
[headline]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68373-L68403
[ring]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67659-L67711
[beacon]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67806-L67823
[totals]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67931-L67957
[meter]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L68242-L68253
[role]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67948-L67956
[queue]: https://github.com/dirtymondo-sudo/EntropyWars_Prototype/blob/2b006570adf28b2fc9c18c5ba45160349b30a1af/three-renderer.js#L67857-L67907
