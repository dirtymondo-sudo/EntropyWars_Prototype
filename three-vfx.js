const ThreeVFX = (function () {
    'use strict';

    var MAX_PARTICLES = 512;
    var MAX_WORLD_QUADS = 256;
    var MAX_QUAD_BILLBOARDS = 256;
    var MAX_BLOOD_GLOBS = 64;
    /* THE GORE (2026-10-20): batched globs draw through four InstancedMeshes
       (one per lumpy variant), so the pool can be big without a draw call per
       drop — a kill puts a couple of hundred wet globs in the air. */
    var MAX_BLOOD_GLOBS_BATCHED = 256;

    var _scene = null;
    /* THE STAGE (PARTY_BUILDER_PLAN §5.3, 2026-09-09): the pools can be
       RE-PARENTED into another scene graph — the party builder's hero
       viewer borrows them for the spell preview. `_home` is the board scene
       the pools belong to (null when they were born on a stage before any
       match), `_attached` the stage group currently holding them, `_limbo`
       an off-scene group that keeps them alive between a stage and a board
       that has not initialised yet. See attach() / detach() below. */
    var _home = null;
    var _attached = null;
    var _limbo = null;
    var _stageCam = null;      // the stage's camera: billboards face IT, not the board's
    function _vfxCam() {
        if (_attached && _stageCam) return _stageCam;
        return (typeof ThreeCamera !== 'undefined') ? ThreeCamera.getCamera() : null;
    }

    var _spritePool = [];

    var _worldMeshPool = [];
    var _quadMeshPool  = [];
    var _globPool      = [];

    var _particles = [];

    /* ── THE CRAFT: pooled VFX lights (SPELL_DIRECTOR_PLAN §5 Phase 2,
       2026-09-24). Spells lit nothing — a muzzle flash, a beam, a fireball
       were all additive sprites that glowed on screen but never threw light
       on the floor, the walls or the caster. Every PointLight added to the
       scene recompiles the lit shaders (see three-renderer TORCH_MAX_LIGHTS),
       so the pool is FIXED: FX_LIGHT_COUNT lights are born with the pools at
       intensity 0 and are never added or removed afterwards — a flash only
       claims a slot, moves it and decays it. `flashLight(px, py, pz, colour,
       opts)` takes VFX px space (the same space as spawn()); the handle it
       returns can `move()` the light (a tracer drags its glow along).
       Kill-switch: window.EW_DISABLE_FX_LIGHTS = true. */
    var FX_LIGHT_COUNT = 3;
    var _fxLights = [];
    var _fxLightGen = 0;

    var _initialized = false;
    var _aliveCount = 0;
    var _zoneAliveCount = 0;
    var _debugSpawns = 10;

    var _tmpQuat = null;
    var _tmpQuat2 = null;
    var _tmpEuler = null;
    var _tmpVec = null;
    var _upVec = null;

    /* ── THE CRAFT: velocity sparks + particles that scale (SPELL_DIRECTOR_PLAN
       §5 Phase 2, 2026-09-24). Two pool-level pieces, so every spark and
       every burst in the game gets them without touching a single recipe.
       VELOCITY SPARKS — a spark was a star glint that faced the screen and
       never turned, so a shower of sparks read as a cloud of confetti. A
       spark now points along its velocity AS THE CAMERA SEES IT and grows
       long and thin with speed: a fast one is a needle, a slow one settles
       back into its twinkle. The list is explicit on purpose — 'sparkle' /
       'divine-sparkle' are glitter that hangs in the air, and embers are
       soft drifting coals; stretching either would read wrong.
       PARTICLES THAT SCALE — the phone (EW_PERF_LOW) and the pause menu's
       Impact FX slider thin the small repeated bits (sparks, embers, smoke,
       dust, debris), evenly (an accumulator, not a coin flip — half the
       sparks means every other spark, never a burst that lost all of them),
       and a full pool now recycles its OLDEST live particle instead of
       throwing away the spawn that was just asked for (the big hit landed
       and its sparks were the ones that never showed).
       EW_DISABLE_CRAFT turns both back into exactly the old look. */
    var _VEL_SPARKS = { 'spark': 1, 'steel-spark': 1, 'spark-blue': 1, 'spark-pink': 1, 'spark-elec': 1 };
    var VS_DEADZONE = 25;      // px/s on screen below which a spark stays a dot
    var VS_K = 1 / 55;         // streak aspect gained per px/s above the dead zone
    var VS_MAX = 7;            // the longest streak, in widths
    var VS_LEAD = 0.25;        // the spark rides this far toward the streak's head (0 = centred)
    var _THIN_SPRITES = {
        'spark': 1, 'steel-spark': 1, 'spark-blue': 1, 'spark-pink': 1, 'spark-elec': 1,
        'sparkle': 1, 'divine-sparkle': 1, 'ember': 1,
        'smoke': 1, 'smoke-soft': 1, 'dust-puff': 1, 'sand-particle': 1,
        'debris': 1, 'rock-debris': 1, 'mud-chunk': 1, 'blood-fleck': 1,
    };
    var PX_PERF_LOW_MUL = 0.5;  // EW_PERF_LOW halves the small bits
    var PX_FX_FLOOR = 0.35;     // Impact FX at 0 still keeps this share (the slider dims, it never empties a hit)
    var _thinAcc = 0;           // the density accumulator: a spawn passes each time it crosses 1

    /* THE REAL WATER (2026-12-01, mondo: "compared to fire, earth, and electricity, water has the least realistic and
       least impressive looking visuals"): a water drop is a bead of water drawn normally (a dark-to-light body, a
       refracted rim, a sun glint), not an added blue star that glows like a spark; the spray is a painted cloud of
       spray ('water-mist'), not the frost pass's mist. Switch: window.EW_NO_REAL_WATER = true (or localStorage
       ew_realwater = off) = the old drops (read when the sheets are painted and on each spawn). */
    var _wrLs = null;
    function _wrOn() {
        if (typeof window === 'undefined' || window.EW_NO_REAL_WATER) return false;
        if (_wrLs === null) { _wrLs = 'on'; try { if (localStorage.getItem('ew_realwater') === 'off') _wrLs = 'off'; } catch (e) {} }
        return _wrLs !== 'off';
    }
    function _craftOff() {
        return typeof window !== 'undefined' && !!window.EW_DISABLE_CRAFT;
    }

    /* 0..1 share of the thinnable spawns that are kept. The slider goes to
       1.5 but only ever thins — more than the recipe asked for is its job. */
    function _fxDensity() {
        if (typeof window === 'undefined') return 1;
        var W = window, d = 1;
        if (W.EW_PERF_LOW) d *= PX_PERF_LOW_MUL;
        var tp = W.ThreePost;
        if (tp && typeof tp.getImpactFx === 'function') {
            var fx = +tp.getImpactFx();
            if (fx === fx) d *= PX_FX_FLOOR + (1 - PX_FX_FLOOR) * Math.max(0, Math.min(1, fx));
        }
        if (W.EW_FX_DENSITY != null) {
            var ed = +W.EW_FX_DENSITY;
            if (ed === ed) d *= Math.max(0, Math.min(1, ed));
        }
        return d;
    }

    /* ── THE RIOT PASS, phase A (2026-11-08, mondo sent Riot's League VFX style guide: "use it to improve the visual
       clarity and VFX in the game"; plan https://claude.ai/artifact/Y9TyT9NUqMHnyjXYcbmZGQ, approved phase A) ──────────
       Four of the guide's rules, applied in spawn() to every particle, with nothing new painted:
         1 IMPORTANCE (p.10-11): the spell that spawned a particle has a weight (three-vfx-effects.js SPELL STAGING:
           light · standard · heavy · ultimate). fire() / projectile() / beam() / aoe() / fireBoltDirect() note it, every
           _fxDelay / ticker carries it, and spawn() reads it here (ThreeVFXEffects._rvCtxNow). It scales the billboard's
           size, opacity, saturation and value, and caps how long it lingers. Ground decals (rings that show an area,
           scorch) keep their size: the area must stay true. The staging beats are tier-scaled already (no second scale).
         2 PRIMARY vs SECONDARY (p.6-7): smoke, soft smoke, dust, mists, wisps, embers and sparkles are atmosphere —
           opacity capped, saturation down ~30 %, a little darker, and pushed back in depth so a body in front of them
           stays clear (_rvBack: along the camera ray with a matching scale, so the screen picture is unchanged; never
           further than the particle stands above its floor, so it never sinks into the ground).
         3 VALUE (p.13-17): a flash takes the spell's own light colour (the stage palette's `flash`) and never tops 92 %;
           overlapping flashes share one light budget per spot (_batchFlush), so a stack can't burn to flat white.
         4 TIMING (p.32-36): size eases out (a fast burst, a slow settle), opacity holds and then eases away (a flash pops
           and drops fast), and the colour slides darker and greyer as it fades (fire: yellow, orange, red).
       Choreographed or gameplay particles are left alone: kept, zone, decor, trails, seek / orbit / descent paths,
       onComplete / floorAt hooks, gore, beams and quads. Off: window.EW_NO_RIOT_VFX = true (or localStorage
       ew_riotvfx = 'off') — the next spawn is the old look. */
    var _RV_W = {
        light:    { sz: 0.55, op: 0.82, sat: 0.78, val: 0.88, linger: 600 },
        standard: { sz: 0.80, op: 0.92, sat: 0.90, val: 0.95, linger: 900 },
        heavy:    { sz: 1.05, op: 1.00, sat: 1.00, val: 1.00, linger: 1300 },
        ultimate: { sz: 1.35, op: 1.00, sat: 1.12, val: 1.00, linger: 1800 },
    };
    var _RV_SEC_BIG = { 'smoke': 1, 'smoke-soft': 1, 'dust-puff': 1, 'poison-mist': 1, 'void-mist': 1, 'frost-mist': 1, 'shadow-wisp': 1, 'water-mist': 1 };
    var _RV_SEC_SMALL = { 'ember': 1, 'sparkle': 1, 'divine-sparkle': 1 };
    var _RV_SEC_OP = 0.35, _RV_SEC_OP_SMALL = 0.6;
    var _RV_FLASH = { 'flash': 1, 'muzzle-flash': 1, 'holy-light': 1, 'flame-hot': 1 };
    var _RV_FIRE = { 'flame': 1, 'flame-hot': 1, 'fire-glow': 1, 'ember': 1, 'explosion-orange': 1, 'meteor': 1 };
    var _RV_MARKS = { 'scorch': 1, 'inkblot': 1, 'spiderweb-1': 1 };   // ground marks keep their old curves
    var _RV_VALUE_MAX = 0.92;
    var _RV_STACK = 1.15;            // the light budget of one spot: overlapping flashes share it
    var _RV_HOLD = 0.2;              // opacity holds this share of the life before it eases away
    var _rvLs = null;
    function _rvOn() {
        if (typeof window === 'undefined') return false;
        if (window.EW_NO_RIOT_VFX) return false;
        if (_rvLs === null) { _rvLs = 'on'; try { if (localStorage.getItem('ew_riotvfx') === 'off') _rvLs = 'off'; } catch (e) {} }
        return _rvLs !== 'off';
    }
    /* phase B (the painted puffs + the motion streaks) has its own switch: EW_NO_RIOT_VFX_B / ew_riotvfx_b = off.
       EW_NO_RIOT_VFX turns both phases off. */
    var _rvLsB = null;
    function _rvShapesOn() {
        if (!_rvOn() || window.EW_NO_RIOT_VFX_B) return false;
        if (_rvLsB === null) { _rvLsB = 'on'; try { if (localStorage.getItem('ew_riotvfx_b') === 'off') _rvLsB = 'off'; } catch (e) {} }
        return _rvLsB !== 'off';
    }
    /* phase C (colour: the palette fix here, the team rims in three-renderer.js) has its own switch too:
       EW_NO_RIOT_VFX_C / ew_riotvfx_c = off */
    var _rvLsC = null;
    function _rvColorOn() {
        if (!_rvOn() || window.EW_NO_RIOT_VFX_C) return false;
        if (_rvLsC === null) { _rvLsC = 'on'; try { if (localStorage.getItem('ew_riotvfx_c') === 'off') _rvLsC = 'off'; } catch (e) {} }
        return _rvLsC !== 'off';
    }
    /* phase D (accurate area): a ground ring centred on an area spell's middle never grows past the area's edge
       (guide p.8-9: the visual covers exactly the area of effect). The spell's area rides the riot context
       (three-vfx-effects.js _rvAreaFor). Switch: EW_NO_RIOT_VFX_D / ew_riotvfx_d = off */
    var _rvLsD = null;
    function _rvAreaOn() {
        if (!_rvOn() || window.EW_NO_RIOT_VFX_D) return false;
        if (_rvLsD === null) { _rvLsD = 'on'; try { if (localStorage.getItem('ew_riotvfx_d') === 'off') _rvLsD = 'off'; } catch (e) {} }
        return _rvLsD !== 'off';
    }
    var _RV_GROUND_RINGS = { 'shockwave': 1, 'halo-ring': 1, 'target-ring': 1, 'target-ring-blue': 1, 'target-ring-green': 1,
        'target-ring-gold': 1, 'stun-ring': 1, 'ring-1': 1, 'ring-2': 1, 'ring-3': 1, 'ring-4': 1, 'ring-5': 1, 'ring-6': 1,
        'ring-7': 1, 'wave-1': 1, 'wave-2': 1, 'wave-3': 1, 'wave-4': 1, 'wave-5': 1, 'wave-6': 1 };
    function _rvAreaClamp(p, sprite, poolType) {
        if (poolType !== 'world' || !_RV_GROUND_RINGS[sprite] || !_rvAreaOn()) return;
        var ctx = _rvCtx(), A = ctx && ctx.area;
        if (!A) return;
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128, dx = p.x - A.px, dy = p.y - A.py;
        if (dx * dx + dy * dy > ts * ts * 0.25) return;   // only a ring on the area's middle (a per-square ring keeps its size)
        var cap = 2 * A.reach * ts;
        if (p.size1 > cap) p.size1 = cap;
        if (p.size0 > cap) p.size0 = cap;
    }
    function _rvCtx() {
        var E = (typeof window !== 'undefined') ? window.ThreeVFXEffects : null;
        if (!E || typeof E._rvCtxNow !== 'function') return null;
        try { return E._rvCtxNow(); } catch (e) { return null; }
    }
    function _rvFloor(px, py, fallback) {
        var E = (typeof window !== 'undefined') ? window.ThreeVFXEffects : null;
        if (E && typeof E._rvFloorAt === 'function') {
            try { var z = E._rvFloorAt(px, py); if (typeof z === 'number' && isFinite(z)) return z; } catch (e) {}
        }
        return fallback;
    }
    var _rvLightCache = {};
    /* the spell's light colour (a stage palette hex) at full value, hue kept */
    function _rvLight(hex) {
        if (hex == null) return null;
        var key = String(hex);
        if (_rvLightCache[key] !== undefined) return _rvLightCache[key];
        var t = _normTint(hex), out = null;
        if (t) { var mx = Math.max(t.r, t.g, t.b) || 1; out = { r: t.r / mx, g: t.g / mx, b: t.b / mx }; }
        _rvLightCache[key] = out;
        return out;
    }
    function _rvGrade(c, sat, val) {
        var l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
        c.r = Math.max(0, l + (c.r - l) * sat) * val;
        c.g = Math.max(0, l + (c.g - l) * sat) * val;
        c.b = Math.max(0, l + (c.b - l) * sat) * val;
    }
    /* THE HIT SIDE part 4 (2026-11-11, three-vfx-effects.js "THE STEP BACK + THE TAME FIRE"): the big fire billboards of
       a FIRE spell (the riot context's `fire`) fade as they come within two squares of the lens (_batchFlush); a flash
       or a ground ring on a square that was just hit draws at half strength for 0.4 s. Off: EW_NO_HIT_SIDE_D. */
    var _HS_FIRE_BIG = { 'flame': 1, 'flame-hot': 1, 'fire-glow': 1, 'explosion-orange': 1 };
    function _hsPartOn() {
        try { return typeof window !== 'undefined' && typeof window._ewHitSideOn === 'function' && window._ewHitSideOn('D'); } catch (e) { return false; }
    }
    /* spawn()'s hook: the particle is built, before its first write */
    function _rvApply(p, opts, sprite, poolType) {
        p._rvCol = null; p._rvEase = 0; p._rvFade = 0; p._rvBack = 0; p._rvWhite = false;
        p._hsFire = 0;
        if (poolType === 'sprite' && _HS_FIRE_BIG[sprite] && !opts.keep && !opts._zone && !opts.decor) {
            var hc = _rvCtx();
            if (hc && hc.fire && _hsPartOn()) p._hsFire = 1;
        }
        if (!_rvOn() || poolType === 'glob' || sprite.indexOf('blood') === 0) return;
        if (opts.keep || opts._zone || opts.decor || opts.onComplete || opts.trail || opts.descent ||
            opts.seek || opts.orbit || opts.floorAt || opts.onLand) return;
        if (poolType === 'quad' || p._beamYawDeg != null || p._trackHeading || p._stretchVel) return;
        var world = poolType === 'world';
        if (world && _RV_MARKS[sprite]) return;
        var ctx = _rvCtx();
        var W = ctx ? _RV_W[ctx.w] : null;
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128;
        var flash = !world && !!_RV_FLASH[sprite];
        var big = !world && !!_RV_SEC_BIG[sprite], small = !world && !!_RV_SEC_SMALL[sprite];
        /* 1 IMPORTANCE: billboards only (a ground ring's size is the area), once (the staging beats are tier-scaled) */
        if (W && !world && !ctx.staged) {
            var f = W.sz;
            if (f > 1) { var s0 = Math.max(p.size0, p.size1); if (s0 > ts) f = 1 + (f - 1) * Math.max(0, (2 * ts - s0) / ts); }
            p.size0 *= f; p.size1 *= f;
            p.opacity0 = Math.min(1, p.opacity0 * W.op); p.opacity1 = Math.min(1, p.opacity1 * W.op);
        }
        if (W && !world && p.ml > W.linger) p.ml = W.linger;
        /* 2 ROLES: the atmosphere steps back */
        if (big || small) {
            var cap = big ? _RV_SEC_OP : _RV_SEC_OP_SMALL;
            if (p.opacity0 > cap) p.opacity0 = cap;
            if (p.opacity1 > cap) p.opacity1 = cap;
            p._rvBack = 1;
            p._rvFloor = _rvFloor(p.x, p.y, p.z - ts * 0.25);
        }
        /* the colour multiplier the writers read (_pColor); a wave's frames switch atlas shapes, so it keeps the old pick */
        if (!p._animFrames) {
            var src = p._tint || ((_gradientDefs[sprite] || _imageDefs[sprite]) ? _RV_WHITE : p._color);
            var c = { r: src.r, g: src.g, b: src.b };
            /* 3 VALUE: a flash takes the spell's light, and its brightest channel stays under 92 % */
            if (flash) {
                var lt = (!p._tint && ctx) ? _rvLight(ctx.light) : null;
                if (lt) { c.r = lt.r; c.g = lt.g; c.b = lt.b; }
                var mx = Math.max(c.r, c.g, c.b);
                if (mx > _RV_VALUE_MAX) { var k = _RV_VALUE_MAX / mx; c.r *= k; c.g *= k; c.b *= k; }
                p._rvWhite = true;
            }
            if (W && !world) _rvGrade(c, W.sat, W.val);
            if (big) _rvGrade(c, 0.7, 0.85);
            else if (small) _rvGrade(c, 0.7, 0.9);
            p._rvCol = c;
            p._rvFade = _RV_FIRE[sprite] ? 2 : 1;
        }
        /* 4 TIMING: eased curves (an explicit sizeEaseOut / opHold keeps its own numbers) */
        p._rvEase = flash ? 2 : 1;
        if (!(opts.sizeEaseOut > 0)) p._szPow = 2;
        if (!flash && !(opts.opHold > 0)) p._opHold = _RV_HOLD;
    }
    var _RV_WHITE = { r: 1, g: 1, b: 1 };
    /* the colour a writer gives a particle at t: its graded multiplier, sliding darker + greyer (fire: redder) in the outro */
    var _pcTmp = { r: 1, g: 1, b: 1 };
    function _pColor(p, t) {
        var c = p._rvCol;
        if (!c) {
            if (p._tint) return p._tint;
            if (_gradientDefs[p.sprite] || _imageDefs[p.sprite]) return _RV_WHITE;
            return p._color;
        }
        if (!p._rvFade || t <= 0.45) return c;
        var k = (t - 0.45) / 0.55; k *= k;
        var l = 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b, gr = 0.35 * k, d = 1 - 0.4 * k;
        _pcTmp.r = (c.r + (l - c.r) * gr) * d;
        _pcTmp.g = (c.g + (l - c.g) * gr) * d;
        _pcTmp.b = (c.b + (l - c.b) * gr) * d;
        if (p._rvFade === 2) { _pcTmp.g *= 1 - 0.4 * k; _pcTmp.b *= 1 - 0.55 * k; }
        return _pcTmp;
    }
    /* phase B streak facing: a tumbling chunk turns from its tumble onto its path as it speeds up (a = streak
       aspect) and back as it slows, so it never snaps at the top of its arc */
    function _rvStreakRot(p, vel, a) {
        if (!(p._spriteRot || p._spriteSpin)) return vel;
        var f = (a - 1) / 0.8;
        if (f >= 1) return vel;
        var tum = (p._spriteRot + p._spriteSpin * (p.life / 1000)) * 0.017453293;
        var d = (vel - tum) % 6.2831853;
        if (d > 3.14159265) d -= 6.2831853; else if (d < -3.14159265) d += 6.2831853;
        return tum + d * f;
    }
    /* how far (vfx px) a secondary particle steps back from the camera now: up to 0.3 tile, never past its own floor */
    function _rvBackOf(p) {
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128;
        var h = p.z - p._rvFloor - ts * 0.06;
        return h > 0 ? Math.min(ts * 0.3, h) : 0;
    }

    var _spriteMap = {

        'ember':             { r: 1.00, g: 0.78, b: 0.31, blend: 'add' },
        'flash':             { r: 1.00, g: 1.00, b: 1.00, blend: 'add' },
        'flame':             { r: 1.00, g: 0.63, b: 0.16, blend: 'add' },
        'flame-hot':         { r: 1.00, g: 0.94, b: 0.78, blend: 'add' },
        'fire-glow':         { r: 1.00, g: 0.47, b: 0.08, blend: 'add' },
        'meteor':            { r: 1.00, g: 0.39, b: 0.12, blend: 'add' },
        'explosion-orange':  { r: 1.00, g: 0.71, b: 0.24, blend: 'add' },
        'muzzle-flash':      { r: 1.00, g: 0.92, b: 0.55, blend: 'add' },

        'holy-pillar':       { r: 1.00, g: 0.94, b: 0.71, blend: 'add' },
        'divine-sparkle':    { r: 1.00, g: 0.98, b: 0.78, blend: 'add' },
        'holy-light':        { r: 1.00, g: 1.00, b: 0.86, blend: 'add' },
        'heal-cross':        { r: 0.39, g: 1.00, b: 0.55, blend: 'add' },
        'heal-glow':         { r: 0.50, g: 1.00, b: 0.65, blend: 'add' },

        'plasma':            { r: 0.39, g: 0.71, b: 1.00, blend: 'add' },
        'spark-elec':        { r: 0.55, g: 0.86, b: 1.00, blend: 'add' },
        'emp-arc':           { r: 0.31, g: 0.63, b: 1.00, blend: 'add' },
        'lightning':         { r: 0.78, g: 0.90, b: 1.00, blend: 'add' },
        'spark-blue':        { r: 0.47, g: 0.78, b: 1.00, blend: 'add' },
        'spark-pink':        { r: 1.00, g: 0.47, b: 0.78, blend: 'add' },
        'steel-spark':       { r: 1.00, g: 0.96, b: 0.78, blend: 'add' },
        'shield-blue':       { r: 0.40, g: 0.70, b: 1.00, blend: 'add' },

        'dark-flame':        { r: 0.31, g: 0.12, b: 0.47, blend: 'add' },
        'psi-pulse':         { r: 0.78, g: 0.39, b: 1.00, blend: 'add' },
        'void-mist':         { r: 0.55, g: 0.24, b: 0.71, blend: 'add' },

        'poison-mist':       { r: 0.31, g: 0.78, b: 0.24, blend: 'add' },
        'poison-bubble':     { r: 0.47, g: 0.78, b: 0.24, blend: 'add' },
        'acid-green':        { r: 0.86, g: 1.00, b: 0.31, blend: 'add' },
        'vine-green':        { r: 0.47, g: 0.90, b: 0.31, blend: 'add' },

        'ice-shard':         { r: 0.71, g: 0.90, b: 1.00, blend: 'add' },
        'frost-crystal':     { r: 0.78, g: 0.94, b: 1.00, blend: 'add' },
        'frost-mist':        { r: 0.59, g: 0.78, b: 0.94, blend: 'add' },
        'water-splash':      { r: 0.31, g: 0.63, b: 0.86, blend: 'add' },
        'water-mist':        { r: 1.00, g: 1.00, b: 1.00, blend: 'nrm' },   // THE REAL WATER (2026-12-01): spray, painted, drawn normally

        'heat-ray':          { r: 1.00, g: 0.47, b: 0.16, blend: 'add' },
        'laser-pink':        { r: 1.00, g: 0.47, b: 0.86, blend: 'add' },
        'laser-red':         { r: 1.00, g: 0.24, b: 0.24, blend: 'add' },

        'ufo-glow':          { r: 0.39, g: 1.00, b: 0.55, blend: 'add' },
        'ring-1':            { r: 1.00, g: 0.80, b: 0.40, blend: 'add' },
        'ring-2':            { r: 0.80, g: 0.60, b: 1.00, blend: 'add' },
        'ring-3':            { r: 0.40, g: 0.80, b: 1.00, blend: 'add' },
        'ring-4':            { r: 1.00, g: 0.40, b: 0.40, blend: 'add' },
        'ring-5':            { r: 0.40, g: 1.00, b: 0.40, blend: 'add' },
        'ring-6':            { r: 1.00, g: 1.00, b: 0.40, blend: 'add' },
        'ring-7':            { r: 1.00, g: 0.60, b: 0.80, blend: 'add' },

        'smoke':             { r: 0.27, g: 0.24, b: 0.22, blend: 'nrm' },
        'smoke-soft':        { r: 0.62, g: 0.59, b: 0.55, blend: 'nrm' },
        'scorch':            { r: 0.12, g: 0.08, b: 0.04, blend: 'nrm' },
        'dust-puff':         { r: 0.63, g: 0.55, b: 0.43, blend: 'nrm' },
        'debris':            { r: 0.47, g: 0.39, b: 0.27, blend: 'nrm' },
        'rock-debris':       { r: 0.67, g: 0.55, b: 0.39, blend: 'nrm' },
        'sand-particle':     { r: 0.86, g: 0.75, b: 0.51, blend: 'nrm' },
        'blood-fleck':       { r: 0.88, g: 0.07, b: 0.07, blend: 'nrm' },
        'blood-splat':       { r: 0.66, g: 0.04, b: 0.04, blend: 'nrm' },
        'blood-mist':        { r: 0.55, g: 0.06, b: 0.06, blend: 'nrm' },
        'blood-drop':        { r: 0.78, g: 0.05, b: 0.05, blend: 'nrm' },
        'blood-streak':      { r: 0.78, g: 0.05, b: 0.05, blend: 'nrm' },
        'blood-pool':        { r: 0.40, g: 0.02, b: 0.02, blend: 'nrm' },
        'blood-spatter':     { r: 1.0,  g: 1.0,  b: 1.0,  blend: 'nrm' },   // THE GORE: the shaped decal carries its own colour
        'bubble':            { r: 0.55, g: 0.78, b: 1.00, blend: 'nrm' },
        'shadow-wisp':       { r: 0.24, g: 0.16, b: 0.31, blend: 'nrm' },
        'snowflake':         { r: 0.90, g: 0.96, b: 1.00, blend: 'nrm' },
        'leaf':              { r: 0.24, g: 0.55, b: 0.16, blend: 'nrm' },
        'petal':             { r: 1.00, g: 0.71, b: 0.78, blend: 'nrm' },
        'mud-chunk':         { r: 0.35, g: 0.27, b: 0.16, blend: 'nrm' },

        'f22':               { r: 0.55, g: 0.55, b: 0.55, blend: 'nrm' },
        'missile':           { r: 0.70, g: 0.70, b: 0.60, blend: 'nrm' },
        'nuclear-missile':   { r: 0.80, g: 0.80, b: 0.70, blend: 'nrm' },
        'ufo':               { r: 0.55, g: 0.80, b: 0.55, blend: 'nrm' },
        'bat-1':             { r: 0.30, g: 0.20, b: 0.25, blend: 'nrm' },
        'bat-2':             { r: 0.30, g: 0.20, b: 0.25, blend: 'nrm' },
        'bat-3':             { r: 0.30, g: 0.20, b: 0.25, blend: 'nrm' },
        'bat-4':             { r: 0.30, g: 0.20, b: 0.25, blend: 'nrm' },
        'spider-1':          { r: 0.30, g: 0.20, b: 0.30, blend: 'nrm' },
        'spiderweb-1':       { r: 0.70, g: 0.70, b: 0.85, blend: 'nrm' },
        'inkblot':           { r: 0.10, g: 0.06, b: 0.14, blend: 'nrm' },

        /* procedural water splash frames (see _waveFrameDefs) — additive +
           cyan tint so the bright crests catch the bloom pass */
        'wave-1':            { r: 0.60, g: 0.88, b: 1.00, blend: 'add' },
        'wave-2':            { r: 0.60, g: 0.88, b: 1.00, blend: 'add' },
        'wave-3':            { r: 0.60, g: 0.88, b: 1.00, blend: 'add' },
        'wave-4':            { r: 0.60, g: 0.88, b: 1.00, blend: 'add' },
        'wave-5':            { r: 0.60, g: 0.88, b: 1.00, blend: 'add' },
        'wave-6':            { r: 0.60, g: 0.88, b: 1.00, blend: 'add' },

        /* tesseract storm shapes — additive so the falling holo-shapes glow
           (rain drop/splash materials read this table via _TESS_SPRITES too) */
        'tess-tri':          { r: 0.55, g: 1.00, b: 0.86, blend: 'add' },
        'tess-circle':       { r: 0.55, g: 1.00, b: 0.86, blend: 'add' },
        'tess-square':       { r: 0.55, g: 1.00, b: 0.86, blend: 'add' },
        'tess-splash':       { r: 0.75, g: 1.00, b: 0.92, blend: 'add' },

        /* gun lock-on reticle — colours are baked into the drawn texture
           (white core + red glow), so the material multiplier stays white */
        'crosshair':         { r: 1.00, g: 1.00, b: 1.00, blend: 'add' },

        'target-ring':       { r: 1.00, g: 0.30, b: 0.30, blend: 'world' },
        'target-ring-gold':  { r: 1.00, g: 0.85, b: 0.30, blend: 'world' },
        'target-ring-blue':  { r: 0.30, g: 0.60, b: 1.00, blend: 'world' },
        'target-ring-green': { r: 0.30, g: 1.00, b: 0.40, blend: 'world' },
        'shockwave':         { r: 1.00, g: 0.90, b: 0.70, blend: 'world' },
        'halo-ring':         { r: 1.00, g: 0.95, b: 0.70, blend: 'world' },
        'stun-ring':         { r: 1.00, g: 1.00, b: 0.40, blend: 'world' },

        /* THE VFX CLEANUP, the white fallback (2026-11-18, mondo: "why are things white when they are given a color"): the
           recipes name these three, nothing defined them, and _spriteColor hands an unknown name PURE WHITE. `buff-aura` is
           the column of 41 buff / ward recipes (protect, overclock, ...): every one stood in a white pillar. */
        'buff-aura':         { r: 1.00, g: 0.80, b: 0.36, blend: 'add' },
        'spark':             { r: 1.00, g: 0.84, b: 0.42, blend: 'add' },
        'star':              { r: 1.00, g: 0.90, b: 0.55, blend: 'add' },
    };

    function _spriteColor(key) {
        return _spriteMap[key] || { r: 1.0, g: 1.0, b: 1.0, blend: 'add' };
    }

    // Tint normalization: accepts 0xRRGGBB, '#rrggbb' or {r,g,b} (0–1) and
    // returns an {r,g,b} multiplier whose brightest channel is ~1.12. Raw
    // multiplication by a colour always DARKENS (every channel <= 1), which
    // would make tinted particles read as dull rather than coloured — the
    // renormalize keeps the particle just as bright, only hued.
    var _tintCache = {};
    function _normTint(t) {
        if (t == null) return null;
        var key = (typeof t === 'object') ? null : String(t);
        if (key && _tintCache[key]) return _tintCache[key];
        var r, g, b;
        if (typeof t === 'number') {
            r = ((t >> 16) & 255) / 255; g = ((t >> 8) & 255) / 255; b = (t & 255) / 255;
        } else if (typeof t === 'string') {
            var h = t.charAt(0) === '#' ? t.slice(1) : t;
            if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
            var n = parseInt(h, 16);
            if (isNaN(n)) return null;
            r = ((n >> 16) & 255) / 255; g = ((n >> 8) & 255) / 255; b = (n & 255) / 255;
        } else {
            r = t.r != null ? t.r : 1; g = t.g != null ? t.g : 1; b = t.b != null ? t.b : 1;
        }
        var mx = Math.max(r, g, b);
        if (mx > 0.001) { var k = 1.12 / mx; r *= k; g *= k; b *= k; }
        var out = { r: r, g: g, b: b };
        if (key) _tintCache[key] = out;
        return out;
    }

    var _ringSprites = { 'target-ring': 1, 'target-ring-gold': 1, 'target-ring-blue': 1,
                         'target-ring-green': 1, 'shockwave': 1, 'halo-ring': 1, 'stun-ring': 1 };

    /* sprites that read better tumbling than locked upright (see spawn) */
    var _AUTO_TUMBLE = {
        'smoke': 1, 'smoke-soft': 1, 'dust-puff': 1, 'debris': 1, 'rock-debris': 1,
        'mud-chunk': 1, 'explosion-orange': 1, 'void-mist': 1, 'poison-mist': 1,
        'shadow-wisp': 1, 'blood-splat': 1, 'leaf': 1, 'petal': 1, 'snowflake': 1,
        'ice-shard': 1, 'frost-crystal': 1, 'water-mist': 1,
    };

    var _WAVE_FRAMES = ['wave-1', 'wave-2', 'wave-3', 'wave-4', 'wave-5', 'wave-6'];
    var _WAVE_FRAME_MS = 120;

    var ATLAS_CELL = 64;
    var ATLAS_COLS = 10;
    var ATLAS_SIZE = ATLAS_CELL * ATLAS_COLS;

    var _atlasTexture = null;
    var _atlasCanvas = null;
    var _uvLookup = {};
    var _atlasReady = false;
    var _pendingImageCount = 0;

    var _spriteTextures = {};

    var _hiResTextures = {};

    var _gradientDefs = {
        'ember': { type: 'radial', stops: [
            [0,255,252,220,1],[0.30,255,200,80,1],[0.55,255,120,30,0.85],[0.75,200,50,10,0.4],[0.90,120,20,0,0]]},
        'flash': { type: 'radial', stops: [
            [0,255,255,255,1],[0.22,255,240,180,0.95],[0.48,255,180,60,0.7],[0.68,255,100,20,0.35],[0.85,180,40,10,0]]},
        'smoke': { type: 'radial', stops: [
            [0,70,60,55,0.78],[0.35,50,42,38,0.55],[0.65,30,26,24,0.25],[0.80,20,18,16,0]]},
        /* lighter, softer-falloff smoke used by the Smoke Screen zone bank —
           overlapping puffs read as one rolling grey cloud instead of a pile
           of dark blobs (the classic 'smoke' stays for impact/burn wisps) */
        'smoke-soft': { type: 'radial', stops: [
            [0,172,164,154,0.55],[0.30,148,140,131,0.42],[0.55,118,112,105,0.24],[0.78,88,84,79,0.09],[0.92,70,67,63,0]]},
        'scorch': { type: 'radial', stops: [
            [0,20,10,5,0.9],[0.30,35,18,8,0.8],[0.55,55,28,12,0.5],[0.75,80,40,18,0.18],[0.90,100,50,20,0]]},
        'flame': { type: 'linear', dir: 'up', stops: [
            [0,255,60,20,0],[0.06,255,90,30,1],[0.30,255,160,60,1],[0.60,255,220,130,1],[0.85,255,250,220,0.92],[1,255,255,255,0]]},
        'flame-hot': { type: 'linear', dir: 'up', stops: [
            [0,255,130,40,0],[0.08,255,200,90,1],[0.30,255,240,170,1],[0.55,255,252,220,1],[0.80,255,255,245,1],[1,255,255,255,0]]},
        'fire-glow': { type: 'radial', stops: [
            [0,255,220,130,0.9],[0.28,255,160,60,0.75],[0.55,255,90,25,0.45],[0.78,200,50,10,0.15],[0.92,120,30,0,0]]},
        'shockwave': { type: 'radial', stops: [
            [0,255,240,180,0],[0.38,255,200,80,0],[0.50,255,230,140,1],[0.56,255,180,60,0.65],[0.70,255,120,30,0]]},
        'meteor': { type: 'radial-off', cx: 0.4, cy: 0.4, stops: [
            [0,255,255,230,1],[0.18,255,220,120,1],[0.45,255,130,40,1],[0.70,200,60,10,0.85],[0.90,80,20,5,0.35],[1,0,0,0,0]]},
        'target-ring': { type: 'radial', stops: [
            [0,255,80,30,0],[0.40,255,80,30,0],[0.47,255,100,40,0.7],[0.50,255,60,20,0.9],[0.53,255,100,40,0.7],[0.60,255,80,30,0]]},
        'holy-pillar': { type: 'linear', dir: 'right', stops: [
            [0,255,240,180,0],[0.18,255,250,210,0.45],[0.38,255,255,230,0.85],[0.50,255,255,255,1],[0.62,255,255,230,0.85],[0.82,255,250,210,0.45],[1,255,240,180,0]]},
        'divine-sparkle': { type: 'radial', stops: [
            [0,255,255,255,1],[0.25,255,250,220,0.95],[0.50,255,220,120,0.75],[0.72,220,230,255,0.4],[0.90,180,200,255,0]]},
        'halo-ring': { type: 'radial', stops: [
            [0,255,220,100,0],[0.38,255,220,100,0],[0.44,255,240,170,0.65],[0.50,255,215,80,0.95],[0.56,255,240,170,0.65],[0.62,255,220,100,0]]},
        'target-ring-gold': { type: 'radial', stops: [
            [0,255,220,100,0],[0.40,255,220,100,0],[0.47,255,235,150,0.7],[0.50,255,205,60,0.95],[0.53,255,235,150,0.7],[0.60,255,220,100,0]]},
        'holy-light': { type: 'radial', stops: [
            [0,255,255,255,1],[0.30,255,245,200,0.95],[0.55,255,220,120,0.7],[0.75,220,190,80,0.3],[0.90,180,150,60,0]]},
        'plasma': { type: 'linear', dir: 'right', stops: [
            [0,120,200,255,0],[0.18,180,230,255,0.55],[0.38,230,250,200,0.9],[0.50,255,255,220,1],[0.62,230,250,200,0.9],[0.82,180,230,255,0.55],[1,120,200,255,0]]},
        'spark-elec': { type: 'radial', stops: [
            [0,255,255,255,1],[0.22,220,240,255,0.95],[0.48,120,200,255,0.85],[0.70,80,140,230,0.45],[0.90,40,80,180,0]]},
        'emp-arc': { type: 'linear', dir: 'right', stops: [
            [0,120,200,255,0],[0.20,180,230,255,0.8],[0.50,255,255,255,1],[0.80,180,230,255,0.8],[1,120,200,255,0]]},
        'target-ring-blue': { type: 'radial', stops: [
            [0,80,180,255,0],[0.40,80,180,255,0],[0.47,160,220,255,0.7],[0.50,40,150,255,0.95],[0.53,160,220,255,0.7],[0.60,80,180,255,0]]},
        'explosion-orange': { type: 'radial', stops: [
            [0,255,255,240,1],[0.18,255,240,160,1],[0.42,255,180,60,1],[0.65,255,110,30,0.95],[0.85,180,50,10,0.45],[1,80,20,5,0]]},
        'dust-puff': { type: 'radial', stops: [
            [0,190,175,150,0.7],[0.35,160,145,120,0.55],[0.65,120,105,85,0.3],[0.85,80,70,60,0]]},
        'debris': { type: 'radial-off', cx: 0.4, cy: 0.4, stops: [
            [0,120,100,80,1],[0.40,80,65,50,1],[0.70,50,40,30,0.85],[1,30,22,16,0]]},
        'dark-flame': { type: 'radial-off', cx: 0.5, cy: 1.0, stops: [
            [0,255,180,80,1],[0.22,220,80,30,1],[0.50,150,30,20,0.95],[0.75,80,10,15,0.65],[0.90,30,5,10,0.25],[1,10,0,5,0]]},
        'heal-cross': { type: 'radial', stops: [
            [0,180,255,200,1],[0.30,120,230,150,0.95],[0.55,255,230,130,0.7],[0.75,180,180,80,0.3],[0.90,80,100,40,0]]},
        'psi-pulse': { type: 'radial', stops: [
            [0,255,255,255,1],[0.22,180,255,220,0.95],[0.45,120,255,180,0.85],[0.70,220,80,220,0.5],[0.90,160,40,180,0]]},
        'target-ring-green': { type: 'radial', stops: [
            [0,80,255,180,0],[0.40,80,255,180,0],[0.47,160,255,200,0.7],[0.50,40,230,140,0.95],[0.53,160,255,200,0.7],[0.60,80,255,180,0]]},
        'lightning': { type: 'linear', dir: 'down', stops: [
            [0,120,200,255,0],[0.18,220,240,255,0.85],[0.50,255,255,255,1],[0.82,220,240,255,0.85],[1,120,200,255,0]]},
        'spark-blue': { type: 'radial', stops: [
            [0,255,255,255,1],[0.25,200,230,255,0.95],[0.50,80,180,255,0.85],[0.70,30,120,230,0.45],[0.90,10,60,160,0]]},
        'spark-pink': { type: 'radial', stops: [
            [0,255,255,255,1],[0.25,255,200,230,0.95],[0.50,255,80,180,0.85],[0.70,230,30,120,0.45],[0.90,160,10,60,0]]},
        'stun-ring': { type: 'radial', stops: [
            [0,180,230,255,0],[0.38,180,230,255,0],[0.44,220,245,255,0.85],[0.50,255,255,255,1],[0.56,220,245,255,0.85],[0.62,180,230,255,0],[1,180,230,255,0]]},
        'blood-fleck': { type: 'radial-off', cx: 0.45, cy: 0.45, stops: [
            [0,255,80,60,1],[0.35,200,30,30,0.95],[0.65,130,10,10,0.85],[1,70,5,5,0]]},
        'blood-splat': { type: 'radial', stops: [
            [0,160,20,20,0.95],[0.25,130,12,12,0.9],[0.50,100,8,8,0.7],[0.75,60,4,4,0.3],[1,30,2,2,0]]},
        'blood-mist': { type: 'radial', stops: [
            [0,140,30,30,0.65],[0.30,110,20,20,0.5],[0.55,80,12,12,0.3],[0.80,50,6,6,0.1],[1,30,3,3,0]]},
        'blood-drop': { type: 'radial-off', cx: 0.40, cy: 0.36, stops: [
            [0,235,80,60,1],[0.28,195,25,25,1],[0.58,120,10,10,0.95],[0.84,70,4,4,0.6],[1,40,2,2,0]]},
        'blood-streak': { type: 'linear', dir: 'up', stops: [
            [0,190,35,30,0],[0.20,175,20,20,0.7],[0.50,150,12,12,0.95],[0.80,110,7,7,0.85],[1,70,4,4,0.35]]},
        'blood-pool': { type: 'radial', stops: [
            [0,95,7,7,0.95],[0.30,72,4,4,0.92],[0.55,50,3,3,0.8],[0.78,30,2,2,0.42],[1,15,1,1,0]]},
        'steel-spark': { type: 'linear', dir: 'right', stops: [
            [0,255,230,140,0],[0.25,255,245,200,0.9],[0.50,255,255,255,1],[0.75,255,245,200,0.9],[1,255,230,140,0]]},
        'muzzle-flash': { type: 'radial', stops: [
            [0,255,255,255,1],[0.18,255,250,200,1],[0.38,255,230,120,0.85],[0.60,255,180,70,0.45],[0.82,200,100,30,0]]},
        'void-mist': { type: 'radial', stops: [
            [0,180,100,220,0.7],[0.30,140,60,180,0.55],[0.60,90,30,130,0.35],[0.80,40,10,60,0.15],[1,10,0,20,0]]},
        'ice-shard': { type: 'radial', stops: [
            [0,255,255,255,1],[0.25,200,240,255,0.95],[0.50,100,200,240,0.8],[0.70,40,140,210,0.4],[0.90,10,80,160,0]]},
        'water-splash': { type: 'radial', stops: [
            [0,220,240,255,1],[0.30,80,160,220,0.85],[0.55,30,100,180,0.6],[0.75,10,60,130,0.3],[1,5,30,80,0]]},
        'rock-debris': { type: 'radial', stops: [
            [0,220,200,170,1],[0.30,170,140,100,0.9],[0.55,120,90,60,0.7],[0.75,80,60,40,0.35],[1,50,30,15,0]]},
        'sand-particle': { type: 'radial', stops: [
            [0,255,240,200,1],[0.30,220,190,130,0.9],[0.55,180,150,90,0.65],[0.75,140,110,60,0.3],[1,80,60,30,0]]},
        'poison-bubble': { type: 'radial', stops: [
            [0,180,255,100,1],[0.30,120,200,60,0.85],[0.55,80,160,40,0.6],[0.75,50,100,30,0.3],[1,20,60,10,0]]},
        'frost-mist': { type: 'radial', stops: [
            [0,200,230,255,0.6],[0.30,150,200,240,0.45],[0.60,100,170,220,0.3],[0.80,60,130,190,0.12],[1,20,80,140,0]]},
        'acid-green': { type: 'linear', dir: 'right', stops: [
            [0,140,220,80,0],[0.18,180,240,100,0.55],[0.38,220,255,80,0.9],[0.50,240,255,200,1],[0.62,220,255,80,0.9],[0.82,180,240,100,0.55],[1,140,220,80,0]]},
        'heat-ray': { type: 'linear', dir: 'right', stops: [
            [0,220,40,20,0],[0.18,255,80,30,0.55],[0.38,255,160,60,0.9],[0.50,255,240,200,1],[0.62,255,160,60,0.9],[0.82,255,80,30,0.55],[1,220,40,20,0]]},
        'laser-pink': { type: 'linear', dir: 'right', stops: [
            [0,255,60,200,0],[0.18,255,120,220,0.6],[0.38,255,200,240,0.95],[0.50,255,255,255,1],[0.62,255,200,240,0.95],[0.82,255,120,220,0.6],[1,255,60,200,0]]},
        'laser-red': { type: 'linear', dir: 'right', stops: [
            [0,255,40,40,0],[0.18,255,90,90,0.6],[0.38,255,170,170,0.95],[0.50,255,255,255,1],[0.62,255,170,170,0.95],[0.82,255,90,90,0.6],[1,255,40,40,0]]},
        'vine-green': { type: 'radial', stops: [
            [0,220,255,180,1],[0.25,120,230,80,1],[0.55,60,170,50,0.9],[0.75,30,110,40,0.55],[0.95,10,50,20,0]]},
        'rain-drop': { type: 'linear', dir: 'down', stops: [
            [0,180,210,255,0],[0.15,200,225,255,0.4],[0.50,220,240,255,0.75],[0.80,240,250,255,0.85],[1,255,255,255,0.5]]},
        /* BLOOD RED (2026-10-21, mondo: "can we make blood rain red"): full-strength red, no pale tail — the old
           dark 200,40,50 at 0.45-0.9 alpha on a hair-thin drop read as no colour at all */
        'rain-drop-blood': { type: 'linear', dir: 'down', stops: [
            [0,200,0,0,0],[0.12,225,10,15,0.75],[0.50,240,20,25,1],[0.85,255,35,35,1],[1,200,0,5,0.85]]},
        'rain-splash': { type: 'radial', stops: [
            [0,200,225,255,0],[0.40,200,225,255,0],[0.55,220,240,255,0.65],[0.72,240,250,255,0.45],[0.85,255,255,255,0.15],[1,255,255,255,0]]},
        'rain-splash-blood': { type: 'radial', stops: [
            [0,220,10,15,0],[0.36,220,10,15,0],[0.50,245,25,30,0.95],[0.68,215,10,15,0.75],[0.85,170,0,5,0.3],[1,140,0,0,0]]},
        'tess-splash': { type: 'radial', stops: [
            [0,0,255,200,0],[0.35,0,255,200,0],[0.48,0,255,220,0.55],[0.60,180,100,255,0.5],[0.72,255,200,80,0.4],[0.85,255,255,255,0.15],[1,255,255,255,0]]},
    };

    var _R2 = 'https://cdn.entropywars.net/Assets/Sprites/';
    var _imageDefs = {
        'bat-1':           _R2 + 'Races/vampire/bat1.png',
        'bat-2':           _R2 + 'Races/vampire/bat2.png',
        'bat-3':           _R2 + 'Races/vampire/bat3.png',
        'bat-4':           _R2 + 'Races/vampire/bat4.png',
        'spider-1':        _R2 + 'spider_1.png',
        'spiderweb-1':     _R2 + 'spiderweb_1.png',
        'missile':         _R2 + 'missle.png',
        'nuclear-missile': _R2 + 'nuclearmissle.png',
        'f22':             _R2 + 'f22.png',
        'ufo':             _R2 + 'ufo.png',
        'ring-1':          _R2 + 'ring_1.png',
        'ring-2':          _R2 + 'ring_2.png',
        'ring-3':          _R2 + 'ring_3.png',
        'ring-4':          _R2 + 'ring_4.png',
        'ring-5':          _R2 + 'ring_5.png',
        'ring-6':          _R2 + 'ring_6.png',
        'ring-7':          _R2 + 'ring_7.png',
        'tess-tri':        _R2 + 'holotriangle.png',
        'tess-circle':     _R2 + 'holocircle.png',
        'tess-square':     _R2 + 'holosquare.png',
        'inkblot':         _R2 + 'inkblot.png',
    };

    /* ── Procedural wave sprites ─────────────────────────────────────────
       The old wave_1..6.png art no longer fits the game, so the six frames
       are drawn on a canvas instead of loaded from R2: concentric soft
       ripple rings + caustic-bright arcs + flying droplets, cyan→deep-blue
       radial palette with white-hot crests. Frame index 0..5 animates one
       ripple expanding and decaying (the existing wave frame-swap animation
       loops it). Drawn once at atlas build — both into the 64px atlas cell
       and as a 128px hi-res texture — so every particle shares textures.  */
    var _proceduralDefs = {
        'wave-1': 0, 'wave-2': 1, 'wave-3': 2,
        'wave-4': 3, 'wave-5': 4, 'wave-6': 5,
    };
    var _WAVE_HIRES = 128;

    function _drawWaveFrame(ctx, cx, cy, sz, frame) {
        var t = frame / 5;                     // 0 → birth, 1 → dissipated
        var half = sz / 2;
        var mx = cx + half, my = cy + half;
        var fade = 1 - t * t;                  // overall decay
        ctx.save();
        ctx.clearRect(cx, cy, sz, sz);
        ctx.beginPath();
        ctx.arc(mx, my, half, 0, Math.PI * 2);
        ctx.clip();

        /* deep water body glow — shrinks + dims as the splash dies */
        var body = ctx.createRadialGradient(mx, my, 0, mx, my, half);
        body.addColorStop(0.00, 'rgba(150,220,255,' + (0.55 * fade) + ')');
        body.addColorStop(0.30, 'rgba(60,150,235,'  + (0.40 * fade) + ')');
        body.addColorStop(0.65, 'rgba(20,70,160,'   + (0.22 * fade) + ')');
        body.addColorStop(1.00, 'rgba(5,25,80,0)');
        ctx.fillStyle = body;
        ctx.fillRect(cx, cy, sz, sz);

        /* concentric ripple rings — expand outward with the frame */
        for (var ri = 0; ri < 3; ri++) {
            var rt = t + ri * 0.28;
            if (rt > 1.15) continue;
            var rad = half * (0.16 + 0.78 * Math.min(1, rt));
            var thick = half * (0.055 + 0.11 * rt);
            var rAlpha = Math.max(0, (1 - rt) * (ri === 0 ? 0.95 : 0.55)) * fade;
            if (rAlpha <= 0.02) continue;
            var inner = Math.max(0, rad - thick), outer = Math.min(half, rad + thick);
            var ring = ctx.createRadialGradient(mx, my, inner, mx, my, outer);
            ring.addColorStop(0.00, 'rgba(90,190,255,0)');
            ring.addColorStop(0.50, 'rgba(225,248,255,' + rAlpha + ')');
            ring.addColorStop(1.00, 'rgba(90,190,255,0)');
            ctx.beginPath();
            ctx.arc(mx, my, outer, 0, Math.PI * 2);
            ctx.fillStyle = ring;
            ctx.fill();
        }

        /* caustic-bright crest arcs riding the lead ripple */
        var leadRad = half * (0.16 + 0.78 * Math.min(1, t));
        var arcAlpha = (1 - t) * 0.9;
        if (arcAlpha > 0.03) {
            ctx.lineCap = 'round';
            for (var ai = 0; ai < 4; ai++) {
                var a0 = frame * 0.9 + ai * 1.62;
                var span = 0.5 + (ai % 2) * 0.45;
                ctx.beginPath();
                ctx.arc(mx, my, leadRad, a0, a0 + span);
                ctx.strokeStyle = 'rgba(255,255,255,' + (arcAlpha * (0.55 + 0.45 * (ai % 2))) + ')';
                ctx.lineWidth = Math.max(1, half * 0.05);
                ctx.stroke();
            }
        }

        /* droplets thrown up and out — rise early frames, fall late */
        var arc = t < 0.5 ? t * 2 : (1 - t) * 2;   // up-then-down envelope
        for (var di = 0; di < 6; di++) {
            var da = frame * 0.7 + di * 1.047;
            var dr = half * (0.30 + 0.55 * t) * (0.8 + 0.35 * ((di * 7) % 3) / 2);
            var dx = mx + Math.cos(da) * dr;
            var dy = my + Math.sin(da) * dr * 0.8 - half * 0.28 * arc;
            var ds = half * (0.05 + 0.05 * arc) * (di % 2 ? 1 : 0.7);
            var dAlpha = Math.max(0, 0.9 * fade - 0.1 * di);
            if (dAlpha <= 0.03 || ds < 0.5) continue;
            var drop = ctx.createRadialGradient(dx, dy, 0, dx, dy, ds);
            drop.addColorStop(0, 'rgba(240,252,255,' + dAlpha + ')');
            drop.addColorStop(0.55, 'rgba(120,200,255,' + (dAlpha * 0.7) + ')');
            drop.addColorStop(1, 'rgba(60,140,230,0)');
            ctx.beginPath();
            ctx.arc(dx, dy, ds, 0, Math.PI * 2);
            ctx.fillStyle = drop;
            ctx.fill();
        }

        /* white-hot core crest — big at birth, gone by mid-life */
        var coreAlpha = Math.max(0, 1 - t * 1.8);
        if (coreAlpha > 0.02) {
            var core = ctx.createRadialGradient(mx, my, 0, mx, my, half * 0.34);
            core.addColorStop(0, 'rgba(255,255,255,' + coreAlpha + ')');
            core.addColorStop(0.45, 'rgba(190,240,255,' + (coreAlpha * 0.75) + ')');
            core.addColorStop(1, 'rgba(90,190,255,0)');
            ctx.beginPath();
            ctx.arc(mx, my, half * 0.34, 0, Math.PI * 2);
            ctx.fillStyle = core;
            ctx.fill();
        }

        ctx.restore();
    }

    /* ── Procedural gun crosshair sprite ─────────────────────────────────
       Lock-on reticle painted on gun / gun-adjacent spell targets during
       the cast wind-up (see _stageGunCrosshair in three-vfx-effects.js).
       Drawn, not loaded: outer ring, cardinal ticks crossing it, inner
       ticks with a centre gap, hot centre dot. Two stroke passes — a wide
       dim red for glow and a thin near-white core — so the additive blend
       reads as a lit HUD element rather than a flat red shape. */
    function _drawCrosshairCell(ctx, cx, cy, sz) {
        var half = sz / 2, mx = cx + half, my = cy + half;
        ctx.save();
        ctx.clearRect(cx, cy, sz, sz);
        ctx.lineCap = 'round';
        var passes = [
            { w: sz * 0.070, col: 'rgba(255,55,25,0.50)' },
            { w: sz * 0.026, col: 'rgba(255,225,210,0.95)' }
        ];
        for (var pi = 0; pi < passes.length; pi++) {
            ctx.strokeStyle = passes[pi].col;
            ctx.lineWidth = passes[pi].w;
            ctx.beginPath();
            ctx.arc(mx, my, half * 0.64, 0, Math.PI * 2);
            ctx.stroke();
            for (var i = 0; i < 4; i++) {
                var a = i * Math.PI / 2;
                var ux = Math.cos(a), uy = Math.sin(a);
                /* cardinal tick crossing the ring */
                ctx.beginPath();
                ctx.moveTo(mx + ux * half * 0.48, my + uy * half * 0.48);
                ctx.lineTo(mx + ux * half * 0.92, my + uy * half * 0.92);
                ctx.stroke();
                /* inner tick, stopping short of the centre */
                ctx.beginPath();
                ctx.moveTo(mx + ux * half * 0.15, my + uy * half * 0.15);
                ctx.lineTo(mx + ux * half * 0.34, my + uy * half * 0.34);
                ctx.stroke();
            }
        }
        var dot = ctx.createRadialGradient(mx, my, 0, mx, my, half * 0.10);
        dot.addColorStop(0.00, 'rgba(255,255,255,1)');
        dot.addColorStop(0.50, 'rgba(255,120,80,0.9)');
        dot.addColorStop(1.00, 'rgba(255,55,25,0)');
        ctx.beginPath();
        ctx.arc(mx, my, half * 0.10, 0, Math.PI * 2);
        ctx.fillStyle = dot;
        ctx.fill();
        ctx.restore();
    }

    /* ═══ SHAPED SPRITE PACK (2026-08-04) ════════════════════════════════
       Every particle used to be a 64px soft radial/linear gradient — the
       whole game was built out of fuzzy blobs, which is exactly why spells
       read as FLAT no matter how well they were staged. This pack redraws
       the most-used sprites as real SHAPES at hi-res (128–192px): sparks
       are 4-point anamorphic glints, embers have a hot nucleus and a
       flickered rim, smoke is a lobed billow with eroded holes, flames are
       crisp layered tongues, ice is faceted crystal, shockwaves are sharp
       double bands, scorch is a cracked burn. The textures land in
       _hiResTextures, which _getSpriteTexture already prefers over the
       atlas — so every one of the ~600 effect recipes upgrades without a
       single recipe edit. Colors are BAKED (like the gradient cells they
       replace) so the existing white-material + optional-tint pipeline is
       untouched. All drawing is seeded-deterministic: same art every boot.
       ─────────────────────────────────────────────────────────────────── */
    function _sRand(seed) {
        var s = seed >>> 0;
        return function () {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    /* soft radial blob at (x,y) — the workhorse under most shapes */
    function _blob(ctx, x, y, r, stops) {
        var g = ctx.createRadialGradient(x, y, 0, x, y, r);
        for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.fill();
    }

    /* 4-point star glint: two crossed tapered rays + hot core + halo.
       ratio squashes the vertical pair (anamorphic look), rot tilts it. */
    function _drawGlint(ctx, S, o) {
        var c = S / 2;
        var col = o.col, hot = o.hot || 'rgba(255,255,255,1)';
        ctx.save();
        ctx.translate(c, c);
        if (o.rot) ctx.rotate(o.rot);
        _blob(ctx, 0, 0, S * (o.halo != null ? o.halo : 0.34),
              [[0, col.replace('%A', '0.55')], [0.6, col.replace('%A', '0.18')], [1, col.replace('%A', '0')]]);
        function ray(len, wid, ang) {
            ctx.save();
            ctx.rotate(ang);
            var g = ctx.createLinearGradient(-len, 0, len, 0);
            g.addColorStop(0.0, col.replace('%A', '0'));
            g.addColorStop(0.28, col.replace('%A', '0.75'));
            g.addColorStop(0.5, hot);
            g.addColorStop(0.72, col.replace('%A', '0.75'));
            g.addColorStop(1.0, col.replace('%A', '0'));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(-len, 0);
            ctx.quadraticCurveTo(0, -wid, len, 0);
            ctx.quadraticCurveTo(0, wid, -len, 0);
            ctx.fill();
            ctx.restore();
        }
        var L = S * (o.len != null ? o.len : 0.46);
        var W = S * (o.wid != null ? o.wid : 0.05);
        var vr = o.vRatio != null ? o.vRatio : 0.72;
        ray(L, W, 0);
        ray(L * vr, W, Math.PI / 2);
        if (o.diag) { ray(L * 0.42, W * 0.7, Math.PI / 4); ray(L * 0.42, W * 0.7, -Math.PI / 4); }
        _blob(ctx, 0, 0, S * 0.09, [[0, hot], [0.5, col.replace('%A', '0.9')], [1, col.replace('%A', '0')]]);
        ctx.restore();
    }

    /* lobed billow: N overlapping blobs around the centre with speckled
       erosion holes — smoke / dust / explosion cores */
    function _drawBillow(ctx, S, o) {
        var c = S / 2, rnd = _sRand(o.seed || 0xB111);
        var n = o.lobes || 7;
        for (var i = 0; i < n; i++) {
            var a = (i / n) * 6.2832 + rnd() * 1.1;
            var d = S * (0.10 + rnd() * (o.spread != null ? o.spread : 0.16));
            var r = S * (o.lobeR != null ? o.lobeR : 0.20) * (0.75 + rnd() * 0.5);
            _blob(ctx, c + Math.cos(a) * d, c + Math.sin(a) * d, r, o.stops);
        }
        _blob(ctx, c, c, S * 0.24, o.coreStops || o.stops);
        if (o.holes) {
            ctx.save();
            ctx.globalCompositeOperation = 'destination-out';
            for (var h = 0; h < o.holes; h++) {
                var ha = rnd() * 6.2832, hd = S * (0.16 + rnd() * 0.26);
                var hx = c + Math.cos(ha) * hd, hy = c + Math.sin(ha) * hd;
                _blob(ctx, hx, hy, S * (0.03 + rnd() * 0.05),
                      [[0, 'rgba(0,0,0,0.85)'], [1, 'rgba(0,0,0,0)']]);
            }
            ctx.restore();
        }
    }

    /* ── THE RIOT PASS, phase B (2026-11-08): concise painted puffs (guide p.28-30) ───────────────────────────────────
       The seven soft billows (smoke, smoke-soft, dust-puff, poison-mist, void-mist, shadow-wisp, explosion-orange) were
       piles of radial blobs with speckled erosion holes: soft everywhere and noisy, the look the guide's "don't" slides
       show. Each is now 3-4 FLAT value bands inside one scalloped silhouette with a crisp outer edge. Smoke and dust
       carry their light band toward the top (their spin is held to ±30° so the light stays up) and fade softly
       underneath; smoke-soft keeps a soft rim so a Smoke Screen bank still merges into one cloud; the explosion is a
       dark-red rim, orange lobes, yellow, a warm core under 92 % and a few sharp shards. Same canvas sizes and the
       same colour families as before, so tints and blends behave the same. The painted state follows _rvShapesOn()
       live: flipping the switch repaints these canvases in place (_rvRepaintShapes). */
    function _rvLobed(ctx, cx, cy, R, n, amp, ph, rot, rnd) {
        /* n scallops, each its own height (rnd), meeting in sharp valleys: a cloud, not a flower */
        var f = [], i;
        for (i = 0; i < n; i++) f.push(rnd ? 0.5 + rnd() * 1.0 : 1);
        var steps = n * 12;
        ctx.beginPath();
        for (i = 0; i <= steps; i++) {
            var a = (i / steps) * 6.2832, u = a * n / 2 + ph;
            var k = ((Math.floor(u / 3.14159265) % n) + n) % n;
            var r = R * (1 + amp * f[k] * Math.pow(Math.abs(Math.sin(u)), 0.6));
            var x = cx + Math.cos(a + rot) * r, y = cy + Math.sin(a + rot) * r * 0.92;
            if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
    }
    /* o: seed, lobes, amp, r0 (outer radius / S), dr (radius step per band), dx / dy (band offset per band / S),
       bands (opaque colours, outer first), alpha (one flat alpha for the whole puff), under (0..1 soft underside),
       rim (0..1 soft outer rim instead of a crisp one) */
    /* THE REAL WATER: one bead of water seen against the light. Its body is see-through blue, darker at the rim where
       the light bends away, a bright refracted crescent on the side away from the sun, a hard white sun glint. Drawn
       round; the streak (_RV_STREAK) pulls it into a falling streak of water as it flies. */
    function _wrDrop(ctx, S) {
        /* the bead is small in its square (a big spawn size stays a drop, not a pale disc) and clear in the middle: water is
           seen by its rim and its glints, not by a body of colour */
        var c = S / 2, r = S * 0.2;
        var g = ctx.createRadialGradient(c - r * 0.2, c - r * 0.25, r * 0.05, c, c, r);
        g.addColorStop(0, 'rgba(170,220,250,0.28)'); g.addColorStop(0.6, 'rgba(70,150,220,0.5)');
        g.addColorStop(0.86, 'rgba(30,96,176,0.9)'); g.addColorStop(0.97, 'rgba(20,70,150,0.85)'); g.addColorStop(1, 'rgba(20,70,150,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c, c, r, 0, 6.2832); ctx.fill();
        /* the refracted light pooled in the lower rim */
        ctx.strokeStyle = 'rgba(190,236,255,0.9)'; ctx.lineWidth = S * 0.025; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(c, c, r * 0.76, 0.45, 2.65); ctx.stroke();
        /* the sun glint */
        _blob(ctx, c - r * 0.36, c - r * 0.4, r * 0.32, [[0, 'rgba(255,255,255,1)'], [0.4, 'rgba(255,255,255,0.9)'], [1, 'rgba(255,255,255,0)']]);
    }
    /* THE REAL WATER: spray. Three lobed bands (blue-grey shade under, white on top) like the painted smoke, a soft rim,
       and a sprinkle of fine drops round its edge so it reads as water thrown into the air, not fog */
    function _wrMist(ctx, S) {
        _rvPuff(ctx, S, { seed: 0x3A7E, lobes: 7, amp: 0.3, r0: 0.3, dr: 0.07, dx: -0.02, dy: -0.04, alpha: 0.38, rim: 0.55, under: 0.35,
            bands: ['rgb(120,170,214)', 'rgb(178,214,240)', 'rgb(228,244,255)'] });
        var rnd = _sRand(0x3A7F), c = S / 2;
        for (var i = 0; i < 26; i++) {
            var a = rnd() * 6.2832, d = S * (0.2 + rnd() * 0.24), rr = S * (0.008 + rnd() * 0.014);
            ctx.fillStyle = i % 3 ? 'rgba(236,248,255,0.9)' : 'rgba(120,186,236,0.9)';
            ctx.beginPath(); ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, rr, 0, 6.2832); ctx.fill();
        }
    }
    function _rvPuff(ctx, S, o) {
        var c = S / 2, rnd = _sRand(o.seed), ph = rnd() * 3, n = o.lobes || 5;
        for (var b = 0; b < o.bands.length; b++) {
            ctx.fillStyle = o.bands[b];
            _rvLobed(ctx, c + b * S * (o.dx || 0), c + b * S * (o.dy || 0), S * (o.r0 - b * o.dr), n, o.amp || 0.3,
                     ph + b * 0.8 + rnd() * 0.4, (o.rot || 0) + b * 0.35, rnd);
            ctx.fill();
        }
        ctx.save();
        ctx.globalCompositeOperation = 'destination-in';
        if (o.rim) {
            var rg = ctx.createRadialGradient(c, c, 0, c, c, S * o.r0 * (1 + (o.amp || 0.3)));
            rg.addColorStop(0, 'rgba(0,0,0,' + o.alpha + ')');
            rg.addColorStop(1 - o.rim, 'rgba(0,0,0,' + o.alpha + ')');
            rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg;
        } else {
            ctx.fillStyle = 'rgba(0,0,0,' + o.alpha + ')';
        }
        ctx.fillRect(0, 0, S, S);
        if (o.under) {
            ctx.globalCompositeOperation = 'destination-out';
            var g = ctx.createLinearGradient(0, S * 0.55, 0, S * 0.94);
            g.addColorStop(0, 'rgba(0,0,0,0)');
            g.addColorStop(1, 'rgba(0,0,0,' + o.under + ')');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, S, S);
        }
        ctx.restore();
    }
    var _RV_PAINT = {
        'smoke': function (ctx, S) {
            _rvPuff(ctx, S, { seed: 0x50B0, lobes: 5, amp: 0.32, r0: 0.31, dr: 0.075, dx: -0.03, dy: -0.045, alpha: 0.82, under: 0.8,
                bands: ['rgb(40,36,35)', 'rgb(74,67,63)', 'rgb(118,109,102)'] });
        },
        'smoke-soft': function (ctx, S) {
            _rvPuff(ctx, S, { seed: 0x50B1, lobes: 6, amp: 0.28, r0: 0.32, dr: 0.07, dy: -0.02, alpha: 0.6, rim: 0.28,
                bands: ['rgb(116,110,103)', 'rgb(146,139,130)', 'rgb(178,170,160)'] });
        },
        'dust-puff': function (ctx, S) {
            _rvPuff(ctx, S, { seed: 0xD05B, lobes: 6, amp: 0.3, r0: 0.31, dr: 0.075, dx: -0.03, dy: -0.045, alpha: 0.78, under: 0.75,
                bands: ['rgb(124,107,82)', 'rgb(170,151,118)', 'rgb(212,196,164)'] });
        },
        'poison-mist': function (ctx, S) {
            _rvPuff(ctx, S, { seed: 0x901B, lobes: 6, amp: 0.3, r0: 0.31, dr: 0.08, alpha: 0.72,
                bands: ['rgb(34,92,26)', 'rgb(66,146,44)', 'rgb(122,208,80)'] });
            var rnd = _sRand(0x9014), c = S / 2;
            for (var i = 0; i < 4; i++) {
                var a = rnd() * 6.2832, d = S * (0.08 + rnd() * 0.16);
                ctx.strokeStyle = 'rgba(190,255,130,0.85)';
                ctx.lineWidth = S * 0.012;
                ctx.beginPath(); ctx.arc(c + Math.cos(a) * d, c + Math.sin(a) * d, S * (0.022 + rnd() * 0.022), 0, 6.2832); ctx.stroke();
            }
        },
        'void-mist': function (ctx, S) {
            _rvPuff(ctx, S, { seed: 0x701B, lobes: 6, amp: 0.32, r0: 0.31, dr: 0.08, alpha: 0.75,
                bands: ['rgb(84,36,126)', 'rgb(132,66,184)', 'rgb(40,14,66)'] });
        },
        'shadow-wisp': function (ctx, S) {
            _rvPuff(ctx, S, { seed: 0x5AD8, lobes: 5, amp: 0.34, r0: 0.31, dr: 0.08, alpha: 0.8,
                bands: ['rgb(70,50,92)', 'rgb(44,30,60)', 'rgb(24,15,34)'] });
        },
        'explosion-orange': function (ctx, S) {
            var c = S / 2, rnd = _sRand(0xB0B0), ph = 0.7;
            var bands = [[0.30, 7, 0.35, 'rgba(150,34,14,0.8)'], [0.25, 7, 0.3, 'rgb(240,96,26)'],
                         [0.18, 6, 0.28, 'rgb(255,170,48)'], [0.11, 5, 0.25, 'rgb(255,222,120)']];
            for (var b = 0; b < bands.length; b++) {
                ctx.fillStyle = bands[b][3];
                _rvLobed(ctx, c, c, S * bands[b][0], bands[b][1], bands[b][2], ph + rnd() * 0.6, b * 0.3, rnd);
                ctx.fill();
            }
            _blob(ctx, c, c, S * 0.08, [[0, 'rgba(242,232,196,0.95)'], [1, 'rgba(255,222,150,0)']]);
            ctx.fillStyle = 'rgba(255,190,80,0.95)';
            for (var i = 0; i < 6; i++) {
                var a = i * 1.05 + rnd() * 0.4, r0 = S * 0.26, r1 = S * (0.40 + rnd() * 0.06);
                ctx.beginPath();
                ctx.moveTo(c + Math.cos(a - 0.07) * r0, c + Math.sin(a - 0.07) * r0);
                ctx.lineTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1);
                ctx.lineTo(c + Math.cos(a + 0.07) * r0, c + Math.sin(a + 0.07) * r0);
                ctx.closePath(); ctx.fill();
            }
        },
    };
    /* THE RIOT PASS, phase C (guide p.19-21: analogous colours; a complementary one only as the quiet secondary).
       The palette audit (docs/notes/spells-vfx.md) found one clash: 'psi-pulse' (the psychic / mind mote, 95 uses)
       was mint green and magenta at the same strength, the guide's Lulu "don't". Psychic is pink + violet (THE PSYCHIC
       PASS), so the mote is now pink-violet with the mint kept as one faint ring. */
    var _RV_PAINT_C = {
        'psi-pulse': function (ctx, S) {
            var c = S / 2;
            _blob(ctx, c, c, S * 0.46,
                  [[0, 'rgba(255,240,252,0.9)'], [0.3, 'rgba(250,170,240,0.6)'], [0.62, 'rgba(200,90,230,0.4)'], [1, 'rgba(130,40,170,0)']]);
            for (var i = 1; i <= 3; i++) {
                ctx.strokeStyle = i === 2 ? 'rgba(160,255,210,0.16)' : 'rgba(235,140,255,' + (0.65 - i * 0.12) + ')';
                ctx.lineWidth = S * 0.022;
                ctx.beginPath(); ctx.arc(c, c, S * (0.12 + i * 0.106), 0, 6.2832); ctx.stroke();
            }
        },
    };
    var _rvColorPainted = null;      // the state the phase C canvases were last painted in (null = not built yet)

    /* the puffs whose light band sits toward the top: their spin is held so the light stays up */
    var _RV_LIT = { 'smoke': 1, 'dust-puff': 1 };
    var _rvShapesPainted = null;     // the state the canvases were last painted in (null = not built yet)
    function _rvRepaintShapes() {
        _rvShapesPainted = _rvShapesOn();
        _rvColorPainted = _rvColorOn();
        var keys = Object.keys(_RV_PAINT).concat(Object.keys(_RV_PAINT_C));
        for (var ki = 0; ki < keys.length; ki++) {
            var k = keys[ki];
            var def = _shapedHiResDefs[k], tex = _hiResTextures[k];
            if (!def || !tex || !tex.image || !tex.image.getContext) continue;
            var cvs = tex.image, ctx = cvs.getContext('2d');
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
            ctx.clearRect(0, 0, cvs.width, cvs.height);
            try { def.draw(ctx, def.sz); } catch (e) { console.warn('[ThreeVFX] puff repaint failed: ' + k, e); }
            tex.needsUpdate = true;
        }
    }
    /* small fast bits that streak along their path (guide p.30), with the longest streak each may grow to.
       Chunks and shards stay short; their tumble blends into the streak and back as they speed up and slow down. */
    var _RV_STREAK = { 'ember': 3.5, 'water-splash': 3.5, 'sand-particle': 3, 'ice-shard': 3,
                       'debris': 2.2, 'rock-debris': 2.2, 'mud-chunk': 2.2 };

    /* crisp flame tongue pointing UP: layered teardrop silhouettes with a
       wavering edge — outer body, mid heat, white-hot core */
    function _drawTongue(ctx, S, layers, seed) {
        var rnd = _sRand(seed || 0xF1A);
        for (var li = 0; li < layers.length; li++) {
            var L = layers[li];
            var w = S * L.w, hTop = S * (1 - L.h), base = S * (L.base != null ? L.base : 0.94);
            var cx = S / 2 + (L.dx || 0) * S;
            ctx.fillStyle = L.col;
            ctx.beginPath();
            ctx.moveTo(cx, hTop);
            var side, k, px, py;
            /* right edge down */
            for (k = 1; k <= 4; k++) {
                side = k / 4;
                px = cx + w * Math.sin(side * Math.PI) * (0.86 + rnd() * 0.3);
                py = hTop + (base - hTop) * side;
                ctx.quadraticCurveTo(px + w * 0.16, py - (base - hTop) * 0.1, px, py);
            }
            /* left edge back up */
            for (k = 3; k >= 0; k--) {
                side = k / 4;
                px = cx - w * Math.sin(side * Math.PI) * (0.86 + rnd() * 0.3);
                py = hTop + (base - hTop) * side;
                ctx.quadraticCurveTo(px - w * 0.16, py + (base - hTop) * 0.06, px, py);
            }
            ctx.closePath();
            ctx.fill();
        }
    }

    /* ring band with optional ticks / second echo band / speckle flecks */
    function _drawBand(ctx, S, o) {
        var c = S / 2, rnd = _sRand(o.seed || 0xB43D);
        function band(rad, thick, col0, col1, alpha) {
            var inner = Math.max(0, rad - thick), outer = Math.min(c, rad + thick);
            var g = ctx.createRadialGradient(c, c, inner, c, c, outer);
            g.addColorStop(0, col1.replace('%A', '0'));
            g.addColorStop(0.45, col0.replace('%A', String(alpha)));
            g.addColorStop(0.55, col0.replace('%A', String(alpha)));
            g.addColorStop(1, col1.replace('%A', '0'));
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(c, c, outer, 0, 6.2832);
            ctx.arc(c, c, inner, 0, 6.2832, true); ctx.fill();
        }
        band(S * o.r, S * o.t, o.hot, o.col, o.a != null ? o.a : 0.95);
        if (o.echo) band(S * o.echo, S * o.t * 0.45, o.col, o.col, 0.5);
        if (o.inner) band(S * o.inner, S * o.t * 0.4, o.col, o.col, 0.4);
        if (o.ticks) {
            ctx.strokeStyle = o.hot.replace('%A', '0.9');
            ctx.lineCap = 'round';
            ctx.lineWidth = S * 0.012;
            for (var i = 0; i < o.ticks; i++) {
                var a = (i / o.ticks) * 6.2832;
                ctx.beginPath();
                ctx.moveTo(c + Math.cos(a) * S * (o.r - o.t * 1.5), c + Math.sin(a) * S * (o.r - o.t * 1.5));
                ctx.lineTo(c + Math.cos(a) * S * (o.r + o.t * 1.5), c + Math.sin(a) * S * (o.r + o.t * 1.5));
                ctx.stroke();
            }
        }
        if (o.flecks) {
            for (var f = 0; f < o.flecks; f++) {
                var fa = rnd() * 6.2832, fd = S * (o.r + 0.02 + rnd() * 0.1);
                if (fd > c * 0.98) continue;
                _blob(ctx, c + Math.cos(fa) * fd, c + Math.sin(fa) * fd,
                      S * (0.008 + rnd() * 0.014),
                      [[0, o.hot.replace('%A', '0.9')], [1, o.hot.replace('%A', '0')]]);
            }
        }
    }

    /* horizontal energy lance: layered halo + white core line + striations.
       For the 'linear right' beam sprites that get stretched along quads. */
    function _drawLance(ctx, S, o) {
        var mid = S / 2;
        function bar(hh, col0, col1, aPk) {
            var g = ctx.createLinearGradient(0, 0, S, 0);
            g.addColorStop(0, col1.replace('%A', '0'));
            g.addColorStop(0.16, col0.replace('%A', String(aPk * 0.55)));
            g.addColorStop(0.5, col0.replace('%A', String(aPk)));
            g.addColorStop(0.84, col0.replace('%A', String(aPk * 0.55)));
            g.addColorStop(1, col1.replace('%A', '0'));
            var gv = ctx.createLinearGradient(0, mid - hh, 0, mid + hh);
            gv.addColorStop(0, 'rgba(0,0,0,0)');
            gv.addColorStop(0.5, 'rgba(255,255,255,1)');
            gv.addColorStop(1, 'rgba(0,0,0,0)');
            var tmp = document.createElement('canvas');
            tmp.width = S; tmp.height = S;
            var tc = tmp.getContext('2d');
            tc.fillStyle = g; tc.fillRect(0, mid - hh, S, hh * 2);
            tc.globalCompositeOperation = 'destination-in';
            tc.fillStyle = gv; tc.fillRect(0, mid - hh, S, hh * 2);
            ctx.drawImage(tmp, 0, 0);
        }
        bar(S * (o.halo != null ? o.halo : 0.30), o.col, o.col, 0.55);
        bar(S * 0.12, o.col, o.col, 0.9);
        bar(S * 0.035, o.hot || 'rgba(255,255,255,%A)', o.col, 1);
        if (o.striate) {
            var rnd = _sRand(o.seed || 0x57A1);
            ctx.globalCompositeOperation = 'lighter';
            for (var i = 0; i < o.striate; i++) {
                var y = mid + (rnd() - 0.5) * S * 0.3;
                var x0 = rnd() * S * 0.5, len = S * (0.2 + rnd() * 0.4);
                var g2 = ctx.createLinearGradient(x0, 0, x0 + len, 0);
                g2.addColorStop(0, o.col.replace('%A', '0'));
                g2.addColorStop(0.5, o.col.replace('%A', '0.5'));
                g2.addColorStop(1, o.col.replace('%A', '0'));
                ctx.fillStyle = g2;
                ctx.fillRect(x0, y - S * 0.006, len, S * 0.012);
            }
            ctx.globalCompositeOperation = 'source-over';
        }
    }

    /* faceted crystal star: n sharp tapered arms + facet strokes + core */
    function _drawCrystal(ctx, S, o) {
        var c = S / 2, rnd = _sRand(o.seed || 0x1CE);
        var n = o.arms || 6;
        for (var i = 0; i < n; i++) {
            var a = (i / n) * 6.2832 + (o.rot || 0);
            var len = S * (o.len != null ? o.len : 0.42) * (0.8 + rnd() * 0.35);
            var wid = S * (o.wid != null ? o.wid : 0.055);
            ctx.save();
            ctx.translate(c, c); ctx.rotate(a);
            var g = ctx.createLinearGradient(0, 0, len, 0);
            g.addColorStop(0, o.hot);
            g.addColorStop(0.45, o.col.replace('%A', '0.95'));
            g.addColorStop(1, o.col.replace('%A', '0.1'));
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, -wid);
            ctx.lineTo(len * 0.62, -wid * 0.5);
            ctx.lineTo(len, 0);
            ctx.lineTo(len * 0.62, wid * 0.5);
            ctx.lineTo(0, wid);
            ctx.closePath();
            ctx.fill();
            if (o.branch) {
                for (var b = 0; b < 2; b++) {
                    var bt = 0.35 + b * 0.25;
                    ctx.strokeStyle = o.col.replace('%A', '0.8');
                    ctx.lineWidth = wid * 0.5;
                    ctx.lineCap = 'round';
                    ctx.beginPath();
                    ctx.moveTo(len * bt, 0);
                    ctx.lineTo(len * (bt + 0.14), -len * 0.13);
                    ctx.moveTo(len * bt, 0);
                    ctx.lineTo(len * (bt + 0.14), len * 0.13);
                    ctx.stroke();
                }
            }
            ctx.restore();
        }
        _blob(ctx, c, c, S * 0.12, [[0, o.hot], [0.6, o.col.replace('%A', '0.8')], [1, o.col.replace('%A', '0')]]);
    }

    /* irregular angular chunk with lit/shadow facets (debris / rock) */
    function _drawChunk(ctx, S, o) {
        var c = S / 2, rnd = _sRand(o.seed || 0xC4);
        var n = 7, pts = [];
        for (var i = 0; i < n; i++) {
            var a = (i / n) * 6.2832;
            var r = S * (0.2 + rnd() * 0.17);
            pts.push([c + Math.cos(a) * r, c + Math.sin(a) * r]);
        }
        ctx.fillStyle = o.base;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (var k = 1; k < n; k++) ctx.lineTo(pts[k][0], pts[k][1]);
        ctx.closePath(); ctx.fill();
        /* lit top-left facet + shadowed bottom-right facet */
        ctx.fillStyle = o.lit;
        ctx.beginPath();
        ctx.moveTo(pts[0][0], pts[0][1]);
        ctx.lineTo(pts[1][0], pts[1][1]);
        ctx.lineTo(pts[2][0], pts[2][1]);
        ctx.lineTo(c, c);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = o.dark;
        ctx.beginPath();
        ctx.moveTo(pts[3][0], pts[3][1]);
        ctx.lineTo(pts[4][0], pts[4][1]);
        ctx.lineTo(pts[5][0], pts[5][1]);
        ctx.lineTo(c, c);
        ctx.closePath(); ctx.fill();
    }

    /* the pack itself: key → { sz, draw }. Baked colors mirror the gradient
       cells these replace, so tint/blend behaviour is unchanged. */
    var _shapedHiResDefs = {

        /* ── impact / light ─────────────────────────────────────────── */
        'flash': { sz: 160, draw: function (ctx, S) {
            _blob(ctx, S / 2, S / 2, S * 0.5,
                  [[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,244,200,0.9)'],
                   [0.45, 'rgba(255,190,90,0.55)'], [0.7, 'rgba(255,120,30,0.2)'], [1, 'rgba(180,60,10,0)']]);
            _drawGlint(ctx, S, { col: 'rgba(255,232,170,%A)', len: 0.5, wid: 0.035, vRatio: 1.0, diag: true, halo: 0.0 });
        }},
        'muzzle-flash': { sz: 128, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0x30F1A5);
            for (var i = 0; i < 7; i++) {
                var a = (i / 7) * 6.2832 + rnd() * 0.5;
                var len = S * (0.28 + rnd() * 0.2);
                ctx.save(); ctx.translate(c, c); ctx.rotate(a);
                var g = ctx.createLinearGradient(0, 0, len, 0);
                g.addColorStop(0, 'rgba(255,255,240,1)');
                g.addColorStop(0.5, 'rgba(255,220,110,0.85)');
                g.addColorStop(1, 'rgba(255,150,40,0)');
                ctx.fillStyle = g;
                ctx.beginPath();
                ctx.moveTo(0, -S * 0.05); ctx.lineTo(len, 0); ctx.lineTo(0, S * 0.05);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            }
            _blob(ctx, c, c, S * 0.2, [[0, 'rgba(255,255,255,1)'], [0.6, 'rgba(255,235,160,0.8)'], [1, 'rgba(255,180,60,0)']]);
        }},

        /* ── sparks: anamorphic glints ──────────────────────────────── */
        'spark-elec':    { sz: 128, draw: function (ctx, S) { _drawGlint(ctx, S, { col: 'rgba(120,200,255,%A)', len: 0.48, wid: 0.05, diag: true }); }},
        'spark-blue':    { sz: 128, draw: function (ctx, S) { _drawGlint(ctx, S, { col: 'rgba(80,180,255,%A)', len: 0.44, wid: 0.05 }); }},
        'spark-pink':    { sz: 128, draw: function (ctx, S) { _drawGlint(ctx, S, { col: 'rgba(255,90,190,%A)', len: 0.44, wid: 0.05 }); }},
        'steel-spark':   { sz: 128, draw: function (ctx, S) { _drawGlint(ctx, S, { col: 'rgba(255,235,160,%A)', len: 0.55, wid: 0.038, vRatio: 0.45 }); }},
        'divine-sparkle':{ sz: 128, draw: function (ctx, S) { _drawGlint(ctx, S, { col: 'rgba(255,244,190,%A)', len: 0.5, wid: 0.06, diag: true, halo: 0.3 }); }},
        'ember': { sz: 96, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0xE3B);
            _blob(ctx, c, c, S * 0.42,
                  [[0, 'rgba(255,220,120,0.7)'], [0.4, 'rgba(255,140,40,0.35)'], [1, 'rgba(180,50,10,0)']]);
            for (var i = 0; i < 8; i++) {
                var a = rnd() * 6.2832, d = S * (0.16 + rnd() * 0.14);
                _blob(ctx, c + Math.cos(a) * d, c + Math.sin(a) * d, S * (0.03 + rnd() * 0.05),
                      [[0, 'rgba(255,190,80,0.9)'], [1, 'rgba(255,120,30,0)']]);
            }
            _blob(ctx, c, c, S * 0.14,
                  [[0, 'rgba(255,255,240,1)'], [0.55, 'rgba(255,210,110,0.95)'], [1, 'rgba(255,140,40,0)']]);
        }},

        /* ── smoke / dust: lobed billows with eroded holes ──────────── */
        'smoke': { sz: 160, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0x50A0, lobes: 8, holes: 9, spread: 0.18,
                stops: [[0, 'rgba(70,60,55,0.8)'], [0.55, 'rgba(45,38,34,0.5)'], [1, 'rgba(25,21,19,0)']],
                coreStops: [[0, 'rgba(85,74,66,0.85)'], [0.6, 'rgba(50,42,38,0.5)'], [1, 'rgba(25,21,19,0)']] });
        }},
        'smoke-soft': { sz: 160, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0x50A1, lobes: 8, holes: 7, spread: 0.2,
                stops: [[0, 'rgba(176,168,158,0.55)'], [0.55, 'rgba(140,132,124,0.34)'], [1, 'rgba(90,86,80,0)']],
                coreStops: [[0, 'rgba(190,182,170,0.6)'], [0.6, 'rgba(150,142,132,0.36)'], [1, 'rgba(96,92,86,0)']] });
        }},
        'dust-puff': { sz: 144, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0xD057, lobes: 7, holes: 6, spread: 0.17,
                stops: [[0, 'rgba(198,180,150,0.7)'], [0.55, 'rgba(162,146,118,0.45)'], [1, 'rgba(110,98,80,0)']] });
        }},
        'poison-mist': { sz: 144, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0x9013, lobes: 7, holes: 5, spread: 0.18,
                stops: [[0, 'rgba(120,220,80,0.6)'], [0.55, 'rgba(70,160,50,0.4)'], [1, 'rgba(30,90,25,0)']] });
            var rnd = _sRand(0x9014), c = S / 2;
            for (var i = 0; i < 5; i++) {
                var a = rnd() * 6.2832, d = S * (0.1 + rnd() * 0.2);
                var x = c + Math.cos(a) * d, y = c + Math.sin(a) * d, r = S * (0.02 + rnd() * 0.025);
                ctx.strokeStyle = 'rgba(190,255,130,0.8)';
                ctx.lineWidth = S * 0.008;
                ctx.beginPath(); ctx.arc(x, y, r, 0, 6.2832); ctx.stroke();
            }
        }},
        'void-mist': { sz: 144, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0x701D, lobes: 8, holes: 8, spread: 0.19,
                stops: [[0, 'rgba(150,80,200,0.65)'], [0.5, 'rgba(96,44,140,0.42)'], [1, 'rgba(30,8,55,0)']],
                coreStops: [[0, 'rgba(40,14,66,0.8)'], [0.55, 'rgba(80,36,120,0.45)'], [1, 'rgba(24,6,44,0)']] });
        }},
        'shadow-wisp': { sz: 144, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0x5AD0, lobes: 7, holes: 8, spread: 0.2,
                stops: [[0, 'rgba(64,44,84,0.7)'], [0.55, 'rgba(40,26,54,0.45)'], [1, 'rgba(16,10,24,0)']] });
        }},
        'explosion-orange': { sz: 192, draw: function (ctx, S) {
            _drawBillow(ctx, S, { seed: 0xB004, lobes: 9, holes: 6, spread: 0.2, lobeR: 0.22,
                stops: [[0, 'rgba(255,200,90,0.95)'], [0.45, 'rgba(255,120,35,0.75)'], [0.8, 'rgba(150,45,10,0.25)'], [1, 'rgba(60,18,4,0)']],
                coreStops: [[0, 'rgba(255,255,235,1)'], [0.4, 'rgba(255,225,140,0.95)'], [1, 'rgba(255,140,40,0)']] });
        }},

        /* ── fire tongues (drawn up; used by y-locked flame quads) ───── */
        'flame': { sz: 160, draw: function (ctx, S) {
            _drawTongue(ctx, S, [
                { w: 0.30, h: 0.86, col: 'rgba(210,60,12,0.85)' },
                { w: 0.235, h: 0.78, col: 'rgba(255,120,28,0.95)', dx: 0.012 },
                { w: 0.165, h: 0.62, col: 'rgba(255,190,70,1)', dx: -0.008 },
                { w: 0.095, h: 0.45, col: 'rgba(255,246,205,1)', base: 0.9 },
            ], 0xF7A3E);
        }},
        'flame-hot': { sz: 160, draw: function (ctx, S) {
            _drawTongue(ctx, S, [
                { w: 0.28, h: 0.82, col: 'rgba(255,150,50,0.9)' },
                { w: 0.20, h: 0.7, col: 'rgba(255,220,120,1)', dx: 0.01 },
                { w: 0.12, h: 0.5, col: 'rgba(255,252,235,1)', base: 0.9 },
            ], 0xF7A3F);
        }},
        'dark-flame': { sz: 160, draw: function (ctx, S) {
            _drawTongue(ctx, S, [
                { w: 0.30, h: 0.84, col: 'rgba(60,16,90,0.9)' },
                { w: 0.22, h: 0.72, col: 'rgba(120,36,170,0.95)', dx: 0.012 },
                { w: 0.14, h: 0.55, col: 'rgba(210,110,255,1)', dx: -0.006 },
                { w: 0.075, h: 0.4, col: 'rgba(255,230,255,1)', base: 0.9 },
            ], 0xDA4C);
        }},

        /* ── ice / frost / snow ─────────────────────────────────────── */
        'ice-shard': { sz: 144, draw: function (ctx, S) {
            _drawCrystal(ctx, S, { seed: 0x1CE5, arms: 6, len: 0.44, wid: 0.06,
                col: 'rgba(140,215,255,%A)', hot: 'rgba(255,255,255,1)' });
        }},
        'frost-crystal': { sz: 144, draw: function (ctx, S) {
            _drawCrystal(ctx, S, { seed: 0xF057, arms: 6, len: 0.46, wid: 0.04, branch: true,
                col: 'rgba(190,235,255,%A)', hot: 'rgba(255,255,255,1)' });
        }},
        'snowflake': { sz: 96, draw: function (ctx, S) {
            _drawCrystal(ctx, S, { seed: 0x5F1A, arms: 6, len: 0.4, wid: 0.03, branch: true,
                col: 'rgba(235,246,255,%A)', hot: 'rgba(255,255,255,0.95)' });
        }},

        /* ── rings / shockwaves (world decals) ──────────────────────── */
        'shockwave': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x540C, r: 0.36, t: 0.045, echo: 0.45, inner: 0.26, flecks: 26,
                col: 'rgba(255,170,60,%A)', hot: 'rgba(255,240,190,%A)' });
        }},
        'target-ring': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x7A61, r: 0.37, t: 0.035, echo: 0.44, ticks: 8,
                col: 'rgba(255,90,35,%A)', hot: 'rgba(255,170,110,%A)', a: 0.95 });
        }},
        'target-ring-gold': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x7A62, r: 0.37, t: 0.035, echo: 0.44, ticks: 12, flecks: 14,
                col: 'rgba(255,205,70,%A)', hot: 'rgba(255,240,180,%A)', a: 0.95 });
        }},
        'target-ring-blue': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x7A63, r: 0.37, t: 0.035, echo: 0.44, ticks: 8,
                col: 'rgba(60,160,255,%A)', hot: 'rgba(180,225,255,%A)', a: 0.95 });
        }},
        'target-ring-green': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x7A64, r: 0.37, t: 0.035, echo: 0.44, ticks: 8,
                col: 'rgba(60,230,140,%A)', hot: 'rgba(190,255,220,%A)', a: 0.95 });
        }},
        'halo-ring': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x4A10, r: 0.38, t: 0.05, inner: 0.28, flecks: 20,
                col: 'rgba(255,215,90,%A)', hot: 'rgba(255,245,200,%A)', a: 0.95 });
        }},
        'stun-ring': { sz: 192, draw: function (ctx, S) {
            _drawBand(ctx, S, { seed: 0x57C2, r: 0.37, t: 0.04, echo: 0.46, ticks: 6, flecks: 10,
                col: 'rgba(200,235,255,%A)', hot: 'rgba(255,255,255,%A)', a: 0.95 });
        }},

        /* ── ground scars ───────────────────────────────────────────── */
        'scorch': { sz: 192, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0x5C0C);
            _drawBillow(ctx, S, { seed: 0x5C0D, lobes: 9, spread: 0.14, lobeR: 0.2,
                stops: [[0, 'rgba(26,14,8,0.95)'], [0.6, 'rgba(38,22,12,0.75)'], [1, 'rgba(50,30,16,0)']] });
            /* radial cracks with faintly glowing inner tips */
            ctx.lineCap = 'round';
            for (var i = 0; i < 9; i++) {
                var a = (i / 9) * 6.2832 + rnd() * 0.5;
                var r0 = S * (0.05 + rnd() * 0.05), r1 = S * (0.26 + rnd() * 0.2);
                var seg = 3 + Math.floor(rnd() * 2), px = c + Math.cos(a) * r0, py = c + Math.sin(a) * r0;
                ctx.strokeStyle = 'rgba(255,120,40,' + (0.35 + rnd() * 0.3) + ')';
                ctx.lineWidth = S * (0.008 + rnd() * 0.008);
                ctx.beginPath(); ctx.moveTo(px, py);
                for (var s2 = 1; s2 <= seg; s2++) {
                    var rr = r0 + (r1 - r0) * (s2 / seg);
                    var aa = a + (rnd() - 0.5) * 0.5;
                    px = c + Math.cos(aa) * rr; py = c + Math.sin(aa) * rr;
                    ctx.lineTo(px, py);
                }
                ctx.stroke();
            }
            _blob(ctx, c, c, S * 0.14, [[0, 'rgba(255,150,50,0.5)'], [0.6, 'rgba(180,70,20,0.25)'], [1, 'rgba(90,30,8,0)']]);
        }},

        /* ── energy lances (linear-right quad sprites) ──────────────── */
        'plasma':    { sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(130,205,255,%A)', striate: 7, seed: 0x9145 }); }},
        'emp-arc':   { sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(150,215,255,%A)', striate: 5, seed: 0x9146 }); }},
        'acid-green':{ sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(190,245,90,%A)', striate: 6, seed: 0x9147 }); }},
        'heat-ray':  { sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(255,130,45,%A)', striate: 7, seed: 0x9148 }); }},
        'laser-pink':{ sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(255,120,220,%A)', striate: 5, seed: 0x9149 }); }},
        'laser-red': { sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(255,80,80,%A)', striate: 5, seed: 0x914A }); }},
        'holy-pillar':{ sz: 160, draw: function (ctx, S) { _drawLance(ctx, S, { col: 'rgba(255,240,190,%A)', striate: 4, seed: 0x914B }); }},

        /* ── jagged lightning streak (vertical, for stretched quads) ── */
        'lightning': { sz: 160, draw: function (ctx, S) {
            var rnd = _sRand(0x1147);
            var passes = [
                { w: S * 0.10, col: 'rgba(110,180,255,0.35)' },
                { w: S * 0.045, col: 'rgba(170,220,255,0.8)' },
                { w: S * 0.018, col: 'rgba(255,255,255,1)' },
            ];
            var pts = [];
            var n = 7;
            for (var i = 0; i <= n; i++) {
                var t = i / n;
                var xo = (i === 0 || i === n) ? 0 : (rnd() - 0.5) * S * 0.34 * Math.sin(t * Math.PI);
                pts.push([S / 2 + xo, t * S]);
            }
            ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            for (var p2 = 0; p2 < passes.length; p2++) {
                ctx.strokeStyle = passes[p2].col;
                ctx.lineWidth = passes[p2].w;
                ctx.beginPath();
                ctx.moveTo(pts[0][0], pts[0][1]);
                for (var k = 1; k < pts.length; k++) ctx.lineTo(pts[k][0], pts[k][1]);
                ctx.stroke();
            }
            /* one fork */
            ctx.strokeStyle = 'rgba(190,225,255,0.7)';
            ctx.lineWidth = S * 0.02;
            ctx.beginPath();
            ctx.moveTo(pts[3][0], pts[3][1]);
            ctx.lineTo(pts[3][0] + S * 0.18, pts[3][1] + S * 0.16);
            ctx.stroke();
        }},

        /* ── liquids / nature / misc ────────────────────────────────── */
        'water-splash': { sz: 144, draw: function (ctx, S) {
            if (_wrOn()) { _wrDrop(ctx, S); return; }
            var c = S / 2, rnd = _sRand(0xA04A);
            _blob(ctx, c, c, S * 0.3, [[0, 'rgba(200,235,255,0.9)'], [0.55, 'rgba(90,170,230,0.55)'], [1, 'rgba(30,90,170,0)']]);
            /* crown of droplet spikes */
            for (var i = 0; i < 9; i++) {
                var a = (i / 9) * 6.2832 + rnd() * 0.3;
                var d = S * (0.22 + rnd() * 0.14);
                var x = c + Math.cos(a) * d, y = c + Math.sin(a) * d;
                _blob(ctx, x, y, S * (0.035 + rnd() * 0.035),
                      [[0, 'rgba(235,250,255,0.95)'], [0.6, 'rgba(120,195,245,0.6)'], [1, 'rgba(60,130,210,0)']]);
            }
            _blob(ctx, c, c, S * 0.1, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(160,215,255,0)']]);
        }},
        /* THE REAL WATER: spray thrown off water — a soft white-blue cloud of fine drops, drawn normally */
        'water-mist': { sz: 160, draw: function (ctx, S) { _wrMist(ctx, S); }},
        'poison-bubble': { sz: 112, draw: function (ctx, S) {
            var c = S / 2;
            _blob(ctx, c, c, S * 0.4, [[0, 'rgba(140,230,80,0.35)'], [0.75, 'rgba(90,180,50,0.5)'], [1, 'rgba(50,120,30,0)']]);
            ctx.strokeStyle = 'rgba(200,255,140,0.9)';
            ctx.lineWidth = S * 0.03;
            ctx.beginPath(); ctx.arc(c, c, S * 0.34, 0, 6.2832); ctx.stroke();
            _blob(ctx, c - S * 0.13, c - S * 0.15, S * 0.08,
                  [[0, 'rgba(240,255,210,0.95)'], [1, 'rgba(200,255,150,0)']]);
        }},
        'bubble': { sz: 112, draw: function (ctx, S) {
            var c = S / 2;
            _blob(ctx, c, c, S * 0.4, [[0, 'rgba(150,200,255,0.18)'], [0.78, 'rgba(140,190,250,0.4)'], [1, 'rgba(90,140,220,0)']]);
            ctx.strokeStyle = 'rgba(220,240,255,0.85)';
            ctx.lineWidth = S * 0.025;
            ctx.beginPath(); ctx.arc(c, c, S * 0.35, 0, 6.2832); ctx.stroke();
            _blob(ctx, c - S * 0.14, c - S * 0.15, S * 0.07,
                  [[0, 'rgba(255,255,255,0.95)'], [1, 'rgba(220,240,255,0)']]);
        }},
        'heal-cross': { sz: 128, draw: function (ctx, S) {
            var c = S / 2, w = S * 0.13, l = S * 0.34;
            _blob(ctx, c, c, S * 0.42, [[0, 'rgba(140,255,180,0.5)'], [0.6, 'rgba(90,220,130,0.2)'], [1, 'rgba(50,150,80,0)']]);
            ctx.fillStyle = 'rgba(210,255,225,0.98)';
            function rrect(x, y, ww, hh) {
                var r = w * 0.4;
                ctx.beginPath();
                ctx.moveTo(x + r, y);
                ctx.arcTo(x + ww, y, x + ww, y + hh, r);
                ctx.arcTo(x + ww, y + hh, x, y + hh, r);
                ctx.arcTo(x, y + hh, x, y, r);
                ctx.arcTo(x, y, x + ww, y, r);
                ctx.fill();
            }
            rrect(c - w / 2, c - l, w, l * 2);
            rrect(c - l, c - w / 2, l * 2, w);
            _blob(ctx, c, c, S * 0.1, [[0, 'rgba(255,255,255,1)'], [1, 'rgba(190,255,215,0)']]);
        }},
        'holy-light': { sz: 144, draw: function (ctx, S) {
            _blob(ctx, S / 2, S / 2, S * 0.5,
                  [[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,245,200,0.9)'], [0.6, 'rgba(255,220,120,0.5)'], [1, 'rgba(200,160,60,0)']]);
            _drawGlint(ctx, S, { col: 'rgba(255,240,180,%A)', len: 0.5, wid: 0.045, vRatio: 1.35, halo: 0 });
        }},
        'psi-pulse': { sz: 144, draw: function (ctx, S) {
            var c = S / 2;
            _blob(ctx, c, c, S * 0.46,
                  [[0, 'rgba(255,255,255,0.9)'], [0.3, 'rgba(190,255,210,0.6)'], [0.62, 'rgba(210,90,230,0.4)'], [1, 'rgba(140,40,170,0)']]);
            for (var i = 1; i <= 3; i++) {
                ctx.strokeStyle = i % 2 ? 'rgba(230,140,255,' + (0.65 - i * 0.12) + ')'
                                        : 'rgba(150,255,200,' + (0.6 - i * 0.12) + ')';
                ctx.lineWidth = S * 0.022;
                ctx.beginPath(); ctx.arc(c, c, S * (0.12 + i * 0.106), 0, 6.2832); ctx.stroke();
            }
        }},
        'vine-green': { sz: 128, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0x1EAF);
            _blob(ctx, c, c, S * 0.34, [[0, 'rgba(215,255,170,0.9)'], [0.55, 'rgba(110,220,80,0.55)'], [1, 'rgba(40,130,40,0)']]);
            /* leaf pods around the core */
            for (var i = 0; i < 5; i++) {
                var a = (i / 5) * 6.2832 + rnd() * 0.4;
                var d = S * 0.22;
                ctx.save();
                ctx.translate(c + Math.cos(a) * d, c + Math.sin(a) * d);
                ctx.rotate(a + Math.PI / 2);
                var lg = ctx.createLinearGradient(0, -S * 0.12, 0, S * 0.12);
                lg.addColorStop(0, 'rgba(190,255,140,0.95)');
                lg.addColorStop(1, 'rgba(60,160,55,0.5)');
                ctx.fillStyle = lg;
                ctx.beginPath();
                ctx.ellipse(0, 0, S * 0.055, S * 0.12, 0, 0, 6.2832);
                ctx.fill();
                ctx.restore();
            }
        }},
        'leaf': { sz: 96, draw: function (ctx, S) {
            var c = S / 2;
            ctx.save();
            ctx.translate(c, c); ctx.rotate(0.6);
            var g = ctx.createLinearGradient(0, -S * 0.3, 0, S * 0.3);
            g.addColorStop(0, 'rgba(120,200,70,0.95)');
            g.addColorStop(1, 'rgba(50,120,35,0.9)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, -S * 0.32);
            ctx.quadraticCurveTo(S * 0.22, -S * 0.05, 0, S * 0.32);
            ctx.quadraticCurveTo(-S * 0.22, -S * 0.05, 0, -S * 0.32);
            ctx.fill();
            ctx.strokeStyle = 'rgba(210,255,170,0.7)';
            ctx.lineWidth = S * 0.018;
            ctx.beginPath(); ctx.moveTo(0, -S * 0.28); ctx.lineTo(0, S * 0.28); ctx.stroke();
            ctx.restore();
        }},
        'petal': { sz: 96, draw: function (ctx, S) {
            var c = S / 2;
            ctx.save();
            ctx.translate(c, c); ctx.rotate(-0.5);
            var g = ctx.createLinearGradient(0, -S * 0.3, 0, S * 0.28);
            g.addColorStop(0, 'rgba(255,225,235,0.95)');
            g.addColorStop(1, 'rgba(250,150,180,0.85)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(0, -S * 0.3);
            ctx.bezierCurveTo(S * 0.26, -S * 0.18, S * 0.2, S * 0.2, 0, S * 0.28);
            ctx.bezierCurveTo(-S * 0.2, S * 0.2, -S * 0.26, -S * 0.18, 0, -S * 0.3);
            ctx.fill();
            ctx.restore();
        }},

        /* ── debris chunks ──────────────────────────────────────────── */
        'debris': { sz: 96, draw: function (ctx, S) {
            _drawChunk(ctx, S, { seed: 0xDE8, base: 'rgba(85,70,52,1)', lit: 'rgba(130,108,82,1)', dark: 'rgba(48,38,28,1)' });
        }},
        'rock-debris': { sz: 96, draw: function (ctx, S) {
            _drawChunk(ctx, S, { seed: 0x40CC, base: 'rgba(140,116,86,1)', lit: 'rgba(196,168,128,1)', dark: 'rgba(88,70,50,1)' });
        }},
        'mud-chunk': { sz: 96, draw: function (ctx, S) {
            _drawChunk(ctx, S, { seed: 0x30D, base: 'rgba(96,74,46,1)', lit: 'rgba(130,102,66,1)', dark: 'rgba(58,44,26,1)' });
        }},

        /* ── meteor: molten rock with a hot leading face ────────────── */
        'meteor': { sz: 160, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0x3E7);
            _blob(ctx, c - S * 0.06, c - S * 0.06, S * 0.5,
                  [[0, 'rgba(255,240,200,0.95)'], [0.35, 'rgba(255,160,60,0.7)'], [0.7, 'rgba(200,80,20,0.3)'], [1, 'rgba(100,30,8,0)']]);
            /* rocky body */
            ctx.fillStyle = 'rgba(52,34,24,0.96)';
            ctx.beginPath();
            for (var i = 0; i <= 9; i++) {
                var a = (i / 9) * 6.2832;
                var r = S * (0.26 + rnd() * 0.05);
                var x = c + Math.cos(a) * r, y = c + Math.sin(a) * r;
                if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
            }
            ctx.closePath(); ctx.fill();
            /* glowing cracks */
            ctx.lineCap = 'round';
            for (var k = 0; k < 6; k++) {
                var ka = rnd() * 6.2832;
                var r0 = S * 0.06, r1 = S * (0.18 + rnd() * 0.1);
                ctx.strokeStyle = 'rgba(255,150,50,' + (0.6 + rnd() * 0.3) + ')';
                ctx.lineWidth = S * (0.012 + rnd() * 0.01);
                ctx.beginPath();
                ctx.moveTo(c + Math.cos(ka) * r0, c + Math.sin(ka) * r0);
                ctx.lineTo(c + Math.cos(ka + 0.4) * r1, c + Math.sin(ka + 0.4) * r1);
                ctx.stroke();
            }
            /* hot leading rim (upper-left) */
            ctx.strokeStyle = 'rgba(255,220,140,0.9)';
            ctx.lineWidth = S * 0.03;
            ctx.beginPath();
            ctx.arc(c, c, S * 0.27, Math.PI * 0.8, Math.PI * 1.6);
            ctx.stroke();
        }},

        /* ── blood decals (globs carry the 3D read; these are marks) ── */
        'blood-splat': { sz: 160, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0xB100D);
            _drawBillow(ctx, S, { seed: 0xB10E, lobes: 8, spread: 0.13, lobeR: 0.17,
                stops: [[0, 'rgba(150,16,16,0.95)'], [0.6, 'rgba(110,10,10,0.8)'], [1, 'rgba(70,5,5,0)']] });
            for (var i = 0; i < 10; i++) {
                var a = rnd() * 6.2832, d = S * (0.3 + rnd() * 0.16);
                _blob(ctx, c + Math.cos(a) * d, c + Math.sin(a) * d, S * (0.015 + rnd() * 0.03),
                      [[0, 'rgba(140,14,14,0.9)'], [1, 'rgba(90,8,8,0)']]);
            }
        }},
        /* THE GORE (2026-10-20): a directional impact spatter pointing +x —
           the wet body where the spray hit, spines thrown forward with a bead
           on each tip, satellite drops stretched along the throw. Crisp
           edges: dried blood on a floor has hard rims, not a soft glow. */
        'blood-spatter': { sz: 192, draw: function (ctx, S) {
            var rnd = _sRand(0x5BA7), cy = S / 2, x0 = S * 0.14, i;
            var body = 'rgba(118,8,8,0.96)', rim = 'rgba(70,3,3,0.95)';
            function drop(x, y, rx, ry, col) {
                ctx.fillStyle = col;
                ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 6.2832); ctx.fill();
            }
            /* spines: tapered streaks fanning forward, a bead at each tip */
            for (i = 0; i < 9; i++) {
                var a = (rnd() - 0.5) * 0.9, len = S * (0.30 + rnd() * 0.42), w = S * (0.012 + rnd() * 0.018);
                var sx = x0 + S * 0.16, ex = sx + Math.cos(a) * len, ey = cy + Math.sin(a) * len;
                ctx.fillStyle = body;
                ctx.beginPath();
                ctx.moveTo(sx, cy - w * 2.2); ctx.lineTo(ex, ey); ctx.lineTo(sx, cy + w * 2.2); ctx.closePath(); ctx.fill();
                drop(ex, ey, w * 2.2, w * 1.7, body);
            }
            /* satellite drops thrown along the axis, smaller the further they flew */
            for (i = 0; i < 22; i++) {
                var f = rnd(), dx = x0 + S * (0.3 + f * 0.62), dy = cy + (rnd() - 0.5) * S * (0.12 + f * 0.5);
                var r = S * (0.026 - f * 0.018 + rnd() * 0.008);
                drop(dx, dy, r * 1.6, r, body);
            }
            /* the wet body: an egg pointing the way it was thrown, darker rim */
            drop(x0 + S * 0.17, cy, S * 0.19, S * 0.135, rim);
            drop(x0 + S * 0.17, cy, S * 0.175, S * 0.12, body);
            for (i = 0; i < 6; i++) {
                var la = rnd() * 6.2832;
                drop(x0 + S * 0.17 + Math.cos(la) * S * 0.15, cy + Math.sin(la) * S * 0.1, S * (0.04 + rnd() * 0.03), S * (0.03 + rnd() * 0.025), body);
            }
            _blob(ctx, x0 + S * 0.12, cy - S * 0.04, S * 0.07, [[0, 'rgba(215,70,60,0.45)'], [1, 'rgba(150,20,20,0)']]);
        }},
        'blood-pool': { sz: 160, draw: function (ctx, S) {
            var c = S / 2, rnd = _sRand(0x9001);
            ctx.fillStyle = 'rgba(90,6,6,0.94)';
            ctx.beginPath();
            for (var i = 0; i <= 11; i++) {
                var a = (i / 11) * 6.2832;
                var r = S * (0.3 + rnd() * 0.1);
                var x = c + Math.cos(a) * r, y = c + Math.sin(a) * r * 0.9;
                if (i === 0) ctx.moveTo(x, y); else ctx.quadraticCurveTo(
                    c + Math.cos(a - 0.28) * r * 1.08, c + Math.sin(a - 0.28) * r * 0.98, x, y);
            }
            ctx.closePath(); ctx.fill();
            _blob(ctx, c - S * 0.08, c - S * 0.06, S * 0.16,
                  [[0, 'rgba(180,40,40,0.5)'], [1, 'rgba(120,10,10,0)']]);
        }},
    };

    /* THE RIOT PASS phase B: the seven puff keys paint the new flat-band puff while _rvShapesOn(), else the old billow */
    (function () {
        for (var k in _RV_PAINT) {
            var def = _shapedHiResDefs[k];
            if (!def) continue;
            (function (key, oldDraw) {
                def.draw = function (ctx, S) { if (_rvShapesOn()) _RV_PAINT[key](ctx, S); else oldDraw(ctx, S); };
            })(k, def.draw);
        }
        /* phase C: the palette fixes paint while _rvColorOn() */
        for (var kc in _RV_PAINT_C) {
            var defc = _shapedHiResDefs[kc];
            if (!defc) continue;
            (function (key, oldDraw) {
                defc.draw = function (ctx, S) { if (_rvColorOn()) _RV_PAINT_C[key](ctx, S); else oldDraw(ctx, S); };
            })(kc, defc.draw);
        }
    })();

    function _buildShapedHiRes() {
        _rvShapesPainted = _rvShapesOn();
        _rvColorPainted = _rvColorOn();
        for (var key in _shapedHiResDefs) {
            var def = _shapedHiResDefs[key];
            var cvs = document.createElement('canvas');
            cvs.width = cvs.height = def.sz;
            try { def.draw(cvs.getContext('2d'), def.sz); } catch (e) {
                console.warn('[ThreeVFX] shaped sprite draw failed: ' + key, e);
                continue;
            }
            var tex = new THREE.CanvasTexture(cvs);
            tex.premultiplyAlpha = false;
            tex.magFilter = THREE.LinearFilter;
            /* a crisp puff edge shimmers when a far, spinning puff samples a 160 px canvas with no mip levels; these keep
               their mips in both painted states (the filter can't change after the first upload) */
            tex.minFilter = _RV_PAINT[key] ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
            tex.needsUpdate = true;
            _hiResTextures[key] = tex;
        }
    }

    function _buildProceduralHiRes() {
        /* crisp 128px crosshair — billboard particles pick the hi-res
           texture over the 64px atlas cell when one exists */
        var xCvs = document.createElement('canvas');
        xCvs.width = _WAVE_HIRES; xCvs.height = _WAVE_HIRES;
        _drawCrosshairCell(xCvs.getContext('2d'), 0, 0, _WAVE_HIRES);
        var xTex = new THREE.CanvasTexture(xCvs);
        xTex.premultiplyAlpha = false;
        xTex.magFilter = THREE.LinearFilter;
        xTex.minFilter = THREE.LinearFilter;
        xTex.needsUpdate = true;
        _hiResTextures['crosshair'] = xTex;

        for (var key in _proceduralDefs) {
            var cvs = document.createElement('canvas');
            cvs.width = _WAVE_HIRES; cvs.height = _WAVE_HIRES;
            var ctx = cvs.getContext('2d');
            _drawWaveFrame(ctx, 0, 0, _WAVE_HIRES, _proceduralDefs[key]);
            var tex = new THREE.CanvasTexture(cvs);
            tex.premultiplyAlpha = false;
            tex.magFilter = THREE.LinearFilter;
            tex.minFilter = THREE.LinearFilter;
            tex.needsUpdate = true;
            _hiResTextures[key] = tex;
        }

        _buildShapedHiRes();
    }

    function _buildAtlas() {
        var cvs = document.createElement('canvas');
        cvs.width = ATLAS_SIZE; cvs.height = ATLAS_SIZE;
        var ctx = cvs.getContext('2d');

        var allKeys = [];
        var key;
        for (key in _gradientDefs) allKeys.push(key);
        for (key in _imageDefs) { if (allKeys.indexOf(key) === -1) allKeys.push(key); }
        for (key in _spriteMap) { if (allKeys.indexOf(key) === -1) allKeys.push(key); }

        for (var i = 0; i < allKeys.length && i < ATLAS_COLS * ATLAS_COLS; i++) {
            var col = i % ATLAS_COLS;
            var row = Math.floor(i / ATLAS_COLS);
            var cx = col * ATLAS_CELL;
            var cy = row * ATLAS_CELL;
            var u0 = col / ATLAS_COLS;
            var v0 = row / ATLAS_COLS;
            var u1 = (col + 1) / ATLAS_COLS;
            var v1 = (row + 1) / ATLAS_COLS;
            _uvLookup[allKeys[i]] = { u0: u0, v0: v0, u1: u1, v1: v1 };

            var gdef = _gradientDefs[allKeys[i]];
            if (gdef) {
                _drawGradientCell(ctx, cx, cy, ATLAS_CELL, gdef);
            } else if (_proceduralDefs[allKeys[i]] != null) {
                _drawWaveFrame(ctx, cx, cy, ATLAS_CELL, _proceduralDefs[allKeys[i]]);
            } else if (allKeys[i] === 'crosshair') {
                _drawCrosshairCell(ctx, cx, cy, ATLAS_CELL);
            } else if (!_imageDefs[allKeys[i]]) {
                var sc = _spriteMap[allKeys[i]];
                if (sc) _drawSoftCircle(ctx, cx, cy, ATLAS_CELL, sc.r, sc.g, sc.b);
            }
        }

        var tex = new THREE.CanvasTexture(cvs);
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearFilter;
        tex.premultiplyAlpha = false;
        tex.needsUpdate = true;
        _atlasTexture = tex;
        _atlasCanvas = cvs;
        _atlasReady = true;

        _extractAllSpriteTextures();

        _buildProceduralHiRes();

        _loadImageSprites(ctx, cvs);

        console.log('[ThreeVFX] atlas built: ' + allKeys.length + ' sprites in ' +
                    ATLAS_SIZE + '×' + ATLAS_SIZE + ' atlas');
        if (allKeys.length > ATLAS_COLS * ATLAS_COLS) {
            console.error('[ThreeVFX] ATLAS OVERFLOW: ' + allKeys.length + ' sprites but only ' +
                          (ATLAS_COLS*ATLAS_COLS) + ' cells!');
        }
        return tex;
    }

    function _drawGradientCell(ctx, cx, cy, sz, def) {
        ctx.save();
        ctx.clearRect(cx, cy, sz, sz);
        var grad;
        var half = sz / 2;
        if (def.type === 'radial') {
            grad = ctx.createRadialGradient(cx + half, cy + half, 0, cx + half, cy + half, half);
        } else if (def.type === 'radial-off') {
            var ox = (def.cx != null ? def.cx : 0.5) * sz;
            var oy = (def.cy != null ? def.cy : 0.5) * sz;
            grad = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + half, cy + half, half);
        } else if (def.type === 'linear') {
            if (def.dir === 'up') {
                grad = ctx.createLinearGradient(cx + half, cy + sz, cx + half, cy);
            } else if (def.dir === 'down') {
                grad = ctx.createLinearGradient(cx + half, cy, cx + half, cy + sz);
            } else {
                grad = ctx.createLinearGradient(cx, cy + half, cx + sz, cy + half);
            }
        }
        for (var i = 0; i < def.stops.length; i++) {
            var s = def.stops[i];
            grad.addColorStop(s[0], 'rgba(' + s[1] + ',' + s[2] + ',' + s[3] + ',' + s[4] + ')');
        }
        ctx.fillStyle = grad;
        if (def.type === 'radial' || def.type === 'radial-off') {
            ctx.beginPath();
            ctx.arc(cx + half, cy + half, half, 0, Math.PI * 2);
            ctx.fill();
        } else {

            var tmp = document.createElement('canvas');
            tmp.width = sz; tmp.height = sz;
            var tc = tmp.getContext('2d');

            var tGrad;
            if (def.dir === 'up') {
                tGrad = tc.createLinearGradient(half, sz, half, 0);
            } else if (def.dir === 'down') {
                tGrad = tc.createLinearGradient(half, 0, half, sz);
            } else {
                tGrad = tc.createLinearGradient(0, half, sz, half);
            }
            for (var gi = 0; gi < def.stops.length; gi++) {
                var gs = def.stops[gi];
                tGrad.addColorStop(gs[0], 'rgba(' + gs[1] + ',' + gs[2] + ',' + gs[3] + ',' + gs[4] + ')');
            }
            tc.fillStyle = tGrad;
            tc.fillRect(0, 0, sz, sz);

            tc.globalCompositeOperation = 'destination-in';
            var mask = tc.createRadialGradient(half, half, 0, half, half, half);
            mask.addColorStop(0, 'rgba(255,255,255,1)');
            mask.addColorStop(0.7, 'rgba(255,255,255,1)');
            mask.addColorStop(1, 'rgba(255,255,255,0)');
            tc.fillStyle = mask;
            tc.fillRect(0, 0, sz, sz);

            ctx.drawImage(tmp, cx, cy);
        }
        ctx.restore();
    }

    function _drawSoftCircle(ctx, cx, cy, sz, r, g, b) {
        var half = sz / 2;
        var grad = ctx.createRadialGradient(cx + half, cy + half, 0, cx + half, cy + half, half);
        grad.addColorStop(0, 'rgba(' + Math.round(r*255) + ',' + Math.round(g*255) + ',' + Math.round(b*255) + ',1)');
        grad.addColorStop(0.5, 'rgba(' + Math.round(r*255) + ',' + Math.round(g*255) + ',' + Math.round(b*255) + ',0.6)');
        grad.addColorStop(1, 'rgba(' + Math.round(r*255) + ',' + Math.round(g*255) + ',' + Math.round(b*255) + ',0)');
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx + half, cy + half, half, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
    }

    function _extractAllSpriteTextures() {
        for (var key in _uvLookup) {
            _spriteTextures[key] = _extractSpriteTexture(key);
        }
    }

    function _extractSpriteTexture(spriteKey) {
        var uv = _uvLookup[spriteKey];
        if (!uv || !_atlasCanvas) return null;
        var px = Math.round(uv.u0 * ATLAS_SIZE);
        var py = Math.round(uv.v0 * ATLAS_SIZE);
        var cvs = document.createElement('canvas');
        cvs.width = ATLAS_CELL; cvs.height = ATLAS_CELL;
        var ctx = cvs.getContext('2d');
        ctx.drawImage(_atlasCanvas, px, py, ATLAS_CELL, ATLAS_CELL, 0, 0, ATLAS_CELL, ATLAS_CELL);
        var tex = new THREE.CanvasTexture(cvs);
        tex.premultiplyAlpha = false;
        tex.magFilter = THREE.LinearFilter;
        tex.minFilter = THREE.LinearFilter;

        tex._srcCanvas = cvs;
        tex._srcCtx = ctx;
        return tex;
    }

    function _refreshSpriteTexture(spriteKey) {
        var uv = _uvLookup[spriteKey];
        var tex = _spriteTextures[spriteKey];
        if (!uv || !tex || !_atlasCanvas) return;
        var px = Math.round(uv.u0 * ATLAS_SIZE);
        var py = Math.round(uv.v0 * ATLAS_SIZE);
        tex._srcCtx.clearRect(0, 0, ATLAS_CELL, ATLAS_CELL);
        tex._srcCtx.drawImage(_atlasCanvas, px, py, ATLAS_CELL, ATLAS_CELL, 0, 0, ATLAS_CELL, ATLAS_CELL);
        tex.needsUpdate = true;
    }

    function _loadImageSprites(ctx, cvs) {
        var keys = Object.keys(_imageDefs);
        _pendingImageCount = keys.length;
        for (var i = 0; i < keys.length; i++) {
            (function(sprKey) {
                var uv = _uvLookup[sprKey];
                if (!uv) { _pendingImageCount--; return; }
                var img = new Image();
                img.crossOrigin = 'anonymous';
                img.onload = function() {
                    var col = Math.round(uv.u0 * ATLAS_COLS);
                    var row = Math.round(uv.v0 * ATLAS_COLS);
                    var cx2 = col * ATLAS_CELL;
                    var cy2 = row * ATLAS_CELL;
                    ctx.clearRect(cx2, cy2, ATLAS_CELL, ATLAS_CELL);
                    ctx.drawImage(img, cx2, cy2, ATLAS_CELL, ATLAS_CELL);
                    if (_atlasTexture) _atlasTexture.needsUpdate = true;

                    _refreshSpriteTexture(sprKey);

                    var hiCvs = document.createElement('canvas');
                    hiCvs.width = img.naturalWidth;
                    hiCvs.height = img.naturalHeight;
                    var hiCtx = hiCvs.getContext('2d');
                    hiCtx.drawImage(img, 0, 0);
                    var hiTex = new THREE.CanvasTexture(hiCvs);
                    hiTex.premultiplyAlpha = false;
                    hiTex.magFilter = THREE.NearestFilter;
                    hiTex.minFilter = THREE.LinearFilter;
                    hiTex.needsUpdate = true;
                    _hiResTextures[sprKey] = hiTex;

                    _pendingImageCount--;
                    if (_pendingImageCount === 0) {
                        console.log('[ThreeVFX] all image sprites loaded into atlas');
                    }
                };
                img.onerror = function() {
                    console.warn('[ThreeVFX] failed to load atlas image: ' + sprKey);
                    _pendingImageCount--;
                };
                img.src = window._ewCorsBust ? window._ewCorsBust(_imageDefs[sprKey]) : _imageDefs[sprKey];
            })(keys[i]);
        }
    }

    function _getUvRect(spriteKey) {
        return _uvLookup[spriteKey] || _uvLookup['ember'] || { u0: 0, v0: 0, u1: 0.125, v1: 0.125 };
    }

    function _getSpriteTexture(spriteKey) {

        return _hiResTextures[spriteKey] || _spriteTextures[spriteKey] || _spriteTextures['ember'] || null;
    }

    var _RAIN_MAX_DROPS = 50;
    var _RAIN_MAX_SPLASHES = 15;
    /* MAP-WIDE WEATHER (mondo 2026-10-15): a global storm (zone.global) rains over the whole board, so it may use
       a bigger share of the pool. Drops are one tiny quad each; low-spec (EW_PERF_LOW) keeps the old 50. */
    var _RAIN_WIDE_DROPS = 90;
    var _RAIN_POOL_DROPS = 90;
    var _RAIN_POOL_SPLASHES = 24;
    function _rainDropCap() {
        if (typeof window !== 'undefined' && window.EW_PERF_LOW) return _RAIN_MAX_DROPS;
        for (var i = 0; i < _rainZones.length; i++) if (_rainZones[i] && _rainZones[i].global) return _RAIN_WIDE_DROPS;
        return _RAIN_MAX_DROPS;
    }

    var _RAIN_CFG = {
        thunderstorm: {
            dropCount: 40, dropW: 1.5, dropH0: 18, dropH1: 32,
            fallSpeed: [450, 750], driftVx: [-15, 15], driftVz: [-8, 8],
            dropSprite: 'rain-drop',
            splashChance: 0.45, splashSprite: 'rain-splash',
            splashSize0: 4, splashSize1: 22, splashMs: [180, 320],
            skyHeight: 350, shapeMode: false,
        },
        hurricane: {
            dropCount: 50, dropW: 2, dropH0: 22, dropH1: 38,
            fallSpeed: [600, 1000], driftVx: [-50, -15], driftVz: [-20, 20],
            dropSprite: 'rain-drop',
            splashChance: 0.35, splashSprite: 'rain-splash',
            splashSize0: 5, splashSize1: 28, splashMs: [150, 280],
            skyHeight: 400, shapeMode: false,
        },
        /* BLOOD RED (2026-10-21): thick enough to show its colour at the battle zoom (a 1.2-unit drop is under a pixel
           there), fully opaque, bigger splashes */
        /* spell look fix FX-3 (2026-10-26): still sparse at play zoom — thicker, longer streaks and every drop splashes */
        bloodRain: {
            dropCount: 30, dropW: 7, dropH0: 56, dropH1: 96, dropOpacity: 1,
            fallSpeed: [320, 560], driftVx: [-8, 8], driftVz: [-5, 5],
            dropSprite: 'rain-drop-blood',
            splashChance: 1, splashSprite: 'rain-splash-blood',
            splashSize0: 8, splashSize1: 44, splashMs: [300, 520],
            skyHeight: 300, shapeMode: false,
        },
        tesseractStorm: {
            dropCount: 28, dropW: 0, dropH0: 0, dropH1: 0,
            shapeMode: true,
            shapeSprites: ['tess-tri', 'tess-circle', 'tess-square'],
            shapeSize: [10, 22], shapeSpin: [120, 400],
            fallSpeed: [180, 380], driftVx: [-25, 25], driftVz: [-15, 15],
            dropSprite: 'tess-tri',
            splashChance: 0.6, splashSprite: 'tess-splash',
            splashSize0: 6, splashSize1: 26, splashMs: [250, 420],
            skyHeight: 320,
        },
        // Blizzards used to fall through to the thunderstorm entry and rain
        // WATER; now they drift slow spinning snowflakes with heavy sideways
        // wind and no splash.
        blizzard: {
            dropCount: 34, dropW: 0, dropH0: 0, dropH1: 0,
            shapeMode: true,
            shapeSprites: ['snowflake'],
            shapeSize: [5, 11], shapeSpin: [40, 160],
            fallSpeed: [70, 150], driftVx: [-45, 45], driftVz: [-25, 25],
            dropSprite: 'snowflake',
            splashChance: 0, splashSprite: 'rain-splash',
            splashSize0: 0, splashSize1: 0, splashMs: [150, 250],
            skyHeight: 300,
        },
    };

    /* Tesseract-storm sprites render through the rain mesh pools (which
       bypass the particle blend table), so they get their additive blend +
       boosted cyan-green tint (>1 channels multiply up toward the storm's
       0x00ffc8) applied at spawn time — flat billboards become bloom-lit. */
    var _TESS_SPRITES = { 'tess-tri': 1, 'tess-circle': 1, 'tess-square': 1, 'tess-splash': 1 };

    var _rainDropMeshes = [];
    var _rainSplashMeshes = [];
    /* THE RAIN IN ONE DRAW (2026-12-21, the master plan's job 03): every drop and every splash was its own Mesh with its own material,
       and a see-through two-sided material is drawn twice by three (back faces, then front): a storm was up to 114 pieces and 210 draws
       a picture for as long as it lasted (mondo's PC, rows 331-339: 22 FPS dry, 18 to 21 in the rain, 23.6 when it stopped). The slots stay
       (the simulation, the sizes, the spin, the colours and the opacity are untouched), but a slot's `mesh` is a pose only, and
       _rainFlush() writes each live one into an InstancedMesh per (sprite, blend): a thunderstorm is two draws. The old way (needs a
       reload, with every other particle): window.EW_NO_FX_BATCH. */
    var _rainBatched = false;
    var _rainGroups = {}, _rainGroupList = [], _rainShown = 0;
    var _rainFwd = null, _rainP = null;

    var _rainDrops = [];
    var _rainSplashes = [];
    var _rainActive = false;
    var _rainZones = [];
    var _rainTileIndex = null;
    var _rainBounds = null;

    var _tmpWorld = { x: 0, y: 0, z: 0 };
    var _SLAB_SURFACE_OFFSET = 3;

    function _vfxToWorld(px, py, pz) {
        var cfg = (typeof CONFIG !== 'undefined') ? CONFIG : { tileSize: 128, tileGap: 0, boardPadding: 2 };
        var pad = cfg.boardPadding || 2;
        _tmpWorld.x = px - pad;
        _tmpWorld.y = pz + _SLAB_SURFACE_OFFSET;
        _tmpWorld.z = py - pad;
        return _tmpWorld;
    }

    var _sharedPlaneGeo = null;

    function _createSpritePool(count) {
        var pool = [];
        for (var i = 0; i < count; i++) {
            var mat = new THREE.SpriteMaterial({
                map: null,
                color: 0xffffff,
                transparent: true,
                depthWrite: false,
                depthTest: true,
                blending: THREE.AdditiveBlending,
                alphaTest: 0.01,
                opacity: 0,
            });
            var sprite = new THREE.Sprite(mat);
            sprite.visible = false;
            sprite.frustumCulled = false;
            sprite.renderOrder = 100;
            sprite._ew_fxPool = true;   // particle pool: stays up through the void stage (three-renderer.js cineVoidEnter)
            _scene.add(sprite);
            pool.push({ sprite: sprite, material: mat, inUse: false });
        }
        return pool;
    }

    function _createMeshPool(count, renderOrder) {
        var pool = [];
        for (var i = 0; i < count; i++) {
            var mat = new THREE.MeshBasicMaterial({
                map: null,
                color: 0xffffff,
                transparent: true,
                depthWrite: false,
                depthTest: true,
                blending: THREE.AdditiveBlending,
                alphaTest: 0.01,
                opacity: 0,
                side: THREE.DoubleSide,
            });
            var mesh = new THREE.Mesh(_sharedPlaneGeo, mat);
            mesh.visible = false;
            mesh.frustumCulled = false;
            mesh.renderOrder = renderOrder || 101;
            mesh._ew_fxPool = true;   // particle pool: stays up through the void stage (three-renderer.js cineVoidEnter)
            _scene.add(mesh);
            pool.push({ mesh: mesh, material: mat, inUse: false });
        }
        return pool;
    }

    /* ── THE BATCHED PARTICLES (RENDERER_PLAN R7, 2026-10-03) ────────────
       Every live particle used to be its own Sprite / Mesh with its own
       material, so each one was a draw call: a big spell put a few hundred
       on screen at once (the pools hold 512 sprites + 256 world quads + 256
       billboard quads). Now the sprite, world and quad pools draw through
       InstancedMesh batches, one per (pool, blend, texture): a spell's few
       hundred particles land in the handful of draws its sprite kinds need.
       The simulation, the recipes and every spawn() option are untouched —
       the pools keep their slots for the bookkeeping, and _batchFlush()
       (end of tick) writes each live particle's matrix, colour and opacity
       into its group, exactly the pose the per-particle writers gave it
       (the Sprite billboard rebuilt on the CPU: camera right/up, rotation,
       the velocity spark's centre shift). Normal-blend groups (smoke, dust,
       blood) sort their instances back to front and draw before the
       additive groups of their pool (a group cannot interleave particle by
       particle, so a flash is never dimmed by the smoke around it); groups
       of one blend sort among each other by their centres. Globs (lit 3D blood, 64) and the rain pools
       stay plain meshes. Instancing is core WebGL2 (no multi-draw), so it
       batches on Firefox too. Off (needs a reload): window.EW_NO_FX_BATCH
       or localStorage ew_fxbatch = 'off' → the old per-particle objects. */
    var _batched = false;
    var _batchGroups = {};      // key → group
    var _batchList = [];        // the groups, in creation order
    var _batchShown = 0;        // groups drawn last flush
    var _batchStat = { live: 0, draws: 0 };
    var _bM = null, _bQ = null, _bQ2 = null, _bS = null, _bP = null, _bE = null;
    var _bCamQ = null, _bCamP = null, _bFwd = null, _bRight = null, _bUp = null, _bInv = null, _bPQ = null;
    var _BATCH_CAP = { s: MAX_PARTICLES, w: MAX_WORLD_QUADS, q: MAX_QUAD_BILLBOARDS };
    var _BATCH_ORDER = { s: 100, w: 101, q: 102 };
    var _bPersp = true;
    var _rvCells = null, _rvWl = [];   // THE RIOT PASS: the flashes' light budget per spot, rebuilt each flush

    function _batchWanted() {
        if (typeof window === 'undefined' || typeof THREE === 'undefined' || !THREE.InstancedMesh || !THREE.InstancedBufferAttribute) return false;
        if (window.EW_NO_FX_BATCH) return false;
        try { if (typeof localStorage !== 'undefined' && localStorage.getItem('ew_fxbatch') === 'off') return false; } catch (e) {}
        return true;
    }

    function _createBatchSlots(count) {
        var pool = [];
        for (var i = 0; i < count; i++) pool.push({ inUse: false });
        return pool;
    }

    function _batchMaterial(tex, add) {
        var mat = new THREE.MeshBasicMaterial({
            map: tex || null, color: 0xffffff, transparent: true,
            depthWrite: false, depthTest: true,
            blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
            alphaTest: 0.01, side: THREE.DoubleSide,
            forceSinglePass: true,   // THE ONE SIDE (12-21): flat cards that all face one way; three drew every group twice (back faces, then front)
        });
        mat.onBeforeCompile = _batchHook;   // one function: every group shares one program
        mat._ewNode = { k: 'fxop' };        // WEBGPU W1: three-renderer.js gives the node renderer the same per-instance opacity
        return mat;
    }
    /* the per-instance opacity: multiplied in before the alpha test, as the
       Sprite's material.opacity was */
    function _batchHook(sh) {
        sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nattribute float aEwOp;\nvarying float vEwOp;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEwOp = aEwOp;');
        sh.fragmentShader = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying float vEwOp;')
            .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vEwOp;');
    }

    function _batchGroup(type, add, tex) {
        var key = type + (add ? '+' : '-') + (tex ? tex.uuid : 'none');
        var g = _batchGroups[key];
        if (g) return g;
        var cap = _BATCH_CAP[type];
        var geo = new THREE.BufferGeometry();
        geo.setIndex(_sharedPlaneGeo.index);
        geo.setAttribute('position', _sharedPlaneGeo.attributes.position);
        geo.setAttribute('normal', _sharedPlaneGeo.attributes.normal);
        geo.setAttribute('uv', _sharedPlaneGeo.attributes.uv);
        var op = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
        op.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aEwOp', op);
        var mesh = new THREE.InstancedMesh(geo, _batchMaterial(tex, add), cap);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        mesh.count = 0;
        mesh.visible = false;
        mesh.frustumCulled = false;
        mesh.renderOrder = _BATCH_ORDER[type] + (add ? 0.5 : 0);   // glow after the smoke of its own pool: a group can't interleave per particle
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);   // sorting reads the centre (set each flush)
        mesh.raycast = function () {};
        mesh.name = 'fxBatch:' + key;
        mesh._ew_fxBatch = true;
        if (_scene) _scene.add(mesh);
        g = { key: key, type: type, add: add, mesh: mesh, op: op, list: [], n: 0 };
        _batchGroups[key] = g;
        _batchList.push(g);
        return g;
    }

    function _batchTint(p, arr, i3) {
        var c = _pColor(p, p._bT);
        arr[i3] = c.r; arr[i3 + 1] = c.g; arr[i3 + 2] = c.b;
    }

    /* one particle's local matrix → the group's instanceMatrix at slot i (the
       per-particle writers' pose, in the pools' parent space) */
    function _batchPose(p, t, arr, i16) {
        var w = _vfxToWorld(p.x, p.y, p.z), e;
        if (p.poolType === 'sprite') {
            var sz = _lerp(p.size0, p.size1, p._rvEase ? _szT(p, t) : t), sx = sz, sy = sz, rot = 0, cx = 0.5;
            var vs = false;
            if (p._velSpark && !_craftOff()) {
                var sxv = p.vx * _bRight.x + p.vz * _bRight.y + p.vy * _bRight.z;
                var syv = p.vx * _bUp.x + p.vz * _bUp.y + p.vy * _bUp.z;
                var spd = Math.sqrt(sxv * sxv + syv * syv);
                var a = 1 + (spd - VS_DEADZONE) * VS_K;
                if (a > 1.02) {
                    if (a > p._vsMax) a = p._vsMax;
                    sx = sz * Math.pow(a, 0.6); sy = sz * Math.pow(a, -0.4);
                    rot = Math.atan2(syv, sxv);
                    if (p._velSpark === 2) rot = _rvStreakRot(p, rot, a);
                    cx = 0.5 + VS_LEAD * (1 - 1 / a);
                    vs = true;
                }
            }
            if (!vs && (p._spriteRot || p._spriteSpin)) rot = (p._spriteRot + p._spriteSpin * (p.life / 1000)) * 0.017453293;
            var bx = w.x, by = w.y, bz = w.z;
            /* THE RIOT PASS: an atmosphere particle steps back along the camera ray and grows to match — the same
               picture on screen, but a body standing in front of it now hides it instead of the other way round */
            if (p._rvBack && (_bFwd.x || _bFwd.y || _bFwd.z)) {
                var bk = _rvBackOf(p);
                if (bk > 0) {
                    if (_bPersp) {
                        var ddx = bx - _bCamP.x, ddy = by - _bCamP.y, ddz = bz - _bCamP.z, dd = Math.sqrt(ddx * ddx + ddy * ddy + ddz * ddz);
                        if (dd > 1) { var kk = (dd + bk) / dd; bx = _bCamP.x + ddx * kk; by = _bCamP.y + ddy * kk; bz = _bCamP.z + ddz * kk; sx *= kk; sy *= kk; }
                    } else { bx += _bFwd.x * bk; by += _bFwd.y * bk; bz += _bFwd.z * bk; }
                }
            }
            _bQ.copy(_bCamQ);
            if (rot) _bQ.multiply(_bQ2.setFromAxisAngle(_bE.set(0, 0, 1), rot));
            _bM.compose(_bP.set(bx, by, bz), _bQ, _bS.set(sx, sy, 1));
            e = _bM.elements;
            if (cx !== 0.5) { var k = -(cx - 0.5); e[12] += e[0] * k; e[13] += e[1] * k; e[14] += e[2] * k; }
        } else if (p.poolType === 'world') {
            var sw, sh;
            if (p.w0 || p.h0) { var tz = _szT(p, t); sw = _lerp(p.w0, p.w1, tz); sh = _lerp(p.h0, p.h1, tz); }
            else { sw = _lerp(p.size0, p.size1, _szT(p, t)); sh = sw; }
            var rz = (p._spriteRot || p._spriteSpin) ? (p._spriteRot + p._spriteSpin * (p.life / 1000)) * Math.PI / 180 : 0;
            _tmpEuler.set(-Math.PI / 2, 0, rz, 'XYZ');
            _bQ.setFromEuler(_tmpEuler);
            _bM.compose(_bP.set(w.x, w.y + 0.5, w.z), _bQ, _bS.set(sw, sh, 1));
            e = _bM.elements;
        } else {
            var cw = _lerp(p.w0, p.w1, t), ch = _lerp(p.h0, p.h1, t);
            if (p._stretchVel > 0) {
                var sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz);
                cw = Math.max(cw, Math.min(sp * p._stretchVel, cw * 8));
            }
            if (p._beamYawDeg != null) {
                _tmpEuler.set((p._beamPitchDeg || 0) * Math.PI / 180, -p._beamYawDeg * Math.PI / 180, 0, 'YXZ');
                _bQ.setFromEuler(_tmpEuler);
            } else if (p.mode === 'y-locked') {
                if (_bFwd.lengthSq() > 0) _bQ.setFromAxisAngle(_bE.set(0, 1, 0), Math.atan2(_bFwd.x, _bFwd.z));
                else _bQ.identity();
            } else {
                _bQ.copy(_bCamQ);
            }
            if (p._spriteRot || p._spriteSpin) {
                _bQ.multiply(_bQ2.setFromAxisAngle(_bE.set(0, 0, 1), (p._spriteRot + p._spriteSpin * (p.life / 1000)) * Math.PI / 180));
            }
            _bM.compose(_bP.set(w.x, w.y, w.z), _bQ, _bS.set(cw, ch, 1));
            e = _bM.elements;
        }
        for (var j = 0; j < 16; j++) arr[i16 + j] = e[j];
    }

    function _batchFlush() {
        if (!_batched) return;
        var i, g;
        for (i = 0; i < _batchList.length; i++) { _batchList[i].list.length = 0; }
        var live = 0;
        if (_aliveCount > 0 && _scene) {
            if (!_bM) {
                _bM = new THREE.Matrix4(); _bInv = new THREE.Matrix4(); _bQ = new THREE.Quaternion(); _bQ2 = new THREE.Quaternion();
                _bCamQ = new THREE.Quaternion(); _bPQ = new THREE.Quaternion(); _bS = new THREE.Vector3(); _bP = new THREE.Vector3();
                _bE = new THREE.Vector3(); _bCamP = new THREE.Vector3(); _bFwd = new THREE.Vector3(); _bRight = new THREE.Vector3(); _bUp = new THREE.Vector3();
            }
            /* the camera in the pools' parent space: its rotation, position, and right / up / back axes */
            var cam = _vfxCam();
            _scene.updateWorldMatrix(true, false);
            _bInv.copy(_scene.matrixWorld).invert();
            if (cam) {
                cam.updateWorldMatrix(true, false);
                var ce = cam.matrixWorld.elements;
                _bRight.set(ce[0], ce[1], ce[2]); _bUp.set(ce[4], ce[5], ce[6]);   // world axes (the spark streak reads world velocity)
                _bScenePQ();
                cam.getWorldQuaternion(_bCamQ); _bCamQ.premultiply(_bPQ);
                _bCamP.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(_bInv);
                _bFwd.set(-ce[8], -ce[9], -ce[10]).transformDirection(_bInv);
                _bPersp = !cam.isOrthographicCamera;
            } else {
                _bCamQ.identity(); _bCamP.set(0, 0, 0); _bFwd.set(0, 0, 0); _bRight.set(1, 0, 0); _bUp.set(0, 1, 0);
            }
            /* THE HIT SIDE part 4: is a hit's step back live this frame? (three-vfx-effects.js _hsHits) */
            var hsE = (typeof window !== 'undefined') ? window.ThreeVFXEffects : null, hsLive = false;
            try { hsLive = !!(hsE && typeof hsE._hsLive === 'function' && hsE._hsLive() && typeof hsE._hsBackAt === 'function'); } catch (e) { hsLive = false; }
            var hsTs = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128;
            for (i = 0; i < _particles.length; i++) {
                var p = _particles[i];
                if (!p.alive || p.poolType === 'glob' || !p.poolType) continue;
                var t = Math.min(1, p.life / p.ml);
                var op = _opAt(p, t);
                if (hsLive && (_RV_FLASH[p.sprite] || _RV_GROUND_RINGS[p.sprite])) op *= hsE._hsBackAt(p.x, p.y);
                if (p._hsFire && _bPersp && cam) {
                    /* a fire billboard near the lens: all of it from two squares out, 15 % touching */
                    var hw = _vfxToWorld(p.x, p.y, p.z), hdx = hw.x - _bCamP.x, hdy = hw.y - _bCamP.y, hdz = hw.z - _bCamP.z;
                    var hd = Math.sqrt(hdx * hdx + hdy * hdy + hdz * hdz) - Math.max(p.size0, p.size1) * 0.5, hlo = hsTs * 0.35, hhi = hsTs * 2;
                    if (hd < hhi) { var ht = hd <= hlo ? 0 : (hd - hlo) / (hhi - hlo); op *= 0.15 + 0.85 * ht * ht * (3 - 2 * ht); }
                }
                if (!(op > 0.001)) continue;
                var type = p.poolType === 'sprite' ? 's' : (p.poolType === 'world' ? 'w' : 'q');
                g = _batchGroup(type, p._blend === 'add', _getSpriteTexture(p.sprite));
                if (g.list.length >= _BATCH_CAP[type]) continue;
                p._bOp = op; p._bT = t;
                if (p._rvWhite) {
                    if (!_rvCells) _rvCells = new Map();
                    var cw = _vfxToWorld(p.x, p.y, p.z), cs = ((typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128) * 0.75;
                    var ck = (Math.floor(cw.x / cs) & 1023) * 1048576 + (Math.floor(cw.z / cs) & 1023) * 1024 + (Math.floor(cw.y / cs) & 1023);
                    p._rvKey = ck;
                    _rvCells.set(ck, (_rvCells.get(ck) || 0) + op);
                    _rvWl.push(p);
                }
                if (!g.add) {
                    var w = _vfxToWorld(p.x, p.y, p.z);
                    p._bD = (w.x - _bCamP.x) * _bFwd.x + (w.y - _bCamP.y) * _bFwd.y + (w.z - _bCamP.z) * _bFwd.z;
                }
                g.list.push(p);
                live++;
            }
            /* THE RIOT PASS: flashes stacked on one spot share one light budget, so they can't burn to flat white */
            for (i = 0; i < _rvWl.length; i++) {
                var rq = _rvWl[i], rs = _rvCells.get(rq._rvKey);
                if (rs > _RV_STACK) rq._bOp *= _RV_STACK / rs;
            }
            _rvWl.length = 0;
            if (_rvCells) _rvCells.clear();
        }
        var shown = 0, _bNow = performance.now();
        for (i = 0; i < _batchList.length; i++) {
            g = _batchList[i];
            var n = g.list.length, mesh = g.mesh;
            if (!n) {
                if (mesh.visible) { mesh.visible = false; mesh.count = 0; }
                /* THE IDLE BATCH LEAVES (2026-12-20, master plan job 03): a group is made per effect picture and was kept for the whole
                   match (mondo's PC: 8 -> 57 groups in four minutes, 170 more in another match, nearly all of them empty). A group
                   empty for 20 s is taken out of the scene and its own GPU things freed; the next particle of that picture makes it
                   again (_batchGroup). The plane's shared shape stays. Off: window.EW_FX_KEEP_BATCHES */
                if (!g.idleAt) g.idleAt = _bNow;
                else if (_bNow - g.idleAt > 20000 && !(typeof window !== 'undefined' && window.EW_FX_KEEP_BATCHES)) {
                    try {
                        if (mesh.parent) mesh.parent.remove(mesh);
                        mesh.material.dispose();
                        var _bg = mesh.geometry; _bg.setIndex(null); _bg.deleteAttribute('position'); _bg.deleteAttribute('normal'); _bg.deleteAttribute('uv'); _bg.dispose();
                        if (mesh.dispose) mesh.dispose();
                    } catch (eBd) {}
                    delete _batchGroups[g.key]; _batchList.splice(i, 1); i--; _batchStat.freed = (_batchStat.freed | 0) + 1;
                }
                continue;
            }
            g.idleAt = 0;
            if (!g.add && n > 1) g.list.sort(_batchFarFirst);
            var mArr = mesh.instanceMatrix.array, cArr = mesh.instanceColor.array, oArr = g.op.array;
            var mx = 0, my = 0, mz = 0;
            for (var k = 0; k < n; k++) {
                var q = g.list[k];
                _batchPose(q, q._bT, mArr, k * 16);
                mx += mArr[k * 16 + 12]; my += mArr[k * 16 + 13]; mz += mArr[k * 16 + 14];
                _batchTint(q, cArr, k * 3);
                oArr[k] = q._bOp;
            }
            mesh.boundingSphere.center.set(mx / n, my / n, mz / n);
            mesh.count = n;
            mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16); mesh.instanceMatrix.needsUpdate = true;
            mesh.instanceColor.clearUpdateRanges(); mesh.instanceColor.addUpdateRange(0, n * 3); mesh.instanceColor.needsUpdate = true;
            g.op.clearUpdateRanges(); g.op.addUpdateRange(0, n); g.op.needsUpdate = true;
            mesh.visible = true;
            shown++;
            g.list.length = 0;
        }
        shown += _globFlush();
        _batchShown = shown;
        _batchStat.live = live; _batchStat.draws = shown;
    }
    function _batchFarFirst(a, b) { return b._bD - a._bD; }
    /* the inverse of the pools' parent's world rotation (identity on a board scene) */
    function _bScenePQ() {
        _scene.getWorldQuaternion(_bPQ);
        _bPQ.invert();
    }

    /* ── THE QUARKS LAYER (RENDERER_PLAN R7b, 2026-10-03, experimental) ───
       An OPTIONAL second particle layer on three.quarks, OVER the game's own
       particles (which keep firing exactly as before): fire and explosion
       spells add a quarks fire column, embers and a smoke plume where they
       land. Off by default — the pause menu's "Spell FX Layer" row
       (HQ_POLISH_PREFS quarksFx), or window.EW_QUARKS = true / false to
       force it. The library (three.quarks + quarks.core, index.html import
       map) is fetched on the first ask through window.EW_LOAD_QUARKS; until
       it lands, or if it fails, a burst is simply skipped. Textures are the
       game's own procedural sprites (flame, smoke-soft, ember). Sizes are in
       the VFX px space spawn() uses (a tile = CONFIG.tileSize). three-plume
       was looked at and left out: it simulates in WebGPU compute shaders
       and runs only on three's WebGPURenderer, which cannot share the
       game's WebGL canvas, depth or post stack. */
    var _qk = { lib: null, state: 'idle', root: null, br: null, live: [], made: 0 };

    function _qkWanted() {
        if (typeof window === 'undefined') return false;
        if (window.EW_QUARKS === false) return false;
        if (window.EW_NO_QUARKS_NODE && _qkNode()) return false;   // off live: the layer on the node renderer only
        if (window.EW_QUARKS === true) return true;
        try { if (typeof window.hqPolishGet === 'function') return +window.hqPolishGet('quarksFx') >= 0.5; } catch (e) {}
        return false;
    }

    /* THE QUARKS LAYER ON WEBGPU (2026-11-11, mondo: "Do we want the spell particle layer to run on webgpu? Can it?"; WebGPU is
       the default renderer since that day). three.quarks DRAWS through its own GLSL ShaderMaterial, which the node renderer
       cannot run, but its SIMULATION is plain CPU code. So on the node renderer the same three emitters are made with the
       same numbers and stepped by the library (ParticleSystem.update, no BatchedRenderer), and each frame every live
       particle (position, colour x alpha, size, rotation, exactly what the library's shader reads) is written into one
       InstancedMesh per sprite: the game's own batched particle material (per-instance colour + the aEwOp opacity the node
       layer already carries), a quad turned to the camera and rolled by the particle's rotation. Same sprites, same
       blending, same draw order as the classic path. Off live: window.EW_NO_QUARKS_NODE = true. */
    var _QKN_CAP = 2048, _qkN = { by: {}, list: [] }, _qkNQ = null, _qkNQ2 = null, _qkNZ = null, _qkNM = null, _qkNP = null, _qkNS = null, _qkNCQ = null, _qkNInv = null;
    function _qkNode() {
        try { return !!(typeof ThreeRenderer !== 'undefined' && ThreeRenderer.isNodeRenderer && ThreeRenderer.isNodeRenderer()); } catch (e) { return false; }
    }
    function _qkNGroup(sprite, add, order) {
        var g = _qkN.by[sprite];
        if (g) return g;
        var geo = new THREE.BufferGeometry();
        geo.setIndex(_sharedPlaneGeo.index);
        geo.setAttribute('position', _sharedPlaneGeo.attributes.position);
        geo.setAttribute('normal', _sharedPlaneGeo.attributes.normal);
        geo.setAttribute('uv', _sharedPlaneGeo.attributes.uv);
        var op = new THREE.InstancedBufferAttribute(new Float32Array(_QKN_CAP), 1);
        op.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aEwOp', op);
        var mesh = new THREE.InstancedMesh(geo, _batchMaterial(_getSpriteTexture(sprite), add), _QKN_CAP);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(_QKN_CAP * 3), 3);
        mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        mesh.count = 0; mesh.visible = false; mesh.frustumCulled = false;
        mesh.renderOrder = order;
        mesh.raycast = function () {};
        mesh.name = 'fxQuarksNode:' + sprite;
        _qk.root.add(mesh);
        g = _qkN.by[sprite] = { mesh: mesh, op: op, n: 0 };
        _qkN.list.push(g);
        return g;
    }
    /* every live particle of every live system -> its sprite's next instance */
    function _qkNDraw() {
        var i, g;
        for (i = 0; i < _qkN.list.length; i++) _qkN.list[i].n = 0;
        if (_qk.live.length && _qk.root) {
            if (!_qkNM) {
                _qkNM = new THREE.Matrix4(); _qkNInv = new THREE.Matrix4(); _qkNQ = new THREE.Quaternion(); _qkNQ2 = new THREE.Quaternion();
                _qkNCQ = new THREE.Quaternion(); _qkNZ = new THREE.Vector3(0, 0, 1); _qkNP = new THREE.Vector3(); _qkNS = new THREE.Vector3();
            }
            /* the camera's turn and the particles' world places, both in the root's own space */
            var cam = _vfxCam();
            _qk.root.updateWorldMatrix(true, false);
            _qkNInv.copy(_qk.root.matrixWorld).invert();
            if (cam) { cam.updateWorldMatrix(true, false); cam.getWorldQuaternion(_qkNCQ); _qk.root.getWorldQuaternion(_qkNQ2); _qkNCQ.premultiply(_qkNQ2.invert()); }
            else _qkNCQ.identity();
            for (i = 0; i < _qk.live.length; i++) {
                var ps = _qk.live[i], ew = ps._ew;
                if (!ew) continue;
                g = _qkNGroup(ew.sprite, ew.add, ew.order);
                var parts = ps.particles, n = Math.min(ps.particleNum | 0, parts ? parts.length : 0);
                var mArr = g.mesh.instanceMatrix.array, cArr = g.mesh.instanceColor.array, oArr = g.op.array;
                for (var k = 0; k < n && g.n < _QKN_CAP; k++) {
                    var q = parts[k]; if (!q || q.died) continue;
                    var c = q.color, a = c ? (c.w != null ? c.w : (c.a != null ? c.a : 1)) : 1;
                    if (!(a > 0.001)) continue;
                    var sz = q.size, sx = typeof sz === 'number' ? sz : (sz ? sz.x : 0), sy = typeof sz === 'number' ? sz : (sz ? sz.y : 0);
                    if (!(sx > 0)) continue;
                    _qkNQ.copy(_qkNCQ);
                    var rot = typeof q.rotation === 'number' ? q.rotation : 0;
                    if (rot) _qkNQ.multiply(_qkNQ2.setFromAxisAngle(_qkNZ, rot));
                    _qkNP.set(q.position.x, q.position.y, q.position.z).applyMatrix4(_qkNInv);
                    _qkNM.compose(_qkNP, _qkNQ, _qkNS.set(sx, sy, 1));
                    var e = _qkNM.elements, o = g.n * 16;
                    for (var j = 0; j < 16; j++) mArr[o + j] = e[j];
                    cArr[g.n * 3] = c ? (c.x != null ? c.x : c.r) : 1; cArr[g.n * 3 + 1] = c ? (c.y != null ? c.y : c.g) : 1; cArr[g.n * 3 + 2] = c ? (c.z != null ? c.z : c.b) : 1;
                    oArr[g.n] = a;
                    g.n++;
                }
            }
        }
        for (i = 0; i < _qkN.list.length; i++) {
            g = _qkN.list[i];
            if (!g.n) { if (g.mesh.visible) { g.mesh.visible = false; g.mesh.count = 0; } continue; }
            g.mesh.count = g.n; g.mesh.visible = true;
            g.mesh.instanceMatrix.needsUpdate = true; g.mesh.instanceColor.needsUpdate = true; g.op.needsUpdate = true;
        }
    }

    function _qkLoad() {
        if (_qk.state !== 'idle') return;
        if (typeof window === 'undefined' || typeof window.EW_LOAD_QUARKS !== 'function') { _qk.state = 'none'; return; }
        _qk.state = 'loading';
        window.EW_LOAD_QUARKS().then(function (m) {
            _qk.lib = m; _qk.state = 'ready';
            console.log('[ThreeVFX] quarks layer ready');
        }).catch(function (e) { _qk.state = 'failed'; console.warn('[ThreeVFX] three.quarks failed to load — the layer stays off', e); });
    }

    function _qkEnsureRoot() {
        if (_qk.root || !_qk.lib || !_scene) return !!_qk.root;
        _qk.root = new THREE.Group();
        _qk.root.name = 'fxQuarks';
        _qk.node = _qkNode();   // the node renderer: the library steps the particles, _qkNDraw draws them
        if (!_qk.node) {
            _qk.br = new _qk.lib.BatchedRenderer();
            _qk.root.add(_qk.br);
        }
        _qk.root._ew_fxPool = true;   // the quarks bursts: stay up through the void stage
        _scene.add(_qk.root);
        return true;
    }

    function _qkMat(sprite, add) {
        return new THREE.MeshBasicMaterial({
            map: _getSpriteTexture(sprite), transparent: true, depthWrite: false,
            blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
            side: THREE.DoubleSide,
        });
    }

    /* one emitter: a quarks ParticleSystem at (x,y,z) VFX px, pointing up */
    function _qkSystem(def, w) {
        var Q = _qk.lib;
        var ps = new Q.ParticleSystem(def);
        ps.emitter.position.set(w.x, w.y, w.z);
        ps.emitter.rotation.x = -Math.PI / 2;   // the cone emits along +Z; +Z turned to world up
        _qk.root.add(ps.emitter);
        if (_qk.br) _qk.br.addSystem(ps);
        else ps._ew = { sprite: def._ewSprite, add: !!def._ewAdd, order: def.renderOrder };
        _qk.live.push(ps);
        ps.addEventListener('destroy', function () {
            var i = _qk.live.indexOf(ps); if (i >= 0) _qk.live.splice(i, 1);
        });
        _qk.made++;
        return ps;
    }

    /* kind 'fire' = flame column + embers + smoke; 'smoke' = a smoke burst +
       a flash of embers (explosions). s scales the whole thing (a wider AoE
       lands a bigger fire). Returns true when it drew. */
    function quarksBurst(kind, px, py, pz, s) {
        if (!_initialized || !_qkWanted()) return false;
        if (_qk.state === 'idle') _qkLoad();
        if (_qk.state !== 'ready' || !_qkEnsureRoot()) return false;
        var Q = _qk.lib, ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128;
        s = Math.max(0.6, Math.min(3, s || 1));
        var R = ts * s;
        var w = _vfxToWorld(px, py, pz), at = { x: w.x, y: w.y, z: w.z };
        var V3 = Q.Vector3, V4 = Q.Vector4, IV = Q.IntervalValue, CV = Q.ConstantValue;
        var curve = function (a, b, c, d) { return new Q.PiecewiseBezier([[new Q.Bezier(a, b, c, d), 0]]); };
        try {
            if (kind === 'fire') {
                _qkSystem({
                    duration: 1.1, looping: false, autoDestroy: true, worldSpace: true,
                    shape: new Q.ConeEmitter({ radius: R * 0.32, angle: 0.28, thickness: 1 }),
                    startLife: new IV(0.45, 0.95), startSpeed: new IV(R * 0.9, R * 1.9), startSize: new IV(R * 0.35, R * 0.7),
                    startRotation: new IV(0, Math.PI * 2),
                    startColor: new Q.ConstantColor(new V4(1, 1, 1, 1)),
                    emissionOverTime: new CV(70 * s),
                    emissionBursts: [{ time: 0, count: new CV(Math.round(28 * s)), cycle: 1, interval: 0.01, probability: 1 }],
                    behaviors: [
                        new Q.ColorOverLife(new Q.Gradient(
                            [[new V3(1.0, 0.95, 0.7), 0], [new V3(1.0, 0.55, 0.15), 0.35], [new V3(0.75, 0.16, 0.04), 0.75], [new V3(0.25, 0.05, 0.02), 1]],
                            [[0, 0], [1, 0.08], [0.85, 0.5], [0, 1]])),
                        new Q.SizeOverLife(curve(0.6, 1.1, 0.9, 0.2)),
                        new Q.RotationOverLife(new IV(-1.5, 1.5)),
                        new Q.ApplyForce(new V3(0, 1, 0), new CV(R * 1.4)),
                        new Q.TurbulenceField(new V3(R * 0.6, R * 0.6, R * 0.6), 2, new V3(R * 1.2, R * 0.6, R * 1.2), new V3(0.4, 0.4, 0.4)),
                    ],
                    material: _qkMat('flame', true), renderMode: Q.RenderMode.BillBoard, renderOrder: 100.6, _ewSprite: 'flame', _ewAdd: true,
                }, at);
            }
            /* embers: small fast sparks thrown up and falling back */
            _qkSystem({
                duration: kind === 'fire' ? 1.0 : 0.25, looping: false, autoDestroy: true, worldSpace: true,
                shape: new Q.ConeEmitter({ radius: R * 0.25, angle: kind === 'fire' ? 0.5 : 1.1, thickness: 1 }),
                startLife: new IV(0.6, 1.4), startSpeed: new IV(R * 1.5, R * 3.4), startSize: new IV(R * 0.05, R * 0.11),
                startColor: new Q.ConstantColor(new V4(1, 0.75, 0.35, 1)),
                emissionOverTime: new CV(kind === 'fire' ? 30 * s : 0),
                emissionBursts: [{ time: 0, count: new CV(Math.round(26 * s)), cycle: 1, interval: 0.01, probability: 1 }],
                behaviors: [
                    new Q.ApplyForce(new V3(0, -1, 0), new CV(R * 2.6)),
                    new Q.ColorOverLife(new Q.Gradient([[new V3(1, 0.9, 0.6), 0], [new V3(1, 0.4, 0.1), 1]], [[1, 0], [1, 0.6], [0, 1]])),
                    new Q.SizeOverLife(curve(1, 0.9, 0.6, 0.2)),
                ],
                material: _qkMat('ember', true), renderMode: Q.RenderMode.BillBoard, renderOrder: 100.7, _ewSprite: 'ember', _ewAdd: true,
            }, at);
            /* smoke: slow grey puffs that rise, grow and thin out (drawn before the glow) */
            _qkSystem({
                duration: kind === 'fire' ? 1.3 : 0.35, looping: false, autoDestroy: true, worldSpace: true,
                shape: new Q.ConeEmitter({ radius: R * 0.4, angle: kind === 'fire' ? 0.25 : 0.9, thickness: 1 }),
                startLife: new IV(1.6, 2.8), startSpeed: new IV(R * 0.35, R * (kind === 'fire' ? 0.8 : 1.6)), startSize: new IV(R * 0.45, R * 0.85),
                startRotation: new IV(0, Math.PI * 2),
                startColor: new Q.ColorRange(new V4(0.22, 0.2, 0.19, 0.55), new V4(0.42, 0.4, 0.38, 0.55)),
                emissionOverTime: new CV(kind === 'fire' ? 18 * s : 0),
                emissionBursts: [{ time: kind === 'fire' ? 0.25 : 0, count: new CV(Math.round((kind === 'fire' ? 6 : 22) * s)), cycle: 1, interval: 0.01, probability: 1 }],
                behaviors: [
                    new Q.SizeOverLife(curve(0.7, 1.4, 2.0, 2.6)),
                    new Q.ColorOverLife(new Q.Gradient([[new V3(1, 1, 1), 0], [new V3(1, 1, 1), 1]], [[0, 0], [1, 0.15], [0.6, 0.55], [0, 1]])),
                    new Q.RotationOverLife(new IV(-0.6, 0.6)),
                    new Q.ApplyForce(new V3(0, 1, 0), new CV(R * 0.35)),
                    new Q.TurbulenceField(new V3(R, R, R), 2, new V3(R * 0.5, R * 0.2, R * 0.5), new V3(0.2, 0.2, 0.2)),
                ],
                material: _qkMat('smoke-soft', false), renderMode: Q.RenderMode.BillBoard, renderOrder: 99.5, _ewSprite: 'smoke-soft', _ewAdd: false,
            }, at);
        } catch (e) {
            console.warn('[ThreeVFX] quarks burst failed', e);
            return false;
        }
        return true;
    }

    function _qkTick(dt) {
        if (_qk.node && _qk.root) {
            try {
                var all = _qk.live.slice();   // a finished system destroys itself and leaves the list
                for (var i = 0; i < all.length; i++) all[i].update(dt);
                _qkNDraw();
            } catch (e) { console.warn('[ThreeVFX] quarks update failed (node renderer) — layer off', e); _qkStopAll(); _qk.state = 'failed'; try { _qkNDraw(); } catch (x) {} }
            return;
        }
        if (_qk.br && (_qk.live.length || _qk.br.batches.length)) {
            try { _qk.br.update(dt); } catch (e) { console.warn('[ThreeVFX] quarks update failed — layer off', e); _qkStopAll(); _qk.state = 'failed'; }
        }
    }

    function _qkStopAll() {
        var all = _qk.live.slice();
        for (var i = 0; i < all.length; i++) { try { all[i].dispose(); } catch (e) {} }
        _qk.live.length = 0;
    }

    /* ── 3D blood globs ──────────────────────────────────────────────────
       Blood spurts use REAL lumpy meshes with a glossy lit material instead
       of flat billboards, so they read as wet 3D liquid: they catch the
       sun/hemisphere light, show specular glints, tumble as they fly, and
       fast ones stretch along their velocity into whipping arterial jets.
       Four shared lumpy icosahedron variants keep the pool cheap. */
    var _globGeos = [];
    var _GLOB_COLOR_DEFAULT = 0xb00d0d;
    var _gCol = null;
    /* THE GORE (2026-10-20): batched, the globs are four InstancedMeshes (one
       per lumpy variant) on the same glossy material, each instance carrying
       its colour (instanceColor) and opacity (aEwOp, the particles' hook) —
       a few hundred drops cost four draws. Built on the first flush. */
    var _globBatch = null;
    var _gQ = null, _gE = null, _gS = null, _gP = null, _gM = null, _gV = null, _gUp = null;

    function _globBatchBuild() {
        _globBatch = [];
        var cap = MAX_BLOOD_GLOBS_BATCHED;
        for (var v = 0; v < _globGeos.length; v++) {
            var src = _globGeos[v];
            var geo = new THREE.BufferGeometry();
            if (src.index) geo.setIndex(src.index);
            geo.setAttribute('position', src.attributes.position);
            geo.setAttribute('normal', src.attributes.normal);
            var op = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
            op.setUsage(THREE.DynamicDrawUsage);
            geo.setAttribute('aEwOp', op);
            var mat = new THREE.MeshStandardMaterial({
                color: 0xffffff, roughness: 0.22, metalness: 0.0,
                emissive: 0x300303, transparent: true, opacity: 1,
            });
            mat.onBeforeCompile = _batchHook;
            mat._ewNode = { k: 'fxop' };
            var mesh = new THREE.InstancedMesh(geo, mat, cap);
            mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
            mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
            mesh.count = 0;
            mesh.visible = false;
            mesh.frustumCulled = false;
            mesh.renderOrder = 99;
            mesh.raycast = function () {};
            mesh.name = 'fxGlobs:' + v;
            mesh._ew_fxPool = true;
            if (_scene) _scene.add(mesh);
            _globBatch.push({ mesh: mesh, op: op, n: 0 });
        }
        _gQ = new THREE.Quaternion(); _gE = new THREE.Euler(); _gS = new THREE.Vector3();
        _gP = new THREE.Vector3(); _gM = new THREE.Matrix4(); _gV = new THREE.Vector3(); _gUp = new THREE.Vector3(0, 1, 0);
    }

    /* every live glob → its variant's next instance (the pose _writeGlobMesh
       gave the plain mesh: tumbling, or stretched along a fast velocity) */
    function _globFlush() {
        if (!_globBatch) { if (!_aliveCount) return 0; _globBatchBuild(); }
        var i, b;
        for (i = 0; i < _globBatch.length; i++) _globBatch[i].n = 0;
        for (i = 0; i < _particles.length; i++) {
            var p = _particles[i];
            if (!p.alive || p.poolType !== 'glob') continue;
            var t = Math.min(1, p.life / p.ml);
            var op = _opAt(p, t);
            if (!(op > 0.001)) continue;
            b = _globBatch[p._gv | 0] || _globBatch[0];
            var k = b.n;
            if (k >= MAX_BLOOD_GLOBS_BATCHED) continue;
            var w = _vfxToWorld(p.x, p.y, p.z);
            _gP.set(w.x, w.y, w.z);
            var sz = _lerp(p.size0, p.size1, t);
            var speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz);
            if (p._stretch && speed > 50) {
                var st = Math.min(2.6, 1 + speed / 280);
                _gV.set(p.vx / speed, p.vz / speed, p.vy / speed);
                _gQ.setFromUnitVectors(_gUp, _gV);
                var sq = 1 / Math.sqrt(st);
                _gS.set(sz * p._gsx * sq, sz * p._gsy * st, sz * p._gsz * sq);
            } else {
                var lt = p.life / 1000;
                _gQ.setFromEuler(_gE.set(p._rot0x + p._spinx * lt, p._rot0y + p._spiny * lt, p._rot0z + p._spinz * lt));
                _gS.set(sz * p._gsx, sz * p._gsy, sz * p._gsz);
            }
            _gM.compose(_gP, _gQ, _gS);
            _gM.toArray(b.mesh.instanceMatrix.array, k * 16);
            var c = b.mesh.instanceColor.array;
            c[k * 3] = p._gr; c[k * 3 + 1] = p._gg; c[k * 3 + 2] = p._gb;
            b.op.array[k] = op;
            b.n = k + 1;
        }
        var shown = 0;
        for (i = 0; i < _globBatch.length; i++) {
            b = _globBatch[i];
            var m = b.mesh, n = b.n;
            if (!n) { if (m.visible) { m.visible = false; m.count = 0; } continue; }
            m.count = n;
            m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, n * 16); m.instanceMatrix.needsUpdate = true;
            m.instanceColor.clearUpdateRanges(); m.instanceColor.addUpdateRange(0, n * 3); m.instanceColor.needsUpdate = true;
            b.op.clearUpdateRanges(); b.op.addUpdateRange(0, n); b.op.needsUpdate = true;
            m.visible = true;
            shown++;
        }
        return shown;
    }

    function _buildGlobGeos() {
        _globGeos = [];
        for (var v = 0; v < 4; v++) {
            var geo = new THREE.IcosahedronGeometry(0.5, 1);
            var pos = geo.attributes.position;
            for (var i = 0; i < pos.count; i++) {
                var x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
                /* continuous lump noise (same displacement for duplicated
                   verts → the hull stays watertight) */
                var n = 0.84 + 0.30 * Math.abs(
                    Math.sin(x * 5.1 + v * 7.3) * Math.cos(y * 4.7 - v * 3.1) +
                    Math.sin(z * 6.3 + v * 1.7) * 0.6);
                pos.setXYZ(i, x * n, y * n, z * n);
            }
            geo.computeVertexNormals();
            _globGeos.push(geo);
        }
    }

    /* a world-space point (THREE.Vector3) → the effects' board coordinates
       (the inverse of _vfxToWorld, through the pools' parent) — THE GORE reads
       a dying body's bones with it. null before init. */
    function worldToVfx(v) {
        if (!_scene || !v) return null;
        var cfg = (typeof CONFIG !== 'undefined') ? CONFIG : { boardPadding: 2 };
        var pad = cfg.boardPadding || 2;
        var l = v.clone();
        _scene.updateWorldMatrix(true, false);
        _scene.worldToLocal(l);
        return { x: l.x + pad, y: l.z + pad, z: l.y - _SLAB_SURFACE_OFFSET };
    }

    function _createGlobPool(count) {
        var pool = [];
        for (var i = 0; i < count; i++) {
            var mat = new THREE.MeshStandardMaterial({
                color: _GLOB_COLOR_DEFAULT,
                roughness: 0.22, metalness: 0.0,
                emissive: 0x300303,
                transparent: true, opacity: 0,
            });
            var mesh = new THREE.Mesh(_globGeos[i % _globGeos.length], mat);
            mesh.visible = false;
            mesh.frustumCulled = false;
            mesh.renderOrder = 99;
            mesh._ew_fxPool = true;   // glob pool: stays up through the void stage
            _scene.add(mesh);
            pool.push({ mesh: mesh, material: mat, inUse: false });
        }
        return pool;
    }

    function _claimFromPool(pool) {
        for (var i = 0; i < pool.length; i++) {
            if (!pool[i].inUse) return i;
        }
        return -1;
    }

    /* The OLDEST live particle (furthest through its life) that may be
       recycled — of one pool type, or of any when type is null. A kept
       particle (opts.keep), a zone aura, and anything choreographed (an
       onComplete chain, a descent) are never cut short: those carry the
       spell's beats, the recycled one is only ever a bit of spray. */
    function _oldestLive(type) {
        var best = null, bestF = -1;
        for (var j = 0; j < _particles.length; j++) {
            var q = _particles[j];
            if (!q.alive || (type && q.poolType !== type)) continue;
            if (q._keep || q._zone || q.onComplete || q.descent) continue;
            var f = q.life / q.ml + (q._decor ? 1 : 0);   // THE GORE: a lingering stain goes before any live spray
            if (f > bestF) { bestF = f; best = q; }
        }
        return best;
    }

    /* A free slot of the pool, else (THE CRAFT) the slot of its oldest live
       particle — a full pool used to drop the NEW spawn, so the hit that
       just landed lost its sparks to spray that was already fading. */
    function _claimSlot(pool, type) {
        var idx = _claimFromPool(pool);
        if (idx >= 0 || _craftOff()) return idx;
        var old = _oldestLive(type);
        if (!old) return -1;
        idx = old.slotIdx;
        _release(old);
        return (idx >= 0 && idx < pool.length && !pool[idx].inUse) ? idx : -1;
    }

    function _hideSprite(entry) {
        if (!entry.sprite) { entry.inUse = false; return; }   // a batch slot
        entry.sprite.visible = false;
        entry.sprite.position.set(0, -99999, 0);
        entry.material.opacity = 0;
        entry.inUse = false;
    }

    function _hideMesh(entry) {
        if (!entry.mesh) { entry.inUse = false; return; }     // a batch slot
        entry.mesh.visible = false;
        entry.mesh.position.set(0, -99999, 0);
        entry.material.opacity = 0;
        entry.inUse = false;
    }

    function init(scene) {
        if (_initialized) {
            /* Born on a stage (the builder opened before the first match):
               the board ADOPTS the pools — they move home now unless a
               stage still holds them (detach() brings them here then). */
            if (!_home && scene) {
                _home = scene;
                if (!_attached) { _scene = scene; _reparentAll(scene); }
            }
            return;
        }
        _scene = scene;
        _home = scene;

        _tmpQuat  = new THREE.Quaternion();
        _tmpQuat2 = new THREE.Quaternion();
        _tmpEuler = new THREE.Euler();
        _tmpVec   = new THREE.Vector3();
        _upVec    = new THREE.Vector3(0, 1, 0);

        _sharedPlaneGeo = new THREE.PlaneGeometry(1, 1);

        _buildAtlas();

        _batched = _batchWanted();
        if (_batched) {
            _spritePool = _createBatchSlots(MAX_PARTICLES);
            _worldMeshPool = _createBatchSlots(MAX_WORLD_QUADS);
            _quadMeshPool  = _createBatchSlots(MAX_QUAD_BILLBOARDS);
        } else {
            _spritePool = _createSpritePool(MAX_PARTICLES);
            _worldMeshPool = _createMeshPool(MAX_WORLD_QUADS, 101);
            _quadMeshPool  = _createMeshPool(MAX_QUAD_BILLBOARDS, 102);
        }
        _buildGlobGeos();
        _globPool = _batched ? _createBatchSlots(MAX_BLOOD_GLOBS_BATCHED) : _createGlobPool(MAX_BLOOD_GLOBS);
        _buildFxLights();

        /* + the world quads: the long blood stains (THE GORE) live in the world
           pool and must not starve the spray of particle records */
        for (var i = 0; i < MAX_PARTICLES + MAX_WORLD_QUADS; i++) {
            _particles.push({
                alive: false,
                poolType: null,
                slotIdx: -1,
                x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
                life: 0, ml: 500,
                size0: 16, size1: 16,
                w0: 0, w1: 0, h0: 0, h1: 0,
                opacity0: 1, opacity1: 0,
                gravity: 0, drag: 0,
                descent: false, _descFromZ: 0, _descToZ: 0, _descMs: 0, _ease: null,
                trail: null,
                sprite: 'ember', mode: 'billboard',
                _color: { r: 1, g: 1, b: 1 },
                _tint: null,
                _blend: 'add',
                onComplete: null,
                _trackHeading: false, _headingOffset: 0,
                _beamYawDeg: null, _beamPitchDeg: 0,
                _spriteRot: 0, _spriteSpin: 0,
                _uvRect: null,
                _gsx: 1, _gsy: 1, _gsz: 1,
                _rot0x: 0, _rot0y: 0, _rot0z: 0,
                _spinx: 0, _spiny: 0, _spinz: 0,
                _stretch: false,
                _seek: null, _orbit: null, _wander: null, _stretchVel: 0,
                _velSpark: false, _keep: false,
            });
        }

        _initialized = true;
        if (_qkWanted()) _qkLoad();   // the quarks layer is on: fetch the library now, not on the first fire spell
        console.log('[ThreeVFX] initialized (standard materials) — sprites=' + MAX_PARTICLES +
                    ' worldQ=' + MAX_WORLD_QUADS + ' quadBB=' + MAX_QUAD_BILLBOARDS + (_batched ? ' (batched)' : ''));
    }

    function _claim() {
        for (var i = 0; i < _particles.length; i++) {
            if (!_particles[i].alive) return _particles[i];
        }

        /* full: recycle the OLDEST — the craft skips the kept / choreographed
           ones first (_oldestLive), then falls back to the old any-oldest */
        var pick = _craftOff() ? null : _oldestLive(null);
        if (pick) { _release(pick); return pick; }
        var oldest = _particles[0], oldF = -1;
        for (var j = 0; j < _particles.length; j++) {
            var f = _particles[j].life / _particles[j].ml;
            if (f > oldF) { oldF = f; oldest = _particles[j]; }
        }
        _release(oldest);
        return oldest;
    }

    function _release(p) {
        if (!p.alive) return;

        if (p.poolType === 'sprite' && p.slotIdx >= 0 && p.slotIdx < _spritePool.length) {
            _hideSprite(_spritePool[p.slotIdx]);
        } else if (p.poolType === 'world' && p.slotIdx >= 0 && p.slotIdx < _worldMeshPool.length) {
            _hideMesh(_worldMeshPool[p.slotIdx]);
        } else if (p.poolType === 'quad' && p.slotIdx >= 0 && p.slotIdx < _quadMeshPool.length) {
            _hideMesh(_quadMeshPool[p.slotIdx]);
        } else if (p.poolType === 'glob' && p.slotIdx >= 0 && p.slotIdx < _globPool.length) {
            _hideMesh(_globPool[p.slotIdx]);
        }

        p.alive = false;
        if (p._zone) _zoneAliveCount = Math.max(0, _zoneAliveCount - 1);
        p._zone = false;
        p.trail = null; p.onComplete = null; p.descent = false; p._ease = null;
        p._beamYawDeg = null; p._trackHeading = false; p._uvRect = null;
        p._tint = null;
        p._seek = null; p._orbit = null; p._wander = null; p._stretchVel = 0;
        p._velSpark = false; p._keep = false;
        p._floorAt = null; p._onLand = null; p._opHold = 0; p._decor = false; p._szPow = 0;
        p._spriteRot = 0; p._spriteSpin = 0;
        p.poolType = null; p.slotIdx = -1;
        _aliveCount = Math.max(0, _aliveCount - 1);
    }

    function _buildFxLights() {
        _fxLights = [];
        for (var i = 0; i < FX_LIGHT_COUNT; i++) {
            var L = new THREE.PointLight(0xffffff, 0, 1, 2);
            L.position.set(0, -99999, 0);
            L.castShadow = false;
            L._ew_keepLight = true;   // THE LAMPS OFF keeps the spells' flashes
            if (_scene) _scene.add(L);
            _fxLights.push({ light: L, gen: 0, t: 0, ms: 0, attack: 0, peak: 0, busy: false });
        }
    }

    function _fxLightIdle(slot) {
        slot.busy = false;
        slot.light.intensity = 0;
        slot.light.position.set(0, -99999, 0);
    }

    function flashLight(px, py, pz, color, opts) {
        if (!_initialized || !_fxLights.length) return null;
        if (typeof window !== 'undefined' && window.EW_DISABLE_FX_LIGHTS) return null;
        opts = opts || {};
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) || 128;
        /* claim: a free slot, else the one closest to dark */
        var best = null, bestLeft = Infinity;
        for (var i = 0; i < _fxLights.length; i++) {
            var sl = _fxLights[i];
            if (!sl.busy) { best = sl; break; }
            var left = sl.peak * (1 - Math.min(1, sl.t / Math.max(1, sl.ms)));
            if (left < bestLeft) { bestLeft = left; best = sl; }
        }
        if (!best) return null;
        var w = _vfxToWorld(px, py, pz);
        best.light.position.set(w.x, w.y, w.z);
        best.light.color.set(color != null ? color : 0xffffff);
        best.light.distance = (opts.radius != null ? opts.radius : 3.2) * ts;
        best.light.decay = opts.decay != null ? opts.decay : 1.6;
        best.peak = opts.intensity != null ? opts.intensity : 2.2;
        best.ms = Math.max(40, opts.ms != null ? opts.ms : 260);
        best.attack = Math.max(0, opts.attack != null ? opts.attack : 0);
        best.hold = Math.max(0, opts.hold != null ? opts.hold : 0);
        best.t = 0;
        best.busy = true;
        best.light.intensity = best.attack > 0 ? 0 : best.peak;
        var gen = best.gen = ++_fxLightGen;
        var slot = best;
        return {
            move: function (mx, my, mz) {
                if (slot.gen !== gen || !slot.busy) return;
                var mw = _vfxToWorld(mx, my, mz);
                slot.light.position.set(mw.x, mw.y, mw.z);
            },
            kill: function () { if (slot.gen === gen) _fxLightIdle(slot); }
        };
    }

    function _fxLightsTick(dt) {
        for (var i = 0; i < _fxLights.length; i++) {
            var sl = _fxLights[i];
            if (!sl.busy) continue;
            sl.t += dt * 1000;
            if (sl.t >= sl.ms) { _fxLightIdle(sl); continue; }
            var k;
            if (sl.t < sl.attack) k = sl.t / sl.attack;
            else if (sl.t < sl.attack + sl.hold) k = 1;
            else {
                var rest = Math.max(1, sl.ms - sl.attack - sl.hold);
                var f = (sl.t - sl.attack - sl.hold) / rest;
                k = (1 - f) * (1 - f);           // a hard flash, a soft tail
            }
            sl.light.intensity = sl.peak * k;
        }
    }

    function spawn(opts) {
        if (!_initialized) return null;

        var sprite = opts.sprite || 'ember';
        var mode   = opts.mode   || 'billboard';
        var sc     = _spriteColor(sprite);
        var isWorld = (sc.blend === 'world' || mode === 'world');
        var isNonSquare = (opts.w0 != null || opts.h0 != null);
        var isGlob = (sprite === 'blood-glob');

        var poolType, slotIdx;
        var craft = !_craftOff();

        /* THE CRAFT density gate: only the small repeated bits in the sprite
           pool thin — a flash, a ring, a scorch, a world decal, a quad
           streak, a kept particle or anything choreographed is one-off and
           always spawns. The accumulator spreads the cut evenly. */
        if (craft && !isGlob && !isWorld && !isNonSquare && _THIN_SPRITES[sprite] &&
            !opts.keep && !opts._zone && !opts.onComplete && !opts.trail &&
            !opts.descent && !opts.seek && !opts.orbit) {
            var dens = _fxDensity();
            if (dens < 1) {
                _thinAcc += dens;
                if (_thinAcc < 1) return null;
                _thinAcc -= 1;
            }
        }

        if (isGlob) {
            poolType = 'glob';
            slotIdx = _claimSlot(_globPool, 'glob');
            if (slotIdx < 0) return null;
        } else if (isWorld) {
            poolType = 'world';
            slotIdx = _claimSlot(_worldMeshPool, 'world');
            if (slotIdx < 0) return null;
        } else if (isNonSquare) {
            poolType = 'quad';
            slotIdx = _claimSlot(_quadMeshPool, 'quad');
            if (slotIdx < 0) return null;
        } else {
            poolType = 'sprite';
            slotIdx = _claimSlot(_spritePool, 'sprite');
            if (slotIdx < 0) return null;
        }

        var p = _claim();
        p.alive = true;
        p.poolType = poolType; p.slotIdx = slotIdx;

        if (poolType === 'sprite') _spritePool[slotIdx].inUse = true;
        else if (poolType === 'world') _worldMeshPool[slotIdx].inUse = true;
        else if (poolType === 'quad') _quadMeshPool[slotIdx].inUse = true;
        else if (poolType === 'glob') {
            var gEntry = _globPool[slotIdx];
            gEntry.inUse = true;
            var gHex = opts.globColor != null ? opts.globColor : _GLOB_COLOR_DEFAULT;
            if (_batched) {
                p._gv = Math.floor(Math.random() * _globGeos.length);
                if (!_gCol) _gCol = new THREE.Color();
                _gCol.setHex(gHex);
                p._gr = _gCol.r; p._gg = _gCol.g; p._gb = _gCol.b;
            } else {
                gEntry.mesh.geometry = _globGeos[Math.floor(Math.random() * _globGeos.length)];
                gEntry.material.color.setHex(gHex);
            }
            p._gsx = _rn(0.7, 1.35); p._gsy = _rn(0.7, 1.35); p._gsz = _rn(0.7, 1.35);
            p._rot0x = _rn(0, Math.PI * 2); p._rot0y = _rn(0, Math.PI * 2); p._rot0z = _rn(0, Math.PI * 2);
            p._spinx = _rn(-8, 8); p._spiny = _rn(-8, 8); p._spinz = _rn(-8, 8);
            p._stretch = !!opts.stretch;
        }

        p.x = opts.x || 0; p.y = opts.y || 0; p.z = opts.z || 0;
        p.vx = opts.vx || 0; p.vy = opts.vy || 0; p.vz = opts.vz || 0;
        p.life = 0; p.ml = Math.max(1, opts.ml || 500);
        p._zone = !!opts._zone;

        if (isNonSquare) {
            p.w0 = opts.w0 != null ? opts.w0 : (opts.size0 || 16);
            p.h0 = opts.h0 != null ? opts.h0 : (opts.size0 || 16);
            p.w1 = opts.w1 != null ? opts.w1 : (opts.size1 != null ? opts.size1 : p.w0);
            p.h1 = opts.h1 != null ? opts.h1 : (opts.size1 != null ? opts.size1 : p.h0);
            p.size0 = 0; p.size1 = 0;
            if (Array.isArray(p.w0)) p.w0 = _rangePick(p.w0);
            if (Array.isArray(p.h0)) p.h0 = _rangePick(p.h0);
            if (Array.isArray(p.w1)) p.w1 = _rangePick(p.w1);
            if (Array.isArray(p.h1)) p.h1 = _rangePick(p.h1);
        } else {
            p.size0 = opts.size0 != null ? opts.size0 : 16;
            p.size1 = opts.size1 != null ? opts.size1 : p.size0;
            p.w0 = 0; p.w1 = 0; p.h0 = 0; p.h1 = 0;
        }

        p.opacity0 = opts.opacity0 != null ? opts.opacity0 : 1;
        p.opacity1 = opts.opacity1 != null ? opts.opacity1 : 0;
        p.gravity = opts.gravity || 0;
        p.drag    = opts.drag    || 0;
        p.sprite = sprite; p.mode = mode; p._color = sc; p._blend = sc.blend;
        // Per-particle TINT. The pool hands every particle its own material,
        // so a colour multiplier costs nothing and finally lets one sprite
        // shape serve many spells: `flash` is a warm-white blob until a
        // psychic spell tints it magenta and an ice spell tints it cyan.
        // Normalized to a peak channel of ~1.12 (see _normTint) so tinting
        // recolours a particle instead of just dimming it.
        p._tint = opts.tint != null ? _normTint(opts.tint) : null;
        /* Tumble: cloud/debris billboards pick up a random facing + slow
           spin by default (shaped textures made identical-rotation spam
           obvious). Explicit spriteRot/spriteSpin always wins; flame
           tongues, glints and rings are NOT in the auto set on purpose. */
        /* THE RIOT PASS phase B: a flipped switch repaints the puffs in place; a lit puff (smoke, dust) keeps its
           light band up (±30°, a slow roll) instead of a full random turn */
        var rvB = _rvShapesOn();
        if (_rvShapesPainted !== null && (rvB !== _rvShapesPainted || _rvColorOn() !== _rvColorPainted)) _rvRepaintShapes();
        var rvLit = rvB && !!_RV_LIT[sprite];
        /* the painted explosion is a body, not a glow: drawn normally its dark-red rim and bands read, and stacked
           blasts no longer add up to flat white (guide p.13-17); its glow is the flash beside it */
        if (rvB && sprite === 'explosion-orange') p._blend = 'nrm';
        /* THE REAL WATER: a drop of water is a bead, drawn normally (added, a spray of drops read as a glow of blue stars) */
        if (sprite === 'water-splash' && _wrOn()) p._blend = 'nrm';
        p._spriteRot = opts.spriteRot != null ? opts.spriteRot
                     : (rvLit ? _rn(-30, 30) : (_AUTO_TUMBLE[sprite] ? _rn(0, 360) : 0));
        p._spriteSpin = opts.spriteSpin != null ? _rangePick(opts.spriteSpin)
                      : (rvLit ? _rn(-18, 18) : (_AUTO_TUMBLE[sprite] ? _rn(-55, 55) : 0));
        p._uvRect = _getUvRect(sprite);

        if (sprite === 'wave-1' || sprite === 'wave-anim') {
            p._animFrames = _WAVE_FRAMES;
            p._animIdx = Math.floor(Math.random() * _WAVE_FRAMES.length);
            p._animAcc = Math.random() * _WAVE_FRAME_MS;
            p.sprite = _WAVE_FRAMES[p._animIdx];
            p._uvRect = _getUvRect(p.sprite);
        } else {
            p._animFrames = null;
        }

        if (opts.descent) {
            p.descent = true;
            p._descFromZ = opts.descent.fromZ != null ? opts.descent.fromZ : p.z;
            p._descToZ   = opts.descent.toZ   != null ? opts.descent.toZ   : p.z;
            p._descMs    = opts.descent.ms || p.ml;
            p._ease      = opts.descent.ease || 'easeIn';
            p.z          = p._descFromZ;
            if (opts.descent.trail) {
                p.trail = { accMs: 0, sprite: opts.descent.trail.sprite || 'ember',
                            rateMs: opts.descent.trail.rateMs || 50,
                            jitter: opts.descent.trail.jitter || 4,
                            sizeRange: opts.descent.trail.sizeRange || [10, 18],
                            msRange: opts.descent.trail.msRange || [300, 600] };
            }
        } else { p.descent = false; }

        if (opts.trail && !opts.descent) {
            p.trail = { accMs: 0, sprite: opts.trail.sprite || 'ember',
                        rateMs: opts.trail.rateMs || 50,
                        jitter: opts.trail.jitter || 4,
                        sizeRange: opts.trail.sizeRange || [10, 18],
                        msRange: opts.trail.msRange || [300, 600] };
        }

        /* ── Parametric motion paths (2026-07-26, ported from the wawa-vfx /
           three-nebula playbook) ─────────────────────────────────────────
           seek  — REVERSE EMITTER: the particle spawns wherever opts.x/y/z
                   put it and travels INTO seek.{x,y,z} over seek.ms with an
                   ease, optionally sweeping seek.spiralDeg degrees around
                   the destination on the way in (charge-up spirals). After
                   arrival it holds at the destination until ml expires.
           orbit — circle a center: {x,y,z, r0,r1, degPerSec, phase, zRate,
                   bobAmp, bobHz}. Radius lerps r0→r1 over the LIFETIME.
           wander— brownian drift à la nebula's RandomDrift: adds a smooth
                   sin/cos velocity perturbation {amp, freq} so smoke/snow
                   stops moving in dead-straight lines.
           All three are opt-in and cost nothing when unset. seek/orbit own
           the particle's position (physics is skipped, like descent). */
        if (opts.seek) {
            p._seek = {
                x: opts.seek.x || 0, y: opts.seek.y || 0,
                z: opts.seek.z != null ? opts.seek.z : p.z,
                ms: Math.max(1, opts.seek.ms || p.ml),
                ease: opts.seek.ease || 'in',
                spiral: (opts.seek.spiralDeg || 0) * Math.PI / 180,
                sx: p.x, sy: p.y, sz: p.z,
            };
        } else { p._seek = null; }
        if (opts.orbit) {
            p._orbit = {
                x: opts.orbit.x || 0, y: opts.orbit.y || 0,
                z: opts.orbit.z != null ? opts.orbit.z : p.z,
                r0: opts.orbit.r0 != null ? opts.orbit.r0 : 40,
                r1: opts.orbit.r1 != null ? opts.orbit.r1 : (opts.orbit.r0 != null ? opts.orbit.r0 : 40),
                spd: (opts.orbit.degPerSec != null ? opts.orbit.degPerSec : 180) * Math.PI / 180,
                phase: opts.orbit.phase != null ? opts.orbit.phase : Math.random() * Math.PI * 2,
                zRate: opts.orbit.zRate || 0,
                bobAmp: opts.orbit.bobAmp || 0,
                bobHz: opts.orbit.bobHz || 1.6,
            };
        } else { p._orbit = null; }
        if (opts.wander) {
            p._wander = {
                amp: opts.wander.amp != null ? opts.wander.amp : 40,
                freq: opts.wander.freq != null ? opts.wander.freq : 1.1,
                ph1: Math.random() * Math.PI * 2,
                ph2: Math.random() * Math.PI * 2,
            };
        } else { p._wander = null; }
        /* stretchVel: quad-pool speed lines — the quad's LONG axis (w) keeps
           tracking the velocity heading and its length becomes speed×k, so
           fast particles smear into streaks (wawa-vfx "stretch billboard"). */
        p._stretchVel = opts.stretchVel || 0;
        /* VELOCITY SPARKS: a sprite-pool spark the caller did not already
           shape (stretchVel / an explicit facing) and whose position the
           physics owns (seek / orbit / descent move it off its velocity). */
        p._velSpark = craft && poolType === 'sprite' && !!_VEL_SPARKS[sprite] &&
                      !opts.stretchVel && opts.spriteRot == null && opts.spriteSpin == null &&
                      !opts.seek && !opts.orbit && !opts.descent;
        /* THE RIOT PASS phase B: embers, droplets, sand, shards and debris streak too (_velSpark 2: a shorter cap,
           and a tumbling chunk blends between its tumble and the streak) */
        p._vsMax = VS_MAX;
        if (!p._velSpark && craft && poolType === 'sprite' && _RV_STREAK[sprite] && _rvShapesOn() &&
            !opts.stretchVel && opts.spriteRot == null && opts.spriteSpin == null &&
            !opts.seek && !opts.orbit && !opts.descent && !opts.trail && !opts.keep && !opts._zone && !opts.decor &&
            !opts.floorAt && !opts.onLand) {
            p._velSpark = 2;
            p._vsMax = _RV_STREAK[sprite];
        }
        p._keep = !!opts.keep;
        /* THE GORE: floorAt(x, y) → the floor height under a falling particle
           (null off the board); when it reaches it, onLand(x, y, z, p) runs
           and the particle ends — a drop that hits the ground leaves its mark
           where it fell. decor: recycled first when a pool is full. */
        p._floorAt = (typeof opts.floorAt === 'function') ? opts.floorAt : null;
        p._onLand = (typeof opts.onLand === 'function') ? opts.onLand : null;
        p._opHold = opts.opHold > 0 && opts.opHold < 1 ? opts.opHold : 0;
        p._decor = !!opts.decor;
        p._szPow = opts.sizeEaseOut > 0 ? opts.sizeEaseOut : 0;

        p.onComplete = opts.onComplete || null;
        p._trackHeading = !!opts.trackHeading;
        p._headingOffset = opts.headingOffset || 0;
        p._beamYawDeg  = (opts.beamYawDeg != null) ? opts.beamYawDeg : null;
        p._beamPitchDeg = opts.beamPitchDeg || 0;

        if (p._trackHeading && (p.vx !== 0 || p.vy !== 0 || p.vz !== 0)) {
            var hYaw0 = Math.atan2(p.vy, p.vx);
            var hPitch0 = Math.atan2(p.vz, Math.sqrt(p.vx * p.vx + p.vy * p.vy));
            p._beamYawDeg = -(hYaw0 * 180 / Math.PI) + p._headingOffset;
            p._beamPitchDeg = hPitch0 * 180 / Math.PI;
        }

        _rvApply(p, opts, sprite, poolType);   // THE RIOT PASS (importance, roles, value, timing)
        _rvAreaClamp(p, sprite, poolType);     // THE RIOT PASS phase D (a centre ring stays inside the area)

        _setupMaterial(p);

        _aliveCount++;
        if (p._zone) _zoneAliveCount++;

        if (_debugSpawns > 0) {
            _debugSpawns--;
            var w = _vfxToWorld(p.x, p.y, p.z);
            console.log('[ThreeVFX] spawn #' + (10 - _debugSpawns) +
                        ' sprite=' + sprite + ' type=' + poolType +
                        ' vfx(' + p.x.toFixed(1) + ',' + p.y.toFixed(1) + ',' + p.z.toFixed(1) + ')' +
                        ' → world(' + w.x.toFixed(1) + ',' + w.y.toFixed(1) + ',' + w.z.toFixed(1) + ')');
        }

        _writeParticle(p);
        return p;
    }

    function _setupMaterial(p) {
        if (_batched) return;   // the batch reads the sprite's texture + blend at flush (globs: their colour rides the instance)
        var tex = _getSpriteTexture(p.sprite);
        var isAdd = (p._blend === 'add');
        var blending = isAdd ? THREE.AdditiveBlending : THREE.NormalBlending;

        if (p.poolType === 'sprite') {
            var entry = _spritePool[p.slotIdx];
            entry.material.map = tex;
            entry.material.blending = blending;
            entry.material.needsUpdate = true;
            entry.sprite.visible = true;
        } else if (p.poolType === 'world') {
            var wEntry = _worldMeshPool[p.slotIdx];
            wEntry.material.map = tex;
            wEntry.material.blending = isAdd ? THREE.AdditiveBlending : THREE.NormalBlending;
            wEntry.material.needsUpdate = true;
            wEntry.mesh.visible = true;
        } else if (p.poolType === 'quad') {
            var qEntry = _quadMeshPool[p.slotIdx];
            qEntry.material.map = tex;
            qEntry.material.blending = blending;
            qEntry.material.needsUpdate = true;
            qEntry.mesh.visible = true;
        } else if (p.poolType === 'glob') {
            /* lit solid mesh — no sprite texture / blend table involved */
            _globPool[p.slotIdx].mesh.visible = true;
        }
    }

    function _lerp(a, b, t) { return a + (b - a) * t; }
    /* THE GORE: opts.opHold (0..1 of the life) holds opacity0 and fades only
       after it, so a blood stain lies on the floor at full strength and goes
       at the end instead of thinning from the first frame. */
    function _opAt(p, t) {
        var h = p._opHold;
        if (p._rvEase) {   // THE RIOT PASS: a fade-in eases in; a flash pops and drops fast; the rest hold, then ease away
            var o0 = p.opacity0, o1 = p.opacity1, u;
            if (o1 >= o0) { u = t * t * (3 - 2 * t); return o0 + (o1 - o0) * u; }
            if (p._rvEase === 2) { u = 1 - (1 - t) * (1 - t); return o0 + (o1 - o0) * u; }
            if (t <= h) return o0;
            u = h < 1 ? (t - h) / (1 - h) : 1; u = u * u * (3 - 2 * u);
            return o0 + (o1 - o0) * u;
        }
        if (h > 0) return t <= h ? p.opacity0 : _lerp(p.opacity0, p.opacity1, (t - h) / (1 - h));
        return _lerp(p.opacity0, p.opacity1, t);
    }
    /* opts.sizeEaseOut (an exponent): a world decal grows fast then slows —
       a pool of blood spreading out under a body */
    function _szT(p, t) { return p._szPow > 0 ? 1 - Math.pow(1 - t, p._szPow) : t; }

    function _writeParticle(p) {
        if (_batched) return;   // posed by _batchFlush (the globs too, THE GORE)
        if (p.poolType === 'sprite') _writeSprite(p);
        else if (p.poolType === 'world') _writeWorldMesh(p);
        else if (p.poolType === 'quad') _writeQuadMesh(p);
        else if (p.poolType === 'glob') _writeGlobMesh(p);
    }

    function _writeGlobMesh(p) {
        var entry = _globPool[p.slotIdx];
        if (!entry) return;
        var t = Math.min(1, p.life / p.ml);
        var w = _vfxToWorld(p.x, p.y, p.z);
        var mesh = entry.mesh;
        mesh.position.set(w.x, w.y, w.z);

        var sz = _lerp(p.size0, p.size1, t);
        var speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz);

        if (p._stretch && speed > 50) {
            /* fast glob → orient along velocity and stretch into a liquid
               jet (volume-preserving squash on the other two axes) */
            var st = Math.min(2.6, 1 + speed / 280);
            _tmpVec.set(p.vx / speed, p.vz / speed, p.vy / speed);
            mesh.quaternion.setFromUnitVectors(_upVec, _tmpVec);
            var sq = 1 / Math.sqrt(st);
            mesh.scale.set(sz * p._gsx * sq, sz * p._gsy * st, sz * p._gsz * sq);
        } else {
            var lt = p.life / 1000;
            mesh.quaternion.setFromEuler(_tmpEuler.set(
                p._rot0x + p._spinx * lt,
                p._rot0y + p._spiny * lt,
                p._rot0z + p._spinz * lt));
            mesh.scale.set(sz * p._gsx, sz * p._gsy, sz * p._gsz);
        }

        var op = _opAt(p, t);
        entry.material.opacity = op;
        mesh.visible = (op > 0.001);
    }

    function _writeSprite(p) {
        var entry = _spritePool[p.slotIdx];
        if (!entry) return;
        var t = Math.min(1, p.life / p.ml);
        var w = _vfxToWorld(p.x, p.y, p.z);

        entry.sprite.position.set(w.x, w.y, w.z);

        var sz = _lerp(p.size0, p.size1, p._rvEase ? _szT(p, t) : t);
        if (!(p._velSpark && !_craftOff() && _poseVelSpark(p, entry, sz))) {
            entry.sprite.scale.set(sz, sz, 1);
            if (entry.sprite.center && entry.sprite.center.x !== 0.5) entry.sprite.center.x = 0.5;

            if (p._spriteRot || p._spriteSpin) {
                entry.material.rotation = (p._spriteRot + p._spriteSpin * (p.life / 1000)) * 0.017453293;
            } else if (entry.material.rotation !== 0) {
                entry.material.rotation = 0;
            }
        }

        var op = _opAt(p, t);
        entry.material.opacity = op;

        var pc = _pColor(p, t);
        entry.material.color.setRGB(pc.r, pc.g, pc.b);

        entry.sprite.visible = (op > 0.001);
    }

    /* VELOCITY SPARKS: the velocity (vfx x,y,z → world x,z,y) projected on
       the camera's right / up axes gives the streak's angle on screen and
       its screen speed — no allocation, two dot products off matrixWorld.
       Length ~ a^0.6 and width ~ a^-0.4 keep the area (and so the additive
       brightness) about constant while the aspect a runs 1..VS_MAX. The
       sprite's centre shifts toward the head so the tail trails BEHIND the
       spark instead of poking out ahead of it. false = still a dot, the
       caller draws the plain billboard. */
    function _poseVelSpark(p, entry, sz) {
        var cam = _vfxCam();
        if (!cam) return false;
        var e = cam.matrixWorld.elements;
        var sx = p.vx * e[0] + p.vz * e[1] + p.vy * e[2];
        var sy = p.vx * e[4] + p.vz * e[5] + p.vy * e[6];
        var spd = Math.sqrt(sx * sx + sy * sy);
        var a = 1 + (spd - VS_DEADZONE) * VS_K;
        if (!(a > 1.02)) return false;
        if (a > p._vsMax) a = p._vsMax;
        entry.sprite.scale.set(sz * Math.pow(a, 0.6), sz * Math.pow(a, -0.4), 1);
        entry.material.rotation = p._velSpark === 2 ? _rvStreakRot(p, Math.atan2(sy, sx), a) : Math.atan2(sy, sx);
        if (entry.sprite.center) entry.sprite.center.x = 0.5 + VS_LEAD * (1 - 1 / a);
        return true;
    }

    function _writeWorldMesh(p) {
        var entry = _worldMeshPool[p.slotIdx];
        if (!entry) return;
        var t = Math.min(1, p.life / p.ml);
        var w = _vfxToWorld(p.x, p.y, p.z);

        var sw, sh;
        if (p.w0 || p.h0) {
            sw = _lerp(p.w0, p.w1, _szT(p, t));
            sh = _lerp(p.h0, p.h1, _szT(p, t));
        } else {
            sw = _lerp(p.size0, p.size1, _szT(p, t));
            sh = sw;
        }

        var mesh = entry.mesh;
        mesh.position.set(w.x, w.y + 0.5, w.z);

        mesh.rotation.set(-Math.PI / 2, 0, 0);
        if (p._spriteRot || p._spriteSpin) {
            mesh.rotation.set(-Math.PI / 2, 0,
                (p._spriteRot + p._spriteSpin * (p.life / 1000)) * Math.PI / 180);
        }

        mesh.scale.set(sw, sh, 1);

        var op = _opAt(p, t);
        entry.material.opacity = op;

        var pc = _pColor(p, t);
        entry.material.color.setRGB(pc.r, pc.g, pc.b);

        mesh.visible = (op > 0.001);
    }

    function _writeQuadMesh(p) {
        var entry = _quadMeshPool[p.slotIdx];
        if (!entry) return;
        var t = Math.min(1, p.life / p.ml);
        var w = _vfxToWorld(p.x, p.y, p.z);
        var cw = _lerp(p.w0, p.w1, t);
        var ch = _lerp(p.h0, p.h1, t);

        if (p._stretchVel > 0) {
            /* stretch-billboard: length rides the live speed so streaks smear
               when fast and collapse to their base size as they slow */
            var spd = Math.sqrt(p.vx * p.vx + p.vy * p.vy + p.vz * p.vz);
            cw = Math.max(cw, Math.min(spd * p._stretchVel, cw * 8));
        }

        var mesh = entry.mesh;
        mesh.position.set(w.x, w.y, w.z);

        if (p._beamYawDeg != null) {

            var yawRad   = p._beamYawDeg * Math.PI / 180;
            var pitchRad = (p._beamPitchDeg || 0) * Math.PI / 180;
            _tmpEuler.set(pitchRad, -yawRad, 0, 'YXZ');
            mesh.quaternion.setFromEuler(_tmpEuler);
        } else if (p.mode === 'y-locked') {

            var cam = _vfxCam();
            if (cam) {
                var camDir_x = -(cam.matrixWorld.elements[8]);
                var camDir_z = -(cam.matrixWorld.elements[10]);
                var yRot = Math.atan2(camDir_x, camDir_z);
                mesh.quaternion.setFromAxisAngle(_tmpVec.set(0, 1, 0), yRot);
            } else {
                mesh.quaternion.identity();
            }
        } else {

            var cam2 = _vfxCam();
            if (cam2) { mesh.quaternion.copy(cam2.quaternion); }
            else { mesh.quaternion.identity(); }
        }

        if (p._spriteRot || p._spriteSpin) {
            _tmpQuat2.setFromAxisAngle(_tmpVec.set(0, 0, 1),
                (p._spriteRot + p._spriteSpin * (p.life / 1000)) * Math.PI / 180);
            mesh.quaternion.multiply(_tmpQuat2);
        }

        mesh.scale.set(cw, ch, 1);

        var op = _opAt(p, t);
        entry.material.opacity = op;

        var pc = _pColor(p, t);
        entry.material.color.setRGB(pc.r, pc.g, pc.b);

        mesh.visible = (op > 0.001);
    }

    function _easeIn(t)  { return t * t; }
    function _easeOut(t) { return 1 - (1 - t) * (1 - t); }
    function _rn(lo, hi) { return lo + Math.random() * (hi - lo); }
    function _rangePick(r) { return Array.isArray(r) ? _rn(r[0], r[1]) : r; }

    function tick(dt) {
        if (!_initialized) return;

        _rainTick(dt);
        _rainFlush(_rainActive && !_attached);
        _ambientTick(dt);
        _fxLightsTick(dt);
        _qkTick(dt);

        if (window.ThreeVFXEffects && window.ThreeVFXEffects.tick) {
            window.ThreeVFXEffects.tick(dt);
        }

        if (_aliveCount === 0) { if (_batchShown) _batchFlush(); return; }

        for (var i = 0; i < _particles.length; i++) {
            var p = _particles[i];
            if (!p.alive) continue;

            p.life += dt * 1000;
            var t = Math.min(1, p.life / p.ml);

            if (p.descent) {
                var descT = Math.min(1, p.life / p._descMs);
                var eased = (p._ease === 'easeIn') ? _easeIn(descT)
                          : (p._ease === 'easeOut') ? _easeOut(descT) : descT;
                p.z = _lerp(p._descFromZ, p._descToZ, eased);

                if (p.trail) {
                    p.trail.accMs += dt * 1000;
                    while (p.trail.accMs >= p.trail.rateMs) {
                        p.trail.accMs -= p.trail.rateMs;
                        var jx = _rn(-p.trail.jitter, p.trail.jitter);
                        var jy = _rn(-p.trail.jitter, p.trail.jitter);
                        var jz = _rn(-p.trail.jitter, p.trail.jitter);
                        spawn({
                            x: p.x + jx, y: p.y + jy, z: p.z + jz,
                            mode: 'billboard', sprite: p.trail.sprite,
                            ml: _rangePick(p.trail.msRange),
                            size0: _rangePick(p.trail.sizeRange), size1: 0,
                            opacity0: 0.9, opacity1: 0,
                            vz: _rn(-30, 30), drag: 1.2,
                        });
                    }
                }
            } else if (p._seek) {
                /* reverse emitter: parametric travel INTO the destination,
                   optionally spiralling around it as the radius closes */
                var sk = p._seek;
                var skT = Math.min(1, p.life / sk.ms);
                var skE = (sk.ease === 'out') ? _easeOut(skT)
                        : (sk.ease === 'inOut') ? (skT * skT * (3 - 2 * skT))
                        : _easeIn(skT);
                var shrink = 1 - skE;
                var ox = sk.sx - sk.x, oy = sk.sy - sk.y, oz = sk.sz - sk.z;
                if (sk.spiral) {
                    var sa = sk.spiral * skE;
                    var sc = Math.cos(sa), ss = Math.sin(sa);
                    var rox = ox * sc - oy * ss;
                    var roy = ox * ss + oy * sc;
                    ox = rox; oy = roy;
                }
                p.x = sk.x + ox * shrink;
                p.y = sk.y + oy * shrink;
                p.z = sk.z + oz * shrink;
            } else if (p._orbit) {
                var ob = p._orbit;
                var obSec = p.life / 1000;
                var obAng = ob.phase + ob.spd * obSec;
                var obR = _lerp(ob.r0, ob.r1, t);
                p.x = ob.x + Math.cos(obAng) * obR;
                p.y = ob.y + Math.sin(obAng) * obR;
                p.z = ob.z + ob.zRate * obSec
                    + (ob.bobAmp ? Math.sin(obSec * ob.bobHz * 6.2832 + ob.phase) * ob.bobAmp : 0);
            } else {
                if (p._wander) {
                    /* smooth brownian drift (nebula RandomDrift): perturb the
                       VELOCITY, never the position, so paths stay continuous */
                    var wd = p._wander;
                    var wt = (p.life / 1000) * wd.freq * 6.2832;
                    p.vx += Math.sin(wt + wd.ph1) * wd.amp * dt;
                    p.vy += Math.cos(wt * 0.83 + wd.ph2) * wd.amp * dt;
                    p.vz += Math.sin(wt * 0.61 + wd.ph1 * 1.7) * wd.amp * 0.5 * dt;
                }
                var dm = Math.max(0, 1 - p.drag * dt);
                p.vx *= dm; p.vy *= dm; p.vz *= dm;
                p.vz -= p.gravity * dt;
                p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
                if (p._floorAt && p.vz < 0) {
                    var fz = p._floorAt(p.x, p.y);
                    if (fz != null && p.z <= fz) {
                        var lcb = p._onLand, lx = p.x, ly = p.y, lsz = _lerp(p.size0, p.size1, t);
                        _release(p);
                        if (lcb) try { lcb(lx, ly, fz, lsz); } catch (e) {}
                        continue;
                    }
                }
            }

            if (p._trackHeading && (p.vx !== 0 || p.vy !== 0 || p.vz !== 0)) {
                var hYaw = Math.atan2(p.vy, p.vx);
                var hPitch = Math.atan2(p.vz, Math.sqrt(p.vx * p.vx + p.vy * p.vy));
                p._beamYawDeg = -(hYaw * 180 / Math.PI) + p._headingOffset;
                p._beamPitchDeg = hPitch * 180 / Math.PI;
            }

            if (p._animFrames) {
                p._animAcc += dt * 1000;
                if (p._animAcc >= _WAVE_FRAME_MS) {
                    p._animAcc -= _WAVE_FRAME_MS;
                    p._animIdx = (p._animIdx + 1) % p._animFrames.length;
                    var newSpr = p._animFrames[p._animIdx];
                    p.sprite = newSpr;
                    p._uvRect = _getUvRect(newSpr);
                    var newTex = _batched ? null : _getSpriteTexture(newSpr);
                    if (newTex) {
                        if (p.poolType === 'sprite' && _spritePool[p.slotIdx]) {
                            _spritePool[p.slotIdx].material.map = newTex;
                            _spritePool[p.slotIdx].material.needsUpdate = true;
                        } else if (p.poolType === 'world' && _worldMeshPool[p.slotIdx]) {
                            _worldMeshPool[p.slotIdx].material.map = newTex;
                            _worldMeshPool[p.slotIdx].material.needsUpdate = true;
                        } else if (p.poolType === 'quad' && _quadMeshPool[p.slotIdx]) {
                            _quadMeshPool[p.slotIdx].material.map = newTex;
                            _quadMeshPool[p.slotIdx].material.needsUpdate = true;
                        }
                    }
                }
            }

            _writeParticle(p);

            if (t >= 1) {
                var cb = p.onComplete;
                _release(p);
                if (cb) try { cb(); } catch (e) {  }
            }
        }
        _batchFlush();
    }

    // ── Ambient atmosphere: dust motes (day) + fireflies (night) ────────
    // Two GPU-animated THREE.Points clouds that live over the battlefield and
    // crossfade with the day/night cycle. All motion (drift loops, firefly
    // blink) runs in the vertex shader off uTime — zero per-frame CPU work
    // beyond a handful of uniform writes. Density is a pause-menu slider
    // (`ew_ambientFx`, ThreeVFX.setAmbientDensity, 0 = off); it gates
    // particles per-fragment via each point's aRand, so the slider thins the
    // clouds smoothly instead of popping whole systems.
    var _ambDensity = 0.3;
    try {
        var _ambSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_ambientFx') : null;
        if (_ambSaved !== null) {
            var _av = parseFloat(_ambSaved);
            if (!isNaN(_av)) _ambDensity = Math.max(0, Math.min(1, _av));
        // Low performance mode (mobile): thinner ambient clouds by default.
        } else if (typeof window !== 'undefined' && window.EW_PERF_LOW) {
            _ambDensity = 0.15;
        }
    } catch (e) {}
    var _ambMotes = null, _ambFlies = null;   // { points, geo, mat }
    var _ambKey = '';
    var _ambNight = 0;                        // lerped: 0 = day, 1 = night
    /* MAP-WIDE WEATHER (mondo 2026-10-15): a Drought bakes the whole board, so the board's own dust motes (one
       draw call, already up) turn hot amber and thicken while it lasts — no new particles. */
    var _ambDrought = 0;                      // lerped: 0 = none, 1 = drought
    var _AMB_MOTE_A = null, _AMB_MOTE_B = null, _AMB_DRY_A = null, _AMB_DRY_B = null;
    var _ambTime = 0;
    var _ambCanvasEl = null;

    var _AMB_VERT = [
        'attribute float aPhase;',
        'attribute float aSpeed;',
        'attribute vec3 aAmp;',
        'attribute float aSize;',
        'attribute float aRand;',
        'uniform float uTime;',
        'uniform float uScale;',
        'uniform float uBlink;',
        'varying float vBright;',
        'varying float vRand;',
        'void main() {',
        '  vRand = aRand;',
        '  float t = uTime * aSpeed + aPhase;',
        '  vec3 p = position;',
        // layered sin/cos loops read as organic wandering, and (unlike a
        // linear drift) never need wrapping
        '  p.x += sin(t * 0.31) * aAmp.x + sin(t * 0.83 + aPhase * 2.7) * aAmp.x * 0.35;',
        '  p.y += sin(t * 0.47 + aPhase * 1.3) * aAmp.y;',
        '  p.z += cos(t * 0.28) * aAmp.z + cos(t * 0.71 + aPhase * 3.1) * aAmp.z * 0.3;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  gl_PointSize = aSize * uScale / max(1.0, -mv.z);',
        '  gl_Position = projectionMatrix * mv;',
        // firefly blink: mostly dark, brief soft pulses, desynced per particle
        '  float blink = smoothstep(0.45, 0.95, sin(uTime * (0.6 + fract(aPhase) * 0.9) + aPhase * 7.0) * 0.5 + 0.5);',
        '  vBright = mix(1.0, blink, uBlink);',
        '}'
    ].join('\n');

    var _AMB_FRAG = [
        'uniform vec3 uColorA;',
        'uniform vec3 uColorB;',
        'uniform float uOpacity;',
        'uniform float uDensity;',
        'varying float vBright;',
        'varying float vRand;',
        'void main() {',
        '  if (vRand > uDensity) discard;',
        '  vec2 c = gl_PointCoord - 0.5;',
        '  float d = length(c) * 2.0;',
        '  float a = smoothstep(1.0, 0.15, d);',
        '  float alpha = a * uOpacity * vBright;',
        '  if (alpha < 0.004) discard;',
        '  vec3 col = mix(uColorA, uColorB, vRand);',
        '  gl_FragColor = vec4(col * vBright, alpha);',
        '}'
    ].join('\n');

    /* WEBGPU_PLAN W2: the cloud's TSL twin for the node renderer (three-renderer.js draws a twin marked _ewSprite as a quad
       per point; `position` arrives as aEwPos). Registered once, before the first cloud. */
    var _ambNodeDone = false;
    function _ambNodeRegister() {
        if (_ambNodeDone || typeof ThreeRenderer === 'undefined' || !ThreeRenderer.nodeProgram) return;
        _ambNodeDone = true;
        ThreeRenderer.nodeProgram(_AMB_FRAG, 'ambient', function (m, obj, X) {
            var T = X.T, u = m.uniforms, s = X.mat(m, obj, 'PointsNodeMaterial'), ss = T.smoothstep;
            var Tm = X.u(u.uTime, 'float'), Sc = X.u(u.uScale, 'float'), Bl = X.u(u.uBlink, 'float'), CA = X.u(u.uColorA, 'color'), CB = X.u(u.uColorB, 'color'),
                Op = X.u(u.uOpacity, 'float'), De = X.u(u.uDensity, 'float');
            var P = T.attribute('aEwPos', 'vec3'), ph = T.attribute('aPhase', 'float'), sp = T.attribute('aSpeed', 'float'), am = T.attribute('aAmp', 'vec3'),
                sz = T.attribute('aSize', 'float'), vR = T.varying(T.attribute('aRand', 'float')), vB = T.varyingProperty('float', 'vEwAmbB');
            var pos = T.Fn(function () {
                var t = Tm.mul(sp).add(ph).toVar(), p = T.vec3(P).toVar();
                p.x.addAssign(T.sin(t.mul(0.31)).mul(am.x).add(T.sin(t.mul(0.83).add(ph.mul(2.7))).mul(am.x).mul(0.35)));
                p.y.addAssign(T.sin(t.mul(0.47).add(ph.mul(1.3))).mul(am.y));
                p.z.addAssign(T.cos(t.mul(0.28)).mul(am.z).add(T.cos(t.mul(0.71).add(ph.mul(3.1))).mul(am.z).mul(0.3)));
                var blink = ss(0.45, 0.95, T.sin(Tm.mul(T.fract(ph).mul(0.9).add(0.6)).add(ph.mul(7))).mul(0.5).add(0.5));
                vB.assign(T.mix(1, blink, Bl));
                return p;
            })();
            s.positionNode = pos; s.sizeAttenuation = false;
            s.sizeNode = sz.mul(Sc).div(T.max(1, T.modelViewMatrix.mul(T.vec4(pos, 1)).z.negate())).div(T.screenDPR);
            s.fragmentNode = T.Fn(function () {
                T.Discard(vR.greaterThan(De));
                var a = ss(1, 0.15, T.length(T.uv().sub(0.5)).mul(2)).mul(Op).mul(vB).toVar();
                T.Discard(a.lessThan(0.004));
                return T.vec4(T.mix(CA, CB, vR).mul(vB), a);
            })();
            s._ewSprite = true;
            return s;
        });
    }

    function _ambDisposeCloud(cloud) {
        if (!cloud) return;
        if (_scene && cloud.points) _scene.remove(cloud.points);
        if (cloud.geo) cloud.geo.dispose();
        if (cloud.mat) cloud.mat.dispose();
    }

    // opts: { count, colorA, colorB, blink, sizeLo, sizeHi (world px),
    //         ampXZ [lo,hi], ampY [lo,hi], yLo, yHi (× tileSize above terrain),
    //         speedLo, speedHi }
    function _ambBuildCloud(bwT, bhT, ts, opts) {
        var n = opts.count;
        var pos = new Float32Array(n * 3);
        var phase = new Float32Array(n);
        var speed = new Float32Array(n);
        var amp = new Float32Array(n * 3);
        var size = new Float32Array(n);
        var rand = new Float32Array(n);
        for (var i = 0; i < n; i++) {
            var tx = Math.floor(Math.random() * bwT);
            var ty = Math.floor(Math.random() * bhT);
            var topY = _rainTileTopY(tx, ty);
            pos[i * 3]     = (tx + Math.random()) * ts;
            pos[i * 3 + 1] = topY + ts * (opts.yLo + Math.random() * (opts.yHi - opts.yLo));
            pos[i * 3 + 2] = (ty + Math.random()) * ts;
            phase[i] = Math.random() * 6.28318;
            speed[i] = opts.speedLo + Math.random() * (opts.speedHi - opts.speedLo);
            var aXZ = ts * (opts.ampXZ[0] + Math.random() * (opts.ampXZ[1] - opts.ampXZ[0]));
            amp[i * 3]     = aXZ;
            amp[i * 3 + 1] = ts * (opts.ampY[0] + Math.random() * (opts.ampY[1] - opts.ampY[0]));
            amp[i * 3 + 2] = aXZ * (0.7 + Math.random() * 0.6);
            size[i] = ts * (opts.sizeLo + Math.random() * (opts.sizeHi - opts.sizeLo));
            rand[i] = Math.random();
        }
        _ambNodeRegister();
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
        geo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1));
        geo.setAttribute('aAmp', new THREE.BufferAttribute(amp, 3));
        geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
        geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 1));
        var mat = new THREE.ShaderMaterial({
            uniforms: {
                uTime:    { value: 0 },
                uScale:   { value: 800 },
                uBlink:   { value: opts.blink ? 1.0 : 0.0 },
                uColorA:  { value: new THREE.Color(opts.colorA) },
                uColorB:  { value: new THREE.Color(opts.colorB) },
                uOpacity: { value: 0 },
                uDensity: { value: _ambDensity }
            },
            vertexShader: _AMB_VERT,
            fragmentShader: _AMB_FRAG,
            transparent: true,
            depthWrite: false,
            depthTest: true,
            blending: THREE.AdditiveBlending
        });
        var points = new THREE.Points(geo, mat);
        points.frustumCulled = false;   // cloud spans the board; skip per-frame sphere math
        points.renderOrder = 60;
        points._ew_ambient = true;
        _scene.add(points);
        return { points: points, geo: geo, mat: mat };
    }

    function _ambientTick(dt) {
        if (!_scene || _attached) return;            // never on the builder's stage
        var haveBoard = (typeof bw === 'function' && typeof bh === 'function');
        var bwT = haveBoard ? bw() : 0, bhT = haveBoard ? bh() : 0;
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) ? CONFIG.tileSize : 128;
        var inBattle = (typeof state !== 'undefined' && state && state.phase === 'battle');
        if (!inBattle || !bwT || !bhT || _ambDensity <= 0) {
            if (_ambMotes) _ambMotes.points.visible = false;
            if (_ambFlies) _ambFlies.points.visible = false;
            return;
        }

        var key = bwT + 'x' + bhT + 'x' + ts;
        if (key !== _ambKey) {
            _ambDisposeCloud(_ambMotes);
            _ambDisposeCloud(_ambFlies);
            var area = bwT * bhT;
            _ambMotes = _ambBuildCloud(bwT, bhT, ts, {
                count: Math.min(420, Math.round(area * 1.1) + 30),
                colorA: 0xfff6dd, colorB: 0xd8e2f0, blink: false,
                sizeLo: 0.028, sizeHi: 0.055,
                ampXZ: [0.18, 0.42], ampY: [0.10, 0.30],
                yLo: 0.25, yHi: 2.3,
                speedLo: 0.35, speedHi: 0.8
            });
            _ambFlies = _ambBuildCloud(bwT, bhT, ts, {
                count: Math.min(180, Math.round(area * 0.45) + 12),
                colorA: 0xb8ff5e, colorB: 0xffe066, blink: true,
                sizeLo: 0.06, sizeHi: 0.11,
                ampXZ: [0.45, 1.1], ampY: [0.12, 0.35],
                yLo: 0.2, yHi: 0.95,
                speedLo: 0.5, speedHi: 1.1
            });
            _ambKey = key;
        }

        _ambTime += dt;
        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var tgt = (cycle === 'night') ? 1 : 0;
        _ambNight += (tgt - _ambNight) * Math.min(1, dt * 1.5);

        if (!_ambCanvasEl) _ambCanvasEl = document.getElementById('threeCanvas');
        var scale = (_ambCanvasEl && _ambCanvasEl.height) ? _ambCanvasEl.height : 800;

        var aw = state.activeWeather;
        var dry = 0;
        if (aw && aw.length) for (var wi = 0; wi < aw.length; wi++) if (aw[wi] && aw[wi].type === 'drought') { dry = 1; break; }
        _ambDrought += (dry - _ambDrought) * Math.min(1, dt * 1.2);
        if (_ambDrought < 0.002) _ambDrought = dry ? _ambDrought : 0;

        var moteOp = 0.5 * (1 - _ambNight * 0.75);   // faint dust lingers at night
        moteOp += (0.95 - moteOp) * _ambDrought;     // the drought's hot dust hangs thick day and night
        var flyOp = 0.95 * _ambNight;                // fireflies are night-only
        if (_ambMotes) {
            var mu = _ambMotes.mat.uniforms;
            if (!_AMB_MOTE_A) {
                _AMB_MOTE_A = new THREE.Color(0xfff6dd); _AMB_MOTE_B = new THREE.Color(0xd8e2f0);
                _AMB_DRY_A = new THREE.Color(0xffb347);  _AMB_DRY_B = new THREE.Color(0xe0803a);
            }
            mu.uColorA.value.copy(_AMB_MOTE_A).lerp(_AMB_DRY_A, _ambDrought);
            mu.uColorB.value.copy(_AMB_MOTE_B).lerp(_AMB_DRY_B, _ambDrought);
            mu.uTime.value = _ambTime; mu.uScale.value = scale;
            mu.uOpacity.value = moteOp; mu.uDensity.value = _ambDensity;
            _ambMotes.points.visible = moteOp > 0.02;
        }
        if (_ambFlies) {
            var fu = _ambFlies.mat.uniforms;
            fu.uTime.value = _ambTime; fu.uScale.value = scale;
            fu.uOpacity.value = flyOp; fu.uDensity.value = _ambDensity;
            _ambFlies.points.visible = flyOp > 0.02;
        }
    }

    function setAmbientDensity(v) {
        var s = parseFloat(v);
        if (isNaN(s)) return;
        _ambDensity = Math.max(0, Math.min(1, s));
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_ambientFx', String(_ambDensity)); } catch (e) {}
    }
    function getAmbientDensity() { return _ambDensity; }

    function _rainTileTopY(tx, ty) {
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) ? CONFIG.tileSize : 128;
        var h = (typeof getHeightAt === 'function') ? getHeightAt(tx, ty) : 0;
        var hPx = (typeof window._getElevationPx === 'function') ? window._getElevationPx(h) : h * ts;
        return Math.max(2, hPx);
    }

    function _rainInitPools() {
        if (_rainDropMeshes.length > 0) return;
        _rainBatched = _batched;
        if (_rainBatched) {
            _rainFwd = new THREE.Vector3(); _rainP = new THREE.Vector3();
            var rainSlot = function () { return { mesh: new THREE.Object3D(), material: { map: null, blending: THREE.NormalBlending, color: new THREE.Color(1, 1, 1), opacity: 0 }, inUse: false, _d: 0 }; };
            for (var bi = 0; bi < _RAIN_POOL_DROPS; bi++) _rainDropMeshes.push(rainSlot());
            for (var bj = 0; bj < _RAIN_POOL_SPLASHES; bj++) _rainSplashMeshes.push(rainSlot());
            for (var bk = 0; bk < _rainDropMeshes.length; bk++) _rainDropMeshes[bk].mesh.visible = false;
            for (var bl = 0; bl < _rainSplashMeshes.length; bl++) _rainSplashMeshes[bl].mesh.visible = false;
        }

        for (var i = 0; !_rainBatched && i < _RAIN_POOL_DROPS; i++) {
            var dMat = new THREE.MeshBasicMaterial({
                map: null,
                color: 0xffffff,
                transparent: true,
                depthWrite: false,
                depthTest: true,
                blending: THREE.NormalBlending,
                alphaTest: 0.01,
                opacity: 0,
                side: THREE.DoubleSide,
            });
            var dMesh = new THREE.Mesh(_sharedPlaneGeo, dMat);
            dMesh.visible = false;
            dMesh.frustumCulled = false;
            dMesh.renderOrder = 103;
            _scene.add(dMesh);
            _rainDropMeshes.push({ mesh: dMesh, material: dMat, inUse: false });
        }

        for (var j = 0; !_rainBatched && j < _RAIN_POOL_SPLASHES; j++) {
            var sMat = new THREE.MeshBasicMaterial({
                map: null,
                color: 0xffffff,
                transparent: true,
                depthWrite: false,
                depthTest: true,
                blending: THREE.NormalBlending,
                alphaTest: 0.01,
                opacity: 0,
                side: THREE.DoubleSide,
            });
            var sMesh = new THREE.Mesh(_sharedPlaneGeo, sMat);
            sMesh.visible = false;
            sMesh.frustumCulled = false;
            sMesh.renderOrder = 103;
            _scene.add(sMesh);
            _rainSplashMeshes.push({ mesh: sMesh, material: sMat, inUse: false });
        }

        for (var ii = 0; ii < _RAIN_POOL_DROPS; ii++) {
            _rainDrops.push({
                alive: false, x: 0, y: 0, z: 0,
                vx: 0, vy: 0, vz: 0, groundY: 0,
                cfgType: null, zoneIdx: 0,
                spinDeg: 0, spinSpeed: 0,
                w: 1, h: 20, spriteKey: 'rain-drop', slotIdx: ii,
            });
        }
        for (var jj = 0; jj < _RAIN_POOL_SPLASHES; jj++) {
            _rainSplashes.push({
                alive: false, x: 0, y: 0, z: 0,
                life: 0, ml: 250, size0: 4, size1: 20,
                spriteKey: 'rain-splash', slotIdx: jj,
            });
        }
    }

    /* one InstancedMesh a (sprite, blend); not a particle batch by its marks (no _ew_fxBatch / _ew_fxPool): the rain goes with the world
       through the void stage and the Shadow Realm, as its drops always did */
    function _rainGroup(tex, add) {
        var key = (add ? '+' : '-') + (tex ? tex.uuid : 'none'), g = _rainGroups[key];
        if (g) return g;
        var cap = _RAIN_POOL_DROPS + _RAIN_POOL_SPLASHES;
        var geo = new THREE.BufferGeometry();
        geo.setIndex(_sharedPlaneGeo.index);
        geo.setAttribute('position', _sharedPlaneGeo.attributes.position);
        geo.setAttribute('normal', _sharedPlaneGeo.attributes.normal);
        geo.setAttribute('uv', _sharedPlaneGeo.attributes.uv);
        var op = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1);
        op.setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute('aEwOp', op);
        var mesh = new THREE.InstancedMesh(geo, _batchMaterial(tex, add), cap);
        mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
        mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        mesh.count = 0;
        mesh.visible = false;
        mesh.frustumCulled = false;
        mesh.renderOrder = 103;
        mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
        mesh.raycast = function () {};
        mesh.name = 'fxRain:' + key;
        if (_scene) _scene.add(mesh);
        g = { key: key, add: add, mesh: mesh, op: op, list: [], idleAt: 0 };
        _rainGroups[key] = g; _rainGroupList.push(g);
        return g;
    }
    function _rainGroupFree(g) {
        var mesh = g.mesh, geo = mesh.geometry;
        if (mesh.parent) mesh.parent.remove(mesh);
        mesh.material.dispose();
        geo.setIndex(null); geo.deleteAttribute('position'); geo.deleteAttribute('normal'); geo.deleteAttribute('uv'); geo.dispose();   // its own aEwOp only: the plane is shared
        if (mesh.dispose) mesh.dispose();
        delete _rainGroups[g.key];
    }
    function _rainFarFirst(a, b) { return b._d - a._d; }
    function _rainCollect(slots) {
        for (var i = 0; i < slots.length; i++) {
            var e = slots[i], m = e.material;
            if (!e.inUse || !e.mesh.visible || !(m.opacity > 0.001)) continue;
            _rainGroup(m.map, m.blending === THREE.AdditiveBlending).list.push(e);
        }
    }
    /* the live drops and splashes -> their groups: matrix, colour, opacity (the poses _rainTick gave the slots). `live` false = hide all */
    function _rainFlush(live) {
        if (!_rainBatched) return;
        if (!live && !_rainShown && !_rainGroupList.length) return;
        var i, k, g, now = performance.now();
        for (i = 0; i < _rainGroupList.length; i++) _rainGroupList[i].list.length = 0;
        if (live) {
            _rainCollect(_rainDropMeshes); _rainCollect(_rainSplashMeshes);
            var cam = _vfxCam();
            if (cam) _rainFwd.setFromMatrixColumn(cam.matrixWorld, 2).negate(); else _rainFwd.set(0, 0, 0);
        }
        _rainShown = 0;
        for (i = 0; i < _rainGroupList.length; i++) {
            g = _rainGroupList[i];
            var L = g.list, n = L.length, mesh = g.mesh;
            if (!n) {
                if (mesh.visible) { mesh.visible = false; mesh.count = 0; }
                if (!g.idleAt) g.idleAt = now;
                else if (now - g.idleAt > 20000) { _rainGroupFree(g); _rainGroupList.splice(i, 1); i--; }   // the storm is over: nothing kept (THE IDLE BATCH LEAVES)
                continue;
            }
            g.idleAt = 0;
            if (!g.add && n > 1) { for (k = 0; k < n; k++) L[k]._d = L[k].mesh.position.dot(_rainFwd); L.sort(_rainFarFirst); }
            var mA = mesh.instanceMatrix.array, cA = mesh.instanceColor.array, oA = g.op.array;
            _rainP.set(0, 0, 0);
            for (k = 0; k < n; k++) {
                var o = L[k].mesh, c = L[k].material.color;
                o.updateMatrix(); o.matrix.toArray(mA, k * 16);
                cA[k * 3] = c.r; cA[k * 3 + 1] = c.g; cA[k * 3 + 2] = c.b;
                oA[k] = L[k].material.opacity;
                _rainP.add(o.position);
            }
            mesh.boundingSphere.center.copy(_rainP).multiplyScalar(1 / n);
            mesh.count = n;
            mesh.instanceMatrix.clearUpdateRanges(); mesh.instanceMatrix.addUpdateRange(0, n * 16); mesh.instanceMatrix.needsUpdate = true;
            mesh.instanceColor.clearUpdateRanges(); mesh.instanceColor.addUpdateRange(0, n * 3); mesh.instanceColor.needsUpdate = true;
            g.op.clearUpdateRanges(); g.op.addUpdateRange(0, n); g.op.needsUpdate = true;
            mesh.visible = true;
            _rainShown++;
            L.length = 0;
        }
    }

    function _rainBuildIndex(zones) {
        _rainTileIndex = new Map();
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) ? CONFIG.tileSize : 128;
        var minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
        for (var zi = 0; zi < zones.length; zi++) {
            var tiles = zones[zi].tiles;
            for (var ti = 0; ti < tiles.length; ti++) {
                var t = tiles[ti];
                var key = t.x + ',' + t.y;
                if (!_rainTileIndex.has(key)) {
                    _rainTileIndex.set(key, _rainTileTopY(t.x, t.y));
                }
                var wx = t.x * ts;
                var wz = t.y * ts;
                if (wx - ts/2 < minX) minX = wx - ts/2;
                if (wx + ts/2 > maxX) maxX = wx + ts/2;
                if (wz - ts/2 < minZ) minZ = wz - ts/2;
                if (wz + ts/2 > maxZ) maxZ = wz + ts/2;
            }
        }
        _rainBounds = { minX: minX, maxX: maxX, minZ: minZ, maxZ: maxZ };
    }

    function _rainGroundY(wx, wz) {
        var ts = (typeof CONFIG !== 'undefined' && CONFIG.tileSize) ? CONFIG.tileSize : 128;
        var tx = Math.round(wx / ts);
        var tz = Math.round(wz / ts);
        var key = tx + ',' + tz;
        return (_rainTileIndex && _rainTileIndex.has(key)) ? _rainTileIndex.get(key) : 2;
    }

    function _rainSpawnDrop(d, rcfg) {
        if (!_rainBounds) return;
        var b = _rainBounds;
        d.alive = true;
        d.cfgType = rcfg;
        d.x = _rn(b.minX, b.maxX);
        d.z = _rn(b.minZ, b.maxZ);
        d.groundY = _rainGroundY(d.x, d.z);
        d.y = d.groundY + rcfg.skyHeight + _rn(0, 80);
        d.vx = _rn(rcfg.driftVx[0], rcfg.driftVx[1]);
        d.vz = _rn(rcfg.driftVz[0], rcfg.driftVz[1]);
        d.vy = -_rn(rcfg.fallSpeed[0], rcfg.fallSpeed[1]);

        if (rcfg.shapeMode) {
            var sprites = rcfg.shapeSprites;
            var spr = sprites[Math.floor(Math.random() * sprites.length)];
            var sz = _rn(rcfg.shapeSize[0], rcfg.shapeSize[1]);
            d.w = sz; d.h = sz;
            d.spriteKey = spr;
            d.spinDeg = Math.random() * 360;
            d.spinSpeed = _rn(rcfg.shapeSpin[0], rcfg.shapeSpin[1]) * (Math.random() > 0.5 ? 1 : -1);
        } else {
            d.w = rcfg.dropW;
            d.h = _rn(rcfg.dropH0, rcfg.dropH1);
            d.spriteKey = rcfg.dropSprite;
            d.spinDeg = 0;
            d.spinSpeed = 0;
        }

        var entry = _rainDropMeshes[d.slotIdx];
        if (entry) {
            entry.material.map = _getSpriteTexture(d.spriteKey);
            if (_TESS_SPRITES[d.spriteKey]) {
                entry.material.blending = THREE.AdditiveBlending;
                entry.material.color.setRGB(0.7, 1.9, 1.6);
            } else {
                entry.material.blending = THREE.NormalBlending;
                entry.material.color.setRGB(1, 1, 1);
            }
            if (!_rainBatched) entry.material.needsUpdate = true;
            entry.inUse = true;
        }
    }

    function _rainReleaseDrop(d) {
        d.alive = false;
        var entry = _rainDropMeshes[d.slotIdx];
        if (entry) {
            entry.mesh.visible = false;
            entry.mesh.position.set(0, -99999, 0);
            entry.material.opacity = 0;
            entry.inUse = false;
        }
    }

    function _rainSpawnSplash(s, x, y, z, rcfg) {
        s.alive = true;
        s.life = 0;
        s.ml = _rn(rcfg.splashMs[0], rcfg.splashMs[1]);
        s.size0 = rcfg.splashSize0;
        s.size1 = rcfg.splashSize1;
        s.x = x;
        s.y = y + 0.5;
        s.z = z;
        s.spriteKey = rcfg.splashSprite;

        var entry = _rainSplashMeshes[s.slotIdx];
        if (entry) {
            entry.material.map = _getSpriteTexture(s.spriteKey);
            if (_TESS_SPRITES[s.spriteKey]) {
                entry.material.blending = THREE.AdditiveBlending;
                entry.material.color.setRGB(1.5, 1.5, 1.5);
            } else {
                entry.material.blending = THREE.NormalBlending;
                entry.material.color.setRGB(1, 1, 1);
            }
            if (!_rainBatched) entry.material.needsUpdate = true;
            entry.inUse = true;
        }
    }

    function _rainReleaseSplash(s) {
        s.alive = false;
        var entry = _rainSplashMeshes[s.slotIdx];
        if (entry) {
            entry.mesh.visible = false;
            entry.mesh.position.set(0, -99999, 0);
            entry.material.opacity = 0;
            entry.inUse = false;
        }
    }

    function _rainClaimSplash(rcfg, x, y, z) {
        for (var i = 0; i < _rainSplashes.length; i++) {
            if (!_rainSplashes[i].alive) {
                _rainSpawnSplash(_rainSplashes[i], x, y, z, rcfg);
                return;
            }
        }
        var oldest = _rainSplashes[0], maxFrac = -1;
        for (var j = 0; j < _rainSplashes.length; j++) {
            var frac = _rainSplashes[j].life / _rainSplashes[j].ml;
            if (frac > maxFrac) { maxFrac = frac; oldest = _rainSplashes[j]; }
        }
        _rainSpawnSplash(oldest, x, y, z, rcfg);
    }

    function _rainTick(dt) {
        if (_attached) return;                       // never on the builder's stage
        if (!_rainActive || _rainDropMeshes.length === 0) return;
        if (typeof state !== 'undefined' && state.devAutoSim) {
            _rainStopAll();
            return;
        }

        var zoneCfgs = [];
        var totalDesired = 0;
        for (var z = 0; z < _rainZones.length; z++) {
            var cfg = _RAIN_CFG[_rainZones[z].type] || _RAIN_CFG.thunderstorm;
            totalDesired += cfg.dropCount;
            zoneCfgs.push(cfg);
        }
        var budgets = [];
        var budgetSum = 0;
        var dropCap = _rainDropCap();
        for (var z2 = 0; z2 < zoneCfgs.length; z2++) {
            var share = totalDesired > 0
                ? Math.max(1, Math.round((zoneCfgs[z2].dropCount / totalDesired) * dropCap))
                : 0;
            budgets.push(share);
            budgetSum += share;
        }
        while (budgetSum > dropCap && budgets.length > 0) {
            var maxIdx = 0;
            for (var z3 = 1; z3 < budgets.length; z3++) if (budgets[z3] > budgets[maxIdx]) maxIdx = z3;
            budgets[maxIdx]--;
            budgetSum--;
        }

        var alivePerZone = [];
        for (var az = 0; az < zoneCfgs.length; az++) alivePerZone.push(0);
        for (var i = 0; i < _rainDrops.length; i++) {
            var dd = _rainDrops[i];
            if (dd.alive && dd.zoneIdx < alivePerZone.length) alivePerZone[dd.zoneIdx]++;
        }

        var poolIdx = 0;
        for (var z4 = 0; z4 < zoneCfgs.length; z4++) {
            var need = budgets[z4] - alivePerZone[z4];
            while (need > 0 && poolIdx < _rainDrops.length) {
                if (!_rainDrops[poolIdx].alive) {
                    _rainDrops[poolIdx].zoneIdx = z4;
                    _rainSpawnDrop(_rainDrops[poolIdx], zoneCfgs[z4]);
                    alivePerZone[z4]++;
                    need--;
                }
                poolIdx++;
            }
        }

        var camera = (typeof ThreeCamera !== 'undefined') ? ThreeCamera.getCamera() : null;
        var b = _rainBounds;

        for (var di = 0; di < _rainDrops.length; di++) {
            var d = _rainDrops[di];
            if (!d.alive) continue;

            var zi2 = d.zoneIdx;
            var rcfg = zoneCfgs[zi2] || zoneCfgs[0] || _RAIN_CFG.thunderstorm;

            d.x += d.vx * dt;
            d.y += d.vy * dt;
            d.z += d.vz * dt;

            if (d.y <= d.groundY) {
                if (rcfg.splashChance > 0 && Math.random() < rcfg.splashChance) {
                    _rainClaimSplash(rcfg, d.x, d.groundY, d.z);
                }
                // over budget (a map-wide storm just ended, or its zone is gone): this drop retires on landing
                if (zi2 >= zoneCfgs.length || alivePerZone[zi2] > budgets[zi2]) {
                    if (zi2 < alivePerZone.length) alivePerZone[zi2]--;
                    _rainReleaseDrop(d);
                    continue;
                }
                _rainSpawnDrop(d, rcfg);
            } else if (b && (d.x < b.minX - 20 || d.x > b.maxX + 20 ||
                             d.z < b.minZ - 20 || d.z > b.maxZ + 20)) {
                _rainSpawnDrop(d, rcfg);
            } else if (d.spinSpeed) {
                d.spinDeg += d.spinSpeed * dt;
            }

            var dEntry = _rainDropMeshes[d.slotIdx];
            if (dEntry) {
                dEntry.mesh.position.set(d.x, d.y, d.z);
                if (camera) {

                    var camDir_x = -(camera.matrixWorld.elements[8]);
                    var camDir_z = -(camera.matrixWorld.elements[10]);
                    var yRot = Math.atan2(camDir_x, camDir_z);
                    dEntry.mesh.quaternion.setFromAxisAngle(_tmpVec.set(0, 1, 0), yRot);
                    if (d.spinSpeed) {

                        _tmpQuat2.setFromAxisAngle(_tmpVec.set(0, 0, 1), d.spinDeg * Math.PI / 180);
                        dEntry.mesh.quaternion.multiply(_tmpQuat2);
                    }
                }
                dEntry.mesh.scale.set(d.w, d.h, 1);
                dEntry.material.opacity = _TESS_SPRITES[d.spriteKey] ? 0.95 : (rcfg.dropOpacity || 0.7);
                dEntry.mesh.visible = true;
            }
        }

        for (var si = 0; si < _rainSplashes.length; si++) {
            var s = _rainSplashes[si];
            if (!s.alive) continue;
            s.life += dt * 1000;
            var t2 = Math.min(1, s.life / s.ml);
            if (t2 >= 1) {
                _rainReleaseSplash(s);
                continue;
            }
            var sz = s.size0 + (s.size1 - s.size0) * t2;
            var easeT = 1 - (1 - t2) * (1 - t2);
            var op = 0.85 * (1 - easeT);

            var sEntry = _rainSplashMeshes[s.slotIdx];
            if (sEntry) {
                sEntry.mesh.position.set(s.x, s.y, s.z);
                sEntry.mesh.rotation.set(-Math.PI / 2, 0, 0);
                sEntry.mesh.scale.set(sz, sz, 1);
                sEntry.material.opacity = op;
                sEntry.mesh.visible = (op > 0.001);
            }
        }
    }

    function _rainStopAll() {
        for (var i = 0; i < _rainDrops.length; i++) {
            if (_rainDrops[i].alive) _rainReleaseDrop(_rainDrops[i]);
        }
        for (var j = 0; j < _rainSplashes.length; j++) {
            if (_rainSplashes[j].alive) _rainReleaseSplash(_rainSplashes[j]);
        }
        _rainActive = false;
        _rainZones = [];
        _rainTileIndex = null;
        _rainBounds = null;
    }

    function startRain3D(zones) {
        if (!zones || zones.length === 0) { _rainStopAll(); return; }
        if (!_initialized) return;
        _rainInitPools();
        _rainZones = zones;
        _rainBuildIndex(zones);
        _rainActive = true;
        console.log('[ThreeVFX] startRain3D — ' + zones.length + ' zone(s)');
    }

    function stopRain3D() {
        _rainStopAll();
        console.log('[ThreeVFX] stopRain3D');
    }

    function isRain3DActive() {
        return _rainActive;
    }

    function isActive() {
        if (_initialized && _attached) return true;      // staged in the viewer
        return _initialized && (typeof ThreeRenderer !== 'undefined') && ThreeRenderer.isActive();
    }

    /* ── THE STAGE: re-parent the pools (PARTY_BUILDER_PLAN §5.3) ────────
       Every pooled Object3D (sprites, world quads, billboard quads, globs,
       rain drops / splashes, the ambient clouds) moves under `parent`; the
       effects layer keeps spawning through the same pools and every
       `ThreeVFX._getScene()` caller (tile flames, flame bursts, bubble
       domes, the 3D geometry) lands in the same group. Nothing is
       allocated twice: a stage opened before the first match INITIALISES
       the pools here and the board adopts them at its init(scene). */
    function _pooledObjects() {
        var out = [], i;
        for (i = 0; i < _spritePool.length; i++) if (_spritePool[i].sprite) out.push(_spritePool[i].sprite);
        for (i = 0; i < _worldMeshPool.length; i++) if (_worldMeshPool[i].mesh) out.push(_worldMeshPool[i].mesh);
        for (i = 0; i < _quadMeshPool.length; i++) if (_quadMeshPool[i].mesh) out.push(_quadMeshPool[i].mesh);
        for (i = 0; i < _batchList.length; i++) out.push(_batchList[i].mesh);
        if (_qk.root) out.push(_qk.root);
        for (i = 0; i < _globPool.length; i++) if (_globPool[i].mesh) out.push(_globPool[i].mesh);
        if (_globBatch) for (i = 0; i < _globBatch.length; i++) out.push(_globBatch[i].mesh);
        if (_rainBatched) { for (i = 0; i < _rainGroupList.length; i++) out.push(_rainGroupList[i].mesh); }   // (batched slots are poses, never in a scene)
        else {
            for (i = 0; i < _rainDropMeshes.length; i++) out.push(_rainDropMeshes[i].mesh);
            for (i = 0; i < _rainSplashMeshes.length; i++) out.push(_rainSplashMeshes[i].mesh);
        }
        if (_ambMotes && _ambMotes.points) out.push(_ambMotes.points);
        if (_ambFlies && _ambFlies.points) out.push(_ambFlies.points);
        for (i = 0; i < _fxLights.length; i++) out.push(_fxLights[i].light);
        return out;
    }
    function _reparentAll(target) {
        if (!target) return;
        var objs = _pooledObjects();
        for (var i = 0; i < objs.length; i++) {
            if (objs[i].parent !== target) target.add(objs[i]);   // add() detaches from the old parent
        }
    }
    function attach(parent, opts) {
        if (!parent || typeof THREE === 'undefined') return false;
        if (!_initialized) {
            init(parent);
            _home = null;             // no board yet — init(scene) adopts later
        }
        _stageCam = (opts && opts.camera) || null;
        if (_attached === parent) return true;
        _attached = parent;
        _scene = parent;
        _reparentAll(parent);
        /* a parked post-match board may still have drops mid-fall and its
           mote clouds up — they ride along hidden (the board's ticks
           re-show them once the pools are home and a battle is on) */
        var i;
        for (i = 0; i < _rainDropMeshes.length; i++) { _rainDropMeshes[i].mesh.visible = false; _rainDropMeshes[i].inUse = false; }
        for (i = 0; i < _rainSplashMeshes.length; i++) { _rainSplashMeshes[i].mesh.visible = false; _rainSplashMeshes[i].inUse = false; }
        for (i = 0; i < _rainDrops.length; i++) _rainDrops[i].alive = false;
        for (i = 0; i < _rainSplashes.length; i++) _rainSplashes[i].alive = false;
        _rainFlush(false);
        if (_ambMotes && _ambMotes.points) _ambMotes.points.visible = false;
        if (_ambFlies && _ambFlies.points) _ambFlies.points.visible = false;
        return true;
    }
    function detach() {
        if (!_attached) return;
        clear();                      // no particle survives into the next match
        _attached = null;
        _stageCam = null;
        if (!_home && !_limbo) _limbo = new THREE.Group();
        var target = _home || _limbo;
        _scene = target;
        _reparentAll(target);
    }
    function isAttached() { return !!_attached; }

    function clear() {
        if (!_initialized) return;
        for (var i = 0; i < _particles.length; i++) {
            if (_particles[i].alive) _release(_particles[i]);
        }
        _aliveCount = 0;
        _zoneAliveCount = 0;
        _batchFlush();                // nothing alive: every batch hides now, not at the next tick
        _qkStopAll();
        for (var li = 0; li < _fxLights.length; li++) _fxLightIdle(_fxLights[li]);
        if (window.ThreeVFXEffects && window.ThreeVFXEffects.clear) {
            window.ThreeVFXEffects.clear();
        }
    }

    function dispose() {

        for (var i = 0; i < _spritePool.length; i++) {
            if (!_spritePool[i].sprite) continue;
            if (_scene) _scene.remove(_spritePool[i].sprite);
            _spritePool[i].material.dispose();
        }
        _spritePool = [];

        for (var j = 0; j < _worldMeshPool.length; j++) {
            if (!_worldMeshPool[j].mesh) continue;
            if (_scene) _scene.remove(_worldMeshPool[j].mesh);
            _worldMeshPool[j].material.dispose();
        }
        _worldMeshPool = [];

        for (var k = 0; k < _quadMeshPool.length; k++) {
            if (!_quadMeshPool[k].mesh) continue;
            if (_scene) _scene.remove(_quadMeshPool[k].mesh);
            _quadMeshPool[k].material.dispose();
        }
        _quadMeshPool = [];

        for (var bg = 0; bg < _batchList.length; bg++) {
            var bm = _batchList[bg].mesh;
            if (bm.parent) bm.parent.remove(bm);
            bm.material.dispose();
            bm.geometry.dispose();   // its own aEwOp only; the shared plane's attributes go with _sharedPlaneGeo below
            if (bm.dispose) bm.dispose();
        }
        _batchList = []; _batchGroups = {}; _batchShown = 0; _batched = false;
        if (_globBatch) {
            for (var gb = 0; gb < _globBatch.length; gb++) {
                var gm = _globBatch[gb].mesh;
                if (gm.parent) gm.parent.remove(gm);
                gm.material.dispose();
                gm.geometry.dispose();
                if (gm.dispose) gm.dispose();
            }
            _globBatch = null;
        }
        _qkStopAll();
        if (_qk.root && _qk.root.parent) _qk.root.parent.remove(_qk.root);
        for (var qn = 0; qn < _qkN.list.length; qn++) { try { _qkN.list[qn].mesh.geometry.dispose(); _qkN.list[qn].mesh.material.dispose(); } catch (e) {} }
        _qkN = { by: {}, list: [] };
        _qk.root = null; _qk.br = null;

        for (var rg = 0; rg < _rainGroupList.length; rg++) _rainGroupFree(_rainGroupList[rg]);
        _rainGroupList = []; _rainGroups = {}; _rainShown = 0;
        for (var ri = 0; ri < _rainDropMeshes.length; ri++) {
            if (_rainBatched) break;   // (poses only)
            if (_scene) _scene.remove(_rainDropMeshes[ri].mesh);
            _rainDropMeshes[ri].material.dispose();
        }
        _rainDropMeshes = [];
        for (var rj = 0; rj < _rainSplashMeshes.length; rj++) {
            if (_rainBatched) break;
            if (_scene) _scene.remove(_rainSplashMeshes[rj].mesh);
            _rainSplashMeshes[rj].material.dispose();
        }
        _rainSplashMeshes = [];

        _rainDrops = []; _rainSplashes = [];
        _rainActive = false; _rainZones = []; _rainTileIndex = null; _rainBounds = null;

        for (var fl = 0; fl < _fxLights.length; fl++) {
            if (_fxLights[fl].light.parent) _fxLights[fl].light.parent.remove(_fxLights[fl].light);
        }
        _fxLights = [];

        _ambDisposeCloud(_ambMotes); _ambDisposeCloud(_ambFlies);
        _ambMotes = null; _ambFlies = null; _ambKey = ''; _ambCanvasEl = null;

        if (_sharedPlaneGeo) { _sharedPlaneGeo.dispose(); _sharedPlaneGeo = null; }
        if (_atlasTexture) { _atlasTexture.dispose(); _atlasTexture = null; }

        for (var sk in _spriteTextures) {
            if (_spriteTextures[sk]) _spriteTextures[sk].dispose();
        }
        _spriteTextures = {};

        _atlasCanvas = null;
        _uvLookup = {}; _atlasReady = false;
        _particles = []; _aliveCount = 0; _zoneAliveCount = 0; _initialized = false; _scene = null;
        _home = null; _attached = null; _limbo = null; _stageCam = null;
        _tmpQuat = _tmpQuat2 = _tmpEuler = _tmpVec = null;
        console.log('[ThreeVFX] disposed');
    }

    function hasActiveParticles() { return (_aliveCount - _zoneAliveCount) > 0; }

    function _diag() {
        console.log('=== ThreeVFX DIAGNOSTIC ===');
        console.log('_initialized:', _initialized);
        console.log('_scene:', _scene);
        console.log('_scene.children count:', _scene ? _scene.children.length : 'N/A');
        console.log('_atlasTexture:', _atlasTexture);
        console.log('_atlasCanvas:', _atlasCanvas);
        console.log('_aliveCount:', _aliveCount);
        console.log('_spritePool size:', _spritePool.length, 'inUse:', _spritePool.filter(function(e){return e.inUse;}).length);
        console.log('_worldMeshPool size:', _worldMeshPool.length, 'inUse:', _worldMeshPool.filter(function(e){return e.inUse;}).length);
        console.log('_quadMeshPool size:', _quadMeshPool.length, 'inUse:', _quadMeshPool.filter(function(e){return e.inUse;}).length);
        console.log('_spriteTextures keys:', Object.keys(_spriteTextures).length);

        var testP = spawn({ x: 578, y: 578, z: 200, mode: 'billboard', sprite: 'flash',
                            ml: 5000, size0: 300, size1: 300, opacity0: 1, opacity1: 1 });
        if (testP) {
            console.log('Test particle spawned:', testP.alive, 'poolType:', testP.poolType, 'slot:', testP.slotIdx);
            console.log('Test particle pos:', testP.x, testP.y, testP.z);
            var w = _vfxToWorld(testP.x, testP.y, testP.z);
            console.log('Test particle world pos:', w.x, w.y, w.z);
            if (testP.poolType === 'sprite' && _spritePool[testP.slotIdx].sprite) {
                var entry = _spritePool[testP.slotIdx];
                console.log('Sprite visible:', entry.sprite.visible);
                console.log('Sprite position:', entry.sprite.position.x, entry.sprite.position.y, entry.sprite.position.z);
                console.log('Sprite scale:', entry.sprite.scale.x, entry.sprite.scale.y);
                console.log('Material opacity:', entry.material.opacity);
                console.log('Material map:', entry.material.map);
            }
        } else {
            console.log('SPAWN RETURNED NULL');
        }
        console.log('=== END DIAGNOSTIC ===');
    }

    function _getScene() { return _scene; }

    /* the F3 lens's Particles line: live particles drawn and the draws they took */
    function fxStats() {
        return { batched: _batched, live: _batched ? _batchStat.live : _aliveCount, draws: _batched ? _batchStat.draws : _aliveCount,
                 groups: _batchList.length,
                 quarks: { on: _qkWanted(), state: _qk.state, live: _qk.live.length, made: _qk.made } };
    }

    /* THE SHEET WARM (2026-10-12): the hi-res sheets this module keeps for the session, for ThreeRenderer to upload ahead of a
       spell's first use. Not the atlas cells (_spriteTextures): dispose() frees and remakes those, and an upload of a freed
       one would sit on the card with nothing to free it */
    function sheetTextures() {
        var out = [], k, t;
        for (k in _hiResTextures) { t = _hiResTextures[k]; if (t && t.isTexture) out.push(t); }
        return out;
    }
    return { sheetTextures: sheetTextures, init: init, spawn: spawn, tick: tick, isActive: isActive, clear: clear, dispose: dispose,
             attach: attach, detach: detach, isAttached: isAttached,
             startRain3D: startRain3D, stopRain3D: stopRain3D, isRain3DActive: isRain3DActive,
             setAmbientDensity: setAmbientDensity, getAmbientDensity: getAmbientDensity,
             hasActiveParticles: hasActiveParticles, flashLight: flashLight,
             fxStats: fxStats, quarksBurst: quarksBurst, _diag: _diag, _getScene: _getScene,
             worldToVfx: worldToVfx };
})();

window.ThreeVFX = ThreeVFX;
