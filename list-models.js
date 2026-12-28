#!/usr/bin/env node
/* list-models.js — writes MODEL_LIST.md, THE master list of every 3D model in the game and HOW IT WAS MADE
   (2026-11-03, mondo: "Any model from spell animations, characters, props, etc. needs to be documented and kept up to date
   with new additions ... the asset list can include how the model was made (asset pack/human, meshy, or made by you in
   blender, etc.)").

   Repo-only dev tooling (like manifest-assets.js): never loaded by the game. It reads the REAL tables, not a copy:
   data.js (DOOR_HQ.catalogue, HQ_TREE_KINDS) through load-data.js, sprites.js (RACE_MODELS_3D, DOOR_CAST_MODELS, the anim
   libraries, the creator's EW_MH_WEAR / EW_HAIR_STYLES / EW_MPFB_BODIES ...) in the same sandbox, the renderer's file tables
   (_MISC_GLB, _WPN_MODELS ...) by text, every literal model URL in the game scripts, and charactercreation/*.json.

   Usage:   node list-models.js            (rewrites MODEL_LIST.md)
            node list-models.js --dry-run  (prints the counts, writes nothing)

   HOW TO KEEP IT TRUE: a model from a NEW folder / pack / maker gets ONE row in SOURCES below (first match wins), then rerun
   the script and commit MODEL_LIST.md in the same PR. Anything the script finds that no SOURCES row matches lands under
   "UNSORTED" at the bottom of MODEL_LIST.md — that is the to-do. The hand-kept parts (the missing-props list, the Meshy
   pieces not wired yet) live in MODEL_LIST_EXTRA.md and are copied in verbatim. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { loadGameData } = require('./load-data.js');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'MODEL_LIST.md');
const EXTRA = path.join(ROOT, 'MODEL_LIST_EXTRA.md');
const DRY = process.argv.includes('--dry-run');
/* THE R2 AUDIT (2026-11-04, mondo: "You are supposed to document every single model"): `--r2` lists the game bucket
   (ewmusicsfx = cdn.entropywars.net) through the Cloudflare REST API (curl; the cloud proxy adds the token, never in a file)
   and rewrites R2_MODEL_FILES.json; a plain run reads that snapshot, so §13 names every model file on R2, used or not. */
const R2_SNAP = path.join(__dirname, 'R2_MODEL_FILES.json');
/* THE ASSET PATH MAP (docs/notes/r2-layout-plan.md): sprites.js EW_ASSET_MOVES = the folders that moved. Every path this list
   collects is shown at its NEW key (moved()); a SOURCES row may still name the old folder (it is tested on both); the R2 snapshot
   skips the old keys a wave keeps on R2 until mondo has checked it. */
const ASSET_MOVES = (() => {
    try {
        const src = fs.readFileSync(path.join(__dirname, 'sprites.js'), 'utf8');
        const a = src.indexOf('const EW_ASSET_MOVES = ['), b = a >= 0 ? src.indexOf('];', a) : -1;
        return a < 0 || b < a ? [] : [...src.slice(a, b).matchAll(/\[\s*'(Assets\/[^'<]+)'\s*,\s*'(Assets\/[^']+)'\s*\]/g)].map(m => [m[1], m[2]]).sort((x, y) => y[0].length - x[0].length);
    } catch (e) { return []; }
})();
function moved(p) { for (const [o, n] of ASSET_MOVES) if (p.startsWith(o)) return n + p.slice(o.length); return p; }
function unmoved(p) { let best = null; for (const [o, n] of ASSET_MOVES) if (p.startsWith(n) && (!best || n.length > best[1].length)) best = [o, n]; return best ? best[0] + p.slice(best[1].length) : p; }
const isOldKey = (p) => ASSET_MOVES.some(([o]) => p.startsWith(o));
const MODEL_EXT = /\.(glb|gltf|fbx|obj|dae|blend|3ds|stl|ply|c4d|max|ma|mb)$/i;
if (process.argv.includes('--r2')) {
    const { execFileSync } = require('child_process');
    const acct = process.env.CLOUDFLARE_ACCOUNT_ID || 'b2608d464c04fdeec48ba91f04b8aeb7', bucket = process.env.EW_R2_BUCKET || 'ewmusicsfx';
    const files = []; let cur = null;
    for (;;) {
        const u = 'https://api.cloudflare.com/client/v4/accounts/' + acct + '/r2/buckets/' + bucket + '/objects?per_page=1000' + (cur ? '&cursor=' + encodeURIComponent(cur) : '');
        const r = JSON.parse(execFileSync('curl', ['-sS', '--max-time', '120', u], { maxBuffer: 1 << 28 }).toString());
        if (!r.success) { console.error('R2 listing refused: ' + JSON.stringify(r.errors || r).slice(0, 300)); process.exit(1); }
        for (const o of r.result) if (MODEL_EXT.test(o.key) && !isOldKey(o.key)) files.push([o.key, o.size]);
        const ri = r.result_info || {}; cur = ri.cursor;
        if (!ri.is_truncated || !cur) break;
    }
    files.sort((a, b) => a[0].localeCompare(b[0]));
    fs.writeFileSync(R2_SNAP, JSON.stringify({ bucket, listed: new Date().toISOString().slice(0, 10), files }, null, 0).replace(/\],\[/g, '],\n['));
    console.log('R2 snapshot: ' + files.length + ' model files in ' + bucket);
}
const CDN = 'https://cdn.entropywars.net/';

