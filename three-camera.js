const ThreeCamera = (function () {
    'use strict';

    const DEG2RAD = Math.PI / 180;
    /* MUST match ELEV_STEP_RATIO in three-renderer.js (1 height level = 1 full
       tile) and window._getElevationPx in ui.js — the focal height fed to
       lookAt() lives in the renderer's world space. */
    const ELEV_STEP_RATIO = 1.0;

    let baseDist = 800;
    const FOV = 45;
    const NEAR = 1;
    const FAR = 20000;

    const SMOOTH_TIME      = 0.12;
    const SMOOTH_TIME_FAST = 0.06;
    /* THE STEP CAP (2026-10-29, mondo picked the perf doc's proposal 5): one frame's damp step is capped at 0.1 s (was
       0.05 s), so the camera keeps real speed down to 10 fps instead of turning to slow motion under 20 fps (the
       mixers were already capped at 0.1 s). Every damp here is exponential, so a bigger step stays stable. The camera
       is each viewer's own: host and guest each step their own. window.EW_CAM_STEP_CAP = 0.05 → the old cap. */
    const STEP_CAP = 0.1;
    function _stepCap() { const c = typeof window !== 'undefined' ? +window.EW_CAM_STEP_CAP : NaN; return c > 0 ? c : STEP_CAP; }

    let threeCamera = null;
    let tileSize = 128;

    let _smoothPosX = 0, _smoothPosY = 0, _smoothPosZ = 0;
    let _smoothLookX = 0, _smoothLookY = 0, _smoothLookZ = 0;
    let _initialized = false;
    let _lastSyncTime = 0;
    let _smoothOverride = 0;
    /* THE ENCOUNTER (HQ plan 9.4 seam 2, 2026-09-15): the first battle frame is
       the WALKER's own eye. seedPose(seed, easeS) parks a pending pose — the
       eye in TILE units ({ tx, tz, up = tiles above the ground under it, dx /
       dy / dz = the gaze, look = tiles ahead }); the next sync() starts the
       smoothed state THERE instead of snapping to the ideal frame and eases
       toward it over ~easeS (a slow damp), so the cut from the building to the
       board is one continuous move. snapImmediate() is IGNORED while the seed
       eases (a match start snaps the camera home; the seed must survive it). */
    let _seed = null, _seedUntil = 0, _seedSt = 0;
    /* Phase 9 polish (2026-09-16): THE SWOOP — while the seed eases, the camera is TWEENED from the seed pose
       (`_seedFrom`) to the frame's ideal with an ease-in-out over the window (a damp started fast and settled
       slow, which read as a jump then a drift; a smoothstep reads as one continuous crane from the walker's eye
       up to the board's angle). After the window the ordinary damp takes over. */
    let _seedFrom = null, _seedT0 = 0, _seedEase = 0;
    /* THE ARRIVAL (2026-09-22): THE CRANE — the swoop is a designed camera move, not a straight lerp. The GAZE runs
       ahead of the body (`lookLead` — the pan lands before the dolly, as an operator does it), the EYE lifts over
       the straight line by `bow` × its travel on a half-sine (a boom up and over the two figures, never a dolly
       out), the LENS holds the walker's focal length and tightens to the board's only over the last (1 − fovLate)
       of the move (a slow push as the boom settles), all on an ease-in-out cubic (a longer dwell at both ends
       than the smoothstep). seedPose's third argument shapes it (data.js HQ_ENCOUNTER_RULES.arrival.crane); no
       opts = the straight tween as before. */
    let _seedCrane = null;
    function _seedEaseK(u) { u = Math.max(0, Math.min(1, u)); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    /* THE SEAMLESS FIELD (2026-09-22): seedHold(true) parks THE SWOOP at its seed — the room's held frame still covers the
       canvas while the party's rigs land; the crane starts the frame the fade does, so the reveal never shows a camera
       already half-way up. The window is pushed forward every held frame (snapImmediate stays ignored under it). */
    let _seedHoldOn = false;
    function seedHold(on) { _seedHoldOn = !!on; }
    /* Focal height latched while the user hand-pans the board — see sync(). */
    let _panFocalY = null;
    /* THE CLEAR FRAME (battle.js _menuFreeArea): the board rig's live slide toward the middle of the screen the menus
       leave free, in NDC (eased here so a sub menu opening or the menu leaving glides the picture over). */
    let _mslX = 0, _mslY = 0, _mslT = 0;
    const MENU_SLIDE_EASE = 0.16;   // s

    function create(width, height) {
        threeCamera = new THREE.PerspectiveCamera(FOV, width / height, NEAR, FAR);
        _initialized = false;
        return threeCamera;
    }

    function resize(width, height) {
        if (!threeCamera) return;
        threeCamera.aspect = width / height;
        threeCamera.updateProjectionMatrix();
    }

    function setTileSize(ts) { tileSize = ts; }
    function setBaseDist(d) { baseDist = d; }
    function getBaseDist() { return baseDist; }

    /* Runtime FOV (deg). Camera view presets use this: a slightly wider FOV
       for the pulled-back tactical preset, a tighter one for the close view.
       Clamped to a sane game range; no-ops when unchanged. */
    function setFOV(deg) {
        /* Floor 10 (was 25): the sniper POV's scope zoom (battle.js
           cineSniperPov) narrows the lens by DISTANCE and needs the room;
           the view presets never ask under 28. */
        const f = Math.max(10, Math.min(90, Number(deg) || FOV));
        /* THE ARRIVAL: while the swoop's lens tween runs, a preset's FOV becomes its DESTINATION — never a write
           on the live lens (getCameraMode re-applies the preset every turn; it used to pop the walker's 52° to 45°
           mid-crane) */
        if (_seedFrom && _seedFrom.fov) { _seedFrom.fovTo = f; return; }
        /* THE LENS COMES BACK ON THE CUT: while a restore waits for its cut, a preset's FOV becomes its destination */
        if (_fovAtCut) { _fovAtCut.f = f; return; }
        if (threeCamera && Math.abs(threeCamera.fov - f) > 0.01) {
            threeCamera.fov = f;
            threeCamera.updateProjectionMatrix();
        }
    }
    function getFOV() { return threeCamera ? threeCamera.fov : FOV; }

    /* ══ THE LENS COMES BACK ON THE CUT (2026-11-10, spell camera rethink pass 3) ══
       mondo: "spazzing out bc its trying to zoom in/out ... at the same time". A spell shot's lens trick (battle.js
       cineDollyZoom: the Vertigo push of the control family, the executions' wide lens) gave the lens back with a
       timer: 220 ms after the push the FOV jumped 34° → 45° in ONE frame while the shot still held the victim (a
       visible pop out), and the frame guard, which had dollied back to keep the victim framed in the narrow lens, let
       go and the eye slid 1.1 squares forward over 0.4 s (recorded: Cordyceps, Brainwash, Eyes Go Black, Into The
       Sack). Now the release only NAMES the lens to come back to: the next cut (snapImmediate) puts it back on the
       cut's own frame, so nobody sees it change; a shot that ends without a cut (a glide home) eases it back over
       LENS_RESTORE_EASE_S along that glide; no cut within LENS_RESTORE_MAX_S eases it back too. Viewer-local camera
       state (the guest runs the same shot on its relayed beats). Kill switch: window.EW_NO_LENS_AT_CUT = true (battle.js
       releases at once, the old pop). Probe: ThreeCamera.fovAtCut(). */
    const LENS_RESTORE_EASE_S = 0.45;
    const LENS_RESTORE_MAX_S = 8;
    let _fovAtCut = null;   // { f, at, ease: null | { t0, from } }
    function setFOVAtCut(deg) {
        if (deg == null) { _fovAtCut = null; return; }
        const f = Math.max(10, Math.min(90, Number(deg) || FOV));
        if (_seedFrom && _seedFrom.fov) { _seedFrom.fovTo = f; _fovAtCut = null; return; }
        if (!threeCamera || Math.abs(threeCamera.fov - f) <= 0.01) { _fovAtCut = null; return; }
        _fovAtCut = { f: f, at: performance.now() / 1000, ease: null };
    }
    function fovAtCut() { return _fovAtCut ? _fovAtCut.f : null; }
    function _fovAtCutApply() {
        const P = _fovAtCut;
        _fovAtCut = null;
        if (P && threeCamera && Math.abs(threeCamera.fov - P.f) > 0.01) { threeCamera.fov = P.f; threeCamera.updateProjectionMatrix(); }
    }
    /* per frame (sync): hold while the shot is live, ease back once it ended without a cut */
    function _fovAtCutTick(cam, nowS) {
        const P = _fovAtCut;
        if (!P || !threeCamera) return;
        if (_seedFrom && _seedFrom.fov) { _seedFrom.fovTo = P.f; _fovAtCut = null; return; }
        if (typeof state === 'undefined' || !state || state.phase !== 'battle') { _fovAtCutApply(); return; }
        const live = !!(cam && cam._cineShotId != null);
        if (!P.ease && live && nowS - P.at < LENS_RESTORE_MAX_S) return;
        if (!P.ease) P.ease = { t0: nowS, from: threeCamera.fov };
        const u = Math.max(0, Math.min(1, (nowS - P.ease.t0) / LENS_RESTORE_EASE_S));
        const k = u * u * (3 - 2 * u);
        threeCamera.fov = P.ease.from + (P.f - P.ease.from) * k;
        threeCamera.updateProjectionMatrix();
        if (u >= 1) _fovAtCut = null;
    }

    function markUserInput() {
        _smoothOverride = 10;
    }

    /* THE WHOLE PLANET IS THE BOARD (2026-11-29): the board's frame was laid round another face, every square moved under the
       lens. The eased eye and gaze go with the ground, rigidly (the square under the gaze: ox,oy -> nx,ny, turned by m), so
       the picture does not change and nothing glides across the board. No cut, no new angle. Squares, a middle at +0.5. */
    function carryFrame(ox, oy, nx, ny, m) {
        if (!_initialized || !m) return;
        const ts = tileSize, cx = (ox + 0.5) * ts, cz = (oy + 0.5) * ts, tx = (nx + 0.5) * ts, tz = (ny + 0.5) * ts;
        const go = function (x, z) { const dx = x - cx, dz = z - cz; return [tx + m[0] * dx + m[1] * dz, tz + m[2] * dx + m[3] * dz]; };
        let q = go(_smoothPosX, _smoothPosZ); _smoothPosX = q[0]; _smoothPosZ = q[1];
        q = go(_smoothLookX, _smoothLookZ); _smoothLookX = q[0]; _smoothLookZ = q[1];
        if (_seedFrom) { q = go(_seedFrom.px, _seedFrom.pz); _seedFrom.px = q[0]; _seedFrom.pz = q[1]; q = go(_seedFrom.lx, _seedFrom.lz); _seedFrom.lx = q[0]; _seedFrom.lz = q[1]; }
        _fgCarry = null;
    }

    function snapImmediate(o) {
        if (_seedUntil > performance.now() / 1000) return;   // the encounter's seed is easing — never cut it
        _initialized = false;
        _snapFrame = _caFrameNo;   // THE CUT'S OWN FRAME
        _fgCutNo++;        // THE GUARD HOLDS ITS FRAME: a cut starts a new beat…
        if (o && o.guard && _fgHold) _fgHold.key = _fgHold.key.replace(/#\d+$/, '#' + _fgCutNo);   // …but THE GUARD'S CUT keeps the frame it cut to
        /* THE SHOT GRAMMAR: the clear angle picks with this cut — not on THE GUARD'S CUT (o.guard), which is drawn on the
           frame it is decided in (the clear angle already ran for it; a pick a frame later would be a second cut) */
        if (!(o && o.guard)) { _caCutPend = true; _caSnapAt = performance.now() / 1000; _caCutFrame = _caFrameNo; }
        _fgCarry = null;   // THE GUARD'S HAND-OFF: a cut starts its frame clean
        _fovAtCutApply();  // THE LENS COMES BACK ON THE CUT
    }

    function _damp(current, target, smoothTime, dt) {

        const factor = 1 - Math.exp(-dt / Math.max(smoothTime, 0.001));
        return current + (target - current) * factor;
    }

    /* World-space ground height under a world (X,Z) point — the height field
       the collision camera slides against so it can never drop through the
       map. Prefers the game's camera ground helper (terrain + walkable
       roofs, battle.js window._camGroundPx) so structures units stand on
       count as ground; falls back to the bare terrain height field. */
    function _groundYWorld(wx, wz) {
        const tx = Math.floor(wx / tileSize);
        const tz = Math.floor(wz / tileSize);
        if (typeof window !== 'undefined' && typeof window._camGroundPx === 'function') {
            /* Math.max(0, NaN) is NaN — a poisoned height field must not
               reach the camera, so only trust a finite answer. */
            try {
                const g = window._camGroundPx(tx, tz);
                if (Number.isFinite(g)) return Math.max(0, g);
            } catch (e) {}
        }
        if (typeof getHeightAt !== 'function') return 0;
        let h = 0;
        try { h = getHeightAt(tx, tz); } catch (e) { h = 0; }
        return (Number.isFinite(h) && h > 0 ? h : 0) * tileSize * ELEV_STEP_RATIO;
    }

    /* ══ THE SIGHT LINE (2026-10-14) ══
       mondo: the spell shots sat "just low enough that i can see through the
       ground". The TPS rig's only floor is a flat plane at the subject's own
       footing, so a low lens behind a caster put the sight line THROUGH any
       raised column between them (a step, a ledge, the platform at its back)
       or parked the eye inside one; the occlusion fade then ghosted the whole
       column down to the board's base and the shot looked through the ground
       into the empty space under the stage. Now the cinematic eye cranes UP
       until (a) it sits `clear` above the solid ground under it and (b) the
       straight line from it to the subject's body clears the solid ground on
       the way (sampled every ⅓ tile from a quarter of the way out — the
       subject's own tile and its edge are the fade's business). The lift is
       capped so a cliff right at a unit's back can't fling the lens into the
       sky; that rare case keeps the old fade. */
    const SIGHT_MAX_LIFT_TILES = 3.5;
    const CINE_MIN_EYE_TILES = 1.15;   // THE LOWEST LENS (2026-10-15): see sync()
    /* THE BODY LENS (2026-11-06, playtest C8 / C1 / C3: close-ups stared straight down): the lowest lens is in BODIES. Since
       2× EVERYWHERE every board plays on 3.5 m squares (three-renderer bodyScale 0.5), the close-up boom shrank with the body
       (battle.js _cineSizeK) but the eye still had to sit 1.15 SQUARES over the floor — 2.3 bodies up, ~1 body back — so every
       caster / victim close-up looked down on the top of a head. 1 on a 1.75 m board (unchanged there). */
    function _camBodyK() {
        try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.bodyScale) { const k = +ThreeRenderer.bodyScale(); if (k > 0 && k < 1) return k; } } catch (e) {}
        return 1;
    }
    /* THE TALL SCENERY (Wipeout vs Cube matchup 2026-10-23): a room's skyscraper prop (three-renderer tallSceneryTopAt)
       stands far above the grid column under it — the lens treats it as solid to its drawn roof */
    let _tallNoTrees = false;   // THE CLOSE VIEW: a tree is no tower for a close lens (its box is its whole crown; the tree fade opens it)
    function _tallTopWorld(wx, wz) {
        if (typeof ThreeRenderer === 'undefined' || typeof ThreeRenderer.tallSceneryTopAt !== 'function') return -Infinity;
        try { return ThreeRenderer.tallSceneryTopAt(wx, wz, _tallNoTrees || _shotUnderCrowns()); } catch (e) { return -Infinity; }
    }
    /* THE SHOT UNDER THE CROWNS (2026-12-05, mondo: "in story mode ... everything is a top down view", Love Bite in the
       Bohemian Grove): while a spell shot plays, a tree is no tower for ANY rule that lifts its lens (the crane's sight
       lines, the lens footprint, the guard's ring): every tree round the shot fades (THE HAND ORBIT's rule: blockers fade,
       the lens does not move). In a wood every pose cleared the crowns, a 66 to 71 degree look down from over the wood.
       Kill switch: window.EW_NO_SHOT_UNDER_CROWNS = true. */
    function _shotUnderCrowns() {
        if (typeof window !== 'undefined' && window.EW_NO_SHOT_UNDER_CROWNS) return false;
        return typeof camera !== 'undefined' && !!camera && !!camera._cineTps && !camera._fpEye;
    }
    /* THE ROOM'S GROUND (2026-11-07, mondo on Mount Shasta Arena: "grass is completely covering the screen"): past the board's
       edge the grid has no column (the lookups stretch the edge square out), but an arena cut from a terrain room stands in that
       room's hillside, so a lens behind the near row could sit inside the slope. Off the board the lens also reads the room's
       drawn ground (three-renderer roomGroundAt). */
    function _roomGroundOffWorld(wx, wz) {
        if (typeof ThreeRenderer === 'undefined' || typeof ThreeRenderer.roomGroundAt !== 'function') return -Infinity;
        const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
        if (!(W > 0 && H > 0) || (wx >= 0 && wz >= 0 && wx < W * tileSize && wz < H * tileSize)) return -Infinity;
        try { const g = ThreeRenderer.roomGroundAt(wx, wz); return Number.isFinite(g) ? g : -Infinity; } catch (e) { return -Infinity; }
    }
    /* ══ THE SCENERY IS NO FLOOR (2026-12-05, mondo after THE SHOT UNDER THE CROWNS: "any other retarded stuff like that in
       the game i should know about???") ══ The audit of every rule that moved the battle lens to dodge something: the tall
       pieces of a room (THE TALL SCENERY: a house, a shop, a rock, a statue, a column prop, a tree) were read as solid
       towers to their roofs by every lens FLOOR, so the spell shots' footprint, their sight-line crane, the frame guard's
       ring, the shot solver's floor test (which pushed its lens back up to three times its distance to get out of one) and
       the glide home all LIFTED the lens over a building beside the fight instead of letting it fade. THE SHOT UNDER THE
       CROWNS took the trees out of that for spell shots only; now no tall piece is a lens floor anywhere in battle: the
       lens stands where the shot put it and what it stands in, or looks through, fades (three-renderer.js THE HAND ORBIT'S
       FADE, which now also runs in shots). The floors keep the GROUND only (the board's own columns and the room's drawn
       ground, which cannot fade). Choosing a view is not lifting one: the costs that score how clear a pose is (THE CLEAR
       ANGLE, the shot solver's sight lines) still read the tall pieces (withTall), so a clear angle is still preferred.
       Kill switch: window.EW_SCENERY_FLOOR = true (the tall pieces lift the lens again, as before). */
    function _sceneryFloorOn() { return typeof window !== 'undefined' && !!window.EW_SCENERY_FLOOR; }
    function _solidGroundYWorld(wx, wz, withTall) {
        const tall = (withTall || _sceneryFloorOn()) ? _tallTopWorld(wx, wz) : -Infinity;
        if (typeof window !== 'undefined' && typeof window._camSolidGroundPx === 'function') {
            try {
                const g = window._camSolidGroundPx(Math.floor(wx / tileSize), Math.floor(wz / tileSize));
                if (Number.isFinite(g)) return Math.max(0, g, tall, _roomGroundOffWorld(wx, wz));
            } catch (e) {}
        }
        return Math.max(_groundYWorld(wx, wz), tall, _roomGroundOffWorld(wx, wz));
    }
    /* ══ THE LENS FOOTPRINT (2026-11-07) ══
       The Deathtrap camera thread: a turn-ending cast parked the close-up on a victim standing in a 2-level pit (the
       sunk 3×3) and for about a second the lens sat UNDER THE BOARD: the eye hung in the pit, a hair from the rim
       column, below its top (or just past the board edge beside it), and the frame was the ghosted columns and the
       void under the stage, mostly white. Every eye floor read only the ONE tile under the eye's centre, and a pit
       tile's ground is the pit floor, so a lens 0.1 squares from a two-level wall "cleared the ground". The eye's
       floor is now the highest solid ground under its footprint: a ring LENS_FOOT_TILES round it on the board, and
       LENS_FOOT_OFF_TILES past the board edge (off the board the lookup stretches the edge tile out, and a pit at the
       edge would otherwise let the lens sink beside the rim). Any spell that lowers squares (craters, slams, sinks,
       Fissure's cut, trapdoors) and every rig use it. */
    const LENS_FOOT_TILES = 0.4;
    const LENS_FOOT_OFF_TILES = 1.0;
    const LENS_FLOOR_CLEAR_TILES = 0.2;   // the drawn lens's last-resort clearance (the rigs keep their own, larger ones)
    let _lensFloorHits = 0;               // probe: ThreeCamera.lensFloorHits()
    const _LENS_RING = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, 0.7071], [-0.7071, -0.7071]];
    /* THE STEADY CRANE (2026-11-08): a spell shot's lens reads its footprint ring once per beat (the crane, decided on the
       beat's target pose); frame by frame it only keeps out of the ground right round it (LENS_HARD_FOOT_TILES), so a
       raised square passing under the ring's edge mid-glide no longer lifts the lens and drops it again */
    const LENS_HARD_FOOT_TILES = 0.15;
    function _eyeFloorWorld(wx, wz, ringTiles) {
        let g = _solidGroundYWorld(wx, wz);
        const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
        const off = W > 0 && H > 0 && (wx < 0 || wz < 0 || wx >= W * tileSize || wz >= H * tileSize);
        const r = tileSize * (off ? LENS_FOOT_OFF_TILES : (Number.isFinite(ringTiles) ? ringTiles : LENS_FOOT_TILES));
        for (let i = 0; i < _LENS_RING.length; i++) {
            const h = _solidGroundYWorld(wx + _LENS_RING[i][0] * r, wz + _LENS_RING[i][1] * r);
            if (h > g) g = h;
        }
        return g;
    }
    function _sightLineFloor(sx, sy, sz, ex, ey, ez, clear) {
        let need = _eyeFloorWorld(ex, ez) + clear;
        const hx = ex - sx, hz = ez - sz;
        const horiz = Math.hypot(hx, hz);
        if (horiz > tileSize * 0.6) {
            const n = Math.min(32, Math.max(4, Math.ceil(horiz / (tileSize / 3))));
            const m = tileSize * 0.12;
            for (let i = 1; i < n; i++) {
                const t = i / n;
                if (t < 0.25) continue;
                const g = _solidGroundYWorld(sx + hx * t, sz + hz * t) + m;
                if (g <= sy) continue;
                const req = sy + (g - sy) / t;
                if (req > need) need = req;
            }
        }
        return Math.min(need, ey + tileSize * SIGHT_MAX_LIFT_TILES);
    }

    /* ══ THE CLEAR BOARD (2026-10-22) — see sync() ══
       The board rig's eye may not sit inside a wall or a model, and the line from
       it to the focal may not pass through a wall. Every on-grid wall, step and
       column stays SOLID outside a spell shot (THE FADE RULES), so a lens behind
       one drew the board as a black void with every unit as its x-ray hologram.
       This is the floor the eye must be raised to: the solid ground (and any
       unit's drawn body) under the eye plus `clear`, and the height at which the
       line to the subject clears every solid column on the way, sampled every ¼
       tile from just past the subject's own tile (nothing on the grid fades for
       it, unlike a spell shot's sight line). Capped, so a cliff at a unit's back
       can't throw the lens into the sky. */
    const BOARD_MAX_LIFT_TILES = 6;
    /* THE STEADY BOARD (2026-11-08, see _steadyBodyLift): the bodies are read with a footprint that does not turn with the
       model (the 6th argument), so a unit turning to face its attacker never moves the lens */
    function _steadyOn() { return !(typeof window !== 'undefined' && window.EW_NO_STEADY_BOARD); }
    function _bodyTopYWorld(wx, wz) {
        if (typeof window !== 'undefined' && typeof window._camBodyTopPx === 'function') {
            try {
                const g = window._camBodyTopPx(wx, wz, tileSize * 0.3, undefined, undefined, _steadyOn());
                if (Number.isFinite(g)) return g;
            } catch (e) {}
        }
        return -Infinity;
    }
    /* a unit's drawn body standing on the sight line within BOARD_NEAR_BODY_TILES of the eye (not the subject's own) */
    const BOARD_NEAR_BODY_TILES = 2.5;
    function _bodyTopNearLens(wx, wz, sx, sz) {
        if (typeof window !== 'undefined' && typeof window._camBodyTopPx === 'function') {
            try {
                const g = window._camBodyTopPx(wx, wz, tileSize * 0.3, sx, sz, _steadyOn());
                if (Number.isFinite(g)) return g;
            } catch (e) {}
        }
        return -Infinity;
    }
    /* parts: 1 = the solid ground only, 2 = the bodies only, 3 (default) = both */
    function _boardSightFloor(sx, sy, sz, ex, ey, ez, clear, parts) {
        parts = parts || 3;
        const withGround = !!(parts & 1), withBodies = !!(parts & 2);
        let need = Math.max(withGround ? _eyeFloorWorld(ex, ez) : -Infinity, withBodies ? _bodyTopYWorld(ex, ez) : -Infinity) + clear;
        const hx = ex - sx, hz = ez - sz;
        const horiz = Math.hypot(hx, hz);
        const skip = tileSize * 0.7;
        /* THE STEADY BOARD: only a body on the LENS half of the line fills the frame. Zoomed in, the boom is under three
           squares long, so the old 2.5-square reach ran back to the subject's own neighbours (the victim beside the
           midpoint of an attack) and craned the camera over a body that only hid the focal's feet. */
        const nearReach = _steadyOn() ? Math.min(tileSize * BOARD_NEAR_BODY_TILES, horiz * 0.5) : tileSize * BOARD_NEAR_BODY_TILES;
        if (horiz > skip) {
            const n = Math.min(64, Math.max(4, Math.ceil(horiz / (tileSize / 4))));
            const m = tileSize * 0.45;   // a room wall piece stands a little proud of its column
            const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
            for (let i = 1; i < n; i++) {
                const t = i / n;
                if (t * horiz < skip) continue;
                const px = sx + hx * t, pz = sz + hz * t;
                // off the board there is no column (the lookup would stretch the edge tile outward)
                if (W > 0 && H > 0 && (px < 0 || pz < 0 || px >= W * tileSize || pz >= H * tileSize)) continue;
                let g = withGround ? _solidGroundYWorld(px, pz) + m : -Infinity;
                /* THE NEAR BODY (wipeout playtest 2026-10-23: "the camera sat inside the Dragon / Nephilim"): a model on the
                   line close to the lens fills the frame with its x-ray even when the eye is just outside its footprint */
                if (withBodies && (1 - t) * horiz < nearReach) g = Math.max(g, _bodyTopNearLens(px, pz, sx, sz) + clear);
                if (g <= sy) continue;
                const req = sy + (g - sy) / t;
                if (req > need) need = req;
            }
        }
        return Math.min(need, ey + tileSize * BOARD_MAX_LIFT_TILES);
    }

    /* ══ THE HAND ORBIT (2026-11-27) ══
       mondo: "the camera will just randomly snap to different places and angles ... I just want to be able to rotate the
       camera around my character like a normal third person view and if something is in the way then it just goes
       invisible and the camera is able to phase through stuff so the angle is always good and nothing is obscured. None of
       this snapping up and down ... zooming in and out and changing angles and going to an overhead view then back to on
       the ground." Measured with real right-drags on Mount Shasta (playtest_handcam.js), 4.5x at pitch 78: at one heading
       the lens stood on the ground behind the Ninja, a quarter turn on it stood several squares up looking down on its
       head, and the boom's length changed with every tree, step and body it swept past. Four rules moved the board rig's
       lens on their own: THE CLEAR BOARD's crane (up to six squares), THE CLOSE VIEW's dolly in along the boom, THE STEADY
       BOARD's lift over a body, and THE LENS FOOTPRINT's last word (a lift over every raised square under the lens).
       The board rig outside a spell shot is now a PLAIN ORBIT: the lens stands exactly where the pitch, the heading and
       the zoom put it, `dist` from the focal. Nothing cranes it, pulls it in or lifts it. What stands between the lens and
       the unit, and whatever the lens is inside, FADES (three-renderer.js THE HAND ORBIT'S FADE) and the boom passes
       through it. Two floors are left, both smooth: the flat floor at the focal's own footing (the lens never dives under
       the ground its unit stands on), and the room's drawn GROUND (a hillside is no object: nothing can fade it, so the
       lens rides over it; read as a soft patch, so a ledge is a ramp, never a step). On a board of columns the room's
       ground counts only past the board's edge, eased in over a square (a column the lens is inside fades).
       Spell shots and the first-person eye keep their own rules. Kill switch: window.EW_NO_HAND_ORBIT = true
       (the old crane, close view, body lift and footprint come back). Probe: ThreeCamera.handOrbitState(). */
    const HAND_FLOOR_CLEAR_TILES = 0.3;   // the lens this far over the room's ground
    const HAND_FLOOR_SOFT_TILES = 0.7;    // the patch of ground read round the lens (a ledge becomes a ramp this wide)
    const HAND_FLOOR_EDGE_TILES = 1.0;    // a board of columns: the room's ground eases in over this far past the edge
    let _hoLast = null;                   // probe
    function _handOrbitOn() { return !(typeof window !== 'undefined' && window.EW_NO_HAND_ORBIT); }
    /* how far the hand orbit's lens at (ex, ey, ez) must rise to ride over the room's ground (0 = it stands clear) */
    function _handOrbitLift(ex, ey, ez) {
        if (typeof ThreeRenderer === 'undefined' || typeof ThreeRenderer.roomGroundAt !== 'function') return 0;
        let w = 1, field = false;
        try { field = !!(ThreeRenderer.fieldGroundLive && ThreeRenderer.fieldGroundLive()); } catch (e) { field = false; }
        if (!field) {
            const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
            if (!(W > 0 && H > 0)) return 0;
            const ox = Math.max(-ex, ex - W * tileSize, 0), oz = Math.max(-ez, ez - H * tileSize, 0);
            w = Math.min(1, Math.hypot(ox, oz) / (tileSize * HAND_FLOOR_EDGE_TILES));
            if (!(w > 0)) return 0;
        }
        let sum = 0, n = 0;
        try {
            const r = tileSize * HAND_FLOOR_SOFT_TILES;
            const c = ThreeRenderer.roomGroundAt(ex, ez);
            if (!Number.isFinite(c)) return 0;
            sum = c * 2; n = 2;
            for (let i = 0; i < _LENS_RING.length; i++) {
                const g = ThreeRenderer.roomGroundAt(ex + _LENS_RING[i][0] * r, ez + _LENS_RING[i][1] * r);
                if (Number.isFinite(g)) { sum += g; n++; }
            }
        } catch (e) { return 0; }
        const need = sum / n + tileSize * HAND_FLOOR_CLEAR_TILES;
        return need > ey ? (need - ey) * w : 0;
    }
    function handOrbitState() { return _hoLast; }

    /* ══ THE CLOSE VIEW (2026-11-26) ══
       mondo: "i cant zoom in close behind my player like for a normal third person view without the camera getting forced
       to an over the top view ... getting snapped to a bird's eye view". Measured on Mount Shasta, Bigfoot beside a pine,
       wheel to 4.5x and a right-drag down to pitch 80: the lens should stand 0.4 squares over the unit's waist, 2.4 back;
       it stood 3 to 6 squares up, looking down on its head, at every heading. THE CLEAR BOARD answers anything on the line
       to the focal by craning UP until the line clears, and the lift it needs is the blocker's height divided by how far
       along the boom it stands: with a boom two squares long, or a lens near level, one step, wall, tree or body beside
       the unit asks for the whole cap (BOARD_MAX_LIFT_TILES). And a tree counts as a tower as wide as its crown (THE TALL
       SCENERY), so a unit under a pine was "inside a wall" from every side.
       A close or low board view (the boom at most CLOSE_VIEW_DIST_TILES long, or the lens within CLOSE_VIEW_PITCH_DEG of
       level) now answers a blocker the way a third-person camera does: it cranes only a little (the look at most about 15
       degrees steeper), and past that it DOLLIES IN along its own line and stops in clear air in front of the blocker, the
       angle the player set kept. A tree is no blocker for it (the renderer's tree fade opens it); a building is.
       The wide tactical view keeps the crane. Camera only, each viewer's own (host and guest run the same rig).
       Kill switch: window.EW_NO_CLOSE_VIEW = true. Probe: ThreeCamera.closeViewState(). */
    const CLOSE_VIEW_DIST_TILES = 4.5;
    const CLOSE_VIEW_PITCH_DEG = 25;     // the lens this near level counts as low, whatever its distance
    const CLOSE_VIEW_CRANE = 0.27;       // the crane a close view may take, as a share of the boom's length over the ground
    const CLOSE_VIEW_MIN_TILES = 0.9;    // the lens never nearer the focal than this
    let _cvLast = null;                  // probe
    function _closeViewOn() { return !(typeof window !== 'undefined' && window.EW_NO_CLOSE_VIEW); }
    function _closeViewIs(cam, dist, dirY) {
        if (!_closeViewOn() || cam._menuShot || cam._clearFit) return false;
        return dist <= tileSize * CLOSE_VIEW_DIST_TILES || dirY > -Math.sin(CLOSE_VIEW_PITCH_DEG * DEG2RAD);
    }
    /* the eye a close view takes for focal (sx, sy, sz) and the eye the orbit asked for; null = that eye stands clear */
    function _closeViewEye(sx, sy, sz, ex, ey, ez, clear) {
        _tallNoTrees = true;
        try {
            const hx = ex - sx, hz = ez - sz, horiz = Math.hypot(hx, hz);
            let moved = false, crane = 0, f = 1;
            /* 1. the little crane: the ground half of THE CLEAR BOARD, capped */
            const lift = _boardSightFloor(sx, sy, sz, ex, ey, ez, clear, 1) - ey;
            if (lift > 0.5) { crane = Math.min(lift, Math.max(clear, horiz * CLOSE_VIEW_CRANE)); ey += crane; moved = true; }
            /* 2. the boom: out from the focal, the first point inside the ground, a tall prop or a body stops it */
            const hy = ey - sy, len = Math.hypot(hx, hy, hz);
            if (len > tileSize * 0.2) {
                const n = Math.min(64, Math.max(6, Math.ceil(len / (tileSize / 5))));
                const skip = tileSize * 0.7, m = tileSize * 0.2;
                const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
                for (let i = 1; i <= n; i++) {
                    const t = i / n;
                    if (t * horiz < skip) continue;
                    const px = sx + hx * t, pz = sz + hz * t, py = sy + hy * t;
                    let g = _solidGroundYWorld(px, pz) + m;
                    if (W > 0 && H > 0 && px >= 0 && pz >= 0 && px < W * tileSize && pz < H * tileSize) g = Math.max(g, _bodyTopNearLens(px, pz, sx, sz) + m);
                    if (py < g) { f = (i - 1) / n; break; }
                }
                const fMin = Math.min(1, tileSize * CLOSE_VIEW_MIN_TILES / len);
                if (f < fMin) f = fMin;
                /* 3. the footprint: a lens that would stand on a raised square, a rock or a fence (THE LENS FOOTPRINT lifts
                   it on top) comes in along the boom to where the ground under it asks for no more than the little crane;
                   where no place on the boom does, the place that tips the look least */
                const budget = Math.max(0, horiz * CLOSE_VIEW_CRANE - crane), tol = clear * 0.3;
                let bestF = f, bestR = Infinity, bestFl = 0;
                for (let k = 0; k < 10; k++) {
                    const ff = f - (f - fMin) * k / 9;
                    const fl = _eyeFloorWorld(sx + hx * ff, sz + hz * ff) + clear;
                    const extra = Math.max(0, fl - (sy + hy * ff));
                    const ratio = extra / Math.max(1, horiz * ff);
                    if (ratio < bestR - 1e-6) { bestR = ratio; bestF = ff; bestFl = fl; }
                    if (extra <= budget * ff + tol || f - fMin < 1e-4) break;
                }
                f = bestF;
                if (f < 1) { ex = sx + hx * f; ey = sy + hy * f; ez = sz + hz * f; moved = true; }
                if (ey < bestFl) { ey = bestFl; moved = true; }
            } else {
                const fl = _eyeFloorWorld(ex, ez) + clear;
                if (ey < fl) { ey = fl; moved = true; }
            }
            _cvLast = { crane: Math.round(crane), boom: +f.toFixed(2) };
            return moved ? [ex, ey, ez] : null;
        } finally { _tallNoTrees = false; }
    }
    function closeViewState() { return _cvLast; }

    /* ══ THE STEADY BOARD (2026-11-08) ══
       mondo: "enemy used stasis beam on one of my units. The camera did this random motion where it lifted upwards and
       back down, after the attack landed." THE CLEAR BOARD's body half (the lens craned over a unit standing on the
       line to the focal) was judged again EVERY FRAME on the live pose and the live drawn bodies: half way through the
       attack's pan to the midpoint a body crossed the line and the lens rose ~3 squares and sank again in under a
       second; a unit turning to face the hit (its footprint turns with it) or bobbing on its idle flipped it in and out.
       The camera now never moves for a body on its own: the body lift is decided on the pose each camera move is
       heading to (so a pan rises or settles as part of that one glide, never twice), and while the camera rests it
       only changes when the new answer has held for STEADY_HOLD_MS (a unit that walks in and stays), then eases over
       STEADY_EASE_MS. The ground half (walls, steps, tall props) stays live: it does not move. A hand drag / orbit keeps
       the live answer (the player is moving it). Camera only, each viewer's own (host and guest run the same rig).
       Kill switch: window.EW_NO_STEADY_BOARD = true. Probe: ThreeCamera.steadyBoardState(). */
    const STEADY_RECHECK_MS = 250;
    const STEADY_HOLD_MS = 700;
    const STEADY_EASE_MS = 600;
    let _sb = null;       // { sig, from, to, t0, dur, pend, pendT, lastCheck }
    let _sbLast = null;   // probe
    function _sbReset() { _sb = null; _sbLast = null; }
    function _sbEase(u) { u = Math.max(0, Math.min(1, u)); return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function _heldApplied(o, now) {
        if (!o) return 0;
        if (!(o.dur > 0)) return o.to;
        return o.from + (o.to - o.from) * _sbEase((now - o.t0) / o.dur);
    }
    function _sbApplied(now) { return _heldApplied(_sb, now); }
    /* the controller's move: its id and where it is headed (a hand set without a new move still changes the target) */
    function _sbSig(cam) {
        const r = (v, k) => Number.isFinite(v) ? Math.round(v * k) : 'x';
        return (cam._moveGen | 0) + '|' + r(cam._tx, 50) + ',' + r(cam._ty, 50) + '|' + r(cam._tz, 100) + '|' + r(cam._tt, 2) + '|' + r(cam._tyaw, 2);
    }
    function _sbGliding(cam, now) {
        return !!(cam._rafId && cam._duration > 0 && now < (cam._startTime || 0) + cam._duration);
    }
    /* the body lift over a pose: focal (fx, fy, fz) and the eye the ground half already placed (ey) */
    function _sbLiftAt(fx, fy, fz, ex, ey, ez, clear) {
        return Math.max(0, _boardSightFloor(fx, fy, fz, ex, ey, ez, clear, 2) - ey);
    }
    /* the same at the pose the running move is headed to (the board rig: no TPS, no head turn past the horizon) */
    function _sbLiftAtTarget(cam, clear) {
        const ts = tileSize;
        const tx = Number.isFinite(cam._tx) ? cam._tx : cam.x, ty = Number.isFinite(cam._ty) ? cam._ty : cam.y;
        const tz = Number.isFinite(cam._tz) ? cam._tz : cam.zoom;
        const tt = Number.isFinite(cam._tt) ? cam._tt : cam.tilt, tyaw = Number.isFinite(cam._tyaw) ? cam._tyaw : cam.yaw;
        const fx = tx * ts + ts / 2, fz = ty * ts + ts / 2;
        let fy = 0;
        if (Number.isFinite(cam._tElev) && cam._tElev >= 0) fy = cam._tElev;
        else if (typeof getHeightAt === 'function') { const h = getHeightAt(Math.round(tx), Math.round(ty)); if (h > 0) fy = h * ts * ELEV_STEP_RATIO; }
        const tr = tt * DEG2RAD, yr = tyaw * DEG2RAD;
        const dX = -Math.sin(tr) * Math.sin(yr), dY = -Math.cos(tr), dZ = -Math.sin(tr) * Math.cos(yr);
        if (!(dY < -0.02)) return 0;
        const dist = baseDist / Math.max(tz, 0.05);
        const ex = fx - dist * dX, ez = fz - dist * dZ;
        let ey = fy - dist * dY;
        const fl = Math.min(fy, _groundYWorld(fx, fz)) + clear;
        if (ey < fl) ey = fl;
        const g = _boardSightFloor(fx, fy, fz, ex, ey, ez, clear, 1);
        if (g > ey + 0.5) ey = g;
        return _sbLiftAt(fx, fy, fz, ex, ey, ez, clear);
    }
    /* THE CLEAR DROP (2026-11-08, battle.js _clearDropFrame): how far THE CLEAR BOARD would crane the board rig's lens up
       (world units, walls + the steady body half) over a pose a fit is about to ask for: focal tile (cx, cy) at height
       fy, eye distance dist, tilt / yaw in degrees. A fit that ignores it frames for a lens the crane then lifts several
       squares higher (the Hell arena's rock spires: ~1.5x further out than it solved). Read-only. */
    function boardLiftAt(cx, cy, fy, dist, tiltDeg, yawDeg) {
        if (typeof window !== 'undefined' && window.EW_NO_CLEAR_BOARD) return 0;
        if (_handOrbitOn()) return 0;   // THE HAND ORBIT: nothing cranes the board rig, a fit lands where it solved
        const ts = tileSize, clear = ts * 0.35;
        const fx = cx * ts + ts / 2, fz = cy * ts + ts / 2;
        const tr = tiltDeg * DEG2RAD, yr = yawDeg * DEG2RAD;
        const dX = -Math.sin(tr) * Math.sin(yr), dY = -Math.cos(tr), dZ = -Math.sin(tr) * Math.cos(yr);
        if (!(dY < -0.02) || !(dist > 0)) return 0;
        const ex = fx - dist * dX, ez = fz - dist * dZ;
        const ey0 = Math.max(fy - dist * dY, Math.min(fy, _groundYWorld(fx, fz)) + clear);
        let ey = ey0;
        const steady = _steadyOn();
        const g = _boardSightFloor(fx, fy, fz, ex, ey, ez, clear, steady ? 1 : 3);
        if (g > ey + 0.5) ey = g;
        if (steady) ey += _sbLiftAt(fx, fy, fz, ex, ey, ez, clear);
        return Math.max(0, ey - (fy - dist * dY));
    }
    function _steadyBodyLift(cam, handHeld, fx, fy, fz, ex, ey, ez, clear) {
        const now = performance.now();
        if (handHeld) {
            const l = _sbLiftAt(fx, fy, fz, ex, ey, ez, clear);
            _sb = { sig: null, from: l, to: l, t0: now, dur: 0, pend: null, pendT: 0, lastCheck: now };
            _sbLast = { mode: 'hand', lift: l };
            return l;
        }
        const sig = _sbSig(cam);
        if (!_sb || _sb.sig !== sig) {
            /* a new move: the lift it lands on, reached on the move's own clock */
            const gliding = _sbGliding(cam, now);
            const cur = _sbApplied(now);
            const to = gliding ? _sbLiftAtTarget(cam, clear) : _sbLiftAt(fx, fy, fz, ex, ey, ez, clear);
            _sb = { sig, from: cur, to, t0: now, dur: gliding ? Math.max(0, (cam._startTime || 0) + cam._duration - now) : 0,
                pend: null, pendT: 0, lastCheck: now };
            _sbLast = { mode: 'move', lift: to };
        } else if (now - _sb.lastCheck >= STEADY_RECHECK_MS && !_sbGliding(cam, now)) {
            /* at rest: a change has to hold before the lens follows it */
            _sb.lastCheck = now;
            const to = _sbLiftAt(fx, fy, fz, ex, ey, ez, clear);
            const tol = tileSize * 0.1;
            if (Math.abs(to - _sb.to) <= tol) _sb.pend = null;
            else if (_sb.pend == null || Math.abs(to - _sb.pend) > tol) { _sb.pend = to; _sb.pendT = now; }
            else if (now - _sb.pendT >= STEADY_HOLD_MS) {
                _sb.from = _sbApplied(now); _sb.to = to; _sb.t0 = now; _sb.dur = STEADY_EASE_MS; _sb.pend = null;
                _sbLast = { mode: 'rest', lift: to };
            }
        }
        return _sbApplied(now);
    }
    function steadyBoardState() { return _sb ? { lift: _sbApplied(performance.now()), to: _sb.to, pending: _sb.pend, last: _sbLast } : null; }

    /* ══ THE STEADY CRANE (2026-11-08) ══
       mondo, with the Action Cam ON: "enemy used stasis beam on one of my units. The camera did this random motion where
       it lifted upwards and back down, after the attack landed." Recorded on CPU Stasis Beams in a real match: a spell
       shot's lens was lifted off the ground by rules judged again EVERY FRAME on the live, gliding pose — THE SIGHT LINE
       (lines from the lens to the pivot and every guarded body, and THE LENS FOOTPRINT's ring round the lens) and the frame
       guard's own "never inside the ground" ring after its slide. On the face cam and the victim beat a raised square
       (the caster's high ground) passing under the edge of that 0.4-square ring lifted the lens ~2 squares and dropped it
       again inside half a second, with no camera move asking for it; and the moment the shot ended, THE CLEAR ANGLE's
       turn snapped back to the director's heading (the lens swung ~1 square round the target in one frame). Now:
         • the crane (sight lines + footprint ring, judged where the frame guard will put the lens) is decided on the pose
           the beat is HEADED TO (target pivot, distance, pitch, the clear angle's chosen heading) and rides the move's own
           eased progress, so a beat rises or settles once, in step with its glide; a cut (the director's cut to the hit
           unit) lands on it at once; at rest a new answer (a body flung on to a rise) must hold STEADY_HOLD_MS, then eases
           over STEADY_EASE_MS; a finished shot's held frame keeps it;
         • frame by frame a shot's lens only keeps out of the ground right round it (LENS_HARD_FOOT_TILES);
         • a finished shot keeps its clear angle while its frame holds and eases it home with the guard's carried frame
           (GUARD_CARRY_FADE_S) when the rig moves on; a cut home drops it.
       The lowest lens (CINE_MIN_EYE_TILES over the subject's ground) stays live: it never moves inside a beat. Every spell
       shot of every family, the player's and the CPU's casts; camera only, each viewer's own (host and guest run the same
       rig on the same relayed shot). Kill switch: window.EW_NO_STEADY_CRANE = true (all three, as before). Probe:
       ThreeCamera.steadyCraneState(). */
    function _steadyCraneOn() { return !(typeof window !== 'undefined' && window.EW_NO_STEADY_CRANE); }
    let _cr = null;       // { sig, from, to, t0, dur, glide, pend, pendT, lastCheck }
    let _crCutAt = -1e9;
    let _crLast = null;   // probe
    function _crReset() { _cr = null; _crLast = null; }
    /* the beat: the controller's move, the rig on its subject and where it is headed, the clear angle's heading */
    function _crSig(cam) {
        const r = (v, k) => Number.isFinite(v) ? Math.round(v * k) : 'x';
        return (cam._moveGen | 0) + '|' + _fgCarryKey(cam) + '|' + r(cam._tx, 50) + ',' + r(cam._ty, 50) + '|' + Math.round(_caWant * 57.3) + '|' + Math.round(_caWantT * 57.3);
    }
    /* live = the crane the live pose needs; atTarget() = the crane at the beat's target pose (null = no target pose) */
    function _steadyCrane(cam, live, atTarget, cut) {
        const now = performance.now();
        _crCam = cam;
        if (cut) _crCutAt = now;
        /* a cut, or a new move right on a cut's heels (the director's cut, then its beat move): the lens lands on the
           beat's crane at once — the cut hides it, and the beat then holds it */
        const onCut = cut || now - _crCutAt < 150;
        const sig = _crSig(cam);
        const target = () => { let t = null; try { t = atTarget(); } catch (e) { t = null; } return Number.isFinite(t) ? t : live; };
        if (!_cr || _cr.sig !== sig) {
            const gliding = _sbGliding(cam, now);
            const to = target();
            const from = (_cr && !onCut) ? _crApplied(cam, now) : to;
            let dur = 0, glide = null;
            if (!onCut && Math.abs(to - from) > 0.5) {
                dur = STEADY_EASE_MS;
                /* on a glide the crane rides the move's own eased progress, so it rises / settles in step with the pose */
                if (gliding && (cam._startTime || 0) + cam._duration - now >= STEADY_EASE_MS * 0.5) {
                    glide = { start: cam._startTime || 0, dur: cam._duration, easing: cam._easing, e0: 0 };
                    glide.e0 = _crProgress(cam, glide, now);
                }
            }
            _cr = { sig, from, to, t0: now, dur, glide, pend: null, pendT: 0, lastCheck: now };
            _crLast = { mode: onCut ? 'cut' : (gliding ? 'move' : 'beat'), lift: Math.round(to), live: Math.round(live) };
        } else if (cut) {
            /* a cut inside the beat lands on where the crane was going */
            _cr.from = _cr.to; _cr.dur = 0; _cr.glide = null; _cr.pend = null;
        } else if (cam._cineShotId != null && now - _cr.lastCheck >= STEADY_RECHECK_MS && !_sbGliding(cam, now)) {
            /* the beat at rest: a change has to hold before the lens follows it (a finished shot's frame just holds) */
            _cr.lastCheck = now;
            const to = target();
            const tol = tileSize * 0.1;
            if (Math.abs(to - _cr.to) <= tol) _cr.pend = null;
            else if (_cr.pend == null || Math.abs(to - _cr.pend) > tol) { _cr.pend = to; _cr.pendT = now; }
            else if (now - _cr.pendT >= STEADY_HOLD_MS) {
                _cr.from = _crApplied(cam, now); _cr.to = to; _cr.t0 = now; _cr.dur = STEADY_EASE_MS; _cr.glide = null; _cr.pend = null;
                _crLast = { mode: 'rest', lift: Math.round(to), live: Math.round(live) };
            }
        }
        const a = _crApplied(cam, now);
        if (_crLast) _crLast.applied = Math.round(a);
        return a;
    }
    function _crProgress(cam, g, now) {
        const t = Math.max(0, Math.min(1, (now - g.start) / Math.max(1, g.dur)));
        let e = t;
        try { if (typeof cam._ease === 'function') e = cam._ease(t, g.easing); } catch (err) { e = t; }
        return Number.isFinite(e) ? e : t;
    }
    function _crApplied(cam, now) {
        const o = _cr;
        if (!o) return 0;
        if (o.glide) {
            const g = o.glide, e = _crProgress(cam, g, now);
            const k = g.e0 >= 0.999 ? 1 : Math.max(0, Math.min(1, (e - g.e0) / (1 - g.e0)));
            return o.from + (o.to - o.from) * k;
        }
        return _heldApplied(o, now);
    }
    let _crCam = null;
    function steadyCraneState() {
        if (!_cr) return null;
        return { lift: Math.round(_crCam ? _crApplied(_crCam, performance.now()) : _heldApplied(_cr, performance.now())), to: Math.round(_cr.to),
            pending: _cr.pend == null ? null : Math.round(_cr.pend), glide: !!_cr.glide, last: _crLast };
    }

    /* ══ THE FRAME GUARD (2026-10-05) — see sync() ══
       cam._frameGuard.points() → [[x, y, z], …] in world units: the bodies
       that must be on screen this frame (null = nothing to guard). The
       margins keep each body inside the action cam's letterbox (9% bars top
       and bottom) with a little air at the sides. */
    const FG_MARGIN_H = 0.86;
    const FG_MARGIN_V = 0.70;
    let _frameGuardLast = null;
    let _fgBigLast = null;   // THE BIG READ: the last push-in (probe)
    /* THE GUARD'S HAND-OFF (2026-11-07, mondo: "Healing potion action camera zooms in towards the ground at the end on
       the unit being healed"): the guard's correction lives only while the shot is live, but a shot's framing often
       outlives it — the CPU's / remote side's shot stays parked on beat 2 until the settle (600 ms+), a press-turn hold
       keeps it, a return home glides out of it. The beat's own boom is tighter than the frame the guard was showing
       (the heal two-shot's push-in sat 0.85 squares off the healed body; the guard had it at 1.7), so the moment the
       guard let go the lens dived in at the unit's feet. Now the last correction is CARRIED: in full while the same
       shot rig stays on the same subject (the frame the player was watching holds), faded out over GUARD_CARRY_FADE_S
       once the rig moves on (the glide home leaves from the frame on screen, not from the bare boom). A cut
       (snapImmediate) drops it. Camera only, viewer-local (the guest runs the same rig on its relayed shots).
       Kill switch: window.EW_NO_GUARD_CARRY = true. Probe: ThreeCamera.guardCarryState(). */
    const GUARD_CARRY_FADE_S = 0.6;
    let _fgCarry = null;      // { sx, sy, D, key, fade: null | { t0, d: [6 world deltas] } }
    let _fgCarryLast = null;  // probe: { mode: 'hold' | 'fade', w }
    function _fgBasis(dx, dy, dz, yawRad) {
        /* r = screen right (horizontal: d × world-up), u = screen up (r × d).
           A straight-down gaze has no d × up; the yaw gives the right axis. */
        let rx = -dz, rz = dx;
        let rl = Math.hypot(rx, rz);
        if (rl < 1e-4) { rx = Math.cos(yawRad); rz = -Math.sin(yawRad); rl = 1; }
        rx /= rl; rz /= rl;
        return { rx: rx, rz: rz, ux: -rz * dy, uy: rz * dx - rx * dz, uz: rx * dy };
    }
    /* The smallest correction for view direction d: slide (sx along r, sy
       along u) + dolly back D, so every point sits inside the margins and
       the eye stays above floorY. Every constraint is linear in (sx, sy) for
       a fixed D, and widening D only widens the feasible box, so D is a
       bisection and (sx, sy) the in-box value nearest 0 (the least slide —
       the director's composition moves as little as it can).
       Returns 0 = already framed, null = no answer along d. */
    /* W = the window in tan units along r / u: [xa, xb, ya, yb] (x ∈ [xa·z, xb·z],
       y ∈ [ya·z, yb·z]) — symmetric for the action cam, a sub-rectangle of the
       canvas for THE DEBRIEF's stage. center: dolly IN as well as out (the
       tightest D that fits) and put the bodies in the MIDDLE of the window
       instead of the least slide — a composition, not a correction. */
    function _fgSolve(ex, ey, ez, dx, dy, dz, B, pts, floorY, W, zMin, center, PW, H, BIG) {
        const xa = W[0], xb = W[1], ya = W[2], yb = W[3];
        const n = pts.length;
        const X = new Array(n), Y = new Array(n), Z = new Array(n);
        let fits = true, zLow = Infinity;
        for (let i = 0; i < n; i++) {
            const p = pts[i];
            const vx = p[0] - ex, vy = p[1] - ey, vz = p[2] - ez;
            const z = vx * dx + vy * dy + vz * dz;
            const x = vx * B.rx + vz * B.rz;
            const y = vx * B.ux + vy * B.uy + vz * B.uz;
            X[i] = x; Y[i] = y; Z[i] = z;
            if (z < zLow) zLow = z;
            const w = PW ? PW[i] : null;
            if (z < zMin || x < z * (w ? w[0] : xa) || x > z * (w ? w[1] : xb) || y < z * (w ? w[2] : ya) || y > z * (w ? w[3] : yb)) fits = false;
        }
        /* THE GUARD HOLDS ITS FRAME: H = the correction this beat already showed (null = none) */
        if (center) H = null;
        /* THE BIG READ (2026-11-27): the body the hit is about, as a share of the screen height at dolly D (its two guard
           points, feet and crown, as the lens sees them) */
        if (BIG && (center || !(BIG.i0 >= 0 && BIG.i1 < n && BIG.f > 0))) BIG = null;
        /* (a look more than ~45° down — an overhead security-cam beat — keeps its distance: pushed in there, the body is
           a foreshortened blob filling the frame) */
        if (BIG && dy < -0.7) BIG = null;
        /* (its world height over its depth: how near the lens stands, whatever the angle — a look straight down a body
           foreshortens it, and pushing in to make up for that only crops it) */
        const bigFrac = function (D) {
            const zm = (Z[BIG.i0] + Z[BIG.i1]) / 2 + D;
            if (zm <= 1e-3) return Infinity;
            return (BIG.hw || 0) / (zm * 2 * (BIG.tv || 0.414));
        };
        if (BIG && bigFrac(0) >= BIG.f) BIG = null;
        if (fits && !center && !BIG && !(H && (H.D > 0 || H.sx || H.sy))) return 0;
        let keep = null;
        const box = function (D) {
            let xLo = -Infinity, xHi = Infinity, yLo = -Infinity, yHi = Infinity;
            for (let i = 0; i < n; i++) {
                if (keep && (i < keep[0] || i >= keep[1])) continue;
                const zz = Z[i] + D;
                if (zz < zMin) return null;
                const w = PW ? PW[i] : null;
                const xai = w ? w[0] : xa, xbi = w ? w[1] : xb, yai = w ? w[2] : ya, ybi = w ? w[3] : yb;
                if (X[i] - zz * xbi > xLo) xLo = X[i] - zz * xbi;
                if (X[i] - zz * xai < xHi) xHi = X[i] - zz * xai;
                if (Y[i] - zz * ybi > yLo) yLo = Y[i] - zz * ybi;
                if (Y[i] - zz * yai < yHi) yHi = Y[i] - zz * yai;
            }
            if (B.uy > 1e-3) {
                const fl = (floorY - ey + D * dy) / B.uy;   // eye y after = ey + sy·uy − D·dy ≥ floorY
                if (fl > yLo) yLo = fl;
            }
            if (xLo > xHi || yLo > yHi) return null;
            return [xLo, xHi, yLo, yHi];
        };
        let D, b;
        if (fits && !center) { D = 0; b = box(0); }
        else {
            let lo = center ? (zMin - zLow) : Math.max(0, zMin - zLow), hi = tileSize * 60;
            if (!box(hi)) return null;
            if (box(lo)) hi = lo;
            else {
                for (let k = 0; k < 22; k++) {
                    const mid = (lo + hi) / 2;
                    if (box(mid)) hi = mid; else lo = mid;
                }
            }
            /* a breath of slack past the exact fit, so a body never sits ON the margin */
            D = hi + tileSize * 0.2;
            b = box(D);
            if (!b) { D = hi; b = box(D); }
        }
        if (!b) return fits ? 0 : null;
        /* THE BIG READ: a hit framed so wide the body it is about reads small (a high wide beat, a dolly back to fit four
           victims) pushes in along the gaze until that body fills BIG.f of the screen height. Every guarded body still
           fits if it can; if not, the body the hit is about (its points BIG.keep) wins and the others may sit at the
           edge or out of frame. Never closer than zMin; never wider than the shot already was. */
        if (BIG && bigFrac(D) < BIG.f) {
            let lo = -tileSize * 60, hi = D;
            for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (bigFrac(mid) >= BIG.f) lo = mid; else hi = mid; }
            let Dg = lo;
            /* (the lens never pushes into or up against another body on the way in — a caster between the lens and the
               hit would fill the frame as a blur: it stops a body's width + ~1.2 squares short of any) */
            if (BIG.bodies && BIG.bodies.length) {
                const tx = pts[BIG.i0][0], tz = pts[BIG.i0][2], step = tileSize * 0.2, clr = tileSize * 1.2;
                const ty = (pts[BIG.i0][1] + pts[BIG.i1][1]) / 2;
                const hitBody = function (Dq) {
                    const qx = ex - dx * Dq, qy = ey - dy * Dq, qz = ez - dz * Dq;
                    const lx = tx - qx, ly = ty - qy, lz = tz - qz, ll = lx * lx + ly * ly + lz * lz;
                    for (const bd of BIG.bodies) {
                        if (Math.hypot(bd.x - tx, bd.z - tz) < tileSize * 0.45) continue;   // the hit body itself
                        /* a big body (wings, a beast) reaches past its footprint: half its height counts too */
                        const rr = Math.max(bd.r, (bd.top - bd.foot) * 0.4);
                        const cy = Math.max(bd.foot, Math.min(bd.top, qy));
                        if (Math.hypot(qx - bd.x, qy - cy, qz - bd.z) < rr + clr) return true;
                        /* …nor up to a body standing between it and the hit (it would wall the hit off) */
                        if (ll > 1) {
                            const my = (bd.foot + bd.top) / 2;
                            const t = ((bd.x - qx) * lx + (my - qy) * ly + (bd.z - qz) * lz) / ll;
                            if (t > 0 && t < 0.85) {
                                const px = qx + lx * t, py = qy + ly * t, pz = qz + lz * t;
                                const cy2 = Math.max(bd.foot, Math.min(bd.top, py));
                                if (Math.hypot(px - bd.x, py - cy2, pz - bd.z) < rr + tileSize * 0.15) return true;
                            }
                        }
                    }
                    return false;
                };
                if (!hitBody(D)) {
                    let Dq = D;
                    while (Dq - step > Dg && !hitBody(Dq - step)) Dq -= step;
                    if (Dq - step <= Dg && !hitBody(Dg)) Dq = Dg;
                    Dg = Dq;
                } else Dg = D;
            }
            let bb = box(Dg);
            if (bb) { D = Dg; b = bb; }
            else if (BIG.keep) {
                keep = BIG.keep;
                bb = box(Dg);
                if (bb) { D = Dg; b = bb; }
                else {
                    /* the kept body's own window does not hold that close: the nearest dolly that holds it */
                    let l2 = Dg, h2 = D;
                    if (box(h2)) {
                        for (let k = 0; k < 22; k++) { const mid = (l2 + h2) / 2; if (box(mid)) h2 = mid; else l2 = mid; }
                        D = h2; b = box(D);
                    } else { keep = null; b = box(D); }
                }
            }
            _fgBigLast = { f: Math.round(bigFrac(D) * 100), want: Math.round(BIG.f * 100), D: Math.round(D), dropped: !!keep };
        } else if (BIG) _fgBigLast = { f: Math.round(bigFrac(D) * 100), want: Math.round(BIG.f * 100), D: Math.round(D), dropped: false };
        /* THE GUARD HOLDS ITS FRAME: within a beat the correction only grows — the dolly back the beat already showed
           stays (a wider box), and the slide stays where it was unless a body needs it moved */
        let px = 0, py = 0;
        if (H) {
            if (H.D > D && !(BIG && bigFrac(H.D) < BIG.f - 0.01)) { const bh = box(H.D); if (bh) { D = H.D; b = bh; } }
            px = H.sx || 0; py = H.sy || 0;
        }
        const sx = center ? (b[0] + b[1]) / 2 : Math.min(b[1], Math.max(b[0], px));
        const sy = center ? (b[2] + b[3]) / 2 : Math.min(b[3], Math.max(b[2], py));
        if (!center && D === 0 && Math.abs(sx) < 1e-6 && Math.abs(sy) < 1e-6) return 0;
        return { sx: sx, sy: sy, D: D };
    }
    function _frameGuardSolve(cam, ex, ey, ez, lx, ly, lz, floorY) {
        let pts = null;
        try { pts = (cam._frameGuard && typeof cam._frameGuard.points === 'function') ? cam._frameGuard.points() : null; }
        catch (e) { pts = null; }
        if (!pts || !pts.length || !threeCamera) { _frameGuardLast = null; return null; }
        const tv = Math.tan((threeCamera.fov || FOV) * DEG2RAD / 2);
        const aspect = threeCamera.aspect || (16 / 9);
        let W = [-tv * aspect * FG_MARGIN_H, tv * aspect * FG_MARGIN_H, -tv * FG_MARGIN_V, tv * FG_MARGIN_V];
        /* THE DEBRIEF (2026-10-05): the guard may name a WINDOW — the part of the
           canvas the bodies belong in, as fractions {l, r, t, b} (0,0 = top-left)
           — and ask to be CENTRED in it (the result screen frames the party in the
           stage left of the debrief panel, under the title, over the command bar) */
        let center = false;
        let rect = null;
        try { rect = (typeof cam._frameGuard.rect === 'function') ? cam._frameGuard.rect() : null; } catch (e) { rect = null; }
        if (rect && rect.r - rect.l > 0.05 && rect.b - rect.t > 0.05) {
            const th = tv * aspect;
            W = [th * (2 * rect.l - 1), th * (2 * rect.r - 1), tv * (1 - 2 * rect.b), tv * (1 - 2 * rect.t)];
            center = !!cam._frameGuard.center;
        }
        /* THE HEAD ROOM (2026-10-29, mondo: "how do we make the floating text stay on screen?"): a point may carry its own
           window (p[3] = { t, b, h }: NDC top, bottom, half width, each inside the guard's own) — a victim's HP bar has to
           sit low enough that the number column rising off it (the number, then its tags) still fits under the letterbox,
           and the body a shot is about sits in from the edges, so the hit frames the victim lower and nearer the middle */
        let PW = null;
        if (!rect) for (let i = 0; i < pts.length; i++) {
            const m = pts[i][3];
            if (!m || typeof m !== 'object') continue;
            if (!PW) PW = pts.map(() => null);
            const th = tv * aspect;
            PW[i] = [Number.isFinite(m.h) ? Math.max(W[0], -th * m.h) : W[0], Number.isFinite(m.h) ? Math.min(W[1], th * m.h) : W[1],
                Number.isFinite(m.b) ? Math.max(W[2], tv * m.b) : W[2], Number.isFinite(m.t) ? Math.min(W[3], tv * m.t) : W[3]];
        }
        const zMin = tileSize * 0.8;
        const yawRad = (cam.yaw || 0) * DEG2RAD;
        let dx = lx - ex, dy = ly - ey, dz = lz - ez;
        const dl = Math.hypot(dx, dy, dz);
        if (!(dl > 1e-6)) return null;
        dx /= dl; dy /= dl; dz /= dl;
        let B = _fgBasis(dx, dy, dz, yawRad);
        /* THE GUARD HOLDS ITS FRAME (2026-11-10): the correction this beat already showed (one shot rig on one subject,
           aimed one way, since the last cut) */
        const hKey = (center || (typeof window !== 'undefined' && window.EW_NO_GUARD_HOLD)) ? null : _fgBeatKey(cam);
        const H = (hKey && _fgHold && _fgHold.key === hKey) ? _fgHold : null;
        let BIG = null;
        _fgBigLast = null;
        try { BIG = (!rect && typeof cam._frameGuard.big === 'function') ? cam._frameGuard.big(pts) : null; } catch (e) { BIG = null; }
        if (BIG && pts[BIG.i0] && pts[BIG.i1]) {
            BIG.tv = tv;
            const a = pts[BIG.i0], b = pts[BIG.i1];
            BIG.hw = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
            try { BIG.bodies = (typeof cam._frameGuard.bodies === 'function') ? cam._frameGuard.bodies() : null; } catch (e) { BIG.bodies = null; }
        } else BIG = null;
        let res = _fgSolve(ex, ey, ez, dx, dy, dz, B, pts, floorY, W, zMin, center, PW, H, BIG);
        if (res === 0) { _fgHold = hKey ? { key: hKey, sx: 0, sy: 0, D: 0 } : null; _frameGuardLast = { n: pts.length, framed: true }; return null; }
        let reaimed = false;
        if (!res) {
            /* No answer along this gaze — a lens looking UP whose dolly back
               would sink the eye under the floor. Level the gaze to a gentle
               downward look on the same heading and solve again. */
            const h = Math.hypot(dx, dz);
            const hx = h > 1e-4 ? dx / h : -Math.sin(yawRad);
            const hz = h > 1e-4 ? dz / h : -Math.cos(yawRad);
            const ndy = -0.3, hs = Math.sqrt(1 - ndy * ndy);
            dx = hx * hs; dy = ndy; dz = hz * hs;
            B = _fgBasis(dx, dy, dz, yawRad);
            reaimed = true;
            res = _fgSolve(ex, ey, ez, dx, dy, dz, B, pts, floorY, W, zMin, center, PW, null, BIG);
            if (res === 0) res = { sx: 0, sy: 0, D: 0 };
            if (!res) { _frameGuardLast = { n: pts.length, framed: false, failed: true }; return null; }
        }
        _fgHold = (hKey && !reaimed) ? { key: hKey, sx: res.sx, sy: res.sy, D: res.D } : null;
        const ox = res.sx * B.rx + res.sy * B.ux;
        const oy = res.sy * B.uy;
        const oz = res.sx * B.rz + res.sy * B.uz;
        const bx = ex + ox, by = ey + oy, bz = ez + oz;
        _frameGuardLast = { n: pts.length, framed: false, slide: [res.sx, res.sy], dolly: res.D, reaimed: reaimed, held: !!H };
        /* THE GUARD'S HAND-OFF: the correction the frame on screen carries (a re-aimed gaze is not carried: the bare
           rig's own gaze differs from it) */
        /* `last` = this frame's world offsets (eye, gaze), so a shot that hands STRAIGHT into a glide home (the key
           changes on the next frame, before a hold frame ever ran) still fades out from the frame on screen */
        _fgCarry = reaimed ? null : { sx: res.sx, sy: res.sy, D: res.D, key: _fgCarryKey(cam), fade: null,
            last: [ox - dx * res.D, oy - dy * res.D, oz - dz * res.D, ox, oy, oz] };
        return [bx - dx * res.D, by - dy * res.D, bz - dz * res.D,
                bx + dx * dl, by + dy * dl, bz + dz * dl];
    }
    /* ══ THE GUARD HOLDS ITS FRAME + THE GUARD CUTS (2026-11-10, spell camera rethink pass 3) ══
       mondo: "the camera spins around/pans when a cut would be better ... it will cut too early away from the spell
       landing or the person taking damage". The guard re-solved its correction every frame from scratch, so the frame
       slid on its own about a square, ~0.4 s at a time, whenever what it guarded changed mid-shot (recorded on ~50
       spells): a body left its window and the correction let go (the eye slid forward again), a body was added or the
       hit began and the correction grew (the eye slid back or across). Now:
       · HOLD: within one beat (one rig on one subject aimed one way, since the last cut) the correction only grows —
         a dolly back the beat showed stays, and the slide only moves when a body needs it to. A new beat or a cut starts
         it clean. Kill switch: window.EW_NO_GUARD_HOLD = true.
       · CUT: a correction that jumps more than GUARD_CUT_SQ squares inside GUARD_CUT_WIN_S (the hit landing while the
         lens held the travel, a body coming into the shot) lands as a CUT on the same angle when the shot's grammar
         allows one (battle.js camera._guardMayCut: half a second from the last cut and from the shot's end), instead
         of a 2-3 square slide; a smaller one still eases in (a cut that small on the same angle is a jump cut, which
         the grammar never makes). Kill switch: window.EW_NO_GUARD_CUT = true.
       Viewer-local camera state (the guest's camera runs the same guard off its relayed shots). Probe:
       ThreeCamera.frameGuardState() (held: the beat's correction kept), ThreeCamera.guardCutState(). */
    const GUARD_CUT_SQ = 1.6;
    const GUARD_CUT_WIN_S = 0.15;
    let _fgCutNo = 0;       // ++ on every cut (snapImmediate)
    let _snapFrame = -1;    // THE CUT'S OWN FRAME: the rAF frame (_caFrameNo) the last cut happened in
    let _fgHold = null;     // { key, sx, sy, D }
    let _fgSteps = [];      // the guard's eye offset over the last GUARD_CUT_WIN_S: { t, x, y, z, key }
    let _fgCutLast = null;  // probe: { at, sq }
    function _fgBeatKey(cam) {
        const k = _fgCarryKey(cam);
        return k == null ? null : k + '#' + _fgCutNo;
    }
    function _guardStepCheck(cam, ox, oy, oz, t) {
        const key = (typeof window !== 'undefined' && window.EW_NO_GUARD_CUT) ? null : _fgBeatKey(cam);
        if (!key) { _fgSteps.length = 0; return false; }
        if (_fgSteps.length && _fgSteps[_fgSteps.length - 1].key !== key) _fgSteps.length = 0;
        _fgSteps.push({ t: t, x: ox, y: oy, z: oz, key: key });
        while (_fgSteps.length > 1 && t - _fgSteps[0].t > GUARD_CUT_WIN_S) _fgSteps.shift();
        const a = _fgSteps[0];
        const sq = Math.hypot(ox - a.x, oy - a.y, oz - a.z) / tileSize;
        if (sq < GUARD_CUT_SQ) return false;
        let ok = false;
        try { ok = typeof cam._guardMayCut === 'function' && !!cam._guardMayCut(sq); } catch (e) { ok = false; }
        _fgCutLast = { at: Math.round(t * 1000), sq: +sq.toFixed(2), cut: ok };
        if (!ok) return false;
        _fgSteps.length = 0;
        return true;
    }
    function guardCutState() { return _fgCutLast; }
    /* THE GUARD'S HAND-OFF: the frame a carried correction belongs to — the cinematic rig on one subject, aimed where
       the controller is headed (its target zoom / pitch / heading: a new move on the same body is another frame) */
    function _fgCarryKey(cam) {
        if (!cam || !cam._cineTps || cam._fpEye) return null;
        const s = cam._tpsSubject;
        const r = (v, k) => Number.isFinite(v) ? Math.round(v * k) : 'x';
        return (s ? r(s.x, 4) + ',' + r(s.y, 4) : 'tps') + '|' + r(cam._tz, 100) + '|' + r(cam._tt, 1) + '|' + r(cam._tyaw, 1);
    }
    /* Applies the carried correction to the bare frame (eye ex/ey/ez, gaze point lx/ly/lz); null = nothing carried */
    function _fgCarryApply(cam, ex, ey, ez, lx, ly, lz, nowS) {
        const C = _fgCarry;
        if (!C) { _fgCarryLast = null; return null; }
        const key = _fgCarryKey(cam);
        if (!C.fade && C.key != null && key === C.key) {
            /* the same rig on the same subject: the frame holds — the carried slide + dolly along the live gaze */
            let dx = lx - ex, dy = ly - ey, dz = lz - ez;
            const dl = Math.hypot(dx, dy, dz);
            if (!(dl > 1e-6)) return null;
            dx /= dl; dy /= dl; dz /= dl;
            const B = _fgBasis(dx, dy, dz, (cam.yaw || 0) * DEG2RAD);
            const ox = C.sx * B.rx + C.sy * B.ux - dx * C.D;
            const oy = C.sy * B.uy - dy * C.D;
            const oz = C.sx * B.rz + C.sy * B.uz - dz * C.D;
            const lox = C.sx * B.rx + C.sy * B.ux, loy = C.sy * B.uy, loz = C.sx * B.rz + C.sy * B.uz;
            C.last = [ox, oy, oz, lox, loy, loz];
            _fgCarryLast = { mode: 'hold', w: 1 };
            return [ex + ox, ey + oy, ez + oz, lx + lox, ly + loy, lz + loz];
        }
        /* the rig moved on (the glide home, the next unit's pan): the same world offset, eased out */
        if (!C.last) { _fgCarry = null; _fgCarryLast = null; return null; }
        if (!C.fade) C.fade = { t0: nowS };
        const u = Math.max(0, Math.min(1, (nowS - C.fade.t0) / GUARD_CARRY_FADE_S));
        const w = 1 - (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);
        if (w <= 0.001) { _fgCarry = null; _fgCarryLast = null; return null; }
        const o = C.last;
        _fgCarryLast = { mode: 'fade', w: w };
        return [ex + o[0] * w, ey + o[1] * w, ez + o[2] * w, lx + o[3] * w, ly + o[4] * w, lz + o[5] * w];
    }
    function guardCarryState() { return _fgCarryLast; }
    /* probe: what the guard did on the last frame */
    function frameGuardState() { return _frameGuardLast ? Object.assign({ big: _fgBigLast }, _frameGuardLast) : null; }

    /* ══ THE CLEAR ANGLE (2026-10-29) — see sync() ══
       mondo, after the 10-28 VS CPU playtest: "need to see target getting hit ... not sure how to make it pick the best
       angle or avoid stuff that covers the screen". The frame guard only ever SLIDES and DOLLIES a beat's frame, so a
       body that was in the frame but BEHIND something stayed hidden: Big Kick filmed over Bigfoot's own back with the
       kicked Swamp Monster inside his silhouette, Divine Smite put the flying Angel's wings over the Martian it hit, and
       Hell's walls and pillars stood between the lens and the hit. While a guarded spell shot is about a body (the caster
       through the cast, every hit body from the cut on), the lens may now turn round the beat's own pivot to the nearest
       angle that SEES that body: each candidate eye (the beat's own distance and pitch, the yaw swung by up to 180°) is
       sighted at the body's middle and its head, and every sight line walks the solid columns and the other units' drawn
       bodies every ¼ tile; a blocked line costs, a body just in front of the lens costs more, the eye inside a wall or a
       model costs most, and every degree off the director's yaw costs a little, so an open frame keeps its look exactly.
       The pick is made on the beat's TARGET pose, held for the beat (a new cut or a new move re-picks, a cut lands on it
       at once, a glide eases into it), and checked again every CA_RECHECK_MS while the bodies move (a knockback); it
       only changes then when the held angle is now blocked and another is clearly better, and it eases round the circle.
       Host and guest run it on the same relayed shot and the same rendered bodies (RULE #2). Kill switch:
       window.EW_NO_CLEAR_ANGLE = true. Probe: ThreeCamera.clearAngleState(). */
    const CA_CANDS = [0, 30, -30, 55, -55, 80, -80, 110, -110, 145, -145, 180];
    /* ══ THE CLEAR SHOT (2026-11-26) ══
       mondo: "still getting a lot of moments in battle when something is covering up the action or the units ... let the
       camera be aware of the units on the board and any objects or props or terrain or deployed objects that would block
       line of sight ... and always choose a [spot] that has a clear view". THE CLEAR ANGLE knew three blockers (the solid
       columns, a prop a square wide and 1.5 squares tall, the unit bodies), judged two points a body and could only turn.
       Measured in real VS CPU fights (Downtown, Fairy Forest, 70 spell shots): about one shot in ten had a body two
       thirds covered for a moment, by a room piece past the board's edge, a monument, a small prop or another body.
       Now: (1) THE BLOCKER BOXES (ThreeRenderer.shotBlockers): the real box of every piece that stands up in or round
       the board, any size: room props, trees (soft: the tree fade opens a crown), monuments, deployed objects, turrets;
       read when a pick is made, never every frame. (2) each body is sighted at three heights, and the path between the
       bodies (where the spell flies) at its middle. (3) the lens may also RISE: every heading is tried at the beat's
       own pitch and CS_TILTS steeper, a rise costing a little like a turn does, so an open frame keeps the director's
       shot exactly. (4) past the board's edge the room's own ground and props count on the sight line (they were
       skipped). The pitch is picked with the heading, at the cut, and held with it. What no spot clears still fades
       (three-renderer.js THE FADE RULES). Kill switch: window.EW_NO_CLEAR_SHOT = true (THE CLEAR ANGLE as it was). */
    const CS_TILTS = [0, -14, -28];     // degrees off the beat's own pitch (negative = the lens higher)
    const CS_MIN_TILT = 34;             // never steeper than this (0 = straight down)
    let _caDeltaT = 0, _caWantT = 0, _caCutWantT = 0;
    let _csBx = null, _csLast = null, _csHalfW = 1, _csHalfH = 0.6;
    function _clearShotOn() { return !(typeof window !== 'undefined' && window.EW_NO_CLEAR_SHOT); }
    /* the blocker boxes within reach of a pick round (px, pz): flat [x0, x1, y0, y1, z0, z1, soft] */
    function _csBoxes(px, pz, reach) {
        _csBx = null;
        if (!_clearShotOn() || typeof ThreeRenderer === 'undefined' || typeof ThreeRenderer.shotBlockers !== 'function') return;
        let B = null;
        try { B = ThreeRenderer.shotBlockers(); } catch (e) { B = null; }
        if (!B || !B.length) return;
        const out = [];
        for (let i = 0; i + 6 < B.length; i += 7) {
            if (B[i + 1] < px - reach || B[i] > px + reach || B[i + 5] < pz - reach || B[i + 4] > pz + reach) continue;
            out.push(B[i], B[i + 1], B[i + 2], B[i + 3], B[i + 4], B[i + 5], B[i + 6]);
        }
        _csBx = out.length ? out : null;
    }
    /* the sight line from the lens (ex, ey, ez) to a body point (tx, ty, tz) against the boxes: 0 clear, 1 a solid piece
       on it, CS_SOFT a tree. A piece the body stands in or under (a crown, an arch), and one that only meets the line
       within `keep` of the body (its own square), does not count. */
    const CS_SOFT = 0.12;   // a tree: its box is its whole crown and the tree fade opens it, so it only breaks a tie
    function _csLine(ex, ey, ez, tx, ty, tz, keep) {
        const B = _csBx;
        if (!B) return 0;
        const dx = tx - ex, dy = ty - ey, dz = tz - ez, horiz = Math.hypot(dx, dz);
        const pad = tileSize * 0.15;
        let worst = 0;
        for (let i = 0; i < B.length; i += 7) {
            const w = B[i + 6] ? CS_SOFT : 1;
            if (w <= worst) continue;
            if (tx > B[i] - pad && tx < B[i + 1] + pad && tz > B[i + 4] - pad && tz < B[i + 5] + pad) continue;   // the body stands in / under it
            let t0 = 0, t1 = 1, a, b;
            if (Math.abs(dx) < 1e-6) { if (ex < B[i] || ex > B[i + 1]) continue; }
            else { a = (B[i] - ex) / dx; b = (B[i + 1] - ex) / dx; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
            if (Math.abs(dz) < 1e-6) { if (ez < B[i + 4] || ez > B[i + 5]) continue; }
            else { a = (B[i + 4] - ez) / dz; b = (B[i + 5] - ez) / dz; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
            if (Math.abs(dy) < 1e-6) { if (ey < B[i + 2] || ey > B[i + 3]) continue; }
            else { a = (B[i + 2] - ey) / dy; b = (B[i + 3] - ey) / dy; if (a > b) { const q = a; a = b; b = q; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) continue; }
            if ((1 - t0) * horiz < keep) continue;   // only at the body's own square
            worst = w;
            if (worst >= 1) break;
        }
        return worst;
    }
    /* the lens itself inside a solid piece */
    function _csEyeIn(ex, ey, ez) {
        const B = _csBx;
        if (!B) return false;
        for (let i = 0; i < B.length; i += 7) {
            if (!B[i + 6] && ex > B[i] && ex < B[i + 1] && ey > B[i + 2] && ey < B[i + 3] && ez > B[i + 4] && ez < B[i + 5]) return true;
        }
        return false;
    }
    function clearShotState() { return _csLast; }
    const CA_RECHECK_MS = 400;
    const CA_EASE_S = 0.22;
    const CA_EASE_GRAMMAR_S = 0.55;   // THE SHOT GRAMMAR: a mid-beat turn (a body now blocked) is slow, never a whip
    const CA_MIDBEAT_MAX = 30;        // …and small: mid-beat the lens drifts at most this far off the cut's angle (a pull
                                      // that bunches the bodies up made it re-pick 160° round in the middle of the push-in)
    let _caSig = '', _caShot = null, _caDelta = 0, _caWant = 0, _caAt = 0, _caSnapAt = 0, _caCost = 0, _caLast = null, _caT = 0;
    let _caHold = null;   // THE STEADY CRANE: a finished shot's angle { key, from, t0 }
    let _caCutPend = false, _caCutWant = 0, _caCutFrame = -1, _caFrameNo = 0;
    /* the drawn-frame counter (a rAF tick ahead of the render loop): "same frame" = nothing drawn since the cut */
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
        const _caTick = () => { _caFrameNo++; window.requestAnimationFrame(_caTick); };
        window.requestAnimationFrame(_caTick);
    }   // THE SHOT GRAMMAR: a cut the clear angle has not picked for yet (see _clearAngle)
    function _caReset() { _caSig = ''; _caShot = null; _caDelta = 0; _caWant = 0; _caAt = 0; _caCost = 0; _caHold = null; _caDeltaT = 0; _caWantT = 0; _caCutWantT = 0; }
    /* the shot is over but its frame holds (the CPU's parked last beat, a press-turn hold): the lens keeps the angle it
       turned to (it used to swing back to the director's heading in one frame — a jump of up to 180° round the pivot),
       and eases back over GUARD_CARRY_FADE_S, with the guard's carried frame, once the rig moves on (the glide home) */
    function _caHoldStep(cam, nowS) {
        if (!_initialized) { _caReset(); return 0; }   // a cut (the clean return home) drops it with the frame
        const key = _fgCarryKey(cam);
        if (!_caHold) _caHold = { key: key, from: _caDelta, fromT: _caDeltaT, t0: null };
        if (_caHold.t0 == null && key !== _caHold.key) _caHold.t0 = nowS;
        if (_caHold.t0 != null) {
            const u = Math.max(0, Math.min(1, (nowS - _caHold.t0) / GUARD_CARRY_FADE_S));
            _caDelta = _caHold.from * (1 - _sbEase(u));
            _caDeltaT = (_caHold.fromT || 0) * (1 - _sbEase(u));
            if (u >= 1) _caReset();
        }
        return _caDelta;
    }
    /* how badly a lens at (ex, ey, ez), aimed at (lx, ly, lz), is kept from the subjects ([{ id, x, z, foot, top, r, w }]
       world px): each subject's drawn box on screen covered by a nearer body's box (bodies = every drawn unit, the same
       shape), and its two sight lines (middle, head) walked against the solid columns */
    function _caOccl(ex, ey, ez, lx, ly, lz, subs, bodies, clear, stopAt) {
        const ts = tileSize;
        let cost = 0;
        if (ey < _eyeFloorWorld(ex, ez) + clear) cost += 3;   // the eye inside a wall / a hill (THE LENS FOOTPRINT)
        if (ey < _bodyTopYWorld(ex, ez) + ts * 0.3) cost += 3;   // the eye inside a model
        const _cs = !!_csBx;
        if (_cs && _csEyeIn(ex, ey, ez)) cost += 3;   // THE CLEAR SHOT: the eye inside a prop
        let dx = lx - ex, dy = ly - ey, dz = lz - ez;
        const dl = Math.hypot(dx, dy, dz) || 1;
        dx /= dl; dy /= dl; dz /= dl;
        const B = _fgBasis(dx, dy, dz, 0);
        /* a body's box on the view plane (tan units): [x0, x1, y0, y1, depth] or null behind the lens */
        const box = (o) => {
            const vx = o.x - ex, vz = o.z - ez;
            const vyF = o.foot - ey, vyT = o.top - ey;
            const zc = vx * dx + ((vyF + vyT) / 2) * dy + vz * dz;
            if (zc < ts * 0.3) return null;
            const xc = (vx * B.rx + vz * B.rz) / zc, hw = o.r / zc;
            const yF = (vx * B.ux + vyF * B.uy + vz * B.uz) / zc, yT = (vx * B.ux + vyT * B.uy + vz * B.uz) / zc;
            return [xc - hw, xc + hw, Math.min(yF, yT), Math.max(yF, yT), zc];
        };
        const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
        for (let si = 0; si < subs.length; si++) {
            const s = subs[si];
            const S = box(s);
            if (!S) { if (!s.sec) cost += 2 * s.w; continue; }
            /* THE CLEAR SHOT, THE OTHER PARTY: it only counts while it stands in the frame */
            if (s.sec && (S[1] < -_csHalfW || S[0] > _csHalfW || S[3] < -_csHalfH || S[2] > _csHalfH)) continue;
            const area = Math.max(1e-6, (S[1] - S[0]) * (S[3] - S[2]));
            let cov = 0;
            for (let bi = 0; bi < bodies.length; bi++) {
                const o = bodies[bi];
                if (o.id === s.id) continue;
                const O = box(o);
                if (!O || O[4] >= S[4] - ts * 0.2) continue;   // only a body in front of the subject covers it
                const ix = Math.min(S[1], O[1]) - Math.max(S[0], O[0]), iy = Math.min(S[3], O[3]) - Math.max(S[2], O[2]);
                if (ix > 0 && iy > 0) cov += ix * iy / area;
            }
            cost += Math.min(1, cov) * 2 * s.w;
            for (let k = 0; k < 2; k++) {
                const py = s.foot + (s.top - s.foot) * (k ? 0.85 : 0.45);
                const hx = s.x - ex, hz = s.z - ez, horiz = Math.hypot(hx, hz);
                const n = Math.min(40, Math.max(4, Math.ceil(horiz / (ts / 4))));
                for (let i = 1; i < n; i++) {
                    const u = i / n;
                    if ((1 - u) * horiz < ts * 0.45) break;   // the body's own tile stands under it
                    const sx = ex + hx * u, sy = ey + (py - ey) * u, sz = ez + hz * u;
                    if (W > 0 && H > 0 && (sx < 0 || sz < 0 || sx >= W * ts || sz >= H * ts)) {
                        /* THE CLEAR SHOT: past the board's edge the room's own ground and its tall props stand on the line */
                        if (_clearShotOn() && Math.max(_tallTopWorld(sx, sz), _roomGroundOffWorld(sx, sz)) + ts * 0.15 > sy) { cost += 0.8 * s.w; break; }
                        continue;
                    }
                    if (_solidGroundYWorld(sx, sz, true) + ts * 0.15 > sy) { cost += 0.8 * s.w; break; }
                }
            }
            /* THE CLEAR SHOT: the body at three heights against the blocker boxes */
            if (_cs) {
                for (let k = 0; k < 3; k++) {
                    const hit = _csLine(ex, ey, ez, s.x, s.foot + (s.top - s.foot) * (k === 0 ? 0.25 : k === 1 ? 0.55 : 0.88), s.z, ts * 0.45);
                    if (hit) cost += hit * 0.45 * s.w;
                }
            }
            if (cost > stopAt) return cost;
        }
        /* THE CLEAR SHOT: the path between the bodies (where the spell flies), at its middle */
        if (_cs && subs.length > 1) {
            const a = subs[0];
            for (let si = 1; si < subs.length && si < 4; si++) {
                const b = subs[si];
                const hit = _csLine(ex, ey, ez, (a.x + b.x) / 2, ((a.foot + a.top) + (b.foot + b.top)) / 4, (a.z + b.z) / 2, ts * 0.2);
                if (hit) cost += hit * 0.3;
            }
        }
        return cost;
    }
    /* the yaw offset (radians) the lens takes this frame; pose = the beat's target pose */
    function _clearAngle(cam, P, nowS) {
        let subs = null, bodies = null;
        try { subs = (cam._frameGuard && typeof cam._frameGuard.subjects === 'function') ? cam._frameGuard.subjects() : null; } catch (e) { subs = null; }
        if (typeof window !== 'undefined' && window.EW_NO_CLEAR_ANGLE) { _caReset(); return 0; }
        /* the guard let go (its window ran out) while the shot still holds: the lens stays where it is — no snap back */
        if (!subs || !subs.length) {
            if (_caShot !== cam._cineShotId || _caHold) {
                if (_steadyCraneOn() && (_caHold || (_caDelta && cam._cineShotId == null))) {
                    /* the next shot opened before the held angle went home: it eases home now */
                    if (_caHold && cam._cineShotId != null && _caHold.t0 == null) _caHold.t0 = nowS;
                    return _caHoldStep(cam, nowS);
                }
                _caReset();
            }
            return _caDelta;
        }
        const ts = tileSize;
        /* only a beat ABOUT these bodies: its pivot near them (a bullet ride, a sky watch, a far god shot keep their own) */
        let cx = 0, cz = 0;
        for (const s of subs) { cx += s.x; cz += s.z; }
        cx /= subs.length; cz /= subs.length;
        let spread = 0;
        for (const s of subs) spread = Math.max(spread, Math.hypot(s.x - cx, s.z - cz));
        const about = Math.hypot(P.px - cx, P.pz - cz) <= Math.max(ts * 1.8, spread + ts * 1.2) && P.tilt >= 45 * DEG2RAD;
        const ids = subs.map(s => s.id).join(',');
        const sig = cam._cineShotId + '|' + ids + '|' + Math.round(P.yaw * 57.3) + '|' + Math.round(P.tilt * 57.3)
            + '|' + Math.round(P.px / ts * 4) + '|' + Math.round(P.pz / ts * 4) + '|' + Math.round(P.dist / ts * 4);
        const _sgC = !(typeof window !== 'undefined' && window.EW_NO_SHOT_GRAMMAR);
        /* THE SHOT GRAMMAR (2026-11-10): the angle is picked AT a cut and lands with it. A director's cut is consumed by
           the sync its own camera._apply() runs, often before the rig has armed the frame guard (no bodies yet): the cut
           stays pending and the first pick with bodies IN THE SAME FRAME (nothing drawn since the cut — battle.js
           re-syncs when the guard is armed right after a cut) is the cut's pick. A pick in a later frame is a mid-beat
           one: it used to land as a second cut a frame later (a flurry) or ease the lens round up to 135° just after the
           cut; now it may only drift slowly, CA_MIDBEAT_MAX at most from the cut's own angle, for a blocked view. */
        const sameFrame = _sgC && _caFrameNo === _caCutFrame;
        const cut = !_initialized || (_sgC && _caCutPend && sameFrame);
        _caCutPend = false;
        if (!_initialized) _caSnapAt = nowS;
        const newShot = _caShot !== cam._cineShotId;
        const resig = sig !== _caSig;
        /* a re-pick on the cut's heels (its bodies changed before anything was drawn) belongs to the cut too, but keeps the
           cut's own pick unless that is clearly worse; EW_NO_SHOT_GRAMMAR = the old 0.15 s window */
        const onHeels = !cut && resig && (_sgC ? sameFrame : nowS - _caSnapAt < 0.15);
        const atCut = cut || onHeels;
        const recheck = (nowS - _caAt) * 1000 >= CA_RECHECK_MS;
        if (resig || recheck || newShot) {
            _caAt = nowS;
            if (!about) {
                /* a beat about something else; mid-beat (a flung body) the held angle stays — under THE SHOT GRAMMAR a glide
                   off the subjects keeps it too (it only goes back to the director's own heading on a cut) */
                const _sgA = !(typeof window !== 'undefined' && window.EW_NO_SHOT_GRAMMAR);
                if (newShot || (_sgA ? atCut : resig)) { _caWant = 0; _caWantT = 0; if (_sgA) { _caCutWant = 0; _caCutWantT = 0; } }
            } else {
                const clear = ts * 0.45;
                const sinT = Math.sin(P.tilt), cosT = Math.cos(P.tilt);
                const _csOn = _clearShotOn();
                const eyeAt = (d, dt) => {
                    const yw = P.yaw + d;
                    if (!dt) return [P.px + P.dist * sinT * Math.sin(yw), P.py + P.dist * cosT, P.pz + P.dist * sinT * Math.cos(yw)];
                    const sT = Math.sin(P.tilt + dt), cT = Math.cos(P.tilt + dt);
                    return [P.px + P.dist * sT * Math.sin(yw), P.py + P.dist * cT, P.pz + P.dist * sT * Math.cos(yw)];
                };
                if (_csOn) _csBoxes(cx, cz, P.dist + spread + ts * 2); else _csBx = null;
                try { bodies = (typeof cam._frameGuard.bodies === 'function') ? cam._frameGuard.bodies() : null; } catch (e) { bodies = null; }
                if (!bodies) bodies = subs;
                /* THE CLEAR SHOT, THE OTHER PARTY: the beat is about one side (the caster through the cast, the hit bodies
                   from the cut on), and the lens was free to hide the other side behind it: Big Kick's target stood inside
                   Bigfoot's back for the whole cast, a caster behind the Bigfoot it had just hit. The other side of the
                   action (the shot's caster / its target) is sighted too, at a lower weight, while it is in the frame. */
                let subsAll = subs;
                if (_csOn && bodies !== subs) {
                    const cid = cam._cineShotUnitId, tid = cam._cineShotTarget ? cam._cineShotTarget.id : null;
                    for (let bi = 0; bi < bodies.length; bi++) {
                        const o = bodies[bi];
                        if (o.id == null || (o.id !== cid && o.id !== tid) || subs.some(q => q.id === o.id)) continue;
                        if (subsAll === subs) subsAll = subs.slice();
                        subsAll.push({ id: o.id, x: o.x, z: o.z, foot: o.foot, top: o.top, r: o.r, w: 0.6, sec: true });
                    }
                    const fovR = ((threeCamera && threeCamera.fov) || 45) * DEG2RAD;
                    _csHalfH = Math.tan(fovR / 2) * 0.92; _csHalfW = _csHalfH * ((threeCamera && threeCamera.aspect) || 1.6);
                }
                const costOf = (d, stopAt, dt) => {
                    const e = eyeAt(d, dt || 0);
                    return _caOccl(e[0], Math.max(e[1], P.floorY), e[2], P.px, P.py, P.pz, subsAll, bodies, clear, stopAt)
                        + Math.abs(d) / Math.PI * 1.2 + Math.abs(dt || 0) / Math.PI * 2.4;
                };
                /* THE SHOT GRAMMAR (2026-11-10, mondo: the camera "is spazzing out bc its trying to zoom in/out and spin/rotate/pan
                   at the same time"): the angle is picked AT a cut (or a new shot) and kept through the beat — a drift, a
                   push-in, a refit of the pivot or a new body in the hit used to re-pick from the director's own heading and
                   swing the lens up to 55° on its own a moment after the cut. Mid-beat it only turns for a clearly better
                   view of a body that is now blocked, and then slowly. EW_NO_SHOT_GRAMMAR = the old re-pick. */
                const _sg = !(typeof window !== 'undefined' && window.EW_NO_SHOT_GRAMMAR);
                const _fresh = (_sg ? (cut || (newShot && !onHeels)) : (newShot || resig));
                const held = _fresh ? 0 : _caWant;
                const heldT = (_fresh || !_csOn) ? 0 : _caWantT;
                const heldCost = costOf(held, Infinity, heldT);
                let best = held, bestT = heldT, bestCost = heldCost;
                if (heldCost > 0.05 + Math.abs(held) / Math.PI * 1.2 + Math.abs(heldT) / Math.PI * 2.4) {
                    /* THE CLEAR SHOT: every heading at the beat's own pitch, then steeper; the pitch only moves at a cut */
                    const tilts = (_csOn && (atCut || newShot)) ? CS_TILTS : [heldT / DEG2RAD];
                    for (let ti = 0; ti < tilts.length; ti++) {
                        const dt = tilts[ti] * DEG2RAD;
                        if (dt && P.tilt + dt < CS_MIN_TILT * DEG2RAD) continue;
                        for (const dd of CA_CANDS) {
                            const d = dd * DEG2RAD;
                            if (Math.abs(d - held) < 1e-3 && Math.abs(dt - heldT) < 1e-3) continue;
                            if (_sg && !atCut && Math.abs(d - (newShot ? 0 : _caCutWant)) > (CA_MIDBEAT_MAX + 1) * DEG2RAD) continue;
                            const c = costOf(d, bestCost, dt);
                            if (c < bestCost - 1e-3) { best = d; bestT = dt; bestCost = c; }
                        }
                    }
                }
                /* a recheck in the middle of a beat only turns a lens that is now blocked, and only for a clearly better one */
                if (_sg ? !atCut : (!newShot && !resig)) { if (!(bestCost < heldCost - 0.8)) { best = held; bestT = heldT; } }
                if (_sg && onHeels && !(bestCost < heldCost - 0.3)) { best = held; bestT = heldT; }   // the cut's own pick stays unless clearly worse
                _caWant = best; _caWantT = bestT;
                if (_sg && (atCut || newShot)) { _caCutWant = atCut ? best : 0; _caCutWantT = atCut ? bestT : 0; }   // mid-beat drift is bounded from the cut's own pick
                _csLast = { boxes: _csBx ? _csBx.length / 7 : 0, yaw: Math.round(best * 57.3), tilt: Math.round(bestT * 57.3), cost: +Math.min(bestCost, heldCost).toFixed(2), own: +costOf(0, Infinity, 0).toFixed(2), shot: cam._cineShotId };
                _csBx = null;
                _caCost = Math.min(bestCost, heldCost);
            }
            _caLast = { want: Math.round(_caWant * 57.3), cost: +_caCost.toFixed(2), about: about, n: subs.length, sig: resig, shot: newShot, id: cam._cineShotId, cut: cut, heels: onHeels, dt: Math.round((nowS - _caSnapAt) * 1000) };   // id: whose pick this is (battle.js THE CLEAN OPEN)
            _caSig = sig;
        }
        /* a cut (or a re-pick right on a cut's heels) lands on the angle; anything else eases (a shot opens on a glide
           from the board, so its first beat eases in from the director's own yaw) */
        if (newShot && !cut && !_caHold) { _caDelta = 0; _caDeltaT = 0; }   // (a held angle eases on into the next shot's)
        _caHold = null;
        if (_sgC ? atCut : (cut || (resig && nowS - _caSnapAt < 0.15))) {
            if (_sgC && _initialized && (Math.abs(_caWant - _caDelta) > 0.005 || Math.abs(_caWantT - _caDeltaT) > 0.005)) _initialized = false;   // lands as part of the cut (not drawn yet)
            _caDelta = _caWant; _caDeltaT = _caWantT;
        } else if (_caDelta !== _caWant || _caDeltaT !== _caWantT) {
            const dtS = _caT > 0 ? Math.min(_stepCap(), Math.max(0.001, nowS - _caT)) : 0.016;
            const _ease = (typeof window !== 'undefined' && window.EW_NO_SHOT_GRAMMAR) ? CA_EASE_S : CA_EASE_GRAMMAR_S;
            _caDelta += (_caWant - _caDelta) * (1 - Math.exp(-dtS / _ease));
            if (Math.abs(_caWant - _caDelta) < 0.002) _caDelta = _caWant;
            _caDeltaT += (_caWantT - _caDeltaT) * (1 - Math.exp(-dtS / _ease));
            if (Math.abs(_caWantT - _caDeltaT) < 0.002) _caDeltaT = _caWantT;
        }
        _caT = nowS;
        _caShot = cam._cineShotId;
        return _caDelta;
    }
    function clearAngleState() {
        /* THE SHOT SOLVER holds the frame: its turn off the rig's own heading, told the way the clear angle's was (battle.js
           THE CLEAN RETURN / THE CLEAN OPEN measure the drawn heading with it) */
        if (_ss && _ss.cam && _ssMode !== 'off' && _ssMode !== 'fade') {
            const yd = _ss.yaw / DEG2RAD, c = _ss.cam;
            return { solver: true, id: _ss.seq, about: true, cut: true, n: _ss.ids ? _ss.ids.length : 0, cost: _ssLast && _ssLast.cost != null ? _ssLast.cost : 0,
                delta: Math.round(_ssNormDeg(yd - (c.yaw || 0))), want: Math.round(_ssNormDeg(yd - (Number.isFinite(c._tyaw) ? c._tyaw : (c.yaw || 0)))),
                tilt: Math.round(_ss.tilt / DEG2RAD - (c.tilt || 0)) };
        }
        return _caLast ? Object.assign({ delta: Math.round(_caDelta * 57.3), tilt: Math.round(_caDeltaT * 57.3) }, _caLast) : null;
    }

    /* ══ THE SHOT SOLVER (2026-12-05) ══
       mondo: "Some of these the action is not well framed at all. Really gotta fix the shitty camera angles and cuts and
       framing. How can we ensure the best view of the spell no matter who it hits or how many people or what is on the
       board? Like the camera needs to avoid things that would block the view of the action, but that is going to change
       game to game and round to round". Until now a spell shot was a director's pose (a heading, a pitch, a boom round a
       tile) corrected by four layers stacked on each other: THE CLEAR ANGLE turned it, the crane lifted it, THE FRAME
       GUARD slid it and backed it off, THE BIG READ pushed it in again. Each fixed one complaint and none of them COMPOSED
       the frame: a body ended at the frame's edge, small, behind a prop, or the lens crossed the action's line between two
       beats. Now, at every cut of a spell shot (and when the bodies the frame is about change), the lens is SOLVED:
       · battle.js (the frame guard's shot()) says what the frame is about right now: the bodies it MUST show (the caster
         through the cast, the hit bodies from the hit on; the first is the one it is about), the other party, where a
         flung body lands, every drawn body, the caster -> target line.
       · SS_YAW_STEP round the action x SS_TILTS pitches (144 poses) are tried, counted from the director's own heading
         and pitch. For each one the bodies are FITTED: the lens stands where every body it must show is inside the
         letterbox with head room for its number, the one it is about as tall as the beat asked (never under a floor: a
         lone victim 34 % of the screen, two bodies 27 %, …), the group in the middle. A body so far off that the group
         would read too small (_ssLoDrop) is left where it falls; the other party, and a body a splash reached that the
         shot was not armed with (extra), come in one by one, nearest first, while the frame keeps its size.
       · each pose is scored on the LIVE board: real sight lines from the lens to five points of each body against the
         ground and the walls (the height field, off the board the room's own ground and towers), the props and deployed
         things (THE CLEAR SHOT's boxes) and every other drawn body; then how far it is from the director's angle, a body
         smaller than asked, a body left out, crossing the caster -> target line the cast's first shot stood on, and a cut
         that would land on nearly the frame it leaves (a jump cut). The best one is the shot. A body still hidden from
         every pose walked (it stands in a pit, behind a wall) gets the rest of the poses, then the lens from higher up.
       · then the shot HOLDS: the lens and its gaze are fixed in the world. A director's drift, orbit or re-angle in the
         middle of a beat does nothing; its push-in is a short dolly along the gaze; a body that leaves the frame (a
         knock back past its forecast, a dash) is followed on the same angle (a slide, never a turn); bodies that change
         with no cut keep the frame when it already shows them, else the frame is solved again and lands as a cut where the
         shot grammar allows one (camera._guardMayCut). Bodies that come in within 0.18 s of a cut set that same cut's
         frame again (the number pops a few frames after the cut: settle); under half a second from a cut the frame waits
         for the half second; with the shot's end too near for a cut the held angle slides.
       · after the shot the frame carries on until the rig moves (the glide home eases out of it; a cut home drops it).
         A number that pops on a body in that time (a self-cast's wave that lands as the shot ends) brings that body, and
         every body hurt since the shot was armed, into the frame (shotSolverLate).
       What still stands in the way of a body fades (three-renderer.js reads shotSolverSubjects()). The solver replaces THE
       CLEAR ANGLE, the sight-line crane, THE FRAME GUARD's slide and THE BIG READ while it holds a frame; a frame about
       nothing it knows (a sky watch past the horizon, no guard) keeps the old path. Camera only, each viewer's own: host and
       guest solve their own lens on the same relayed shot (RULE #2; nothing new is relayed).
       Kill switch: window.EW_NO_SHOT_SOLVER = true (the camera as it was). Probe: ThreeCamera.shotSolverState().
       The check that scores it: playtest_shots.js (docs/notes/spells-vfx.md "THE SHOT SOLVER"). */
    const SS_YAW_STEP = 15;                        // degrees between the headings tried
    const SS_TILTS = [0, -5, -10, -18, -28, 8];    // degrees off the beat's own pitch (negative = the lens higher)
    const SS_TILTS_LOW = [0, -5, -10, 8, 16, 26], SS_TILTS_HIGH = [0, -5, -10, -18, -28, -38];
    const SS_TILT_MIN = 36, SS_TILT_MAX = 87;      // the lens's pitch (0 = straight down, 90 = level)
    const SS_TILTS_UP = [-40, -52];                // …a body still hidden from all of those: the lens higher yet
    const SS_RAY_MORE = 60;                        // …and how many more poses' sight lines that walks
    const SS_RAY_TOP = 28;                         // sight lines are walked for the best N poses by the cheap terms
    /* the windows a point must sit in, as shares of the half screen: [left, right, bottom, top] */
    const SS_W_HIT = [-0.80, 0.80, -0.68, 0.54];   // a hit body, shins to the top of its HP bar (the number rises over it)
    const SS_W_CAST = [-0.80, 0.80, -0.76, 0.66];  // the caster, waist to crown (a close-up crops the legs on purpose)
    const SS_W_HIT_P = [-0.52, 0.52, -0.68, 0.54], SS_W_CAST_P = [-0.52, 0.52, -0.80, 0.84];   // …the body the frame is about: the middle band
    const SS_W_PT = [-0.86, 0.86, -0.72, 0.62];    // a landing
    const SS_W_PIV = [-0.86, 0.86, -0.66, 0.66];   // the point a frame about no body looks at
    const SS_OUT = 1.16;                           // the held frame's outer window: a body past it is followed
    const SS_EASE_S = 0.4, SS_CARRY_FADE_S = 0.6, SS_FOLLOW_S = 0.22, SS_FOLLOW_FAST_S = 0.09;
    const SS_CRANE_TILES = 0.7;  // the follow's crane: the highest it lifts the lens over a rise on its way (more: it waits, then cuts)
    const SS_ONLINE_DEG = 28;    // a lens within this of the line through two bodies of the frame pays for it
    const SS_NEAR_TILES = 3.2;   // THE NEAR TARGET: how far off a cast's target still makes the wind-up a pair frame
    /* THE SPREAD (2026-12-27, mondo's playtest list: Vehicular Manslaughter's camera "looks straight down the attack path, stacking
       three enemies", Entangling Roots "compressed into a narrow vertical column", "Bigfoot dominates the foreground despite being
       uninvolved"). THE LINE test above only asks about the body the frame is about; a hit on several bodies is read off EVERY
       pair of them: two hit bodies in one column of the screen (their numbers rise into each other) cost SS_SPREAD_K, less when
       one stands clear above the other. And a body that is no part of the cast costs more when it stands nearer the lens than
       the one the frame is about, or taller. Any spell, any board. Kill switch: window.EW_NO_SHOT_SPREAD = true. */
    const SS_SPREAD_K = 7, SS_SPREAD_MIN_W = 0.26, SS_FRONT_K = 2.5;
    const _ssSpX = new Float64Array(12), _ssSpW = new Float64Array(12), _ssSpY = new Float64Array(12), _ssSpH = new Float64Array(12);
    function _shotSpreadOn() { return !(typeof window !== 'undefined' && window.EW_NO_SHOT_SPREAD); }
    /* how much the hit bodies of pose o share columns of the screen: 0 = every one stands in its own, 1 = one pile */
    function _ssStack(o, S, tv, th) {
        let n = 0;
        for (let i = 0; i < o.hardN + o.softN && n < 12; i++) {
            const b = i < o.hardN ? S.hard[i] : S.soft[i - o.hardN];
            if (b.role !== 'h') continue;
            const vx = b.x - o.ex, vz = b.z - o.ez, vy = (b.foot + b.top) / 2 - o.ey;
            const zc = vx * o.dx + vy * o.dy + vz * o.dz;
            if (zc < tileSize * 0.15) continue;
            _ssSpX[n] = (vx * o.rx + vz * o.rz) / zc / th; _ssSpW[n] = b.r / zc / th;
            _ssSpY[n] = (vx * o.ux + vy * o.uy + vz * o.uz) / zc / tv; _ssSpH[n] = (b.top - b.foot) * Math.max(o.uy, 0.3) / zc / tv;
            n++;
        }
        if (n < 2) return 0;
        let sum = 0, worst = 0;
        for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
            const need = Math.max(SS_SPREAD_MIN_W, _ssSpW[i] + _ssSpW[j]);   // (a number is about SS_SPREAD_MIN_W wide)
            const ox = Math.max(0, 1 - Math.abs(_ssSpX[i] - _ssSpX[j]) / need);
            if (ox <= 0) continue;
            const oy = Math.max(0, 1 - Math.abs(_ssSpY[i] - _ssSpY[j]) / (Math.max(_ssSpH[i], _ssSpH[j]) + 0.2));   // (+ the number's own height)
            const v = ox * (0.45 + 0.55 * oy);
            sum += v; if (v > worst) worst = v;
        }
        return 0.5 * worst + 0.5 * sum / (n * (n - 1) / 2);
    }
    const SS_N = 160;
    const _ssA = new Float64Array(SS_N), _ssB = new Float64Array(SS_N), _ssC = new Float64Array(SS_N);
    const _ssX0 = new Float64Array(SS_N), _ssX1 = new Float64Array(SS_N), _ssY0 = new Float64Array(SS_N), _ssY1 = new Float64Array(SS_N);
    const _ssSl = [0, 0];
    let _ss = null;          // the held frame
    let _ssLast = null;      // probe: the last solve
    let _ssSideMem = null;   // the side of the caster -> target line this cast is shot from { c, side, at }
    let _ssMode = 'off';
    let _ssOff = null;   // why the solver last stood down (shotSolverState().off, a probe's readout)
    const _ssStats = { solves: 0, cuts: 0, eases: 0, slides: 0, ms: 0, maxMs: 0, rayed: 0 };
    function _shotSolverOn() { return !(typeof window !== 'undefined' && window.EW_NO_SHOT_SOLVER); }
    const _ssNormDeg = (a) => ((a % 360) + 540) % 360 - 180;
    const _ssClampTilt = (t) => Math.max(SS_TILT_MIN * DEG2RAD, Math.min(SS_TILT_MAX * DEG2RAD, t));
    /* the smallest a lone body may stand (its whole height as a share of the screen's), and the tallest */
    function _ssLo(n, role) { return n <= 1 ? (role === 'c' ? 0.44 : 0.34) : n === 2 ? 0.27 : n === 3 ? 0.21 : 0.17; }
    /* …and the size under which one more body is left out of the fit (a group reads smaller than a pair; counted with the
       body upright on the screen, so a steep beat does not throw bodies out) */
    function _ssLoDrop(n) { return n <= 2 ? 0.20 : n === 3 ? 0.14 : 0.10; }
    function _ssHi(n, role) { return n <= 1 ? (role === 'c' ? 0.88 : 0.46) : n === 2 ? 0.44 : n === 3 ? 0.40 : 0.36; }
    function _ssBrief(cam) {
        const g = cam._frameGuard;
        if (!g || typeof g.shot !== 'function') return null;
        let b = null;
        try { b = g.shot(); } catch (e) { b = null; }
        return (b && b.cine) ? b : null;
    }
    /* what the frame is about: the bodies it must show (hard, the first = the one it is about), the other party when the
       beat's own frame holds it (soft), the point it looks at when it is about no body */
    function _ssSubjects(B, P, tv, th) {
        const ts = tileSize;
        let must = B.must || [], also = B.also || [];
        const pts = [];
        const nearP = (b) => Math.hypot(b.x - P.px, b.z - P.pz);
        /* (a square the cast was aimed at, no body on it: it stands in for one, a square wide and nearly one tall) */
        for (let i = 0; i < must.length + also.length; i++) { const b = i < must.length ? must[i] : also[i - must.length]; if (b.sq && b.foot == null) { b.foot = _groundYWorld(b.x, b.z); b.top = b.foot + ts * 0.9; } }
        let own = false;
        if (B.phase === 'cast' || !must.length) {
            /* the beat looks somewhere else (the target before the hit, the flight, a sky piece, the victim a ghost comes up
               behind): its own subject is the frame's. That is the body it points at when that is not the caster and the
               caster stands over a square off; with no body there and the caster far off, the point itself */
            let dC = Infinity, rC = 0;
            for (let i = 0; i < must.length; i++) { const d = nearP(must[i]); if (d < dC) { dC = d; rC = must[i].r; } }
            let best = null, bd = ts * 1.3;
            const all = must.concat(also);
            for (let i = 0; i < all.length; i++) { const d = nearP(all[i]); if (d < bd) { bd = d; best = all[i]; } }
            if (!must.length || (best && must.indexOf(best) < 0 && dC > ts * 1.2) || (!best && dC > ts * 2.5 + rC)) {
                own = true;
                also = all.filter(q => q !== best);
                must = best ? [best] : [];
                if (!best) pts.push([P.lx, P.ly, P.lz]);
            }
        }
        const prim = must[0] || null;
        /* the beat's own frame: which of the other party stands in it, how tall it shows the body the frame is about */
        const sT = Math.sin(P.tilt), cT = Math.cos(P.tilt);
        const d0x = -sT * Math.sin(P.yaw), d0y = -cT, d0z = -sT * Math.cos(P.yaw);
        const B0 = _fgBasis(d0x, d0y, d0z, P.yaw);
        const e0x = P.px - d0x * P.dist, e0y = P.py - d0y * P.dist, e0z = P.pz - d0z * P.dist;
        const prj = (b, k) => {
            const vx = b.x - e0x, vy = (b.foot + b.top) / 2 - e0y, vz = b.z - e0z;
            const z = vx * d0x + vy * d0y + vz * d0z;
            if (z < ts * 0.3) return 0;
            const x = (vx * B0.rx + vz * B0.rz) / z, y = (vx * B0.ux + vy * B0.uy + vz * B0.uz) / z;
            return (Math.abs(x) < th * k && Math.abs(y) < tv * k) ? z : 0;
        };
        /* …the soft bodies: a body a splash reached (extra) wherever it stands, the other party when the beat's frame holds
           it; nearest the body the frame is about first */
        let soft = [];
        for (let i = 0; i < also.length; i++) if (also[i].extra || prj(also[i], 0.8)) soft.push(also[i]);
        if (prim && soft.length > 1) soft.sort((a, b) => Math.hypot(a.x - prim.x, a.z - prim.z) - Math.hypot(b.x - prim.x, b.z - prim.z));
        if (soft.length > 4) soft = soft.slice(0, 4);
        /* the hard bodies, nearest the one the frame is about first (the farthest is the first left out) */
        let hard = must;
        if (prim && must.length > 2) hard = [prim].concat(must.slice(1).sort((a, b) => Math.hypot(a.x - prim.x, a.z - prim.z) - Math.hypot(b.x - prim.x, b.z - prim.z)));
        if (hard.length > 6) hard = hard.slice(0, 6);
        /* THE NEAR TARGET: a cast at a body within SS_NEAR_TILES (a blow, a grab, a short charge, a step behind it) whose
           beat's own frame holds both: the pair is the frame from the wind-up on. The blow often lands before the
           director's hit beat (the lens was still on the caster alone), and the cut to the hit is one cut less */
        if (B.phase === 'cast' && !own && prim && prim.role === 'c' && hard.length === 1) {
            const hk = (_ss && typeof _ss.key === 'string') ? _ss.key : '';
            let nb = null, nd = Infinity;
            for (let i = 0; i < soft.length; i++) {
                const b = soft[i];
                if (b.extra || b.role !== 'h') continue;
                const d = Math.hypot(b.x - prim.x, b.z - prim.z);
                /* (a charge closes on its target: the pair once framed stays the frame, and a target a little past reach
                   does not come in halfway through the run) */
                if (d < nd && d < ts * (hk === '|' + prim.id + '|' + b.id ? 6 : SS_NEAR_TILES)) { nd = d; nb = b; }
            }
            if (nb) { hard = [prim, nb]; soft = soft.filter(b => b !== nb); }
        }
        const S = { hard: hard, soft: soft, pts: pts, prim: prim, own: own, dist: P.dist, casterId: B.casterId, line: null, spread: 0, phase: B.phase };
        S.armed = B.armed || 0;
        S.softK = B.pair ? 1.45 : 1.25;   // how much size the other party may cost (the two-actor reverse cut asked for both)
        S.primId = prim ? prim.id : null;
        S.role = prim ? prim.role : null;
        S.org = prim ? [prim.x, (prim.foot + prim.top) / 2, prim.z] : [P.lx, P.ly, P.lz];
        S.ext = prim ? Math.max(prim.top - prim.foot, prim.r * 1.6) : 0;
        S.extStd = Math.max(S.ext, ts * _camBodyK());   // a standard body: what a group's floor is counted in
        let mf = prim ? prim.foot : _groundYWorld(P.lx, P.lz);
        for (let i = 0; i < hard.length; i++) { if (hard[i].foot < mf) mf = hard[i].foot; S.spread = Math.max(S.spread, Math.hypot(hard[i].x - S.org[0], hard[i].z - S.org[2])); }
        S.minFoot = mf;
        S.head = ts * 0.35 * _camBodyK();   // the HP bar's ride over the crown
        let lo = _ssLo(hard.length, S.role), hi = _ssHi(hard.length, S.role);
        let want = lo + (hi - lo) * 0.35;
        S.loDrop = 0;
        if (prim) {
            const z = prj(prim, 1.15);
            const raw = z ? S.ext * Math.max(B0.uy, 0.45) / (2 * tv * z) : 0;
            if (z) want = Math.max(lo, Math.min(hi, raw));
            /* THE WIDE CAST: the beat stood far back from the caster on purpose (a party buff, a link to an ally, a spell
               over the whole board). The bodies its frame held are the frame's own, fitted as close as holds them all;
               with none, the frame keeps the beat's width (never under a tenth of the screen for the caster) */
            if (z && B.phase === 'cast' && !own && raw < lo * 0.5) {
                const held = soft.filter(b => !b.extra).slice(0, 3);
                if (held.length) {
                    hard = hard.concat(held); S.hard = hard;
                    soft = soft.filter(b => held.indexOf(b) < 0); S.soft = soft;
                    for (let i = 0; i < hard.length; i++) { if (hard[i].foot < S.minFoot) S.minFoot = hard[i].foot; S.spread = Math.max(S.spread, Math.hypot(hard[i].x - S.org[0], hard[i].z - S.org[2])); }
                    lo = _ssLo(hard.length, S.role); hi = _ssHi(hard.length, S.role);
                    want = lo; S.loDrop = Math.max(0.05, raw * 1.2); S.wide = 2;
                } else { want = Math.max(0.10, raw); S.wide = 1; }
            }
        }
        S.lo = lo; S.hi = hi;
        S.want = want;
        let key = (own ? 'o' : '') + (prim ? '' : 'p');
        for (let i = 0; i < hard.length; i++) key += '|' + hard[i].id;
        for (let i = 0; i < soft.length; i++) if (soft[i].extra) key += '|+' + soft[i].id;
        S.key = key;
        if (B.line && B.line.len > ts * 0.6) S.line = B.line;
        return S;
    }
    /* the nearest the lens may stand along the gaze for every listed point to sit in its window (the points are in the
       gaze's own axes: A right, B up, C ahead of the origin; a window edge is linear in the depth, so each pair of points
       gives one bound) */
    function _ssFitD(n, zNear) {
        let D = -Infinity;
        for (let i = 0; i < n; i++) {
            const d0 = zNear - _ssC[i];
            if (d0 > D) D = d0;
            const li = _ssX0[i] * _ssC[i] - _ssA[i], mi = _ssY0[i] * _ssC[i] - _ssB[i];
            for (let j = 0; j < n; j++) {
                const dx = (li - _ssX1[j] * _ssC[j] + _ssA[j]) / (_ssX1[j] - _ssX0[i]);
                if (dx > D) D = dx;
                const dy = (mi - _ssY1[j] * _ssC[j] + _ssB[j]) / (_ssY1[j] - _ssY0[i]);
                if (dy > D) D = dy;
            }
        }
        return D;
    }
    /* …and at depth D the slide that puts the group in the middle of what the windows leave */
    function _ssSlide(n, D, out) {
        let lo = -Infinity, hi = Infinity, lo2 = -Infinity, hi2 = Infinity;
        for (let i = 0; i < n; i++) {
            const z = _ssC[i] + D;
            const a = _ssX0[i] * z - _ssA[i], b = _ssX1[i] * z - _ssA[i];
            if (a > lo) lo = a;
            if (b < hi) hi = b;
            const c = _ssY0[i] * z - _ssB[i], d = _ssY1[i] * z - _ssB[i];
            if (c > lo2) lo2 = c;
            if (d < hi2) hi2 = d;
        }
        out[0] = n ? (lo + hi) / 2 : 0; out[1] = n ? (lo2 + hi2) / 2 : 0;
    }
    /* the pose for one heading + pitch: where the lens stands so the frame holds its subjects. minD = never nearer (the
       follow keeps its size). Writes o: { ex, ey, ez, dx, dy, dz, rx, rz, D, Dwant, hardN, drop, softOut, kMin, yaw, tilt } */
    function _ssPose(yaw, tilt, S, tv, th, o, minD) {
        const ts = tileSize;
        const sT = Math.sin(tilt), cT = Math.cos(tilt);
        const dx = -sT * Math.sin(yaw), dy = -cT, dz = -sT * Math.cos(yaw);
        const B = _fgBasis(dx, dy, dz, yaw);
        const O = S.org;
        let n = 0;
        const addPt = (x, y, z, W) => {
            if (n >= SS_N) return;
            const vx = x - O[0], vy = y - O[1], vz = z - O[2];
            _ssA[n] = vx * B.rx + vz * B.rz; _ssB[n] = vx * B.ux + vy * B.uy + vz * B.uz; _ssC[n] = vx * dx + vy * dy + vz * dz;
            _ssX0[n] = W[0] * th; _ssX1[n] = W[1] * th; _ssY0[n] = W[2] * tv; _ssY1[n] = W[3] * tv;
            n++;
        };
        const addBody = (b) => {
            const h = b.top - b.foot, cst = b.role === 'c';
            /* THE CENTRED CASTER (mondo 12-05: "the caster is too low on the screen and there is empty unutilized space above
               them"): the caster the frame is about is fitted whole, feet to just over the crown, in a window centred on the
               screen, so it stands in the middle. Before, only waist to crown was fitted and the legs hung low */
            const whole = cst && b === S.prim;
            const lo = b.foot + h * (whole ? 0.02 : cst ? 0.42 : 0.08), hi = whole ? b.foot + h * 1.08 : cst ? b.foot + h * 1.12 : b.top + S.head;
            const R = b.r * (cst ? 0.6 : 0.85), W = b === S.prim ? (cst ? SS_W_CAST_P : SS_W_HIT_P) : (cst ? SS_W_CAST : SS_W_HIT);
            const ox = B.rx * R, oz = B.rz * R;
            addPt(b.x - ox, lo, b.z - oz, W); addPt(b.x + ox, lo, b.z + oz, W);
            addPt(b.x - ox, hi, b.z - oz, W); addPt(b.x + ox, hi, b.z + oz, W);
            if (b.land) { addPt(b.land[0], b.land[1], b.land[2], SS_W_PT); addPt(b.land[0], b.land[3], b.land[2], SS_W_PT); }
        };
        const zNear = ts * 0.55;
        const uy = Math.max(B.uy, 0.45);
        const Dfor = (frac) => S.ext * uy / (2 * tv * frac);   // the depth at which the body the frame is about stands `frac` of the screen tall
        let hardN = S.hard.length, Dfit, drop = 0;
        for (;;) {
            n = 0;
            for (let i = 0; i < hardN; i++) addBody(S.hard[i]);
            for (let i = 0; i < S.pts.length; i++) addPt(S.pts[i][0], S.pts[i][1], S.pts[i][2], SS_W_PIV);
            Dfit = n ? _ssFitD(n, zNear) : zNear;
            const lim = S.prim ? S.extStd / (2 * tv * (S.loDrop > 0 ? Math.min(S.loDrop, _ssLoDrop(hardN)) : _ssLoDrop(hardN))) : 0;
            if (!drop) { o.Dfit0 = Dfit; o.lim0 = lim; }
            /* too many bodies to read at once: the farthest one sits where it falls */
            if (S.prim && hardN > 1 && Dfit > lim) { hardN--; drop++; continue; }
            break;
        }
        const Dwant = S.prim ? Dfor(S.want) : S.dist;
        let D = Math.max(Dfit, Dwant, minD || 0), softOut = 0, softN = 0;
        /* the other party / the bodies a splash reached, nearest first: each stays in while the frame keeps its size */
        for (let i = 0; i < S.soft.length; i++) {
            const n0 = n;
            addBody(S.soft[i]);
            const Ds = _ssFitD(n, zNear);
            if (Ds <= Math.max(Dwant * S.softK, Dfit)) { D = Math.max(D, Ds); softN++; }
            else { n = n0; softOut = S.soft.length - i; break; }
        }
        _ssSlide(n, D, _ssSl);
        const sx = _ssSl[0], sy = _ssSl[1];
        o.ex = O[0] - B.rx * sx - B.ux * sy - dx * D;
        o.ey = O[1] - B.uy * sy - dy * D;
        o.ez = O[2] - B.rz * sx - B.uz * sy - dz * D;
        o.dx = dx; o.dy = dy; o.dz = dz; o.rx = B.rx; o.rz = B.rz; o.ux = B.ux; o.uy = B.uy; o.uz = B.uz;
        o.D = D; o.Dwant = Dwant; o.hardN = hardN; o.drop = drop; o.softOut = softOut; o.softN = softN;
        o.kMin = D > 1 ? Math.max(Dfit, zNear, S.prim ? Dfor(S.hi) : 0) / D : 1;
        /* a body in the fit that stands nearer the lens than the one the frame is about: how tall it reads (a thrower right
           at the lens with its victims far behind it filled the screen), and how far the push-in may go before it grows */
        let loom = 0, zmin = D;
        if (S.prim) {
            const tall = (b) => { const zc = Math.max(zNear * 0.5, (b.x - O[0]) * dx + ((b.foot + b.top) / 2 - O[1]) * dy + (b.z - O[2]) * dz + D); if (zc < zmin) zmin = zc; return (b.top - b.foot) * uy / (2 * tv * zc); };
            for (let i = 1; i < hardN; i++) loom = Math.max(loom, tall(S.hard[i]));
            for (let i = 0; i < softN; i++) loom = Math.max(loom, tall(S.soft[i]));
            if (D > 1) o.kMin = Math.max(o.kMin, 1 - 0.15 * zmin / D);
        }
        o.loom = loom; o.size = S.prim ? S.ext * uy / (2 * tv * D) : 0;
        o.yaw = yaw; o.tilt = tilt;
        return o;
    }
    /* what stands on the line from the lens to a body point: 0 clear, 1 the ground / a wall / a prop, 0.7 another body,
       0.35 a tree (its crown opens: the tree fade) */
    function _ssRay(ex, ey, ez, px, py, pz, selfId, bodies) {
        const ts = tileSize;
        const dx = px - ex, dy = py - ey, dz = pz - ez, l2 = dx * dx + dz * dz, horiz = Math.sqrt(l2);
        let worst = 0;
        if (bodies && l2 > 1) {
            for (let i = 0; i < bodies.length; i++) {
                const b = bodies[i];
                if (b.id === selfId) continue;
                const t = ((b.x - ex) * dx + (b.z - ez) * dz) / l2;
                if (t <= 0.03 || t >= 0.96) continue;
                const qx = ex + dx * t - b.x, qz = ez + dz * t - b.z, rr = b.r * 0.8;
                if (qx * qx + qz * qz > rr * rr) continue;
                const y = ey + dy * t, h = b.top - b.foot;
                if (y > b.foot + h * 0.04 && y < b.top - h * 0.04) { worst = 0.7; break; }
            }
        }
        if (_csBx) {
            const h = _csLine(ex, ey, ez, px, py, pz, ts * 0.45);
            if (h >= 1) return 1;
            if (h > 0 && worst < 0.35) worst = 0.35;
        }
        const n = Math.min(48, Math.max(4, Math.ceil(horiz / (ts / 3))));
        const W = (typeof bw === 'function') ? bw() : 0, H = (typeof bh === 'function') ? bh() : 0;
        for (let i = 1; i < n; i++) {
            const u = i / n;
            if ((1 - u) * horiz < ts * 0.5) break;   // the body's own square stands under it
            const sx = ex + dx * u, sy = ey + dy * u, sz = ez + dz * u;
            const g = (W > 0 && H > 0 && (sx < 0 || sz < 0 || sx >= W * ts || sz >= H * ts))
                ? Math.max(_tallTopWorld(sx, sz), _roomGroundOffWorld(sx, sz)) : _solidGroundYWorld(sx, sz, true);
            if (g + ts * 0.1 > sy) return 1;
        }
        return worst;
    }
    /* how much of a body the lens does NOT see (0..1): five sight lines */
    const _SS_VP_HIT = [0, 0.2, 0, 0.5, 0, 0.85, -0.55, 0.5, 0.55, 0.5], _SS_VP_CAST = [0, 0.5, 0, 0.7, 0, 0.9, -0.4, 0.7, 0.4, 0.7];
    function _ssVis(ex, ey, ez, rx, rz, b, bodies) {
        const V = b.role === 'c' ? _SS_VP_CAST : _SS_VP_HIT, h = b.top - b.foot;
        let s = 0;
        for (let k = 0; k < 10; k += 2) s += _ssRay(ex, ey, ez, b.x + rx * b.r * V[k], b.foot + h * V[k + 1], b.z + rz * b.r * V[k], b.id, bodies);
        return s / 5;
    }
    /* the best pose for these subjects, or null (no spot the lens may stand on: the beat's own frame stays) */
    function _ssSolve(P, S, bodies, held, atCut, tv, th, nowS) {
        const t0 = performance.now(), ts = tileSize;
        /* the heading and pitch the poses are counted from: the beat's own at a cut, the held frame's in the middle of one */
        const mid = !atCut && !!held;
        const yaw0 = mid ? held.yaw : P.yaw, tilt0 = _ssClampTilt(mid ? held.tilt : P.tilt);
        _csBoxes(S.org[0], S.org[2], Math.max(P.dist, ts * 4) + S.spread + ts * 4);
        const minEye = S.minFoot + ts * CINE_MIN_EYE_TILES * _camBodyK() * 0.9;
        const L = S.line;
        let mem = (L && _ssSideMem && _ssSideMem.c === S.casterId && nowS - _ssSideMem.at < 8) ? _ssSideMem.side : 0;
        /* the cast's first shot: the side the player's own view stood on (the board view the cut leaves) counts, lighter */
        let memW = 4;
        if (L && !mem && _initialized !== undefined && Number.isFinite(_smoothPosX + _smoothPosZ)) {
            const v0 = ((_smoothPosX - L.ax) * L.lz - (_smoothPosZ - L.az) * L.lx) / L.len;
            mem = v0 > ts * 0.35 ? 1 : v0 < -ts * 0.35 ? -1 : 0; memW = 1.5;
        }
        const o = {}, seen = [];
        const dbg = (typeof window !== 'undefined' && window.EW_SS_DEBUG) ? [] : null;   // probe: every pose tried
        const dbgTop = [];   // probe: the cheapest poses with what each cost
        let nPoses = 0, rayed = 0, best = null;
        /* every heading at these pitches: the poses the lens may stand on, with what they cost before a sight line is walked */
        const gen = (tilts) => {
            const cands = [];
            for (let ti = 0; ti < tilts.length; ti++) {
                const tilt = _ssClampTilt(tilt0 + tilts[ti] * DEG2RAD);
                let dup = false;
                for (let k = 0; k < seen.length; k++) if (Math.abs(seen[k] - tilt) < 0.5 * DEG2RAD) dup = true;
                if (dup) continue;
                seen.push(tilt);
                for (let yi = 0; yi < 360 / SS_YAW_STEP; yi++) {
                    const dYaw = _ssNormDeg(yi * SS_YAW_STEP) * DEG2RAD;
                    _ssPose(yaw0 + dYaw, tilt, S, tv, th, o, 0);
                    if (dbg) dbg.push([Math.round(_ssNormDeg(yi * SS_YAW_STEP)), Math.round(tilt / DEG2RAD), +(o.Dfit0 / ts).toFixed(2), +(o.lim0 / ts).toFixed(2), o.drop, +(o.D / ts).toFixed(2),
                        !(o.ey >= minEye) ? 'low' : (o.ey < _eyeFloorWorld(o.ex, o.ez) + ts * 0.3) ? 'floor' : (_csBx && _csEyeIn(o.ex, o.ey, o.ez)) ? 'box' : '']);
                    /* the lens may not stand under the lowest lens, in the ground, in a prop or in a body */
                    if (!(o.ey >= minEye) || !Number.isFinite(o.ex + o.ey + o.ez)) continue;
                    /* THE BACKED-OFF LENS (Descending Wrath: the victim in a pit, every close pose under the rim): a pose
                       in the ground backs off along its own gaze (which rises) until it clears, up to 3x as far; the
                       size it loses is paid below like any frame smaller than asked */
                    if (o.ey < _eyeFloorWorld(o.ex, o.ez) + ts * 0.3) {
                        const D0 = o.D;
                        for (let k = 1.3; k <= 3.01 && o.ey < _eyeFloorWorld(o.ex, o.ez) + ts * 0.3; k *= 1.3) _ssPose(yaw0 + dYaw, tilt, S, tv, th, o, D0 * k);
                        if (o.ey < _eyeFloorWorld(o.ex, o.ez) + ts * 0.3 || !Number.isFinite(o.ex + o.ey + o.ez)) continue;
                    }
                    if (_csBx && _csEyeIn(o.ex, o.ey, o.ez)) continue;
                    let inBody = false;
                    for (let k = 0; k < bodies.length && !inBody; k++) {
                        const b = bodies[k];
                        if (o.ey > b.foot - ts * 0.1 && o.ey < b.top + ts * 0.15 && Math.hypot(o.ex - b.x, o.ez - b.z) < b.r + ts * 0.25) inBody = true;
                    }
                    if (inBody) continue;
                    let c = Math.abs(dYaw) / Math.PI * 2.5 + Math.abs(tilt - tilt0) / (30 * DEG2RAD) * 1.2;
                    if (o.D > o.Dwant) c += 4 * Math.log2(o.D / o.Dwant);   // smaller than the beat asked
                    c += o.drop * 5 + o.softOut * 0.6;
                    { const lim = Math.max(0.5, o.size * 1.7); if (o.loom > lim) c += 3 + 8 * (o.loom - lim); }   // another body of the frame looms at the lens
                    /* the lens on the line through two bodies of the frame (straight behind a charge, a blow): one stands
                       in front of the other the moment either moves. A profile or a three-quarter view costs nothing; a
                       steep lens sees over the near one */
                    if (S.prim && o.hardN + o.softN > 1) {
                        const sT2 = 1 - o.dy * o.dy, gl = Math.hypot(o.dx, o.dz) || 1;
                        let on = 0;
                        for (let i = 1; i < o.hardN + o.softN; i++) {
                            const b = i < o.hardN ? S.hard[i] : S.soft[i - o.hardN];
                            const lx = b.x - S.prim.x, lz = b.z - S.prim.z, ll = Math.hypot(lx, lz);
                            if (ll < ts * 0.5) continue;
                            const a = Math.acos(Math.min(1, Math.abs(o.dx * lx + o.dz * lz) / (gl * ll))) / DEG2RAD;
                            if (a < SS_ONLINE_DEG) on = Math.max(on, (i < o.hardN ? 2 : 1) * (1 - a / SS_ONLINE_DEG));
                        }
                        c += on * sT2;
                    }
                    let side = 0;
                    if (L) {
                        const v = ((o.ex - L.ax) * L.lz - (o.ez - L.az) * L.lx) / L.len;
                        side = v > ts * 0.35 ? 1 : v < -ts * 0.35 ? -1 : 0;
                        if (mem && side && side !== mem) c += memW;   // the 180 degree rule
                    }
                    const spread = _shotSpreadOn();
                    if (spread) c += SS_SPREAD_K * _ssStack(o, S, tv, th);
                    /* a body the frame is not about, standing big in it or cut by its edge */
                    for (let k = 0; k < bodies.length; k++) {
                        const b = bodies[k];
                        let inFit = false;
                        for (let i = 0; i < o.hardN && !inFit; i++) if (S.hard[i].id === b.id) inFit = true;
                        for (let i = 0; i < o.softN && !inFit; i++) if (S.soft[i].id === b.id) inFit = true;
                        if (inFit) continue;
                        const vx = b.x - o.ex, vz = b.z - o.ez, vy0 = b.foot - o.ey, vy1 = b.top - o.ey;
                        const zc = vx * o.dx + ((vy0 + vy1) / 2) * o.dy + vz * o.dz;
                        if (zc < ts * 0.15) continue;
                        const xc = (vx * o.rx + vz * o.rz) / zc / th, hw = b.r / zc / th;
                        const ya = (vx * o.ux + vy0 * o.uy + vz * o.uz) / zc / tv, yb = (vx * o.ux + vy1 * o.uy + vz * o.uz) / zc / tv;
                        const ix = Math.min(1, xc + hw) - Math.max(-1, xc - hw), iy = Math.min(0.82, Math.max(ya, yb)) - Math.max(-0.82, Math.min(ya, yb));
                        if (ix <= 0 || iy <= 0) continue;
                        const share = ix * iy / 3.28;
                        let frontK = 1;
                        if (spread && b.id !== S.casterId && S.prim) {   // THE SPREAD: an onlooker in front of the action, or taller than it
                            if (zc < o.D * 0.95) frontK = SS_FRONT_K;
                            const tall = (b.top - b.foot) * o.D / (zc * Math.max(1, S.extStd));
                            if (tall > 1.25) c += Math.min(3, 2 * (tall - 1.25)) * Math.min(1, share / 0.02);
                        }
                        c += 7 * frontK * share + ((xc - hw < -1 || xc + hw > 1) && share > 0.01 ? 0.4 : 0);
                        if (zc < ts * 1.3 && share > 0.002) c += 1.5;   // …right at the lens: a shoulder across the corner of the picture
                    }
                    /* a cut onto nearly the frame it leaves is a jump cut: the same frame (no cut at all) or a clear change */
                    if (atCut && held && held.prim != null && held.prim === S.primId) {
                        const dy = Math.abs(_ssNormDeg((o.yaw - held.yaw) / DEG2RAD)), dt = Math.abs(o.tilt - held.tilt) / DEG2RAD, dr = o.D / Math.max(1, held.D);
                        if (dy < 22 && dt < 9 && dr > 0.8 && dr < 1.25 && !(dy < 4 && dt < 3 && dr > 0.93 && dr < 1.07)) c += 2;
                    }
                    cands.push({ c: c, t: 0, ex: o.ex, ey: o.ey, ez: o.ez, dx: o.dx, dy: o.dy, dz: o.dz, rx: o.rx, rz: o.rz, D: o.D, Dwant: o.Dwant,
                        hardN: o.hardN, drop: o.drop, softOut: o.softOut, softN: o.softN, kMin: o.kMin, yaw: o.yaw, tilt: o.tilt, side: side, dYaw: dYaw, vis: 0,
                        why: dbg ? [Math.round(dYaw / DEG2RAD), Math.round(tilt / DEG2RAD), +(o.D / ts).toFixed(2), +(o.Dwant / ts).toFixed(2), o.drop, o.softOut, +(o.loom || 0).toFixed(2), +(o.size || 0).toFixed(2), +c.toFixed(2)] : undefined });
                }
            }
            nPoses += cands.length;
            cands.sort((a, b) => a.c - b.c);
            if (dbg) for (let k = 0; k < cands.length && k < 10; k++) dbgTop.push(cands[k]);
            return cands;
        };
        /* the sight lines of the cheapest poses, cheapest first, until nothing cheaper is left (a pose's rays only add) */
        const ray = (cands, top) => {
            for (let k = 0; k < cands.length && k < top; k++) {
                const q = cands[k];
                if (best && q.c >= best.t) break;
                let rc = 0, worst = 0;
                for (let i = 0; i < q.hardN; i++) {
                    const v = _ssVis(q.ex, q.ey, q.ez, q.rx, q.rz, S.hard[i], bodies);
                    rc += (i ? 9 : 14) * v * v;
                    if (v > worst) worst = v;
                }
                for (let i = 0; i < q.softN; i++) { const v = _ssVis(q.ex, q.ey, q.ez, q.rx, q.rz, S.soft[i], bodies); rc += 3 * v * v; }
                for (let i = 0; i < S.pts.length; i++) { const v = _ssRay(q.ex, q.ey, q.ez, S.pts[i][0], S.pts[i][1], S.pts[i][2], null, bodies); rc += 8 * v * v; if (v > worst) worst = v; }
                q.t = q.c + rc; q.vis = worst; rayed++;
                if (!best || q.t < best.t) best = q;
            }
        };
        _tallNoTrees = true;
        try {
            /* a beat at the steepest pitch has no higher lens to try: it tries flatter ones (and the other way round) */
            const tilts = tilt0 < (SS_TILT_MIN + 12) * DEG2RAD ? SS_TILTS_LOW : tilt0 > (SS_TILT_MAX - 6) * DEG2RAD ? SS_TILTS_HIGH : SS_TILTS;
            const first = gen(tilts);
            ray(first, SS_RAY_TOP);
            /* a body still hidden from every pose walked (it stands in a pit, behind a wall, in a crowd): the rest of the
               poses, then the lens from higher up */
            let wide = 0;
            if (best && best.vis >= 0.5 && first.length > SS_RAY_TOP) { wide = 1; ray(first.slice(SS_RAY_TOP), SS_RAY_MORE); }
            if ((!best || best.vis >= 0.5) && tilt0 > (SS_TILT_MIN + 12) * DEG2RAD) { wide = 2; ray(gen(SS_TILTS_UP), SS_RAY_MORE); }
            const ms = performance.now() - t0;
            _ssStats.solves++; _ssStats.ms += ms; _ssStats.rayed += rayed;
            if (ms > _ssStats.maxMs) _ssStats.maxMs = ms;
            if (best && L && (best.side || mem)) _ssSideMem = { c: S.casterId, side: best.side || mem, at: nowS };
            else if (_ssSideMem && _ssSideMem.c === S.casterId) _ssSideMem.at = nowS;
            _ssLast = best ? { n: nPoses, rayed: rayed, wide: wide, cost: +best.t.toFixed(2), cheap: +best.c.toFixed(2), blocked: +best.vis.toFixed(2),
                dYaw: Math.round(_ssNormDeg((best.yaw - P.yaw) / DEG2RAD)), dTilt: Math.round((best.tilt - P.tilt) / DEG2RAD), size: S.prim ? +(S.want * best.Dwant / best.D).toFixed(2) : null,
                want: +S.want.toFixed(2), hard: S.hard.length, drop: best.drop, soft: best.softN, side: best.side, mem: mem, phase: S.phase, own: S.own, cut: !!atCut, ms: +ms.toFixed(1) }
                : { n: 0, rayed: 0, none: true, phase: S.phase, ms: +ms.toFixed(1) };
            if (dbg) {
                _ssLast.S = { ext: +(S.ext / ts).toFixed(2), extStd: +(S.extStd / ts).toFixed(2), lo: S.lo, hi: S.hi, want: +S.want.toFixed(2), key: S.key, minEye: +(minEye / ts).toFixed(2), yaw0: Math.round(yaw0 / DEG2RAD), tilt0: Math.round(tilt0 / DEG2RAD),
                    hard: S.hard.map(b => [b.id, b.role, +(b.x / ts).toFixed(2), +(b.z / ts).toFixed(2), +(b.foot / ts).toFixed(2), +((b.top - b.foot) / ts).toFixed(2), +(b.r / ts).toFixed(2)]), soft: S.soft.map(b => b.id) };
                _ssLast.poses = dbg;
                _ssLast.top = dbgTop.map(q => q.why.concat([+q.t.toFixed(2), +q.vis.toFixed(2)]));   // [dYaw, tilt, D, Dwant, drop, softOut, loom, size, cheap cost, cost with its sight lines (0 = not walked), hidden]
                (window.__ssLog = window.__ssLog || []).push(_ssLast);
                _ssBenchArgs = [Object.assign({}, P), S, bodies, held, atCut, tv, th, nowS];
            }
            return best;
        } finally { _tallNoTrees = false; _csBx = null; }
    }
    /* does the held frame show these subjects? (every hard point inside the windows grown by k) */
    function _ssInFrame(h, S, tv, th, k, minSize, only, extras) {
        const B = _fgBasis(h.d[0], h.d[1], h.d[2], h.yaw);
        const dx = h.d[0], dy = h.d[1], dz = h.d[2];
        const push = (1 - (h.k > 0 ? h.k : 1)) * h.D;   // the lens as it stands, the director's push-in counted
        const ex = h.eye[0] + dx * push, ey = h.eye[1] + dy * push, ez = h.eye[2] + dz * push;
        if (minSize > 0 && S.prim) {
            const zc = (S.org[0] - ex) * dx + (S.org[1] - ey) * dy + (S.org[2] - ez) * dz;
            if (!(zc > 0) || S.ext * Math.max(B.uy, 0.45) / (2 * tv * zc) < minSize) return false;
        }
        const out = (x, y, z, W) => {
            const vx = x - ex, vy = y - ey, vz = z - ez, zc = vx * dx + vy * dy + vz * dz;
            if (zc < tileSize * 0.3) return true;
            const sx = (vx * B.rx + vz * B.rz) / zc / th, sy = (vx * B.ux + vy * B.uy + vz * B.uz) / zc / tv;
            return sx < Math.max(-0.97, W[0] * k) || sx > Math.min(0.97, W[1] * k) || sy < Math.max(-0.8, W[2] * k) || sy > Math.min(0.8, W[3] * k);
        };
        for (let i = 0; i < S.hard.length; i++) {
            const b = S.hard[i], hh = b.top - b.foot, cst = b.role === 'c', W = cst ? SS_W_CAST : SS_W_HIT;
            if (only && only.indexOf(b.id) < 0) continue;
            if (out(b.x, b.foot + hh * (cst ? 0.5 : 0.15), b.z, W) || out(b.x, b.foot + hh * (cst ? 1.05 : 1), b.z, W)) return false;
        }
        for (let i = 0; i < S.pts.length; i++) if (out(S.pts[i][0], S.pts[i][1], S.pts[i][2], SS_W_PIV)) return false;
        /* a body a splash reached that the frame does not hold yet: one more solve may take it in */
        if (extras) for (let i = 0; i < S.soft.length; i++) {
            const b = S.soft[i];
            if (!b.extra || (h.tried && h.tried.indexOf(b.id) >= 0)) continue;
            const hh = b.top - b.foot;
            if (out(b.x, b.foot + hh * 0.15, b.z, SS_W_HIT) || out(b.x, b.foot + hh, b.z, SS_W_HIT)) return false;
        }
        return true;
    }
    /* the frame the rig is headed for (a new move on it = the held frame is let go) */
    function _ssDirKey(cam) {
        const r = (v, k) => Number.isFinite(v) ? Math.round(v * k) : 'x';
        const s = cam._cineTps ? cam._tpsSubject : null;
        return (s ? 't' + r(s.x, 4) + ',' + r(s.y, 4) : 'b' + r(cam._tx, 4) + ',' + r(cam._ty, 4)) + '|' + r(cam._tz, 100) + '|' + r(cam._tt, 1) + '|' + r(cam._tyaw, 1);
    }
    function _ssOut(h, k) {
        const b = (k - 1) * h.D;
        const ex = h.eye[0] - h.d[0] * b, ey = h.eye[1] - h.d[1] * b, ez = h.eye[2] - h.d[2] * b, a = h.D * k;
        return [ex, ey, ez, ex + h.d[0] * a, ey + h.d[1] * a, ez + h.d[2] * a];
    }
    /* no frame of the solver's own this sync (the shot is over, its guard ran out, a sky watch): the held frame carries on
       while the rig stays where it is, eases out into the rig's own frame once it moves, and a cut drops it */
    function _ssCarry(cam, nowS, cutNow, handHeld) {
        const h = _ss;
        if (!h) { _ssMode = 'off'; return null; }
        if (cutNow || handHeld || !_shotSolverOn() || cam._fpEye || typeof state === 'undefined' || !state || state.phase !== 'battle') { _ss = null; _ssMode = 'off'; return null; }
        const key = _ssDirKey(cam);
        if (!h.carry) h.carry = { key: key, t0: null, at: nowS };
        if (h.carry.t0 == null && (key !== h.carry.key || nowS - h.carry.at > 3)) h.carry.t0 = nowS;
        /* (a frame cut to a moment ago is not cut away from: the late body waits for the half second, or lands with the cut
           while it is still settling) */
        if (h.lateNew && h.carry.t0 == null && !(nowS - (h.cutAt || 0) > 0.18 && nowS - (h.cutAt || 0) < 0.5)) { h.lateNew = false; try { _ssCarryLate(cam, h, nowS); } catch (e) {} }
        let p = _ssOut(h, h.k || 1);
        if (h.lift > 0) p[1] += h.lift;   // (the follow's crane stays where the shot left it)
        if (h.ease) {
            const u = (nowS - h.ease.t0) / h.ease.dur;
            if (u >= 1) h.ease = null;
            else { const w = _seedEaseK(u), a = h.ease.p; p = [a[0] + (p[0] - a[0]) * w, a[1] + (p[1] - a[1]) * w, a[2] + (p[2] - a[2]) * w, a[3] + (p[3] - a[3]) * w, a[4] + (p[4] - a[4]) * w, a[5] + (p[5] - a[5]) * w]; }
        }
        if (h.carry.t0 == null) { _ssMode = 'carry'; return { own: true, p: p }; }
        const u = (nowS - h.carry.t0) / SS_CARRY_FADE_S;
        if (u >= 1) { _ss = null; _ssMode = 'off'; return null; }
        _ssMode = 'fade';
        return { own: false, fade: 1 - _seedEaseK(u), p: p };
    }
    /* a number popped on a body once the shot was over, its last frame still up (the wave of a self-cast that lands as the
       shot ends, a late splash): the frame takes the body in — a cut when the last one is half a second old, else the
       held angle slid and backed off (battle.js _cineGuardLateHit hands the body over) */
    function shotSolverLate(getBody, bodiesFn) {
        const h = _ss;
        if (!h || _ssMode !== 'carry' || !h.carry || h.carry.t0 != null || typeof getBody !== 'function') return false;
        let b = null;
        try { b = getBody(); } catch (e) { b = null; }
        if (!b || b.id == null || b.id === h.casterId || (h.ids && h.ids.indexOf(b.id) >= 0)) return false;
        if (!h.late) h.late = [];
        if (h.late.length >= 5) return false;
        for (let i = 0; i < h.late.length; i++) if (h.late[i].id === b.id) return false;
        h.late.push(b); h.lateNew = true; h.bodiesFn = bodiesFn || null;
        return true;
    }
    function _ssCarryLate(cam, h, nowS) {
        const ts = tileSize;
        const tv = Math.tan((threeCamera.fov || FOV) * DEG2RAD / 2), th = tv * (threeCamera.aspect || (16 / 9));
        let bodies = null;
        try { bodies = typeof h.bodiesFn === 'function' ? h.bodiesFn() : null; } catch (e) { bodies = null; }
        if (!bodies || !bodies.length) bodies = h.late.slice();
        /* the bodies the frame holds stay its own; a late body joins them when the shot was armed with none (a self-cast's
           wave: every body it reaches is the hit), else it comes in only while the frame keeps its size (a splash) */
        const was = h.ids0 || (h.ids0 = (h.ids || []).slice());
        const open = !h.armed || was.every(id => id === h.casterId);
        const mk = (b, role, extra) => ({ id: b.id, x: b.x, z: b.z, foot: b.foot, top: b.top, r: b.r, role: role, extra: !!extra });
        const lateIds = h.late.map(b => b.id);
        const must = [], also = [];
        for (let k = 0; k < bodies.length; k++) {
            const b = bodies[k];
            if (lateIds.indexOf(b.id) >= 0 || was.indexOf(b.id) < 0) continue;
            const q = mk(b, b.id === h.casterId ? 'c' : 'h', false);
            if (b.id === h.prim) must.unshift(q); else must.push(q);
        }
        for (let i = 0; i < h.late.length; i++) {
            let b = h.late[i];
            for (let k = 0; k < bodies.length; k++) if (bodies[k].id === b.id) { b = bodies[k]; break; }
            (open ? must : also).push(mk(b, 'h', !open));
        }
        if (!must.length) return;
        const k0 = h.k || 1, D0 = h.D * k0;
        const gx = h.eye[0] + h.d[0] * h.D, gy = h.eye[1] + h.d[1] * h.D, gz = h.eye[2] + h.d[2] * h.D;
        const P = { yaw: h.yaw, tilt: h.tilt, dist: D0, px: gx, py: gy, pz: gz, lx: gx, ly: gy, lz: gz };
        const S = _ssSubjects({ phase: 'hit', must: must, also: also, casterId: h.casterId, pair: true, line: null }, P, tv, th);
        if (!S.prim) return;
        if (_ssInFrame(h, S, tv, th, 1.0, 0, null, true)) { for (let i = 0; i < lateIds.length; i++) if (h.ids.indexOf(lateIds[i]) < 0) h.ids.push(lateIds[i]); return; }
        const settle = nowS - (h.cutAt || 0) <= 0.18, cutOk = settle || nowS - (h.cutAt || 0) >= 0.5;
        let q = _ssSolve(P, S, bodies, h, cutOk, tv, th, nowS), slid = false;
        if (!cutOk || !q) {
            const o = _ssPose(h.yaw, h.tilt, S, tv, th, {}, 0);
            if (!Number.isFinite(o.ex + o.ey + o.ez)) return;
            q = o; slid = true;
        }
        if (slid) { h.ease = { p: [_smoothPosX, _smoothPosY, _smoothPosZ, _smoothLookX, _smoothLookY, _smoothLookZ], t0: nowS, dur: 0.5 }; _ssStats.slides++; }
        else { h.ease = null; if (!settle) h.cutAt = nowS; if (_initialized) _initialized = false; _ssStats.cuts++; }
        h.eye = [q.ex, q.ey, q.ez]; h.eye0 = h.eye.slice(); h.d = [q.dx, q.dy, q.dz]; h.yaw = q.yaw; h.tilt = q.tilt; h.D = q.D; h.kMin = q.kMin;
        h.k = 1; h.kS = 1; h.piv0 = null; h.prim = S.primId; h.why = slid ? 'late-slide' : 'late';
        h.ids = S.hard.slice(0, q.hardN).map(b => b.id);
        for (let i = 0; i < (q.softN || 0); i++) h.ids.push(S.soft[i].id);
        h.tried = lateIds.slice();
        h.carry.at = nowS;   // the new frame gets its own time on the screen
    }
    /* THE SHOT SOLVER's frame for this sync: null = the beat's own frame (the old corrections run), { own: true, p } = the
       solver's frame (eye + gaze point), { fade, p } = its last frame easing out. P = the beat's target pose (+ lx / ly /
       lz its live pivot, live = its live boom) */
    function _ssFrame(cam, P, nowS, handHeld) {
        const cutNow = !_initialized || _snapFrame === _caFrameNo;
        if (!_shotSolverOn() || handHeld || !threeCamera || typeof state === 'undefined' || !state || state.phase !== 'battle'
            || _seedFrom || nowS < _seedUntil) {
            _ssOff = !_shotSolverOn() ? 'switch' : handHeld ? 'hand' : (!state || state.phase !== 'battle') ? 'phase' : _seedFrom ? 'seed' : nowS < _seedUntil ? 'seedClock' : 'cam';
            _ss = null; _ssMode = 'off'; return null;
        }
        _ssOff = cam._cineShotId == null ? 'noShot' : (P.rawTilt > 92) ? 'tilt' : null;
        const B = (cam._cineShotId != null && !(P.rawTilt > 92)) ? _ssBrief(cam) : null;
        if (!B && !_ssOff) _ssOff = 'noBrief';
        if (!B) return _ssCarry(cam, nowS, cutNow, handHeld);
        const ts = tileSize;
        const tv = Math.tan((threeCamera.fov || FOV) * DEG2RAD / 2), th = tv * (threeCamera.aspect || (16 / 9));
        const S = _ssSubjects(B, P, tv, th);
        let h = _ss;
        if (h && h.carry) h.carry = null;
        const pkey = _ssDirKey(cam);
        let why = null;
        if (!h || h.seq !== cam._cineShotId) why = 'shot';
        else if (cutNow) { if (!(h.solvedFrame === _caFrameNo && h.key === S.key && h.pkey === pkey)) why = 'cut'; }
        else if (h.key !== S.key) {
            /* the bodies changed with no cut (the hit landed, one more body was hit): the frame stays when it shows them */
            if (h.deferKey === S.key && nowS < h.deferUntil) { /* …or until the frame it was just cut to has had its half second */ }
            else if (S.prim && _ssInFrame(h, S, tv, th, 1.04, S.lo * 0.8, null, true)) { h.key = S.key; h.prim = S.primId; h.ids = S.hard.map(b => b.id); for (let i = 0; i < S.soft.length; i++) if (S.soft[i].extra) h.ids.push(S.soft[i].id); }
            else why = 'subjects';
        }
        const dt = h && h.t ? Math.min(_stepCap(), Math.max(0.001, nowS - h.t)) : 0.016;
        let needLift = 0;   // the follow's crane: how far over its own height the lens must stand this frame
        let bodies = null;
        const getBodies = () => {
            if (bodies) return bodies;
            try { bodies = (typeof cam._frameGuard.bodies === 'function') ? cam._frameGuard.bodies() : null; } catch (e) { bodies = null; }
            if (!bodies) bodies = S.hard.concat(S.soft);
            return bodies;
        };
        if (!why && h && S.prim && nowS - h.visAt > 0.25) {
            /* a body that walked / was put in front of the one the frame is about, for good: solved again */
            h.visAt = nowS;
            _csBoxes(S.org[0], S.org[2], h.D + ts * 4);
            _tallNoTrees = true;
            let v = 0;
            try { v = _ssVis(h.eye[0], h.eye[1], h.eye[2], Math.cos(h.yaw), -Math.sin(h.yaw), S.prim, getBodies()); } catch (e) { v = 0; }
            _tallNoTrees = false; _csBx = null;
            h.visBad = v >= 0.8 ? (h.visBad || 0) + 1 : 0;
            if (h.visBad >= 2 && nowS - h.at > 0.6) why = 'blocked';
        }
        /* a body the follow could not go after (a rise stood in the slide's way) and that stayed out of the frame: a fresh
           frame, as a cut where the shot grammar allows one (else the held frame stays, and is tried again) */
        if (!why && h && nowS - h.at > 0.5 && nowS - (h.groundTry || 0) > 0.3 && h.stuckAt && nowS - h.stuckAt > 0.35) why = 'ground';
        if (why) {
            /* a second solve of a frame nothing was drawn of (the guard armed right after the cut, a number in the cut's own
               task) is the same cut: it leaves the frame the first one left */
            const prev = (h && h.solvedFrame === _caFrameNo && cutNow) ? h.prev : h;
            const atCut = cutNow || !prev || why === 'ground';
            const q = _ssSolve(P, S, getBodies(), prev, atCut, tv, th, nowS);
            if (!q && why === 'ground') { h.groundTry = nowS; h.stuckAt = 0; why = null; }
            else if (!q) { _ss = null; _ssMode = 'off'; return null; }
          if (q) {
            const nh = { seq: cam._cineShotId, key: S.key, prim: S.primId, eye: [q.ex, q.ey, q.ez], d: [q.dx, q.dy, q.dz], yaw: q.yaw, tilt: q.tilt, D: q.D, kMin: q.kMin,
                dist0: P.dist, pkey: pkey, at: nowS, visAt: nowS, visBad: 0, followUntil: 0, ease: null, carry: null, k: 1, t: nowS, why: why, solvedFrame: _caFrameNo,
                piv0: S.prim ? null : [P.lx, P.ly, P.lz], eye0: [q.ex, q.ey, q.ez],
                prev: prev ? { yaw: prev.yaw, tilt: prev.tilt, D: prev.D, prim: prev.prim, eye: prev.eye.slice(), d: prev.d.slice(), cutAt: prev.cutAt || 0 } : null };
            nh.ids = S.hard.slice(0, q.hardN).map(b => b.id);
            for (let i = 0; i < (q.softN || 0); i++) nh.ids.push(S.soft[i].id);
            nh.tried = S.soft.filter(b => b.extra).map(b => b.id);   // a splash body this solve left out is not solved for again
            nh.casterId = S.casterId; nh.armed = S.armed; nh.cutAt = cutNow ? nowS : (prev && prev.cutAt) || 0;
            let keepHeld = false;
            if (!cutNow) {
                /* in the middle of a beat: a big change lands as a cut where the shot grammar allows one, else the held angle
                   slides to the new bodies; a small one eases */
                const sq = Math.hypot(q.ex - _smoothPosX, q.ey - _smoothPosY, q.ez - _smoothPosZ) / ts;
                let gx = _smoothLookX - _smoothPosX, gy = _smoothLookY - _smoothPosY, gz = _smoothLookZ - _smoothPosZ;
                const gl = Math.hypot(gx, gy, gz) || 1;
                const ang = Math.acos(Math.max(-1, Math.min(1, (gx * q.dx + gy * q.dy + gz * q.dz) / gl))) / DEG2RAD;
                if (sq > 0.35 || ang > 3) {
                    const big = sq > 1.6 || ang > 22;
                    let cut = false;
                    const since = nowS - ((prev && prev.cutAt) || 0);
                    /* (a move whose straight path dips into a rise is a cut too, where one is allowed: never an ease through a hill) */
                    let dips = false;
                    if (sq > 0.6) {
                        _tallNoTrees = true;
                        try { for (let u = 0.25; u < 1 && !dips; u += 0.25) { const mx = _smoothPosX + (q.ex - _smoothPosX) * u, my = _smoothPosY + (q.ey - _smoothPosY) * u, mz = _smoothPosZ + (q.ez - _smoothPosZ) * u; if (my < _eyeFloorWorld(mx, mz) + ts * 0.2) dips = true; } } catch (e) { dips = false; }
                        _tallNoTrees = false;
                    }
                    if (big || dips || why === 'ground') { try { cut = typeof cam._guardMayCut === 'function' && !!cam._guardMayCut(sq, true); } catch (e) { cut = false; } }
                    if (why === 'ground' && !cut) keepHeld = true;
                    if (cut) { _ssStats.cuts++; if (since > 0.18) nh.cutAt = nowS; }
                    else if (keepHeld) { /* (no cut allowed here: the held frame's follow carries on) */ }
                    else if (h && ((big && since < 0.5 && h.deferKey !== S.key) || (dips && (!h.dipAt || nowS - h.dipAt < 0.6)))) {
                        /* no cut so soon after the last one: the frame holds, and is solved again when it may cut (a way
                           through a rise waits a little longer for its cut before it is eased after all) */
                        if (big && since < 0.5 && h.deferKey !== S.key) { h.deferKey = S.key; h.deferUntil = ((prev && prev.cutAt) || 0) + 0.52; }
                        else { if (!h.dipAt) h.dipAt = nowS; h.deferKey = S.key; h.deferUntil = nowS + 0.2; if (h.stuckAt) h.stuckAt = nowS - 0.15; }
                        h.t = nowS;
                        const kW = Math.max(Math.max(0.85, Math.min(1, h.kMin)), Math.min(1.25, (P.live > 0 && h.dist0 > 0) ? P.live / h.dist0 : 1));
                        h.k = h.kS == null ? kW : h.kS + (kW - h.kS) * (1 - Math.exp(-dt / 0.12)); h.kS = h.k;
                        _ssMode = 'hold';
                        { const hp = _ssOut(h, h.k); if (h.lift > 0) hp[1] += h.lift; return { own: true, p: hp }; }
                    }
                    else {
                        if (big && prev && ang > 22 && why !== 'ground') {
                            /* no cut here: the held angle, slid and backed off to the new bodies */
                            const o = _ssPose(prev.yaw, prev.tilt, S, tv, th, {}, 0);
                            if (Number.isFinite(o.ex + o.ey + o.ez)) {
                                nh.eye = [o.ex, o.ey, o.ez]; nh.eye0 = nh.eye.slice(); nh.d = [o.dx, o.dy, o.dz]; nh.yaw = o.yaw; nh.tilt = o.tilt; nh.D = o.D; nh.kMin = o.kMin; nh.why = why + '-slide';
                                _ssStats.slides++;
                            }
                        }
                        nh.ease = { p: [_smoothPosX, _smoothPosY, _smoothPosZ, _smoothLookX, _smoothLookY, _smoothLookZ], t0: nowS, dur: big ? 0.5 : SS_EASE_S };
                        _ssStats.eases++;
                    }
                }
                else if (why === 'ground') keepHeld = true;   // (the fresh frame is the held one: nothing to cut to)
            } else if (_initialized) _initialized = false;   // lands with the cut (nothing was drawn since it)
            if (keepHeld) { h.groundTry = nowS; h.stuckAt = 0; }
            else _ss = h = nh;
          }
        } else {
            /* the held frame. A frame about a point rides with it (the director's pan: the flight, a follow); a body past the
               frame's edge is followed on the same angle */
            needLift = 0;
            if (h.piv0) {
                h.eye[0] = h.eye0[0] + (P.lx - h.piv0[0]); h.eye[1] = h.eye0[1] + (P.ly - h.piv0[1]); h.eye[2] = h.eye0[2] + (P.lz - h.piv0[2]);
            } else if (S.prim) {
                if (!_ssInFrame(h, S, tv, th, SS_OUT, 0, h.ids)) h.followUntil = nowS + 0.5;
                if (nowS < h.followUntil) {
                    const o = _ssPose(h.yaw, h.tilt, S, tv, th, {}, h.D);
                    if (Number.isFinite(o.ex + o.ey + o.ez)) {
                        /* a body past its window (a throw, a blink: it would ride the screen's edge) is caught up with fast;
                           back inside, the lens settles gently */
                        const lost = !_ssInFrame(h, S, tv, th, 1, 0, h.ids);
                        const k = 1 - Math.exp(-dt / (lost ? SS_FOLLOW_FAST_S : SS_FOLLOW_S));
                        /* the slide never takes the lens into a rise (the lens floor would throw it over the top and back
                           down, a jolt): the lens goes UP first, as high as the way there asks (the gaze stays on the
                           frame's own point), crosses, and comes down behind it. A slide that waits too long with the
                           body out of the frame is solved for again (above) */
                        const nx = h.eye[0] + (o.ex - h.eye[0]) * k, ny = h.eye[1] + (o.ey - h.eye[1]) * k, nz = h.eye[2] + (o.ez - h.eye[2]) * k;
                        const clr = ts * 0.3;
                        let under = false;
                        _tallNoTrees = true;
                        try {
                            const fl = _eyeFloorWorld(nx, nz) + clr;
                            let need = Math.max(0, fl - ny);
                            /* …and what stands on the way there: the lens is up before it gets to it */
                            for (let u = 0.34; u < 1.01; u += 0.33) need = Math.max(need, _eyeFloorWorld(nx + (o.ex - nx) * u, nz + (o.ez - nz) * u) + clr - (ny + (o.ey - ny) * u));
                            /* (a low rise only: over a hill or a house the slide waits, it does not crane into the sky) */
                            if (need > ts * SS_CRANE_TILES) { under = true; needLift = h.lift || 0; }
                            else { needLift = need; under = ny + (h.lift || 0) < fl - ts * 0.05; }
                        } catch (e) { under = false; needLift = 0; }
                        _tallNoTrees = false;
                        if (under) { if (lost && !h.stuckAt) h.stuckAt = nowS; if (!lost) h.stuckAt = 0; _ssStats.stuck = (_ssStats.stuck || 0) + 1; }
                        else {
                        h.stuckAt = 0;
                        h.eye[0] = nx; h.eye[1] = ny; h.eye[2] = nz;
                        h.D += (o.D - h.D) * k; h.kMin = Math.max(h.kMin, o.kMin);
                        }
                        if (window.EW_SS_DEBUG && window.__ssLog && window.__ssLog.length < 400) window.__ssLog.push({ follow: 1, t: +nowS.toFixed(3), lost: lost, k: +k.toFixed(2), o: [Math.round(o.ex), Math.round(o.ey), Math.round(o.ez), Math.round(o.D)], e: h.eye.map(Math.round), D: Math.round(h.D), hardN: o.hardN, drop: o.drop, prim: [Math.round(S.prim.x), Math.round(S.prim.foot), Math.round(S.prim.z)], hard: S.hard.map(b => b.id) });
                    }
                }
            }
        }
        h.t = nowS;
        /* the director's push-in: a short dolly along the held gaze, never past the fit */
        let kWant = Math.max(Math.max(0.85, Math.min(1, h.kMin)), Math.min(1.25, (P.live > 0 && h.dist0 > 0) ? P.live / h.dist0 : 1));
        if (nowS < h.followUntil && kWant < 1) kWant = 1;   // a body is leaving the frame: the push-in lets go (it was fitted to where the bodies stood)
        h.k = h.kS == null ? kWant : h.kS + (kWant - h.kS) * (1 - Math.exp(-dt / 0.12));
        h.kS = h.k;
        let p = _ssOut(h, h.k);
        /* the follow's crane (up fast, down slowly; the look point stays, so the gaze tips down over the rise) */
        if (needLift > 0 || h.lift > 0) {
            const L0 = h.lift || 0;
            h.lift = L0 + (needLift - L0) * (1 - Math.exp(-dt / (needLift > L0 ? 0.07 : 0.35)));
            if (h.lift < 0.5 && needLift <= 0) h.lift = 0;
            p[1] += h.lift;
        }
        if (h.ease) {
            const u = (nowS - h.ease.t0) / h.ease.dur;
            if (u >= 1) h.ease = null;
            else { const w = _seedEaseK(u), a = h.ease.p; p = [a[0] + (p[0] - a[0]) * w, a[1] + (p[1] - a[1]) * w, a[2] + (p[2] - a[2]) * w, a[3] + (p[3] - a[3]) * w, a[4] + (p[4] - a[4]) * w, a[5] + (p[5] - a[5]) * w]; }
        }
        h.cam = cam;
        _ssMode = h.ease ? 'ease' : (nowS < h.followUntil ? 'follow' : 'hold');
        return { own: true, p: p, fast: !h.ease && nowS < h.followUntil + 0.25 };
    }
    /* probe (EW_SS_DEBUG): the last solve run n times over, for a stopwatch outside the page's own clock */
    let _ssBenchArgs = null;
    function shotSolverBench(n) {
        const a = _ssBenchArgs;
        if (!a) return 0;
        const dbg = window.EW_SS_DEBUG, mem = _ssSideMem, last = _ssLast, st = Object.assign({}, _ssStats);
        window.EW_SS_DEBUG = false;
        let k = 0;
        try { for (; k < n; k++) _ssSolve(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7]); } catch (e) {}
        window.EW_SS_DEBUG = dbg; _ssSideMem = mem; _ssLast = last; Object.assign(_ssStats, st);
        return k;
    }
    function shotSolverState() {
        const h = _ss;
        return { on: _shotSolverOn(), mode: _ssMode, off: _ssOff, eye: h && h.eye ? h.eye.map(v => Math.round(v)) : null, why: h ? h.why : null, shot: h ? h.seq : null, ids: h && h.ids ? h.ids.slice() : null,
            yaw: h ? Math.round(h.yaw / DEG2RAD) : null, tilt: h ? Math.round(h.tilt / DEG2RAD) : null, D: h ? +(h.D / tileSize).toFixed(2) : null, k: h ? +(h.k || 1).toFixed(2) : null,
            last: _ssLast, solves: _ssStats.solves, cuts: _ssStats.cuts, eases: _ssStats.eases, slides: _ssStats.slides,
            ms: _ssStats.solves ? +(_ssStats.ms / _ssStats.solves).toFixed(2) : 0, maxMs: +_ssStats.maxMs.toFixed(1), rayed: _ssStats.rayed };
    }
    /* the bodies the held frame is about (three-renderer.js: what stands between the lens and them fades) */
    function shotSolverSubjects() { return (_ss && _ss.ids && _ssMode !== 'off') ? _ss.ids : null; }


    function sync(cam) {
        if (!threeCamera) return;
        if (_fovAtCut) _fovAtCutTick(cam, performance.now() / 1000);   // THE LENS COMES BACK ON THE CUT (before the guard reads the lens)

        const ts = tileSize;
        const elevStep = ts * ELEV_STEP_RATIO;

        const focalX = cam.x * ts + ts / 2;
        const focalZ = cam.y * ts + ts / 2;

        let focalY = 0;
        /* Trust the controller's focal height whenever it has one — including
           0: while the hand-pan latch (battle.js _apply) holds the height
           frozen at ground level, re-deriving it from getHeightAt() here would
           re-introduce the drag-over-hills bob this rig is meant to prevent.
           The getHeightAt fallback only covers the frames before _apply has
           run at all. */
        if (Number.isFinite(cam._computedElevZ) && cam._computedElevZ >= 0) {
            focalY = cam._computedElevZ;
        } else if (typeof getHeightAt === 'function') {
            const rx = Math.round(cam.x);
            const ry = Math.round(cam.y);
            const h = getHeightAt(rx, ry);
            if (h > 0) focalY = h * elevStep;
        }

        /* While the user is hand-panning the board (right/middle-drag), freeze
           the focal height to whatever it was when the drag began. The camera
           orbits its focal point at a fixed distance, so letting focalY track
           the terrain under the cursor dollies the eye UP over hills and DOWN
           into valleys — and because this is a perspective camera that reads
           as an unwanted zoom-in/out, forcing the player to re-zoom after every
           pan. Latching focalY keeps a drag purely horizontal; normal tracking
           resumes (smoothly, via the damping below) the moment the drag ends. */
        if (typeof state !== 'undefined' && state && state._userPanning) {
            if (_panFocalY === null) _panFocalY = focalY;
            focalY = _panFocalY;
        } else {
            _panFocalY = null;
        }

        /* THE BODY FRAME (2026-10-14, battle.js _cineSizeK): a cinematic
           shot's boom grows / shrinks with the anchored unit's height, so a
           tall or a short body fills the frame like a standard one. */
        const sizeK = (cam._cineTps && cam._tpsSizeK > 0) ? cam._tpsSizeK : 1;
        const dist = baseDist / Math.max(cam.zoom, 0.05) * sizeK;
        let tiltRad = cam.tilt * DEG2RAD;   // THE CLEAR SHOT may raise the lens (below)
        let yawRad  = cam.yaw  * DEG2RAD;   // THE CLEAR ANGLE may turn it (below)

        /* View DIRECTION the camera faces (eye → scene), from pitch/yaw alone.
           This is the key to looking at the sky: at tilt 0 we stare straight
           down (dirY = -1); at tilt 90 we look dead level at the horizon
           (dirY = 0); PAST 90 the gaze pitches UP into the sky (dirY > 0). We
           keep this direction even when the eye is later clamped to the floor,
           so craning past the horizon reveals the sky dome instead of the
           underside of the board. */
        let dirX = -Math.sin(tiltRad) * Math.sin(yawRad);
        let dirY = -Math.cos(tiltRad);
        let dirZ = -Math.sin(tiltRad) * Math.cos(yawRad);

        /* ── Gimbal-safe UP vector ──
           lookAt() with the default world-up (0,1,0) degenerates when the
           view direction runs (anti)parallel to it — i.e. the straight-down
           top-down gaze (tilt→0). THREE then falls back to an arbitrary
           basis, so panning while directly above the board made the view
           wiggle and snap-flip 180°. Derive up analytically from tilt/yaw
           instead: for any tilt in (0°,180°) this is EXACTLY the vector
           lookAt would pick anyway (world-up projected perpendicular to the
           gaze), and at the vertical poles it stays yaw-continuous — no
           wiggle, no flip, no behavior change at normal pitches. */
        threeCamera.up.set(
            -Math.cos(tiltRad) * Math.sin(yawRad),
             Math.sin(tiltRad),
            -Math.cos(tiltRad) * Math.cos(yawRad)
        );

        /* Ideal orbit eye: the focal point pushed back along -dir by `dist`.
           (Algebraically identical to the old focal + dist·sin/cos rig.) */
        let targetPosX = focalX - dist * dirX;
        let targetPosY = focalY - dist * dirY;
        let targetPosZ = focalZ - dist * dirZ;
        let targetLookX, targetLookY, targetLookZ;

        /* ══ UNIFIED ORBIT RIG ══
           ONE behaviour for every camera mode.

           • Third-person (the cinematic/turn shots via cam._cineTps): pivot at the SUBJECT's
             shoulder — ground under the character (cam._tpsSubject) plus the
             model's real rendered shoulder lift (cam._tpsHeadLift) — so a
             fairy and a bigfoot get the same frame. Gaze rides ALONG the view
             direction, so craning past 90° genuinely shows the sky with the
             character in the lower frame, like every modern TPS.
           • Board / tactical free look: pivot at the focal point. Looking
             down or level keeps the classic look-at-the-focal orbit; craning
             PAST the horizon parks the eye at the horizon pose and turns the
             gaze up in place (head turn), so the player sees the SKY without
             the camera sliding in toward the unit or sinking under the map.
           • Cinematic keep-subject shots (cam._cineKeepSubject) keep looking
             straight AT the (possibly lifted) focal while the floor clamp
             dollies the eye in along the ray — the subject stays framed while
             the camera cranes up at a sky target.

           Terrain between the camera and the subject is NOT dodged: the boom
           passes straight through hills and walls (the renderer's occlusion
           fade ghosts whatever the eye looks through), and the only hard
           limit is a FLAT FLOOR at the subject's own footing (see below). */
        const isTps = !!cam._cineTps;
        let pivX = focalX, pivY = focalY, pivZ = focalZ;
        /* Ground under the third-person subject — also the flat floor the
           TPS eye may never sink below (see FLAT FLOOR). */
        let pivGroundY = 0;
        if (isTps) {
            const headLift = cam._tpsHeadLift || (ts * 0.9);
            const subj = cam._tpsSubject;
            pivGroundY = subj
                ? _groundYWorld(subj.x * ts + ts / 2, subj.y * ts + ts / 2)
                : _groundYWorld(focalX, focalZ);
            pivY = pivGroundY + headLift;
        }

        /* ══ FIRST-PERSON EYE (the sniper POV) ══
           cam._fpEye puts the eye AT the TPS pivot (the character's head) and
           aims straight along the view direction — no boom, no boom collision,
           no shoulder offset. The character's own model is hidden by the
           renderer (window._ewFpHideUid) so there's nothing to frame; a small
           ground clearance keeps the eye from clipping into the floor when
           standing in shallow dips. Snappier smoothing: an FP reticle can't
           afford the TPS boom's ~120ms glide. */
        if (isTps && cam._fpEye) {
            let fpEyeY = pivY;
            const fpFloor = _groundYWorld(pivX, pivZ) + ts * 0.18;
            if (fpEyeY < fpFloor) fpEyeY = fpFloor;
            targetPosX = pivX;
            targetPosY = fpEyeY;
            targetPosZ = pivZ;
            const aheadFp = ts * 3;
            targetLookX = pivX + dirX * aheadFp;
            targetLookY = fpEyeY + dirY * aheadFp;
            targetLookZ = pivZ + dirZ * aheadFp;

            const nowFp = performance.now() / 1000;
            const dtFp = _lastSyncTime > 0 ? Math.min(nowFp - _lastSyncTime, _stepCap()) : 0.016;
            _lastSyncTime = nowFp;
            /* ── NaN firewall (see the main branch below) ── */
            if (!isFinite(targetPosX + targetPosY + targetPosZ + targetLookX + targetLookY + targetLookZ)) return;
            if (_initialized && !isFinite(_smoothPosX + _smoothPosY + _smoothPosZ + _smoothLookX + _smoothLookY + _smoothLookZ)) _initialized = false;
            const seededFp = _seed ? _consumeSeed(nowFp) : false;   // the seeded frame renders the seed itself
            if (!_initialized) {
                _smoothPosX = targetPosX; _smoothPosY = targetPosY; _smoothPosZ = targetPosZ;
                _smoothLookX = targetLookX; _smoothLookY = targetLookY; _smoothLookZ = targetLookZ;
                _initialized = true;
            } else if (!seededFp) {
                const stFp = 0.028;   // tight — mouse aim must feel 1:1
                _smoothPosX  = _damp(_smoothPosX,  targetPosX,  stFp, dtFp);
                _smoothPosY  = _damp(_smoothPosY,  targetPosY,  stFp, dtFp);
                _smoothPosZ  = _damp(_smoothPosZ,  targetPosZ,  stFp, dtFp);
                _smoothLookX = _damp(_smoothLookX, targetLookX, stFp, dtFp);
                _smoothLookY = _damp(_smoothLookY, targetLookY, stFp, dtFp);
                _smoothLookZ = _damp(_smoothLookZ, targetLookZ, stFp, dtFp);
            }
            threeCamera.position.set(_smoothPosX, _smoothPosY, _smoothPosZ);
            threeCamera.lookAt(_smoothLookX, _smoothLookY, _smoothLookZ);
            _fitNear(0);   // THE DEPTH FIT: the first-person eye keeps the near plane at NEAR
            return;
        }
        /* ══ WHO OWNS THE CAMERA THIS FRAME ══
           handHeld: the PLAYER owns it — a live hand drag/orbit
           (state._userPanning) or the post-drag height latch
           (cam._panElevLatch, battle.js; cleared by the next programmatic
           move). A hand-held camera pivots in place like a head turning; it
           must never be auto-craned into the air just because the gaze
           pitched up — that lift is a CINEMATIC framing device (intro
           map-name crane, zodiac/celestial shot), not a free-look behavior.
           subjectLook: the focal itself hangs well above the ground under it
           — an airborne flyer the controller's focal height is tracking.
           Looking up at that subject behaves like a normal orbit camera: eye
           stays low, gaze stays ON the subject, the flyer reads against the
           sky. */
        const handHeld = !!((typeof state !== 'undefined' && state && (state._userPanning || state._userOrbiting))
            || (cam._panElevLatch !== null && cam._panElevLatch !== undefined));
        const focalGroundY = _groundYWorld(focalX, focalZ);
        const subjectLook = !isTps && !cam._cineKeepSubject
            && (focalY - focalGroundY) > ts * 0.85;
        /* Cinematic sky crane (see SKY-GAZE LIFT below): programmatic board
           shots that pitch at the sky get lifted well above the battlefield. */
        /* THE CLOSE VIEW (2026-11-26): never the player's own pitch. A right-drag down to a third-person angle (pitch 70 and
           up) was "hand held" only while the button was down: on release this crane took it for a sky shot and lifted the
           lens a square or more (nine past the horizon). cam._handTilt = the pitch was set by hand (battle.js snap). */
        const skyCrane = !isTps && !cam._cineKeepSubject && !handHeld && !subjectLook
            && !(cam._handTilt && !(typeof window !== 'undefined' && window.EW_NO_CLOSE_VIEW));

        /* ══ HEAD TURN PAST THE HORIZON (2026-09-02) ══
           Orbiting is only meaningful while the gaze points at or below the
           horizon. Past it, the orbit eye would keep swinging UNDER the pivot
           — every frame the floor then caught it and slid it along the ground
           IN toward the character as the tilt rose, which read as the camera
           zooming in on its own whenever the player tried to look at the sky.
           Instead the eye now PARKS at the horizon pose (the tilt-90 orbit
           point, `dist` away at pivot height) and only the GAZE keeps
           pitching up — a head turning in place, the way every third-person
           camera handles looking up. Bit-identical at tilt 90 (same eye, same
           aim), so crossing the horizon is seamless. The cinematic sky crane,
           the flyer subject-look and the keep-subject action shots keep their
           own deliberate past-horizon responses. */
        const headTurn = dirY > 1e-4 && !skyCrane && !subjectLook && !cam._cineKeepSubject;
        /* THE CLEAR ANGLE (2026-10-29, see _clearAngle): a guarded spell shot turns round its pivot to an angle that sees
           the body it is about — the caster through the cast, the hit bodies from the cut on */
        let caP = null, dA = 0;
        let SSV = null;   // THE SHOT SOLVER's frame for this sync (see _ssFrame)
        if (cam._cineTps && !handHeld && !headTurn) {
            const tz = Number.isFinite(cam._tz) ? cam._tz : cam.zoom;
            const P = {
                px: (Number.isFinite(cam._tx) ? cam._tx : cam.x) * ts + ts / 2,
                pz: (Number.isFinite(cam._ty) ? cam._ty : cam.y) * ts + ts / 2,
                py: pivY, floorY: pivGroundY + ts * 0.45,
                yaw: (Number.isFinite(cam._tyaw) ? cam._tyaw : cam.yaw) * DEG2RAD,
                tilt: Math.min(90, Number.isFinite(cam._tt) ? cam._tt : cam.tilt) * DEG2RAD,
                dist: baseDist / Math.max(tz, 0.05) * sizeK
            };
            caP = P;
            /* THE SHOT SOLVER: the frame is solved whole; while it holds one, the clear angle, the crane and the guard's
               slide stand down */
            P.lx = pivX; P.ly = pivY; P.lz = pivZ; P.live = dist; P.rawTilt = Number.isFinite(cam._tt) ? cam._tt : cam.tilt;
            SSV = _ssFrame(cam, P, performance.now() / 1000, handHeld);
            if (SSV && SSV.own) { if (_caSig || _caHold || _caDelta || _caDeltaT) _caReset(); }
            else dA = _clearAngle(cam, P, performance.now() / 1000);
        } else {
            if (_ss) SSV = _ssCarry(cam, performance.now() / 1000, !_initialized || _snapFrame === _caFrameNo, handHeld);
            if (SSV && SSV.own) { if (_caSig || _caHold) _caReset(); }
            else if (_caHold && !handHeld) dA = _caHoldStep(cam, performance.now() / 1000);   // a finished shot's angle eases home
            else if (_caSig || _caHold) _caReset();
        }
        const dT = (caP || _caHold) ? _caDeltaT : 0;   // THE CLEAR SHOT: the pitch picked with the heading
        if (dA || dT) {
            yawRad += dA;
            if (dT) { tiltRad += dT; dirY = -Math.cos(tiltRad); }
            dirX = -Math.sin(tiltRad) * Math.sin(yawRad);
            dirZ = -Math.sin(tiltRad) * Math.cos(yawRad);
            threeCamera.up.set(-Math.cos(tiltRad) * Math.sin(yawRad), Math.sin(tiltRad), -Math.cos(tiltRad) * Math.cos(yawRad));
        }
        const dirHX = -Math.sin(yawRad);
        const dirHZ = -Math.cos(yawRad);
        let eyeX, eyeY, eyeZ;
        if (headTurn) {
            eyeX = pivX - dist * dirHX;
            eyeY = pivY;
            eyeZ = pivZ - dist * dirHZ;
        } else {
            eyeX = pivX - dist * dirX;
            eyeY = pivY - dist * dirY;
            eyeZ = pivZ - dist * dirZ;
        }
        const clear = isTps ? ts * 0.45 : ts * 0.35;

        /* No boom collision: the renderer's occlusion fade makes any terrain/prop
           between the camera and the subject see-through, so a wall right behind a
           subject is clipped THROUGH (and faded), never dodged with a dolly-in. */

        /* ══ FLAT FLOOR (2026-09-02) ══
           The floor the eye may never sink below is a PLANE at the SUBJECT's
           own footing — the ground under the character / focal point — NOT
           the terrain under the eye. The old per-frame "lift the eye over
           whatever tile it is above" clamp made a zoomed-in orbit around a
           character SNAP up and down every time the boom swept across a
           raised neighbour: pure jank, and pointless — the renderer's
           occlusion fade already ghosts any terrain/prop between the camera
           and the subject (and a block the eye sits INSIDE is back-face
           culled), so passing the boom THROUGH a hill or wall is the normal,
           standard camera trick. The flat floor only stops the camera from
           diving under the map / the platform the subject stands on.
             • Third-person rigs: the subject's ground.
             • Board / tactical: the lower of the focal height and the ground
               under the focal, so an airborne flyer can still be looked up
               at from ground level, and a hand-pan height latch never bobs
               the floor as the focal crosses hills. */
        const floorBase = isTps ? pivGroundY : Math.min(focalY, focalGroundY);
        let floorY = floorBase + clear;
        if (eyeY < floorY) eyeY = floorY;
        /* THE SIGHT LINE (2026-10-14, see _sightLineFloor): cinematic TPS
           shots only — the first-person eye returned above. The aim then runs THROUGH the pivot (below),
           so a craned lens keeps the subject where the shot put it. The
           frame guard inherits the raised floor, so its slide can't sink
           the eye back into the ground. */
        /* THE LOWEST LENS (2026-10-15) — mondo: Call of the Deep "goes low
           and i can see under the map, it does it at the very end". Its last
           beat (cineLowTile at the flooded tile: pivot 0.4 tile up, tilt 88)
           held the eye HALF A TILE over the floor looking level, under the
           tops of the raised tiles around it; the fade ghosted those columns
           down to the base and the frame showed the void under the stage.
           A spell shot's eye now never sits lower than CINE_MIN_EYE_TILES over
           the ground its subject stands on, and the sight line runs to every
           body the frame guard holds (the caster, each victim), not only the
           pivot's. */
        let sightRaised = false;
        if (cam._cineTps && !(SSV && SSV.own)) {
            const sightY = pivGroundY + Math.max(ts * 0.3, (pivY - pivGroundY) * 0.6);
            const minEye = pivGroundY + ts * CINE_MIN_EYE_TILES * _camBodyK();
            let gp = null;
            try { gp = (cam._frameGuard && typeof cam._frameGuard.points === 'function') ? cam._frameGuard.points() : null; } catch (e) { gp = null; }
            /* the highest the eye at (ex, ey, ez) must stand for its lines to the pivot (at sx, sz) and to every guarded body */
            const lineNeed = (ex, ey, ez, sx, sz) => {
                let n = _sightLineFloor(sx, sightY, sz, ex, ey, ez, clear);
                if (gp && gp.length) {
                    /* the guard lists each body as a pair (low, high) — aim at its middle */
                    for (let i = 0; i + 1 < gp.length && i < 16; i += 2) {
                        const a = gp[i], b = gp[i + 1];
                        if (!a || !b) continue;
                        const n2 = _sightLineFloor((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, ex, ey, ez, clear);
                        if (n2 > n) n = n2;
                    }
                }
                return n;
            };
            let need;
            if (_steadyCraneOn() && !handHeld) {
                /* THE STEADY CRANE: the lowest lens live, the sight-line crane decided per beat — judged where the lens
                   will really stand: moved by the frame guard's correction (its last solve; none while it fades out) */
                if (minEye > eyeY + 0.5) { eyeY = minEye; sightRaised = true; }
                let gdx = 0, gdy = 0, gdz = 0;
                if (_fgCarry && _fgCarry.last && !_fgCarry.fade && (cam._frameGuard || _fgCarryLast)) {
                    gdx = _fgCarry.last[0]; gdy = _fgCarry.last[1]; gdz = _fgCarry.last[2];
                    if (!Number.isFinite(gdx + gdy + gdz)) gdx = gdy = gdz = 0;
                }
                const liftAt = (ex, ey, ez, sx, sz) => Math.max(0, lineNeed(ex + gdx, ey + gdy, ez + gdz, sx, sz) - (ey + gdy));
                const liveLift = liftAt(eyeX, eyeY, eyeZ, pivX, pivZ);
                need = Math.max(minEye, eyeY + liveLift);
                const P = caP;
                const atTarget = () => {
                    if (!P) return null;
                    const yw = P.yaw + _caWant, sinT = Math.sin(P.tilt + _caWantT), cosT = Math.cos(P.tilt + _caWantT);
                    const ex = P.px + P.dist * sinT * Math.sin(yw), ez = P.pz + P.dist * sinT * Math.cos(yw);
                    let ey = pivY + P.dist * cosT;
                    if (ey < pivGroundY + clear) ey = pivGroundY + clear;
                    if (ey < minEye) ey = minEye;
                    return liftAt(ex, ey, ez, P.px, P.pz);
                };
                const lift = _steadyCrane(cam, liveLift, atTarget, !_initialized);
                if (lift > 0.5) { eyeY += lift; sightRaised = true; }
            } else {
                if (_cr) _crReset();
                need = Math.max(minEye, lineNeed(eyeX, eyeY, eyeZ, pivX, pivZ));
                if (need > eyeY + 0.5) { eyeY = need; sightRaised = true; }
            }
            if (need > floorY) floorY = Math.min(need, eyeY);
        } else if (_cr) _crReset();
        /* THE CLEAR BOARD (2026-10-22, mondo after the second playtest: "fix the camera being inside walls"): on the board
           rig — the tactical view, the menu two-shot, a held action frame, a hand orbit — a lens that would sit inside a
           wall or a model, or look at its subject through a wall, cranes UP until it clears (_boardSightFloor). The gaze
           stays on the focal, so the shot only grows steeper; it never dollies in. Spell shots keep their own sight line
           (above) and the occlusion fade; a look past the horizon keeps its head turn. Kill switch: EW_NO_CLEAR_BOARD. */
        /* THE HAND ORBIT (2026-11-27, see _handOrbitOn): outside a spell shot the board rig is a plain orbit. No crane, no
           dolly, no body lift: what is in the way fades, and the lens only rides over the room's own ground. */
        /* THE SCENERY IS NO FLOOR (2026-12-05 audit): a HELD ACTION FRAME on the board rig (a basic attack's frame with the
           Action Cam off, a detonation, a menu two-shot) was not the hand orbit, so THE CLEAR BOARD craned it up to six
           squares over a wall or a house and THE CLOSE VIEW dollied it in; every frame fit (THE CLEAR DROP, the tile pick)
           already solves for a lens that is not craned. It is a plain orbit now too: what is in the way fades.
           EW_SCENERY_FLOOR brings the old crane back for those frames. */
        const handOrbit = !isTps && (cam._cineShotId == null || !_sceneryFloorOn()) && _handOrbitOn();
        if (handOrbit) {
            _cvLast = null; if (_sb) _sbReset();
            const hl = _handOrbitLift(eyeX, eyeY, eyeZ);
            if (hl > 0.5) eyeY += hl;
            _hoLast = { lift: Math.round(hl), dist: Math.round(dist) };
        } else if (!isTps && !headTurn && dirY < -0.02 && cam._cineShotId == null
            && !(typeof window !== 'undefined' && window.EW_NO_CLEAR_BOARD)) {
            _hoLast = null;
            const steady = _steadyOn();
            if (_closeViewIs(cam, dist, dirY)) {
                /* THE CLOSE VIEW (see _closeViewEye): a close or low view dollies in front of a blocker; it is never craned
                   to a bird's eye */
                const cv = _closeViewEye(focalX, focalY, focalZ, eyeX, eyeY, eyeZ, clear);
                if (cv) { eyeX = cv[0]; eyeY = cv[1]; eyeZ = cv[2]; }
                if (_sb) _sbReset();
            } else {
            _cvLast = null;
            const need = _boardSightFloor(focalX, focalY, focalZ, eyeX, eyeY, eyeZ, clear, steady ? 1 : 3);
            if (need > eyeY + 0.5) eyeY = need;
            /* THE STEADY BOARD: the body half, decided per camera move and held while the camera rests */
            if (steady) {
                const lift = _steadyBodyLift(cam, handHeld, focalX, focalY, focalZ, eyeX, eyeY, eyeZ, clear);
                if (lift > 0.5) eyeY += lift;
            } else if (_sb) _sbReset();
            }
        } else { _cvLast = null; _hoLast = null; if (_sb) _sbReset(); }
        /* ── SKY-GAZE LIFT (cinematic board shots only) ──
           The flat floor parks a sky-gazing eye a mere ⅓ tile over the
           ground, so a programmatic look UP at the sky (the zodiac/celestial
           cinematic, the intro's map-name crane) would be shot from ankle
           height — any raised tile or prop nearby jutting into what should
           be an open-sky view. As the gaze pitches toward the sky, RAISE that
           floor smoothly so the camera ends up hovering well above the
           battlefield looking up at a clean firmament. The ramp starts a
           little BEFORE the horizon so a continuous crane (sky cinematic
           up/down, intro beat 6) glides through the transition instead of
           dipping to the dirt at 90° and popping back up. Hand-held free
           look never takes this (it head-turns instead, above). */
        /* THE CLOSE VIEW: the ramp starts no lower than the resting pitch (battle.js _restTilt, the player's own view every
           turn start and return lands on), so a low resting view is not lifted either; the default views start it where
           they always did */
        const skyD0 = (_closeViewOn() && Number.isFinite(cam._restTilt)) ? Math.min(-0.02, Math.max(-0.35, -Math.cos(cam._restTilt * DEG2RAD) + 0.02)) : -0.35;
        if (skyCrane && dirY > skyD0) {
            const t01 = Math.min(1, (dirY - skyD0) / (0.45 - skyD0));
            const skyF = t01 * t01 * (3 - 2 * t01);
            const skyBase = Math.max(_groundYWorld(eyeX, eyeZ), focalY);
            const skyFloor = skyBase + clear + ts * 9 * skyF;
            if (eyeY < skyFloor) eyeY = skyFloor;
        }

        targetPosX = eyeX; targetPosY = eyeY; targetPosZ = eyeZ;

        if (isTps) {
            /* Aim ALONG the view direction, not AT the pivot. lookAt(pivot)
               caps the gaze at eye level: once the eye is floored on the
               ground, staring back at the subject can never pitch into the
               sky. Aiming at a point AHEAD of the pivot along the view ray is
               identical while the eye sits unobstructed on the orbit ray
               (eye, pivot and the ahead-point are colinear), but lets
               tilt > 90° genuinely look up — the subject simply rides the
               lower part of the frame. It also keeps the aim direction
               constant when terrain collision pulls the eye in, so the
               reticle/framing never jumps. Past the horizon the eye is
               parked (head turn), so the ray is cast FROM THE EYE — at
               tilt 90 both forms are the same ray, hence seamless. */
            const ahead = ts * 2.5;
            if (headTurn) {
                targetLookX = eyeX + dirX * ahead;
                targetLookY = eyeY + dirY * ahead;
                targetLookZ = eyeZ + dirZ * ahead;
            } else if (sightRaised) {
                /* craned over the ground by THE SIGHT LINE: aim through the
                   pivot so the subject holds its place in the frame */
                const ax = pivX - eyeX, ay = pivY - eyeY, az = pivZ - eyeZ;
                const al = Math.hypot(ax, ay, az) || 1;
                targetLookX = pivX + (ax / al) * ahead;
                targetLookY = pivY + (ay / al) * ahead;
                targetLookZ = pivZ + (az / al) * ahead;
            } else {
                targetLookX = pivX + dirX * ahead;
                targetLookY = pivY + dirY * ahead;
                targetLookZ = pivZ + dirZ * ahead;
            }
        } else if (dirY > 1e-4 && !cam._cineKeepSubject) {
            if (subjectLook) {
                /* Raised focal (airborne flyer): NORMAL ORBIT past the
                   horizon — the eye is floored near the ground and the gaze
                   stays pinned to the subject, so craning up frames the
                   flyer against the sky instead of whipping past it into
                   empty firmament. Continuous with the level/down branch
                   below (both aim at the focal). */
                targetLookX = focalX;
                targetLookY = focalY;
                targetLookZ = focalZ;
            } else {
                /* Board free-look (head turn) / cinematic SKY gaze: aim
                   along the view direction FROM THE EYE, not from the ground
                   pivot — with the sky crane an aim point derived from the
                   (ground-level) pivot could land BELOW the raised eye and
                   pitch the camera back down at the terrain; aiming from the
                   eye keeps the gaze direction exactly (dirX,dirY,dirZ).
                   BLENDED in from the focal-aim the level branch uses: a
                   hard switch at 90° flicked the gaze from "at the focal" to
                   "level into the sky" in ONE frame whenever the floor had
                   lifted the eye off the orbit ray. Fully sky-aimed by
                   ~100°, so the cinematic cranes (tilt 164+) are
                   bit-identical. */
                const ahead = ts * 6;
                const bl = Math.min(1, dirY / 0.18);
                const bs = bl * bl * (3 - 2 * bl);
                const sx = eyeX + dirX * ahead;
                const sy = eyeY + dirY * ahead;
                const sz = eyeZ + dirZ * ahead;
                targetLookX = focalX + (sx - focalX) * bs;
                targetLookY = focalY + (sy - focalY) * bs;
                targetLookZ = focalZ + (sz - focalZ) * bs;
            }
        } else {
            /* Level/downward gaze (and keep-subject cine shots): classic
               orbit — the focal stays dead-centred. When the ground clamp
               pulled the eye in, looking AT the focal reproduces the old
               keep-subject dolly-in response exactly. */
            targetLookX = focalX;
            targetLookY = focalY;
            targetLookZ = focalZ;
        }
        /* ══ THE CLEAR FRAME (2026-10-20, battle.js _menuFreeArea) ══
           mondo: the action menu and its sub menu cover about the left third of the screen, so what the camera frames
           belongs in the right half to two thirds. While a command menu is up, battle.js names the middle of the
           screen it leaves free (window._ewMenuSlide → { cx, cy } NDC) and the board rig's eye AND aim slide sideways /
           up by that much at the focal's depth: a pure translation (the view direction never changes), so the focal —
           whatever a move centred: the unit, the range, the two-shot — sits in the middle of the free part instead of
           the middle of the screen, and an orbit still turns round it. Board rig only (third-person shots pivot on their
           subject and own their composition); eased, so a sub menu opening or the menu leaving glides it over. */
        {
            let want = null;
            if (!isTps && typeof window !== 'undefined' && typeof window._ewMenuSlide === 'function') {
                try { want = window._ewMenuSlide(); } catch (e) { want = null; }
            }
            const nowS = performance.now() / 1000;
            const dtS = _mslT > 0 ? Math.min(nowS - _mslT, _stepCap()) : 0.016;
            _mslT = nowS;
            const wx = want && isFinite(want.cx) ? want.cx : 0, wy = want && isFinite(want.cy) ? want.cy : 0;
            _mslX = Math.abs(wx - _mslX) < 1e-4 ? wx : _damp(_mslX, wx, MENU_SLIDE_EASE, dtS);
            _mslY = Math.abs(wy - _mslY) < 1e-4 ? wy : _damp(_mslY, wy, MENU_SLIDE_EASE, dtS);
            if (!isTps && (_mslX !== 0 || _mslY !== 0)) {
                const tv = Math.tan((threeCamera.fov || FOV) * DEG2RAD / 2), th = tv * (threeCamera.aspect || (16 / 9));
                /* the focal's depth: the eye → aim distance (the aim IS the focal on a level / downward board view) */
                const D = Math.max(ts, Math.hypot(targetLookX - targetPosX, targetLookY - targetPosY, targetLookZ - targetPosZ));
                const a = _mslX * D * th, b = _mslY * D * tv;
                const ux = threeCamera.up.x, uy = threeCamera.up.y, uz = threeCamera.up.z;
                const sx = -(Math.cos(yawRad) * a + ux * b), sy = -(uy * b), sz = -(-Math.sin(yawRad) * a + uz * b);
                targetPosX += sx; targetPosY += sy; targetPosZ += sz;
                targetLookX += sx; targetLookY += sy; targetLookZ += sz;
                /* the eye may not sink under the lens floor. THE PANEL LIFT (2026-11-12, mondo orbiting low round the
                   Seraphim: "he sits too low in the frame and he's covered by the battle panel"): a slide UP the screen
                   lowers the eye, and a low orbit already has it on the floor, so lifting eye AND aim back cancelled the
                   slide exactly when the view was lowest. On a level / downward look the aim keeps its slid place and
                   the eye alone stops at the floor: the lens tips down a little and the focal still stands where the
                   slide put it. Kill switch: EW_NO_PANEL_LIFT. */
                if (targetPosY < floorY) {
                    const lift = floorY - targetPosY;
                    targetPosY += lift;
                    if (!(_mslY > 0 && dirY <= 1e-4) || (typeof window !== 'undefined' && window.EW_NO_PANEL_LIFT)) targetLookY += lift;
                }
            }
        }
        /* ══ THE FRAME GUARD (2026-10-05) ══
           While a spell's action shot is live, battle.js publishes
           cam._frameGuard: the units that MUST be on screen right now (the
           caster through the cast, every unit the spell actually hits from
           the impact on), as their REAL rendered bodies — feet to the top of
           the HP bar, flight height included. Whatever beat a director or a
           family composed, this solves the smallest correction that puts
           every one of them inside the frame (inside the letterbox): a
           sideways/vertical slide first, a dolly back only as far as needed,
           the view direction never changed. A frame that already shows them
           all is left untouched, so every shot keeps its look and only a shot
           that would have lost a body is fixed. */
        let _fgOut = null;
        if (SSV && SSV.own) { _frameGuardLast = null; _fgSteps.length = 0; _fgCarry = null; _fgCarryLast = null; }   // THE SHOT SOLVER composed the frame
        else if (cam._frameGuard && !handHeld) {
            _fgOut = _frameGuardSolve(cam, targetPosX, targetPosY, targetPosZ,
                targetLookX, targetLookY, targetLookZ, floorY);
            /* a frame the guard found already framed carries nothing on */
            if (!_fgOut && _frameGuardLast && _frameGuardLast.framed) { _fgCarry = null; _fgCarryLast = null; }
            /* THE GUARD CUTS: a correction that jumps lands as a cut (the snap below draws this frame at once); a live guard
               with no body to keep this frame (the travel) counts as no correction */
            if (!(_frameGuardLast && _frameGuardLast.failed)) {
                _guardStepCheck(cam, _fgOut ? _fgOut[0] - targetPosX : 0, _fgOut ? _fgOut[1] - targetPosY : 0,
                    _fgOut ? _fgOut[2] - targetPosZ : 0, performance.now() / 1000);
            } else _fgSteps.length = 0;
        } else { _frameGuardLast = null; _fgSteps.length = 0; }
        /* THE GUARD'S HAND-OFF: no live guard this frame (the shot ended, or its guard ran out) — the frame it was
           showing carries on (see _fgCarryApply) */
        if (!_fgOut && !_frameGuardLast && _fgCarry) {
            if (handHeld || (typeof window !== 'undefined' && window.EW_NO_GUARD_CARRY)) { _fgCarry = null; _fgCarryLast = null; }
            else _fgOut = _fgCarryApply(cam, targetPosX, targetPosY, targetPosZ, targetLookX, targetLookY, targetLookZ, performance.now() / 1000);
        }
        if (_fgOut) {
            const g = _fgOut;
            targetPosX = g[0]; targetPosY = g[1]; targetPosZ = g[2];
            targetLookX = g[3]; targetLookY = g[4]; targetLookZ = g[5];
            /* the guard's slide / dolly-back moved the eye sideways or
               back: never let it land inside the ground there */
            if (cam._cineTps) {
                const gy = _steadyCraneOn() && !handHeld ? _eyeFloorWorld(targetPosX, targetPosZ, LENS_HARD_FOOT_TILES) + tileSize * LENS_FLOOR_CLEAR_TILES
                    : _eyeFloorWorld(targetPosX, targetPosZ) + clear;
                if (targetPosY < gy) { targetLookY += gy - targetPosY; targetPosY = gy; }
            }
        }

        /* THE SHOT SOLVER: its frame is the frame (held in the world: no drift), or its last frame eases out into the rig's */
        if (SSV && SSV.p && Number.isFinite(SSV.p[0] + SSV.p[1] + SSV.p[2] + SSV.p[3] + SSV.p[4] + SSV.p[5])) {
            const g = SSV.p;
            if (SSV.own) {
                targetPosX = g[0]; targetPosY = g[1]; targetPosZ = g[2];
                targetLookX = g[3]; targetLookY = g[4]; targetLookZ = g[5];
                threeCamera.up.set(0, 1, 0);   // (never a straight-down gaze: SS_TILT_MIN)
            } else if (SSV.fade > 0) {
                const w = SSV.fade;
                targetPosX += (g[0] - targetPosX) * w; targetPosY += (g[1] - targetPosY) * w; targetPosZ += (g[2] - targetPosZ) * w;
                targetLookX += (g[3] - targetLookX) * w; targetLookY += (g[4] - targetLookY) * w; targetLookZ += (g[5] - targetLookZ) * w;
                threeCamera.up.set(threeCamera.up.x * (1 - w), threeCamera.up.y * (1 - w) + w, threeCamera.up.z * (1 - w));
            }
        }

        const now = performance.now() / 1000;
        const dt = _lastSyncTime > 0 ? Math.min(now - _lastSyncTime, _stepCap()) : 0.016;
        _lastSyncTime = now;

        /* ── NaN firewall ── _damp() can never recover from a non-finite
           input: NaN carries through `current + (target-current)*factor`
           on every later frame, the view matrix goes NaN, and the whole
           scene renders as black until a reload. If any target went
           non-finite this frame (bad zoom/tilt, poisoned height field…),
           HOLD the last good frame instead of damping toward it; if the
           smoothed state itself is already poisoned, drop _initialized so
           the branch below re-snaps it to the (verified finite) target. */
        if (!isFinite(targetPosX + targetPosY + targetPosZ + targetLookX + targetLookY + targetLookZ)) return;
        if (_initialized && !isFinite(_smoothPosX + _smoothPosY + _smoothPosZ + _smoothLookX + _smoothLookY + _smoothLookZ)) _initialized = false;
        const seeded = _seed ? _consumeSeed(now) : false;   // the seeded frame renders the seed itself
        /* THE CUT'S OWN FRAME (2026-11-10): a cut is drawn on the next render, so every sync in the frame it happened in
           belongs to it — a body the guard learned of right after the cut (a number popping in the same task, the guard
           armed after the rig cut) re-snaps the cut's frame instead of sliding in once it is on screen */
        if (_initialized && _snapFrame === _caFrameNo && !seeded && !_seedFrom && !(typeof window !== 'undefined' && window.EW_NO_SHOT_GRAMMAR)) _initialized = false;
        /* THE ARRIVAL: a swoop whose window elapsed between two frames LANDS here — the deferred lens written, the
           record dropped (it used to linger, and setFOV's guard would then defer every later preset for good) */
        if (_seedFrom && !seeded && !_seedHoldOn && now >= _seedUntil) {
            if (_seedFrom.fov && _seedFrom.fovTo && threeCamera && Math.abs(threeCamera.fov - _seedFrom.fovTo) > 0.01) { threeCamera.fov = _seedFrom.fovTo; threeCamera.updateProjectionMatrix(); }
            _seedFrom = null; _seedCrane = null;
        }

        if (!_initialized) {

            _smoothPosX = targetPosX;
            _smoothPosY = targetPosY;
            _smoothPosZ = targetPosZ;
            _smoothLookX = targetLookX;
            _smoothLookY = targetLookY;
            _smoothLookZ = targetLookZ;
            _initialized = true;
        } else if (!seeded && _seedFrom && (_seedHoldOn || now < _seedUntil) && _seedEase > 0) {
            /* THE SWOOP: the tween from the seed to the ideal (the target may still drift — the blend reads it live) */
            if (_seedHoldOn) { _seedT0 = now; _seedUntil = now + _seedEase; }   // held: the clock starts when the hold lifts
            const u = Math.max(0, Math.min(1, (now - _seedT0) / _seedEase));
            const C = _seedCrane;
            /* THE FOLLOW (the death handoff): the swoop lands on a DAMPED copy of the frame's ideal, so a target that jumps
               mid-move (the next turn's snap onto its unit) bends the glide instead of jerking it by the eased share */
            let tPX = targetPosX, tPY = targetPosY, tPZ = targetPosZ, tLX = targetLookX, tLY = targetLookY, tLZ = targetLookZ;
            if (C && C.follow > 0) {
                const T = _seedFrom.tgt;
                if (!T) _seedFrom.tgt = { px: tPX, py: tPY, pz: tPZ, lx: tLX, ly: tLY, lz: tLZ };
                else {
                    T.px = _damp(T.px, tPX, C.follow, dt); T.py = _damp(T.py, tPY, C.follow, dt); T.pz = _damp(T.pz, tPZ, C.follow, dt);
                    T.lx = _damp(T.lx, tLX, C.follow, dt); T.ly = _damp(T.ly, tLY, C.follow, dt); T.lz = _damp(T.lz, tLZ, C.follow, dt);
                    tPX = T.px; tPY = T.py; tPZ = T.pz; tLX = T.lx; tLY = T.ly; tLZ = T.lz;
                }
            }
            const k = C ? _seedEaseK(u) : u * u * (3 - 2 * u);
            const kl = C ? _seedEaseK(u * C.lookLead) : k;   // the gaze ahead of the body
            /* the bow: the eye's lift over the straight line — a share of its travel (read live: the target may drift) */
            const bow = C && C.bow ? Math.sin(Math.PI * u) * C.bow * Math.hypot(tPX - _seedFrom.px, tPY - _seedFrom.py, tPZ - _seedFrom.pz) : 0;
            _smoothPosX  = _seedFrom.px + (tPX - _seedFrom.px) * k;
            _smoothPosY  = _seedFrom.py + (tPY - _seedFrom.py) * k + bow;
            _smoothPosZ  = _seedFrom.pz + (tPZ - _seedFrom.pz) * k;
            _smoothLookX = _seedFrom.lx + (tLX - _seedFrom.lx) * kl;
            _smoothLookY = _seedFrom.ly + (tLY - _seedFrom.ly) * kl;
            _smoothLookZ = _seedFrom.lz + (tLZ - _seedFrom.lz) * kl;
            if (_seedFrom.fov && threeCamera) {
                const kf = C ? _seedEaseK((u - C.fovLate) / Math.max(0.05, 1 - C.fovLate)) : k;   // the lens tightens late
                const f = _seedFrom.fov + (_seedFrom.fovTo - _seedFrom.fov) * kf;
                if (Math.abs(threeCamera.fov - f) > 0.01) { threeCamera.fov = f; threeCamera.updateProjectionMatrix(); }
            }
            if (u >= 1) { _seedFrom = null; _seedCrane = null; }
            else _seedLevelUp();
        } else if (!seeded) {
            let st = (now < _seedUntil) ? _seedSt : (_smoothOverride > 0 ? SMOOTH_TIME_FAST : SMOOTH_TIME);
            if (_smoothOverride > 0) _smoothOverride--;
            if (SSV && SSV.own && SSV.fast && st > 0.03) st = 0.03;   // THE SHOT SOLVER is following a body: its own ease is the ease (no second lag on top)

            _smoothPosX  = _damp(_smoothPosX,  targetPosX, st, dt);
            _smoothPosY  = _damp(_smoothPosY,  targetPosY, st, dt);
            _smoothPosZ  = _damp(_smoothPosZ,  targetPosZ, st, dt);
            _smoothLookX = _damp(_smoothLookX, targetLookX, st, dt);
            _smoothLookY = _damp(_smoothLookY, targetLookY, st, dt);
            _smoothLookZ = _damp(_smoothLookZ, targetLookZ, st, dt);
        }

        if (seeded) _seedLevelUp();
        /* THE LENS FOOTPRINT's last word: whatever the rig, the shot, the glide or the swoop asked for, the lens that is
           actually drawn never sits inside the ground under its footprint (a glide from a pit close-up back to the board
           view used to cut through the rim, and a parked close-up could sink into it). The gaze point stays, so the
           subject keeps its place and the shot only grows a little steeper. The battle board only (other screens have no
           board columns), never the first-person eye. Kill switch:
           window.EW_NO_LENS_FLOOR = true. */
        /* THE HAND ORBIT: the board rig's own lens is not lifted over the squares under it (they fade); a glide or a swoop
           still coming home from a shot keeps the last word until it lands */
        const _hoFree = handOrbit && !seeded && !_seedFrom && !(now < _seedUntil);
        if (!_hoFree && !cam._fpEye && typeof state !== 'undefined' && state && state.phase === 'battle'
            && !(typeof window !== 'undefined' && window.EW_NO_LENS_FLOOR)) {
            const hard = cam._cineTps && !handHeld && _steadyCraneOn();   // THE STEADY CRANE: the shot's ring is the crane's
            /* THE CLOSE VIEW: its lens stands under a crown, not on top of it; so does a spell shot's (THE SHOT UNDER THE
               CROWNS, _shotUnderCrowns), and the shot solver's frame while it fades home */
            _tallNoTrees = _cvLast != null || (!(typeof window !== 'undefined' && window.EW_NO_SHOT_UNDER_CROWNS) && !!(SSV && SSV.p));
            const lf = _eyeFloorWorld(_smoothPosX, _smoothPosZ, hard ? LENS_HARD_FOOT_TILES : undefined) + tileSize * LENS_FLOOR_CLEAR_TILES;
            _tallNoTrees = false;
            if (Number.isFinite(lf) && _smoothPosY < lf) { _smoothPosY = lf; _lensFloorHits++; }
        }
        threeCamera.position.set(_smoothPosX, _smoothPosY, _smoothPosZ);
        threeCamera.lookAt(_smoothLookX, _smoothLookY, _smoothLookZ);
        _fitNear(Math.hypot(_smoothLookX - _smoothPosX, _smoothLookY - _smoothPosY, _smoothLookZ - _smoothPosZ), cam._cineShotId != null || !!cam._cineTps);
    }
    /* ══ THE DEPTH FIT (2026-11-27) ══
       mondo: "when i zoom out of the map there is a lot of flickering on the ground that isnt there when i am zoomed in".
       The lens's near plane was fixed at 1 unit (a tile is 128), so the depth buffer's steps grow with the square of the
       distance: wheeled out, a step at the board was several units, and every layer laid a hair over the ground (tile
       overlays, decals, paths, grass cards, half a unit up) fought the ground under it and flickered as the camera drifted.
       The near plane now follows the boom: NEAR_SHARE of the lens-to-focal distance (never under NEAR), so a step at the
       board stays a small fraction of a unit at every zoom. Nothing stands that close to a board lens (the lens floor keeps
       0.2 squares of clear air and the boom is at least 0.9 squares); a spell shot, whose lens may stand at a shoulder
       while it looks far past it, caps it at NEAR_CINE_TILES of a square. The first-person eye keeps NEAR. Camera only, each
       viewer's own (host and guest run the same rig). Kill switch: window.EW_NO_DEPTH_FIT = true. Probe: ThreeCamera.depthFit(). */
    const NEAR_SHARE = 0.01;
    const NEAR_CINE_TILES = 0.08;
    function _fitNear(boom, cine) {
        if (!threeCamera) return;
        let n = NEAR;
        if (!(typeof window !== 'undefined' && window.EW_NO_DEPTH_FIT) && Number.isFinite(boom) && boom > 0) { n = boom * NEAR_SHARE; if (cine) n = Math.min(n, tileSize * NEAR_CINE_TILES); n = Math.max(NEAR, n); }
        const cur = threeCamera.near;
        if (n === cur || (n !== NEAR && Math.abs(n - cur) < cur * 0.02)) return;   // (a 2 % dead band: no projection rebuild every frame of a glide)
        threeCamera.near = n;
        threeCamera.updateProjectionMatrix();
    }
    function depthFit() { return threeCamera ? { near: +threeCamera.near.toFixed(2), far: Math.round(threeCamera.far), share: NEAR_SHARE } : null; }
    /* THE LEVEL HORIZON (2026-10-18, the death handoff): while the swoop runs, the gaze is the seed's blending into the
       board's, not the one the tilt/yaw up vector above was built for, so that up would roll the frame (the close-up's
       last frame came back tipped on its side). World up is the same vector once the gaze is the board's own, so the
       swoop lands without a seam; a gaze straight down keeps the gimbal-safe up. */
    function _seedLevelUp() {
        const gx = _smoothLookX - _smoothPosX, gy = _smoothLookY - _smoothPosY, gz = _smoothLookZ - _smoothPosZ;
        const gl = Math.hypot(gx, gy, gz);
        if (gl > 1e-3 && Math.abs(gy / gl) < 0.995) threeCamera.up.set(0, 1, 0);
    }

    /* One shared Raycaster for all picking — these run on every mousemove AND
       every camera-move frame, so per-call allocation was pure GC churn. */
    let _pickRaycaster = null;
    function _getPickRaycaster() {
        if (!_pickRaycaster) _pickRaycaster = new THREE.Raycaster();
        return _pickRaycaster;
    }

    function screenToTile(screenX, screenY, canvas, terrainGroup, objectGroup) {
        const all = _screenToTileHits(screenX, screenY, canvas, terrainGroup, objectGroup, 1);
        return all && all.length ? all[0] : null;
    }

    /* THE STACKED FLOORS (2026-10-22): every pickable surface along the pointer's ray, front to back (up to `max`), each
       resolved exactly like screenToTile's single pick — the renderer walks them to let a floor the unit cannot use (a
       bridge deck with no route onto it) hand the pointer to the lit floor under it. */
    function screenToTileAll(screenX, screenY, canvas, terrainGroup, objectGroup, max) {
        return _screenToTileHits(screenX, screenY, canvas, terrainGroup, objectGroup, Math.max(1, max || 6)) || [];
    }

    function _screenToTileHits(screenX, screenY, canvas, terrainGroup, objectGroup, max) {
        if (!threeCamera || !terrainGroup) return null;

        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
            ((screenX - rect.left) / rect.width)  *  2 - 1,
            -((screenY - rect.top)  / rect.height) * 2 + 1
        );

        const raycaster = _getPickRaycaster();
        raycaster.setFromCamera(ndc, threeCamera);

        const hits = raycaster.intersectObjects(terrainGroup.children, true);
        if (objectGroup) {
            const objHits = raycaster.intersectObjects(objectGroup.children, true);
            for (let i = 0; i < objHits.length; i++) { objHits[i]._ew_objHit = true; hits.push(objHits[i]); }
            if (hits.length > 1) hits.sort(function(a, b) { return a.distance - b.distance; });
        }
        if (hits.length === 0) return null;

        /* Side-face correctness: a hit on the side wall of a raised cube lands
           EXACTLY on the boundary between two tiles, so a bare floor() used to
           resolve the east/south faces to the NEIGHBOURING tile. Push the hit
           point a hair INTO the surface (against the face normal) before
           flooring so every face — top or side — resolves to the cube that was
           actually struck. The face normal is also reported so callers can do
           Minecraft-style placement against the clicked wall. */
        /* Canopy blocks hidden by the cutaway (three-renderer fades them out
           around the active unit) must not swallow the pick — skip them so the
           ray lands on the floor visible through the hole. (Merged-terrain
           pick proxies hide the ROOT, not the run mesh, so they still hit.) */
        const out = [];
        for (let hi = 0; hi < hits.length && out.length < max; hi++) {
            const ho = hits[hi].object;
            if (ho && ho._ew_canopy && !ho.visible) continue;
            /* Occlusion-ghosted blocks (the action-cam / selected-unit fade in
               three-renderer swaps in a transparent clone and tags the mesh
               _ew_occOrig) are see-through ON SCREEN, so they must be
               see-through to the POINTER too — otherwise the ghosted wall in
               front of the camera eats every hover/click aimed at the tiles
               the player can actually see behind it. Skip while mostly faded;
               a block fading back in (>50% opaque) picks normally again. */
            if (ho && ho._ew_occOrig) {
                const fm = Array.isArray(ho.material) ? ho.material[0] : ho.material;
                if (fm && fm.opacity < 0.5) continue;
            }
            /* Props hidden along with their canopy floor (tagged by the
               cutaway in three-renderer) must not eat the pick either — the
               raycaster ignores `visible`, so walk up for the root tag. */
            let anc = ho, cutHidden = false;
            while (anc) {
                if (anc._ew_canopyHiddenObj) { cutHidden = true; break; }
                anc = anc.parent;
            }
            if (cutHidden) continue;
            out.push(_tileHitResult(hits[hi]));
        }
        return out;
    }

    function _tileHitResult(hit) {
        const p = hit.point;
        const ts = tileSize;
        let nx = 0, ny = 1, nz = 0;
        if (hit.face && hit.face.normal && hit.object) {
            const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
            nx = n.x; ny = n.y; nz = n.z;
        }
        const eps = ts * 0.01;
        const _ax = (p.x - nx * eps) / ts;
        const _ay = (p.z - nz * eps) / ts;
        const res = {
            tileX: Math.floor(_ax),
            tileY: Math.floor(_ay),
            /* fractional position of the hit WITHIN the tile (0..1 each axis) —
               lets the map editor's wall tool pick the nearest tile EDGE. */
            fracX: _ax - Math.floor(_ax),
            fracY: _ay - Math.floor(_ay),
            faceNX: nx, faceNY: ny, faceNZ: nz,
            /* world-space height of the hit point — lets multi-floor callers
               resolve WHICH surface of the column was actually clicked */
            hitY: p.y,
            /* true when the closest hit was terrain (a cube face), not a prop/object mesh */
            isTerrainHit: !hit._ew_objHit,
            /* for a cube-wall hit, the open tile IN FRONT of the struck wall */
            isSideFace: false, sideTileX: null, sideTileY: null
        };
        /* THE CUBE (2026-11-17): the cube is drawn folded, so the world point is not the frame's square; each piece knows its own */
        if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.cubeCellOf && typeof state !== 'undefined' && state && state._cube) {
            const cc = ThreeRenderer.cubeCellOf(hit.object);
            if (cc) { res.tileX = cc.x; res.tileY = cc.y; res.fracX = 0.5; res.fracY = 0.5; return res; }
        }
        /* A wall hit has a horizontal normal AND straddles a tile boundary —
           props (tree planes, torch sticks…) also have horizontal normals but
           their hit points sit inside the tile, so both floors agree. */
        if (Math.abs(ny) < 0.5 && (Math.abs(nx) > 0.5 || Math.abs(nz) > 0.5)) {
            const sx = Math.floor((p.x + nx * eps) / ts);
            const sy = Math.floor((p.z + nz * eps) / ts);
            if (sx !== res.tileX || sy !== res.tileY) {
                res.isSideFace = true;
                res.sideTileX = sx;
                res.sideTileY = sy;
            }
        }
        return res;
    }

    /* Resolve a board tile by intersecting the pointer ray with a flat ground
       plane at world-height planeY (default 0), independent of any terrain
       mesh. The mesh-based screenToTile() returns null over empty/blank tiles
       (no geometry to hit), which made single clicks fail in the map editor —
       this fallback always resolves the tile under the cursor so click-to-place
       works on empty cells. */
    function screenToTilePlane(screenX, screenY, canvas, planeY) {
        if (!threeCamera) return null;

        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
            ((screenX - rect.left) / rect.width)  *  2 - 1,
            -((screenY - rect.top)  / rect.height) * 2 + 1
        );

        const raycaster = _getPickRaycaster();
        raycaster.setFromCamera(ndc, threeCamera);

        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -(planeY || 0));
        const pt = new THREE.Vector3();
        if (!raycaster.ray.intersectPlane(plane, pt)) return null;

        const ts = tileSize;
        const _px = pt.x / ts, _py = pt.z / ts;
        return {
            tileX: Math.floor(_px),
            tileY: Math.floor(_py),
            /* same fields as screenToTile so editor edge-picking (wall tool)
               works over empty/void tiles too */
            fracX: _px - Math.floor(_px),
            fracY: _py - Math.floor(_py),
            faceNX: 0, faceNY: 1, faceNZ: 0,
            hitY: pt.y,
            isTerrainHit: true,
            isSideFace: false, sideTileX: null, sideTileY: null
        };
    }

    /* THE BODY IS THE CLICK (mondo 2026-12-08: "my mouse is on the vampire (bats). Yet it's showing the tile behind/beneath
       him ... i want to click on the unit who am i literally hovering over"). What a pointer names among the bodies, in two
       passes over the same ray:
       1. WHAT IS DRAWN: the nearest drawn triangle of any body (a rig in its live pose, a sprite's opaque texels).
          The old fixed "pick pillar" (a cylinder of a guessed height under every model, unseen) is no longer asked: it
          answered where nothing was drawn and took the pointer from the body standing behind it.
       2. THE HULL, only when no drawn triangle was met: the body's own outline filled in, an ellipsoid fitted to what
          the unit draws right now (its bones as they stand, its loose pieces, every bat of a swarm). The gap between two
          bats, between an arm and the chest, between a Kraken's arms is the body, not the square behind it. Fitted on
          demand and kept HULL_MS; it follows every form (a shape-shifter's shape, a flyer in the air, the bodies' size).
       A body with nothing drawn yet (its model still streaming) answers by its pillar, as before. */
    const HULL_MS = 150;
    const _hullV = new THREE.Vector3();
    let _hullSkels = [];
    function _pickUndrawn(o) {
        const m = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!m) return false;
        return m.visible === false || m.colorWrite === false || (m.transparent && m.opacity <= 0.02);
    }
    function _hullGrow(box, x, y, z) {
        if (!(x === x && y === y && z === z)) return;
        if (x < box.min.x) box.min.x = x; if (y < box.min.y) box.min.y = y; if (z < box.min.z) box.min.z = z;
        if (x > box.max.x) box.max.x = x; if (y > box.max.y) box.max.y = y; if (z > box.max.z) box.max.z = z;
    }
    function _hullWalk(o, H, body) {
        if (o.visible === false) return;
        if (o._ew_pickPillar) { H.pillar = o; return; }
        if (o._ew_shadowProxy || o._ew_silhouette) return;
        if (!body && (o._ew_facingSprite || o._ew_batSwarm)) body = true;   // the model's wrap, the sprite card, the swarm: the body itself (rings, plates and marks beside it are not)
        if (body && (o.isMesh || o.isSprite) && !o.isInstancedMesh && !_pickUndrawn(o)) {
            const m = Array.isArray(o.material) ? o.material[0] : o.material;
            if (!(m && m.blending === THREE.AdditiveBlending)) {   // a glow round a body is not the body
                if (o.isSkinnedMesh && o.skeleton && o.skeleton.bones && o.skeleton.bones.length) {
                    if (_hullSkels.indexOf(o.skeleton) < 0) {
                        _hullSkels.push(o.skeleton);
                        const bs = o.skeleton.bones;
                        for (let i = 0; i < bs.length; i++) { const e = bs[i].matrixWorld.elements; _hullGrow(H.bones, e[12], e[13], e[14]); }
                    }
                } else if (o.geometry) {
                    const g = o.geometry;
                    if (g.boundingBox === null) { try { g.computeBoundingBox(); } catch (e) {} }
                    const bb = g.boundingBox;
                    if (bb && !bb.isEmpty()) for (let i = 0; i < 8; i++) {
                        _hullV.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(o.matrixWorld);
                        _hullGrow(H.box, _hullV.x, _hullV.y, _hullV.z);
                    }
                }
            }
        }
        const ch = o.children;
        for (let i = 0; i < ch.length; i++) _hullWalk(ch[i], H, body);
    }
    /* the hull of one body group: { cx, cy, cz, rx, ry, rz } in world units, or null (nothing to stand for it) */
    function _unitHull(g) {
        const now = performance.now();
        let H = g._ew_hull;
        if (H && now - H.at < HULL_MS) return H.ok ? H : null;
        if (!H) H = g._ew_hull = { at: 0, ok: false, box: new THREE.Box3(), bones: new THREE.Box3(), pillar: null, cx: 0, cy: 0, cz: 0, rx: 0, ry: 0, rz: 0 };
        H.at = now; H.ok = false; H.pillar = null; H.box.makeEmpty(); H.bones.makeEmpty();
        _hullSkels.length = 0;
        let anyBody = false;
        for (let i = 0; i < g.children.length && !anyBody; i++) if (g.children[i]._ew_facingSprite || g.children[i]._ew_batSwarm) anyBody = true;
        _hullWalk(g, H, !anyBody);   // a group with no marked body (a decoy's clone): all of it
        _hullSkels.length = 0;
        const B = H.box;
        if (!H.bones.isEmpty()) {
            /* a skeleton is the body's middle line: the flesh round it is about a tenth of its height (a head over its bone) */
            const hb = H.bones, pad = Math.max(hb.max.y - hb.min.y, hb.max.x - hb.min.x, hb.max.z - hb.min.z) * 0.1;
            _hullGrow(B, hb.min.x - pad, hb.min.y, hb.min.z - pad); _hullGrow(B, hb.max.x + pad, hb.max.y + pad, hb.max.z + pad);
        }
        if (B.isEmpty() && H.pillar && H.pillar.geometry) {
            const pg = H.pillar.geometry; if (pg.boundingBox === null) pg.computeBoundingBox();
            for (let i = 0; i < 8; i++) { _hullV.set(i & 1 ? pg.boundingBox.max.x : pg.boundingBox.min.x, i & 2 ? pg.boundingBox.max.y : pg.boundingBox.min.y, i & 4 ? pg.boundingBox.max.z : pg.boundingBox.min.z).applyMatrix4(H.pillar.matrixWorld); _hullGrow(B, _hullV.x, _hullV.y, _hullV.z); }
        }
        if (B.isEmpty()) return null;
        /* never thinner than a slim body, never wider than a square and a half (a banner, a long tail, a thrown piece) */
        const ts = tileSize || 1, lo = ts * 0.2, hi = ts * 0.8;
        H.cx = (B.min.x + B.max.x) / 2; H.cy = (B.min.y + B.max.y) / 2; H.cz = (B.min.z + B.max.z) / 2;
        H.rx = Math.min(hi, Math.max(lo, (B.max.x - B.min.x) / 2)); H.rz = Math.min(hi, Math.max(lo, (B.max.z - B.min.z) / 2));
        H.ry = Math.max(lo, (B.max.y - B.min.y) / 2);
        H.ok = true;
        return H;
    }
    /* the nearest body hull the ray enters: { unitId } or null */
    function _pickHull(ray, groups) {
        let best = null, bt = Infinity;
        const o = ray.origin, d = ray.direction;
        for (let i = 0; i < groups.length; i++) {
            const g = groups[i];
            if (!g || g._ew_unitId === undefined || g.visible === false) continue;
            const H = _unitHull(g); if (!H) continue;
            const ox = (o.x - H.cx) / H.rx, oy = (o.y - H.cy) / H.ry, oz = (o.z - H.cz) / H.rz;
            const dx = d.x / H.rx, dy = d.y / H.ry, dz = d.z / H.rz;
            const a = dx * dx + dy * dy + dz * dz, b = ox * dx + oy * dy + oz * dz, c = ox * ox + oy * oy + oz * oz - 1;
            const q = b * b - a * c; if (q < 0 || a <= 0) continue;
            const sq = Math.sqrt(q); let t = (-b - sq) / a; if (t < 0) t = (-b + sq) / a; if (t < 0) continue;
            if (t < bt) { bt = t; best = g; }
        }
        return best ? { unitId: best._ew_unitId, hull: true } : null;
    }

    function screenToUnit(screenX, screenY, canvas, unitGroup) {
        if (!threeCamera || !unitGroup || unitGroup.children.length === 0) return null;

        const rect = canvas.getBoundingClientRect();
        const ndc = new THREE.Vector2(
            ((screenX - rect.left) / rect.width)  *  2 - 1,
            -((screenY - rect.top)  / rect.height) * 2 + 1
        );

        const raycaster = _getPickRaycaster();
        raycaster.setFromCamera(ndc, threeCamera);

        /* 1. WHAT IS DRAWN */
        const hits = raycaster.intersectObjects(unitGroup.children, true);
        for (let i = 0; i < hits.length; i++) {

            let obj = hits[i].object;
            /* the unseen helpers never answer: the old pick pillar, the shadow's stand-in, a piece that is not drawn */
            if (obj && (obj._ew_pickPillar || obj._ew_shadowProxy || _pickUndrawn(obj))) continue;
            /* Pixel-accurate pick: a sprite quad's transparent padding must not
               eat clicks aimed at the unit visible behind/above it (stacked or
               airborne units). Meshes carrying _ew_alphaPickTest (attached by
               three-renderer) veto hits whose sampled texel is transparent. */
            if (obj && obj._ew_alphaPickTest && hits[i].uv
                && !obj._ew_alphaPickTest(hits[i].uv, obj)) continue;
            /* Raycaster doesn't honour object.visible — a HIDDEN unit (the
               first-person player's own body, a fogged enemy) must not eat
               the pick aimed at whatever is visible behind it. */
            let hidden = false;
            while (obj) {
                if (obj.visible === false) hidden = true;
                if (obj._ew_unitId !== undefined) {
                    if (hidden) break;
                    return { unitId: obj._ew_unitId };
                }
                obj = obj.parent;
            }
        }
        /* 2. THE HULL */
        return _pickHull(raycaster.ray, unitGroup.children);
    }

    function screenDeltaToWorldXZ(dxPx, dyPx) {
        if (!threeCamera) return null;

        const right = new THREE.Vector3();
        const up    = new THREE.Vector3();
        threeCamera.getWorldDirection(new THREE.Vector3());
        right.setFromMatrixColumn(threeCamera.matrixWorld, 0);
        up.setFromMatrixColumn(threeCamera.matrixWorld, 1);

        right.y = 0;
        up.y    = 0;
        const rLen = right.length();
        const uLen = up.length();

        if (uLen < 0.001) {
            const fwd = new THREE.Vector3();
            threeCamera.getWorldDirection(fwd);
            fwd.y = 0;
            if (fwd.length() > 0.001) fwd.normalize();
            up.copy(fwd);
        } else {
            up.normalize();
        }
        if (rLen > 0.001) right.normalize();

        const focalDist = Math.sqrt(
            (_smoothPosX - _smoothLookX) ** 2 +
            (_smoothPosY - _smoothLookY) ** 2 +
            (_smoothPosZ - _smoothLookZ) ** 2
        );
        const vFovRad = (threeCamera.fov / 2) * DEG2RAD;
        const halfHeight = focalDist * Math.tan(vFovRad);
        const screenH = threeCamera.aspect ? (2 * halfHeight / (window.innerHeight || 800)) : 1;

        const wx = (right.x * dxPx - up.x * dyPx) * screenH;
        const wz = (right.z * dxPx - up.z * dyPx) * screenH;

        return { wx, wz };
    }

    function getCamera() { return threeCamera; }

    /* THE ENCOUNTER (9.4 seam 2): park the walker's eye as the next frame's start — see the note by _seed */
    function seedPose(seed, easeS) {
        if (!seed || !isFinite(seed.tx + seed.tz + seed.up + seed.dx + seed.dy + seed.dz)) { _seed = null; return false; }
        _seed = { tx: +seed.tx, tz: +seed.tz, up: +seed.up, dx: +seed.dx, dy: +seed.dy, dz: +seed.dz, look: (isFinite(seed.look) && seed.look > 0) ? +seed.look : 3,
                  fov: (isFinite(seed.fov) && seed.fov > 0) ? +seed.fov : null,   // rev 3: the walker's lens — the frame starts at it and the swoop tweens it to the board's
                  wy: isFinite(seed.wy) ? +seed.wy : null };   // THE DEATH HANDOFF: an eye height in world units (a close-up pane's own eye), in place of `up`
        const ease = (isFinite(easeS) && easeS > 0) ? +easeS : 1.2;
        _seedSt = ease / 3;   // a damp settles ~95 % in three time constants
        _seedEase = ease; _seedFrom = null;
        /* THE ARRIVAL: the crane's shape rides as a third argument { bow, lookLead, fovLate } (see _seedCrane) */
        const co = arguments[2];
        _seedCrane = (co && typeof co === 'object') ? { bow: isFinite(+co.bow) ? Math.max(0, +co.bow) : 0, lookLead: (isFinite(+co.lookLead) && +co.lookLead >= 1) ? +co.lookLead : 1, fovLate: isFinite(+co.fovLate) ? Math.max(0, Math.min(0.9, +co.fovLate)) : 0,
                                                       follow: (isFinite(+co.follow) && +co.follow > 0) ? +co.follow : 0 } : null;
        _seedUntil = performance.now() / 1000 + ease;
        return true;
    }
    function _consumeSeed(nowS) {
        const S = _seed; _seed = null;
        const ts = tileSize;
        const ex = S.tx * ts, ez = S.tz * ts;
        const ey = (S.wy != null) ? S.wy : _groundYWorld(ex, ez) + S.up * ts;
        const L = S.look * ts;
        const lx = ex + S.dx * L, ly = ey + S.dy * L, lz = ez + S.dz * L;
        if (!isFinite(ex + ey + ez + lx + ly + lz)) { _seedUntil = 0; return false; }
        _smoothPosX = ex; _smoothPosY = ey; _smoothPosZ = ez;
        _smoothLookX = lx; _smoothLookY = ly; _smoothLookZ = lz;
        _initialized = true;
        if (nowS > _seedUntil) _seedUntil = nowS + _seedSt * 3;   // seeded long before the first sync: the ease starts now
        /* THE SWOOP starts from this very frame and lands at the window's end */
        _seedFrom = { px: ex, py: ey, pz: ez, lx: lx, ly: ly, lz: lz, fov: null, fovTo: null, tgt: null }; _seedT0 = nowS; _seedEase = Math.max(0.05, _seedUntil - nowS);
        if (S.fov && threeCamera) { _seedFrom.fov = S.fov; _seedFrom.fovTo = threeCamera.fov; threeCamera.fov = S.fov; threeCamera.updateProjectionMatrix(); }
        return true;
    }
    /* the seed's state for probes: { pending, easing, until } */
    function seedState() { const n = performance.now() / 1000; return { pending: !!_seed, easing: n < _seedUntil, until: _seedUntil, crane: !!_seedCrane }; }

    /* The camera's live (smoothed) look-at point in world space — what the
       player is actually focused on. ThreePost projects this to screen space
       to place the tilt-shift DoF's sharp band. */
    function getFocalWorld() {
        if (!_initialized) return null;
        return { x: _smoothLookX, y: _smoothLookY, z: _smoothLookZ };
    }

    return {
        create,
        resize,
        sync,
        depthFit,
        screenToTile,
        screenToTileAll,
        seedHold,
        screenToTilePlane,
        screenToUnit,
        screenDeltaToWorldXZ,
        setTileSize,
        setBaseDist,
        getBaseDist,
        setFOV,
        getFOV,
        setFOVAtCut,
        fovAtCut,
        getCamera,
        getFocalWorld,
        markUserInput,
        snapImmediate,
        carryFrame,
        clearAngleState,
        clearShotState,
        shotSolverState,
        shotSolverSubjects,
        shotSolverLate,
        shotSolverBench,
        lensFloorHits: function () { return _lensFloorHits; },
        seedPose,
        seedState,
        frameGuardState,
        guardCarryState,
        guardCutState,
        steadyBoardState,
        closeViewState,
        handOrbitState,
        steadyCraneState,
        boardLiftAt,
        FOV,
        NEAR,
        FAR
    };
})();

/* ══ THE CINEMATIC CAMERA (2026-10-06, mondo: "a cinematic cam mode where i can move the camera around the map and take
   screenshots or screen record … a screenshot of each map or arena so in the map select it can show the location in the
   background … a cinematic pan over the landscape or zoom … eventually … cutscenes or cinematics in the story mode").
   A free eye over whatever the shared canvas is drawing: the building / a zone room (three-renderer.js _hqFrame) or a
   fight (renderFrame). Opened from either pause menu (CAMERA) or F8; F8 / ESC with the mouse free / EXIT leave it.
     THE FLY: the editor's creative controls — W A S D (or the arrows) level with the ground, SPACE up, SHIFT down, the
       mouse turns the eye while it is captured (a click on the view or E; E or ESC frees it), the wheel sets the speed.
       The eye and the lens ease, so a hand-flown move already reads as a camera move. Z / X narrow / widen the lens.
     THE HUD: every page layer over the canvas is faded out while the mode is on (the walk's strip, the fight's docks,
       the nameplates); the stills and the video read the canvas alone, so they never carry a panel either way.
     PHOTO (P): the frame as a PNG at the canvas's own size. MAP SHOT (M): a 1600×900 JPEG named after the site
       (<site>.jpg) — kept in this browser (IndexedDB `ew_mapshots`, so the map select shows it at once) and downloaded
       for R2 Assets/ui/mapshots/, where every player's map select finds it (match-select.js).
     VIDEO (R): MediaRecorder on a 2D mirror of the canvas (copied right after each draw, so WebGL and WebGPU both
       record, Firefox included), capped at 1920 px on the long side, silent; MP4 where the browser records it, else WebM.
     THE PATH: + KEY (K) files the eye (position in metres, yaw, pitch, lens, the seconds to the next key); PLAY (ENTER)
       flies it on one eased Catmull-Rom curve; PLAY + REC records the flight. Kept per room / board in localStorage;
       COPY PATH puts its JSON on the clipboard — the same shape EWCine.play(path, opts) takes, for the story's cutscenes.
   Viewer-local, nothing on `state`, nothing relayed (RULE #2): a still or a video is the viewer's own. ══ */
var EWCine = (function () {
    'use strict';
    if (typeof window === 'undefined') return null;
    var C = {
        on: false, inited: false, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, tYaw: 0, tPitch: 0, fov: 45, tFov: 45, fov0: null,
        speed: 8, vel: { x: 0, y: 0, z: 0 }, keys: {}, look: false, unit: 1, kind: '', key: '', site: '', cam: null,
        ctxAt: 0, last: 0, path: [], play: null, rec: null, want: { photo: false, map: false }, mirror: null,
        panel: null, hidden: [], freedAt: 0
    };
    var SEG_S = 3;   // a new key's seconds to the next one
    var MOVE = { w: 1, a: 1, s: 1, d: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1, ' ': 1, shift: 1, z: 1, x: 1 };

    function canvasEl() {
        var c = document.getElementById('threeCanvas');
        if (!c && typeof ThreeRenderer !== 'undefined' && ThreeRenderer.getCanvas) { try { c = ThreeRenderer.getCanvas(); } catch (e) {} }
        return c || null;
    }
    function locked() { var c = canvasEl(); return !!c && document.pointerLockElement === c; }
    function stamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }
    function safeName(s) { return String(s || 'scene').replace(/[^a-z0-9_.-]+/gi, '_'); }
    function download(blob, name) {
        var a = document.createElement('a'), url = URL.createObjectURL(blob);
        a.href = url; a.download = name; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { URL.revokeObjectURL(url); a.remove(); } catch (e) {} }, 4000);
    }

    /* ── THE MAP SHOTS: IndexedDB `ew_mapshots` (store `shots`, key = site id, value = the JPEG blob) ── */
    var _db = null, _urls = {};
    function idb() {
        if (_db) return _db;
        _db = new Promise(function (ok, no) {
            if (typeof indexedDB === 'undefined') { no(new Error('no IndexedDB')); return; }
            var q = indexedDB.open('ew_mapshots', 1);
            q.onupgradeneeded = function () { if (!q.result.objectStoreNames.contains('shots')) q.result.createObjectStore('shots'); };
            q.onsuccess = function () { ok(q.result); };
            q.onerror = function () { no(q.error); };
        });
        _db.catch(function () { _db = null; });
        return _db;
    }
    function shotPut(site, blob) {
        return idb().then(function (db) {
            return new Promise(function (ok, no) { var t = db.transaction('shots', 'readwrite'); t.objectStore('shots').put(blob, site); t.oncomplete = function () { ok(true); }; t.onerror = function () { no(t.error); }; });
        });
    }
    function shotGet(site) {
        return idb().then(function (db) {
            return new Promise(function (ok) { var q = db.transaction('shots', 'readonly').objectStore('shots').get(site); q.onsuccess = function () { ok(q.result || null); }; q.onerror = function () { ok(null); }; });
        }).catch(function () { return null; });
    }
    /* the picture the map select shows for a site, in this order: a shot taken in this browser SINCE THE RETAKE
       (12-21, key `v2:<site>`), else the one on R2, else this browser's older shot (key `<site>`, kept, never deleted);
       null when none loads. THE RETAKE (12-21): every R2 picture was retaken with the bigger fight bodies, and a
       browser that held its own older shots would have gone on showing those in place of the new ones. */
    function mapShotUrl(site) {
        if (!site) return Promise.resolve(null);
        if (_urls[site] !== undefined) return Promise.resolve(_urls[site]);
        return shotGet('v2:' + site).then(function (blob) {
            if (blob) return (_urls[site] = URL.createObjectURL(blob));
            var tok = window._EW_BUILD_TOKEN ? '?v=' + window._EW_BUILD_TOKEN : '';
            var url = 'https://cdn.entropywars.net/Assets/ui/mapshots/' + encodeURIComponent(site) + '.jpg' + tok;
            return new Promise(function (ok) {
                var im = new Image();
                im.onload = function () { ok(_urls[site] = url); };
                im.onerror = function () {
                    shotGet(site).then(function (old) { ok(_urls[site] = old ? URL.createObjectURL(old) : null); });
                };
                im.src = url;
            });
        });
    }

    /* ── THE PANEL (the mouse free) and the toast ── */
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function toast(msg) {
        var t = document.getElementById('ewCineToast');
        if (!t) { t = el('div', 'ew-cine-toast'); t.id = 'ewCineToast'; document.body.appendChild(t); }
        t.textContent = msg; t.classList.add('on');
        clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2600);
    }
    function panelBuild() {
        if (C.panel) return C.panel;
        var p = el('div', 'ew-cine-panel'); p.id = 'ewCinePanel';
        var rec = el('div', 'ew-cine-rec'); rec.id = 'ewCineRec'; document.body.appendChild(rec);
        /* THE WAY OUT IS ALWAYS ON SCREEN (playtest 2026-11-05 F4: Pause > CAMERA hid the whole HUD and took the mouse with
           no word on how to leave): one line of keys while the mouse flies the camera or a path plays. DOM only, so it is
           in no still and no video (they read the canvas alone). */
        var hint = el('div', 'ew-cine-hint'); hint.id = 'ewCineHint'; document.body.appendChild(hint);
        var row1 = el('div', 'ew-cine-row'), row2 = el('div', 'ew-cine-row');
        function btn(row, label, fn, id) { var b = el('button', 'ew-cine-btn', label); if (id) b.id = id; b.addEventListener('click', function (e) { e.preventDefault(); fn(); b.blur(); }); row.appendChild(b); return b; }
        function slider(row, label, min, max, step, get, set) {
            var w = el('label', 'ew-cine-sl'), s = el('input'), v = el('em');
            s.type = 'range'; s.min = min; s.max = max; s.step = step;
            w.appendChild(el('span', null, label)); w.appendChild(s); w.appendChild(v); row.appendChild(w);
            s.addEventListener('input', function () { set(+s.value); });
            return function () { s.value = get(); v.textContent = (+get()).toFixed(0); };
        }
        btn(row1, 'PHOTO', function () { C.want.photo = true; });
        btn(row1, 'MAP SHOT', function () { C.want.map = true; });
        btn(row1, 'RECORD', function () { recToggle(); }, 'ewCineRecBtn');
        var syncSpeed = slider(row1, 'SPEED', 1, 80, 1, function () { return C.speed; }, function (v) { C.speed = v; });
        var syncLens = slider(row1, 'LENS', 12, 90, 1, function () { return C.tFov; }, function (v) { C.tFov = v; });
        btn(row1, 'EXIT', function () { exit(); }).classList.add('back');
        btn(row2, '+ KEY', function () { keyAdd(); }, 'ewCineKeyBtn');
        btn(row2, 'UNDO KEY', function () { keyUndo(); });
        btn(row2, 'PLAY', function () { play(null, {}); });
        btn(row2, 'PLAY + REC', function () { play(null, { record: true }); });
        var segIn = el('input'); segIn.type = 'number'; segIn.min = 0.5; segIn.max = 60; segIn.step = 0.5; segIn.value = SEG_S;
        segIn.addEventListener('input', function () { var v = +segIn.value; if (v > 0) SEG_S = v; });
        var segW = el('label', 'ew-cine-sl'); segW.appendChild(el('span', null, 'SECONDS PER KEY')); segW.appendChild(segIn); row2.appendChild(segW);
        btn(row2, 'COPY PATH', function () { pathCopy(); });
        btn(row2, 'CLEAR PATH', function () { C.path = []; pathSave(); panelSync(); toast('PATH CLEARED'); });
        p.appendChild(row1); p.appendChild(row2);
        p._sync = function () { syncSpeed(); syncLens(); };
        document.body.appendChild(p);
        return (C.panel = p);
    }
    function panelSync() {
        var p = C.panel; if (!p) return;
        var show = C.on && !C.look && !C.play;
        p.classList.toggle('on', show);
        if (show && p._sync) p._sync();
        var kb = document.getElementById('ewCineKeyBtn'); if (kb) kb.textContent = '+ KEY (' + C.path.length + ')';
        var rb = document.getElementById('ewCineRecBtn'); if (rb) { rb.textContent = C.rec ? 'STOP REC' : 'RECORD'; rb.classList.toggle('hot', !!C.rec); }
        var r = document.getElementById('ewCineRec'); if (r) r.classList.toggle('on', !!(C.on && C.rec));
        var h = document.getElementById('ewCineHint');
        if (h) {
            var hOn = C.on && (C.look || C.play);
            h.classList.toggle('on', !!hOn);
            if (hOn) h.innerHTML = C.play ? '<b>ESC</b> STOP THE PATH' : '<b>WASD</b> FLY · <b>MOUSE</b> LOOK · <b>ESC</b> FREE THE MOUSE + PANEL · <b>F8</b> EXIT';
        }
    }

    /* ── THE HUD: every layer over the canvas fades out (opacity, never display: the canvas's box must not move) ── */
    function hudHide() {
        hudShow();
        var c = canvasEl(); if (!c) return;
        for (var e = c; e && e.parentElement && e !== document.body; e = e.parentElement) {
            var sibs = e.parentElement.children;
            for (var i = 0; i < sibs.length; i++) {
                var s = sibs[i];
                if (s === e || s === C.panel || s.id === 'ewScene' || s.id === 'ewCineToast' || s.id === 'ewCineRec' || s.id === 'ewCineHint' || s.tagName === 'SCRIPT' || s.tagName === 'STYLE' || s.tagName === 'LINK') continue;
                C.hidden.push([s, s.style.opacity, s.style.pointerEvents]);
                s.style.opacity = '0'; s.style.pointerEvents = 'none';
            }
        }
    }
    function hudShow() {
        C.hidden.forEach(function (r) { try { r[0].style.opacity = r[1]; r[0].style.pointerEvents = r[2]; } catch (e) {} });
        C.hidden = [];
    }

    /* ── on / off ── */
    function available() { return performance.now() - C.ctxAt < 800; }
    function enter(opts) {
        opts = opts || {};
        if (C.on) return true;
        if (!opts.force && !available()) return false;
        C.on = true; C.inited = false; C.vel = { x: 0, y: 0, z: 0 }; C.keys = {}; C.play = null;
        /* THE SCRIPTED EYE (2026-11-12, the story's cutscenes: EWScene below): `script` = a director drives the eye
           with pose(); no panel, no captured mouse, no keys of its own (the director owns skip), nothing kept or recorded */
        C.script = !!opts.script; C.pose = null;
        if (!C.script) panelBuild();
        hudHide();
        document.body.classList.add('ew-cine');
        if (!C.script) lockSet(true);
        panelSync();
        return true;
    }
    function exit() {
        if (!C.on) return;
        if (C.rec) recStop();
        C.on = false; C.play = null; C.keys = {};
        if (!C.script) lockSet(false);
        C.script = false; C.pose = null;
        hudShow();
        document.body.classList.remove('ew-cine');
        var cam = C.cam;
        if (cam && C.fov0 != null) { cam.fov = C.fov0; cam.updateProjectionMatrix(); }
        if (cam && C.far0 != null) { cam.far = C.far0; cam.updateProjectionMatrix(); }
        C.fov0 = null; C.far0 = null; C.cam = null;
        panelSync();
        /* the building takes its mouse back on the walker's next gesture; a fight never held it */
    }
    function lockSet(on) {
        var c = canvasEl();
        try {
            if (on) { if (c && document.pointerLockElement !== c && c.requestPointerLock) { var p = c.requestPointerLock(); if (p && typeof p.catch === 'function') p.catch(function () {}); } }
            else if (document.pointerLockElement) document.exitPointerLock();
        } catch (e) {}
    }

    /* ── THE FRAME: the renderer hands over its camera just before it draws (ctx: kind, unit = world units a metre, key) ── */
    var _eul = null, _q = null, _crv = null;
    function frame(cam, ctx) {
        C.ctxAt = performance.now();
        if (!C.on || !cam) return;
        ctx = ctx || {};
        var now = performance.now(), dt = C.last ? Math.min(0.1, (now - C.last) / 1000) : 0.016;
        C.last = now;
        if (ctx.key !== C.key || ctx.kind !== C.kind) { C.kind = ctx.kind || ''; C.key = ctx.key || ''; C.site = ctx.site || C.key; pathLoad(); panelSync(); }
        C.unit = ctx.unit > 0 ? ctx.unit : 1;
        if (!C.inited || C.cam !== cam) {
            if (!_eul) { _eul = new THREE.Euler(0, 0, 0, 'YXZ'); _q = new THREE.Quaternion(); }
            cam.updateMatrixWorld(true); cam.getWorldQuaternion(_q); _eul.setFromQuaternion(_q, 'YXZ');
            C.x = cam.position.x; C.y = cam.position.y; C.z = cam.position.z;
            C.yaw = C.tYaw = _eul.y; C.pitch = C.tPitch = _eul.x;
            C.fov = C.tFov = cam.fov; if (C.fov0 == null || C.cam !== cam) C.fov0 = cam.fov;
            if (C.far0 == null || C.cam !== cam) { C.far0 = cam.far; C.x0 = C.x; C.y0 = C.y; C.z0 = C.z; }
            C.cam = cam; C.inited = true;
            if (C.panel && C.panel._sync) C.panel._sync();
        }
        if (C.script) { var P = C.pose; if (P) { C.x = P.x; C.y = P.y; C.z = P.z; C.yaw = C.tYaw = P.yaw; C.pitch = C.tPitch = P.pitch; C.fov = C.tFov = P.fov; } }
        else if (C.play) playTick(now);
        else flyTick(dt);
        cam.position.set(C.x, C.y, C.z);
        cam.rotation.order = 'YXZ'; cam.rotation.set(C.pitch, C.yaw, 0);
        if (Math.abs(cam.fov - C.fov) > 1e-3) { cam.fov = C.fov; cam.updateProjectionMatrix(); }
        /* THE FAR PLANE (2026-10-07, mondo's black hole in the sky): the scene's far plane was sized for the eye where the game
           put it; flown out, the far side of the place and the sky's far bodies fell past it and were cut. The far plane grows by however far the eye has flown from where the free camera took over (never shrinks
           while flying; exit() puts the scene's own back). */
        if (C.far0 != null) {
            var nf = C.far0 + Math.hypot(C.x - C.x0, C.y - C.y0, C.z - C.z0);
            if (cam.far < nf) { cam.far = nf * 1.1; cam.updateProjectionMatrix(); }
        }
        cam.updateMatrixWorld(true);
    }
    function flyTick(dt) {
        var k = C.keys, V = C.vel, u = C.unit;
        var sp = C.speed * u;
        var mf = (k.w || k.arrowup ? 1 : 0) - (k.s || k.arrowdown ? 1 : 0), mr = (k.d || k.arrowright ? 1 : 0) - (k.a || k.arrowleft ? 1 : 0), mu = (k[' '] ? 1 : 0) - (k.shift ? 1 : 0);
        var n = Math.hypot(mf, mr) || 1, ease = Math.min(1, dt * 5);
        var fx = -Math.sin(C.yaw), fz = -Math.cos(C.yaw), rx = Math.cos(C.yaw), rz = -Math.sin(C.yaw);
        V.x += ((fx * mf + rx * mr) / n * sp - V.x) * ease; V.z += ((fz * mf + rz * mr) / n * sp - V.z) * ease; V.y += (mu * sp - V.y) * ease;
        C.x += V.x * dt; C.y += V.y * dt; C.z += V.z * dt;
        if (k.z) C.tFov = Math.max(12, C.tFov - 22 * dt);
        if (k.x) C.tFov = Math.min(90, C.tFov + 22 * dt);
        var le = Math.min(1, dt * 12);
        C.yaw += (C.tYaw - C.yaw) * le; C.pitch += (C.tPitch - C.pitch) * le;
        C.fov += (C.tFov - C.fov) * Math.min(1, dt * 6);
    }

    /* ── THE PATH (positions in metres: the same path serves the building's units and the board's) ── */
    function pathStoreKey() { return 'ew_cine_path:' + C.kind + ':' + C.key; }
    function pathLoad() { C.path = []; try { var j = JSON.parse(localStorage.getItem(pathStoreKey()) || 'null'); if (j && Array.isArray(j.keys)) C.path = j.keys; } catch (e) {} }
    function pathSave() { try { localStorage.setItem(pathStoreKey(), JSON.stringify(pathJson())); } catch (e) {} }
    function pathJson() { return { kind: C.kind, key: C.key, keys: C.path }; }
    function keyAdd() {
        if (!C.inited) return;
        var u = C.unit, r = function (v) { return Math.round(v * 1000) / 1000; };
        C.path.push({ p: [r(C.x / u), r(C.y / u), r(C.z / u)], yaw: r(C.tYaw), pitch: r(C.tPitch), fov: r(C.tFov), s: SEG_S });
        pathSave(); panelSync(); toast('KEY ' + C.path.length);
    }
    function keyUndo() { if (C.path.length) { C.path.pop(); pathSave(); panelSync(); toast(C.path.length + ' KEYS'); } }
    function pathCopy() {
        var txt = JSON.stringify(pathJson());
        var done = function () { toast('PATH COPIED · ' + C.path.length + ' KEYS'); };
        try { navigator.clipboard.writeText(txt).then(done, function () { download(new Blob([txt], { type: 'application/json' }), 'EW_PATH_' + safeName(C.key) + '.json'); }); }
        catch (e) { download(new Blob([txt], { type: 'application/json' }), 'EW_PATH_' + safeName(C.key) + '.json'); }
    }
    function play(path, opts) {
        opts = opts || {};
        var keys = (path && Array.isArray(path.keys)) ? path.keys : (Array.isArray(path) ? path : C.path);
        if (!C.on || keys.length < 2) { if (C.on) toast('ADD TWO KEYS OR MORE'); return false; }
        var u = C.unit, P = [], A = [], cum = [0];
        var yawPrev = keys[0].yaw || 0;
        for (var i = 0; i < keys.length; i++) {
            var k = keys[i], y = k.yaw || 0;
            while (y - yawPrev > Math.PI) y -= Math.PI * 2;
            while (y - yawPrev < -Math.PI) y += Math.PI * 2;
            yawPrev = y;
            P.push(new THREE.Vector3(k.p[0] * u, k.p[1] * u, k.p[2] * u));
            A.push(new THREE.Vector3(y, k.pitch || 0, k.fov || 45));
            if (i > 0) cum.push(cum[i - 1] + Math.max(0.1, +(keys[i - 1].s) || SEG_S));
        }
        C.play = { pos: new THREE.CatmullRomCurve3(P, false, 'centripetal'), ang: new THREE.CatmullRomCurve3(A, false, 'catmullrom', 0.5), cum: cum, total: cum[cum.length - 1], t0: performance.now(), rec: !!opts.record, onEnd: opts.onEnd || null, n: keys.length };
        C.keys = {}; C.vel = { x: 0, y: 0, z: 0 };
        if (C.play.rec && !C.rec) recStart();
        lockSet(false);
        panelSync();
        return true;
    }
    function playTick(now) {
        var Pl = C.play, T = (now - Pl.t0) / 1000;
        var x = Math.min(1, T / Pl.total), e = x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;   // one ease over the whole flight
        var s = e * Pl.total, seg = 0;
        while (seg < Pl.cum.length - 2 && s > Pl.cum[seg + 1]) seg++;
        var segLen = (Pl.cum[seg + 1] - Pl.cum[seg]) || 1, t = (seg + Math.min(1, Math.max(0, (s - Pl.cum[seg]) / segLen))) / (Pl.n - 1);
        var p = Pl.pos.getPoint(t), a = Pl.ang.getPoint(t);
        C.x = p.x; C.y = p.y; C.z = p.z; C.yaw = C.tYaw = a.x; C.pitch = C.tPitch = a.y; C.fov = C.tFov = a.z;
        if (T >= Pl.total + 0.4) {
            C.play = null;
            if (Pl.rec && C.rec) recStop();
            if (Pl.onEnd) { try { Pl.onEnd(); } catch (er) {} }
            panelSync();
        }
    }
    function stop() { if (C.play) { var r = C.play.rec; C.play = null; if (r && C.rec) recStop(); panelSync(); } }

    /* ── AFTER THE DRAW: the stills and the video's frame are read while the drawing buffer is still this frame's ── */
    function mirrorDraw(src, w, h) {
        var m = C.mirror || (C.mirror = document.createElement('canvas'));
        if (m.width !== w || m.height !== h) { m.width = w; m.height = h; }
        var g = m.getContext('2d');
        g.drawImage(src, 0, 0, w, h);
        return m;
    }
    function after(canvas) {
        if (!C.on || !canvas) return;
        if (C.rec) { try { var R = C.rec; mirrorDraw(canvas, R.w, R.h); } catch (e) { recFail(e); } }
        if (C.want.photo) {
            C.want.photo = false;
            var name = 'EW_' + safeName(C.key) + '_' + stamp() + '.png';
            try {
                var tmp = document.createElement('canvas'); tmp.width = canvas.width; tmp.height = canvas.height;
                tmp.getContext('2d').drawImage(canvas, 0, 0);
                tmp.toBlob(function (b) { if (b) { download(b, name); toast('PHOTO · ' + name); } else toast('THE PHOTO CAME BACK EMPTY'); }, 'image/png');
            } catch (e) { try { canvas.toBlob(function (b) { if (b) { download(b, name); toast('PHOTO · ' + name); } }, 'image/png'); } catch (e2) { toast('THE PHOTO FAILED'); } }
        }
        if (C.want.map) {
            C.want.map = false;
            var site = C.site || C.key;
            try {
                var W = 1600, H = 900, sw = canvas.width, sh = canvas.height, ar = W / H, cw = sw, ch = sw / ar;
                if (ch > sh) { ch = sh; cw = sh * ar; }
                var sh2 = document.createElement('canvas'); sh2.width = W; sh2.height = H;
                sh2.getContext('2d').drawImage(canvas, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, W, H);
                sh2.toBlob(function (b) {
                    if (!b) { toast('THE MAP SHOT CAME BACK EMPTY'); return; }
                    if (_urls[site]) { try { URL.revokeObjectURL(_urls[site]); } catch (e) {} }
                    delete _urls[site];
                    shotPut('v2:' + site, b).catch(function () {});
                    download(b, safeName(site) + '.jpg');
                    toast('MAP SHOT · ' + safeName(site) + '.jpg · R2 Assets/ui/mapshots/');
                }, 'image/jpeg', 0.88);
            } catch (e) { toast('THE MAP SHOT FAILED'); }
        }
    }

    /* ── THE VIDEO ── */
    function recMime() {
        if (typeof MediaRecorder === 'undefined') return null;
        var L = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'];
        for (var i = 0; i < L.length; i++) { try { if (MediaRecorder.isTypeSupported(L[i])) return L[i]; } catch (e) {} }
        return '';
    }
    function recStart() {
        if (C.rec) return;
        var cv = canvasEl(), mime = recMime();
        if (!cv || mime == null) { toast('THIS BROWSER CANNOT RECORD THE CANVAS'); return; }
        var sw = cv.width, sh = cv.height, k = Math.min(1, 1920 / Math.max(sw, sh));
        var w = Math.max(2, Math.round(sw * k / 2) * 2), h = Math.max(2, Math.round(sh * k / 2) * 2);
        try {
            var m = mirrorDraw(cv, w, h);
            var stream = m.captureStream(60);
            var mr = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 16000000 }) : new MediaRecorder(stream);
            var R = { mr: mr, chunks: [], w: w, h: h, t0: performance.now(), mime: mr.mimeType || mime || 'video/webm', tick: 0 };
            mr.ondataavailable = function (e) { if (e.data && e.data.size) R.chunks.push(e.data); };
            mr.onstop = function () {
                clearInterval(R.tick);
                var type = R.mime.split(';')[0], ext = /mp4/.test(type) ? 'mp4' : 'webm';
                var name = 'EW_' + safeName(C.key) + '_' + stamp() + '.' + ext;
                if (R.chunks.length) { download(new Blob(R.chunks, { type: type }), name); toast('VIDEO · ' + name); }
                else toast('THE VIDEO CAME BACK EMPTY');
            };
            mr.start(500);
            var lab = document.getElementById('ewCineRec');
            R.tick = setInterval(function () { if (lab) { var s = Math.floor((performance.now() - R.t0) / 1000); lab.textContent = '● REC ' + Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); } }, 250);
            if (lab) lab.textContent = '● REC 0:00';
            C.rec = R;
        } catch (e) { recFail(e); return; }
        panelSync();
    }
    function recStop() {
        var R = C.rec; if (!R) return;
        C.rec = null;
        try { if (R.mr.state !== 'inactive') R.mr.stop(); } catch (e) {}
        panelSync();
    }
    function recFail(e) { try { console.warn('[EWCine] the recording failed', e); } catch (x) {} var R = C.rec; C.rec = null; if (R) { clearInterval(R.tick); try { R.mr.stop(); } catch (x) {} } toast('THE RECORDING FAILED'); panelSync(); }
    function recToggle() { if (C.rec) recStop(); else recStart(); }

    /* ── INPUT: window capture listeners registered before the walk's and the board's, so nothing under the mode sees a key
       or a click while it is on ── */
    function inPanel(t) { return !!(t && t.closest && t.closest('#ewCinePanel')); }
    function typing(t) { return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)); }
    function onKeyDown(e) {
        if (C.on && C.script) return;   // THE SCRIPTED EYE: the director's own keys
        if (e.key === 'F8' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            if (C.on) exit(); else if (!enter()) return;
            e.preventDefault(); e.stopImmediatePropagation(); return;
        }
        if (!C.on) return;
        if (e.ctrlKey || e.metaKey || /^F\d+$/.test(e.key)) return;
        if (typing(e.target) && e.target.type !== 'range') { e.stopImmediatePropagation(); return; }   // the panel's number field types; the game under it never hears
        var k = (e.key || '').toLowerCase();
        e.stopImmediatePropagation();
        if (k !== 'tab') e.preventDefault();
        if (C.play) { if (k === 'escape' || k === 'enter') stop(); return; }
        if (MOVE[k]) { C.keys[k] = true; return; }
        if (e.repeat) return;
        /* a browser frees a locked mouse on Esc by itself and never sends the key; where the key does arrive with the
           mouse still held (a kiosk / an embedded view), it frees the mouse here, so Esc is never a dead key */
        if (k === 'escape') { if (locked()) lockSet(false); else if (performance.now() - C.freedAt > 400) exit(); return; }
        if (k === 'e') { lockSet(!locked()); return; }
        if (k === 'p') { C.want.photo = true; return; }
        if (k === 'm') { C.want.map = true; return; }
        if (k === 'r') { recToggle(); return; }
        if (k === 'k') { keyAdd(); return; }
        if (k === 'backspace') { keyUndo(); return; }
        if (k === 'enter') { play(null, {}); return; }
    }
    function onKeyUp(e) {
        if (!C.on || C.script) return;
        var k = (e.key || '').toLowerCase();
        C.keys[k] = false; if (k === 'shift') C.keys.shift = false;
        if (!typing(e.target)) e.stopImmediatePropagation();
    }
    function onMouse(e) {
        if (!C.on || C.script || inPanel(e.target)) return;
        if (e.type === 'mousemove' || e.type === 'pointermove') {
            if (e.type === 'mousemove' && locked() && !C.play) {
                var s = 0.0022 * (C.fov / 50);
                C.tYaw -= (e.movementX || 0) * s;
                C.tPitch = Math.max(-1.55, Math.min(1.55, C.tPitch - (e.movementY || 0) * s));
            }
            e.stopImmediatePropagation();
            return;
        }
        if (e.type === 'wheel') { C.speed = Math.max(1, Math.min(80, C.speed * (e.deltaY < 0 ? 1.2 : 1 / 1.2))); if (C.panel && C.panel._sync) C.panel._sync(); }
        if (e.type === 'mousedown' && e.button === 0 && !locked() && !C.play) lockSet(true);
        e.stopImmediatePropagation();
        if (e.cancelable) e.preventDefault();
    }
    function onLockChange() {
        if (!C.on || C.script) return;
        var was = C.look;
        C.look = locked();
        if (was && !C.look) { C.freedAt = performance.now(); C.keys = {}; }
        panelSync();
    }
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup', 'mousemove', 'pointermove'].forEach(function (t) { window.addEventListener(t, onMouse, true); });
    window.addEventListener('wheel', onMouse, { capture: true, passive: false });
    document.addEventListener('pointerlockchange', onLockChange);
    window.addEventListener('blur', function () { C.keys = {}; });

    return {
        get on() { return C.on; },
        get playing() { return !!C.play; },
        get recording() { return !!C.rec; },
        get script() { return !!(C.on && C.script); },
        get unit() { return C.unit; },
        /* THE SCRIPTED EYE: where the eye stands this frame, in WORLD units ({ x, y, z, yaw, pitch, fov }) */
        canvas: function () { return canvasEl(); },
        get unit() { return C.unit; },   // world units in a metre (a scene's `cam` shot is written in metres)
        pose: function (p) { if (C.on && C.script && p) C.pose = { x: +p.x || 0, y: +p.y || 0, z: +p.z || 0, yaw: +p.yaw || 0, pitch: +p.pitch || 0, fov: +p.fov || 45 }; },
        eye: function () { return { x: C.x, y: C.y, z: C.z, yaw: C.yaw, pitch: C.pitch, fov: C.fov, inited: !!C.inited }; },
        available: available,
        enter: enter, exit: exit,
        frame: frame, after: after,
        play: play, stop: stop,
        photo: function () { C.want.photo = true; }, mapShot: function () { C.want.map = true; },
        record: recToggle,
        path: function () { return pathJson(); },
        mapShotUrl: mapShotUrl
    };
})();
if (typeof window !== 'undefined') window.EWCine = EWCine;

/* ══ THE CUTSCENES (2026-11-12, mondo: "cinematic, think like a director in terms of shots, framing, composition, using the
   camera as a character, slow zoom ins, pans, dolleys ... should include subtitles, no voice audio yet").
   EWScene plays one data row (data.js STORY_CUTSCENES) on whatever the shared canvas is drawing, with THE SCRIPTED EYE
   (EWCine script mode). A row is a list of BEATS; a beat is ONE SHOT:
     { dur, shot: { look, h, az, el, dist, fov, track, to: { ...the same, where the move ends } }, say: { who, text },
       act: [{ at, do, ... }], slow: { scale, at, ms } }
   THE SHOT is written against SUBJECTS, never against world numbers, so the same row fits any party and any room:
     look = a ref the host resolves ('unit:<role>', 'tile:x,y', { mid: [ref, ref] }); h = how high on the subject the eye aims;
     az = where the eye stands round it in degrees (0 = south of it looking north, 90 = east of it, 180 = north, 270 = west);
     el = degrees above level; dist = how far back; fov = the lens. h, dist and over are in the host's unit (a battle host: BODIES, 1 = a standing body).
     from = a second subject: az then counts from the line subject -> that subject, so "from the party's side" or "over her
     shoulder" (`over` = how far behind that subject the eye stands) holds wherever the board put them.
   THE GRAMMAR (the spell camera's, approved 2026-11-10): a beat OPENS WITH A CUT; a move changes one thing (`to` names
   only what moves) and eases over the whole beat; nothing cuts away under a second.
   THE HOST (ctx) is the scene's hands: point(ref) -> { x, y, z } in world units, unit = world units per square,
   act(a) performs one action, slow(scale, ms), finish(skipped) leaves every body where the scene ends (a skipped scene
   lands exactly where a watched one does).
   THE WORDS: bottom centre, the speaker over the line, black with a white outline, two lines at most; a line holds for its
   reading time and a click / SPACE / ENTER moves on sooner. HOLD ESC skips the scene. Viewer-local: nothing on `state`,
   nothing relayed (story mode is VS-CPU; RULE #2 has nothing to mirror). Kill switch: window.EW_NO_CUTSCENES. ══ */
var EWScene = (function () {
    'use strict';
    if (typeof window === 'undefined') return null;
    var S = null;   // the scene that is playing
    var READ_S = 0.06, READ_MIN = 1.6, READ_PAD = 0.9, HURRY_MIN = 0.35, SKIP_HOLD_MS = 900;
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function readS(text) { return Math.max(READ_MIN, String(text || '').length * READ_S + READ_PAD); }
    function beatDur(b) { if (b.dur > 0) return +b.dur; return b.say ? readS(b.say.text) : 2.5; }
    function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function resolve(ctx, ref) {
        if (ref && typeof ref === 'object' && Array.isArray(ref.mid)) {
            var n = 0, o = { x: 0, y: 0, z: 0 };
            ref.mid.forEach(function (r) { var p = resolve(ctx, r); if (p) { o.x += p.x; o.y += p.y; o.z += p.z; n++; } });
            return n ? { x: o.x / n, y: o.y / n, z: o.z / n } : null;
        }
        try { return ctx.point(ref) || null; } catch (e) { return null; }
    }
    /* one end of a shot -> the eye's pose in world units */
    function poseOf(ctx, sh, P) {
        var u = ctx.unit || 1;
        var T = { x: P.x, y: P.y + (sh.h || 0) * u, z: P.z };
        var az = (sh.az || 0) * Math.PI / 180, el = (sh.el || 0) * Math.PI / 180, d = (sh.dist || 3) * u;
        /* `from` = another subject: az counts from the line subject -> that subject (0 = the eye on its side, looking back
           past it at the subject); `over` puts the eye that far BEHIND it (the over-the-shoulder), else `dist` stands */
        if (sh._F) { var fx = sh._F.x - P.x, fz = sh._F.z - P.z; if (fx || fz) { az += Math.atan2(fx, fz); if (sh.over != null) d = Math.hypot(fx, fz) + sh.over * u; } }
        var ex = T.x + d * Math.sin(az) * Math.cos(el), ey = T.y + d * Math.sin(el), ez = T.z + d * Math.cos(az) * Math.cos(el);
        var dx = T.x - ex, dy = T.y - ey, dz = T.z - ez;
        return { x: ex, y: ey, z: ez, yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)), fov: sh.fov || 40 };
    }
    /* THE CLEAR SCREEN: every page layer beside the canvas is held out of the picture while a scene plays (class
       .ew-scene-hid); the game goes on building HUD under it, so the sweep runs again a few times a second */
    function sweep() {
        var c = window.EWCine && window.EWCine.canvas ? window.EWCine.canvas() : null; if (!c) return;
        for (var e = c; e && e.parentElement && e !== document.body; e = e.parentElement) {
            var sibs = e.parentElement.children;
            for (var i = 0; i < sibs.length; i++) {
                var s = sibs[i];
                if (s === e || s.id === 'ewScene' || s.tagName === 'SCRIPT' || s.tagName === 'STYLE' || s.tagName === 'LINK' || s.classList.contains('ew-scene-hid')) continue;
                s.classList.add('ew-scene-hid');
            }
        }
    }
    function unsweep() { var l = document.querySelectorAll('.ew-scene-hid'); for (var i = 0; i < l.length; i++) l[i].classList.remove('ew-scene-hid'); }
    function mount() {
        var el = document.getElementById('ewScene');
        if (!el) { el = document.createElement('div'); el.id = 'ewScene'; document.body.appendChild(el); }
        el.innerHTML = '<div class="ew-scene-bar top"></div><div class="ew-scene-bar bot"></div>'
            /* THE DIALOGUE BOX (mondo 11-18, option B): the words wear map.js EWDlg's look (styles-base.css), the speaker's face on the left,
               the choices in their own window under YOU; `ew-dlg-own` = the scene keeps its own keys and timing (no typing) */
            + '<div class="ew-scene-sub ew-dlg ew-dlg-own" id="ewSceneSub"><div class="ew-dlg-band"><div class="ew-dlg-face none" id="ewSceneFace"><img alt=""></div>'
            + '<div class="ew-dlg-text"><div class="ew-scene-who ew-dlg-who" id="ewSceneWho"></div><div class="ew-scene-line ew-dlg-line" id="ewSceneLine"></div></div></div>'
            + '<div class="ew-scene-choice ew-dlg-opts" id="ewSceneChoice"></div></div>'
            + '<div class="ew-scene-skip" id="ewSceneSkip"><i id="ewSceneSkipFill"></i><span>HOLD ESC TO SKIP</span></div>'
            + '<div class="ew-scene-fade" id="ewSceneFade"></div>'
            + (devOn() ? '<div class="ew-scene-dev" id="ewSceneDev"><button type="button" data-dev="prev">\u25C2 PREV SHOT</button><button type="button" data-dev="next">NEXT SHOT \u25B8</button><button type="button" data-dev="note" class="note">N \u00B7 NOTE</button><span id="ewSceneDevAt"></span></div><div class="ew-scene-note" id="ewSceneNote"></div>' : '');
        if (devOn()) freePointer();   // the bar's buttons need the pointer
        void el.offsetWidth; el.classList.add('on');
        return el;
    }
    /* ══ THE CUTSCENE EDITOR'S NOTES BAR (2026-11-15, mondo: "a cutscene editor so I can change the dialogue easily and give
       notes"): with the editor's bar on (data.js sceneEdBarOn) a playing scene carries PREV SHOT / NEXT SHOT / N · NOTE and
       the shot's number. N freezes the scene's clock on that frame and opens the note box: a tag, the note, and the line
       itself (a changed line shows at once). Everything is filed by data.js (sceneEdNoteSet / sceneEdLineSet / sceneEdAddSet)
       against the SHIPPED row's beat (`_src`), so the shot number is the one the export names. ══ */
    /* the mouse for the bar and the note box. In the building a lock that just goes away is read as ESC (the pause menu), so
       the release goes through the renderer (hq.sceneFreePointer); on a battle board the pointer is already free. */
    function freePointer() { try { var TR = window.ThreeRenderer || (typeof ThreeRenderer !== 'undefined' ? ThreeRenderer : null); if (TR && TR.hq && TR.hq.sceneFreePointer) TR.hq.sceneFreePointer(); } catch (e) {} }
    function devOn() { try { return typeof window.sceneEdBarOn === 'function' && window.sceneEdBarOn(); } catch (e) { return false; } }
    function srcOf(i) { var b = S.row.beats[i]; return (b && b._src != null) ? b._src : i; }
    function shotsOf() { try { var r = window.storyCutsceneShipped && window.storyCutsceneShipped(S.row.id); if (r) return r.beats.length; } catch (e) {} return S.row.beats.length; }
    function devLabel() {
        var el = document.getElementById('ewSceneDevAt'); if (!el || !S) return;
        var b = S.row.beats[S.i];
        el.textContent = String(S.row.title || S.row.id || 'SCENE').toUpperCase() + ' \u00B7 SHOT ' + (srcOf(S.i) + 1) + (b && b._add != null ? ' (NEW LINE)' : '') + ' OF ' + shotsOf() + (S.paused ? ' \u00B7 PAUSED' : '');
    }
    function lineNow() { var b = S.row.beats[S.i]; if (!b || !b.say) return null; return (S.said && S.said[S.i] != null) ? S.said[S.i] : b.say.text; }
    function noteOpen() {
        if (!S || S.warm || S.note || !S.row.id) return;
        var box = document.getElementById('ewSceneNote'); if (!box) return;
        var b = S.row.beats[S.i], line = lineNow(), tags = window.SCENE_ED_TAGS || ['CAMERA', 'ACTING', 'TIMING', 'DIALOGUE', 'OTHER'];
        S.paused = true; S.pauseTick = performance.now(); S.note = { tag: tags[0] };
        freePointer();
        box.innerHTML = '<div class="ew-scene-note-hd">NOTE ON SHOT ' + (srcOf(S.i) + 1) + (line != null ? ' \u00B7 \u201C' + esc(line) + '\u201D' : '') + '</div>'
            + '<div class="ew-scene-note-tags">' + tags.map(function (t, k) { return '<button type="button" data-tag="' + t + '" class="' + (k === 0 ? 'sel' : '') + '">' + t + '</button>'; }).join('') + '</div>'
            + '<textarea id="ewSceneNoteText" rows="3" placeholder="What should change in this shot?"></textarea>'
            + (line != null ? '<div class="ew-scene-note-hd two">THE LINE (CHANGE IT HERE, IT SHOWS AT ONCE)</div><textarea id="ewSceneNoteLine" rows="2"></textarea>' : '')
            + '<div class="ew-scene-note-btns"><button type="button" data-note="cancel" class="back">\u25C2 CANCEL</button><button type="button" data-note="save" class="ok">SAVE AND RESUME \u25B8</button></div>';
        var ln = document.getElementById('ewSceneNoteLine'); if (ln) ln.value = line;
        box.classList.add('on'); devLabel();
        var ta = document.getElementById('ewSceneNoteText'); if (ta) { try { ta.focus(); } catch (e) {} }
    }
    function noteClose(save) {
        if (!S || !S.note) return;
        var box = document.getElementById('ewSceneNote'), ta = document.getElementById('ewSceneNoteText'), ln = document.getElementById('ewSceneNoteLine');
        if (save) {
            var b = S.row.beats[S.i], id = S.row.id, src = srcOf(S.i);
            try {
                if (ta && ta.value.trim() && window.sceneEdNoteSet) window.sceneEdNoteSet(id, src, null, S.note.tag, ta.value.trim());
                var was = lineNow();
                if (ln && b.say && ln.value.trim() && ln.value !== was) {
                    var txt = ln.value.replace(/\s*\n\s*/g, ' ');
                    if (b._add != null) window.sceneEdAddSet(id, src, b._add, b.say.who, txt); else window.sceneEdLineSet(id, src, txt, false);
                    S.said = S.said || {}; S.said[S.i] = txt; sayShow({ who: b.say.who, text: txt });
                }
            } catch (e) { console.warn('[SCENE] the note was not filed', e); }
        }
        if (box) { box.classList.remove('on'); box.innerHTML = ''; }
        S.note = null; S.paused = false; devLabel();
    }
    function devStep(d) {
        if (!S || S.warm || S.note) return;
        var j = Math.max(0, Math.min(S.row.beats.length - 1, S.i + d)); if (j === S.i && d > 0) return;
        S.now = performance.now(); var fd = document.getElementById('ewSceneFade'); if (fd) fd.classList.remove('on');
        beatStart(j);
    }
    function devClick(e) {
        var t = e.target && e.target.closest ? e.target : null; if (!t) return false;
        if (!t.closest('#ewSceneDev') && !t.closest('#ewSceneNote')) return false;
        if (e.type !== 'click') return true;
        var bd = t.closest('[data-dev]'), bn = t.closest('[data-note]'), bt = t.closest('[data-tag]');
        if (bd) { var k = bd.getAttribute('data-dev'); if (k === 'note') noteOpen(); else devStep(k === 'prev' ? -1 : 1); }
        else if (bn) noteClose(bn.getAttribute('data-note') === 'save');
        else if (bt && S.note) { S.note.tag = bt.getAttribute('data-tag'); var all = document.querySelectorAll('#ewSceneNote [data-tag]'); for (var i = 0; i < all.length; i++) all[i].classList.toggle('sel', all[i] === bt); }
        return true;
    }
    function sayShow(say) {
        var box = document.getElementById('ewSceneSub'); if (!box) return;
        if (!say || !say.text) { box.classList.remove('on'); return; }
        document.getElementById('ewSceneWho').textContent = say.who || '';
        document.getElementById('ewSceneLine').textContent = say.text;
        /* the speaker's face (a story character's own model portrait; none for a name the cast does not know) */
        if (box._who !== (say.who || '')) {
            box._who = say.who || '';
            var fc = document.getElementById('ewSceneFace'); if (fc) { fc.classList.add('none'); var fi = fc.querySelector('img'); if (fi) fi.removeAttribute('src'); }
            try { if (say.who && window.EWDlg && window.ewDlgFace) window.EWDlg.face(box, function (late) { return window.ewDlgFace({ name: say.who }, late); }, 2500); } catch (e) {}
        }
        box.classList.add('on');
    }
    /* THE CHOICE BOX (2026-11-13, scene F: "she asks if you want your door open or closed. Player can choose open or closed in
       a pop up dialogue box"): a beat with `choice: { options: [{ label, ... }] }` shows its options under the line and HOLDS
       on its shot until one is picked (click, or LEFT / RIGHT then ENTER, or 1 / 2); the host's choose(choice, option) files
       the pick. A skip never passes a choice that was not answered: it lands on that beat. */
    function choiceShow(c, sel) {
        var box = document.getElementById('ewSceneChoice'), sub = document.getElementById('ewSceneSub'); if (!box) return;
        if (!c) { box.innerHTML = ''; if (sub) sub.classList.remove('pick'); return; }
        var yf = ''; try { yf = (window.ewDlgYouFace && window.ewDlgYouFace()) || ''; } catch (e) { yf = ''; }
        box.innerHTML = '<div class="ew-dlg-you"><span class="ew-dlg-you-face' + (yf ? '' : ' none') + '">' + (yf ? '<img alt="" src="' + esc(yf) + '">' : '') + '</span><b>YOU</b></div>'
            + c.options.map(function (o, i) { return '<button type="button" data-i="' + i + '" class="ew-dlg-opt' + (i === sel ? ' sel' : '') + '"><span class="ew-dlg-key">' + (i + 1) + '</span><span class="ew-dlg-lab">' + esc(o.label) + '</span></button>'; }).join('');
        if (sub) sub.classList.add('pick');
    }
    function pick(i) {
        if (!S || !S.choice) return;
        var b = S.row.beats[S.i], o = b.choice && b.choice.options[i]; if (!o) return;
        try { if (S.ctx.choose) S.ctx.choose(b.choice, o, i); } catch (e) { console.warn('[SCENE] the choice was not filed', e); }
        S.picked[S.i] = true; S.choice = null; choiceShow(null);
        S.now = performance.now(); S.dur = Math.max(0.05, (S.now - S.t0) / 1000);
    }
    function beatStart(i) {
        var b = S.row.beats[i]; S.i = i; S.t0 = S.now; S.dur = beatDur(b); S.fired = {}; S.slowed = false; S.fadeDone = false;
        S.choice = null; choiceShow(null);
        if (b.choice && Array.isArray(b.choice.options) && b.choice.options.length && !S.picked[i]) { S.choice = { sel: 0, at: S.now }; }
        var sh = b.shot || S.lastShot || { look: null };
        S.lastShot = sh;
        S.sh = sh; S.to = sh.to ? Object.assign({}, sh, sh.to, { to: null }) : null;
        sh._F = sh.from != null ? resolve(S.ctx, sh.from) : null; if (S.to) S.to._F = sh._F;
        S.P0 = sh.look != null ? resolve(S.ctx, sh.look) : null;
        S.P1 = (S.to && S.to.look != null) ? resolve(S.ctx, S.to.look) : S.P0;
        sayShow((b.say && S.said && S.said[i] != null) ? { who: b.say.who, text: S.said[i] } : b.say);
        devLabel();
        if (S.choice) choiceShow(b.choice, 0);
        try { if (S.ctx.beat) S.ctx.beat(b, i); } catch (e) {}
    }
    function tick() {
        if (!S) return;
        S.raf = window.requestAnimationFrame(tick);
        S.now = performance.now();
        if (S.paused) { S.t0 += S.now - S.pauseTick; S.pauseTick = S.now; }   // THE NOTE BOX is open: the scene's clock stands still
        /* THE WARM-UP (2026-11-13, mondo: "it was a little laggy, especially the first part"): a scene opens on black with
           its first frame already being drawn under it, and only starts its clock once the frames run smooth (12 in a row
           under 45 ms, 0.4 s at least, 3 s at most): the board's first hitches (shaders, models, the HUD) pass unseen */
        if (S.warm) {
            var wdt = S.now - (S.warmLast || S.now); S.warmLast = S.now;
            S.warmOk = (wdt > 0 && wdt < 45) ? S.warmOk + 1 : 0;
            var wel = S.now - S.warm;
            if ((S.warmOk >= 12 && wel > 400) || wel > 3000) { S.warm = 0; var fd = document.getElementById('ewSceneFade'); if (fd) fd.classList.remove('on'); }
            S.t0 = S.now;
        }
        var b = S.row.beats[S.i], T = (S.now - S.t0) / 1000;
        /* the actions and the slow motion of this beat, each once */
        if (!S.warm) (b.act || []).forEach(function (a, k) { if (!S.fired[k] && T >= (a.at || 0)) { S.fired[k] = true; try { S.ctx.act(a); } catch (e) { console.warn('[SCENE] action failed', a && a.do, e); } } });
        /* `fade` = the second of the beat the picture goes to black (false = it comes back) */
        if (!S.warm && b.fade != null && !S.fadeDone && (b.fade === false || T >= b.fade)) { S.fadeDone = true; var fde = document.getElementById('ewSceneFade'); if (fde) fde.classList.toggle('on', b.fade !== false); }
        if (b.slow && !S.slowed && T >= (b.slow.at || 0)) { S.slowed = true; try { if (S.ctx.slow) S.ctx.slow(b.slow.scale || 0.25, b.slow.ms || 1200); } catch (e) {} }
        /* the eye */
        var sh = S.sh, k = ease(T / Math.max(0.01, S.dur));
        var P = S.P0;
        if (sh && sh.track && sh.look != null) { var p2 = resolve(S.ctx, sh.look); if (p2) P = S.P0 = p2; }
        /* a shot may be a PLACED camera, `cam: [x, y, z, yawDeg, pitchDeg, fov]` in the room's metres (the HQ scenes: the
           storyboard's own frames), moving to `to.cam` over the beat */
        if (sh && sh.cam && window.EWCine && window.EWCine.script) {
            var c0 = sh.cam, c1 = (sh.to && sh.to.cam) || c0, cu = window.EWCine.unit || 1, D2 = Math.PI / 180;
            var cl = function (i) { return lerp(c0[i], (c1[i] != null) ? c1[i] : c0[i], k); };
            window.EWCine.pose({ x: cl(0) * cu, y: cl(1) * cu, z: cl(2) * cu, yaw: cl(3) * D2, pitch: cl(4) * D2, fov: cl(5) || 40 });
        } else if (P && window.EWCine && window.EWCine.script) {
            var a0 = poseOf(S.ctx, sh, P), pose = a0;
            if (S.to) {
                var mixed = { _F: sh._F, over: (sh.over != null) ? lerp(sh.over, (S.to.over != null) ? S.to.over : sh.over, k) : null, h: lerp(sh.h || 0, S.to.h || 0, k), az: lerp(sh.az || 0, S.to.az || 0, k), el: lerp(sh.el || 0, S.to.el || 0, k), dist: lerp(sh.dist || 3, S.to.dist || 3, k), fov: lerp(sh.fov || 40, S.to.fov || 40, k) };
                var Pm = S.P1 ? { x: lerp(P.x, S.P1.x, k), y: lerp(P.y, S.P1.y, k), z: lerp(P.z, S.P1.z, k) } : P;
                pose = poseOf(S.ctx, mixed, Pm);
            }
            window.EWCine.pose(pose);
        }
        if (S.now - (S.sweptAt || 0) > 250) { S.sweptAt = S.now; sweep(); }
        /* the skip */
        if (S.skipAt) { var f = Math.min(1, (S.now - S.skipAt) / SKIP_HOLD_MS); var fill = document.getElementById('ewSceneSkipFill'); if (fill) fill.style.width = (f * 100) + '%';
            if (f >= 1) {
                /* a choice not yet answered is never skipped: the skip lands on its beat (every action on the way is done at once) */
                var ci = -1; for (var j = S.i; j < S.row.beats.length; j++) { if (S.row.beats[j].choice && !S.picked[j]) { ci = j; break; } }
                if (ci < 0) { end(true); return; }
                S.skipAt = 0; if (fill) fill.style.width = '0'; var skE = document.getElementById('ewSceneSkip'); if (skE) skE.classList.remove('on');
                if (ci > S.i) {
                    for (var q = S.i; q < ci; q++) (S.row.beats[q].act || []).forEach(function (a, k2) { if (q === S.i && S.fired[k2]) return; try { S.ctx.act(a); } catch (e) {} });
                    if (S.warm) { S.warm = 0; var fd2 = document.getElementById('ewSceneFade'); if (fd2) fd2.classList.remove('on'); }
                    beatStart(ci); return;
                }
            } }
        if (!S.warm && T >= S.dur && !S.choice && !S.paused) { if (S.i + 1 < S.row.beats.length) beatStart(S.i + 1); else end(false); }   // (a paused scene never cuts on: a slow frame could carry it past its time before the note box froze the clock)
    }
    function hurry() { if (!S || S.warm || S.choice) return; if ((S.now - S.t0) / 1000 < HURRY_MIN) return; var b = S.row.beats[S.i]; if (b.hold) return; S.dur = Math.min(S.dur, (S.now - S.t0) / 1000); }
    function onKey(e) {
        if (!S) return;
        var k = (e.key || '').toLowerCase();
        if (e.ctrlKey || e.metaKey || /^f\d+$/.test(k)) return;
        /* THE NOTE BOX is being typed in: the keys are its own (ESC cancels, SHIFT+ENTER saves); nothing reaches the game */
        if (S.note) { e.stopImmediatePropagation(); if (e.type === 'keydown' && k === 'escape') { e.preventDefault(); noteClose(false); } else if (e.type === 'keydown' && k === 'enter' && e.shiftKey) { e.preventDefault(); noteClose(true); } return; }
        e.stopImmediatePropagation(); e.preventDefault();
        if (e.type === 'keydown' && !e.repeat && !S.warm && document.getElementById('ewSceneDev')) {
            if (k === 'n') { noteOpen(); return; }
            if (!S.choice && (k === 'arrowleft' || k === 'arrowright')) { devStep(k === 'arrowleft' ? -1 : 1); return; }
        }
        if (e.type === 'keydown') {
            if (S.choice && !S.warm) {
                var n = S.row.beats[S.i].choice.options.length;
                if (k === 'arrowleft' || k === 'arrowup' || k === 'a' || k === 'w') { S.choice.sel = (S.choice.sel + n - 1) % n; choiceShow(S.row.beats[S.i].choice, S.choice.sel); }
                else if (k === 'arrowright' || k === 'arrowdown' || k === 'd' || k === 's' || k === 'tab') { S.choice.sel = (S.choice.sel + 1) % n; choiceShow(S.row.beats[S.i].choice, S.choice.sel); }
                else if (!e.repeat && (k === ' ' || k === 'enter' || k === 'e') && performance.now() - S.choice.at > 400) pick(S.choice.sel);   // E too (mondo 11-15: the key that talks is the key that answers)
                else if (/^[1-9]$/.test(k) && +k <= n) pick(+k - 1);
                return;
            }
            if (k === 'escape') { if (!S.skipAt) { S.skipAt = performance.now(); var sk = document.getElementById('ewSceneSkip'); if (sk) sk.classList.add('on'); } return; }
            if (!e.repeat && (k === ' ' || k === 'enter' || k === 'e')) hurry();   // E turns the line too
        } else if (k === 'escape') { S.skipAt = 0; var s2 = document.getElementById('ewSceneSkip'); if (s2) s2.classList.remove('on'); var fl = document.getElementById('ewSceneSkipFill'); if (fl) fl.style.width = '0'; }
    }
    function onClick(e) {
        if (!S) return;
        if (devClick(e)) { e.stopImmediatePropagation(); return; }   // the notes bar and the note box take their own clicks
        if (S.note) { e.stopImmediatePropagation(); return; }
        e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
        if (S.choice) { var cb = (e.type === 'click' && e.target && e.target.closest) ? e.target.closest('#ewSceneChoice button') : null; if (cb && !S.warm) pick(+cb.getAttribute('data-i')); return; }
        if (e.type === 'mousedown' && e.button === 0) hurry();
    }
    function end(skipped) {
        var s = S; if (!s) return; S = null;
        if (s.raf) window.cancelAnimationFrame(s.raf);
        try { if (s.ctx.finish) s.ctx.finish(!!skipped); } catch (e) { console.warn('[SCENE] finish failed', e); }
        try { if (window.EWCine && window.EWCine.script) window.EWCine.exit(); } catch (e) {}
        var el = document.getElementById('ewScene');
        if (el) { el.classList.remove('on'); setTimeout(function () { if (!S && el.parentNode) el.parentNode.removeChild(el); }, 520); }
        document.body.classList.remove('ew-scene');
        unsweep();
        try { if (s.onEnd) s.onEnd(!!skipped); } catch (e) { console.error('[SCENE] onEnd failed', e); }
    }
    function play(row, ctx, onEnd) {
        if (S) return false;
        if (window.EW_NO_CUTSCENES || !row || !Array.isArray(row.beats) || !row.beats.length || !ctx || !window.EWCine) return false;
        if (!window.EWCine.enter({ force: true, script: true })) return false;
        mount();
        document.body.classList.add('ew-scene');
        S = { row: row, ctx: ctx, onEnd: onEnd || null, i: 0, now: performance.now(), t0: 0, dur: 1, fired: {}, skipAt: 0, raf: 0, lastShot: null, picked: {}, choice: null };
        if (row.warm !== false) { S.warm = performance.now(); S.warmOk = 0; var fd = document.getElementById('ewSceneFade'); if (fd) { fd.style.transition = 'none'; fd.classList.add('on'); void fd.offsetWidth; fd.style.transition = ''; } }
        beatStart(0);
        /* PLAY FROM HERE (the cutscene editor): the scene opens on that shot, every action before it done at once; a scene
           of the same chain that plays before OR after it (the opening's drop-off before the ride, the foyer after it) is
           skipped the way ESC skips it. It holds until EWScene.from(null) (map.js _sedRunEnd): a slow load never loses it. */
        var F = startAt;
        if (F && F.id === row.id && !F.done) {
            F.done = true;   // it stays up: the scenes of the chain that follow it are skipped too (the editor asked for this one scene)
            var j = -1; for (var q = 0; q < row.beats.length; q++) { var bq = row.beats[q]; if (((bq._src != null) ? bq._src : q) >= F.beat) { j = q; break; } }
            if (j > 0) { for (var p = 0; p < j; p++) (row.beats[p].act || []).forEach(function (a) { try { ctx.act(a); } catch (e) {} }); beatStart(j); }
        } else if (F && F.chain && F.chain.indexOf(row.id) >= 0) { S.skipAt = performance.now() - SKIP_HOLD_MS - 5; }
        S.raf = window.requestAnimationFrame(tick);
        return true;
    }
    var startAt = null;
    window.addEventListener('keydown', onKey, true);
    window.addEventListener('keyup', onKey, true);
    ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup'].forEach(function (t) { window.addEventListener(t, onClick, true); });
    return {
        play: play,
        stop: function () { end(true); },
        next: function () { if (!S) return; S.now = performance.now(); if (S.i + 1 < S.row.beats.length) beatStart(S.i + 1); else end(false); },   // dev: step a beat
        get on() { return !!S; },
        pick: function (i) { pick(i | 0); },   // dev: answer the choice on screen
        from: function (id, beat, chain) { startAt = id ? { id: id, beat: beat | 0, chain: chain || null, at: performance.now() } : null; },   // the editor's PLAY FROM HERE (the next play of that scene)
        note: function () { noteOpen(); }, noteClose: function (save) { noteClose(!!save); }, step: function (d) { devStep(d < 0 ? -1 : 1); },
        state: function () { return S ? { id: S.row.id || '', beat: S.i, shot: srcOf(S.i) + 1, of: S.row.beats.length, t: ((S.paused ? S.pauseTick : performance.now()) - S.t0) / 1000, dur: S.dur, choice: !!S.choice, paused: !!S.paused, note: !!S.note } : null; }
    };
})();
if (typeof window !== 'undefined') window.EWScene = EWScene;

/* ══ THE SHOT RECORDER (2026-10-18, mondo: "a tool that snapshots/records the current camera orientation for clicking on a
   unit and facing towards them. basically i want to frame the shot myself for different scenarios like being in the air
   and the target on the ground or vice versa or far away vs close etc so you can get an idea of how the camera is supposed
   to look. let me export them all at once so you can take it and apply it").
   F7 (or SHOTS in the battle pause menu) opens the panel; it frames the PAIR the last target pick framed (battle.js
   _ewShotRecApi: clicking a unit on your turn, the attack / spell / item target lists).
     FRAME IT: the recorder takes the board's camera (after every sync, like EWCine) and orbits a pivot: LEFT-DRAG orbits,
       RIGHT-DRAG (or SHIFT + left) pans the pivot across the screen, the WHEEL dollies, SHIFT + wheel sets the lens;
       W A S D move the pivot level with the ground, R / F raise / lower it, Q / E orbit, T / G pitch, Z / X lens. The
       sliders read and set the same pose. GAME SHOT puts the menu camera's own solve for the pair back as the start.
       Off = the game's own camera again (nothing on the board's rig was touched).
     RECORD SHOT (ENTER): the frame now — the eye, the gaze, the lens, the pair (bodies, gap, height gap, who flies), each
       body's place on screen, the same numbers for the game's own solve, and a small picture. TRY puts a recorded
       shot's framing (its angle off the caster→target line, pitch, distance, look point along the pair) on the pair on
       screen now, to check one rule across scenarios.
     MOVE UNITS (VS-CPU only): click a unit, then a free tile; ▲ / ▼ lift a flyer — staging the scenarios.
     EXPORT ALL: one JSON with every shot (pictures inside), for the thread that applies them.
   Kept in this browser (localStorage `ew_shot_rec_v1`). Viewer-local, nothing on `state`, nothing relayed (RULE #2). ══ */
var EWShots = (function () {
    'use strict';
    if (typeof window === 'undefined') return null;
    var STORE = 'ew_shot_rec_v1', D2R = Math.PI / 180, R2D = 180 / Math.PI;
    var S = {
        open: false, frame: false, place: false, hold: null, grid: true, hudOff: false, hidden: [],
        shots: [], pose: null, cur: null, cam: null, fov0: null, far0: null, keys: {}, drag: null,
        want: null, panel: null, gridEl: null, last: 0, tick: 0, clearArm: 0, seq: 0
    };
    var MOVEK = { w: 1, a: 1, s: 1, d: 1, r: 1, f: 1, q: 1, e: 1, t: 1, g: 1, z: 1, x: 1 };

    function api() { return window._ewShotRecApi || null; }
    function ts() { var a = api(); return (a && a.tileSize()) || 64; }
    function cam3() { return (typeof ThreeCamera !== 'undefined' && ThreeCamera.getCamera) ? ThreeCamera.getCamera() : null; }
    function canvasEl() {
        var c = document.getElementById('threeCanvas');
        if (!c && typeof ThreeRenderer !== 'undefined' && ThreeRenderer.getCanvas) { try { c = ThreeRenderer.getCanvas(); } catch (e) {} }
        return c || null;
    }
    function inBattle() { return typeof state !== 'undefined' && state && state.phase === 'battle'; }
    function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function r3(v) { return Math.round(v * 1000) / 1000; }
    function r1(v) { return Math.round(v * 10) / 10; }
    function wrap180(a) { return ((((a + 180) % 360) + 360) % 360) - 180; }
    function wrap360(a) { return ((a % 360) + 360) % 360; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function stamp() { var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()); }
    function toast(msg) {
        var t = document.getElementById('ewShotsToast');
        if (!t) { t = el('div', 'ew-cine-toast'); t.id = 'ewShotsToast'; document.body.appendChild(t); }
        t.textContent = msg; t.classList.add('on');
        clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2600);
    }
    function download(blob, name) {
        var a = document.createElement('a'), url = URL.createObjectURL(blob);
        a.href = url; a.download = name; a.style.display = 'none';
        document.body.appendChild(a); a.click();
        setTimeout(function () { try { URL.revokeObjectURL(url); a.remove(); } catch (e) {} }, 4000);
    }

    /* ── the board rig's basis (ThreeCamera.sync): tilt 0 = straight down, 90 = level, past 90 = up; yaw 0 looks at −Z ── */
    function dirOf(yaw, tilt) { var t = tilt * D2R, y = yaw * D2R; return [-Math.sin(t) * Math.sin(y), -Math.cos(t), -Math.sin(t) * Math.cos(y)]; }
    function upOf(yaw, tilt) { var t = tilt * D2R, y = yaw * D2R; return [-Math.cos(t) * Math.sin(y), Math.sin(t), -Math.cos(t) * Math.cos(y)]; }
    function rightOf(yaw) { var y = yaw * D2R; return [Math.cos(y), 0, -Math.sin(y)]; }
    function angOf(g) { return { yaw: wrap360(Math.atan2(-g[0], -g[2]) * R2D), tilt: Math.acos(clamp(-g[1], -1, 1)) * R2D }; }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function len(a) { return Math.hypot(a[0], a[1], a[2]); }

    /* ── the pair frame: from the caster's feet, u = caster → target on the ground, r = the caster's right as it faces
       the target, up = world up; heights are tiles (one elevation level = one tile) ── */
    function pairFrame(pr) {
        var T = ts(), A = pr.attacker.body, B = pr.target.body;
        var lx = B.x - A.x, lz = B.z - A.z, L = Math.hypot(lx, lz);
        var u = L > T * 0.05 ? [lx / L, 0, lz / L] : null;
        return {
            T: T, A: A, B: B, L: L, u: u,
            Af: [A.x, A.foot, A.z], Bf: [B.x, B.foot, B.z],
            Ac: [A.x, (A.foot + A.top) / 2, A.z], Bc: [B.x, (B.foot + B.top) / 2, B.z],
            mid: [(A.x + B.x) / 2, ((A.foot + A.top) / 2 + (B.foot + B.top) / 2) / 2, (A.z + B.z) / 2]
        };
    }
    function frameAxes(F, g) {
        var u = F.u;
        if (!u) { var h = Math.hypot(g[0], g[2]) || 1; u = [g[0] / h, 0, g[2] / h]; }
        return { u: u, r: [-u[2], 0, u[0]] };
    }
    function relOf(F, ax, p) { var d = sub(p, F.Af); return [r3(dot(d, ax.u) / F.T), r3(dot(d, ax.r) / F.T), r3(d[1] / F.T)]; }

    var _tc = null, _v = null;
    function project(eye, look, up, fov, aspect, p) {
        if (typeof THREE === 'undefined') return null;
        if (!_tc) { _tc = new THREE.PerspectiveCamera(45, 1, 1, 1e7); _v = new THREE.Vector3(); }
        _tc.fov = fov; _tc.aspect = aspect; _tc.updateProjectionMatrix();
        _tc.position.set(eye[0], eye[1], eye[2]); _tc.up.set(up[0], up[1], up[2]); _tc.lookAt(look[0], look[1], look[2]);
        _tc.updateMatrixWorld(true);
        _v.set(p[0], p[1], p[2]).project(_tc);
        var g = sub(look, eye), behind = dot(sub(p, eye), g) <= 0;
        return [r3((_v.x + 1) / 2), r3((1 - _v.y) / 2), behind];
    }
    function bodyOnScreen(eye, look, up, fov, aspect, b) {
        var f = project(eye, look, up, fov, aspect, [b.x, b.foot, b.z]), h = project(eye, look, up, fov, aspect, [b.x, b.top, b.z]);
        if (!f || !h) return null;
        var inside = function (q) { return !q[2] && q[0] >= 0 && q[0] <= 1 && q[1] >= 0 && q[1] <= 1; };
        return { feet: [f[0], f[1]], head: [h[0], h[1]], heightFrac: r3(Math.abs(f[1] - h[1])), inFrame: inside(f) && inside(h), behindCamera: f[2] || h[2] };
    }
    /* one framing, described against the pair: eye + gaze + lens → angles off the line, offsets, distances, the screen */
    function describe(eye, g, up, fov, aspect, pr) {
        var T = ts(), a = angOf(g), out = {
            eye: [r3(eye[0] / T), r3(eye[1] / T), r3(eye[2] / T)], gaze: [r3(g[0]), r3(g[1]), r3(g[2])],
            yaw: r1(a.yaw), tilt: r1(a.tilt), fov: r1(fov), aspect: r3(aspect)
        };
        if (!pr) return out;
        var F = pairFrame(pr), ax = frameAxes(F, g);
        var lineYaw = wrap360(Math.atan2(-ax.u[0], -ax.u[2]) * R2D);
        var tLook = Math.max(T * 0.25, dot(sub(F.mid, eye), g));
        var look = [eye[0] + g[0] * tLook, eye[1] + g[1] * tLook, eye[2] + g[2] * tLook];
        var dl = sub(look, F.Af), along = dot(dl, ax.u);
        var frac = F.L > T * 0.5 ? along / F.L : null;
        var heightAtLook = F.A.foot + (frac == null ? 0 : clamp(frac, 0, 1) * (F.B.foot - F.A.foot));
        out.lineYaw = r1(lineYaw);
        out.swing = r1(wrap180(a.yaw - lineYaw));   // + = the camera's gaze turned clockwise (seen from above) off caster → target
        out.eyeRel = relOf(F, ax, eye);             // [along the line, to the caster's right, up] tiles from the caster's feet
        out.eyeSide = out.eyeRel[1] > 0.05 ? 'right' : (out.eyeRel[1] < -0.05 ? 'left' : 'behind');
        out.eyeAboveAttackerFeet = r3((eye[1] - F.A.foot) / T);
        out.eyeAboveTargetFeet = r3((eye[1] - F.B.foot) / T);
        out.lookRel = relOf(F, ax, look);
        out.lookAlongFrac = frac == null ? null : r3(frac);   // 0 = the caster, 1 = the target
        out.lookUpFromFeetLine = r3((look[1] - heightAtLook) / T);
        out.lookDist = r3(tLook / T);
        out.distToAttacker = r3(len(sub(F.Ac, eye)) / T);
        out.distToTarget = r3(len(sub(F.Bc, eye)) / T);
        out.screen = {
            attacker: bodyOnScreen(eye, look, up, fov, aspect, F.A),
            target: bodyOnScreen(eye, look, up, fov, aspect, F.B)
        };
        /* the board rig's own terms (battle.js camera.moveTo): focal tile + height, zoom = baseDist / distance */
        var bd = (typeof ThreeCamera !== 'undefined' && ThreeCamera.getBaseDist) ? ThreeCamera.getBaseDist() : 0;
        out.moveTo = { x: r3((look[0] - T / 2) / T), y: r3((look[2] - T / 2) / T), elevZ: r3(look[1]), zoom: bd > 0 ? r3(bd / tLook) : null, tilt: r1(a.tilt), yaw: r1(a.yaw), fov: r1(fov) };
        return out;
    }
    function scenario(pr) {
        var T = ts(), F = pairFrame(pr), gap = F.L / T, dh = (F.B.foot - F.A.foot) / T;
        var range = gap <= 1.5 ? 'adjacent' : gap <= 3.5 ? 'close' : gap <= 6.5 ? 'mid' : 'far';
        var height = dh <= -0.75 ? 'attacker above' : dh >= 0.75 ? 'target above' : 'level';
        var tags = [range, height];
        if (pr.attacker.airborne) tags.push('attacker in the air');
        if (pr.target.airborne) tags.push('target in the air');
        if (pr.target.kind !== 'enemy') tags.push('target ' + pr.target.kind);
        if (pr.context && pr.context.menu && pr.context.menu !== 'unit') tags.push(pr.context.menu + ' menu');
        return {
            tags: tags, gapTiles: r3(gap), heightGapTiles: r3(dh), gap3dTiles: r3(len(sub(F.Bc, F.Ac)) / T),
            attacker: sideOut(pr.attacker), target: sideOut(pr.target), context: pr.context
        };
    }
    function sideOut(s) {
        var T = ts(), o = { kind: s.kind, tile: [s.x, s.y], feetTiles: r3(s.footTiles), bodyTiles: r3(s.heightTiles) };
        if (s.id != null) { o.id = s.id; o.race = s.race; o.name = s.name; o.player = s.player; o.z = s.z; o.canFly = s.canFly; o.airborne = s.airborne; o.groundTiles = r3(s.groundTiles || 0); }
        return o;
    }
    function autoOut(pr) {
        var a = api(); if (!a || !pr) return null;
        var p = a.autoPose(pr); if (!p) return null;
        var g = dirOf(p.yaw, p.tilt), eye = [p.focal[0] - g[0] * p.dist, p.focal[1] - g[1] * p.dist, p.focal[2] - g[2] * p.dist];
        var c = cam3(), fov = c ? c.fov : 45, aspect = c ? c.aspect : 16 / 9;
        var d = describe(eye, g, upOf(p.yaw, p.tilt), fov, aspect, pr);
        d.solver = { focal: [r3(p.focal[0] / ts()), r3(p.focal[1] / ts()), r3(p.focal[2] / ts())], zoom: r3(p.zoom), tilt: r1(p.tilt), yaw: r1(p.yaw) };
        return d;
    }

    /* ── the store ──
       THE PICTURES IN INDEXEDDB (2026-10-20, mondo's UI Maker said "the browser storage is full"): each shot's picture (a
       400 px JPEG data URL, tens of KB) sat inside `ew_shot_rec_v1`, so a few dozen shots took a big share of the ~5 MB of
       localStorage the whole site shares. The pictures now live in IndexedDB `ew_shot_rec` (store `thumbs`, key = the
       shot's n); localStorage keeps the rest of each shot. A picture still in the localStorage copy MOVES (on load, and a
       few seconds after the page opens): IndexedDB first, and the copy drops a picture only once IndexedDB holds it
       (S.inIdb). No IndexedDB = the pictures stay in localStorage, as before. */
    var _tdb = null;
    S.inIdb = {};
    function thumbDb() {
        if (_tdb) return _tdb;
        _tdb = new Promise(function (ok, no) {
            if (typeof indexedDB === 'undefined' || !indexedDB) { no(new Error('no IndexedDB')); return; }
            var q = indexedDB.open('ew_shot_rec', 1);
            q.onupgradeneeded = function () { if (!q.result.objectStoreNames.contains('thumbs')) q.result.createObjectStore('thumbs'); };
            q.onsuccess = function () { ok(q.result); };
            q.onerror = function () { no(q.error); };
        });
        _tdb.catch(function () {});
        return _tdb;
    }
    function thumbsPut(list) {   // [[n, picture]...] in one transaction → true once IndexedDB holds them all
        return thumbDb().then(function (db) {
            return new Promise(function (ok) {
                var t = db.transaction('thumbs', 'readwrite'), st = t.objectStore('thumbs');
                list.forEach(function (p) { st.put(p[1], p[0]); });
                t.oncomplete = function () { list.forEach(function (p) { S.inIdb[p[0]] = 1; }); ok(true); };
                t.onerror = t.onabort = function () { ok(false); };
            });
        }).catch(function () { return false; });
    }
    function thumbsGet(ns) {   // → { n: picture } for the ones IndexedDB has
        return thumbDb().then(function (db) {
            return new Promise(function (ok) {
                var t = db.transaction('thumbs', 'readonly'), st = t.objectStore('thumbs'), out = {};
                ns.forEach(function (n) { var q = st.get(n); q.onsuccess = function () { if (typeof q.result === 'string') { out[n] = q.result; S.inIdb[n] = 1; } }; });
                t.oncomplete = function () { ok(out); };
                t.onerror = t.onabort = function () { ok(out); };
            });
        }).catch(function () { return {}; });
    }
    function thumbsDel(ns) {
        ns.forEach(function (n) { delete S.inIdb[n]; });
        if (ns.length) thumbDb().then(function (db) { var st = db.transaction('thumbs', 'readwrite').objectStore('thumbs'); ns.forEach(function (n) { st.delete(n); }); }).catch(function () {});
    }
    /* the pictures in the localStorage copy move to IndexedDB, the rest come back from it */
    function thumbsSync() {
        var inl = [], want = [];
        S.shots.forEach(function (s) { if (s.n == null) return; if (s.thumb) inl.push([s.n, s.thumb]); else want.push(s.n); });
        return (inl.length ? thumbsPut(inl) : Promise.resolve(false)).then(function (moved) {
            if (moved) save();   // the copy without them, now that IndexedDB holds them
            return want.length ? thumbsGet(want) : {};
        }).then(function (got) {
            var n = 0;
            S.shots.forEach(function (s) { if (!s.thumb && got[s.n]) { s.thumb = got[s.n]; n++; } });
            if (n && S.open) listRender();
        });
    }
    function load() {
        try { var j = JSON.parse(localStorage.getItem(STORE) || 'null'); if (j && Array.isArray(j.shots)) { S.shots = j.shots; S.seq = j.seq || S.shots.length; } } catch (e) {}
        S.thumbsDone = false;
        S.thumbsP = thumbsSync().then(function () { S.thumbsDone = true; }, function () { S.thumbsDone = true; });
    }
    function save() {
        var rows = S.shots.map(function (s) { if (!s.thumb || !S.inIdb[s.n]) return s; var c = {}; for (var k in s) if (k !== 'thumb') c[k] = s[k]; return c; });
        try { localStorage.setItem(STORE, JSON.stringify({ seq: S.seq, shots: rows })); return; } catch (e) {}
        try {
            localStorage.setItem(STORE, JSON.stringify({ seq: S.seq, shots: S.shots.map(function (s) { var c = {}; for (var k in s) if (k !== 'thumb') c[k] = s[k]; return c; }) }));
            toast('BROWSER STORAGE FULL · PICTURES KEPT UNTIL RELOAD · EXPORT SOON');
        } catch (e2) { toast('BROWSER STORAGE FULL · EXPORT NOW'); }
    }
    /* pictures still in the localStorage copy move out even when the panel never opens (a few seconds in, or at once when
       the UI Maker finds the storage full: window._ewShotsThumbsOut, a promise) */
    function thumbsOut() {
        try { var raw = localStorage.getItem(STORE); if (!S.shots.length && raw && raw.indexOf('"thumb":"data:') >= 0) load(); } catch (e) {}
        return S.thumbsP || Promise.resolve();
    }
    window._ewShotsThumbsOut = thumbsOut;
    setTimeout(thumbsOut, 6000);

    /* ── FRAME IT: the pose (pivot world px, yaw, tilt, distance px, lens) ── */
    function poseFromCam(c) {
        c.updateMatrixWorld(true);
        var v = new THREE.Vector3(); c.getWorldDirection(v);
        var g = [v.x, v.y, v.z], eye = [c.position.x, c.position.y, c.position.z], a = angOf(g);
        var pr = api() && api().pair(), d = ts() * 8;
        if (pr) { var F = pairFrame(pr), t = dot(sub(F.mid, eye), g); if (t > ts()) d = t; }
        return { p: [eye[0] + g[0] * d, eye[1] + g[1] * d, eye[2] + g[2] * d], yaw: a.yaw, tilt: a.tilt, dist: d, fov: c.fov };
    }
    function poseCopy(p) { return { p: p.p.slice(), yaw: p.yaw, tilt: p.tilt, dist: p.dist, fov: p.fov }; }
    function frameSet(on) {
        on = !!on;
        if (on === S.frame) return;
        if (on && window.EWCine && window.EWCine.on) window.EWCine.exit();
        if (on && S.place) placeSet(false);
        var c = cam3();
        if (on) {
            if (!c) { toast('NO 3D CAMERA HERE'); return; }
            S.pose = poseFromCam(c); S.cur = poseCopy(S.pose); S.cam = c; S.fov0 = c.fov; S.far0 = c.far; S.keys = {};
        } else {
            if (c && S.fov0 != null) { c.fov = S.fov0; c.updateProjectionMatrix(); }
            if (c && S.far0 != null) { c.far = S.far0; c.updateProjectionMatrix(); }
            S.fov0 = S.far0 = null; S.cam = null; S.drag = null; S.keys = {};
        }
        S.frame = on;
        document.body.classList.toggle('ew-shots-frame', on);
        sync();
    }
    function frame(c) {
        if (!S.frame || !c) return;
        if (window.EWCine && window.EWCine.on) return;
        if (S.cam !== c) { S.cam = c; S.fov0 = c.fov; S.far0 = c.far; }
        var now = performance.now(), dt = S.last ? Math.min(0.1, (now - S.last) / 1000) : 0.016;
        S.last = now;
        var P = S.pose, k = S.keys, T = ts();
        var mf = (k.w ? 1 : 0) - (k.s ? 1 : 0), mr = (k.d ? 1 : 0) - (k.a ? 1 : 0), mu = (k.r ? 1 : 0) - (k.f ? 1 : 0);
        if (mf || mr || mu) {
            var sp = T * Math.max(2, P.dist / T * 0.6) * dt, y = P.yaw * D2R;
            var fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y);
            P.p[0] += (fx * mf + rx * mr) * sp; P.p[2] += (fz * mf + rz * mr) * sp; P.p[1] += mu * sp;
        }
        if (k.q) P.yaw = wrap360(P.yaw + 70 * dt);
        if (k.e) P.yaw = wrap360(P.yaw - 70 * dt);
        if (k.t) P.tilt = clamp(P.tilt + 40 * dt, 2, 170);
        if (k.g) P.tilt = clamp(P.tilt - 40 * dt, 2, 170);
        if (k.z) P.fov = clamp(P.fov - 20 * dt, 10, 90);
        if (k.x) P.fov = clamp(P.fov + 20 * dt, 10, 90);
        var C = S.cur, e = Math.min(1, dt * 14);
        for (var i = 0; i < 3; i++) C.p[i] += (P.p[i] - C.p[i]) * e;
        C.yaw = wrap360(C.yaw + wrap180(P.yaw - C.yaw) * e);
        C.tilt += (P.tilt - C.tilt) * e; C.dist += (P.dist - C.dist) * e; C.fov += (P.fov - C.fov) * e;
        var g = dirOf(C.yaw, C.tilt), up = upOf(C.yaw, C.tilt);
        c.position.set(C.p[0] - g[0] * C.dist, C.p[1] - g[1] * C.dist, C.p[2] - g[2] * C.dist);
        c.up.set(up[0], up[1], up[2]);
        c.lookAt(C.p[0], C.p[1], C.p[2]);
        if (Math.abs(c.fov - C.fov) > 1e-3) { c.fov = C.fov; c.updateProjectionMatrix(); }
        if (S.far0 != null && c.far < C.dist * 6) { c.far = C.dist * 6; c.updateProjectionMatrix(); }
        c.updateMatrixWorld(true);
        if (now - S.tick > 120) { S.tick = now; slidersSync(); }
    }
    function gameShot() {
        var a = api(), pr = a && a.pair();
        if (!pr) { toast('NO PAIR · CLICK A UNIT ON YOUR TURN'); return; }
        if (!S.frame) { a.reframe(); return; }
        var p = a.autoPose(pr);
        if (!p) { toast('THE GAME HAS NO SHOT FOR THIS PAIR'); return; }
        S.pose = { p: p.focal.slice(), yaw: p.yaw, tilt: p.tilt, dist: p.dist, fov: S.fov0 != null ? S.fov0 : S.pose.fov };
        sync();
    }
    /* TRY: a recorded framing on the pair on screen now (same angle off the line, pitch, distance and look point) */
    function tryShot(shot) {
        var a = api(), pr = a && a.pair(), f = shot && shot.framed;
        if (!pr) { toast('NO PAIR · CLICK A UNIT ON YOUR TURN'); return; }
        if (!f || f.swing == null) { toast('THAT SHOT HAS NO PAIR TO COPY'); return; }
        if (!S.frame) frameSet(true);
        if (!S.frame) return;
        var F = pairFrame(pr), T = F.T, ax = frameAxes(F, dirOf(f.yaw, f.tilt));
        var lineYaw = wrap360(Math.atan2(-ax.u[0], -ax.u[2]) * R2D);
        var along = (f.lookAlongFrac != null && F.L > T * 0.5) ? f.lookAlongFrac * F.L : f.lookRel[0] * T;
        var frac = F.L > T * 0.5 ? along / F.L : 0;
        var hy = F.A.foot + clamp(frac, 0, 1) * (F.B.foot - F.A.foot) + f.lookUpFromFeetLine * T;
        var look = [F.Af[0] + ax.u[0] * along + ax.r[0] * f.lookRel[1] * T, hy, F.Af[2] + ax.u[2] * along + ax.r[2] * f.lookRel[1] * T];
        S.pose = { p: look, yaw: wrap360(lineYaw + f.swing), tilt: f.tilt, dist: f.lookDist * T, fov: f.fov };
        sync();
        toast('TRYING · ' + (shot.name || ('SHOT ' + shot.n)));
    }

    /* ── RECORD ── */
    function record() {
        var c = cam3();
        if (!c || !inBattle()) { toast('OPEN A BATTLE FIRST'); return; }
        c.updateMatrixWorld(true);
        var v = new THREE.Vector3(); c.getWorldDirection(v);
        var a = api(), pr = a && a.pair();
        var g = [v.x, v.y, v.z], eye = [c.position.x, c.position.y, c.position.z], up = [c.up.x, c.up.y, c.up.z];
        var nameIn = document.getElementById('ewShotsName'), noteIn = document.getElementById('ewShotsNote');
        S.seq++;
        var shot = {
            n: S.seq, at: new Date().toISOString(),
            source: S.frame ? 'framed' : 'game',
            name: '', note: noteIn ? noteIn.value.trim() : '',
            view: { width: (canvasEl() || {}).clientWidth || 0, height: (canvasEl() || {}).clientHeight || 0 },
            tileSize: ts(),
            framed: describe(eye, g, up, c.fov, c.aspect, pr)
        };
        if (pr) { shot.scenario = scenario(pr); shot.game = autoOut(pr); }
        shot.name = (nameIn && nameIn.value.trim()) || (shot.scenario ? shot.scenario.tags.slice(0, 4).join(' · ') : 'no pair') + (shot.source === 'game' ? ' (game shot)' : '');
        S.shots.push(shot);
        if (nameIn) nameIn.value = '';
        if (noteIn) noteIn.value = '';
        save(); listRender();
        S.want = function (cv) {
            try {
                var w = 400, h = Math.max(2, Math.round(w * cv.height / Math.max(1, cv.width)));
                var m = document.createElement('canvas'); m.width = w; m.height = h;
                m.getContext('2d').drawImage(cv, 0, 0, w, h);
                shot.thumb = m.toDataURL('image/jpeg', 0.78);
                if (shot.n != null) thumbsPut([[shot.n, shot.thumb]]).then(function (ok) { if (ok) save(); });
                save(); listRender();
            } catch (e) {}
        };
        toast('SHOT ' + shot.n + ' RECORDED' + (pr ? '' : ' · NO PAIR'));
    }
    function after(canvas) {
        if (!S.want || !canvas) return;
        var f = S.want; S.want = null;
        f(canvas);
    }
    function exportAll() {
        if (!S.shots.length) { toast('NO SHOTS YET'); return; }
        if (S.thumbsP && !S.thumbsDone) { S.thumbsP.then(exportAll); return; }   // the pictures are still coming back from IndexedDB
        var out = {
            kind: 'entropy-wars-camera-shots', version: 1, exportedAt: new Date().toISOString(),
            build: window._EW_BUILD_TOKEN || '', count: S.shots.length,
            conventions: {
                units: 'tiles (1 tile = tileSize world px; 1 elevation level = 1 tile of height)',
                tiltYaw: 'the board rig (ThreeCamera.sync): tilt 0 = straight down, 90 = level, >90 looks up; yaw 0 looks toward -Z (up the board rows), degrees',
                swing: 'camera yaw minus the caster->target line yaw, -180..180; + turns the gaze clockwise seen from above',
                eyeRel_lookRel: '[along caster->target, to the caster\'s right as it faces the target, up] from the caster\'s feet',
                lookAlongFrac: '0 = the caster, 1 = the target (null when the pair shares a tile)',
                screen: 'x 0..1 left->right, y 0..1 top->bottom; heightFrac = feet-to-head share of the frame height',
                moveTo: 'the same frame in battle.js camera.moveTo terms (focal tile x/y, elevZ px, zoom = baseDist/distance); fov must match too',
                game: 'what the menu camera (_menuShotPose) solves for the same pair at record time',
                source: '"framed" = mondo framed it by hand, "game" = the game\'s own shot recorded as is'
            },
            shots: S.shots
        };
        download(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }), 'EW_CAMERA_SHOTS_' + stamp() + '.json');
        toast('EXPORTED ' + S.shots.length + ' SHOTS');
    }

    /* ── MOVE UNITS (staging) ── */
    function placeSet(on) {
        on = !!on;
        if (on && !(api() && api().canStage())) { toast('MOVING UNITS WORKS IN VS-CPU ONLY'); on = false; }
        if (on && S.frame) frameSet(false);
        S.place = on; S.hold = null;
        document.body.classList.toggle('ew-shots-place', on);
        sync();
    }
    function placeClick(e) {
        var a = api(); if (!a || typeof ThreeRenderer === 'undefined' || !ThreeRenderer.pickAtScreen) return;
        var hit = ThreeRenderer.pickAtScreen(e.clientX, e.clientY);
        if (!hit) return;
        if (hit.unitId != null && hit.unitId !== S.hold) { S.hold = hit.unitId; sync(); return; }
        if (S.hold == null) return;
        var why = a.place(S.hold, hit.tileX, hit.tileY);
        if (why) toast(why.toUpperCase());
        sync();
    }
    function liftHeld(dz) {
        var a = api(); if (!a) return;
        var uid = S.hold;
        if (uid == null) { var pr = a.pair(); if (pr && pr.unit) uid = pr.unit.id; }
        if (uid == null) { toast('CLICK A UNIT FIRST'); return; }
        var why = a.lift(uid, dz);
        if (why) toast(why.toUpperCase());
        sync();
    }

    /* ── THE HUD toggle and the framing grid ── */
    function hudSet(off) {
        S.hidden.forEach(function (r) { try { r[0].style.opacity = r[1]; } catch (e) {} });
        S.hidden = [];
        S.hudOff = !!off;
        if (!S.hudOff) return;
        var c = canvasEl(); if (!c) return;
        for (var n = c; n && n.parentElement && n !== document.body; n = n.parentElement) {
            var sibs = n.parentElement.children;
            for (var i = 0; i < sibs.length; i++) {
                var s = sibs[i];
                if (s === n || s === S.panel || s === S.gridEl || s.id === 'ewShotsToast' || /^(SCRIPT|STYLE|LINK)$/.test(s.tagName)) continue;
                S.hidden.push([s, s.style.opacity]); s.style.opacity = '0';
            }
        }
    }
    function gridSync() {
        var show = S.open && S.grid && inBattle();
        if (!S.gridEl && show) {
            S.gridEl = el('div', 'ew-shots-grid');
            for (var i = 0; i < 6; i++) S.gridEl.appendChild(el('i', i < 2 ? 'v' : i < 4 ? 'h' : (i === 4 ? 'cx' : 'cy')));
            document.body.appendChild(S.gridEl);
        }
        if (!S.gridEl) return;
        S.gridEl.style.display = show ? 'block' : 'none';
        var c = canvasEl();
        if (show && c) { var b = c.getBoundingClientRect(); S.gridEl.style.left = b.left + 'px'; S.gridEl.style.top = b.top + 'px'; S.gridEl.style.width = b.width + 'px'; S.gridEl.style.height = b.height + 'px'; }
    }

    /* ── THE PANEL ── */
    var _sl = {};
    function panelBuild() {
        if (S.panel) return S.panel;
        var p = el('div', 'ew-shots-panel'); p.id = 'ewShotsPanel';
        var head = el('div', 'ew-shots-head');
        head.appendChild(el('b', null, 'SHOT RECORDER'));
        var x = el('button', 'ew-cine-btn', '✕'); x.addEventListener('click', function () { close(); }); head.appendChild(x);
        p.appendChild(head);
        /* drag the panel by its title bar anywhere on screen (mondo: "let me drag the shots panel since i feel like it
           was messing up my framing"); the spot is kept in this browser */
        var place = function (l, t) {
            var w = p.offsetWidth || 380, hh = p.offsetHeight || 200;
            l = Math.max(0, Math.min(window.innerWidth - Math.min(w, 120), l));
            t = Math.max(0, Math.min(window.innerHeight - 40, t));
            p.style.left = l + 'px'; p.style.top = t + 'px'; p.style.right = 'auto';
            return [l, t];
        };
        try { var sp = JSON.parse(localStorage.getItem(STORE + ':pos') || 'null'); if (sp && sp.length === 2) setTimeout(function () { place(sp[0], sp[1]); }, 0); } catch (e) {}
        head.addEventListener('pointerdown', function (e) {
            if (e.button !== 0 || (e.target && e.target.closest && e.target.closest('button'))) return;
            var r = p.getBoundingClientRect(), ox = e.clientX - r.left, oy = e.clientY - r.top, last = null;
            try { head.setPointerCapture(e.pointerId); } catch (er) {}
            var mv = function (ev) { last = place(ev.clientX - ox, ev.clientY - oy); };
            var up = function () {
                head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); head.removeEventListener('pointercancel', up);
                if (last) { try { localStorage.setItem(STORE + ':pos', JSON.stringify(last)); } catch (er) {} }
            };
            head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up); head.addEventListener('pointercancel', up);
            e.preventDefault();
        });
        var pair = el('div', 'ew-shots-pair'); pair.id = 'ewShotsPair'; p.appendChild(pair);
        function btn(row, label, fn, id) { var b = el('button', 'ew-cine-btn', label); if (id) b.id = id; b.addEventListener('click', function (e) { e.preventDefault(); fn(); b.blur(); }); row.appendChild(b); return b; }
        var r1w = el('div', 'ew-cine-row');
        btn(r1w, 'FRAME IT', function () { frameSet(!S.frame); }, 'ewShotsFrame');
        btn(r1w, 'GAME SHOT', gameShot);
        btn(r1w, 'GRID', function () { S.grid = !S.grid; sync(); }, 'ewShotsGrid');
        btn(r1w, 'HUD', function () { hudSet(!S.hudOff); sync(); }, 'ewShotsHud');
        p.appendChild(r1w);
        var sls = el('div', 'ew-shots-sliders'); sls.id = 'ewShotsSliders';
        function slider(key, label, min, max, step, get, set, fmt) {
            var w = el('label', 'ew-cine-sl'), s = el('input'), v = el('em');
            s.type = 'range'; s.min = min; s.max = max; s.step = step;
            w.appendChild(el('span', null, label)); w.appendChild(s); w.appendChild(v); sls.appendChild(w);
            s.addEventListener('input', function () { if (S.pose) { set(+s.value); v.textContent = fmt(+s.value); } });
            _sl[key] = function () { if (!S.pose) return; var val = get(); if (document.activeElement !== s) s.value = val; v.textContent = fmt(val); };
        }
        slider('yaw', 'ORBIT', 0, 360, 1, function () { return S.pose.yaw; }, function (v) { S.pose.yaw = v; }, function (v) { return Math.round(v) + '°'; });
        slider('tilt', 'PITCH', 2, 170, 1, function () { return S.pose.tilt; }, function (v) { S.pose.tilt = v; }, function (v) { return Math.round(v) + '°'; });
        slider('dist', 'DISTANCE', 0.5, 40, 0.1, function () { return S.pose.dist / ts(); }, function (v) { S.pose.dist = v * ts(); }, function (v) { return (+v).toFixed(1); });
        slider('fov', 'LENS', 10, 90, 1, function () { return S.pose.fov; }, function (v) { S.pose.fov = v; }, function (v) { return Math.round(v) + '°'; });
        slider('h', 'HEIGHT', -4, 12, 0.05, function () { return S.pose.p[1] / ts(); }, function (v) { S.pose.p[1] = v * ts(); }, function (v) { return (+v).toFixed(2); });
        p.appendChild(sls);
        var r2w = el('div', 'ew-cine-row');
        var nm = el('input', 'ew-shots-in'); nm.id = 'ewShotsName'; nm.placeholder = 'NAME (blank = the scenario)'; nm.maxLength = 80;
        var nt = el('input', 'ew-shots-in'); nt.id = 'ewShotsNote'; nt.placeholder = 'NOTE'; nt.maxLength = 400;
        r2w.appendChild(nm); r2w.appendChild(nt); p.appendChild(r2w);
        var r3w = el('div', 'ew-cine-row');
        var rec = btn(r3w, '● RECORD SHOT', record); rec.classList.add('ew-shots-rec');
        btn(r3w, 'EXPORT ALL', exportAll, 'ewShotsExport');
        btn(r3w, 'CLEAR ALL', function () {
            if (!S.shots.length) return;
            if (performance.now() - S.clearArm > 2500) { S.clearArm = performance.now(); toast('PRESS CLEAR ALL AGAIN TO DELETE ' + S.shots.length + ' SHOTS'); return; }
            S.clearArm = 0; thumbsDel(S.shots.map(function (s) { return s.n; })); S.shots = []; save(); listRender(); toast('ALL SHOTS DELETED');
        });
        p.appendChild(r3w);
        var r4w = el('div', 'ew-cine-row'); r4w.id = 'ewShotsStage';
        btn(r4w, 'MOVE UNITS', function () { placeSet(!S.place); }, 'ewShotsPlace');
        btn(r4w, '▲ FLY UP', function () { liftHeld(1); });
        btn(r4w, '▼ FLY DOWN', function () { liftHeld(-1); });
        var hl = el('span', 'ew-shots-held'); hl.id = 'ewShotsHeld'; r4w.appendChild(hl);
        p.appendChild(r4w);
        var list = el('div', 'ew-shots-list'); list.id = 'ewShotsList'; p.appendChild(list);
        document.body.appendChild(p);
        S.panel = p;
        listRender();
        return p;
    }
    function slidersSync() { for (var k in _sl) _sl[k](); }
    function pairText() {
        var a = api(), pr = a && a.pair();
        if (!pr) return 'NO PAIR · CLICK A UNIT ON YOUR TURN';
        var sc = scenario(pr), A = pr.attacker, B = pr.target;
        var nm = function (s) { return s.id != null ? (s.name || s.race) : s.kind.toUpperCase(); };
        return nm(A) + ' (' + A.x + ',' + A.y + ')' + (A.airborne ? ' ✈' : '') + '  →  ' + nm(B) + ' (' + B.x + ',' + B.y + ')' + (B.airborne ? ' ✈' : '')
            + '\nGAP ' + sc.gapTiles.toFixed(1) + ' · HEIGHT ' + (sc.heightGapTiles >= 0 ? '+' : '') + sc.heightGapTiles.toFixed(1) + ' · ' + sc.tags.join(' · ');
    }
    function sync() {
        var p = S.panel; if (!p) return;
        p.classList.toggle('on', S.open);
        var t = document.getElementById('ewShotsPair'); if (t) t.textContent = pairText();
        var fb = document.getElementById('ewShotsFrame'); if (fb) { fb.classList.toggle('hot', S.frame); fb.textContent = S.frame ? 'FRAMING · STOP' : 'FRAME IT'; }
        var gb = document.getElementById('ewShotsGrid'); if (gb) gb.classList.toggle('hot', S.grid);
        var hb = document.getElementById('ewShotsHud'); if (hb) hb.classList.toggle('hot', S.hudOff);
        var sl = document.getElementById('ewShotsSliders'); if (sl) sl.style.display = S.frame ? '' : 'none';
        var st = document.getElementById('ewShotsStage'); if (st) st.style.display = (api() && api().canStage()) ? '' : 'none';
        var pb = document.getElementById('ewShotsPlace'); if (pb) pb.classList.toggle('hot', S.place);
        var hl = document.getElementById('ewShotsHeld');
        if (hl) {
            var u = S.hold != null && typeof state !== 'undefined' ? (state.units || []).find(function (q) { return q.id === S.hold; }) : null;
            hl.textContent = S.place ? (u ? 'HOLDING ' + String(u.race || '').toUpperCase() + ' · CLICK A TILE' : 'CLICK A UNIT') : '';
        }
        var eb = document.getElementById('ewShotsExport'); if (eb) eb.textContent = 'EXPORT ALL (' + S.shots.length + ')';
        if (S.frame) slidersSync();
        gridSync();
    }
    function listRender() {
        var L = document.getElementById('ewShotsList'); if (!L) return;
        L.textContent = '';
        for (var i = S.shots.length - 1; i >= 0; i--) (function (shot, idx) {
            var row = el('div', 'ew-shots-item');
            var im = el('div', 'ew-shots-thumb'); if (shot.thumb) im.style.backgroundImage = 'url(' + shot.thumb + ')';
            row.appendChild(im);
            var mid = el('div', 'ew-shots-meta');
            var nm = el('input', 'ew-shots-in'); nm.value = shot.name || ''; nm.maxLength = 80;
            nm.addEventListener('change', function () { shot.name = nm.value.trim(); save(); });
            mid.appendChild(nm);
            var f = shot.framed || {};
            mid.appendChild(el('div', 'ew-shots-sub', '#' + shot.n + ' · ' + (shot.source === 'game' ? 'GAME' : 'FRAMED')
                + (f.swing != null ? ' · SWING ' + f.swing + '° · PITCH ' + f.tilt + '° · ' + f.lookDist + ' TILES' : '')));
            if (shot.note) mid.appendChild(el('div', 'ew-shots-sub', shot.note));
            row.appendChild(mid);
            var bs = el('div', 'ew-shots-acts');
            var tb = el('button', 'ew-cine-btn', 'TRY'); tb.addEventListener('click', function () { tryShot(shot); tb.blur(); }); bs.appendChild(tb);
            var db = el('button', 'ew-cine-btn', '✕'); db.addEventListener('click', function () { S.shots.splice(S.shots.indexOf(shot), 1); thumbsDel([shot.n]); save(); listRender(); }); bs.appendChild(db);
            row.appendChild(bs);
            L.appendChild(row);
        })(S.shots[i], i);
        var eb = document.getElementById('ewShotsExport'); if (eb) eb.textContent = 'EXPORT ALL (' + S.shots.length + ')';
    }

    /* ── open / close ── */
    var _iv = 0;
    function open() {
        if (!inBattle()) { toast('THE SHOT RECORDER WORKS IN A BATTLE'); return false; }
        if (window.EWCine && window.EWCine.on) window.EWCine.exit();
        if (!S.shots.length) load();
        panelBuild();
        S.open = true; sync();
        clearInterval(_iv); _iv = setInterval(function () { if (!S.open) return; if (!inBattle()) { close(); return; } var t = document.getElementById('ewShotsPair'); if (t) t.textContent = pairText(); gridSync(); }, 300);
        return true;
    }
    function close() {
        if (!S.open) return;
        frameSet(false); placeSet(false); hudSet(false);
        S.open = false; clearInterval(_iv); sync();
    }

    /* ── INPUT: window capture listeners, so while FRAME IT / MOVE UNITS is on the board under them never hears a click ── */
    function inPanel(t) { return !!(t && t.closest && t.closest('#ewShotsPanel')); }
    function typing(t) { return !!(t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)); }
    function onKeyDown(e) {
        if (e.key === 'F7' && !e.ctrlKey && !e.metaKey && !e.altKey) {
            if (S.open) close(); else if (!open()) return;
            e.preventDefault(); e.stopImmediatePropagation(); return;
        }
        if (!S.open || e.ctrlKey || e.metaKey || /^F\d+$/.test(e.key)) return;
        if (typing(e.target) && e.target.type !== 'range') { if (e.key === 'Enter') { e.preventDefault(); record(); } e.stopImmediatePropagation(); return; }
        if (!S.frame && !S.place) return;
        var k = (e.key || '').toLowerCase();
        if (k === 'escape') { e.preventDefault(); e.stopImmediatePropagation(); if (S.frame) frameSet(false); else placeSet(false); return; }
        if (k === 'enter') { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) record(); return; }
        if (S.frame) {
            e.stopImmediatePropagation();
            if (k !== 'tab') e.preventDefault();
            if (MOVEK[k]) S.keys[k] = true;
        }
    }
    function onKeyUp(e) {
        if (!S.frame) return;
        var k = (e.key || '').toLowerCase();
        S.keys[k] = false;
        if (!typing(e.target)) e.stopImmediatePropagation();
    }
    function onMouse(e) {
        if (!S.open || (!S.frame && !S.place) || inPanel(e.target)) return;
        var ty = e.type;
        if (S.place) {
            if (ty === 'mousemove' || ty === 'pointermove') return;   // the hover still reads the board
            if (ty === 'wheel') return;                               // the zoom stays the game's
            if (ty === 'click' && e.button === 0) placeClick(e);
            if (ty === 'contextmenu') { S.hold = null; sync(); }
            e.stopImmediatePropagation(); if (e.cancelable) e.preventDefault();
            return;
        }
        var P = S.pose; if (!P) return;
        if (ty === 'pointerdown' || ty === 'mousedown') {
            if (ty === 'pointerdown' || !S.drag) S.drag = { x: e.clientX, y: e.clientY, pan: e.button === 2 || e.button === 1 || e.shiftKey };
        } else if (ty === 'pointermove' || ty === 'mousemove') {
            if (S.drag && (e.buttons || 0) !== 0) {
                var dx = e.clientX - S.drag.x, dy = e.clientY - S.drag.y;
                S.drag.x = e.clientX; S.drag.y = e.clientY;
                if (ty === 'pointermove') {
                    if (S.drag.pan) {
                        var c = canvasEl(), H = (c && c.clientHeight) || window.innerHeight;
                        var k = 2 * P.dist * Math.tan(P.fov * D2R / 2) / H;
                        var rt = rightOf(P.yaw), up = upOf(P.yaw, P.tilt);
                        for (var i = 0; i < 3; i++) P.p[i] += (-rt[i] * dx + up[i] * dy) * k;
                    } else {
                        P.yaw = wrap360(P.yaw - dx * 0.3);
                        P.tilt = clamp(P.tilt - dy * 0.3, 2, 170);
                    }
                }
            } else if (S.drag && !(e.buttons || 0)) S.drag = null;
        } else if (ty === 'pointerup' || ty === 'mouseup') {
            S.drag = null;
        } else if (ty === 'wheel') {
            var s = e.deltaY > 0 ? 1 : -1;
            if (e.shiftKey || e.altKey) P.fov = clamp(P.fov + s * 2, 10, 90);
            else P.dist = clamp(P.dist * (s > 0 ? 1.1 : 1 / 1.1), ts() * 0.5, ts() * 40);
        }
        e.stopImmediatePropagation();
        if (e.cancelable) e.preventDefault();
    }
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    ['mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'pointerdown', 'pointerup', 'mousemove', 'pointermove'].forEach(function (t) { window.addEventListener(t, onMouse, true); });
    window.addEventListener('wheel', onMouse, { capture: true, passive: false });
    window.addEventListener('blur', function () { S.keys = {}; S.drag = null; });
    window.addEventListener('resize', function () { if (S.open) gridSync(); });

    return {
        get open() { return S.open; },
        get framing() { return S.frame; },
        get wants() { return !!S.want; },
        enter: open, exit: close, toggle: function () { if (S.open) close(); else open(); },
        frame: frame, after: after, record: record, exportAll: exportAll,
        shots: function () { return S.shots; }
    };
})();
if (typeof window !== 'undefined') window.EWShots = EWShots;