/* ── HOW EACH MODEL WAS MADE. `how` is one of the HOW keys; first matching row wins (tested on the bucket path). ── */
const HOW = {
    PACK:      { label: 'Asset pack', human: 'yes' },
    PACK_ANON: { label: 'Asset pack (author not recorded yet)', human: 'yes' },
    MH:        { label: 'MakeHuman community asset', human: 'yes' },
    MH_BLEND:  { label: 'MakeHuman parts, baked by Claude in Blender', human: 'yes (parts)' },
    MONDO:     { label: "mondo's own model", human: 'yes' },
    MONDO_TEX: { label: "mondo's own model, texture by Meshy AI (Retexture on his UVs)", human: 'yes (mesh)' },
    MESHY:     { label: 'Meshy AI', human: 'no' },
    MESHY_C:   { label: 'Meshy AI, reworked by Claude', human: 'no' },
    BLENDER:   { label: 'Claude in Blender', human: 'no' },
    CODE:      { label: 'Claude in code (three.js, no file)', human: 'no' },
    CODE_FILE: { label: 'Built by Claude in code (a bake tool writes the file)', human: 'no (pack bark picture)' },
    MOCAP:     { label: 'Motion capture (real actors), cut into loops by Claude', human: 'yes (motion)' },
};
const SOURCES = [
    { re: /world\/props\/meshy\/edges\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (2026-12-28, THE BARE EDGES: concept picture, then image to 3D, 5-7K triangles): the longhorn shrine, the sleeping clown head, the fallen marble head' },
    { re: /world\/props\/meshy\/sea\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept image -> image-to-3D, 273 credits for eleven) for DECKS + SEA, weakest visuals batch F (2026-12-28)' },
    { re: /world\/props\/meshy\/cove\/cliff_(face|stack)_2\.glb/, how: 'MESHY', src: 'Meshy AI (the cove cliffs of 2026-12-24) with THE CLIFF GRAIN laid over their flat grey picture: bake-cliff-grain.py, three of the game\'s own stone sheets (2026-12-28)' },
    { re: /world\/kits\/dutchman\/dut_/, how: 'CODE_FILE', src: "The Flying Dutchman's woodwork (hull ribs, beams, bulkheads, stern windows, hatch, mast, hammock, cargo ropes): written by Claude in plain Python, no Blender (bake-dutchman-kit.py, mondo's OK 2026-12-24), in the game's own wood sheets" },
    { re: /races\/glass_saint\/female\/Meshy_AI_glass_saint(_v2)?_Running\.glb/, how: 'MESHY', src: "Meshy AI, Claude's prompts (2026-12-03, mondo picked look C, the battle angel with the visor): the body rigged by Meshy, the wings cut out of the whole-look model and hung on ewwing_L/R (bake-wing-cut.py), the loose halo hung on ewhalo (bake-halo.py); project files glass-saint/" },
    { re: /races\/(harpy|moth_queen)\/female\/Meshy_AI_(harpy|moth_queen)_v\d+_Running\.glb/, how: 'MESHY', src: "Meshy AI, mondo's own model (2026-11-28, inbox Meshy_AI_Harpy_girl / moth_queen_alien _20261128_texture.glb); wings cut off, the body rigged by Meshy, the wings put back on ewwing_L/R by Claude (bake-winged.py; project files harpy-moth/)" },
    { re: /races\/mermaid\/female\/mermaid_tail_v\d+\.glb/, how: 'MESHY', src: "Meshy AI: v1 = mondo's own model (2026-11-28) rigged in cloud Blender; v2 = a Meshy rigged woman (Claude's concept from his model, his pick A) + a Meshy tail piece, joined by bake-mermaid.py (legs cut, a swimming tail chain ewtail_0..6)" },
    { re: /world\/animals\/balloon_dog\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (THE BALLOON DOG, the Clown's Big Top summon, mondo's pick 2026-12-02): concept picture, then image to 3D, cut at its twist knots into seven pieces by project files clown-balloon-dog/cut.py; the marker face is drawn in code" },
    { re: /origami_girl\/female\/origami_wings\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (THE ORIGAMI GIRL's paper wings, mondo's OK 2026-11-27): one Meshy wing, mirrored into one flat pair by project files origami-girl/ (wings.py)" },
    { re: /fx\/spell_props\/trades\/(oil_can|bleach_bottle|semi_cab|air_horn)\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (THE TRADES' spell props, spell polish thread 1, mondo's OK 2026-11-28): concept picture, then image to 3D (project files spell-polish/thread1/)" },
    { re: /world\/props\/meshy\/cam_(round_table|knight_chair)\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (CAME A LOT REBUILT, mondo's OK 2026-12-24): the Round Table and the knight's chair of the Throne Hall" },
    { re: /world\/props\/meshy\/(treadmill|welding_cart|photocopier|newspaper_bundles|studio_camera|pallet_jack|hand_truck|mailbox_bank)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (Disaster City interiors, Hero Plaza second pass, mondo 2026-11-13: "make meshy versions of them"; claims in project files meshy/interior-claims.md)' },
    { re: /world\/props\/meshy\/classroom\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3D; the six gate_poster_* = Meshy pictures on a flat board written by mkposter.py) for THE GATE CLASSROOM, Classroom 7 in the D.U.M.B. (mondo 2026-12-04: "use meshy to make the overhead projector and anything else that we dont have")' },
    { re: /world\/props\/meshy\/eye_pyramid\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept image -> image-to-3D) for THE CHAMBER UNDER THE LODGE, the Illuminati meeting room (mondo 2026-11-29: "on top of the globe there is a pyramid with an eye on it")' },
    { re: /world\/props\/meshy\/(anatomy_skeleton|banker_lamp|brass_orrery|dinosaur_skeleton|espresso_machine|fume_hood|iv_stand|lab_glassware|library_chandelier|library_ladder|meteorite_plinth|microscope|pastry_case|privacy_screen|rope_stanchion|specimen_shelf|therapy_chaise|wheelchair)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (THE CITY INTERIORS: the University second pass, mondo 2026-11-13 "make meshy versions of them"; concepts in project files university-interiors-2/meshy)' },
    { re: /medallion_rug_(hung|laid)\.glb/, how: 'BLENDER', src: 'Blender, made by Claude (bake-rug.py; the picture = Meshy text-to-image; replaced the crooked holy carpet, mondo 2026-12-27)' },
    { re: /ew_plant_(thornvine|gasplant|healflower|apple)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (THE GARDEN: the plants the seeds grow into + the apple of the apple tree; plant concepts approved by mondo 2026-11-12)' },
    { re: /world\/props\/meshy\/edge_rock_(sand|gran)_[abc]\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d, 900 triangles, a 512 px sheet), mondo's OK 2026-11-27: THE ROCK LINE's boulders, planted as tree kinds on the land past a room's line (originals in project files foliage-pass/rocks/)" },
    { re: /world\/props\/meshy\/saguaro_cactus\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API for the Desert, mondo's OK 2026-11-15 (the prop `saguaro_cactus` planted as the tree kind `saguaro` on the land past a dry room's line, 2026-11-16)" },
    // the shared animation libraries
    { re: /Assets\/Models\/UAL\d/, how: 'PACK', src: 'Universal Animation Library · Quaternius · CC0' },
    { re: /characters\/animations\/MAL[45]_Sniper/, how: 'MESHY_C', src: "Meshy's animation library pulled through the Meshy API on the male sniper's rig (2026-11-11), packed by Claude (build-mal.py)" },
    { re: /characters\/animations\/MAL[678]_Sniper/, how: 'MESHY_C', src: "Meshy's animation library (dances, gestures, cheers) pulled through the Meshy API on the male sniper's rig (2026-11-24, THE MESHY CASTS), packed by Claude (build-mal.py)" },
    { re: /characters\/animations\/MOC2_100STYLE/, how: 'MOCAP', src: 'The 100STYLE Dataset (Ian Mason, CC BY 4.0), converted by mocap-100style.py, in-place loops by bake-mocap.py' },
    { re: /(Assets\/Models|characters\/animations)\/MOC\d/, how: 'MOCAP', src: 'CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu, BVH by B. Hahne), in-place loops by bake-mocap.py' },
    { re: /Assets\/Models\/MAL\d/, how: 'MESHY_C', src: "Meshy's 20 animations exported from the male sniper, consolidated by Claude (build_mal2.js)" },
    // character creator
    { re: /charactercreation\/wear\/ewf_/, how: 'MH_BLEND', src: 'MPFB 2 hair editor fur (Tomáš Klecer templates, MakeHuman CC0) grown + baked to a body shell in cloud Blender (bake-fur.py)' },
    { re: /charactercreation\/wear\/ewb_beard_/, how: 'MH_BLEND', src: 'MakeHuman pack beard + moustache joined in Blender (bake-beards.py)' },
    { re: /charactercreation\/wear\/ewb_cowboyhat_worn/, how: 'MONDO_TEX', src: "mondo's cowboy hat + a Meshy Retexture base colour on his UVs (worn dark / worn tan; bake-clothes.py SOLIDS)" },
    { re: /charactercreation\/wear\/ewb_cowboyhat/, how: 'MONDO', src: "mondo's cowboy hat, fitted to the bodies in Blender (bake-clothes.py SOLIDS)" },
    { re: /charactercreation\/wear\/ewb_/, how: 'BLENDER', src: 'bake-clothes.py / bake-garment.py (cloud Blender)' },
    { re: /charactercreation\/wear\/ewm_t2pointguard/, how: 'MESHY', src: "Meshy T2 a-pose remake of mondo's picked Point Guard concept, cut to its clothes and fitted on the MPFB male (2026-12-24, bake-outfit.py)" },
    { re: /charactercreation\/wear\/ewm_/, how: 'MESHY', src: 'Meshy AI piece made by Claude through the Meshy API (concept -> mondo\'s OK -> model), fitted on the MPFB bodies in Blender (bake-meshy.py, PR #829)' },
    { re: /charactercreation\/wear\/mhw_/, how: 'MH', src: 'MakeHuman asset packs (author + licence per piece in charactercreation/wear/wear.json)' },
    { re: /charactercreation\/hair\/mh\/mh_ew_musicproducer/, how: 'BLENDER', src: "THE SCULPTED LIKENESS (2026-12-22): the curls cut from a Meshy sculpt of the Music Producer's head by bake-sculpt-head.py" },
    { re: /charactercreation\/hair\/mh\/mh_ew_pointguard/, how: 'BLENDER', src: "THE SCULPTED LIKENESS (2026-12-24): the twists cut from a Meshy sculpt of the Point Guard's head by bake-sculpt-head.py, tucked behind his headband" },
    { re: /charactercreation\/hair\/mh\//, how: 'MH', src: 'MakeHuman hair (author + licence per style in charactercreation/hair/mh/hair_styles.json)' },
    { re: /charactercreation\/hair\/hair\d/, how: 'PACK_ANON', src: "Hair pack part 1 (HairPackPT1.glb, mondo's 2026-09-11 upload), split by character-rig.js" },
    { re: /charactercreation\/mpfb\/looks\/eyes/, how: 'MH_BLEND', src: "MakeHuman high-poly eye mesh (bake-eyes.py) + mondo's eye textures" },
    { re: /charactercreation\/mpfb\//, how: 'MH_BLEND', src: 'MakeHuman / MPFB2 base body (CC0), built + rigged by Claude in Blender (bake-mpfb.py / bake-mpfb-classic.py)' },
    { re: /charactercreation\/Meshy_AI_/, how: 'MESHY_C', src: 'Meshy base body, rigged by Claude (character-rig.js bodies)' },
    // packs with a known author (the same rows as data.js EW_CREDITS)
    // THE FLORA PACKS (2026-11-20, mondo's inbox upload; FBX / .blend -> GLB by bake-foliage.py; docs/notes/flora.md)
    { re: /Assets\/world\/packs\/afgameassets_retro_foliage\//, how: 'PACK', src: 'Retro Foliage: Pixel Art Nature Kit · AFGameAssets · bought by mondo (in a game yes, never redistributed as standalone source files); the kit\'s meshes and its own season leaf pictures, turned to GLB by bake-foliage.py' },
    { re: /Assets\/world\/packs\/handpainted_flowers\//, how: 'PACK_ANON', src: "Handpainted flower assets (mondo's 2026-11-20 upload: one .blend + one sheet; no author or licence file in the zip), turned to GLB by bake-foliage.py" },
    // THE ALIEN SHIPS (2026-11-20, data.js ship_* rows; docs/notes/models-assets.md "THE ALIEN SHIPS")
    { re: /Assets\/world\/props\/meshy\/ships\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology low poly; THE ALIEN SHIPS, one per alien race, mondo OK on every piece 2026-11-20; originals in project files alien-ships/)' },
    // THE WEAPONS IN THE HANDS (2026-11-22; data.js wp_* rows)
    { re: /Assets\/world\/props\/meshy\/weapons\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology low poly; THE WEAPONS IN THE HANDS, mondo 2026-11-22; originals in project files weapon-hands/)' },
    // THE BOUNCE CASTLE (2026-12-07): stored on R2 only, NOT in the game (no catalogue row); mondo picked A of two
    { re: /Assets\/world\/props\/meshy\/bounce\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology ~10k tris; an inflatable bounce castle mondo asked for 2026-12-07, stored in the bucket, not placed or catalogued; originals in project files bounce-house/)' },
    // HYPERBOLEA'S SET PIECES (2026-11-30, data.js hb_* rows; docs/notes/models-assets.md "HYPERBOLEA'S SET PIECES")
    { re: /Assets\/world\/props\/meshy\/bugs\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; THE BUG COLONY, mondo 2026-12-24; originals in project files bug-colony-tree/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/siderooms\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; THE SIDE ROOMS, mondo 2026-12-28: the waiting room\'s sleeping moon, the showroom\'s show hand, the Queen\'s Chamber\'s sun boat; originals in project files side-rooms/models/)' },
    { re: /Assets\/world\/props\/meshy\/space\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; OUTER SPACE, THE WILDS, mondo 2026-12-28: the giant helmet, the black monolith, the Mars king\'s head and gate, the ring ice, the ringed clock, the black glass blades)' },
    { re: /Assets\/world\/props\/meshy\/insides\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; THE BARE INSIDES, mondo 2026-12-28: the Catacombs\' burial niche, bone wall and bone chandelier, the Temple\'s pearl clam, the mall\'s giant tape, sneaker, eye and pretzel; originals in project files weakest-visuals-batch9/models/)' },
    { re: /Assets\/world\/props\/meshy\/woodroads\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; THE WOODLAND ROADS, mondo 2026-12-28; originals in project files forest-roads-dressed/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/jazz\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; A MINOR CATASTROPHE, Disaster City\'s jazz club: the grand piano, the tenor saxophone, the double bass; mondo\'s OK 2026-12-25; originals in project files jazz-lounge/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/city-ir\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; THE SWEEP, Disaster City\'s Industrial + Southside: the scrap giant\'s head, the dot car, the TV tree, mondo 2026-12-28)' },
    { re: /Assets\/world\/props\/meshy\/dumb\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; THE D.U.M.B. REBUILT: the detector, the ring magnet, the war console, the vat, the tram, the blast door, the freight lift, the jet under a sheet; seated + the detector put together from two of them by bake-dumb-models.py; raw files in project files dumb-rebuild/models/)' },
    { re: /Assets\/world\/props\/meshy\/hell\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; HELL, THE REBUILD: the skull, the lava spout, the chain link; hell_chains = the link hung 119 times by docs/areas/afterlife/hell-chains.js; mondo 2026-12-24; originals in project files hell-rebuild/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/hyperbolea\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology low poly; HYPERBOLEA\'S SET PIECES, the sword-and-sorcery district, mondo 2026-11-30; originals in project files hyperbolea-set-pieces/)' },
    { re: /Assets\/world\/props\/meshy\/henge_hollow\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology; Stonehenge\'s fallen sarsen + lintel, Hollow Earth\'s dinosaur nest; mondo 2026-12-25; originals + gen.py in project files polish-hollow-henge/models/)' },
    { re: /Assets\/world\/props\/meshy\/neighborhoods\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology; Disaster City\'s freight train (the green box car = the red one recoloured) + open-air movie screen; mondo 2026-12-25; originals in project files dc-neighborhoods-polish/models/)' },
    { re: /Assets\/world\/props\/meshy\/olympus\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; MOUNT OLYMPUS REBUILT: the 52 m colossus, the marble throne; mondo 2026-12-25; originals in project files olympus-pole-rebuild/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/vatican\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d latest, standard topology ~83k triangles; THE RESURRECTION, the Basilica apse backdrop, mondo 2026-12-01; originals in project files resurrection-statue/)' },
    // ANTARCTICA REBUILT (2026-12-24, data.js ant_* rows; docs/notes/areas-complexes.md "ANTARCTICA REBUILT, PLAN 4")
    { re: /world\/kits\/hyperbolea\//, how: 'CODE_FILE', src: 'HYPERBOLEA, THE REBUILD: every cliff of the room as one model, cut round its rock squares in code (bake-hyperbolea-land.py: sandstone strata from the PSX Western Desert pack\'s own sheets, mossy stone and basalt columns from the horror sheets; mondo 2026-12-25)' },
    { re: /world\/kits\/cove\//, how: 'CODE_FILE', src: 'THE FROZEN SEA + PIRATES\' COVE: the broken galleon\'s two halves, the cave, the clear ice (built in code from sheets already in the game), the two Great Berg halves (Meshy, cut to the squares) and the Kraken as it froze (the game\'s own, no bones); bake-cove-kit.py' },
    { re: /Assets\/world\/horizon\/hz_/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology, one 1024 px sheet: shrink.js); THE HORIZON MODELS: the far sky\'s doors, stair, monolith, block of flats, sea rocks, the far skyline and basilica (mondo 2026-12-27; pictures, originals + gen.py in project files horizon-shapes/)' },
    { re: /world\/props\/meshy\/astral\//, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; THE ASTRAL REALM, REBUILT: the bed frame, the open jaw, the blank book; mondo's OK 2026-12-25)" },
    { re: /world\/props\/meshy\/deep\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; ATLANTIS + THE DEEP, REBUILT, 2026-12-24)' },
    { re: /world\/props\/meshy\/cove\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; THE FROZEN SEA + PIRATES\' COVE, 2026-12-24)' },
    { re: /Assets\/world\/props\/meshy\/antarctica\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d low poly, the ice sheets then brightened: the `_2` files are the ones in the game; ANTARCTICA REBUILT, mondo 2026-12-24 "Build all of it"; originals in project files antarctica-rebuild/models/)' },
    // THE SEWERS REBUILT (2026-12-24, data.js sw_* rows; docs/notes/areas-complexes.md "THE SEWERS REBUILT, PLAN 2")
    { re: /Assets\/world\/props\/meshy\/sewers\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology low poly, then fitted to whole battle squares; THE SEWERS REBUILT, mondo 2026-12-24 "Build all of it"; originals in project files sewers-rebuild/models/)' },
    // THE KATANA + FLORA MESHY BATCH 1 (2026-11-20, docs/plans/meshy-flora-katana/BATCH1.md; data.js kt_* / fl_* rows)
    { re: /Assets\/world\/(props\/meshy\/katana|nature\/flora\/meshy)\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5 smart-topology low poly; THE KATANA + FLORA MESHY BATCH 1, mondo OK on every piece 2026-11-20; originals in project files meshy-flora-katana-b1/)' },
    { re: /Assets\/world\/landmarks\/tenochtitlan\/tn_(serpent_head|sun_stone|chacmool|eagle_statue)\.glb/, how: 'MESHY', src: 'Tenochtitlan\'s carved stones (2026-12-24)' },
    { re: /Assets\/world\/landmarks\/leyline\//, how: 'CODE_FILE', src: 'THE LEY LINE (2026-12-24): the stone gates, the T-pillar ring, the bed of light, the watch tower, the rest house and the shrines, built in code by bake-leyline.py on small tinted copies of the game\'s own wall sheets' },
    { re: /Assets\/world\/landmarks\/tenochtitlan\//, how: 'CODE_FILE', src: 'TENOCHTITLAN (2026-12-24): the pyramid, ball court, star tower, skull rack and painted houses, built in code by bake-tenochtitlan.py on small tinted copies of the game\'s own wall sheets' },
    { re: /Assets\/world\/landmarks\/agartha\/agartha_spire/, how: 'MESHY', src: 'the crystal Spire of Agartha (2026-12-24)' },
    { re: /Assets\/world\/landmarks\/agartha\//, how: 'CODE_FILE', src: 'AGARTHA, THE CRYSTAL CITY (2026-12-24): the cavern rock and the city, built in code by bake-agartha-city.py' },
    { re: /Assets\/world\/landmarks\/caves\//, how: 'CODE_FILE', src: 'THE DUG CAVES (2026-12-24): the rock, floors and dripstone of the Cavern and the tunnels, built in code by bake-caves.py' },
    { re: /Assets\/world\/landmarks\/babel\/babel_guardian\.glb/, how: 'MESHY', src: 'the winged bull of Babel\'s gate (2026-12-24)' },
    { re: /Assets\/world\/landmarks\/babel\//, how: 'CODE_FILE', src: 'THE TOWER OF BABEL (2026-12-24): the hollow round tower, its crown, clouds, kiln, brick stack and far copy, built in code by bake-babel.py on small tinted copies of the game\'s own wall sheets' },
    { re: /Assets\/world\/nature\/flora\/giant_(tree(_far)?|log|grass_[12]|fern|web)\.glb/, how: 'CODE_FILE', src: 'THE GIANT TREE of the Bug Colony (2026-12-24), its hollow log, grass, fern and web: 180 m, trunk with the root gate, roots, boughs, leaf masses, vines, moss and its pictures all built by `python3 bake-giant-tree.py` (the pack oak gives its leaf green and the grain of its bark); `_far` = the light copy for horizons' },
    { re: /Assets\/world\/nature\/flora\/world_tree\.glb/, how: 'CODE_FILE', src: 'THE WORLD TREE (2026-11-29): the giant white tree over the North Pole, trunk, boughs, leaf puffs and its pale leaf + bark pictures all built by `python3 bake-trees.py --world-tree`; no pack file in it' },
    { re: /flora\/bug_root_ramp\./, how: 'CODE_FILE', src: 'THE BUG COLONY\'s PvP map (2026-12-25): the giant tree\'s root lying over the board\'s two free corners, built in code with bake-giant-tree.py\'s bark and moss (bake-bug-root.py)' },
    { re: /flora\/(bug_nest|bug_hive)\./, how: 'CODE_FILE', src: 'THE BUG COLONY: the giant tree\'s ant nest + honeycomb halls and the bee hive outside, built in code from the pack bark and mondo\'s own ground sheets (bake-giant-tree.py, bake-bug-nest.py, bake-bug-hive.py)' },
    { re: /Assets\/world\/nature\/flora\//, how: 'PACK', src: 'THE FLORA FIELD: every small plant of the Retro Foliage kit (AFGameAssets) and the hand-painted flowers in one file on one sheet (bake-foliage.py); three-renderer.js grows it round the walker by climate (data.js ZONE_FLORA)' },
    { re: /Assets\/foilage\/OBJ\//, how: 'PACK', src: 'LowPoly nature · Quaternius · CC0' },
    { re: /Assets\/foilage\/(FBX|Blends)\//, how: 'PACK', src: 'LowPoly nature · Quaternius · CC0 (the same trees as FBX / .blend; the game loads the OBJ)' },
    { re: /Assets\/foilage\/retrotreepack\/GLB\/[^/]*_full\.glb/, how: 'CODE_FILE', src: 'THE PAINTED TREES: trunk, boughs, leaf puffs and the leaf pictures built by bake-trees.py; only the bark picture is the Retro Tree Pack\'s (Pizza Doggy licence)' },
    { re: /Assets\/foilage\/retrotreepack\//, how: 'PACK', src: 'Retro Tree Pack · Pizza Doggy · Pizza Doggy licence, NOT CC0 (no AI use of the assets, no redistributing them as standalone files)' },
    // 2026-11-08 (mondo bought it with the creator's coupon): the whole pack, one folder per pack category, not wired yet (MODEL_LIST §12b)
    { re: /Assets\/world\/packs\/pizzadoggy_psx_mega_pack\//, how: 'PACK', src: 'PSX Mega Pack · Pizza Doggy · Pizza Doggy licence, NOT CC0 (no AI use of the assets, no redistributing them as standalone files)' },
    { re: /Assets\/Metro_PSX\//, how: 'PACK', src: 'Metro PSX · Elbolilloduro · CC0' },
    // THE PSX STORAGE & CONSTRUCTION PACK (2026-11-30, mondo's upload for Disaster City's Industrial district): every piece its own GLB (bake-construction-pack.py; data.js HQ_CATALOGUE_ALL `con_*`)
    { re: /Assets\/world\/packs\/aquicor_psx_storage_construction\//, how: 'PACK', src: 'PSX Low-Poly Storage & Construction Pack · AQUICOR (CGTrader) · bought by mondo, the pack README\'s licence: personal + commercial use and changes allowed, no redistributing or repackaging the assets as-is (some pictures derived from modified Freepik resources) · each of the 198 pieces cut out of the pack\'s one GLB by bake-construction-pack.py, meshes and pictures unchanged' },
    // THE PSX HOME INTERIOR PACK (2026-12-01, mondo's upload for the Conspiracy Theorist's garage + every interior in the game): every piece its own GLB (bake-home-pack.py; data.js HQ_CATALOGUE_ALL `home_*`)
    { re: /Assets\/world\/packs\/aquicor_psx_home_interior\//, how: 'PACK', src: 'PSX Low-Poly Home Interior Props Pack · AQUICOR (CGTrader) · bought by mondo, the pack README\'s licence: personal + commercial use and changes allowed, no redistributing or repackaging the assets as-is (some pictures derived from modified Freepik resources) · 323 pieces cut out of the pack\'s one GLB by bake-home-pack.py, meshes and pictures unchanged' },
    // THE PSX WESTERN INTERIOR PACK (2026-11-30, mondo's upload): every piece its own GLB (data.js HQ_CATALOGUE_ALL west_*; first placed in the Desert's Western Town)
    { re: /Assets\/world\/packs\/bitsoft_japanese_school\//, how: 'PACK', src: 'Japanese School · BitSoft (fab.com) + a portable tape recorder (cgtrader) · bought by mondo (12-01 upload); the pack readme: personal + commercial use, never redistributed or resold as an asset; each classroom piece cut from the single-classroom .blend to its own GLB by bake-school-pack.py, pictures unchanged (DOOR_HQ catalogue jsch_*)' },
    { re: /Assets\/world\/packs\/nikogillsky_psx_western_interior\//, how: 'PACK', src: 'PSX Western Interior Pack · NiKo Gillsky (itch.io) · bought by mondo, the pack page\'s licence (no licence file in the zip; each piece exported to its own GLB in Blender, pictures unchanged; DOOR_HQ.catalogue west_*)' },
    { re: /Assets\/halloween\//, how: 'PACK', src: 'Halloween pack · Elbolilloduro · CC0' },
    // THE PSX GRAVEYARD PACK (2026-11-15): BlenderVoyage's pack (mondo's upload), each piece cut into its own GLB (data.js HQ_CATALOGUE_GRAVEYARD)
    { re: /Assets\/world\/packs\/blendervoyage_graveyard\//, how: 'PACK', src: 'PSX Halloween Graveyard (free version) · BlenderVoyage · the pack page\'s licence (each piece cut out of the pack\'s one GLB, unchanged)' },
    { re: /Assets\/christmas\//, how: 'PACK', src: 'Christmas pack · Elbolilloduro' },
    // THE MOLTEN MAPS SCI-FI PACK (2026-12-24): the Spaceship's inside (bake-molten.js; data.js HQ_CATALOGUE_ALL `mlt_*`)
    { re: /Assets\/world\/packs\/moltenmaps_scifi\//, how: 'PACK', src: 'Molten Maps SciFi Asset Pack · Moltenbolt · CC0 · each piece written to its own GLB by bake-molten.js, art unchanged' },
    // THE MILITARY VEHICLES PACK (2026-11-30): mondo's upload for Area 51 + the General's air strikes, each vehicle its own GLB (bake-military-pack.py; data.js HQ_CATALOGUE_ALL `mil_*`)
    { re: /Assets\/world\/packs\/bitsoft_military_vehicles\//, how: 'PACK', src: 'Military Vehicles · BitSoft (fab.com / itch.io / cgtrader) · bought by mondo; the readme\'s licence: personal and commercial use, no resale as an asset · each vehicle written out of the pack\'s one .blend as its own GLB by bake-military-pack.py (nose to +Z, wheels at y 0; meshes and pictures unchanged; rotors and the turret kept as their own nodes)' },
    // THE PSX FLORIDA BEACHFRONT PACK (2026-11-30): mondo's upload for the Beach and the shores, the free sampler's 15 pieces (bake-florida-pack.js; data.js HQ_CATALOGUE_ALL `fl_*`)
    { re: /Assets\/world\/packs\/assetsfactory_psx_florida_beachfront\//, how: 'PACK', src: 'PSX 80s Florida Beachfront 3D Kit (free sampler) · AssetsFactory · AssetsFactory Asset License v1.0 in the zip (use in games, commercial or not; no resale of the files; credit appreciated, not required; "no AI was used") · the pack\'s PS1-look GLBs, unchanged but for the collision shells taken out and the foot set on the origin by bake-florida-pack.js' },
    // THE PSX MELEE PACK (2026-11-30): mondo's upload for the Woods' cabins, 24 tools / weapons as DECOR props (bake-melee-pack.py; data.js HQ_CATALOGUE_ALL `mel_*`)
    { re: /Assets\/world\/packs\/nikogillsky_psx_western_desert\//, how: 'PACK', src: 'PSX Western Desert Pack · NiKo Gillsky (itch.io, $2.99) · bought by mondo, the pack page\'s licence (no licence file in the zip; each piece written from the pack\'s .fbx to its own GLB by bake-desert-pack.py, meshes and pictures unchanged; DOOR_HQ.catalogue wdes_*)' },
    { re: /Assets\/world\/packs\/psx_melee\//, how: 'PACK', src: 'PSX Melee Pack (mondo\'s upload PSX-Melee-Pack.rar 2026-11-30) · maker and licence not in the archive · every tool written from the pack\'s .obj + .png by bake-melee-pack.py (turned, centred, scaled to metres; meshes and pictures unchanged): lying, leaning and bloody looks' },
    // THE PSX CANDLES (2026-11-30): mondo's upload to the R2 inbox (dirtymondo/inbox/candles/), ten candles / candlesticks, each lit (bake-candles.py; data.js HQ_CATALOGUE_ALL `cnd_*`)
    { re: /Assets\/world\/packs\/cgtrader_psx_candles\//, how: 'PACK', src: 'Candles (low poly, one 450 px sheet; CGTrader download, mondo\'s upload 2026-11-30 as CandlesBLEND / FBX / OBJ .rar) · maker and licence not in the archives · each of the 10 pieces written out of the pack\'s .blend by bake-candles.py at a quarter size, mesh, UVs and colour sheet unchanged; the flame on each wick is two cards drawn by the tool (the pack\'s candles are unlit)' },
    // THE MEDIEVAL HUT PACK (2026-11-30): mondo's upload for Came A Lot's insides, every piece its own GLB (bake-medieval-hut.py; data.js HQ_CATALOGUE_ALL `mh_*`)
    { re: /Assets\/world\/packs\/medieval_hut_interior\//, how: 'PACK', src: 'PS1 Style Medieval Hut Interior (game ready assets pack) · maker and licence not in the zip (mondo\'s upload 2026-11-30: the store page says) · each of the 21 pieces written out of the pack\'s one .blend as its own GLB by bake-medieval-hut.py, meshes and pictures unchanged' },
    // THE PACK ROADS (2026-11-09): every piece of Elbolilloduro's Roads pack, one GLB each (bake-roads.py; data.js HQ_CATALOGUE_ROADS)
    { re: /Assets\/world\/packs\/elbolilloduro\/roads\//, how: 'PACK', src: 'Roads · Elbolilloduro · CC0 (every piece of the pack cut into its own GLB in Blender by bake-roads.py; data.js HQ_CATALOGUE_ROADS, editor group Roads)' },
    // THE MESHY SWAP (2026-11-03): one piece cut out of an Elbolilloduro pack scene by Claude in Blender (bake-pack-pieces.py), Assets/misc/ebd_<pack>_<item>.glb
    // THE CIVIC INTERIOR PIECES (2026-11-15, the Civic Center interiors' second pass; mondo 11-13 22:33 "make meshy versions of them"; claims: project files meshy/interior-claims.md)
    { re: /Assets\/world\/props\/meshy\/(turnout_gear_rack|hose_rack|scba_rack|ladder_wall_rack|card_catalog|microfiche_reader|city_scale_model|city_seal|judges_bench|witness_stand|lady_justice|mugshot_wall|riot_gear_rack|steel_toilet|giant_hourglass|astronomical_clock|rifle_rack|footlocker|field_radio|number_dispenser|now_serving_sign|brochure_rack|form_counter|ballot_box)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; Disaster City Civic interiors, mondo 2026-11-13 22:33; originals in project files disaster-city-civic/interiors2/meshy/)' },
    // THE FINANCIAL INTERIOR PIECES (2026-11-14, the Financial interiors' second pass; mondo 11-13 22:33 "make meshy versions of them"; claims: project files meshy/interior-claims.md)
    { re: /Assets\/world\/props\/meshy\/hero_statue_(landing|crossed)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; Hero Plaza NEW YORK pass, mondo picked concept 2 on 2026-11-15; originals in project files disaster-city-hero-plaza/nyc/)' },
    { re: /Assets\/world\/props\/meshy\/tomb_plaque\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (text-to-3d preview 01a1df63, refine 01a1e0d0; the Tomb of the University district, mondo OK on the concept 2026-11-15 20:04)' },
    { re: /Assets\/world\/props\/meshy\/(chesterfield_sofa|wingback_chair|bar_stool|key_rack|money_counter|deposit_box_wall|cash_cart|money_sacks|marble_bust|atm|evidence_board|reel_to_reel|radio_console|map_table|paper_shredder|newspaper_rack|floor_safe|stock_ticker|iron_garden_bench|bird_cage|stone_urn|concierge_podium)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; Disaster City Financial interiors, mondo 2026-11-13 22:33; originals in project files disaster-city-financial/meshy/)' },
    // THE INDUSTRIAL INTERIOR PIECES (2026-11-14, the Industrial interiors' second pass; mondo 11-13 22:33 "make meshy versions of them"; claims: project files meshy/interior-claims.md)
    { re: /Assets\/world\/props\/meshy\/(pd_[a-z0-9_]+)\.glb$/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; the plot dungeons, mondo 2026-11-15: "Make a new lever"; originals in project files dungeons/meshy/)' },
    // THE SPELL POLISH PROPS (2026-11-28, mondo: "otherwise make a meshy list"; the spell polish threads' own Meshy props)
    { re: /Assets\/world\/props\/meshy\/spells\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d, textures 1024 px; THE SPELL POLISH, mondo 2026-11-28; originals in project files spell-polish/)' },
    // THE INTERNET MODELS + ICONS (2026-11-18, the Internet zone's real models; data.js THE INTERNET MODELS / ICONS)
    { re: /Assets\/world\/props\/meshy\/internet\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; THE INTERNET MODELS, mondo 2026-11-18; originals in project files internet-models/)' },
    { re: /Assets\/world\/vistas\//, how: 'CODE_FILE', src: 'THE VISTAS (2026-11-29): the far mountains outside a map, built by bake-vistas.py from open elevation surveys (Mapzen / AWS Terrain Tiles, SRTM, public domain: Licancabur, the Panamint Range, the Calico Mountains, Monument Valley, Fitz Roy, the San Gabriels); mesh thinned in code, colour sheet painted in code from the land\'s own slope, water flow and height. No pack picture.' },
    { re: /Assets\/world\/props\/meshy_decor\/(wall_padding|hearth_logs|cubicle_panel|door_trellis|evac_button|garbage_chute|heal_machine|nurse_module|orb_pedestal|price_stand|serving_line|carcass|card_rack|anthill|chrysalis)\.glb$/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; THE PLAIN SHAPES OUT, the weakest visuals batch 5, mondo 2026-12-27; originals in project files plain-props-20261228/)' },
    { re: /Assets\/world\/props\/internet_icons\//, how: 'CODE_FILE', src: 'THE INTERNET ICONS: a flat icon traced + extruded in code by Claude (cv2 + trimesh); icons from the SunGraphica Minimal Game Icons pack (envelope, speech bubble, folder, heart, like; credit SunGraphica) and Phosphor Icons (pointer, document, picture, bell; MIT)' },
    // THE WISH LIST (2026-11-16, mondo: "make these models with meshy" on MODEL_WISHLIST.md, the district threads' NEEDS A MODEL lists; data.js HQ_CATALOGUE_WISHLIST)
    { re: /Assets\/world\/props\/meshy\/threshold\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; THE THRESHOLD, Janus\'s room under H-Wing, mondo 2026-12-01; originals in project files janus-boss-room/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/hospital\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; NEW HAVEN HOSPITAL, mondo 2026-12-01; originals in project files hospital-plan/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/hero_uni\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; the bronze fist, red typewriter, bronze tornado, marble hand and chess knight, the white knight = the black one with its sheet lightened; HERO PLAZA + THE UNIVERSITY, THE SWEEP, weakest visuals batch K, 2026-12-28)' },
    { re: /Assets\/world\/props\/meshy\/dusk\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; THE DUSK DISTRICTS, Bayside + Entertainment, the visual sweep batch L, 2026-12-28; originals in project files weakest-visuals-sweep2/batch-l/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/snow\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d meshy-t2.5; the four `under_*` / `ice_pool` files are flat panes made off a picture; THE SNOW FIELDS, weakest visuals batch D, 2026-12-28; originals + tools in project files snow-areas-20261228/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/doorhq\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept picture -> image-to-3d; the DOOR HQ dressing, weakest visuals batch 2, 2026-12-28; originals in project files door-hq-dressing/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/highway\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; THE DESERT HIGHWAYS\' SIGHTS, the weak-visuals sweep, 2026-12-28; originals in project files weakest-highways/)' },
    { re: /Assets\/world\/props\/meshy\/mall\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; THE CITY INSIDES rebuild, the clothes dummy, mondo 2026-12-25)' },
    { re: /Assets\/world\/props\/meshy\/newhaven\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; NEW HAVEN\'s bike shop + print shop, 2026-12-02; originals in project files new-haven-interiors/meshy/)' },
    { re: /Assets\/world\/props\/meshy\/doorhq\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (image-to-3d meshy-t2.5; THE DOOR HQ POLISH, 2026-12-25; originals in project files door-hq-polish/meshy/; the seven of 12-28: door-hq-top-hwing/meshy; the map from Natural Earth coastlines, public domain)' },
    { re: /Assets\/world\/props\/meshy\/dc_squares\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d; THE BARE SQUARES, Disaster City Financial + Civic Center, 2026-12-28; originals in project files weakest-visuals-sweep2/batch-j/models/)' },
    { re: /Assets\/world\/props\/meshy\/wishlist\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept nano-banana-pro -> image-to-3d meshy-t2.5; THE WISH LIST, mondo 2026-11-16; originals in project files meshy-wishlist/)' },
    { re: /Assets\/world\/props\/meshy\/(saguaro_cactus|prickly_pear|covered_wagon|water_tower_west|hitching_rail)\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (concept -> image-to-3D) for the Desert, mondo's OK 2026-11-15" },
    { re: /Assets\/world\/props\/meshy\/(woods_cabin(_open)?|owl_statue|missing_board)\.glb/, how: 'MESHY', src: "Meshy AI, made by Claude through the Meshy API (concept -> image-to-3D) for the Woods' horror pass, mondo's OK 2026-11-15" },
    { re: /Assets\/world\/props\/meshy\/(steam_turbine|centrifugal_pump|gate_valve|high_bay_lamp|gauge_board|metal_lathe|drill_press|tool_pegboard|gas_cylinder_rack|air_compressor|jet_engine_stand|aircraft_tug|maintenance_stairs|rocket_engine|signal_lever_frame|railway_lantern|platform_scale|chain_hoist|ship_model|cable_drum)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; Disaster City Industrial interiors, second pass, 2026-11-14)' },
    { re: /Assets\/world\/props\/meshy\/(greek_amphora|museum_vitrine|gallery_ottoman|painting_landscape|painting_portrait|painting_seascape|arms_trophy|squat_rack|rowing_machine|exercise_bike|medicine_ball_rack|ride_on_mower|ball_cart|line_marker|tackling_sled|ticket_machine|metal_detector|scarf_rack)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; Disaster City Sports + Culture interiors, second pass, 2026-11-14)' },
    // THE BAYSIDE INTERIOR PIECES (2026-11-13, mondo 22:33 "make meshy versions of them. The surfboards, for example"; claims: project files meshy/interior-claims.md)
    { re: /Assets\/world\/props\/meshy\/(surfboard_long|surfboard_short|surfboard_fish|surfboard_rack|wetsuit_rail|sunglasses_spinner|luggage_cart|cinema_seat_row|forklift|wrapped_pallet|outboard_motor|lobster_traps|fishing_net_wall|ship_wheel|ships_bell)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3d; Disaster City Bayside interiors, mondo 2026-11-13: "make meshy versions of them"; originals in project files meshy/bayside/)' },
    { re: /Assets\/world\/packs\/elegantcrow_beach\//, how: 'PACK', src: 'Beach Props Pack · Elegant Crow (itch.io, name your own price; the author OKs commercial use) · OBJ -> GLB by Claude (Disaster City Bayside interiors)' },
    // THE INDUSTRIAL PACK (2026-11-13, Disaster City's Industrial district): domi236's PS1/PSX Industrial Pack #1, cut by bake-pack-pieces.py ind_*
    // THE PLAYGROUND (2026-11-13, the city prop pass): Cursedlake's PS1 Playground from mondo's asset-packs folder, cut by bake-pack-pieces.py play_*
    { re: /Assets\/world\/packs\/cursedlake_playground\//, how: 'PACK', src: 'PS1 Playground · Cursedlake · from mondo\'s asset-packs folder (each piece cut out in Blender by bake-pack-pieces.py play_*; DOOR_HQ.catalogue play_*, Disaster City)' },
    { re: /Assets\/world\/packs\/domi236_industrial\//, how: 'PACK', src: 'PS1/PSX Industrial Pack #1 · domi236 (itch.io) · CC0 (each piece cut out in Blender by bake-pack-pieces.py ind_*; DOOR_HQ.catalogue ind_*, Disaster City)' },
    { re: /Assets\/misc\/ebd_\w+_city_/, how: 'PACK', src: 'Pizzeria PSX / Gas Station / DINER / BurgerPiz / 6twelve / Tacos / Laundry / VHS Shop / House / Quequis House · Elbolilloduro · CC0 (the scene\'s whole building cut out in Blender by bake-pack-pieces.py city_*; Disaster City, docs/disaster-city/pack-claims.md)' },
    { re: /Assets\/misc\/ebd_buildings_/, how: 'PACK', src: 'Buildings · Elbolilloduro · CC0 (one shop block cut out in Blender; HQ_PACK_BUILDINGS)' },
    { re: /Assets\/misc\/ebd_pizzeria_/, how: 'PACK', src: 'Pizzeria PSX · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_diner_/, how: 'PACK', src: 'DINER · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/meshy_babel_house_/, how: 'MESHY', src: 'Meshy image-to-3D from Claude\'s concept, mondo OK\'d 11-05 (DOOR_HQ.catalogue babel_house_*, the Babel room)' },
    { re: /Assets\/misc\/ebd_trailerscene_/, how: 'PACK', src: 'Trailer Park · Elbolilloduro · CC0 (one whole trailer cut out of the scene in Blender; DOOR_HQ.catalogue trailer_home_N in Area 51 + Skinwalker rooms)' },
    { re: /Assets\/misc\/ebd_abandonedhouse_(?!house)/, how: 'PACK', src: 'Abandoned House · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_dinerscene_/, how: 'PACK', src: 'DINER · Elbolilloduro · CC0 (piece cut out of the DINER scene in Blender)' },
    { re: /Assets\/misc\/ebd_abandonedhouse_/, how: 'PACK', src: 'Abandoned House · Elbolilloduro · CC0 (the house exterior cut out in Blender, basement cut; DOOR_HQ.catalogue abandoned_house past the Haunted grounds)' },
    { re: /Assets\/misc\/ebd_trailerpark_/, how: 'PACK', src: 'Trailer Park · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_6twelve_/, how: 'PACK', src: '6TWELVE · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_psx3_/, how: 'PACK', src: 'Paquete de modelos psx 3 · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_laundry_/, how: 'PACK', src: 'Laundry · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_house_/, how: 'PACK', src: 'House · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_vhsshop_/, how: 'PACK', src: 'VHS Shop · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_metro_/, how: 'PACK', src: 'Metro PSX · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_tacos_/, how: 'PACK', src: 'Tacos · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_busstop_/, how: 'PACK', src: 'Bus stop · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_survival_/, how: 'PACK', src: 'Survival PSX · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_vegetation_/, how: 'PACK', src: 'Vegetation · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_housesonwater_/, how: 'PACK', src: 'Houses on the water · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_mine_/, how: 'PACK', src: 'Mine · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_burgerpiz_/, how: 'PACK', src: 'BurgerPiz · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/ebd_gasstation_/, how: 'PACK', src: 'Gas station · Elbolilloduro · CC0 (piece cut out in Blender)' },
    { re: /Assets\/misc\/molten_/, how: 'PACK', src: 'Molten Maps SciFi Asset Pack · Moltenbolt · CC0' },
    { re: /races\/hondacivic\/ew_sedan_unit_/, how: 'MESHY', src: 'Meshy image-to-3D sedan + rigged core, the unit forms cut by bake-sedan-bot.py --unit' },   // THE SEDAN BOT IS THE UNIT (2026-11-27)
    { re: /vehicles\/sedan_bot\//, how: 'MESHY', src: 'Meshy image-to-3D, cut into panels + rigged core (bake-sedan-bot.py)' },   // THE SEDAN BOT (2026-11-27)
    { re: /Assets\/vehicles\//, how: 'PACK', src: 'Low-poly cars · GGBot' },
    { re: /Assets\/stairs\/stairs_railings/, how: 'PACK', src: 'Stairs & Railings · ATD-London · CC-BY 4.0 (credit required)' },
    { re: /Assets\/stairs\/stairs\.glb/, how: 'PACK', src: 'Stairs · Ansh_Singla · CC-BY 4.0 (credit required)' },
    { re: /Assets\/misc\/Castles_and_Forts\.glb/, how: 'PACK', src: 'Castle and Fort Builder Pack · McSteeg (itch.io) · free for games, credit given' },
    { re: /UFO_Low_Poly\.fbx/, how: 'PACK', src: '3D Game Ready UFO Spaceship · FlexUnit · CC0' },
    { re: /_sway\.glb$/, how: 'MESHY_C', src: 'Meshy rig + spring-bone cape chain baked by Claude (bake-sway.py)' },
    { re: /Assets\/world\/props\/meshy\/pastry_case\.(opt\.)?glb$/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API for the Disaster City interiors (University pass 2; its catalogue row carried by Southside pass 2)' },
    { re: /Assets\/world\/props\/meshy\/(boxing_ring|punching_bag|speed_bag|weight_bench|dumbbell_rack|boxing_gloves|car_lift|tire_stack|tool_chest|engine_hoist|wing_chun_dummy|dojo_weapon_rack|taiko_drum|votive_stand|candelabra|jewelry_case|steam_table|stock_pots)\.(opt\.)?glb$/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concept -> image-to-3D) for the Disaster City interiors, Southside pass 2 (mondo 11-13 22:33: "make meshy versions of them"); claims list project files meshy/interior-claims.md' },
    { re: /world\/props\/meshy\/(arcade_cabinet|pinball_machine|claw_machine|air_hockey_table|jukebox|roulette_table|blackjack_table|money_wheel|crystal_chandelier|mixing_console|drum_kit|guitar_amp|pa_speaker|followspot|film_camera|studio_light|directors_chair|film_projector|bread_rack|deck_oven|wedding_cake|costume_rack|makeup_vanity|wedding_arch|mirror_ball|music_stand|paper_lantern)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API for the Disaster City interiors, Entertainment district second pass (mondo 2026-11-13: "make a list of models needed/wanted but not in the bucket or game, and make meshy versions of them"; concepts project files dc-entertainment/pass2/)' },
    { re: /Assets\/props\/(police_barricade|flat_earth|heart_scales|maat_feather)\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (ultimate spell props, concepts picked by mondo 2026-11-03: barricade U01a, flat earth U03b, scales U04a, feather U06a)' },
    { re: /Assets\/props\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concepts approved by mondo, 2026-11-03; held props + worn gear, PR #827)' },
    { re: /Assets\/decor\//, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (concepts approved by mondo, 2026-11-03)' },
    // Meshy exports (mondo's, made on meshy.ai) — before the folder rows so a Meshy file in a pack folder still reads Meshy
    { re: /Assets\/misc\/wings\.glb$/, how: 'PACK_ANON', src: "Angel wings pair (mondo's upload, maker not recorded): retired 2026-10-27 for the single Meshy wings" },
    { re: /(^|\/)MAL\d_Sniper\.glb$/, how: 'MESHY_C', src: "Meshy animations from the male sniper, consolidated by Claude (a stray copy at the bucket root)" },
    { re: /Assets\/misc\/wings\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI (single wing, mirrored in code)' },
    { re: /races\/cursed_tv\/male\/cursed_tv\.glb$/, how: 'MESHY_C', src: "Meshy AI parts (the cutscene's AV cart, a new wood-cased TV, the haunted remote) put together by Claude in code (project files cursed-tv/models/assemble.mjs): the casters split off the cart so each wheel spins, rabbit ears + power cable built in code; no bones, the rig is three-renderer.js THE CURSED TV (2026-11-17)" },
    { re: /races\/(sophia|archon)\/(radiant|fallen|warden|jailer)\/Meshy_AI_(sophia|archon)_\w+_Running(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI from mondo's picks of the 11-29 ten-unit concepts (Sophia of the light + Sophia fallen, the lion-headed Archon warden + the masked Archon jailer), Meshy's own rig, bodies generated bare; every halo, sphere, light wing, chain and key ring is made in code (three-renderer.js THE GNOSTICS)" },
    { re: /races\/golem\/golem_stone_parts(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI, THE SEPARATE PARTS (2026-12-01, mondo: individual rocks): 11 whole rock models made apart by text-to-3D (head, chest, belly, pelvis, shoulder, upper arm, forearm, fist, thigh, shin, foot), textured from the old golem's own granite look, remeshed by Meshy; the repo tool bake-parts.py sets them on the old golem rig (pairs mirrored, 18 rocks), each skinned to one bone" },
    { re: /races\/skeleton\/male\/skeleton_bone_parts(_2)?(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI, THE SEPARATE PARTS (2026-12-01, mondo: individual bones): whole bone models made apart (text-to-3D; round 2: a jawless skull, a forearm and a hand made from clipped pictures, image-to-3D) (skull, jaw, neck, spine, breastbone, lower spine, pelvis, collarbone, rib, humerus, forearm, hand, femur, shin, foot), remeshed by Meshy; the repo tool bake-parts.py sets them on the old skeleton rig (pairs mirrored, ten ribs a side, 37 bones), each skinned to one bone" },
    { re: /races\/hydra\/male\/hydra(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI from mondo's pick of the 11-30 concepts (concept 3, the Pit Hydra: rust-red, iron collars, broken chains): a headless body with three stumps and one neck + head, modelled apart; the repo tool bake-hydra.py rigs the body (hips, chest, four legs, tail) and hangs seven copies of the neck on the stumps on bone chains, no Blender, the texture untouched (three-renderer.js THE HYDRA)" },
    { re: /races\/ouroboros\/male\/ouroboros(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI from mondo's pick of the 11-29 concepts (the day and night dragon, modelled STRAIGHT at his ask); the repo tool bake-ouroboros.py shortens the trunk, hangs it on one chain of 25 bones tail to head plus a jaw and two wing bones, and writes the rest pose as the ring. No Blender, the texture untouched (three-renderer.js THE OUROBOROS)" },
    { re: /races\/rider\/(male|female)\/rider_[mf]_mounted(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI raptor + Meshy AI rider (made + rigged by Claude through the Meshy API from mondo's picks 1 + 3 of the Hyperbolea beast concepts, 2026-11-30, project files hyperbolea-beasts/); the repo tool bake-rider.py seats the rider on the raptor in one skeleton, gives the raptor its bones and makes its clips (Idle, Trot, Gallop, Bite, Roar, Hit, Death)" },
    { re: /races\/(rider\/(male|female)\/Meshy_AI_rider_[mf]|beasttamer\/female\/Meshy_AI_beast_tamer)_Running(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI image-to-3d + Meshy's own rig, made by Claude through the Meshy API from mondo's picks of the Hyperbolea beast concepts (2026-11-30: the riders on foot 1 + 3, the Beast Tamer 7), project files hyperbolea-beasts/" },
    { re: /races\/mammoth\/male\/mammoth(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI mammoth from mondo's pick 5 of the Hyperbolea beast concepts (2026-11-30, project files hyperbolea-beasts/); the repo tool bake-mammoth.py weights it onto the elephant's bones (Assets/world/animals/elephant) and makes its clips (Idle, Walk, Run, Toss, Trumpet, Hit, Death)" },
    { re: /races\/artist\/male\/Meshy_AI_artist_Running(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI from mondo's pick of the 11-29 ten-unit concepts (artist A, the painter), Meshy's own rig; his three floating brushes are made in code (three-renderer.js THE ARTIST)" },
    { re: /races\/tarotdactyl\/male\/tarotdactyl_(wings|body)(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI from mondo's pick of the 11-29 ten-unit concepts (tarotdactyl B, sun and moon wings); Meshy's man-rig kept, its wings re-weighted to four new wing bones by bake-tarot.py (tarotdactyl_wings; tarotdactyl_body = the first upload, not loaded); the four-card fan is made in code from tarot_cards.png, one Meshy image cut into five cards (three-renderer.js THE TAROTDACTYL)" },
    { re: /races\/interface\/female\/interface_(body|cube)(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI from mondo's picks of the 11-29 transhumanist concepts (the marionette in bandages = interface_body, Meshy's own rig; the black server cube = interface_cube); hung together in code, every wire and the cube's pixel face made in code (three-renderer.js THE INTERFACE)" },
    { re: /races\/hourglass_girl\/female\/Meshy_AI_hourglass_(present|past|future)_Running(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI image-to-3d + Meshy's own rig, made by Claude through the Meshy API from mondo's picks of the 12-02 Hourglass concepts (B present, D past, E future); project files hourglass-unit/models" },
    { re: /races\/(venus\/female\/Meshy_AI_venus|emperor\/male\/Meshy_AI_emperor)_Running(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI image-to-3d + Meshy's own rig, made by Claude through the Meshy API from mondo's picks of the 11-29 concepts (Venus 21 on her shell, Emperor A); project files unit-concepts-20261129-ten/models" },
    { re: /races\/(witch\/male\/Meshy_AI_warlock|sorcerer\/male\/Meshy_AI_sorcerer|sorcerer\/female\/Meshy_AI_sorceress|wizard\/female\/Meshy_AI_wizardf)_Running(_v2)?(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI image-to-3d + Meshy's own rig, made by Claude through the Meshy API from mondo's picks of the 11-30 wizard split concepts (Warlock 2, Sorcerer 4, Sorceress 5, female Wizard 7); project files wizard-split/; the Warlock _v2 = his cloak re-weighted off the arms by bake-cape-fix.py (12-01)" },
    { re: /gear\/mount\/venus_shell(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI scallop shell (the same round), cut by Claude in code into a dish and a lid on its hinge (two nodes, shellDish + shellLid) so the lid moves: Venus's mount (three-renderer.js THE UNIT GEAR `mount`)" },
    { re: /races\/hollow\/male\/hollow(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI parts made from mondo's horror concept (the maw ring, ONE sleeping mask made as a whole head with its back half cut off in code, ONE limb, the finger chandelier, ONE crystal; project files char-concepts-20261123/models) put together by Claude in code (project files horror-hollow/assemble.mjs): the mask used four times, the limb cut into three jointed segments and used four times, the fingers split into six bunches, each its own node, for the Hollow race's moving-parts rig (three-renderer.js THE HOLLOW)" },
    { re: /races\/abomination\/male\/abomination(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI parts made from mondo's horror concept (the core, the head, ONE arm, ONE tentacle, the bone cage; project files char-concepts-20261123/models) seated cap first into the core's sockets by Claude in code (project files horror-plan-20261123/asm.js): the arm used twice (one mirrored) plus two small extra hands, the tentacle bent along paths into four back tentacles and the two leg tentacles, each its own node, for the Abomination race's moving-parts rig (three-renderer.js THE ABOMINATION)" },
    { re: /races\/boltzmann_brain\/male\/boltzmann_brain_v[24](\.opt)?\.glb$/, how: 'MESHY_C', src: "the Floating Brain's own Meshy model (2026-11-17) cut into moving pieces by Claude 2026-11-27 with the repo tool bake-brain.py: the brain, a real eyeball wrapped in the Meshy eye's own picture, two lids, the nine nerve tendrils on spring chains. No new Meshy credits" },
    { re: /races\/deepseafish\/male\/deep_sea_fish_v\d(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI parts made from Claude's deep sea fish concepts 2026-11-28 on mondo's order (he picked look C: the head with no lower jaw, the gulper jaw, the lure jellyfish, the straight eel tail, ONE side fan; project files deep-sea-fish/models) put together by Claude in Blender (project files deep-sea-fish/tools/assemble.py) on one skeleton: the tail bent along a curve and skinned down ten joints, the fan used twice, the lure's stalk and the two barbels made in the script" },
    { re: /races\/janus\/male\/janus2?(\.opt)?\.glb$/, how: 'MESHY_C', src: "THE STALKER (janus2, the body in the game since 2026-11-28; janus.glb = the first body, no longer loaded). Meshy AI parts made 2026-11-28 on mondo's order from the concept he picked (project files door-god/concepts/s1_stalker.png): 6 new part models (ONE stilt leg with half a pointed arch, the coffin frame, the coffin lid, ONE blade-toothed key, and two crowned heads, not used) + 5 kept from the first body (the Open head and the Closed head, on mondo's word the same day; the star keystone, ONE small door, ONE banner); project files door-god/models. Put together by Claude in Blender (project files door-god/tools/assemble2.py): the leg used twice with its stilt splayed, the lid cut down its seam into two leaves, the key four times, the two heads whole, back to back with a gap, the small door seven times, the banner four times cut in three, the portal sheets made in the script, every part a named node with its pivot (no bones); three-renderer.js THE GOD OF DOORS moves them" },
    { re: /races\/seraphim\/ophan_hoop(\.opt)?\.glb$/, how: 'MESHY_C', src: "THE OPHAN (the race id stays seraphim): ONE hoop of eyes, a Meshy AI model made 2026-11-28 from Claude's divine-creatures concept (project files divine-creatures/concepts/p_op_hoop.png), centred, sized and thinned by Claude in Blender (divine-creatures/tools/ophan_hoop.py); the game crosses two at a right angle (three-renderer.js seraphRings)" },
    { re: /races\/cherub\/male\/cherub_(Running|wing_up|wing_low|sword)(\.opt)?\.glb$/, how: 'MESHY', src: "THE CHERUB (2026-11-28, mondo picked the Gatekeeper of Claude's divine-creatures concepts): Meshy AI body (four faces, eyes, calf hooves) rigged by Meshy; the upper wing, the lower covering wing and the flame sword are separate Meshy AI parts (project files divine-creatures/models), textures halved in Blender (tools/slim.py); hung on the body in code (three-renderer.js THE UNIT GEAR)" },
    { re: /races\/seraph\/male\/seraph_(core|wing|tongs)(\.opt)?\.glb$/, how: 'MESHY_C', src: "THE SERAPH (2026-11-28, mondo picked the Space Age look of Claude's divine-creatures concepts): Meshy AI parts, the core, ONE wing (used six times, mirrored), the tongs with the coal (project files divine-creatures/models), textures halved in Blender (tools/slim.py); put together in code (three-renderer.js THE SERAPH)" },
    { re: /races\/saturn\/male\/saturn(\.opt)?\.glb$/, how: 'MESHY_C', src: "Made 2026-11-28 on mondo's order (a black cube with Saturn's rings and moons, Janus the biggest moon; the rings a red-orange accretion disk) and put together by Claude in Blender (project files saturn-boss/tools/assemble.py): the cube (six plates, edge lines, a core) and the four disk bands are shapes made in the script, textured by Meshy's retexture (saturn-boss/retex.py; the disk's bands then coloured by a heat ramp); the four ball moons are shapes made in the script wearing whole-surface maps painted on Meshy (text to image, saturn-boss/gen.py t_*) with relief worked out from the picture; the Janus moon is ONE Meshy image-to-3D face model (p_half) stood back to back with itself. Every part a named node with its pivot (no bones); three-renderer.js SATURN moves them" },
    { re: /races\/snowman\/male\/snowman(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI parts made from Claude's snowman concepts 2026-11-27 on mondo's order (ONE snowball, the carrot, ONE stick arm, the top hat, the scarf; project files snowman/models) put together by Claude in Blender (project files snowman/tools/assemble.py): the snowball used three times + once small in the twig hand, the stick twice, the scarf cut into its ring and two tails, coal lumps and twig brows made in the script, every part its own node, for the Snowman race's moving-parts rig (three-renderer.js THE SNOWMAN)" },
    { re: /races\/claymation\/(male\/claymation_kid|female\/claymation_girl)_shapes(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI, Claude's concepts (2026-12-03, mondo picked Kid A + Girl A, the Girl's display stand cut off): rigged by Meshy, then the clay shape keys baked in by bake-shapes.py (recipe clay: mallet, slam, snake, pancake, tall, ball, lump, split, dent1-4; the Girl welded smooth with --weld) for THE CLAYMATION KID; project files claymation-kid/" },
    { re: /races\/claymation\/parts\/claysaurus(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI clay velociraptor from Claude's concept (2026-12-03, the Claymation Kid's Claysaurus form); Meshy's rig refused it, so bake-claysaurus.py hangs it on its own bones in code (numpy, texture untouched); three-renderer.js THE CLAYMATION KID moves it" },
    { re: /races\/claymation\/parts\/(animator_hand|demon_head)(\.opt)?\.glb$/, how: 'MESHY', src: "Meshy AI image-to-3D from Claude's concepts (2026-12-03): the Animator's Hand (Squash, Re-sculpt, the death) and the demon head that grows out of the Claymation Kid's head in his finisher Say Cheese; unchanged" },
    { re: /races\/blackgoo\/black_goo_shapes(\.opt)?\.glb$/, how: 'MESHY_C', src: "mondo's Meshy Black Goo (rigged by Meshy) with eight shape keys baked in by the repo tool bake-shapes.py (recipe goo: spout, puddle, column, ring, wave, maw, split, flood; no Blender, mesh, skin and texture untouched) for THE SHAPE KEYS (2026-12-02, the shape-shifter rework)" },
    { re: /races\/topiary\/male\/Meshy_AI_topiary_(knight|overgrown)_Running(\.opt)?\.glb$/, how: 'MESHY', src: "THE TOPIARY (2026-12-03, the plan mondo approved 12-02, his picks: the hedge knight with its square base taken off = the rest form, the wild hedge man = Overgrown; project files topiary/): Meshy AI models from Claude's concepts, rigged by Meshy's auto-rig (the standard 24-joint skeleton, UAL + MAL clips retargeted onto it)" },
    { re: /races\/topiary\/male\/topiary_(lion|swan|elephant)(\.opt)?\.glb$/, how: 'MESHY_C', src: "THE TOPIARY's clipped animals (2026-12-03, mondo: \"they look good\"): Meshy AI models from Claude's concepts (project files topiary/), rigged in code by Claude with the repo tool bake-topiary.py (its own bones a shape: legs, tail, neck, wings, trunk, ears; weighted by distance, clips keyed in the script), the shapes its clip spells swap to (sprites.js RACE_MODELS_3D topiary overrideForms)" },
    { re: /races\/neon_sign_girl\/female\/neon_sign_girl(\.opt)?\.glb$/, how: 'MESHY_C', src: "THE NEON SIGN GIRL (2026-12-03, mondo picked look 8A and approved the plan): put together by Claude in cloud Blender (bake-neon-girl.py): the MPFB2 / MakeHuman female body (CC0) shaped by MakeHuman's own targets + a MakeHuman community hair (ashley_may, CC-BY, in the creator credits), the game draws both see-through with a pink neon rim; the glass tubes (swimsuit, face, knees, cables) made in the script along her skin, on her bones; the transformer box at her waist a Meshy AI model from Claude's prompt (project files neon-sign-girl/models/box_1.glb)" },
    { re: /races\/neon_sign_girl\/female\/neon_sign_tube(\.opt)?\.glb$/, how: 'CODE_FILE', src: "THE NEON SIGN GIRL's sign tube (2026-12-03): one glass tube made in code by bake-neon-girl.py --sign, with shape keys for her moves (her own front outline traced off the body, arrow, heart, OPEN, CLOSED) and a fatter glow tube on the same keys (three-renderer.js THE SIGN TUBE)" },
    { re: /races\/tangram\/male\/tangram(\.opt)?\.glb$/, how: 'CODE_FILE', src: "THE TANGRAM (2026-12-02, mondo's order): the seven tans cut EXACT to his sizes in code by bake-tangram.py (bevelled plywood slabs, one node a tan), each face's stained-wood picture painted by Meshy AI text-to-image (one board a colour + one plywood edge), for the Tangram race's moving-parts rig (three-renderer.js THE TANGRAM)" },
    { re: /races\/voidweaver\/male\/voidweaver_v\d+(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI parts made from Claude's voidweaver concepts 2026-11-28 on mondo's order (he picked look A, the black widow with deep space in its abdomen: head-chest, abdomen, ONE leg, ONE fang, ONE feeler; project files voidweaver/models) put together by Claude in Blender (project files voidweaver/tools/assemble.py): the leg cut in three at its seams and used eight times, the fang and the feeler mirrored, every part its own node, for the Voidweaver's moving-parts rig (three-renderer.js THE VOIDWEAVER)" },
    { re: /races\/monster_truck\/male\/monster_truck(\.opt)?\.glb$/, how: 'MESHY_C', src: "Meshy AI parts made from mondo's monster truck concept 2026-11-27 (the body with no hood or wheels, the fanged hood, ONE wheel, ONE hydraulic strut; project files character-concepts/models) put together by Claude in Blender (project files character-concepts/truck.py): the wheel and the strut each used four times, each its own node, for the Monster Truck race's moving-parts rig (three-renderer.js THE MONSTER TRUCK)" },
    { re: /races\/virus\/male\/virus\.glb$/, how: 'MESHY_C', src: "Meshy AI parts (a dark green crystal core and ONE crystal spike) put together by Claude in code (project files internet-units/virus/assemble.mjs): the spike used 14 times, each its own node, the eight red eyes and the nine code tendrils built in code, for the Virus race's moving-parts rig (three-renderer.js THE VIRUS)" },
    { re: /races\/centaur\/\w+\/centaur_[mf](_v[0-9]+)?\.glb$/, how: 'MESHY', src: 'Meshy AI human half (made + rigged by Claude through the Meshy API from mondo\'s picked centaur concepts, 2026-11-24, project files unit-concepts-20261124b/) joined in Blender (bake-centaur.py; v2 11-24 = the horse coat lofted up into the waist, no gap; v3 = the hands kept, the cut skips every vertex the arms carry) to a copy of the Horse pack\'s Horse_glb (mondo\'s upload; tack, neck and head off; her dapple-grey coat a recolour of a copy of the white sheet)' },
    { re: /races\/princess\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from mondo\'s picked concept (THE PRINCESS, 2026-11-24: Princess B of Came A Lot, pink gown + gold crown; project files unit-concepts-20261124b/)' },
    { re: /races\/(cheerleader|point_guard)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from mondo\'s picked concepts (THE CHEERLEADER + THE POINT GUARD, 2026-11-24: Cheerleader A with the DCU letters, Point Guard A; project files unit-concepts-20261124b/)' },
    { re: /gear\/held\/basketball_v3\.glb$/, how: 'PACK_ANON', src: "THE POINT GUARD's basketball (2026-11-27): mondo's own ball model (inbox basketball/Baseketball.glb, maker not recorded), its two parts (orange leather, black seams) joined into one mesh by Claude in code, the two colours as a tiny texture (project files point-guard-dribble/build.py); his held gear, the ball he dribbles and every ball he throws" },
    { re: /gear\/held\/basketball\.glb$/, how: 'CODE_FILE', src: 'THE POINT GUARD\'s basketball (2026-11-24): a UV sphere + a painted texture (pebbled orange leather, black seams) written by Claude in code (project files cheer-guard/make_basketball.py, numpy + PIL, no Blender); his held gear and every ball he throws' },
    { re: /races\/music_producer\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from mondo\'s own Music Producer image (THE MUSIC PRODUCER, 2026-11-24; project files unit-concepts-20261124b/)' },
    { re: /gear\/held\/beat_pad\.glb$/, how: 'MESHY', src: 'THE MUSIC PRODUCER\'s beat pad (2026-11-24): Meshy AI text-to-3d, pad B (a retro grey MPC with red pads) mondo picked; texture cut to 1024 px by Claude (project files music-producer/models/)' },
    { re: /races\/weatherman\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from mondo\'s picked concepts (THE WEATHERMAN + NEWS ANCHOR, 2026-11-24: Weatherman B with the hair strand fixed, News Anchor 3b; project files unit-concepts-20261124/ + weather-news/)' },
    { re: /(gear\/held\/umbrella_closed|fx\/spell_props\/umbrella_open)\.glb$/, how: 'PACK_ANON', src: "mondo's umbrella pack (inbox Umbrella_Blend_fbx_glb.zip, maker not recorded), the big umbrella exported by Claude with Blender: open with its Close shape key (spell prop) and shut with the key applied (the Weatherman's held gear), 2026-11-24" },
    { re: /races\/(bear|rat|monarch|butterfly_girl|mannequin|plastic_surgeon)\/\w+\/Meshy_AI_|races\/werewolf\/male\/Meshy_AI_werewolf_m_v2_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from mondo\'s picked concepts (THE COMING RACES 2, 2026-11-23; the Bear\'s polar look + the Rat King are form looks; project files char-concepts-20261123/)' },
    { re: /races\/demiurge\/\w+\/Meshy_AI_demiurge_|gear\/demiurge\/dm_/, how: 'MESHY', src: 'Meshy AI body + Meshy AI parts made by Claude through the Meshy API from mondo\'s concepts (THE DEMIURGE, 2026-11-26: two forms, armoured + cosmic; wings, serpent, tail, horn crest, halo, void eye, robe, staff and cube apart so they animate with his spells); shrunk + given bones by bake-demiurge.js (project files boss-concepts/)' },
    { re: /races\/horror_[ab]\/parts\//, how: 'MESHY', src: 'Meshy AI part, one piece of a Horror built from moving parts (THE COMING RACES 2, 2026-11-23, mondo: parts apart for the spell animations; assembly = the Horrors thread; project files char-concepts-20261123/)' },
    { re: /races\/jellyfish\/male\/jellyfish_(mane|crown|nettle)_v\d+\.glb/, how: 'MESHY', src: 'Meshy AI bell + Meshy AI oral arm (one each a species), put together by Claude in python with thin tentacles made in code, every arm and tentacle on spring chains (THE JELLYFISH, A REAL ONE, 2026-11-28; bake-jelly.py; project files jellyfish-redesign/)' },
    { re: /races\/jellyfish\/(male|female)\/Meshy_AI_jellyfish_\w+_Running\.glb/, how: 'MESHY', src: 'Meshy AI body + Meshy AI tentacle, made + rigged by Claude through the Meshy API (v2 11-24 retired the same day; v3 male + the female, mondo 11-24); tentacles hung on THE SWAY spring chains by bake-tentacles.py (THE JELLYFISH REMAKE, mondo 2026-11-24; project files jellyfish-remake/)' },
    { re: /races\/[\w\/]+\/Meshy_AI_(\w+_v2|angel_m)_Running\.glb/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW LOOKS, mondo 2026-11-18 concepts round; wings / halo / cape / trident apart: THE UNIT GEAR; project files unit-concepts-20261118/)' },
    { re: /characters\/gear\/(halos|held|capes)\/|characters\/gear\/wings\/fairy_wing_single/, how: 'MESHY', src: 'Meshy AI part made by Claude (THE UNIT GEAR, 2026-11-18: halos cut out of the angel models, the fairy wing cut out of the old fairy, the trident + the hoodless cape made apart)' },
    { re: /races\/(delivery_boy|librarian|televangelist|influencer|referee|florida_man|boltzmann_brain|wendigo|karate_frog|samurai_slug|cicada_brood)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW RACES 2, mondo 2026-11-17 picks from the zone characters; concepts + models in project files new-races-2/; the Boltzmann Brain is unrigged)' },
    { re: /races\/(streamer|vtuber)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from the approved concepts (the Streamer + the E-Girl, mondo 2026-11-18: the Meshy look is the default, the MPFB look stays pickable)' },
    { re: /races\/(pharaoh|deep_sea_diver)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API from the approved 11-19 concepts (the Pharaoh M + Cleopatra F v3, the Deep Sea Diver F; concepts + models in project files new-char-concepts-20261119/)' },
    { re: /races\/jellyfish_ufo\//, how: 'MESHY', src: 'Meshy AI body + Meshy AI tentacle, put together by Claude in python (THE COMING RACES, 2026-11-19, mondo picked concept B: 8 copies of the tentacle on 6-bone chains under the waist, a Sway loop; project files gladiator-farmer-concepts/jelly.py; v2 2026-11-24: the 12 sockets under the bell rim cut out, jellyfish-remake/cut.py)' },
    { re: /gear\/helmets\/deep_sea_diver_helmet/, how: 'MESHY', src: 'Meshy AI prop (the diver helmet concept), dome cut out by Claude in Blender-free python (pharaoh-diver/models/cut.py); the glass dome is a three.js sphere drawn in three-renderer.js THE BUBBLE HELMET' },
    { re: /races\/pope\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW CHARACTERS, mondo 2026-11-17; playable as THE POPE)' },
    { re: /world\/props\/meshy\/popemobile\.glb$/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API (the Pope\'s Popemobile, 2026-11-17; concept + prompt in project files pope-race/)' },
    { re: /races\/(delivery_boy|librarian|televangelist|influencer|referee|florida_man|boltzmann_brain|wendigo|karate_frog|samurai_slug|cicada_brood|haunted_doll|paparazzi|mechanic|janitor|trucker|gladiator|farmer)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW RACES 2, mondo 2026-11-17 picks from the zone characters; concepts + models in project files new-races-2/; the Boltzmann Brain is unrigged)' },
    { re: /races\/(banker|sewer_gator|skater|mole_man|tech_ceo|magician|lifeguard)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW RACES, mondo 2026-11-16 "make meshy models for the new races"; concepts in project files new-races/)' },
    { re: /races\/(gambler|hacker|monk|shogun)\/\w+\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW RACES 4, mondo 2026-11-19 picks from the 11-19 concepts round; concepts + models in project files new-char-concepts-20261119/)' },
    { re: /races\/\w+\/male\/Meshy_AI_(vampire_m|zombie_m|knight_m|shaman_m|necromancer_m|cyborg_m|ki_fighter_m|mummy_m|gargoyle_m|atlantean_m|fallen_angel_m|swordfighter_m|mime_m|merman|incubus)_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW RACES, the men; mondo 2026-11-16)' },
    { re: /races\/(politician|professor|clown)\/female\/Meshy_AI_/, how: 'MESHY', src: 'Meshy AI, made + rigged by Claude through the Meshy API (THE NEW RACES, the women; mondo 2026-11-16)' },
    { re: /races\/aztec\/feathered_serpent\.glb/, how: 'MESHY', src: 'Meshy AI, made by Claude through the Meshy API for Quetzalcoatl\'s serpent body (THE NEW RACES, mondo 2026-11-16)' },
    { re: /_Character_output\.glb|_withSkin\.glb|Meshy_AI_\w+_Running\.glb/, how: 'MESHY', src: 'Meshy AI rigged character (mondo)' },
    { re: /Meshy_AI_/, how: 'MESHY', src: 'Meshy AI (mondo)' },
    { re: /Assets\/animals\/eagle_rigged/, how: 'MESHY_C', src: "Meshy-style eagle export (mondo's upload), rig + 5 clips by Claude (bake-eagle.mjs)" },
    { re: /Assets\/animals\/horses\/Horse_glb\.glb#unicorn/, how: 'PACK_ANON', src: "Horse pack (mondo's upload) + Meshy unicorn horn + Meshy angel wing" },
    // packs mondo uploaded whose author is not recorded yet (also listed as "needs a source" by the credits thread)
    { re: /Assets\/oceanic\//, how: 'PACK_ANON', src: "Ocean pack (mondo's upload, 48 FBX)" },
    { re: /Assets\/animals\/insects\//, how: 'PACK_ANON', src: "Insects pack (mondo's upload)" },
    { re: /Assets\/animals\/horses\//, how: 'PACK_ANON', src: "Horse pack (mondo's upload)" },
    { re: /Assets\/animals\/bats\//, how: 'PACK_ANON', src: "Bats (mondo's upload, OBJ)" },
    { re: /Assets\/animals\/elephant\//, how: 'PACK_ANON', src: "Elephant (mondo's upload, FBX)" },
    { re: /Assets\/animals\/crow_and_rabbit\//, how: 'PACK_ANON', src: "Crow + rabbit (mondo's upload)" },
    { re: /Assets\/animals\/top_fangs/, how: 'PACK_ANON', src: "Top fangs (mondo's upload)" },
    { re: /Assets\/animals\/eagle\.(fbx|glb)$/, how: 'MESHY', src: "Meshy-style eagle export (mondo's upload): the unrigged original of eagle_rigged.glb" },
    { re: /Assets\/animals\//, how: 'PACK_ANON', src: "Farm / zoo animals (mondo's upload)" },
    { re: /Assets\/instruments\//, how: 'PACK_ANON', src: "Instruments + orchestral (mondo's upload)" },
    { re: /Assets\/traps\//, how: 'PACK_ANON', src: "Traps pack (mondo's upload)" },
    { re: /Assets\/chess\//, how: 'PACK_ANON', src: "Low Poly Chess Set (mondo's upload, FBX)" },
    { re: /Assets\/weapons\/spear\//, how: 'PACK_ANON', src: "Spear (mondo's upload, FBX)" },
    { re: /Assets\/misc\/road\//, how: 'PACK_ANON', src: "Road piece (mondo's upload, author not recorded; .3ds / .blend / .dae / .fbx / .obj of one model)" },
    { re: /Assets\/misc\/(eyeball|streetlamp|Pyramid)\//, how: 'PACK_ANON', src: "Authored OBJ / GLB (mondo's upload, author not recorded)" },
    { re: /_cc0_clip_ready/, how: 'PACK_ANON', src: "CC0 'clip ready' prop (mondo's upload, author not recorded)" },
    { re: /Assets\/door\/models\/(computer_chair|asteroid_)/, how: 'PACK_ANON', src: "D.O.O.R. kit upload (mondo, author not recorded)" },
    { re: /Assets\/door\/models\/[^/]*\bdoor\b[^/]*\.glb$/i, how: 'PACK_ANON', src: "Door leaves (mondo's upload, author not recorded)" },
];
function sourceOf(p) {
    const o = unmoved(p);   // first row wins, tested on the new path AND the path before the R2 layout move
    for (const s of SOURCES) if (s.re.test(p) || (o !== p && s.re.test(o))) return s;
    return null;
}

/* ── collect ── */
const rows = new Map();            // bucket path → row
function bucketPath(u) {
    let p = String(u || '');
    if (p.startsWith(CDN)) p = p.slice(CDN.length);
    p = p.replace(/\?.*$/, '');
    try { p = decodeURI(p); } catch (e) {}
    return moved(p);
}
function add(section, key, url, note) {
    const p = bucketPath(url);
    if (!/\.(glb|gltf|fbx|obj|dae)(#.*)?$/i.test(p)) return;
    const id = section + '|' + p + '|' + key;
    if (rows.has(id)) return;
    rows.set(id, { section, key: key || '', path: p, note: note || '', src: sourceOf(p) });
}

const sb = loadGameData();
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
vm.runInContext(read('sprites.js') + '\n;window.__EWML = { R: RACE_MODELS_3D, C: DOOR_CAST_MODELS, LIB: EW_ANIM_LIB_URLS, WEAR: EW_MH_WEAR, HAIR: EW_HAIR_STYLES, BASE: EW_CHARACTER_ASSET_BASE, BODIES: (typeof EW_MPFB_BODIES !== "undefined" ? EW_MPFB_BODIES : null), BEARDS: (typeof EW_MH_FACIAL_HAIR !== "undefined" ? EW_MH_FACIAL_HAIR : null), LOOKS: RACE_CREATOR_LOOKS, SKINS: (typeof RACE_MODEL_SKINS !== "undefined" ? RACE_MODEL_SKINS : {}) };', sb, { filename: 'sprites.js' });
const SP = sb.__EWML;

// 1. characters
for (const race of Object.keys(SP.R).sort()) {
    const v = SP.R[race] || {};
    for (const g of Object.keys(v)) if (v[g] && v[g].model) add('units', race + (g === 'male' ? '' : ' (' + g + ')'), v[g].model,
        SP.LOOKS && SP.LOOKS[race] ? 'creator look also baked' : '');
}
for (const id of Object.keys(SP.C).sort()) if (SP.C[id] && SP.C[id].model) add('cast', id, SP.C[id].model);
(SP.LIB || []).forEach(u => add('anim', path.basename(u, '.glb'), u));
// site skins / alternates of a race (RACE_MODEL_SKINS)
(function walk(o, label) {
    if (!o || typeof o !== 'object') return;
    if (o.model && typeof o.model === 'string') { add('units', label + ' (skin)', o.model); return; }
    for (const k of Object.keys(o)) walk(o[k], k === 'sites' || k === 'alts' || /^\d+$/.test(k) ? label : (label ? label + ' · ' + k : k));
})(SP.SKINS, '');
// the legacy per-character Meshy clip exports (the fallback when the shared library fails; a few rigs use them on purpose)
const clipRows = [];
for (const race of Object.keys(SP.R).sort()) for (const g of Object.keys(SP.R[race] || {})) {
    const d = SP.R[race][g]; if (!d || !d.clips) continue;
    const slots = Object.keys(d.clips).filter(k => typeof d.clips[k] === 'string');
    if (slots.length) clipRows.push([race + (g === 'male' ? '' : ' (' + g + ')'), slots, bucketPath(d.clips[slots[0]]).replace(/\/[^/]*$/, '/')]);
}

// 2. the catalogue (every room / editor prop)
const H = sb.DOOR_HQ;
const KIT = H.assets.models;
const BASES = {
    misc: CDN + 'Assets/misc/', weapons: CDN + 'Assets/weapons/', rt: CDN + 'Assets/foilage/retrotreepack/GLB/',
    ocean: CDN + 'Assets/oceanic/', animals: CDN + 'Assets/animals/', instruments: CDN + 'Assets/instruments/',
    traps: CDN + 'Assets/traps/', chess: CDN + 'Assets/chess/', psxmp: CDN + 'Assets/world/packs/pizzadoggy_psx_mega_pack/', asset: CDN + 'Assets/',
};
const R3 = read('three-renderer.js');
const XMAS_FILE = (R3.match(/var _XMAS_FILE = '([^']+)'/) || [, 'Christmas.dae'])[1];
const METRO_URL = (R3.match(/_R2_METRO \+ '([^']+\.glb)'/) || [, 'Models/Metro.glb'])[1];
const procRows = [];
/* a proc builder that hangs a real model over its own pieces (THE ONE MODEL: _hqCatGlb / _hqOneModel, a race model, a retro
   tree) is not a stand-in — `procWears` names what it wears, read off the builder's body in three-renderer.js */
function procBody(proc) {
    const m = new RegExp('^\\s+' + proc + ':\\s*function', 'm').exec(R3);
    if (!m) return '';
    const rest = R3.slice(m.index + m[0].length);
    const nx = /^\s+[a-z_0-9]+:\s*function/m.exec(rest);
    return nx ? rest.slice(0, nx.index) : rest.slice(0, 4000);
}
function fnBody(name) {   // a top-level `function _hqXxx(` helper a builder hands its work to
    const i = R3.indexOf('function ' + name + '(');
    if (i < 0) return '';
    const rest = R3.slice(i + 9 + name.length);
    const nx = /\n    (?:function |var |\/\*)/.exec(rest);
    return nx ? rest.slice(0, nx.index) : rest.slice(0, 4000);
}
function procWears(proc) {
    let body = procBody(proc);
    if (!body) return null;
    /* THE MESHY AUDIT (2026-11-04): a builder that hands its work on (`_hqProcBuilders._laundry_machine(...)`, `_hqLavaLampBuild(...)`)
       is read through that helper too, and a model named straight off the decor tables (`_HQ_DECOR_GLB.grow_lamp`,
       `_HQ_DECOR_GLB[floor ? 'lava_lamp_floor_base' : …]`) or by `_hqDecorWear(a ? 'dryer' : 'washer', …)` counts as worn */
    for (const d of body.matchAll(/_hqProcBuilders\._(\w+)\(/g)) body += procBody('_' + d[1]);
    for (const d of body.matchAll(/\b(_hq\w+Build)\(/g)) body += fnBody(d[1]);
    const hits = new Set();
    for (const h of body.matchAll(/_HQ_DECOR_GLB\.(\w+)|_HQ_DECOR_GLB\[[^\]]*?'(\w+)'[^\]]*\]|_hqDecorWear\([^,']*\?\s*'(\w+)'\s*:\s*'(\w+)'/g)) [h[1], h[2], h[3], h[4]].forEach(x => x && hits.add(x));
    for (const h of body.matchAll(/\('([a-z_]+)', U|_hqSpellUrl\('(\w+)'\)|_hqMiscUrl\('(\w+)'\)|getRace3DModel\('([^']+)'|(_nrTree)\(|_hqProcBuilders\._(conveyor)\(/g)) hits.add(h[1] || h[2] || h[3] || h[4] || (h[5] && 'a retro-pack tree') || (h[6] && 'conveyor'));
    return hits.size ? [...hits].join(', ') : null;
}
/* THE MESHY AUDIT (2026-11-04): a catalogue row / a _VEHICLE_KIT row with a `pack` DRAWS mondo's car pack (GGBot OBJs,
   three-renderer.js _CAR_PACK_POOLS); its Meshy file is only the fallback (window.EW_NO_CAR_PACK). Read the pools off the
   renderer so the list names the cars actually drawn, and file the Meshy copy under "fallback only". */
const carPool = {};
for (const m of (block(R3, 'var _CAR_PACK_POOLS = {') || '').matchAll(/(\w+):\s*\{[^\n]*?rows:\s*\[(.*)\]\s*\}/g))
    carPool[m[1]] = [...m[2].matchAll(/\[(\d), \[([^\]]*)\]\]/g)].map(x => [+x[1], x[2]]);
for (let n = 1; n <= 8; n++) carPool['car0' + n] = carPool['car0' + n] || [[n, "''"]];
function carPackFiles(pool) {
    const out = [];
    for (const [n, paints] of carPool[pool] || []) {
        const dir = CDN + 'Assets/vehicles/Car 0' + n + '/', base = n === 1 ? 'Car.obj' : 'Car' + n + '.obj';
        if (n === 5 && /'taxi'/.test(paints)) out.push(dir + 'Car5_Taxi.obj');
        if (n === 5 && /'police/.test(paints)) out.push(dir + 'Car5_Police.obj');
        if (paints.split(',').some(p => !/taxi|police/.test(p))) out.push(dir + base);
    }
    return [...new Set(out)];
}
const meshyFallback = [];   // [key, url, what draws instead]
for (const k of Object.keys(H.catalogue)) {
    const r = H.catalogue[k];
    let url = null;
    if (r.base === 'metro') url = CDN + 'Assets/Metro_PSX/' + METRO_URL + '#' + (r.node || k);
    else if (r.base === 'xmas') url = CDN + 'Assets/christmas/models/' + XMAS_FILE + '#' + (r.node || k);
    else if (r.base === 'halloween') url = CDN + 'Assets/halloween/models/halloween.fbx#' + (r.node || k);
    else if (r.file && r.base && BASES[r.base]) url = BASES[r.base] + r.file + (r.base === 'rt' && !/\.glb$/.test(r.file) ? '.glb' : '') + (r.node ? '#' + r.node : '');
    else if (r.file && r.base === 'chess') url = BASES.chess + r.file + (r.node ? '#' + r.node : '');
    else if (r.file) url = KIT + r.file + (r.node ? '#' + r.node : '');
    else if (r.pack) url = CDN + 'Assets/vehicles/' + r.pack;
    if (url) {
        if (r.pack) {
            const files = carPackFiles(r.pack);
            files.forEach((f, i) => add('props', k + (files.length > 1 ? ' (' + (i + 1) + ' of ' + files.length + ')' : ''), f, 'the car pack, pool `' + r.pack + '`'));
            if (r.file) meshyFallback.push([k, url, 'car pack pool `' + r.pack + '`']);
        }
        else add('props', k, url);
    } else if (r.proc && !/^(bat_|trap_)/.test(k)) procRows.push([k, r.proc, r.h || r.span || '', procWears(r.proc)]);
}
['Car5_Taxi', 'Car5_Police'].forEach(f => add('props', f.toLowerCase().replace('car5', 'car_pack_5'), CDN + 'Assets/vehicles/Car 05/' + f + '.obj', 'paint'));
// the stairs pack (data.js HQ_STAIR_PACK.files): every stair flight + railing of the rooms
const SPK = sb.HQ_STAIR_PACK || {};
for (const k of Object.keys(SPK.files || {})) if (k !== 'metro') add('stairs', k, CDN + SPK.files[k]);
// 3. foliage (HQ_TREE_KINDS + the renderer's key map)
const FOL_OBJ = CDN + 'Assets/foilage/OBJ/';
function foliageUrl(name) {
    if (!name) return null;
    if (name.startsWith('rt:')) return BASES.rt + name.slice(3) + '.glb';
    if (name.startsWith('kit:')) return KIT + name.slice(4);
    if (name.startsWith('misc:')) return BASES.misc + name.slice(5);
    if (name.startsWith('asset:')) return CDN + 'Assets/' + name.slice(6).split('#')[0];   // any GLB of the bucket planted as a tree (the saguaro, the giant flowers, the Retro Foliage kit)
    if (name.startsWith('xmas:')) return CDN + 'Assets/christmas/models/' + XMAS_FILE + '#' + name.slice(5);
    return FOL_OBJ + name + '.obj';
}
for (const k of Object.keys(sb.HQ_TREE_KINDS || {})) {
    const T = sb.HQ_TREE_KINDS[k];
    if (T.model) add('foliage', k, foliageUrl(T.model));
    else if (T.chess) add('foliage', k, CDN + 'Assets/chess/Low Poly Chess Set.fbx#' + (T.node || k));
}
const fm = R3.match(/var _FOLIAGE_MODEL_FOR_KEY = \{([\s\S]*?)\};/);
if (fm) for (const m of fm[1].matchAll(/(\w+):\s*'([^']+)'/g)) add('foliage', m[1], foliageUrl(m[2]));
if (sb.ZONE_FLORA && sb.ZONE_FLORA.field) add('foliage', 'flora_field', foliageUrl(sb.ZONE_FLORA.field));   // THE FLORA FIELD (data.js ZONE_FLORA)

// 4. the renderer + VFX file tables (spell props, sky / horizon models, animals)
function block(src, start) {
    const i = src.indexOf(start); if (i < 0) return '';
    let d = 0, j = src.indexOf('{', i);
    for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}') { d--; if (!d) return src.slice(j, k + 1); } }
    return '';
}
const misc = block(R3, 'var _MISC_GLB = {');
for (const m of misc.matchAll(/^\s+(\w+):\s*'([^']+\.(?:glb|obj|fbx))'/gm)) add('misc', m[1], BASES.misc + m[2]);
// the NPC traffic (_VEHICLE_KIT.<k>.pack = '<pool>'): those Meshy cars only draw when the car pack is off
for (const m of R3.matchAll(/_VEHICLE_KIT\.(\w+)\.pack = '(\w+)'/g)) {
    const id = [...rows.keys()].find(i => i.startsWith('misc|') && i.endsWith('|' + m[1]));
    if (!id) continue;
    meshyFallback.push([m[1] + ' (NPC traffic)', CDN + rows.get(id).path, 'car pack pool `' + m[2] + '`: ' + carPackFiles(m[2]).map(f => f.replace(CDN + 'Assets/vehicles/', '')).join(', ')]);
    rows.delete(id);
}
// THE PACK WEAR (2026-11-04, THE MESHY AUDIT): pack pieces cut out in Blender that the procs wear (three-renderer.js _HQ_PACK_WEAR)
for (const m of (block(R3, 'var _HQ_PACK_WEAR = {') || '').matchAll(/(\w+):\s*'([^']+\.glb)'/g)) add('packwear', m[1], BASES.misc + m[2]);
const VFX = read('three-vfx-effects.js');
const wpn = block(VFX, 'var _WPN_MODELS = {');
for (const m of wpn.matchAll(/^\s+(\w+):\s*\{[^}]*?\b(file|url):\s*'([^']+)'/gm)) add('spell', m[1], m[2] === 'url' ? m[3] : BASES.weapons + m[3]);
// THE MESHY DECOR (2026-11-03): the models the procs wear (three-renderer.js _HQ_DECOR_GLB) + its three spell props
const decor = block(R3, 'var _HQ_DECOR_GLB = {');
for (const m of decor.matchAll(/(\w+):\s*'([^']+\.glb)'/g)) add('decor', m[1], CDN + 'Assets/decor/' + m[2]);
for (const m of VFX.matchAll(/_WPN_MODELS\.(\w+) = \{ url: _DECOR_BASE \+ '([^']+)'/g)) add('spell', m[1], CDN + 'Assets/decor/' + m[2]);
// THE TRADES (2026-11-28): the five trades' spell props, registered only when one of them is in the fight (_TD_PROPS)
for (const m of block(VFX, 'var _TD_PROPS = {').matchAll(/(\w+):\s*'([^']+\.glb)'/g)) add('spell', m[1] + ' (the trades)', CDN + 'Assets/' + m[2]);
// THE PROPS IN THE HAND + THE GEAR ON THE BODY (2026-11-03, PR #827): the Meshy pieces #47-72 on R2 Assets/props/
const heldP = (VFX.match(/var P = \{([\s\S]*?)\};/) || [, ''])[1];
for (const m of heldP.matchAll(/(\w+):\s*\['([^']+\.glb)'/g)) add('spell', m[1] + ' (held in the hand)', CDN + 'Assets/props/' + m[2]);
// the ultimate spell props (2026-11-03): Lockdown barricades, Flat Earth disc, Weigh the Heart scales + feather; not held in the hand
const ULT_PROPS = { policeBarricade: 'Lockdown', flatEarth: 'Flat Earth', heartScales: 'Weigh the Heart', maatFeather: 'Weigh the Heart' };
for (const m of VFX.matchAll(/_WPN_MODELS\.(\w+) = \{ url: _PROPS_BASE \+ '([^']+)'/g)) add('spell', m[1] + (ULT_PROPS[m[1]] ? ' (' + ULT_PROPS[m[1]] + ' ultimate prop)' : ' (held in the hand)'), CDN + 'Assets/props/' + m[2]);
// THE SHOWBIZ AND VICE POLISH (2026-11-28, spell polish thread 3): the props its 19 spells draw (three-vfx-effects.js _SV_FILES)
for (const m of (block(VFX, 'var _SV_FILES = {') || '').matchAll(/(\w+):\s*'([^']+\.glb)'/g)) add('spell', m[1] + ' (showbiz and vice spell prop)', CDN + 'Assets/' + m[2]);
for (const m of (block(VFX, 'var _OB_FILES = {') || '').matchAll(/(\w+):\s*'([^']+\.glb)'/g)) add('spell', m[1] + ' (odd bodies spell prop)', CDN + 'Assets/' + m[2]);
// THE SHARED SPELLS AND THE CODE SHAPES (2026-12-04/05, spell polish thread 8): the props in three-vfx-effects.js _SH_FILES
for (const m of (block(VFX, 'var _SH_FILES = {') || '').matchAll(/(\w+):\s*'([^']+\.glb)'/g)) add('spell', m[1] + ' (shared spells prop)', CDN + 'Assets/' + m[2]);
const gearW = block(R3, 'var UNIT_GEAR_WEAR = {');
for (const m of gearW.matchAll(/^\s+(\w+):\s*\{\s*file:\s*'([^']+\.glb)'/gm)) add('gear', m[1], CDN + 'Assets/props/' + m[2]);
// the bats the bat_ procs draw (`_BAT_BASE + 'bat_' + kind + '.obj'`, a name built at run time)
for (const m of ((R3.match(/var _BAT_KINDS = \[([^\]]*)\]/) || [, ''])[1]).matchAll(/'(\w+)'/g)) add('animal', 'bat_' + m[1] + ' (the bat_ procs)', CDN + 'Assets/animals/bats/bat_' + m[1] + '.obj');
const ani = block(R3, 'var _ANIMALS = {');
for (const m of ani.matchAll(/^\s+(\w+):\s*\{\s*file:\s*'([^']+)'/gm)) add('animal', m[1], BASES.animals + m[2]);
// THE PACK BUILDINGS (2026-11-03): the Buildings pack's shop blocks (data.js HQ_PACK_BUILDINGS: Disaster City's lots + the editor's Look list)
const packB = block(read('data.js'), 'const HQ_PACK_BUILDINGS = {');
for (const m of packB.matchAll(/(\w+):\s*\{\s*file:\s*'([^']+\.glb)'/g)) add('misc', m[1] + ' (a whole building)', BASES.misc + m[2]);
for (const m of packB.matchAll(/(\w+):\s*\{[^}]*open:\s*'([^']+\.glb)'/g)) add('misc', m[1] + ' (its doors cut out: THE CUT DOORS, 11-23)', BASES.misc + m[2]);
// the halloween pieces the spells cut out of the one kit file
const hwNodes = new Set();
for (const m of (VFX + R3).matchAll(/var _(?:HW_SWEETS|HW_PAILS|HW_GRAVE_NODES|HWC_NODES|BP_WARM|PK_LANTERNS|PK_WHOLE|GRAVE_HW_STONES)\s*=\s*\[([^\]]*(?:\][^;]*)?)\]/g))
    for (const n of m[1].matchAll(/'([A-Za-z][\w ]*)'/g)) hwNodes.add(n[1]);
['Candy_Bowl', 'Shovel'].forEach(n => hwNodes.add(n));

// 5. every literal model URL left in the game scripts (the catch-all: nothing slips through)
const GAME = ['data.js', 'three-renderer.js', 'three-vfx-effects.js', 'sprites.js', 'battle.js', 'map.js', 'editor.js', 'hud.js', 'ui.js',
    'online.js', 'party-builder.js', 'three-post.js', 'three-camera.js', 'three-lightning.js', 'three-vfx.js', 'index.html'];
const literalRefs = [];
for (const f of GAME) {
    if (!fs.existsSync(path.join(ROOT, f))) continue;
    const src = read(f);
    for (const m of src.matchAll(/https:\/\/cdn\.entropywars\.net\/[^'"`\s)]+?\.(?:glb|gltf|fbx|obj|dae)\b/g)) literalRefs.push([f, m[0]]);
    // a base variable + a literal file (`_R2_MISC + 'Pyramid/Pyramid.glb'`)
    for (const m of src.matchAll(/(_R2_\w+|_BAT_BASE|_CAR_PACK_BASE|AS_BASE)\s*\+\s*'([^']+\.(?:glb|gltf|fbx|obj|dae))'/g)) {
        const base = (src.match(new RegExp('var ' + m[1] + "\\s*=\\s*'([^']+)'")) || [])[1];
        if (base) literalRefs.push([f, base + m[2]]);
    }
}
const known = new Set([...rows.values()].map(r => r.path.replace(/#.*$/, '')));
for (const [f, u] of literalRefs) {
    const p = bucketPath(u);
    if (known.has(p)) continue;
    known.add(p);
    add('literal', path.basename(p).replace(/\.(glb|gltf|fbx|obj|dae)$/i, ''), u, f);
}

// 6. the character creator (files on R2 named by the creator's own lists)
const CC = SP.BASE.replace(CDN, '');
const wearJson = JSON.parse(read('charactercreation/wear/wear.json'));
const wearPacks = {};
for (const w of wearJson) { const k = w.pack + '|' + w.license + '|' + w.cat; (wearPacks[k] = wearPacks[k] || []).push(w); }
const ewb = (SP.WEAR || []).filter(w => /^ew[bf]_/.test(w[0]));
const hairMh = JSON.parse(read('charactercreation/hair/mh/hair_styles.json'));
const mpfbFiles = fs.readdirSync(path.join(ROOT, 'charactercreation/mpfb')).filter(f => /\.glb$/.test(f));
const ccRoot = fs.readdirSync(path.join(ROOT, 'charactercreation')).filter(f => /\.glb$/.test(f));
const wearFiles = fs.readdirSync(path.join(ROOT, 'charactercreation/wear')).filter(f => /^ew[bf]_.*\.glb$/.test(f));
// the Meshy creator pieces (PR #829): EW_MH_WEAR rows `ewm_*`, one GLB on R2 (not in the repo)
for (const w of (SP.WEAR || []).filter(w => /^ewm_/.test(w[0]))) add('meshywear', w[0] + ' · ' + w[1] + ' (' + w[2] + ')', CDN + CC + '/wear/' + w[0] + '.glb');
// THE VISTAS (2026-11-29): the far mountains outside a map (three-renderer.js HQ_VISTA_KIT, one baked GLB a key; bake-vistas.py)
for (const m of ((R3.match(/var HQ_VISTA_KIT = \{([\s\S]*?)\n    \};/) || [, ''])[1]).matchAll(/^\s*(\w+):\s*\{/gm)) add('misc', 'vista_' + m[1] + ' (THE VISTAS, a far mountain)', CDN + 'Assets/world/vistas/vista_' + m[1] + '.glb');
for (const f of mpfbFiles) add('creator', f.replace(/\.glb$/, ''), CDN + CC + '/mpfb/' + f);
for (const f of ccRoot) add('creator', f.replace(/\.glb$/, ''), CDN + CC + '/' + f);
for (const h of SP.HAIR || []) if (/^hair\d/.test(h.id)) add('creator', h.id + ' · ' + h.label, CDN + CC + '/hair/' + h.id + '.glb');
for (const f of wearFiles) {
    const id = f.replace(/\.glb$/, '');
    const w = ewb.find(e => e[0] === id);
    add('blender', id + (w ? ' · ' + w[1] : (/_open$|_closed$/.test(id) ? ' · (front variant)' : '')), CDN + CC + '/wear/' + f);
}

/* ── write ── */
// a Meshy file that only draws when the car pack is off is not counted as in the game (it is listed under "fallback only")
const fallbackPaths = new Set(meshyFallback.map(f => bucketPath(f[1]).replace(/#.*$/, '')));
for (const [id, r] of [...rows]) if ((r.section === 'props' || r.section === 'misc') && fallbackPaths.has(r.path.replace(/#.*$/, ''))) {
    if (!meshyFallback.some(f => f[0] === r.key)) meshyFallback.push([r.key + ' (' + r.section + ' table)', CDN + r.path, 'the catalogue rows above (car pack)']);
    rows.delete(id);
}
const all = [...rows.values()];
const tally = {};
function count(how, n) { tally[how] = (tally[how] || 0) + n; }
const seenPath = new Set();
for (const r of all) { const p = r.path.replace(/#.*$/, '') + (/#/.test(r.path) ? '#' + r.path.split('#')[1] : ''); if (seenPath.has(p)) continue; seenPath.add(p); count(r.src ? r.src.how : 'UNSORTED', 1); }
count('MH', wearJson.length + hairMh.length);
count('CODE', procRows.filter(r => !r[3]).length);

function esc(s) { return String(s).replace(/\|/g, '\\|'); }
function table(list, keyHead) {
    const out = ['| ' + keyHead + ' | file (R2 bucket path) | made by | source |', '| --- | --- | --- | --- |'];
    for (const r of list) out.push('| ' + esc(r.key) + (r.note && r.section !== 'literal' ? ' — ' + esc(r.note) : '') + ' | `' + esc(r.path) + '` | ' +
        (r.src ? HOW[r.src.how].label : '**UNSORTED**') + ' | ' + (r.src ? esc(r.src.src) : 'add a SOURCES row in list-models.js') + ' |');
    return out.join('\n');
}
const sec = s => all.filter(r => r.section === s && r.src).sort((a, b) => a.key.localeCompare(b.key));
function byHow(list) {
    const groups = {};
    for (const r of list) { const g = r.src.src; (groups[g] = groups[g] || []).push(r); }
    return groups;
}

const L = [];
L.push('# MODEL LIST — every 3D model in Entropy Wars and how it was made');
L.push('');
L.push('GENERATED by `node list-models.js` from the game\'s own tables — do not hand-edit this file (the hand-kept parts are in');
L.push('`MODEL_LIST_EXTRA.md`, copied in below). Last written ' + new Date().toISOString().slice(0, 10) + '.');
L.push('');
L.push('**THE RULE (mondo, 2026-11-03):** every model added to the game — a character, a spell prop, a room prop, a pack, a');
L.push('creator piece — is documented here in the SAME PR that wires it: add a `SOURCES` row in list-models.js if it comes from');
L.push('a new folder / pack / maker, rerun `node list-models.js`, commit MODEL_LIST.md. Name the pack and its author when known.');
L.push('Goal: keep the look consistent and track how far the game is from **all human-made models** (see the tally).');
L.push('Where each model STANDS (which map, room, spell) is MODEL_INDEX.md; this file is WHAT exists and WHO / WHAT made it.');
L.push('');
L.push('> **THE PACK-FIRST RULE (mondo, 2026-11-04: "try to not use meshy models"):** before any Meshy prompt, concept or to-do');
L.push('> row, look for a human-made model first, in this order: §6 / §7 here (already in the game), §13 (on R2, not wired), and');
L.push('> project files `asset-packs/contents-lists/object_names_in_every_downloaded_pack.json` (every node of every downloaded pack).');
L.push('> A pack piece is cut out with `bake-pack-pieces.py` and worn by the proc (§6 "pack pieces the procs wear"). Only when');
L.push('> nothing fits does the row go to Meshy, and the to-do row says which packs were checked. See §12 for the 2026-11-04 audit.');
L.push('');
L.push('## 1. The tally');
L.push('');
L.push('| made by | human-made? | count |');
L.push('| --- | --- | --- |');
for (const k of Object.keys(HOW)) if (tally[k]) L.push('| ' + HOW[k].label + ' | ' + HOW[k].human + ' | ' + tally[k] + ' |');
if (tally.UNSORTED) L.push('| **UNSORTED** (no SOURCES row yet) | ? | ' + tally.UNSORTED + ' |');
L.push('');
L.push('Counts are distinct files (a pack kit cut into pieces counts each piece used; the MakeHuman count is the creator\'s');
L.push('picks, each a GLB per body; the code count is procedural catalogue rows).');
L.push('"Claude in code" = procedural stand-ins drawn from three.js primitives — the props still waiting for a real model (§8, ranked in §10).');
L.push('Not in the count: the horizon. **%%HZCODE%% of the %%HZTOTAL%% builders drawn past the board** (far rosters, near settings, rims, room weenies, board');
L.push('monuments) are three.js shapes with no model file — §8b lists them, §11 says which look bad and what could replace them.');
L.push('');
L.push('## 2. Units — the playable races (sprites.js RACE_MODELS_3D)');
L.push('');
L.push('Every race in the game. "creator look also baked" = a character-creator build of the race exists as a saved option');
L.push('(sprites.js RACE_CREATOR_LOOKS) — the step toward replacing the Meshy model with human-made MakeHuman parts.');
L.push('');
L.push(table(sec('units'), 'race'));
L.push('');
L.push('## 3. The story cast (sprites.js DOOR_CAST_MODELS)');
L.push('');
L.push(table(sec('cast'), 'cast id'));
L.push('');
L.push('## 4. Animation libraries (every rig is retargeted from these)');
L.push('');
L.push(table(sec('anim'), 'library'));
L.push('');
L.push('### 4b. Legacy per-character Meshy clip exports');
L.push('');
L.push('Meshy `..._Animation_<clip>_withSkin.glb` files exported FROM one character (Meshy AI). The game plays them only when the');
L.push('shared library fails, except where a rig keeps its own clip on purpose. Folder = the race\'s R2 folder.');
L.push('');
L.push('| race | clips | folder |');
L.push('| --- | --- | --- |');
for (const r of clipRows) L.push('| ' + r[0] + ' | ' + r[1].join(', ') + ' | `' + r[2] + '` |');
L.push('');
L.push('## 5. The character creator');
L.push('');
L.push('### 5a. Bodies and classic hair');
L.push('');
L.push(table(sec('creator'), 'piece'));
L.push('');
L.push('### 5b. MakeHuman pack clothes (' + wearJson.length + ' picks, one GLB per body in `' + CC + '/wear/mhw_*`)');
L.push('');
L.push('Human-made, from the MakeHuman community asset packs. Every piece\'s author, licence and page is in');
L.push('`charactercreation/wear/wear.json`; CC-BY authors are credited on the CREDITS page (mpfb/CREDITS.json).');
L.push('');
L.push('| pack | licence | category | picks |');
L.push('| --- | --- | --- | --- |');
for (const k of Object.keys(wearPacks).sort()) { const [p, lic, cat] = k.split('|'); L.push('| ' + p + ' | ' + lic + ' | ' + cat + ' | ' + wearPacks[k].map(w => w.label).join(', ') + ' |'); }
L.push('');
L.push('### 5c. MakeHuman hair (' + hairMh.length + ' styles, `' + CC + '/hair/mh/`)');
L.push('');
const hairBy = {};
for (const h of hairMh) { const k = h.pack + ' · ' + h.author + ' · ' + h.license; (hairBy[k] = hairBy[k] || []).push(h.label); }
for (const k of Object.keys(hairBy).sort()) L.push('- **' + k + '**: ' + hairBy[k].join(', '));
L.push('');
L.push('### 5d. Made by Claude in Blender (' + all.filter(r => r.section === 'blender').length + ' files, `' + CC + '/wear/ewb_*`)');
L.push('');
L.push('Garments modelled in cloud Blender (bake-clothes.py), except the rows marked otherwise (mondo\'s cowboy hat, the joined');
L.push('MakeHuman beards). `_open` / `_closed` files are the same garment with the front the other way.');
L.push('');
L.push(table(sec('blender'), 'piece'));
L.push('');
L.push('### 5e. Meshy pieces in the creator (' + sec('meshywear').length + ' files, `' + CC + '/wear/ewm_*`, PR #829)');
L.push('');
L.push('Made 2026-11-03 on Meshy through the API (concept image -> mondo\'s OK -> model) and fitted on the MPFB bodies in Blender');
L.push('(bake-meshy.py): hats, creature heads, armour, equipment, tails. Column = the creator\'s own id · label (tab).');
L.push('The pendants (OUTFIT > Neck > Pendants: cross, talisman, hagstone) each wear a CORD round the neck that is made in code');
L.push('(three-renderer.js THE PENDANT CORDS, 2026-11-05): a tube built at run time on the body it is worn on; no model file.');
L.push('');
L.push(table(sec('meshywear'), 'piece'));
L.push('');
L.push('## 6. Props — every room / editor prop (data.js DOOR_HQ.catalogue)');
L.push('');
const props = sec('props');
const pg = byHow(props);
for (const g of Object.keys(pg).sort((a, b) => pg[b].length - pg[a].length)) {
    L.push('### ' + g + ' — ' + HOW[pg[g][0].src.how].label + ' (' + pg[g].length + ')');
    L.push('');
    L.push(table(pg[g], 'catalogue key'));
    L.push('');
}
L.push('### The Meshy decor (three-renderer.js _HQ_DECOR_GLB) — worn by the procs in §8 (' + sec('decor').length + ')');
L.push('');
L.push('Made 2026-11-03 for the code-drawn stand-ins of §10A (D-IDs in project files meshy/decor/decor_prompts.json). A proc builder');
L.push('calls `_hqDecorWear(name, U, g)`: its own pieces hide (they keep the collision) and the model is fitted into their box.');
L.push('');
L.push(table(sec('decor'), 'decor key'));
L.push('');
L.push('### Pack pieces the procs wear (three-renderer.js _HQ_PACK_WEAR, Assets/misc/) — human-made, preferred over Meshy (' + sec('packwear').length + ')');
L.push('');
L.push('THE MESHY AUDIT (2026-11-04): §10A rows a downloaded pack already had a piece for. `bake-pack-pieces.py` (its AUDIT jobs) cut the');
L.push('node out of the pack scene; `_hqDecorWear(name, U, g)` wears it exactly like a Meshy decor model (a name in _HQ_DECOR_GLB wins).');
L.push('');
L.push(table(sec('packwear'), 'proc wear name'));
L.push('');
L.push('### Meshy files kept only as a FALLBACK — not drawn in the game (' + meshyFallback.length + ')');
L.push('');
L.push('These rows draw mondo\'s car pack (GGBot low-poly cars, Assets/vehicles/, `_CAR_PACK_POOLS`); the Meshy car only draws with');
L.push('`window.EW_NO_CAR_PACK = true` or if the pack fails. Not counted in the tally.');
L.push('');
L.push('| row | Meshy file (R2 bucket path) | what draws instead |');
L.push('| --- | --- | --- |');
for (const f of meshyFallback.sort((a, b) => a[0].localeCompare(b[0]))) L.push('| ' + esc(f[0]) + ' | `' + esc(bucketPath(f[1])) + '` | ' + f[2] + ' |');
L.push('');
L.push('### Stairs pack (data.js HQ_STAIR_PACK — every stair flight, railing and escalator in the rooms)');
L.push('');
L.push(table(sec('stairs'), 'pack file'));
L.push('');
L.push('## 7. Spell props, sky / horizon models, animals, foliage');
L.push('');
L.push('### 7a. Spell props (three-vfx-effects.js _WPN_MODELS)');
L.push('');
L.push(table(sec('spell'), 'key'));
L.push('');
L.push('### 7a-2. Gear worn on the body (three-renderer.js UNIT_GEAR_WEAR, PR #827) — the equipment a unit carries, on its bones');
L.push('');
L.push(table(sec('gear'), 'equipment key'));
L.push('');
L.push('### 7b. Settings, horizons, monuments (three-renderer.js _MISC_GLB)');
L.push('');
L.push(table(sec('misc'), 'key'));
L.push('');
L.push('### 7c. Animals (three-renderer.js _ANIMALS)');
L.push('');
L.push(table(sec('animal'), 'key'));
L.push('');
L.push('### 7d. Foliage (data.js HQ_TREE_KINDS + the renderer\'s tree keys)');
L.push('');
L.push(table(sec('foliage'), 'tree key'));
L.push('');
L.push('### 7e. Halloween pack pieces cut out by the spells (Assets/halloween/models/halloween.fbx · Elbolilloduro · CC0)');
L.push('');
L.push([...hwNodes].sort().join(', '));
L.push('');
L.push('### 7f. Every other model file the game scripts name');
L.push('');
L.push('Found by scanning the scripts for literal model URLs that no table above lists (the "note" is the script).');
L.push('');
const lit = all.filter(r => r.section === 'literal' && r.src);
L.push('| name | file (R2 bucket path) | made by | source | script |');
L.push('| --- | --- | --- | --- | --- |');
for (const r of lit.sort((a, b) => a.path.localeCompare(b.path))) L.push('| ' + esc(r.key) + ' | `' + esc(r.path) + '` | ' + HOW[r.src.how].label + ' | ' + esc(r.src.src) + ' | ' + r.note + ' |');
L.push('');
const standIns = procRows.filter(r => !r[3]), wearing = procRows.filter(r => r[3]);
L.push('## 8. Made in code — procedural stand-ins still in the catalogue (' + standIns.length + ')');
L.push('');
L.push('Catalogue rows with a `proc` and no file: Claude drew them from three.js primitives. These are the props that still');
L.push('want a real model; §10 ranks which ones are worth one. (Pack-backed procs — bats, traps — and the car pack are not here.)');
L.push('');
L.push(standIns.sort((a, b) => a[0].localeCompare(b[0])).map(r => '`' + r[0] + '`').join(', '));
L.push('');
L.push('**Procs that already wear a real model** (' + wearing.length + ': the builder hangs a model file over its own pieces, which only');
L.push('show if the file fails) — counted under that model\'s maker, not as code:');
L.push('');
L.push(wearing.sort((a, b) => a[0].localeCompare(b[0])).map(r => '`' + r[0] + '` (' + r[3] + ')').join(', '));
L.push('');
// ── 8b. THE HORIZON AND THE SKY (2026-11-03, mondo: "why didnt model list catalogue them? ... what about everything else
// that is in the horizon? you need to catalogue those too"). The cone mountains were missed because this list only read MODEL
// FILES; a thing the renderer builds from three.js shapes had no row. This section reads the renderer's horizon tables by text
// (the far rosters, the near settings, THE WORLD's rim, the room weenies, the board monuments), follows each builder into the
// _hz / _nr / _wd helpers it calls (3 deep) and says what it is made of: which model files it loads (with their maker, from the
// tables above) and which three.js shapes it builds. A builder that loads a model AND builds shapes usually keeps the shapes as
// its stand-in when the file fails, or adds small code parts (a glow, a base) — the row says both, never guesses which.
const HZ = (function () {
    const src = R3;
    function body(at) {   // the {...} after index `at` (brace-matched; the renderer's builders hold no stray braces in strings)
        let j = src.indexOf('{', at); if (j < 0) return '';
        for (let k = j, d = 0; k < src.length; k++) { const c = src[k]; if (c === '{') d++; else if (c === '}') { d--; if (!d) return src.slice(j, k + 1); } }
        return '';
    }
    const FN = {};
    for (const m of src.matchAll(/^\s*function (_\w+)\s*\(/gm)) if (!FN[m[1]]) FN[m[1]] = body(m.index + m[0].length);
    // the object tables' own entries (`kind: function`), in the literal and in every later Object.assign(table, {...}) / table.kind = function
    function tableFns(name) {
        const out = {}, starts = [];
        for (const m of src.matchAll(new RegExp('var ' + name + ' = \\{|Object\\.assign\\(' + name + ', \\{', 'g'))) starts.push(m.index + m[0].length - 1);
        for (const st of starts) { const b = body(st), off = src.indexOf(b, st); for (const m of b.matchAll(/^ {8}(\w+): function[^{]*/gm)) out[m[1]] = body(off + m.index + m[0].length - 1); }
        for (const m of src.matchAll(new RegExp(name.replace(/\$/g, '\\$') + '\\.(\\w+) = function[^{]*', 'g'))) out[m[1]] = body(m.index + m[0].length - 1);
        for (const k of Object.keys(out)) FN[name + '.' + k] = out[k];
        return out;
    }
    const LM = tableFns('_hqLandmarkBuilders'), NRB = tableFns('_NR_BUILDERS');
    const miscKeys = new Map(all.filter(r => r.section === 'misc').map(r => [r.key, r]));
    const doorKeys = new Map(all.filter(r => r.section === 'props').map(r => [r.key, r]));
    const animalKeys = new Map(all.filter(r => r.section === 'animal').map(r => [r.key, r]));
    const decorKeys = new Map(all.filter(r => r.section === 'decor').map(r => [r.key, r]));
    // helpers that only make materials / textures / placements / loaders: never followed (the loaders are read from their call)
    const STOP = /^(_miscModelInstance|_hzFar|_hqFarModel|_loadMiscModel|_animalBuild|_hqModelUrl|_hqTex|_hqMat|_mulberry32|_disposeR|_hzLit|_hzAt|_hzTex|_hzGeoMat|_hzGlowMat|_hzGlowSprite|_hzPulse|_hzKitTile|_hzRockPick|_hzPropLitPick|_hzPropLitLiftPick|_hzMiscUnlitPick|_hzMiscKit|_hzMiscGLB|_hzPropGLB|_hzDoorKitGLB|_hzVehicle|_hzRock|_hzRockProc|_nrRectRing|_wdRing|_nrUV|_nrSquashUV|_nrInjectWorld|_hzTextTex|_hzStripeTex|_hzScorchTex|_nrPicketTex|_hzFacTex\w*)$|Tex$|Mat$|Pick$|Haze|Fog/;
    const HZM = new Set([...fs.readFileSync(path.join(__dirname, 'ASSET_MANIFEST.json'), 'utf8').matchAll(/horizon\/hz_(\w+)\.glb/g)].map(m => m[1]));
    const SHAPE = /new THREE\.(\w+?)(?:Buffer)?Geometry\b/g;
    function scan(code, depth, seen, out) {
        for (const m of code.matchAll(/_hz(?:MiscKit|MiscGLB|PropGLB)\(\s*'(\w+)'/g)) if (miscKeys.has(m[1]) || !/url:/.test(code)) out.models.add('misc:' + m[1]);
        for (const m of code.matchAll(/_HQ_DECOR_GLB\.(\w+)/g)) out.models.add('decor:' + m[1]);   // THE CODED SHAPES OUT (2026-11-03): a builder placing a Meshy decor model
        if (/_hzFar\(|_hqFarModel\(/.test(code)) for (const m of code.matchAll(/'(\w+)'/g)) if (HZM.has(m[1])) out.models.add('horizon:' + m[1]);   // THE HORIZON MODELS (2026-12-28): Assets/world/horizon/hz_<key>.glb
        for (const m of code.matchAll(/_BONE_GLB_URLS\.(\w+)/g)) out.models.add('horizon:' + m[1]);
        for (const m of code.matchAll(/_oceanUrl\(\s*'(\w+)'/g)) out.models.add('ocean:' + m[1]);
        if (/_oceanUrl\(\s*ROCKS/.test(code)) for (const m of code.matchAll(/'(Rock\d*)'/g)) out.models.add('ocean:' + m[1]);
        for (const m of code.matchAll(/_MISC_GLB(?:\.(\w+)|\[\s*'(\w+)'\s*\])/g)) out.models.add('misc:' + (m[1] || m[2]));
        for (const m of code.matchAll(/_hzDoorKitGLB\(\s*'(\w+)'/g)) out.models.add('door:' + m[1]);
        for (const m of code.matchAll(/_hzVehicle\(\s*'(\w+)'/g)) out.models.add('vehicle:' + m[1]);
        for (const m of code.matchAll(/_hqDecorWear\(\s*'(\w+)'/g)) out.models.add('decor:' + m[1]);   // THE MESHY DECOR: the builder wears a model (its shapes only show when the file fails)
        if (/Castles_and_Forts\.glb#/.test(code)) out.models.add('file:Assets/misc/Castles_and_Forts.glb');   // THE CODED SHAPES OUT round 2: castle pack pieces by node (the castle, the ruins rim)
        if (/_hwUrl\(/.test(code)) out.models.add('file:Assets/halloween/models/halloween.fbx');   // the Halloween pack body parts (the flesh mound)
        if (/_chessFill\(/.test(code)) out.models.add('chess:Low Poly Chess Set');   // THE CHESS SET: mondo's piece (the lathe only when the set fails)
        if (/_hzRock\(/.test(code)) { out.models.add('door:asteroid_a'); out.models.add('door:asteroid_b'); out.models.add('misc:standingstone'); }
        if (/_nrTree\(|_hzTreeModel\(|_FOLIAGE_MODEL_FOR_KEY/.test(code)) out.models.add('trees (foliage models, §7d)');
        if (/_CRYSTAL_MODEL_URLS/.test(code)) out.models.add('crystals (_CRYSTAL_MODEL_URLS)');
        for (const m of code.matchAll(/'([^'\s]+\.(?:glb|fbx|obj))'/g)) out.models.add('file:' + m[1].replace(/^https:\/\/cdn\.entropywars\.net\//, ''));
        for (const m of code.matchAll(/'(\w+)'/g)) { if (miscKeys.has(m[1]) && /MiscKit|MiscGLB|PropGLB|_MISC_GLB|PLANETS/.test(code)) out.models.add('misc:' + m[1]); if (doorKeys.has(m[1]) && /DoorKitGLB/.test(code)) out.models.add('door:' + m[1]); if (animalKeys.has(m[1]) && /_animal|_ANIMALS|Animal/.test(code)) out.models.add('animal:' + m[1]); }
        for (const m of code.matchAll(SHAPE)) out.shapes.add(m[1]);
        if (/_hqBox\(|K\.box\(|_hzBox\(/.test(code)) out.shapes.add('Box');
        if (/_hzGlowSprite\(|new THREE\.Sprite\(/.test(code)) out.glow = true;
        if (depth >= 3) return;
        for (const m of code.matchAll(/\b(_\w+(?:\.\w+)?)\s*\(/g)) {
            const f = m[1]; if (seen.has(f) || STOP.test(f.split('.')[0]) || !FN[f]) continue;
            seen.add(f); scan(FN[f], depth + 1, seen, out);
        }
    }
    function describe(code) {
        const out = { models: new Set(), shapes: new Set(), glow: false };
        scan(code, 0, new Set(), out);
        const seenKey = new Map();
        for (const k of [...out.models].sort()) {
            const [kind, key] = k.indexOf(':') > 0 ? [k.slice(0, k.indexOf(':')), k.slice(k.indexOf(':') + 1)] : ['', k];
            const r = (kind === 'misc' || kind === 'vehicle') ? miscKeys.get(key) : kind === 'door' ? doorKeys.get(key) : kind === 'animal' ? animalKeys.get(key) : kind === 'decor' ? decorKeys.get(key) : null;
            const label = '`' + key + '`' + (r && r.src ? ' (' + HOW[r.src.how].label + ')' : kind === 'vehicle' ? ' (the car pack, _CAR_PACK)' : kind === 'horizon' ? ' (Meshy AI)' : kind === 'chess' ? " (mondo's upload, Assets/chess/)" : kind === 'ocean' ? " (the ocean pack, mondo's upload, Assets/oceanic/)" : /^Assets\/props\//.test(key) ? ' (Meshy AI)' : '');
            if (!seenKey.has(key) || (r && r.src)) seenKey.set(key, label);
        }
        const models = [...seenKey.values()];
        const shapes = [...out.shapes].map(x => x === 'Buffer' ? 'custom mesh' : x).sort();
        const made = models.length && shapes.length ? 'model files + three.js shapes' : models.length ? 'model files' : shapes.length ? 'three.js shapes (code)' : out.glow ? 'glow sprites (code)' : 'draws nothing (an empty group)';
        return { made, models: models.join(', ') || '—', shapes: shapes.join(', ') + (out.glow ? (shapes.length ? ', ' : '') + 'glow sprites' : '') || '—', code: !models.length && (shapes.length > 0 || out.glow) };
    }
    const fams = [];
    // A. the far rosters (the battle's void + the open rooms' skies): theme -> builders
    const ros = (function () { const i = src.indexOf('if (!_HZ_THEME_ROSTERS) _HZ_THEME_ROSTERS = {'); return i < 0 ? '' : body(i + 40); })();
    const byFn = new Map();
    for (const t of ros.matchAll(/^\s{12}(\w+): \[([\s\S]*?)\]\],?\s*(?:\/\/[^\n]*)?$/gm)) for (const f of t[2].matchAll(/\[[\d.]+,\s*(_hz\w+)/g)) { if (!byFn.has(f[1])) byFn.set(f[1], new Set()); byFn.get(f[1]).add(t[1]); }
    fams.push({ id: 'A', title: 'The far rosters — what floats / stands in the void round a battle board and in an open room\'s sky (`_hzThemeRoster`; column = the themes that use it)',
        rows: [...byFn.keys()].sort().map(f => Object.assign({ key: f, extra: [...byFn.get(f)].sort().join(', ') }, describe(FN[f] || ''))) });
    // B. the near settings (_NR_BUILDERS.<map>)
    const nr = Object.keys(NRB).map(k => Object.assign({ key: k, extra: '' }, describe(NRB[k])));
    fams.push({ id: 'B', title: 'The near settings — the landscape right round a battle board, per map (`_NR_BUILDERS`)', rows: nr.sort((a, b) => a.key.localeCompare(b.key)) });
    // C. THE WORLD's rim (_WD_RIM.<kind>) and D. the room weenies (_hqLandmarkBuilders.<kind>)
    const objRows = T => Object.keys(T).sort().map(k => Object.assign({ key: k, extra: '' }, describe(T[k])));
    // C. THE WORLD's rim (_WD_RIM) was DELETED 2026-11-05 (mondo: "delete the rims")
    fams.push({ id: 'D', title: 'The room weenies — the fixed landmarks on an open room\'s horizon (`_hqLandmarkBuilders`, data.js `shell.sky.landmarks`)', rows: objRows(LM) });
    // E. the board monuments (_monBuilders: on-board cover a map names, the same _hz builders)
    const mon = (function () { const i = src.indexOf('if (!_MON_BUILDERS) _MON_BUILDERS = {'); return i < 0 ? '' : body(i + 30); })(), mrows = [];
    for (const m of mon.matchAll(/(\w+):\s*(_hz\w+)/g)) mrows.push(Object.assign({ key: m[1], extra: m[2] }, describe(FN[m[2]] || '')));
    fams.push({ id: 'E', title: 'The board monuments — landmarks a map stands ON or beside its board (`_monBuilders`; column = the builder)', rows: mrows.sort((a, b) => a.key.localeCompare(b.key)) });
    return fams;
})();
L.push('## 8b. The horizon and the sky — everything drawn past the board, and what it is made of');
L.push('');
L.push('Written by list-models.js from three-renderer.js\'s own tables (2026-11-03: the cone mountains had no row because this list');
L.push('only read model files). **made with** = what the scan found in the builder and the helpers it calls: model files (their');
L.push('maker in brackets, from the tables above) and/or three.js shapes. "three.js shapes (code)" = drawn by Claude in code, no');
L.push('model: those are the candidates for a real model. Also painted, not modelled: the battle\'s ring-wall skyline (distant');
L.push('snow mountains drawn in its shader), the sky dome, stars, clouds and the lenticular (`_hzLenticular`, a cloud sprite stack).');
L.push('');
const hzCounts = { total: 0, code: 0 };
for (const F of HZ) {
    L.push('### 8b-' + F.id + '. ' + F.title + ' (' + F.rows.length + ')');
    L.push('');
    const extraHead = F.id === 'A' ? ' themes |' : F.id === 'E' ? ' builder |' : '';
    L.push('| key | made with | model files | three.js shapes |' + extraHead);
    L.push('| --- | --- | --- | --- |' + (extraHead ? ' --- |' : ''));
    for (const r of F.rows) { hzCounts.total++; if (r.code) hzCounts.code++; L.push('| `' + esc(r.key) + '` | ' + r.made + ' | ' + esc(r.models) + ' | ' + esc(r.shapes) + ' |' + (extraHead ? ' ' + esc(r.extra) + ' |' : '')); }
    L.push('');
}
for (let i = 0; i < L.length; i++) if (typeof L[i] === 'string' && L[i].indexOf('%%HZCODE%%') >= 0) L[i] = L[i].replace('%%HZCODE%%', hzCounts.code).replace('%%HZTOTAL%%', hzCounts.total);
L.push('**' + hzCounts.code + ' of these ' + hzCounts.total + ' rows are code only (three.js shapes / glow sprites, no model file); the monuments reuse many roster builders, so a builder can count twice.**');
L.push('');
L.push('**The cone mountains are gone** (2026-11-03, mondo: "they look terrible"): the rooms\' far weenies `peak` / `mountain`');
L.push('(Mount Shasta over the woods and the ranch, the Range over Area 51, the Transantarctics, Olympus Mons, the Clash temple\'s');
L.push('three) were stacked three.js cones with a white cone for snow. Builders and rows removed, nothing replaces them: no downloaded');
L.push('pack has a mountain, and the D.O.O.R. kit asteroid rocks stretched into a massif read as giant blobs.');
L.push('**Wanted:** a real far mountain range model (one file, low poly) if mondo wants the weenies back.');
L.push('');
/* THE MESHY AUDIT (2026-11-04): §10A's to-do rows go stale the moment a thread wires one, so each row gets an AUTO column
   read off the game tables: what that catalogue key draws today (a model file and its maker / the models its proc wears /
   still code). A row that says "code" is the only kind still waiting on a model. */
const procBy = new Map(procRows.map(r => [r[0], r]));
const propBy = new Map();
for (const r of all) if (r.section === 'props') propBy.set(r.key.replace(/ \(\d+ of \d+\)$/, ''), r);
const wearMaker = new Map();
for (const r of all) if (r.section === 'decor') wearMaker.set(r.key, 'Meshy decor');
for (const r of all) if (r.section === 'packwear') wearMaker.set(r.key, 'pack piece');
function liveStatus(key) {
    const pr = propBy.get(key);
    if (pr) return 'model file (' + (pr.src ? HOW[pr.src.how].label : '?') + ')';
    const r = procBy.get(key);
    if (!r) return H.catalogue[key] ? 'pack-backed proc' : 'not a catalogue key';
    if (!r[3]) return '**code — still needs a model**';
    return 'wears ' + r[3].split(', ').map(w => w + (wearMaker.has(w) ? ' (' + wearMaker.get(w) + ')' : '')).join(', ');
}
if (fs.existsSync(EXTRA)) {
    let inA = false;
    const ex = fs.readFileSync(EXTRA, 'utf8').trim().split('\n').map(line => {
        if (/^### /.test(line)) inA = /^### 10A\./.test(line);
        if (!inA || !/^\|/.test(line)) return line;
        if (/^\| # \|/.test(line)) return line + ' in the game now (AUTO, list-models.js) |';
        if (/^\| --- /.test(line)) return line + ' --- |';
        const m = /^\| D\d+\w? \| `(\w+)`/.exec(line);
        return m ? line + ' ' + liveStatus(m[1]) + ' |' : line;
    });
    L.push(ex.join('\n')); L.push('');
}
// ── 13. EVERY MODEL FILE ON R2 (the bucket snapshot R2_MODEL_FILES.json; `node list-models.js --r2` refreshes it)
if (fs.existsSync(R2_SNAP)) {
    const snap = JSON.parse(fs.readFileSync(R2_SNAP, 'utf8'));
    const listed = new Set(all.map(r => r.path.replace(/#.*$/, '')));
    for (const f of meshyFallback) listed.add(bucketPath(f[1]).replace(/#.*$/, ''));
    ['Assets/halloween/models/halloween.fbx', 'Assets/misc/Castles_and_Forts.glb'].forEach(p => listed.add(moved(p)));   // cut up by node (§7e, §8b)
    const stem = p => p.replace(/\.[^./]+$/, '').toLowerCase();
    const listedStems = new Set([...listed].map(stem));
    const listedBase = new Set([...listed].map(p => p.split('/').pop().replace(/\.[^.]+$/, '').toLowerCase()));
    const groups = new Map();
    let unlisted = 0;
    for (const [key, size] of snap.files) {
        if (listed.has(key) || isOldKey(key)) continue;
        unlisted++;
        let status, made;
        const src = sourceOf(key), base = key.split('/').pop();
        if (/^Assets\/opt\//.test(key)) {
            const orig = base.replace(/^[0-9a-f]{8}_/, '').replace(/\.(opt|lod\d)\.glb$/, '').toLowerCase();
            status = /\.lod\d\.glb$/.test(base) ? 'far-off LOD copy (optimize-assets.js --lod)' : 'optimised copy the game loads in place of the original (optimize-assets.js)';
            if (!listedBase.has(orig)) status += ' — its original is not in the tables above';
            made = /meshy_ai/i.test(base) ? 'Meshy AI' : 'same maker as its original';
        } else if (/_withSkin\.glb$|Meshy_AI_sniper_|_Animation_|\/MAL\d_|_Running\.glb$/.test(key)) {
            status = 'animation clip file (the shared library replaced per-character clips; kept for the fallback / a re-consolidate)';
            made = src ? HOW[src.how].label : 'Meshy AI';
        } else if (/charactercreation\//.test(key)) {
            status = 'creator file not named by a table above (a per-body copy, a base mesh, or a retired pick)';
            made = src ? HOW[src.how].label : /meshy_ai/i.test(base) ? 'Meshy AI' : 'see §5';
        } else if (listedStems.has(stem(key))) {
            status = 'another format of a model listed above (source file, the game loads the listed one)';
            made = src ? HOW[src.how].label : 'same as the listed one';
        } else {
            status = 'on R2, the game does not load it';
            made = src ? HOW[src.how].label : /meshy_ai/i.test(base) ? 'Meshy AI' : '**UNSORTED**';
        }
        const folder = key.indexOf('/') < 0 ? '(bucket root)' : key.replace(/\/[^/]*$/, '');
        const gk = folder + '|' + status + '|' + made;
        if (!groups.has(gk)) groups.set(gk, { folder, status, made, src: src ? src.src : '', files: [], bytes: 0 });
        const g = groups.get(gk); g.files.push(base.replace(/^[0-9a-f]{8}_/, '')); g.bytes += size;
    }
    L.push('## 13. EVERY MODEL FILE ON R2 — the ones not named in the tables above (' + unlisted + ' of ' + snap.files.length + ', bucket `' + snap.bucket + '`, listed ' + snap.listed + ')');
    L.push('');
    L.push('THE R2 AUDIT (2026-11-04, mondo: "You are supposed to document every single model"). Every model file in the bucket that the');
    L.push('game tables above do not name, grouped by folder and why it is there. `node list-models.js --r2` re-lists the bucket into');
    L.push('R2_MODEL_FILES.json; rerun it after uploading models. A folder with "the game does not load it" is a model we HAVE: check it');
    L.push('before asking for a new one (THE PACK-FIRST RULE).');
    L.push('');
    L.push('| folder | why it is on R2 | made by | files | MB |');
    L.push('| --- | --- | --- | --- | --- |');
    for (const g of [...groups.values()].sort((a, b) => a.folder.localeCompare(b.folder) || a.status.localeCompare(b.status)))
        L.push('| `' + esc(g.folder) + '` | ' + esc(g.status) + ' | ' + g.made + (g.src && g.made !== 'see §5' ? ' · ' + esc(g.src) : '') + ' | ' + g.files.length + ': ' + esc(g.files.sort().join(', ')) + ' | ' + (g.bytes / 1048576).toFixed(1) + ' |');
    L.push('');
}
const uns = all.filter(r => !r.src);
if (uns.length) {
    L.push('## UNSORTED — found in the game, no SOURCES row yet');
    L.push('');
    L.push(table(uns.sort((a, b) => a.path.localeCompare(b.path)), 'name'));
    L.push('');
}
const text = L.join('\n') + '\n';
console.log('rows', all.length, 'tally', JSON.stringify(tally), 'unsorted', uns.length, 'bytes', text.length);
if (uns.length) console.log('UNSORTED:\n' + uns.map(r => '  ' + r.section + ' ' + r.key + ' ' + r.path).join('\n'));
if (!DRY) fs.writeFileSync(OUT, text);
