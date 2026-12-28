const ThreePost = (function () {
    'use strict';

    var _renderer = null;
    var _scene = null;
    var _composer = null;
    var _bloomPass = null;
    var _fxaaPass = null;
    var _ready = false;

    var BLOOM_STRENGTH = 0.35;
    var BLOOM_RADIUS   = 0.4;
    var BLOOM_THRESHOLD = 0.82;

    // User-controllable bloom (persisted, tuned via the pause-menu slider). The
    // day/night presets carry bloomStr 0, so without this floor bloom is
    // invisible. A strength of 0 turns bloom off entirely.
    var BLOOM_USER_STRENGTH  = 0;      // default glow intensity (slider value) — OFF by default (2026-10-02, mondo: "it looks obnoxious"; was 0.3 since THE HDR BLOOM). The slider turns it on.
    var BLOOM_FACTORY = BLOOM_USER_STRENGTH;   // THE LOOK YIELDS (2026-09-17): the factory default — a scene look fills a setting only while it still reads this
    var BLOOM_USER_RADIUS    = 0.6;    // how far the glow spreads
    var BLOOM_USER_THRESHOLD = 0.72;   // higher → only the brightest surfaces bloom (less daytime over-bloom on map/spawn zones)
    var BLOOM_MAX_STRENGTH   = 1.6;    // pause-menu slider ceiling
    var HQ_BLOOM_THRESHOLD = 0.86, HQ_BLOOM_RADIUS = 0.5;
    /* ══ THE HDR BLOOM (2026-09-22 — the user: "why does the bloom affect white things so badly? the sky in the
       city, the snow in Antarctica / the North Pole — I have to turn the bloom all the way off just to see anything;
       I shouldn't see a glowing floor just because the floor is white") ══
       ROOT CAUSE: the composer's target was 8-bit and every material tone-mapped ITSELF (ACES + exposure in the
       fragment shader), so the frame the bloom read was clamped to [0, 1] — sunlit snow, a white wall and a day sky
       all sat at ~0.9, exactly where a lamp lens sits, and no threshold could tell them apart. NOW the scene renders
       LINEAR (renderer.toneMapping = NoToneMapping while the composer is up) into a HALF-FLOAT target — a lit white
       surface can never exceed the light budget (sun 1.0 + hemi 0.45 + ambient 0.38 ≈ 1.8 on a white albedo), while
       an emissive lens, an additive VFX stack or the sun's own disc runs far past it — the bloom thresholds at
       BLOOM_HDR_LINEAR (a linear value ABOVE that budget, expressed in the target's sRGB-encoded luminance by
       _hdrEnc), and THE TONE MAP PASS (_toneMapPass: ACES / linear + the same toneMappingExposure every site already
       writes) turns the bloomed HDR frame into the LDR the DoF / AA / cinematic / retro passes always read. So the
       bloom is a property of LIGHT SOURCES and VFX, never of albedo, and the strength slider can be pushed without
       washing a day map. A look's `bloomThr` / the LDR constants still express a LOWER bar as a share of their own
       default (_bloomThrFor). Fallback: no half-float support (or window.EW_NO_HDR_BLOOM) = the old 8-bit chain,
       the materials tone-mapping themselves, the LDR thresholds. Readout: ThreePost.isHdrBloom(). The splitscreen
       panes (three-renderer.js showSplitscreen) draw straight to the canvas, so they go through renderDirect(). */
    var BLOOM_HDR_LINEAR = 2.0;   // linear light a pixel must exceed to bloom — above any sunlit white, below any emissive
    var _hdr = false, _toneMapPass = null, _directRT = null;
    function _hdrEnc(lin) { return lin <= 0.0031308 ? lin * 12.92 : 1.055 * Math.pow(lin, 1 / 2.4) - 0.055; }
    function _bloomThrFor(ldrThr, base) { return _hdr ? _hdrEnc(BLOOM_HDR_LINEAR * Math.min(1, ldrThr / (base || ldrThr || 1))) : ldrThr; }
    function isHdrBloom() { return _hdr; }   // THE POST PASS 7.2 (2026-09-21): the building's bloom crosses only on emissive surfaces (a look's bloomThr / bloomRadius override)
    try {
        // _v4 key (2026-10-02): the default changed to OFF, so stale saved values are ignored (_v2: 1.0 → 0.35; _v3: 0.35 → 0.3)
        var _bloomSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_bloomStrength_v4') : null;
        if (_bloomSaved !== null) {
            var _bv = parseFloat(_bloomSaved);
            if (!isNaN(_bv)) BLOOM_USER_STRENGTH = Math.max(0, Math.min(BLOOM_MAX_STRENGTH, _bv));
        }
    } catch (e) {}

    // User brightness — a multiplier on the day/night tone-mapping exposure.
    // Daytime ambient pushes the map surfaces and the spawn zones bright enough
    // to bloom hard, so this lets the player dial the overall brightness down.
    var _exposureUser = 1.0;
    var EXPOSURE_FACTORY = 1.0;
    var EXPOSURE_MIN = 0.55, EXPOSURE_MAX = 1.25;
    /* THE ONE BRIGHTNESS (2026-10-24, was THE TWO BRIGHTNESSES 2026-09-20): ONE Brightness value for every place — the
       battle, the building, the explorable areas and a fight in the room (the user: "the exploration and battle areas are
       supposed to be the same environment ... the whole thing is just confusing"). localStorage ew_exposure; the old
       per-building key ew_exposure_hq is no longer read. setExposureContext('hq' | 'battle') still says where the frame is,
       but only for the building's auto-exposure gain (_ae) — the player's value is the same in both. _expLk() is the ONE
       read every toneMappingExposure write goes through. */
    var EXPOSURE_KEY = 'ew_exposure';
    var EXPOSURE_EASE_K = 2.6;
    var _expCtx = 'battle';
    try {
        var _expSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem(EXPOSURE_KEY) : null;
        if (_expSaved !== null) {
            var _ev = parseFloat(_expSaved);
            if (!isNaN(_ev)) _exposureUser = Math.max(EXPOSURE_MIN, Math.min(EXPOSURE_MAX, _ev));
        }
    } catch (e) {}
    var _expEased = _exposureUser, _expEaseAt = 0;
    function _expLk() {
        if (_expEased !== _exposureUser) {
            var now = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
            var dt = _expEaseAt ? Math.min(0.1, Math.max(0, (now - _expEaseAt) / 1000)) : 0.016;
            _expEaseAt = now;
            _expEased += (_exposureUser - _expEased) * Math.min(1, dt * EXPOSURE_EASE_K);
            if (Math.abs(_expEased - _exposureUser) < 0.002) _expEased = _exposureUser;
        } else _expEaseAt = 0;
        return _lkNum('exposure', _expEased) * ((_expCtx === 'hq') ? _ae.gain : 1);   // THE AUTO EXPOSURE (7.4): the building's adaptive gain
    }
    /* THE BRIGHTNESS (2026-10-18): with Post FX on the frame draws into the composer's target, and three tone-maps (exposure
       included) only a draw into the canvas — so toneMappingExposure, and with it the Brightness slider, changed nothing on
       screen (measured: the walk's frame luminance stayed 0.262 → 0.264 for 1.0 → 1.25). The slider rides the cinematic
       pass as a plain gain instead: this place's value, eased, the look's if the player never moved it — 1.0 = the frame as
       it always was. The day / night preset and the building's auto-exposure gain are NOT in it (they never reached the
       screen either; switching them on would re-light every map). Without Post FX the materials tone-map with the exposure. */
    /* THE AUTO EXPOSURE ON SCREEN (2026-10-20): the building's adaptive gain rides the same plain gain (it only ever multiplied the
       toneMappingExposure, which never reaches the screen with Post FX on). The measurement reads the frame BEFORE this gain
       (the frame pass's input), so the loop is open: the gain is the room's own (AE_TARGET / luminance)^0.55, clamped. */
    function _brightGain() { _expLk(); return Math.max(0.3, Math.min(2, _lkNum('exposure', _expEased) * ((_expCtx === 'hq') ? _ae.gain : 1))); }
    function setExposureContext(ctx) { _expCtx = (ctx === 'hq') ? 'hq' : 'battle'; }   // THE ONE BRIGHTNESS: the value stays; only the auto-exposure follows
    function getExposureContext() { return _expCtx; }
    /* ══ THE POST PASS 7.4 — THE AUTO EXPOSURE (PREMIUM_POLISH_PLAN, 2026-09-21) ══
       The eye ADAPTS in the building: every AE_INTERVAL_MS the composer's read buffer (the frame before the retro pass) is
       downsampled to 16 × 16 by one tiny shader draw, read back (1 KB), and its centre-weighted luminance drives a gain of
       ±½ stop (AE_MIN … AE_MAX) round the room's setting, eased over ~1.2 s — out of the tunnel into the flight line blinds
       for a beat, then settles. The gain multiplies _expLk()'s value ONLY while the exposure context is the building's;
       the battle's authored day / night is untouched. Off: window.EW_NO_AUTO_EXPOSURE, localStorage ew_auto_exposure = 'off',
       EW_PERF_LOW (no composer). The measurement is of the TONE-MAPPED frame, so the loop is a negative feedback that
       converges (a brighter gain reads brighter and asks for less). */
    var AE_ON = true;
    try { if (typeof localStorage !== 'undefined' && localStorage.getItem('ew_auto_exposure') === 'off') AE_ON = false; } catch (e) {}
    var AE_INTERVAL_MS = 220, AE_TARGET = 0.42, AE_MIN = 0.78, AE_MAX = 1.32, AE_EASE = 0.9;
    var _ae = { gain: 1, target: 1, last: 0, tick: 0, rt: null, scene: null, cam: null, mat: null, buf: null, lum: 0, busy: 0 };
    function _aeEnabled() { return AE_ON && _expCtx === 'hq' && !(typeof window !== 'undefined' && (window.EW_NO_AUTO_EXPOSURE || window.EW_PERF_LOW)) && _polishGet('autoExposure', true) !== false; }
    function _aeMeasure(now) {
        if (!(_aeEnabled() || _rayLive) || !_composer || !_renderer) return;   // (THE LIGHT RAYS read the same measurement: _raysAim)
        if (now - _ae.last < AE_INTERVAL_MS) return; _ae.last = now;
        if (_ng) { _ngAeMeasure(); return; }   // WEBGPU_PLAN W3: the node renderer reads back asynchronously
        var src = _pp ? (_pp.lastIn && _pp.lastIn.texture) : (_composer.readBuffer && _composer.readBuffer.texture); if (!src) return;
        if (!_ae.rt) {
            _ae.rt = new THREE.WebGLRenderTarget(16, 16, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false });
            _ae.scene = new THREE.Scene(); _ae.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
            _ae.mat = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } },
                vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
                fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) c += texture2D(tDiffuse, vUv + (vec2(float(i), float(j)) - 1.5) * 0.0125).rgb; gl_FragColor = vec4(c / 16.0, 1.0); }',
                depthTest: false, depthWrite: false });
            _ae.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), _ae.mat));
            _ae.buf = new Uint8Array(16 * 16 * 4);
        }
        /* THE NO-STALL READ (2026-10-24, the smooth pass): readRenderTargetPixels made the CPU wait for the GPU to finish the
           whole frame, ~4 times a second in the walk (and on any map with Light Rays on), a hitch each time. WebGL 2 reads it
           into a pixel buffer and picks it up once the GPU is done (readRenderTargetPixelsAsync), as the node renderer always
           has: the gain follows one read later, which the ease never notices. WebGL 1 keeps the blocking read. */
        if (_ae.busy && now - _ae.busy < 2000) return;   // a read still on its way (a lost one is dropped after 2 s)
        var asyncRead = !!(_renderer.readRenderTargetPixelsAsync && _renderer.capabilities && _renderer.capabilities.isWebGL2);
        _ae.mat.uniforms.tDiffuse.value = src;
        var prevRT = _renderer.getRenderTarget(), prevAuto = _renderer.autoClear;
        try {
            _renderer.setRenderTarget(_ae.rt); _renderer.autoClear = true; _renderer.render(_ae.scene, _ae.cam);
            if (asyncRead) {
                var tok = _ae.busy = now || 1;
                _renderer.readRenderTargetPixelsAsync(_ae.rt, 0, 0, 16, 16, _ae.buf).then(function () { if (_ae.busy === tok) { _ae.busy = 0; _aeRead(); } }, function () { if (_ae.busy === tok) _ae.busy = 0; });
            } else _renderer.readRenderTargetPixels(_ae.rt, 0, 0, 16, 16, _ae.buf);
        } catch (e) { _ae.busy = 0; AE_ON = false; return; }
        finally { _renderer.setRenderTarget(prevRT); _renderer.autoClear = prevAuto; }
        if (!asyncRead) _aeRead();
    }
    function _aeRead() {
        var sum = 0, wsum = 0, b = _ae.buf;
        for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
            var i = (y * 16 + x) * 4, lum = (0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2]) / 255;
            var w = 1 - 0.6 * Math.hypot(x / 15 - 0.5, y / 15 - 0.5) / 0.707;
            sum += lum * w; wsum += w;
        }
        _ae.lum = wsum ? sum / wsum : AE_TARGET;
        _ae.target = Math.max(AE_MIN, Math.min(AE_MAX, Math.pow(AE_TARGET / Math.max(0.03, _ae.lum), 0.55)));
    }
    function _aeTick(now) {
        var dt = _ae.tick ? Math.min(0.1, Math.max(0, (now - _ae.tick) / 1000)) : 0.016; _ae.tick = now;
        var want = _aeEnabled() ? _ae.target : 1;
        _ae.gain += (want - _ae.gain) * Math.min(1, dt * (_aeEnabled() ? AE_EASE : 3));
        if (Math.abs(_ae.gain - want) < 0.001) _ae.gain = want;
    }
    function getAutoExposure() { return { on: _aeEnabled(), gain: _ae.gain, target: _ae.target, lum: _ae.lum }; }
    function setAutoExposure(on) { AE_ON = !!on; try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_auto_exposure', on ? 'on' : 'off'); } catch (e) {} }

    // ── HD-2D upgrade state (filmic tone / shadows / tilt-shift DoF) ────
    // Filmic tone mapping (ACESFilmic) — richer contrast + highlight rolloff.
    // ACES darkens midtones vs the old Linear pipe, so when it's on the
    // day/night exposure is multiplied by FILMIC_EXPOSURE_COMP to match the
    // scene's authored brightness. Toggling requires a material recompile
    // (tone mapping is baked into every program), handled in setFilmicTone.
    /* THE ROOM SETTINGS (2026-10-20, mondo: "can we not just make those settings work"): with Post FX on, the frame is drawn into
       the chain's target, where three never tone-maps — so ACES never reached the screen and the box did nothing. The frame pass
       now draws the curve itself (_CinematicShader ewFilmic, uFilmic). The default is the picture every player already sees:
       OFF where the chain runs (it never showed there), ON in low performance mode (no chain: the materials tone-map, as they
       always did there). A saved choice wins. */
    var _filmic = !!(typeof window !== 'undefined' && window.EW_PERF_LOW);
    var FILMIC_EXPOSURE_COMP = 1.22;
    try {
        var _fmSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_filmicTone') : null;
        if (_fmSaved !== null) _filmic = (_fmSaved === '1' || _fmSaved === 'true');
    } catch (e) {}

    // Real-time sun shadows. Quality picks the shadow-map resolution; 'off'
    // disables the depth pass entirely. The ortho shadow frustum is fitted to
    // the board by setShadowFrame (called from ThreeRenderer.rebuildTerrain).
    var _shadowQuality = 'high';               // 'off' | 'low' | 'high'
    var SHADOW_MAP_SIZE = { low: 1024, high: 2048 };
    try {
        var _shSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_shadows') : null;
        if (_shSaved === 'off' || _shSaved === 'low' || _shSaved === 'high') _shadowQuality = _shSaved;
        // Low performance mode (mobile OOM guard): no depth pass / no 2048²
        // shadow map until the player explicitly picks a shadow quality.
        else if (typeof window !== 'undefined' && window.EW_PERF_LOW) _shadowQuality = 'off';
    } catch (e) {}
    var _shadowFrame = null;                   // { cx, cz, radius } board fit, world px

    // Tilt-shift depth of field (the HD-2D diorama look): a horizontal band of
    // the screen around the camera's focal point stays sharp, everything
    // nearer/farther melts into a miniature-photography blur. Strength 0 = off.
    var _dofStrength = 0.65;                   // 0..1 (slider), 0 disables
    var DOF_FACTORY = 0.65;
    var DOF_MAX_BLUR_PX = 5.0;                 // tap spread at strength 1 (per pass)
    var DOF_BAND = 0.13;                       // half-height of the fully-sharp band (uv)
    var DOF_FEATHER = 0.30;                    // uv distance over which blur ramps to full
    try {
        var _dofSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_dofStrength') : null;
        if (_dofSaved !== null) {
            var _dv = parseFloat(_dofSaved);
            if (!isNaN(_dv)) _dofStrength = Math.max(0, Math.min(1, _dv));
        // Low performance mode: two fewer full-screen gaussian passes per frame.
        } else if (typeof window !== 'undefined' && window.EW_PERF_LOW) {
            _dofStrength = 0;
        }
    } catch (e) {}
    var _dofPassH = null, _dofPassV = null;
    var _dofFocusCur = 0.5;                    // smoothed focus line (screen v, 0=bottom)

    // FXAA — persisted (ew_fxaa) so the pause-menu toggle survives reloads;
    // low performance mode defaults it off (one fewer full-screen pass).
    var _fxaaWanted = true;
    try {
        var _fxSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_fxaa') : null;
        if (_fxSaved !== null) _fxaaWanted = (_fxSaved === '1' || _fxSaved === 'true');
        else if (typeof window !== 'undefined' && window.EW_PERF_LOW) _fxaaWanted = false;
    } catch (e) {}

    /* THE POST PASS 7.5 — SMAA (PREMIUM_POLISH_PLAN, 2026-09-21): three r128's SMAAPass (index.html loads SMAAShader + SMAAPass
       beside FXAA) — the sprite edges and the rails shimmer under FXAA. ONE mode, localStorage ew_aa = 'off' | 'fxaa' | 'smaa'
       (the old ew_fxaa flag still reads as 'fxaa' / 'off' for a saved profile); the phone defaults off, a desktop to SMAA when
       the pass is loaded, else FXAA. setAA(mode) / getAA(); setFXAA(on) keeps working as 'fxaa' / 'off'. */
    var _smaaPass = null, _aaMode = null;
    function _aaResolve() {
        if (_aaMode) return _aaMode;
        var m = null;
        try { m = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_aa') : null; } catch (e) {}
        if (m !== 'off' && m !== 'fxaa' && m !== 'smaa') m = _fxaaWanted ? ((typeof THREE !== 'undefined' && THREE.SMAAPass && !(typeof window !== 'undefined' && window.EW_PERF_LOW)) ? 'smaa' : 'fxaa') : 'off';
        if (m === 'smaa' && !(typeof THREE !== 'undefined' && THREE.SMAAPass)) m = 'fxaa';
        _aaMode = m; return m;
    }
    function _aaApply() {
        var m = _aaResolve();
        if (_fxaaPass) _fxaaPass.enabled = (m === 'fxaa');
        if (_smaaPass) _smaaPass.enabled = (m === 'smaa');
    }
    function setAA(mode) {
        mode = (mode === 'smaa' || mode === 'fxaa') ? mode : 'off';
        if (mode === 'smaa' && !(typeof THREE !== 'undefined' && THREE.SMAAPass)) mode = 'fxaa';
        _aaMode = mode; _fxaaWanted = (mode !== 'off');
        try { if (typeof localStorage !== 'undefined') { localStorage.setItem('ew_aa', mode); localStorage.setItem('ew_fxaa', _fxaaWanted ? '1' : '0'); } } catch (e) {}
        _aaApply();
    }
    function getAA() { return _aaResolve(); }
    /* THE POST PASS 7.3 — THE LENS: a look's `lens: { chroma }` (px at the frame's edge) rides the cinematic pass's radial
       aberration under the spell grades — a plain cinematic frame used to carry none; the player's own CRT chroma is separate */
    function _lkLensChroma() { return (_look && _look.lens && typeof _look.lens.chroma === 'number') ? Math.max(0, Math.min(12, _look.lens.chroma)) : 0; }

    var _cinematicPass = null;

    // ── Impact flash (bloom pulse) ───────────────────────────────────────
    // Big hits kick the bloom strength up for a beat and let it decay — the
    // cheap "the screen radiates" moment (the bloom pass already runs, so a
    // pulse costs nothing). Scaled by the pause-menu Impact Flash slider;
    // 0 disables pulses entirely. Fired by the VFX layer via bloomPulse().
    var _impactFx = 1.0;                       // 0..1.5 slider
    var IMPACT_FX_MAX = 1.5;
    try {
        var _ifxSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_impactFx') : null;
        if (_ifxSaved !== null) {
            var _ifv = parseFloat(_ifxSaved);
            if (!isNaN(_ifv)) _impactFx = Math.max(0, Math.min(IMPACT_FX_MAX, _ifv));
        }
    } catch (e) {}
    var _bloomPulseAmt = 0;                    // current pulse peak (bloom strength units)
    var _bloomPulseT0 = 0;                     // pulse start (ms)
    var _bloomPulseMs = 300;                   // pulse decay time

    function bloomPulse(amount, ms) {
        if (_impactFx <= 0) return;
        var a = parseFloat(amount);
        if (isNaN(a) || a <= 0) return;
        a = Math.min(2.0, a) * _impactFx;
        var now = performance.now();
        // Overlapping pulses: keep whichever peak is currently stronger so
        // multi-hit spam can't stack bloom to white-out.
        var live = _bloomPulseCurrent(now);
        if (a > live) {
            _bloomPulseAmt = a;
            _bloomPulseT0 = now;
            _bloomPulseMs = Math.max(80, Math.min(1200, ms || 300));
        }
    }
    function _bloomPulseCurrent(now) {
        if (_bloomPulseAmt <= 0) return 0;
        var t = (now - _bloomPulseT0) / _bloomPulseMs;
        if (t >= 1) { _bloomPulseAmt = 0; return 0; }
        var f = 1 - t;
        return _bloomPulseAmt * f * f;         // ease-out decay
    }
    // ── DRAMATIC DIM ─────────────────────────────────────────────────────
    // "The world drops away for the big spell." A TIMED BEAT (never a
    // setting) that ramps the existing night grade — colour drain, cool
    // tint, crushed blacks, closing vignette — and pulls tone-mapping
    // exposure down underneath it. The additive spell VFX and the bloom
    // pass are untouched, so the effect is that the battlefield goes dark
    // and the SPELL becomes the only light source in the frame. That's the
    // Persona / SMT "everything else stops existing" read.
    //
    // Reuses uNightGrade rather than adding a pass: zero extra GPU cost,
    // and it composes correctly with an actual night (max of the two).
    // Scaled by the user's Impact FX slider like bloomPulse, so players who
    // turned the juice down don't get flash-banged.
    //
    //   ThreePost.dramaDim(0.7, 900)                 → ramp, hold 900ms, release
    //   ThreePost.dramaDim(0.7, 900, {riseMs, fallMs})
    //   ThreePost.dramaClear()                       → drop it instantly
    var _drama = { peak: 0, t0: 0, riseMs: 180, holdMs: 0, fallMs: 460 };

    function dramaDim(amount, holdMs, opts) {
        if (_impactFx <= 0) return;
        var a = parseFloat(amount);
        if (isNaN(a) || a <= 0) return;
        a = Math.min(0.45, a) * Math.min(1, _impactFx);   // THE CLEAR BODIES: a dim, never a blackout
        var now = performance.now();
        // Overlapping beats: a smaller dim never cuts a bigger one short.
        if (a < _dramaCurrent(now)) return;
        opts = opts || {};
        _drama.peak = a;
        _drama.t0 = now;
        _drama.riseMs = Math.max(40, opts.riseMs || 180);
        _drama.holdMs = Math.max(0, holdMs || 400);
        _drama.fallMs = Math.max(90, opts.fallMs || 460);
    }
    function _dramaCurrent(now) {
        if (_drama.peak <= 0) return 0;
        var t = now - _drama.t0;
        if (t < 0) return 0;
        if (t < _drama.riseMs) return _drama.peak * (t / _drama.riseMs);
        t -= _drama.riseMs;
        if (t < _drama.holdMs) return _drama.peak;
        t -= _drama.holdMs;
        if (t < _drama.fallMs) {
            var f = 1 - t / _drama.fallMs;
            return _drama.peak * f * f;            // ease-out release
        }
        _drama.peak = 0;
        return 0;
    }
    function dramaClear() { _drama.peak = 0; }
    function getDramaDim() { return _dramaCurrent(performance.now()); }

    // ── SPELL GRADE ──────────────────────────────────────────────────────
    // "The world drops away for the big spell" — the SHADER half. dramaDim
    // above darkens the whole frame uniformly; this is the version that
    // keeps the CASTER and the TARGET standing in pools of light while the
    // map, the props and the backdrop fall into the dark, and that can push
    // the whole frame through a psychedelic grade on the way.
    //
    // Five knobs, all riding ONE timed envelope (rise → hold → fall), all
    // driven through the existing cinematic pass (no extra fullscreen pass,
    // so a beat costs nothing when it isn't running):
    //
    //   dim      how dark the world goes OUTSIDE the pools of light. Hot
    //            pixels (additive spell VFX, bloom) are exempted by
    //            luminance, so the spell itself stays the light source.
    //   focus    WORLD-space points (the caster tile, the target tile) that
    //            get the pools. Re-projected every frame, so the pools track
    //            through camera pans/orbits for free.
    //   trip     hue-cycling + saturation blowout — the Bad Trip grade, now
    //            a real shader instead of a CSS filter on the canvas.
    //   chroma   radial chromatic aberration in px (RGB pulls apart toward
    //            the corners). Independent of the CRT filter's own chroma,
    //            so it reads with the CRT toggle off.
    //   warp     UV wobble — the frame breathes/melts.
    //   tint     per-archetype colour push (fire runs hot, ice runs cold,
    //            unholy runs violet) so spells stop grading identically.
    //
    // Scaled by the pause-menu Impact FX slider like bloomPulse/dramaDim,
    // and killable outright with window.EW_DISABLE_SPELL_GRADE = true.
    //
    //   ThreePost.spellGrade({ dim: 0.8, trip: 0.7, chroma: 4, warp: 0.004,
    //                          focus: [{x,y,z,r}], holdMs: 700 })
    //   ThreePost.spellGradeFocus([{x,y,z,r}, …])   → move the pools
    //   ThreePost.spellGradeKick(6, 220)            → aberration snap
    //   ThreePost.spellGradeClear()
    //
    // The pause-menu "Spell Cinematics" toggle persists as the INVERSE of
    // the kill-switch, so the default — no saved key — is ON.
    try {
        var _sgSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_spellGrade') : null;
        if (_sgSaved === '0' && typeof window !== 'undefined') window.EW_DISABLE_SPELL_GRADE = true;
    } catch (e) {}

    var _grade = {
        live: false,
        t0: 0, riseMs: 200, holdMs: 400, fallMs: 520,
        dim: 0, spotSoft: 0.75, spotLift: 0.9,
        trip: 0, hueRate: 0, warp: 0, chroma: 0,
        tint: [1, 1, 1], tintAmt: 0,
        focus: [],
        hue: 0, lastT: 0
    };
    var _gradeKick = { amt: 0, t0: 0, ms: 220 };
    var _gv1 = null, _gv2 = null;                  // projection scratch

    function _gradeIntensity(g) {
        return Math.max(g.dim, g.trip, g.chroma / 8, g.tintAmt * 0.6, g.warp * 60);
    }
    function _gradeCurrent(now) {
        if (!_grade.live) return 0;
        var t = now - _grade.t0;
        if (t < 0) return 0;
        if (t < _grade.riseMs) return t / _grade.riseMs;
        t -= _grade.riseMs;
        if (t < _grade.holdMs) return 1;
        t -= _grade.holdMs;
        if (t < _grade.fallMs) {
            var f = 1 - t / _grade.fallMs;
            return f * f;                          // ease-out release
        }
        _grade.live = false;
        _grade.focus.length = 0;
        return 0;
    }

    var _GRADE_DIM_MAX = 0.4;
    function spellGrade(opts) {
        if (!opts) return;
        if (typeof window !== 'undefined' && window.EW_DISABLE_SPELL_GRADE) return;
        if (_impactFx <= 0) return;
        var scale = Math.min(1, _impactFx);
        var next = {
            /* THE CLEAR BODIES (FX-WASH 2026-10-26, mondo: full-screen layers never hide the caster, the target, the hit or
               the number): the world dims, it never blacks out — two pools can't hold an AoE's third target */
            dim:      Math.max(0, Math.min(_GRADE_DIM_MAX, (opts.dim || 0))) * scale,
            trip:     Math.max(0, Math.min(1, (opts.trip || 0))) * scale,
            chroma:   Math.max(0, Math.min(24, (opts.chroma || 0))) * scale,
            warp:     Math.max(0, Math.min(0.05, (opts.warp || 0))) * scale,
            tintAmt:  Math.max(0, Math.min(1, (opts.tintAmt || 0))) * scale,
            hueRate:  opts.hueRate || 0
        };
        var now = performance.now();
        // A weaker beat never cuts a stronger one short (same rule as
        // dramaDim) — spell chains and multi-hits would otherwise strobe.
        var liveK = _gradeCurrent(now);
        if (liveK > 0 && _gradeIntensity(next) < _gradeIntensity(_grade) * liveK) {
            if (opts.focus) spellGradeFocus(opts.focus);
            return;
        }
        _grade.live = true;
        _grade.t0 = now;
        _grade.lastT = now;
        _grade.riseMs = Math.max(40, opts.riseMs || 200);
        _grade.holdMs = Math.max(0, opts.holdMs != null ? opts.holdMs : 400);
        _grade.fallMs = Math.max(90, opts.fallMs || 520);
        _grade.dim = next.dim;
        _grade.trip = next.trip;
        _grade.chroma = next.chroma;
        _grade.warp = next.warp;
        _grade.tintAmt = next.tintAmt;
        _grade.hueRate = next.hueRate;
        _grade.spotSoft = opts.spotSoft != null ? Math.max(0.05, opts.spotSoft) : 0.75;
        _grade.spotLift = opts.spotLift != null ? Math.max(0, Math.min(1, opts.spotLift)) : 0.9;
        if (opts.tint) {
            _grade.tint[0] = opts.tint[0]; _grade.tint[1] = opts.tint[1]; _grade.tint[2] = opts.tint[2];
        } else {
            _grade.tint[0] = _grade.tint[1] = _grade.tint[2] = 1;
        }
        if (!opts.keepHue) _grade.hue = 0;
        spellGradeFocus(opts.focus || []);
    }

    // Move / replace the pools of light. Points are WORLD-space with an
    // optional world-unit radius `r` (defaults to ~1.5 tiles' worth).
    function spellGradeFocus(points) {
        _grade.focus.length = 0;
        if (!points || !points.length) return;
        for (var i = 0; i < points.length && i < 2; i++) {
            var p = points[i];
            if (!p || p.x == null) continue;
            _grade.focus.push({ x: p.x, y: p.y || 0, z: p.z || 0, r: p.r > 0 ? p.r : 190 });
        }
    }

    // Short additive aberration snap — the frame the hit registers. Rides on
    // top of whatever grade is live (or on nothing at all).
    function spellGradeKick(px, ms) {
        if (typeof window !== 'undefined' && window.EW_DISABLE_SPELL_GRADE) return;
        if (_impactFx <= 0) return;
        var a = Math.max(0, Math.min(24, parseFloat(px) || 0)) * Math.min(1, _impactFx);
        if (a <= 0) return;
        var now = performance.now();
        if (a > _gradeKickCurrent(now)) {
            _gradeKick.amt = a;
            _gradeKick.t0 = now;
            _gradeKick.ms = Math.max(60, Math.min(900, ms || 220));
        }
    }
    function _gradeKickCurrent(now) {
        if (_gradeKick.amt <= 0) return 0;
        var t = (now - _gradeKick.t0) / _gradeKick.ms;
        if (t >= 1) { _gradeKick.amt = 0; return 0; }
        var f = 1 - t;
        return _gradeKick.amt * f * f;
    }

    function spellGradeClear() {
        _grade.live = false;
        _grade.focus.length = 0;
        _gradeKick.amt = 0;
    }
    /* ── THE SCREEN GRADE (2026-10-07, mondo: "frame rate and frozen screen issues for spells that change the whole screen") ──
       The spell cinematics' full-screen grades were CSS: a `backdrop-filter` element over the canvas (battle.js cineGrade:
       sepia / desat / invert / hue / terminal), tinted layers with `mix-blend-mode` (multiply / screen / overlay / the trip's
       colour-dodge wash) and `filter` written onto the canvas itself every frame (the flashback, the trip, the freeze-frame
       tell). Over a WebGL / WebGPU canvas Firefox cannot hand the canvas to the compositor as it is: every frame it reads the
       whole canvas back into an offscreen surface, filters or blends it there and composites again, at DPR 2 a full 5 MP
       round trip a frame, and a canvas filter that changes every frame re-builds the layer each time. Here the same maths
       runs inside the cinematic pass (uCssA / uCssB / uCssT1 / uCssT2 / uCssM), which already draws the frame: no extra pass.
         ThreePost.screenGrade({ gray, sepia, invert, hue (deg), sat, con, bri, t1: [r, g, b, a, mode], t2 }, { instant })
         ThreePost.screenGradeClear({ instant })     ThreePost.screenGradeFreeze(ms)    ThreePost.canScreenGrade()
       mode: 'normal' | 'multiply' | 'screen' | 'overlay'. A grade fades in / out over 180 ms (the CSS one's opacity
       transition); `instant` sets it outright (a caller that animates it every frame). */
    var _SG_MODES = { normal: 0, multiply: 1, screen: 2, overlay: 3 };
    var _sg = { want: 0, k: 0, lastT: 0, fadeMs: 180, p: null, frozeUntil: 0 };
    function _sgNorm(p) {
        p = p || {};
        var t = function (v) {
            if (!v || !(v[3] > 0)) return [0, 0, 0, 0, 0];
            var m = typeof v[4] === 'number' ? v[4] : (_SG_MODES[v[4]] || 0);
            return [+v[0] || 0, +v[1] || 0, +v[2] || 0, Math.max(0, Math.min(1, +v[3])), m];
        };
        var n = function (v, d) { v = parseFloat(v); return isNaN(v) ? d : v; };
        return { gray: Math.max(0, Math.min(1, n(p.gray, 0))), sepia: Math.max(0, Math.min(1, n(p.sepia, 0))),
                 invert: Math.max(0, Math.min(1, n(p.invert, 0))), hue: n(p.hue, 0) * Math.PI / 180,
                 sat: Math.max(0, n(p.sat, 1)), con: Math.max(0, n(p.con, 1)), bri: Math.max(0, n(p.bri, 1)),
                 t1: t(p.t1), t2: t(p.t2) };
    }
    function canScreenGrade() { return !!(_ready && _composer && _cinematicPass && _cinematicPass.material && _cinematicPass.material.uniforms.uCssB); }
    function screenGrade(p, opts) {
        if (!canScreenGrade()) return false;
        _sg.p = _sgNorm(p);
        _sg.want = 1;
        if (opts && opts.instant) _sg.k = 1;
        _sg.lastT = performance.now();
        return true;
    }
    function screenGradeClear(opts) {
        _sg.want = 0;
        if (opts && opts.instant) _sg.k = 0;
    }
    function screenGradeFreeze(ms) {
        if (!canScreenGrade()) return false;
        _sg.frozeUntil = performance.now() + Math.max(0, +ms || 0);
        return true;
    }
    /* the frame's screen-grade uniforms (k = the eased amount); true while it draws anything */
    function _sgTick(u, now) {
        var dt = Math.max(0, Math.min(100, now - (_sg.lastT || now)));
        _sg.lastT = now;
        var step = dt / _sg.fadeMs;
        _sg.k = _sg.want ? Math.min(1, _sg.k + step) : Math.max(0, _sg.k - step);
        var fz = now < _sg.frozeUntil;   // the freeze-frame tell: a hair of extra contrast while the clock is stopped
        var p = _sg.p, k = p ? _sg.k : 0;
        if (k <= 0.001 && !fz) {
            if (u.uCssB.value.w !== 0) u.uCssB.value.w = 0;
            if (!_sg.want) _sg.p = null;
            return false;
        }
        if (k <= 0.001) { p = _sgNorm(null); k = 1; }   // only the freeze tell: the bare chain at full amount
        u.uCssA.value.set(p.gray, p.sepia, p.invert, p.hue);
        u.uCssB.value.set(p.sat * (fz ? 1.06 : 1), p.con * (fz ? 1.12 : 1), p.bri, k);
        u.uCssT1.value.set(p.t1[0], p.t1[1], p.t1[2], p.t1[3]);
        u.uCssT2.value.set(p.t2[0], p.t2[1], p.t2[2], p.t2[3]);
        u.uCssM.value.set(p.t1[4], p.t2[4]);
        return true;
    }
    /* ── THE BLOOM SWELL (2026-10-07) — the Entropy Strike's charge glow. It used to tween the PLAYER's bloom setting
       (setBloomStrength, a localStorage write every frame) from its value up to the max and back: with bloom off (the
       default since PR #51) that switched the bloom effect ON for the strike and OFF after it, and each switch rebuilds the
       post chain (pmndrs: a new pass A, its shader compiled; the node chain: a new pipeline with its own BloomNode) in the
       middle of the cast. A swell rides on top of the player's bloom like bloomPulse: it never turns the effect on, never
       touches the saved setting. */
    var _swell = { amt: 0, t0: 0, inMs: 0, holdMs: 0, outMs: 0 };
    function bloomSwell(amount, inMs, holdMs, outMs) {
        var a = parseFloat(amount);
        if (isNaN(a) || a <= 0) return;
        _swell.amt = Math.min(BLOOM_MAX_STRENGTH, a); _swell.t0 = performance.now();
        _swell.inMs = Math.max(1, +inMs || 1); _swell.holdMs = Math.max(0, +holdMs || 0); _swell.outMs = Math.max(1, +outMs || 1);
    }
    function _swellCurrent(now) {
        if (_swell.amt <= 0) return 0;
        var t = now - _swell.t0, S = _swell;
        if (t < S.inMs) return S.amt * (t / S.inMs);
        t -= S.inMs;
        if (t < S.holdMs) return S.amt;
        t -= S.holdMs;
        if (t < S.outMs) return S.amt * (1 - t / S.outMs);
        S.amt = 0; return 0;
    }
    function isSpellGradeActive() {
        return _gradeCurrent(performance.now()) > 0.001 || _gradeKickCurrent(performance.now()) > 0.01;
    }

    // Project the world-space pools into screen UV + a screen radius measured
    // in units of SCREEN HEIGHT (so the mask stays circular at any aspect).
    function _writeSpotUniform(u, name, pt, cam, w, h) {
        var v = u[name].value;
        if (!pt || !cam) { v.set(0.5, 0.5, 0.0); return; }
        if (!_gv1) { _gv1 = new THREE.Vector3(); _gv2 = new THREE.Vector3(); }
        _gv1.set(pt.x, pt.y, pt.z);
        _gv1.project(cam);
        if (_gv1.z > 1) { v.set(0.5, 0.5, 0.0); return; }   // behind the camera
        // A second point pushed along the camera's RIGHT axis by the pool
        // radius — the screen-space gap between the two IS the radius.
        var m = cam.matrixWorld.elements;
        _gv2.set(pt.x + m[0] * pt.r, pt.y + m[1] * pt.r, pt.z + m[2] * pt.r);
        _gv2.project(cam);
        var aspect = (h > 0) ? (w / h) : 1.0;
        var r = Math.abs(_gv2.x - _gv1.x) * 0.5 * aspect;
        v.set(_gv1.x * 0.5 + 0.5, _gv1.y * 0.5 + 0.5, Math.max(0.02, Math.min(2.0, r)));
    }

    // ── THE IMPACT RIPPLE ───────────────────────────────────────────────
    // The one screen effect THE FEVER kept (SPELL_DIRECTOR_PLAN "THE FEVER,
    // cut down" #1): a heat-shimmer shockwave — a thin ring of refraction
    // that races out of the hit point and thins as it goes. It reads as
    // force, not as a style, and it plays on ULTIMATE hits only (the
    // caller, three-vfx-effects.js _crImpactRipple, decides). Scaled by the
    // Impact FX slider; EW_DISABLE_RIPPLE kills it. One ring at a time — a
    // new hit restarts it. pt = a WORLD point {x, y, z}.
    var _ripple = { live: false, t0: 0, ms: 700, amp: 0, pt: null, r1: 0.55 };
    var _rpV = null;
    function impactRipple(pt, o) {
        if (!pt || _impactFx <= 0) return;
        if (typeof window !== 'undefined' && window.EW_DISABLE_RIPPLE) return;
        o = o || {};
        _ripple.live = true; _ripple.t0 = performance.now();
        _ripple.ms = o.ms || 700;
        _ripple.amp = Math.min(0.05, (o.amp != null ? o.amp : 0.022)) * Math.min(1.2, _impactFx);
        _ripple.r1 = o.r1 || 0.55;
        _ripple.pt = { x: pt.x, y: pt.y, z: pt.z };
    }
    function _rippleTick(cam, nowMs) {
        if (!_cinematicPass) return 0;
        var u = _cinematicPass.material.uniforms['uRipple'].value;
        if (!_ripple.live || !cam) { if (u.w !== 0) u.w = 0; return 0; }
        var t = (nowMs - _ripple.t0) / _ripple.ms;
        if (t >= 1) { _ripple.live = false; u.w = 0; return 0; }
        if (!_rpV) _rpV = new THREE.Vector3();
        _rpV.set(_ripple.pt.x, _ripple.pt.y, _ripple.pt.z).project(cam);
        if (_rpV.z > 1) { u.w = 0; return 0; }
        var e = 1 - (1 - t) * (1 - t);
        u.set(_rpV.x * 0.5 + 0.5, _rpV.y * 0.5 + 0.5, 0.02 + _ripple.r1 * e, _ripple.amp * (1 - t) * (1 - t));
        return u.w;
    }

    function setImpactFx(v) {
        var s = parseFloat(v);
        if (isNaN(s)) return;
        _impactFx = Math.max(0, Math.min(IMPACT_FX_MAX, s));
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_impactFx', String(_impactFx)); } catch (e) {}
    }
    function getImpactFx() { return _impactFx; }
    function getImpactFxMax() { return IMPACT_FX_MAX; }

    // ── CRT / cinematic filter + vignette state ─────────────────────────
    // The cinematic pass hosts two INDEPENDENT effects: the CRT look (scanlines
    // + chromatic aberration + barrel curvature + flicker) and a separate corner
    // vignette. Each toggles on its own — the pass runs whenever EITHER is on —
    // and every knob below is a pause-menu slider, persisted as one JSON blob.
    // Vignette strength defaults low: the old build hard-wired a full-strength
    // vignette into the CRT filter, which read as far too heavy.
    /* Defaults = the calibrated "PS1 grade" (2026-07-26): CRT + vignette ON
       out of the box so new players land on the intended retro look instead
       of the washed-out clean render. Saved slider values still win. */
    var _cin = {
        crt:        true,    // scanlines + chroma + curvature + flicker
        vignette:   true,    // dark-corner vignette (independent of CRT)
        scanline:   0.075,   // scanline darkening (uScanlineAlpha) — 25% slider
        chroma:     0.9,     // chromatic-aberration shift in px (uChromaShift) — 30% slider
        curvature:  0.0,     // barrel distortion (uCurvature)
        vigAmount:  0.35,    // vignette strength (0 = none, 1 = full darkening)
        vigSize:    0.275,   // vignette radius (uVignetteSize) — 15% slider
        vigSoft:    0.55     // vignette edge softness (uVignetteSoft)
    };
    var _CIN_FACTORY = {}; for (var _ck in _cin) _CIN_FACTORY[_ck] = _cin[_ck];   // THE LOOK YIELDS (2026-09-17): the sheet's defaults, before the saved preference lands
    try {
        var _cinSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_cinematic') : null;
        if (_cinSaved) {
            var _cs = JSON.parse(_cinSaved);
            if (_cs && typeof _cs === 'object') {
                ['crt', 'vignette'].forEach(function (k) { if (typeof _cs[k] === 'boolean') _cin[k] = _cs[k]; });
                ['scanline', 'chroma', 'curvature', 'vigAmount', 'vigSize', 'vigSoft'].forEach(function (k) {
                    if (typeof _cs[k] === 'number' && !isNaN(_cs[k])) _cin[k] = _cs[k];
                });
            }
        }
    } catch (e) {}

    function _saveCinematic() {
        try {
            if (typeof localStorage !== 'undefined') localStorage.setItem('ew_cinematic', JSON.stringify(_cin));
        } catch (e) {}
    }
    /* the CRT / vignette settings the player has SET in the menu (even back to a factory value) — like _retroOwned: a scene
       look (and Map Looks off's clean picture) never overrides them */
    var _cinOwned = {};
    try {
        var _coSaved = (typeof localStorage !== 'undefined') ? JSON.parse(localStorage.getItem('ew_cin_owned') || 'null') : null;
        if (_coSaved && typeof _coSaved === 'object') for (var _cok in _coSaved) if (_coSaved[_cok] === true) _cinOwned[_cok] = true;
    } catch (e) {}
    function _ownCin(key) {
        _cinOwned[key] = true;
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_cin_owned', JSON.stringify(_cinOwned)); } catch (e) {}
    }

    // ── Tilt-shift blur shader (run twice: horizontal then vertical) ─────
    // Separable 9-tap gaussian whose radius scales with distance from a focus
    // line (uFocus, screen v). Inside ±uBand it's fully sharp; blur ramps in
    // over uFeather. This is what sells the HD-2D miniature-diorama look.
    var _TiltShiftShader = {
        uniforms: {
            'tDiffuse':   { value: null },
            'uResolution':{ value: new THREE.Vector2(1, 1) },
            'uDir':       { value: new THREE.Vector2(1, 0) },
            'uFocus':     { value: 0.5 },
            'uBand':      { value: DOF_BAND },
            'uFeather':   { value: DOF_FEATHER },
            'uAmount':    { value: 0.0 }
        },
        vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform sampler2D tDiffuse;',
            'uniform vec2 uResolution;',
            'uniform vec2 uDir;',
            'uniform float uFocus;',
            'uniform float uBand;',
            'uniform float uFeather;',
            'uniform float uAmount;',
            'varying vec2 vUv;',
            '',
            'void main() {',
            '  float d = abs(vUv.y - uFocus);',
            '  float f = clamp((d - uBand) / max(uFeather, 0.001), 0.0, 1.0);',
            '  f = f * f;                                // ease-in so the band edge is gentle',
            '  float r = uAmount * f;',
            '  if (r < 0.05) { gl_FragColor = texture2D(tDiffuse, vUv); return; }',
            '  vec2 step = (uDir / uResolution) * r;',
            '  vec4 c = texture2D(tDiffuse, vUv) * 0.2270;',
            '  c += (texture2D(tDiffuse, vUv + step * 1.0) + texture2D(tDiffuse, vUv - step * 1.0)) * 0.1946;',
            '  c += (texture2D(tDiffuse, vUv + step * 2.0) + texture2D(tDiffuse, vUv - step * 2.0)) * 0.1216;',
            '  c += (texture2D(tDiffuse, vUv + step * 3.0) + texture2D(tDiffuse, vUv - step * 3.0)) * 0.0541;',
            '  c += (texture2D(tDiffuse, vUv + step * 4.0) + texture2D(tDiffuse, vUv - step * 4.0)) * 0.0162;',
            '  gl_FragColor = c;',
            '}'
        ].join('\n')
    };

    var _CinematicShader = {
        uniforms: {
            'tDiffuse':       { value: null },
            'uResolution':    { value: new THREE.Vector2(1, 1) },
            'uTime':          { value: 0.0 },
            'uScanlineAlpha': { value: 0.07 },
            'uScanlineScale': { value: 2.0 },
            'uChromaShift':   { value: 0.8 },
            'uVignetteSize':  { value: 0.42 },
            'uVignetteSoft':  { value: 0.55 },
            'uVignetteAmount':{ value: 0.0 },
            'uCrtAmount':     { value: 0.0 },
            'uCurvature':     { value: 0.0 },
            'uNightGrade':    { value: 0.0 },
            'uGain':          { value: 1.0 },   // THE BRIGHTNESS (2026-10-18): the slider as a plain gain — see _brightGain
            // THE ROOM SETTINGS (2026-10-20): Filmic Tone as a grade, the Light Rays as screen-space shafts — see _frameFx
            'uFilmic':        { value: 0.0 },
            'uRays':          { value: 0.0 },
            'uRayPos':        { value: new THREE.Vector2(0.5, 1.5) },
            'uRayCol':        { value: new THREE.Vector3(1.0, 0.94, 0.82) },
            'uRayThr':        { value: new THREE.Vector2(0.3, 1.0) },   // x: the luminance a pixel must pass to throw a shaft (the frame's own), y: the shaft's gain
            'tRaySrc':        { value: null },   // THE RAY SOURCE (2026-10-24): the frame's light sources at 1/8 size (_RaySrcShader)
            'uRaySky':        { value: 0.0 },    // THE SKY'S RAYS (2026-11-14): 1 = only the sky throws rays (the slider's sun / moon rays), 0 = every light (a finisher beat)
            'uNightTint':     { value: new THREE.Vector3(0.68, 0.78, 1.08) },
            // ── spell grade (see spellGrade() above) ──
            'uSpotDim':       { value: 0.0 },
            'uSpotA':         { value: new THREE.Vector3(0.5, 0.5, 0.0) },
            'uSpotB':         { value: new THREE.Vector3(0.5, 0.5, 0.0) },
            'uSpotSoft':      { value: 0.75 },
            'uSpotLift':      { value: 0.9 },
            'uTrip':          { value: 0.0 },
            'uHue':           { value: 0.0 },
            'uWarp':          { value: 0.0 },
            'uChromaRadial':  { value: 0.0 },
            'uGradeTint':     { value: new THREE.Vector3(1.0, 1.0, 1.0) },
            'uGradeTintAmt':  { value: 0.0 },
            // THE POST PASS 6.4 (2026-09-21): a zoom blur toward uMotionCenter — the deck at speed, a long fall
            'uMotion':        { value: 0.0 },
            'uMotionCenter':  { value: new THREE.Vector2(0.5, 0.5) },
            // THE IMPACT RIPPLE (SPELL_DIRECTOR_PLAN "THE FEVER, cut down" #1, 2026-09-24): centre uv, radius (screen
            // heights), strength — a heat-shimmer ring racing out of an ultimate's hit
            'uRipple':        { value: new THREE.Vector4(0.5, 0.5, 0.0, 0.0) },
            // THE SCREEN GRADE (2026-10-07): the spell cinematics' full-screen colour grades (sepia / desat / invert / hue /
            // terminal / the tinted washes, the trip and the flashback) — they were CSS filters and blend modes over the canvas,
            // which Firefox re-composites every frame. A: grayscale, sepia, invert, hue (rad); B: saturate, contrast,
            // brightness, amount (0 = untouched); T1 / T2: a colour layer (rgb, opacity); M: their blend (0 normal,
            // 1 multiply, 2 screen, 3 overlay)
            'uCssA':          { value: new THREE.Vector4(0.0, 0.0, 0.0, 0.0) },
            'uCssB':          { value: new THREE.Vector4(1.0, 1.0, 1.0, 0.0) },
            'uCssT1':         { value: new THREE.Vector4(0.0, 0.0, 0.0, 0.0) },
            'uCssT2':         { value: new THREE.Vector4(0.0, 0.0, 0.0, 0.0) },
            'uCssM':          { value: new THREE.Vector2(0.0, 0.0) }
        },
        vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform sampler2D tDiffuse;',
            'uniform vec2 uResolution;',
            'uniform float uTime;',
            'uniform float uScanlineAlpha;',
            'uniform float uScanlineScale;',
            'uniform float uChromaShift;',
            'uniform float uVignetteSize;',
            'uniform float uVignetteSoft;',
            'uniform float uVignetteAmount;',
            'uniform float uCrtAmount;',
            'uniform float uCurvature;',
            'uniform float uNightGrade;',
            'uniform float uGain;',
            'uniform float uFilmic;',
            'uniform float uRays;',
            'uniform vec2 uRayPos;',
            'uniform vec3 uRayCol;',
            'uniform vec2 uRayThr;',
            'uniform sampler2D tRaySrc;',
            'uniform vec3 uNightTint;',
            'uniform float uSpotDim;',
            'uniform vec3 uSpotA;',
            'uniform vec3 uSpotB;',
            'uniform float uSpotSoft;',
            'uniform float uSpotLift;',
            'uniform float uTrip;',
            'uniform float uHue;',
            'uniform float uWarp;',
            'uniform float uChromaRadial;',
            'uniform float uMotion;',
            'uniform vec2 uMotionCenter;',
            'uniform vec4 uRipple;',
            '// 6.4 MOTION BLUR: eight taps back along the ray from the blur centre; a zero amount is the plain fetch',
            'vec4 fetchC(vec2 p) {',
            '  if (uMotion < 0.001) return texture2D(tDiffuse, p);',
            '  vec2 d = (p - uMotionCenter) * uMotion * 0.14;',
            '  vec4 acc = vec4(0.0);',
            '  for (int i = 0; i < 8; i++) { acc += texture2D(tDiffuse, clamp(p - d * (float(i) / 7.0), vec2(0.001), vec2(0.999))); }',
            '  return acc * 0.125;',
            '}',
            'uniform vec3 uGradeTint;',
            'uniform float uGradeTintAmt;',
            'uniform vec4 uCssA;',
            'uniform vec4 uCssB;',
            'uniform vec4 uCssT1;',
            'uniform vec4 uCssT2;',
            'uniform vec2 uCssM;',
            'varying vec2 vUv;',
            '',
            '// THE SCREEN GRADE: a CSS-style colour layer (0 normal, 1 multiply, 2 screen, 3 overlay) over an sRGB-ish colour',
            'vec3 cssLayer(vec3 b, vec4 t, float m) {',
            '  if (t.a < 0.001) return b;',
            '  vec3 s = t.rgb;',
            '  vec3 o = s;',
            '  if (m > 2.5) o = mix(2.0 * b * s, 1.0 - 2.0 * (1.0 - b) * (1.0 - s), step(0.5, b));',
            '  else if (m > 1.5) o = 1.0 - (1.0 - b) * (1.0 - s);',
            '  else if (m > 0.5) o = b * s;',
            '  return mix(b, o, t.a);',
            '}',
            '',
            '// pool of light: 1 at the focus point, 0 past the feathered rim.',
            '// Distances are aspect-corrected so the pool stays round.',
            'float spotMask(vec2 uv, vec3 s, vec2 asp) {',
            '  if (s.z <= 0.0) return 0.0;',
            '  float d = length((uv - s.xy) * asp);',
            '  return 1.0 - smoothstep(s.z, s.z * (1.0 + uSpotSoft), d);',
            '}',
            '',
            '// hue rotation about the (1,1,1) grey axis (Rodrigues) — the',
            '// colour-cycling that makes a psychedelic beat read as a TRIP',
            '// rather than as a flat purple wash.',
            'vec3 hueRotate(vec3 c, float a) {',
            '  const vec3 k = vec3(0.57735027);',
            '  float ca = cos(a), sa = sin(a);',
            '  return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca);',
            '}',
            '',
            '// THE LIGHT RAYS: the frame\'s light sources (sky, windows, sunlit ground, lamps) smeared away from the key light — each',
            '// pixel gathers what lies between it and the light, fading with the distance. No geometry, so no box on the board.',
            '// The sources come from tRaySrc (THE RAY SOURCE, _RaySrcShader): the bright parts of the frame at 1/8 size, a star or a',
            '// glint too small to be a light left out.',
            'vec3 lightRays(vec2 p) {',
            '  vec2 d = uRayPos - p;',
            '  float len = length(d);',
            '  d *= min(len, 0.6) / max(len, 0.0001) / 24.0;',
            '  float j = fract(sin(dot(p * uResolution, vec2(12.9898, 78.233))) * 43758.5453);',
            '  vec3 acc = vec3(0.0);',
            '  float w = 1.0;',
            '  for (int i = 0; i < 24; i++) {',
            '    acc += texture2D(tRaySrc, clamp(p + d * (float(i) + j), vec2(0.001), vec2(0.999))).rgb * w;',
            '    w *= 0.93;',
            '  }',
            '  return acc * (uRayThr.y / 9.0);',
            '}',
            '',
            '// FILMIC TONE: the ACES curve on the frame (decoded, graded, re-encoded) — deeper shadows, brighter mids, soft highlights',
            'vec3 ewFilmic(vec3 c) {',
            '  vec3 v = pow(max(c, 0.0), vec3(2.2)) * (1.3 / 0.6);',
            '  v = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777)) * v;',
            '  v = (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);',
            '  v = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602)) * v;',
            '  return pow(clamp(v, 0.0, 1.0), vec3(1.0 / 2.2));',
            '}',
            '',
            'vec2 curveUV(vec2 uv) {',
            '  if (uCurvature < 0.001 || uCrtAmount < 0.001) return uv;',
            '  vec2 c = uv * 2.0 - 1.0;',
            '  c *= 1.0 + uCurvature * dot(c, c);',
            '  // Auto-overscan: the barrel bulge pushes the corners outward (the',
            '  // corner at |c|=(1,1) grows by 1 + 2*uCurvature), which would sample',
            '  // off-image and show as black borders. Scale back by that exact corner',
            '  // factor so the curved image always fills the whole screen edge-to-edge.',
            '  c /= 1.0 + 2.0 * uCurvature;',
            '  return c * 0.5 + 0.5;',
            '}',
            '',
            'void main() {',
            '  vec2 uv = curveUV(vUv);',
            '',
            '  // ── spell warp: the frame breathes/melts (two beat frequencies',
            '  // per axis so it never reads as a clean sine). ──',
            '  if (uWarp > 0.00001) {',
            '    float wt = uTime * 2.1;',
            '    uv += vec2(',
            '      sin(uv.y * 11.0 + wt) * 0.65 + sin(uv.y * 27.0 - wt * 1.7) * 0.35,',
            '      cos(uv.x * 13.0 - wt * 1.3) * 0.65 + cos(uv.x * 21.0 + wt * 2.2) * 0.35',
            '    ) * uWarp;',
            '    uv = clamp(uv, vec2(0.0005), vec2(0.9995));',
            '  }',
            '',
            '  // ── the impact ripple: a thin ring of refraction racing out of the hit ──',
            '  if (uRipple.w > 0.00001) {',
            '    vec2 rasp = vec2(uResolution.x / max(1.0, uResolution.y), 1.0);',
            '    vec2 rd = (uv - uRipple.xy) * rasp;',
            '    float rl = length(rd);',
            '    float rr = rl - uRipple.z;',
            '    float band = exp(-rr * rr * 1400.0) - 0.5 * exp(-(rr + 0.03) * (rr + 0.03) * 1400.0);',
            '    uv -= (rd / max(rl, 0.0001)) / rasp * band * uRipple.w;',
            '    uv = clamp(uv, vec2(0.0005), vec2(0.9995));',
            '  }',
            '',
            '  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {',
            '    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);',
            '    return;',
            '  }',
            '',
            '  // ── CRT look (chroma + scanlines + flicker), scaled by uCrtAmount ──',
            '  // uChromaRadial adds the SPELL aberration on top: a radial pull that',
            '  // grows toward the corners, so a hit visibly tears the image apart',
            '  // even with the CRT filter switched off.',
            '  float px = (uChromaShift * uCrtAmount) / uResolution.x;',
            '  vec2 ab = (uv - 0.5) * (uChromaRadial * 2.0 / uResolution.x);',
            '  float r = fetchC(vec2(uv.x - px, uv.y) - ab).r;',
            '  vec4 center = fetchC(uv);',
            '  float b = fetchC(vec2(uv.x + px, uv.y) + ab).b;',
            '  float g = center.g;',
            '  if (uChromaRadial > 0.01) {',
            '    // green rides the PERPENDICULAR so the split fans instead of',
            '    // smearing along one line — reads far more like a bad signal',
            '    g = fetchC(uv + vec2(-ab.y, ab.x) * 0.6).g;',
            '  }',
            '  vec4 col = vec4(r, g, b, center.a);',
            '',
            '  // ── psychedelic grade: cycling hue + saturation blowout ──',
            '  if (uTrip > 0.001) {',
            '    vec3 hc = hueRotate(col.rgb, uHue * 6.2831853);',
            '    float tl = dot(hc, vec3(0.299, 0.587, 0.114));',
            '    hc = mix(vec3(tl), hc, 1.0 + 1.3 * uTrip);          // oversaturate',
            '    hc = mix(hc, hc * hc * 2.0, 0.18 * uTrip);          // push the highs',
            '    col.rgb = mix(col.rgb, hc, uTrip);',
            '  }',
            '',
            '  // ── archetype colour push (fire hot, ice cold, unholy violet) ──',
            '  if (uGradeTintAmt > 0.001) {',
            '    col.rgb = mix(col.rgb, col.rgb * uGradeTint, uGradeTintAmt);',
            '  }',
            '',
            '  // ── the screen grade: the CSS filter chain + up to two colour layers, worked in display (gamma) space as',
            '  // the CSS ones were, and faded in by uCssB.w ──',
            '  if (uCssB.w > 0.001) {',
            '    vec3 sg = pow(clamp(col.rgb, 0.0, 1.0), vec3(1.0 / 2.2));',
            '    vec3 o = sg;',
            '    o = mix(o, vec3(dot(o, vec3(0.2126, 0.7152, 0.0722))), uCssA.x);',
            '    vec3 sep = vec3(dot(o, vec3(0.393, 0.769, 0.189)), dot(o, vec3(0.349, 0.686, 0.168)), dot(o, vec3(0.272, 0.534, 0.131)));',
            '    o = mix(o, sep, uCssA.y);',
            '    o = mix(o, 1.0 - o, uCssA.z);',
            '    if (abs(uCssA.w) > 0.001) o = hueRotate(o, uCssA.w);',
            '    o = mix(vec3(dot(o, vec3(0.2126, 0.7152, 0.0722))), o, uCssB.x);',
            '    o = (o - 0.5) * uCssB.y + 0.5;',
            '    o = clamp(o * uCssB.z, 0.0, 1.0);',
            '    o = cssLayer(o, uCssT1, uCssM.x);',
            '    o = cssLayer(o, uCssT2, uCssM.y);',
            '    col.rgb = pow(mix(sg, clamp(o, 0.0, 1.0), clamp(uCssB.w, 0.0, 1.0)), vec3(2.2));',
            '  }',
            '',
            '  // pools of light around the caster and the target — computed',
            '  // here because the night grade below is LIFTED inside them.',
            '  vec2 asp = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);',
            '  float spot = 0.0;',
            '  if (uSpotDim > 0.001) spot = max(spotMask(uv, uSpotA, asp), spotMask(uv, uSpotB, asp));',
            '',
            '  if (uRays > 0.001) col.rgb += lightRays(uv) * uRayCol * uRays;   // the Light Rays slider (0 = untouched)',
            '  col.rgb *= uGain;                         // the Brightness slider (1 = untouched)',
            '  if (uFilmic > 0.5) col.rgb = ewFilmic(col.rgb);   // Filmic Tone (off = untouched)',
            '  float scanY = uv.y * uResolution.y * uScanlineScale;',
            '  float scanline = sin(scanY * 3.14159) * 0.5 + 0.5;',
            '  scanline = pow(scanline, 1.2);',
            '  col.rgb *= 1.0 - (uScanlineAlpha * uCrtAmount) * (1.0 - scanline);',
            '',
            '  float flicker = 1.0 - (0.006 * uCrtAmount) * sin(uTime * 8.3);',
            '  col.rgb *= flicker;',
            '',
            '  // ── night colour grade — cool tint + desaturate + crushed shadows.',
            '  // Driven per-frame by the day/night cycle × the Night Mood slider,',
            '  // so nights read moody instead of "slightly blue day".',
            '  if (uNightGrade > 0.001) {',
            '    float ng = clamp(uNightGrade, 0.0, 1.0);',
            '    ng *= (1.0 - uSpotLift * spot);      // the pools stay lit',
            '    float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));',
            '    col.rgb = mix(col.rgb, vec3(lum), 0.35 * ng);          // drain colour',
            '    col.rgb *= mix(vec3(1.0), uNightTint, ng);             // moonlight tint',
            '    vec3 crushed = col.rgb * col.rgb * (3.0 - 2.0 * col.rgb);',
            '    col.rgb = mix(col.rgb, crushed, 0.30 * ng);            // deepen blacks',
            '  }',
            '',
            '  // ── vignette (independent of the CRT look), scaled by uVignetteAmount.',
            '  // The night grade closes the corners in further for the moody frame.',
            '  vec2 vc = uv - 0.5;',
            '  float vDist = dot(vc, vc);',
            '  float vignette = smoothstep(uVignetteSize, uVignetteSize - uVignetteSoft, vDist);',
            '  float vigAmt = clamp(uVignetteAmount + 0.35 * uNightGrade, 0.0, 1.0);',
            '  col.rgb *= mix(1.0, vignette, vigAmt);',
            '',
            '  // ── the world drops away, the spell does not ────────────────',
            '  // Everything outside the pools is darkened and drained. HOT',
            '  // pixels are exempted by luminance, so the additive spell VFX',
            '  // (and the bloom off them) keep burning wherever they land —',
            '  // the battlefield goes black and the SPELL lights the frame.',
            '  if (uSpotDim > 0.001) {',
            '    float slum = dot(col.rgb, vec3(0.299, 0.587, 0.114));',
            '    float hot = smoothstep(0.45, 0.95, slum);',
            '    float keep = max(spot, hot);',
            '    col.rgb = mix(vec3(slum), col.rgb, mix(1.0 - 0.45 * uSpotDim, 1.0, keep));',
            '    col.rgb *= mix(1.0 - uSpotDim, 1.0, keep);',
            '  }',
            '',
            '  gl_FragColor = col;',
            '}'
        ].join('\n')
    };

    // ── Retro / Haunted-PS1 filter ──────────────────────────────────────
    // A single final post pass that reproduces the "Haunted PS1 / King's Field"
    // look from the retro aesthetic guide: optional chunky pixelation (UV-snap
    // downscale), a mood colour-grade + tint, ordered (Bayer) dithering with
    // colour-depth quantization (the signature weave), and a touch of animated
    // film grain. It runs LAST so the period-correct colour depth is the final
    // thing the eye sees (grade + dither after bloom/AA, per the guide).
    var _retroPass = null;

    // Mood palettes — each drives the tint, tint amount, saturation, contrast
    // black/white points and a base colour-depth, distilled from the reference
    // screenshots (teal crypt, green field, amber apocalypse, dreamy rose,
    // faded nostalgia). Selecting one re-seeds the Tint and Colour-Depth sliders.
    // fogColor: the mood haze colour used when the optional scene-fog toggle is on.
    var RETRO_PRESETS = {
        teal:  { label: 'Eerie Teal',   tint: [0.80, 1.05, 1.04], tintAmount: 0.55, saturation: 0.82, loIn: 0.03, hiIn: 0.95, levels: 24, fogColor: 0x2b4a52 },
        green: { label: 'Haunted Green', tint: [0.78, 1.08, 0.84], tintAmount: 0.60, saturation: 0.80, loIn: 0.04, hiIn: 0.94, levels: 20, fogColor: 0x2f4d3f },
        amber: { label: 'Apocalypse',    tint: [1.12, 0.92, 0.68], tintAmount: 0.55, saturation: 0.86, loIn: 0.04, hiIn: 0.96, levels: 22, fogColor: 0x4a3420 },
        dream: { label: 'Dreamy',        tint: [1.08, 0.94, 1.05], tintAmount: 0.45, saturation: 0.98, loIn: 0.02, hiIn: 0.97, levels: 28, fogColor: 0x3f2f47 },
        faded: { label: 'Faded',         tint: [1.02, 0.99, 0.92], tintAmount: 0.30, saturation: 0.62, loIn: 0.05, hiIn: 0.93, levels: 16, fogColor: 0x3a3a33 }
    };

    // Live state (persisted as one JSON blob). pixelSize/dither*/grain are
    // preset-independent; levels + tintAmount are seeded by the preset but then
    // fine-tunable via the Colour-Depth / Tint sliders.
    /* Defaults = the calibrated "PS1 / Dreamy" grade (2026-07-26): the retro
       pass ships ON — models-only 2x pixelation, gentle dither, Dreamy mood,
       scene fog — so the first boot already looks like the cult-classic
       haunted-PS1 build instead of the clean washed-out one. */
    var _retro = {
        enabled:        true,
        preset:         'dream',
        pixelSize:      1.0,    // 1 = off (the default since 2026-11-12, mondo: "turn the pixelate off by default now"); >1 = chunkier blocks
        // WHAT the pixelation applies to. 'models' (default) = only the 3D GLB
        // models (units, Meshy props) get the chunky UV-snap; the terrain,
        // trees, turrets and stairs are already hand-pixelled sprite art, so
        // re-pixelating them just smears the tile grid. 'screen' = the old
        // whole-frame behaviour. See _renderPixelMask.
        pixelScope:     'models',
        ditherStrength: 0.2,
        ditherScale:    1.0,    // size of a dither cell in source pixels (bigger = coarser weave)
        grain:          0.006,  // 5% slider — a whisper of animated film grain
        levels:         28.0,   // colour levels per channel (lower = chunkier banding)
        tintAmount:     0.45,
        // Tinted scene fog (King's-Field haze) — ON by default as part of the
        // PS1 grade; the density slider is still the player's mood lever.
        fogEnabled:     true,
        // Calibrated to the world scale: camera ~800u from the board, horizon
        // scenery 6k–15k out. 0.00044 (55% slider) keeps the board readable
        // while the horizon landmarks sink into the mood haze.
        fogDensity:     0.00044,
        // Altitude (view-ray .y) at which the horizon haze band fully CLEARS.
        // 0 = the fog dissolves exactly at the board horizon (z=0 board level) and
        // sits below it; 0.075 (15% slider) lets a shallow band climb the sky.
        fogHorizon:     0.075,
        // THE FOG FADE (2026-11-01): how sharply a fight's board fog climbs from the board's rim. 1 (100%) = the sharp curve
        // (as first shipped), lower = a softer, longer ramp out (three-renderer.js THE BOARD FOG _bfogShape).
        fogFade:        1
    };
    var _RETRO_FACTORY = {}; for (var _rk in _retro) _RETRO_FACTORY[_rk] = _retro[_rk];   // THE LOOK YIELDS (2026-09-17)
    try {
        var _retroSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_retro') : null;
        if (_retroSaved) {
            var _rs = JSON.parse(_retroSaved);
            if (_rs && typeof _rs === 'object') {
                if (typeof _rs.preset === 'string' && RETRO_PRESETS[_rs.preset]) _retro.preset = _rs.preset;
                if (_rs.pixelScope === 'models' || _rs.pixelScope === 'screen') _retro.pixelScope = _rs.pixelScope;
                ['enabled','fogEnabled'].forEach(function (k) { if (typeof _rs[k] === 'boolean') _retro[k] = _rs[k]; });
                ['pixelSize','ditherStrength','ditherScale','grain','levels','tintAmount','fogDensity','fogHorizon','fogFade'].forEach(function (k) {
                    if (typeof _rs[k] === 'number' && !isNaN(_rs[k])) _retro[k] = _rs[k];
                });
            }
        }
    } catch (e) {}

    /* the retro settings the player has SET in the menu (even back to a factory number): those win over a scene look —
       a look laid pixelSize 1 over a Pixelate slider left on 2x, so the slider did nothing on a looked map */
    var _retroOwned = {};
    try {
        var _roSaved = (typeof localStorage !== 'undefined') ? JSON.parse(localStorage.getItem('ew_retro_owned') || 'null') : null;
        if (_roSaved && typeof _roSaved === 'object') for (var _rok in _roSaved) if (_roSaved[_rok] === true) _retroOwned[_rok] = true;
    } catch (e) {}
    function _ownRetro(key) {
        _retroOwned[key] = true;
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_retro_owned', JSON.stringify(_retroOwned)); } catch (e) {}
    }

    function _saveRetro() {
        try {
            if (typeof localStorage !== 'undefined') localStorage.setItem('ew_retro', JSON.stringify(_retro));
        } catch (e) {}
    }

    var _RetroShader = {
        uniforms: {
            'tDiffuse':       { value: null },
            'uResolution':    { value: new THREE.Vector2(1, 1) },
            'uTime':          { value: 0.0 },
            'uPixelSize':     { value: 1.0 },
            'uLevels':        { value: 24.0 },
            'uDitherStrength':{ value: 0.6 },
            'uDitherScale':   { value: 1.0 },
            'uTint':          { value: new THREE.Vector3(0.80, 1.05, 1.04) },
            'uTintAmount':    { value: 0.55 },
            'uSaturation':    { value: 0.82 },
            'uLevelsInOut':   { value: new THREE.Vector2(0.03, 0.95) },
            'uGrain':         { value: 0.04 },
            // Models-only pixelation: silhouette mask of the 3D GLB meshes
            // (white = model). uMaskMode 0 = pixelate the whole frame.
            'tMask':          { value: null },
            'uMaskMode':      { value: 0.0 },
            // THE RETRO PARTS (2026-10-18): 1 = the Color Grade toggle is on (mood tint + levels + colour depth). Pixelate,
            // Dither and Grain run off their own sliders whether it is on or not.
            'uGradeOn':       { value: 1.0 }
        },
        vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform sampler2D tDiffuse;',
            'uniform vec2 uResolution;',
            'uniform float uTime;',
            'uniform float uPixelSize;',
            'uniform float uLevels;',
            'uniform float uDitherStrength;',
            'uniform float uDitherScale;',
            'uniform vec3 uTint;',
            'uniform float uTintAmount;',
            'uniform float uSaturation;',
            'uniform vec2 uLevelsInOut;',
            'uniform float uGrain;',
            'uniform sampler2D tMask;',
            'uniform float uMaskMode;',
            'uniform float uGradeOn;',
            'varying vec2 vUv;',
            '',
            '// 4x4 ordered Bayer matrix, 0..15 (unrolled — no dynamic array indexing for WebGL1)',
            'float bayer4x4(vec2 p) {',
            '  float x = mod(p.x, 4.0);',
            '  float y = mod(p.y, 4.0);',
            '  float idx = x + y * 4.0;',
            '  float m = 0.0;',
            '  if (idx < 0.5) m = 0.0; else if (idx < 1.5) m = 8.0; else if (idx < 2.5) m = 2.0; else if (idx < 3.5) m = 10.0;',
            '  else if (idx < 4.5) m = 12.0; else if (idx < 5.5) m = 4.0; else if (idx < 6.5) m = 14.0; else if (idx < 7.5) m = 6.0;',
            '  else if (idx < 8.5) m = 3.0; else if (idx < 9.5) m = 11.0; else if (idx < 10.5) m = 1.0; else if (idx < 11.5) m = 9.0;',
            '  else if (idx < 12.5) m = 15.0; else if (idx < 13.5) m = 7.0; else if (idx < 14.5) m = 13.0; else m = 5.0;',
            '  return m / 16.0;',
            '}',
            '',
            'float hash(vec2 p) {',
            '  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);',
            '}',
            '',
            'vec3 grade(vec3 c) {',
            '  // contrast / level remap',
            '  c = clamp((c - uLevelsInOut.x) / max(0.001, uLevelsInOut.y - uLevelsInOut.x), 0.0, 1.0);',
            '  // desaturate slightly',
            '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
            '  c = mix(vec3(l), c, uSaturation);',
            '  // tint toward the mood colour (multiply keeps darks dark)',
            '  c = mix(c, c * uTint, uTintAmount);',
            '  return c;',
            '}',
            '',
            'void main() {',
            '  // 1. optional chunky pixelation (UV-snap downscale). In models-only',
            '  //    mode the snap happens ONLY where the model mask is lit, so the',
            '  //    already-pixel-art terrain sprites stay at native resolution.',
            '  //    The mask is read at BOTH the block centre and the exact pixel:',
            '  //    centre fills a block solid, exact catches the silhouette edge,',
            '  //    so partly-covered blocks still snap (that is the chunky look).',
            '  vec2 uv = vUv;',
            '  if (uPixelSize > 1.0) {',
            '    vec2 cells = uResolution / uPixelSize;',
            '    vec2 snapped = (floor(vUv * cells) + 0.5) / cells;',
            '    if (uMaskMode > 0.5) {',
            '      float m = max(texture2D(tMask, snapped).r, texture2D(tMask, vUv).r);',
            '      uv = mix(vUv, snapped, step(0.35, m));',
            '    } else {',
            '      uv = snapped;',
            '    }',
            '  }',
            '  vec3 c = texture2D(tDiffuse, uv).rgb;',
            '',
            '  // 2. grade BEFORE dither so the period-correct depth is final (Color Grade toggle)',
            '  if (uGradeOn > 0.5) c = grade(c);',
            '',
            '  // 3. ordered dither + quantize (the signature weave). Cells are keyed',
            '  //    to the (snapped) uv so they ride along with the pixelation grid.',
            '  //    Dither 0 = no weave at all; the colour-depth quantize belongs to the',
            '  //    grade, and to the dither (a weave needs the steps it dithers between).',
            '  if (uGradeOn > 0.5 || uDitherStrength > 0.001) {',
            '    vec2 dcoord = floor(uv * uResolution / max(1.0, uDitherScale));',
            '    float threshold = bayer4x4(dcoord) - 0.5;',
            '    c += threshold * (uDitherStrength / uLevels);',
            '    c = floor(c * uLevels + 0.5) / uLevels;',
            '  }',
            '',
            '  // 4. a little animated grain over the static dither adds life',
            '  if (uGrain > 0.0) {',
            '    float g = hash(uv * uResolution + fract(uTime)) - 0.5;',
            '    c += g * uGrain;',
            '  }',
            '',
            '  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);',
            '}'
        ].join('\n')
    };

    // ── Models-only pixelation mask ─────────────────────────────────────
    // The board is hand-pixelled sprite art already (terrain, trees, turrets,
    // stairs all sample the R2 /Assets/Sprites/terrain textures at NearestFilter),
    // so the retro UV-snap double-pixelates it and dissolves the tile grid. The
    // things that DO need it are the smooth-shaded GLB models — rigged unit
    // characters and the Meshy weapon/prop bakes. This renders a cheap white
    // silhouette of exactly those meshes into a half-res target; the retro
    // shader snaps UVs only where that mask is lit.
    //
    // Meshes opt in through flags the renderers already set: _ew_modelSkin (unit
    // GLB meshes, three-renderer) or _ew_pixelate (weapon/prop GLBs, three-vfx-
    // effects). The scan tags them onto two dedicated camera layers — skinned and
    // static — because one scene.overrideMaterial can't serve both: r128 needs
    // material.skinning to match the mesh type or the shader reads attributes the
    // geometry doesn't have.
    var PIX_LAYER_SKIN = 7, PIX_LAYER_STATIC = 8;
    var PIX_SCAN_MS = 1500;     // a flag set after the add: THE SLOW SWEEP's round, at most one this often (12-04; was a whole-scene walk this often, and one at every add)
    var _maskRT = null, _maskMatSkin = null, _maskMatStatic = null;
    var _maskW = 0, _maskH = 0, _maskScanAt = 0, _maskVec = null, _maskClearCol = null;
    var _maskCamS = null;   // THE MASK'S OWN BUNDLES: the static pass's camera
    /* THE MASK SEES NEW MODELS AT ONCE (2026-11-05, mondo: "these crystals are not pixelating, or it looks like they are
       flickering on and off of being pixelated", the Singularity Arena on WebGPU): a mesh only reached the mask once the
       scan above tagged it, and the scan ran every PIX_SCAN_MS. The board's crystal clusters are rebuilt whenever the
       terrain or the heights change (three-renderer.js rebuildTerrainDecorations: every crystal a new mesh), the fight's
       instance pass makes new batches as files land, a spell's prop is a fresh clone per cast — and each of them drew
       smooth for up to 400 ms (a dozen frames at 30 fps) before the mask picked it up: the flicker. Every Object3D.add now
       bumps a counter (one increment, nothing else), and the mask re-scans on the first frame after anything was added,
       so a new model is pixelated on the frame it first draws. The timed scan stays for a flag set after the add. */
    var _pixAddN = 0, _pixScanN = -1;
    function _pixHookAdd() {
        if (typeof THREE === 'undefined' || !THREE.Object3D) return;
        var P = THREE.Object3D.prototype;
        if (P._ew_pixAddHook) return;
        var add = P.add;
        P.add = function () { _pixAddN++; return add.apply(this, arguments); };
        P._ew_pixAddHook = true;
    }

    /* THE UNIT MASK (2026-11-15, mondo's Disaster City: the lens's "extra" pass redrew every prop, 178 draws / 353K triangles and
       ~6 ms of JS a frame, with Pixelate off): the only reader of the mask then is THE BOLD UNIT LINE ("bolder lines on units,
       same thinness everywhere else"), yet its static pass drew every model flagged _ew_pixelate — every Meshy prop of the room,
       which so wore the units' bold line too. The scan also tags the still meshes that RIDE A UNIT (under a bone, or under the
       group that holds a body flagged _ew_modelSkin: a held weapon, a hat, a rigid part of the model) on PIX_LAYER_UNIT, and the
       style's own mask draws that layer in place of every prop. The Pixelate "models" scope still draws them all.
       Old mask back, live: window.EW_STYLE_MASK_PROPS = true. */
    var PIX_LAYER_UNIT = 9;
    /* ══ THE MASK READS ARRIVALS (2026-12-04, the steady 60 FPS thread; mondo's Disaster City F3: "rest of the frame 22.2 ms" of a
       47.8 ms frame, in no tick and in no render) ══
       The scan below read EVERY object of the scene on every frame anything had been added anywhere (_pixAddN), and once more
       every PIX_SCAN_MS. A city room holds 60,000+ meshes and something joins it on most frames of a walk (a grass cell, a
       streamed prop plot, a LOD swap, a resident, a footstep) and on every frame of a spell (each spark is an add), so the
       whole room was read about once a frame, outside the render and outside every tick mark: the lens's unnamed "rest".
       Now (RULE #1e):
         · THE FRONT DESK (three-renderer.js _ewDeskQueue) hands over only what joined since the last mask. Each arrival is
           filed under its own scene and read with its subtree alone, under the unit rule and the lists' rule of the full
           scan (_pixNode is the one copy of both). A body that joins a group standing there already turns the group (and the
           model's root above it) unit at once and their other pieces are read again.
         · a flag set AFTER the add (the timed scan's job) is found by THE SLOW SWEEP: the same read, a slice a frame
           (PIX_SWEEP_MS of it), a round at most every PIX_SCAN_MS; a round's end drops the listed pieces that left.
         · the whole read is kept for a scene's first mask, a desk that overflowed (a room being built) or sat unread.
       The old way, live: window.EW_MASK_SCAN_ALL = true. */
    var _PIX_BS = 1 << PIX_LAYER_SKIN, _PIX_BU = 1 << PIX_LAYER_UNIT;
    /* THE LIQUIDS TAKE NO INK: the meshes that wear a liquid surface (three-renderer.js _buildFluidTopMat tags its material
       _ew_fluidTop; _ew_liquid = any other liquid look), kept as they arrive; _liqLive = the ones in the scene being styled */
    var PIX_LAYER_LIQ = 11, _pixLiqL = [], _liqLive = [], _maskMatLiq = null, _maskMatLiqFor = null;
    var _maskMatNone = null, _liqKeep = [];
    /* a mesh's own tag too: _ew_liquid (the pack ice's floes), _ew_liquidFlow (a board's runoff slabs + waterfall columns), _ew_hqWater (a room's water, falls, culverts) */
    function _pixLiqMesh(n) { return !!(n._ew_liquid || n._ew_liquidFlow || n._ew_hqWater) || _pixIsLiquid(n.material); }
    /* ONE RULE FOR EVERY WATER, LIQUID AND ICE (12-06): a look is liquid by its tag OR by the sheet it wears (three-renderer.js
       _ewLiqTex tags every texture of a water / liquid / ice / snow file, and its shared source), whoever built the piece */
    function _pixLiqTex(t) { return !!(t && (t._ew_liquid || (t.source && t.source._ew_liquid))); }
    function _pixLiq1(k) { return !!(k && (k._ew_fluidTop || k._ew_liquid || _pixLiqTex(k.map) || _pixLiqTex(k.emissiveMap))); }
    function _pixIsLiquid(m) {
        if (!m) return false;
        if (m.length) { for (var i = 0; i < m.length; i++) if (_pixLiq1(m[i])) return true; return false; }
        return _pixLiq1(m);
    }
    var PIX_SWEEP_MS = 0.15, PIX_SWEEP_MAX = 4096, PIX_PEND_CAP = 2048;
    var _pixDeskQ = null, _pixOverN = 1, _pixStampN = 0, _pixLastSc = null;
    var _pixStat = { full: 0, fullNodes: 0, fullMs: 0, arrivals: 0, arrivalNodes: 0, sweepNodes: 0, rounds: 0, frames: 0 };
    /* one object of the scan. fl: 1 = under a unit, 2 = under a listed skinned piece, 4 = under a listed unit piece; returns its children's fl.
       C: { LS, LU, units, dedupe (the lists are kept ones: no piece twice), marks (model roots newly turned unit, or null) } */
    function _pixNode(n, fl, C) {
        var ch = n.children, i;
        if (n.isBone || n._ew_pixUnit || (C.dry && C.dryUnit.has(n))) fl |= 1;
        else if (!n.isScene && ch.length <= 24) {
            for (i = 0; i < ch.length; i++) {
                var c = ch[i];
                if (c.isSkinnedMesh && c._ew_modelSkin && !c._ew_silhouette) {
                    var gp = n.parent;   // the model's root: its rigid parts beside the armature
                    if (C.dry) { C.missMark++; fl |= 1; if (gp && !gp.isScene && gp.children.length <= 24 && !gp._ew_pixUnit) C.dryUnit.add(gp); break; }   // (a probe's check: nothing is written)
                    n._ew_pixUnit = true; fl |= 1;
                    if (gp && !gp.isScene && gp.children.length <= 24 && !gp._ew_pixUnit) { gp._ew_pixUnit = true; if (C.marks) C.marks.push(gp); }
                    break;
                }
            }
        }
        // Silhouette/x-ray twins share the model's geometry but are a UI
        // read-through, not the model itself — never mask them.
        if (n.isMesh && !n._ew_silhouette && (n._ew_modelSkin || n._ew_pixelate)) {
            if (C.dry) { if (!n._ew_pixelTagged) C.miss++; if ((fl & 1) !== 0 && !n.isSkinnedMesh) { if (!n._ew_pixUnitTagged) C.missUnit++; C.units++; } }
            else {
            if (!n._ew_pixelTagged) { n._ew_pixelTagged = true; n.layers.enable(n.isSkinnedMesh ? PIX_LAYER_SKIN : PIX_LAYER_STATIC); _pixMkDirty(n); }
            if ((fl & 1) !== 0 && !n.isSkinnedMesh) { if (!n._ew_pixUnitTagged) { n._ew_pixUnitTagged = true; n.layers.enable(PIX_LAYER_UNIT); _pixMkDirty(n); } C.units++; }
            }
        }
        /* THE MASK'S LISTS (2026-11-20, mondo picked "draw the character outline pass from a kept list of bodies"): what stands on the
           skinned layer and on the unit layer is written down here (this scan already reads the object), so the mask's two
           renders can start from these few dozen pieces in place of walking the scene for them (three-renderer.js
           _ewMaskListSetup). By the layer bits themselves, so a clone that kept its layers is in; a piece under a listed one is
           reached through it and not listed again. */
        /* THE LIQUIDS TAKE NO INK (see _styleLiquid): a mesh that wears a liquid surface is written down as it arrives */
        if (n.isMesh && !n.isSkinnedMesh && !n._ew_pixLiq && !C.dry && _pixLiqMesh(n)) { n._ew_pixLiq = true; n.layers.enable(PIX_LAYER_LIQ); _pixLiqL.push(n); }
        var lm = n.layers.mask;
        if ((fl & 2) === 0 && (lm & _PIX_BS) !== 0 && !n.isScene) { if (!C.dedupe || C.LS.indexOf(n) < 0) C.LS.push(n); fl |= 2; }
        if ((fl & 4) === 0 && (lm & _PIX_BU) !== 0 && !n.isScene) { if (!C.dedupe || C.LU.indexOf(n) < 0) C.LU.push(n); fl |= 4; }
        return fl;
    }
    /* what the parents of n say (the fl its own read starts from), or -1: n is not in sc (or stands under a piece this pass already read) */
    function _pixAbove(n, sc, stamp) {
        var fl = 0;
        for (var q = n.parent, d = 0; q && d < 64; q = q.parent, d++) {
            if (q === sc) return fl;
            if (stamp && q._ew_pixSeen === stamp) return -1;
            if (q.isBone || q._ew_pixUnit) fl |= 1;
            var lm = q.layers.mask; if ((lm & _PIX_BS) !== 0) fl |= 2; if ((lm & _PIX_BU) !== 0) fl |= 4;
        }
        return -1;
    }
    /* the model roots a read turned unit: their other pieces (read as plain props a moment ago) once more */
    function _pixMarks(sc, C, walk) {
        for (var k = 0; k < C.marks.length && k < 256; k++) { var m = C.marks[k], f = _pixAbove(m, sc, 0); if (f >= 0) walk(m, f); }
        C.marks.length = 0;
    }
    function _scanPixelMaskTargets(sc) {
        sc = sc || _scene;   // the walk's own scene (renderScene) when the bold unit line asks for its bodies
        if (!sc) return;
        var t0 = performance.now();
        var C = { LS: [], LU: [], units: 0, dedupe: false, marks: [] }, nodes = 0;
        var walk = function (n, fl) { nodes++; fl = _pixNode(n, fl, C); var ch = n.children; for (var i = 0; i < ch.length; i++) walk(ch[i], fl); };
        walk(sc, 0);
        if (C.marks.length) { C.dedupe = true; _pixMarks(sc, C, walk); }
        sc._ew_pixUnitN = C.units; sc._ew_pixSkinL = C.LS; sc._ew_pixUnitL = C.LU;
        _pixStat.full++; _pixStat.fullNodes += nodes; _pixStat.fullMs += performance.now() - t0;
    }
    /* the arrivals of one scene, each with its subtree alone (newest first: the root that joined last is usually the top one) */
    function _pixScanArrivals(sc, pend) {
        var C = { LS: sc._ew_pixSkinL, LU: sc._ew_pixUnitL, units: 0, dedupe: true, marks: [] }, stamp = ++_pixStampN, seen = 0;
        var walk = function (n, fl) { n._ew_pixSeen = stamp; seen++; fl = _pixNode(n, fl, C); var ch = n.children; for (var i = 0; i < ch.length; i++) walk(ch[i], fl); };
        for (var i = pend.length - 1; i >= 0; i--) {
            var x = pend[i]; if (!x || x._ew_pixSeen === stamp) continue;
            var st = x, p = x.parent;
            if (p && !p.isScene && x.isSkinnedMesh && x._ew_modelSkin && !x._ew_silhouette && p.children.length <= 24) st = p;   // a body joined its group: the group's own read applies the unit rule
            var fl = _pixAbove(st, sc, stamp); if (fl < 0) continue;
            walk(st, fl);
        }
        if (C.marks.length) _pixMarks(sc, C, walk);
        if (C.units) { sc._ew_pixUnitN = (sc._ew_pixUnitN | 0) + C.units; sc._ew_pixArrU = (sc._ew_pixArrU | 0) + C.units; }
        _pixStat.arrivals += pend.length; _pixStat.arrivalNodes += seen;
    }
    /* THE SLOW SWEEP: the full read's own work, a slice a frame */
    function _pixSweepStep(sc, now) {
        var S = sc._ew_pixSweep;
        if (!S) {
            if (now - (sc._ew_pixSweepAt || 0) < PIX_SCAN_MS) return;
            sc._ew_pixSweepAt = now;
            S = sc._ew_pixSweep = { st: [sc], fl: [0], C: { LS: null, LU: null, units: 0, dedupe: true, marks: null }, arr0: sc._ew_pixArrU | 0 };
        }
        var st = S.st, sf = S.fl, C = S.C, n = 0, t0 = performance.now();
        var bud = PIX_SWEEP_MS * Math.min(4, Math.max(1, (now - (S.at || now)) / 16.7)); S.at = now;   // a slow frame gets a longer slice: a round's length in seconds stays about the same
        C.LS = sc._ew_pixSkinL; C.LU = sc._ew_pixUnitL;
        while (st.length) {
            var o = st.pop(), fl = _pixNode(o, sf.pop(), C), ch = o.children;
            for (var i = ch.length - 1; i >= 0; i--) { st.push(ch[i]); sf.push(fl); }
            if ((++n & 63) === 0 && (n >= PIX_SWEEP_MAX || performance.now() - t0 > bud)) break;
        }
        _pixStat.sweepNodes += n;
        if (st.length) return;
        /* the round is done: the count is this round's (plus what arrived during it), and the pieces that left the scene leave the lists */
        sc._ew_pixSweep = null; _pixStat.rounds++;
        sc._ew_pixUnitN = C.units + Math.max(0, (sc._ew_pixArrU | 0) - S.arr0);
        [sc._ew_pixSkinL, sc._ew_pixUnitL].forEach(function (L) { if (!L) return; for (var k = L.length - 1; k >= 0; k--) if (_pixAbove(L[k], sc, 0) < 0) L.splice(k, 1); });
    }
    /* what the mask needs read this frame (called once a mask, before its renders) */
    function _pixScanFor(sc, now) {
        var D = null;
        _pixLastSc = sc;
        if (!(typeof window !== 'undefined' && window.EW_MASK_SCAN_ALL)) { try { D = (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.desk) || null; } catch (e) { D = null; } }
        _pixStat.frames++;
        if (!D) {   // no desk (or the old way asked for): every add re-scans, as before
            _pixHookAdd();
            if (_pixScanN !== _pixAddN || now - _maskScanAt > PIX_SCAN_MS) { _maskScanAt = now; _pixScanN = _pixAddN; _scanPixelMaskTargets(sc); }
            _pixDeskQ = null; sc._ew_pixOverN = 0;
            return;
        }
        if (!_pixDeskQ) _pixDeskQ = D.queue();
        var T = D.take(_pixDeskQ), L = T.list;
        if (T.over) _pixOverN++;
        else for (var i = 0; i < L.length; i++) {
            var x = L[i], r = x, d = 0;
            if (!x || !x.isObject3D) continue;
            while (r.parent && d++ < 64) r = r.parent;
            if (!r.isScene) continue;   // not in a scene yet: the add that hangs it in one is an arrival of its own
            var P = r._ew_pixPend || (r._ew_pixPend = []);
            if (P.length >= PIX_PEND_CAP) { r._ew_pixPend = null; r._ew_pixOverN = 0; }   // (a scene nobody masks, or a room being built: its next mask reads it whole)
            else P.push(x);
        }
        if (sc._ew_pixOverN !== _pixOverN || !sc._ew_pixSkinL || !_maskScanAt) {
            sc._ew_pixOverN = _pixOverN; sc._ew_pixPend = null; sc._ew_pixSweep = null; sc._ew_pixSweepAt = now; sc._ew_pixArrU = 0; _maskScanAt = now;
            _scanPixelMaskTargets(sc);
            return;
        }
        var pend = sc._ew_pixPend;
        if (pend && pend.length) { sc._ew_pixPend = null; _pixScanArrivals(sc, pend); }
        _pixSweepStep(sc, now);
    }
    /* a probe's check (nothing is written): what a whole read of sc would find against what the kept lists and tags hold now.
       All zeros and equal lists = the arrivals' read left nothing behind. */
    function _pixScanCheck(sc) {
        sc = sc || _pixLastSc || _scene; if (!sc) return null;   // (no scene named: the one the mask was last drawn for)
        var C = { LS: [], LU: [], units: 0, dedupe: false, marks: null, dry: true, dryUnit: new Set(), miss: 0, missUnit: 0, missMark: 0 }, nodes = 0;
        var walk = function (n, fl) { nodes++; fl = _pixNode(n, fl, C); var ch = n.children; for (var i = 0; i < ch.length; i++) walk(ch[i], fl); };
        walk(sc, 0);
        var cmp = function (full, kept) {
            var live = (kept || []).filter(function (x) { return _pixAbove(x, sc, 0) >= 0; }), a = 0, b = 0;
            full.forEach(function (x) { if (live.indexOf(x) < 0) a++; }); live.forEach(function (x) { if (full.indexOf(x) < 0) b++; });
            return { whole: full.length, kept: live.length, onlyWhole: a, onlyKept: b };
        };
        return { nodes: nodes, notTagged: C.miss, notUnitTagged: C.missUnit, unitGroupsNotMarked: C.missMark, skin: cmp(C.LS, sc._ew_pixSkinL), unit: cmp(C.LU, sc._ew_pixUnitL), unitN: [C.units, sc._ew_pixUnitN | 0], desk: !!_pixDeskQ };
    }
    function _pixScanStats() { return { full: _pixStat.full, fullNodes: _pixStat.fullNodes, fullMs: _pixStat.fullMs, arrivals: _pixStat.arrivals, arrivalNodes: _pixStat.arrivalNodes, sweepNodes: _pixStat.sweepNodes, rounds: _pixStat.rounds, frames: _pixStat.frames, desk: !!_pixDeskQ }; }

    // Renders the mask for this frame. Returns true when tMask is usable.
    // Deliberately has NO terrain in it: an occluder pass would cost a second
    // full scene render, and a unit hidden behind a cliff only ever means a few
    // background blocks get snapped (invisible on flat sprite texture) — while
    // its x-ray hologram twin, which DOES show through, reads as part of the
    // model anyway.
    /* panes (THE CLOSE-UP LOOK, renderPanes): [{ cam, x, y, w, h }] as shares of the target — each pane's models drawn into
       its own rect with its own camera, so the mask lines up with the split screen's picture */
    /* THE MASK FILES BY THE DESK (three-renderer.js maskFile): a piece newly on a mask layer marks the big groups above it to be filed again */
    function _pixMkDirty(n) { for (var q = n.parent, d = 0; q && d < 64; q = q.parent, d++) if (q._ew_mkIdx) q._ew_mkDirty = true; }
    function _renderPixelMask(cam, sc, panes, unitOnly) {
        sc = sc || _scene;
        if (unitOnly && typeof window !== 'undefined' && window.EW_STYLE_MASK_PROPS) unitOnly = false;
        if (!_renderer || !sc || !cam || typeof THREE === 'undefined') return false;
        try {
            var now = performance.now();
            _pixScanFor(sc, now);   // THE MASK READS ARRIVALS

            if (!_maskVec) _maskVec = new THREE.Vector2();
            _renderer.getDrawingBufferSize(_maskVec);
            var w = Math.max(2, Math.round(_maskVec.x * 0.5));
            var h = Math.max(2, Math.round(_maskVec.y * 0.5));
            if (!_maskRT) {
                _maskRT = new (_renderer.isWebGPURenderer ? THREE.RenderTarget : THREE.WebGLRenderTarget)(w, h, {
                    minFilter: THREE.NearestFilter,
                    magFilter: THREE.NearestFilter,
                    format: THREE.RGBAFormat,
                    stencilBuffer: false
                });
                _maskW = w; _maskH = h;
            } else if (w !== _maskW || h !== _maskH) {
                _maskRT.setSize(w, h); _maskW = w; _maskH = h;
            }
            if (!_maskMatSkin) {
                // toneMapped/fog off so the mask stays a hard 1.0 no matter what
                // the exposure grade or the retro scene fog is doing.
                _maskMatSkin = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
                _maskMatSkin.toneMapped = false;
                _maskMatSkin.skinning = true;
                _maskMatStatic = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
                _maskMatStatic.toneMapped = false;
            }

            var prevTarget    = _renderer.getRenderTarget();
            var prevOverride  = sc.overrideMaterial;
            var prevLayers    = cam.layers.mask;
            var prevAutoClear = _renderer.autoClear;
            // Shadows are manually driven (autoUpdate off + needsUpdate pulses);
            // these extra renders must not eat the pulse before the real frame.
            var prevShadowNeeds = _renderer.shadowMap ? _renderer.shadowMap.needsUpdate : false;
            var prevAlpha = _renderer.getClearAlpha();
            if (!_maskClearCol) _maskClearCol = new THREE.Color();
            try { _renderer.getClearColor(_maskClearCol); } catch (e) { _maskClearCol.setHex(0x000000); }

            _renderer.setRenderTarget(_maskRT);
            _renderer.autoClear = false;
            _renderer._ew_sideRender = true;   // WEBGPU_PLAN W3: not the frame's scene render (three-renderer.js _ewGpuCompat)
            if (_renderer.shadowMap) _renderer.shadowMap.needsUpdate = false;
            _renderer.setClearColor(0x000000, 1);
            _renderer.clear(true, true, false);

            var mcams = panes ? panes : [{ cam: cam }];
            try {
                for (var mi = 0; mi < mcams.length; mi++) {
                    var mc = mcams[mi].cam, ml = mc.layers.mask;
                    _renderer._ew_paneBit = panes ? (1 << mi) : 0; _renderer._ew_paneCam = panes ? mc : null;   // THE PANE'S OWN UNITS (three-renderer.js _ssPaneOut)
                    if (panes) {
                        var P0 = mcams[mi];
                        var vx = Math.round(P0.x * w), vy = Math.round(P0.y * h);
                        _maskRT.viewport.set(vx, vy, Math.max(1, Math.round((P0.x + P0.w) * w) - vx), Math.max(1, Math.round((P0.y + P0.h) * h) - vy));
                        _renderer.setRenderTarget(_maskRT);
                    }
                    mc.layers.set(PIX_LAYER_SKIN);
                    sc.overrideMaterial = _maskMatSkin;
                    var listOn = !(typeof window !== 'undefined' && window.EW_MASK_LIST_OFF);
                    _renderer._ew_maskList = (listOn && sc._ew_pixSkinL) || null; _renderer._ew_maskListSc = sc;   // THE MASK'S LISTS
                    try { _renderer.render(sc, mc); } finally { _renderer._ew_maskList = null; }

                    /* THE MASK'S OWN BUNDLES (2026-11-14, mondo's Disaster City: 1958 of the frame's 3748 draws were this pass — every
                       static model mesh one draw, a side render drawing every bundled group the classic way): on the node renderer
                       the static pass draws through a camera of its own (a bundle is kept per group, camera and target, so it never
                       replays the skinned pass's recording), and the walk's culled chunks (the prop plots, the closed rooms, the
                       instance cells, the fence plots: three-renderer.js _ewBunSetup) replay their own mask recording. Off:
                       window.EW_MASK_NO_BUNDLES */
                    var mcS = mc;
                    if (!panes && _renderer.isWebGPURenderer && !(typeof window !== 'undefined' && window.EW_MASK_NO_BUNDLES)) {
                        if (!_maskCamS || _maskCamS.type !== mc.type) { _maskCamS = mc.clone(false); _maskCamS.matrixAutoUpdate = false; _maskCamS.matrixWorldAutoUpdate = false; }
                        mcS = _maskCamS;
                        ['near', 'far', 'fov', 'aspect', 'zoom', 'left', 'right', 'top', 'bottom', 'coordinateSystem'].forEach(function (k) { if (mc[k] !== undefined) mcS[k] = mc[k]; });
                        mcS.matrix.copy(mc.matrixWorld); mcS.matrixWorld.copy(mc.matrixWorld); mcS.matrixWorldInverse.copy(mc.matrixWorldInverse);
                        mcS.projectionMatrix.copy(mc.projectionMatrix); mcS.projectionMatrixInverse.copy(mc.projectionMatrixInverse);
                        _renderer._ew_maskBun = true;
                    }
                    /* THE UNIT MASK: the style alone reads the mask = the still parts that ride a unit, no prop (a chunk holds none:
                       three-renderer.js skips them whole, _ew_maskUnit); none in the scene = no draw at all */
                    if (unitOnly) {
                        _renderer._ew_maskBun = false;
                        if (sc._ew_pixUnitN > 0) {
                            mc.layers.set(PIX_LAYER_UNIT);
                            sc.overrideMaterial = _maskMatStatic;
                            _renderer._ew_maskUnit = true;
                            _renderer._ew_maskList = (listOn && sc._ew_pixUnitL) || null; _renderer._ew_maskListSc = sc;
                            try { _renderer.render(sc, mc); } finally { _renderer._ew_maskUnit = false; _renderer._ew_maskList = null; }
                        }
                    } else {
                    mcS.layers.set(PIX_LAYER_STATIC);
                    sc.overrideMaterial = _maskMatStatic;
                    try { _renderer.render(sc, mcS); } finally { _renderer._ew_maskBun = false; }
                    }
                    /* THE GRASS TAKES NO INK: the grass field once more (the one mesh, drawn alone), its own material writing each tuft's
                       view depth (green + blue) in place of its colour (three-renderer.js _ggMaskU); the bodies' depth above hides a tuft behind one */
                    var gmU = _styleGrassU();
                    if (gmU) {
                        try {
                            gmU.value.x = 1;
                            mc.layers.mask = ml;
                            sc.overrideMaterial = null;
                            _renderer.render(gmU.mesh, mc);   // the field alone (one mesh), not the scene
                        } finally { gmU.value.x = 0; }
                    }
                    /* 💧 THE LIQUIDS TAKE NO INK (see _styleLiquid): the liquid meshes alone (the kept list, never a walk of the scene
                       on the node renderer), each writing its view depth where the grass writes its own; a body drawn above hides it */
                    var qL = _styleLiquid(), qM = qL ? _liqMaskMat() : null;
                    if (qM) {
                        /* each piece wears the mask's look for this one draw; of a piece with several looks (a tile's box over its bed,
                           the board's merged ground) only the liquid ones are drawn: the rest are hidden, so the bed keeps its ink */
                        if (!_maskMatNone) { _maskMatNone = new THREE.MeshBasicMaterial({ fog: false }); _maskMatNone.visible = false; }
                        var qK = _liqKeep; qK.length = qL.length;
                        for (var qi = 0; qi < qL.length; qi++) {
                            var qn = qL[qi], qm = qn.material; qK[qi] = qm;
                            var qAll = !!(qn._ew_liquid || qn._ew_liquidFlow || qn._ew_hqWater);
                            if (Array.isArray(qm)) {
                                var qa = qn._ew_liqArr || (qn._ew_liqArr = []);
                                qa.length = qm.length;
                                for (var qj = 0; qj < qm.length; qj++) qa[qj] = _liqSlotMat(qm[qj], qn, qM, qAll);
                                qn.material = qa;
                            } else qn.material = _liqSlotMat(qm, qn, qM, qAll);
                        }
                        mc.layers.set(PIX_LAYER_LIQ);
                        sc.overrideMaterial = null;
                        _renderer._ew_maskList = qL; _renderer._ew_maskListSc = sc;
                        try { _renderer.render(sc, mc); }
                        finally { _renderer._ew_maskList = null; for (var qr = 0; qr < qL.length; qr++) { qL[qr].material = qK[qr]; qK[qr] = null; } }
                    }
                    /* 💗 THE NEON TAKES NO INK (see _styleNeon): her hidden parts alone, in the no-ink colour, each drawn by itself
                       (its own layer: none of its twins or tubes), never a walk of the scene */
                    var nL = _styleNeon();
                    if (nL) {
                        if (!_maskMatNeon) { _maskMatNeon = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 4 / 255, 0), fog: false }); _maskMatNeon.toneMapped = false; }
                        sc.overrideMaterial = null;
                        mc.layers.set(PIX_LAYER_NEON);
                        if (nL.length > 48) for (var ni0 = nL.length - 1; ni0 >= 0; ni0--) { var r0 = nL[ni0]; while (r0 && r0.parent) r0 = r0.parent; if (!r0 || !r0.isScene) nL.splice(ni0, 1); }   // (bodies long gone)
                        for (var ni = 0; ni < nL.length; ni++) {
                            var nm = nL[ni];
                            if (!_neonLive(nm, sc)) continue;
                            var keepM = nm.material;
                            nm.material = _maskMatNeon;
                            try { _renderer.render(nm, mc); } finally { nm.material = keepM; }
                        }
                    }
                    mc.layers.mask = ml;
                }
            } finally { _renderer._ew_paneBit = 0; _renderer._ew_paneCam = null; if (panes) _maskRT.viewport.set(0, 0, w, h); }

            sc.overrideMaterial = prevOverride;
            cam.layers.mask = prevLayers;
            _renderer.setRenderTarget(prevTarget);
            _renderer.setClearColor(_maskClearCol, prevAlpha);
            _renderer.autoClear = prevAutoClear;
            if (_renderer.shadowMap) _renderer.shadowMap.needsUpdate = prevShadowNeeds;
            _renderer._ew_sideRender = false;
            return true;
        } catch (e) {
            if (_renderer) _renderer._ew_sideRender = false;
            try { console.warn('[ThreePost] pixel mask pass failed — falling back to full-screen pixelate', e); } catch (e2) {}
            return false;
        }
    }

    /* ── THE SCENE LOOK (2026-09-17) — a per-map / per-room GRADE laid OVER the player's
       settings without touching them. A map row (EW_MAP_META env.look) or an HQ room
       (shell.look) may say { retro: { enabled, preset, pixelSize, ditherStrength, levels,
       tintAmount, grain, ditherScale }, cin: { vignette, vigAmount, vigSize, vigSoft, crt,
       scanline, chroma, curvature }, nightMood, exposure, bloom, dof, name }: every field
       present wins over the saved preference for as long as the look is set; every field
       absent falls through to the player's own. setSceneLook(null) clears it. Nothing here
       writes localStorage — the getters the settings panels read (getRetroState,
       getCinematicState, getBloomStrength…) keep answering the PREFERENCE, so the sliders
       stay the player's; getSceneLook() says what is worn on top. The player can refuse
       every look at once (Settings → Graphics → Map Looks): map.js / the renderer pass null
       when localStorage ew_scene_looks === 'off'. */
    var _look = null;
    /* MAP LOOKS OFF = THE CLEAN PICTURE (2026-10-24, mondo: "if i have map looks unchecked then why do i always have to change
       the settings for it to not have the map looks? i want it to remember"): the shipped PS1 grade (the Dreamy tint, the
       dither, the 2x pixelate, the grain, the vignette, the CRT) is almost the building's own look, so unchecking Map Looks
       changed nothing he could see. With Map Looks off every grade setting the player never touched reads OFF everywhere —
       laid as a look so it yields exactly like one (a setting he moved or set himself still wins); getSceneLook() answers
       null for it. */
    var _LOOK_CLEAN = { _clean: true, retro: { enabled: false, pixelSize: 1, ditherStrength: 0, grain: 0 }, cin: { crt: false, vignette: false } };
    function _sceneLooksOff() {
        if (typeof window !== 'undefined' && window.EW_NO_SCENE_LOOKS) return true;
        try { return typeof localStorage !== 'undefined' && localStorage.getItem('ew_scene_looks') === 'off'; } catch (e) { return false; }
    }
    /* MAP LOOKS OFF = MY SETTINGS IN EVERY AREA (2026-10-24, mondo: "i have the fog settings a certain way like on haunted green,
       but going to any new area with different colored fog it takes away my green, even though i have map looks checked off" ·
       "when i have the settings a certain way and i go somewhere new and the night mood is not the way i had it"): with Map Looks
       off no room, zone or fight on a room paints over the player's own fog colour (the mood preset's fogColor: _playerFogHex),
       night mood (_roomNight: the classic board's rule, night × Night Mood, everywhere) or bloom (_bloomSteady: his strength,
       threshold and spread everywhere). _looksOffNow is re-read on every setSceneLook (the toggle calls it). */
    var _looksOffNow = _sceneLooksOff();
    if (_looksOffNow) _look = _LOOK_CLEAN;
    function _playerFogHex() { return _looksOffNow ? (RETRO_PRESETS[_retro.preset] || RETRO_PRESETS.teal).fogColor : null; }
    /* THE LOOK YIELDS TO THE PLAYER (2026-09-17 — the user: "when I change the settings in the menu it doesn't change anything;
       it needs to still let me adjust the graphics"): a look fills in ONLY the settings the player has left at their FACTORY
       default (the sheet's numbers above, captured before the saved preference lands). Any slider or toggle the player has
       moved off its default wins everywhere, look or no look — so the map's grade is the starting point, never a lock.
       _lkOwn(key) = the player owns that setting. */
    var _LK_FACTORY = { exposure: EXPOSURE_FACTORY, bloom: BLOOM_FACTORY, dof: DOF_FACTORY, nightMood: NIGHT_FACTORY };
    function _lkSame(a, b) { return (typeof a === 'number' && typeof b === 'number') ? Math.abs(a - b) < 1e-6 : a === b; }
    function _lkOwnNum(key, base) { return !_lkSame(base, _LK_FACTORY[key]); }
    /* the bloom the player asked for: 0 (the default since 2026-10-02) is OFF everywhere — a scene look may raise a strength
       the player set, never switch bloom on for them */
    function _bloomUser() { return BLOOM_USER_STRENGTH > 0 ? _lkNum('bloom', BLOOM_USER_STRENGTH) : 0; }
    /* the steady bloom: a room (F) wears the building's bar and a 0.42 floor, a board the hour's preset — MAP LOOKS OFF: the player's
       strength, threshold and spread wherever he is */
    function _bloomSteady(F) {
        var bu = _bloomUser();
        if (_looksOffNow) return { s: bu, t: _bloomThrFor(BLOOM_USER_THRESHOLD, BLOOM_USER_THRESHOLD), r: BLOOM_USER_RADIUS };
        if (F) {
            var tIn = (_look && typeof _look.bloomThr === 'number') ? _look.bloomThr : HQ_BLOOM_THRESHOLD;
            return { s: Math.max(bu, 0.42), t: _bloomThrFor(tIn, HQ_BLOOM_THRESHOLD), r: (_look && typeof _look.bloomRadius === 'number') ? _look.bloomRadius : HQ_BLOOM_RADIUS };
        }
        return { s: Math.max(_cur.bloomStr, bu), t: _bloomThrFor(Math.min(_cur.bloomThr, BLOOM_USER_THRESHOLD), BLOOM_USER_THRESHOLD), r: BLOOM_USER_RADIUS };
    }
    function _lkNum(key, base) { return (_look && typeof _look[key] === 'number' && !isNaN(_look[key]) && !_lkOwnNum(key, base)) ? _look[key] : base; }
    function _lkRetro() {
        if (!_look || !_look.retro) return _retro;
        var o = {}; for (var k in _retro) o[k] = _retro[k];
        var _rFree = function (k) { return !_retroOwned[k] && _lkSame(_retro[k], _RETRO_FACTORY[k]); };
        var L = _look.retro, presetOwned = !_rFree('preset');
        for (var k2 in L) if (L[k2] != null && _rFree(k2)) o[k2] = L[k2];
        if (!RETRO_PRESETS[o.preset]) o.preset = _retro.preset;
        /* a preset named by the look re-seeds its own levels / tint unless the look pins them — only while the player has not chosen a preset or moved those sliders */
        if (!presetOwned && L.preset && RETRO_PRESETS[L.preset]) {
            if (L.levels == null && _rFree('levels')) o.levels = RETRO_PRESETS[L.preset].levels;
            if (L.tintAmount == null && _rFree('tintAmount')) o.tintAmount = RETRO_PRESETS[L.preset].tintAmount;
        }
        return o;
    }
    function _lkCin() {
        if (!_look || !_look.cin) return _cin;
        var o = {}; for (var k in _cin) o[k] = _cin[k];
        var L = _look.cin; for (var k2 in L) if (L[k2] != null && !_cinOwned[k2] && _lkSame(_cin[k2], _CIN_FACTORY[k2])) o[k2] = L[k2];
        return o;
    }
    /* what the look is worn over: every key the player owns (for the settings panels' hint + the tests) */
    function getSceneLookOwned() {
        var own = [];
        for (var k in _LK_FACTORY) if (_lkOwnNum(k, k === 'exposure' ? _exposureUser : k === 'bloom' ? BLOOM_USER_STRENGTH : k === 'dof' ? _dofStrength : _nightMood)) own.push(k);
        for (var r in _RETRO_FACTORY) if (_retroOwned[r] || !_lkSame(_retro[r], _RETRO_FACTORY[r])) own.push('retro.' + r);
        for (var c in _CIN_FACTORY) if (_cinOwned[c] || !_lkSame(_cin[c], _CIN_FACTORY[c])) own.push('cin.' + c);
        return own;
    }
    function setSceneLook(look) {
        var next = null;
        if (look && typeof look === 'object') { next = {}; for (var k in look) next[k] = look[k]; }
        _looksOffNow = _sceneLooksOff();
        if (!next && _looksOffNow) next = _LOOK_CLEAN;   // MAP LOOKS OFF: the clean picture, never the shipped grade
        _look = next;
        _applySceneFog();
        _applyRetroUniforms();
        if (_retroPass) _retroPass.enabled = _retroLive();
        _applyCinematicUniforms();
        _applyDofUniforms();
        if (_renderer && _cur) _renderer.toneMappingExposure = _cur.exposure * _expLk() * (_filmic ? FILMIC_EXPOSURE_COMP : 1.0);
    }
    function getSceneLook() { return (_look && !_look._clean) ? _look : null; }
    /* what the screen wears right now (the preference with any look on top) — the settings sheet shows these while Map Looks is off */
    function getWornRetroState() { var R = _lkRetro(), o = {}; for (var k in R) o[k] = R[k]; return o; }
    function getWornCinematicState() { var C = _lkCin(), o = {}; for (var k in C) o[k] = C[k]; return o; }
    // Push the full _retro state (including the active preset's tint/sat/contrast)
    // into the live shader uniforms.
    function _applyRetroUniforms() {
        if (!_retroPass) return;
        var u = _retroPass.material.uniforms;
        var R = _lkRetro();
        var p = RETRO_PRESETS[R.preset] || RETRO_PRESETS.teal;
        u.uPixelSize.value      = R.pixelSize;
        u.uLevels.value         = R.levels;
        u.uDitherStrength.value = R.ditherStrength;
        u.uDitherScale.value    = R.ditherScale;
        u.uTintAmount.value     = R.tintAmount;
        u.uTint.value.set(p.tint[0], p.tint[1], p.tint[2]);
        u.uSaturation.value     = p.saturation;
        u.uLevelsInOut.value.set(p.loIn, p.hiIn);
        u.uGrain.value          = R.grain;
        u.uGradeOn.value        = R.enabled ? 1.0 : 0.0;
    }
    /* THE RETRO PARTS (2026-10-18 — the user: "what if i want pixelate but no dither?"): the pass runs while ANY part is
       on. The Color Grade toggle is the mood grade only; Pixelate (>1), Dither (>0) and Grain (>0) each answer their own
       slider, so pixelate with no dither is Pixelate up + Dither 0. */
    function _retroLive(R) {
        R = R || _lkRetro();
        return !!(R.enabled || R.pixelSize > 1.0 || R.ditherStrength > 0.001 || R.grain > 0.0001);
    }

    // Optional tinted scene fog. Keyed on camera distance, so with the far orbit
    // camera it hazes the whole board uniformly — that's why it's opt-in and the
    // density is player-tunable. Colour follows the active mood preset.
    function _applySceneFog() {
        /* THE FIELD LIGHT (2026-10-18): a fight on a room wears the ROOM's fog (three-renderer.js _fieldGroundDress) — the toggle
           turns that fog on and off; the mood's colour and the density slider are the voxel board's haze and never repaint it */
        /* THE ROOM SETTINGS (2026-10-20): the density slider scales the ROOM's fog (getRetroFogScale: 1 at the factory density), its
           height fog too (ThreeRenderer.setFieldFogScale); the colour stays the room's */
        var _ff = _fieldLight && _fieldLight.fog;
        /* THE BOARD FOG (2026-11-01): Scene Fog OFF keeps the fog object at density 0 instead of taking it off the scene. A fog
           taken off (or put back) rebuilds every lit material: a hitch on WebGL, and on WebGPU the rebuild mid-fight destroyed
           binding buffers still in use ("used in submit while destroyed") and froze the picture — the toggle never came back */
        if (_scene && _ff) {
            if (!_retro.fogEnabled) { if (_scene.fog && _scene.fog.isFogExp2) _scene.fog.density = 0; else _scene.fog = new THREE.FogExp2(_ff.color, 0); }
            else {
                if (!(_scene.fog && _scene.fog.isFogExp2)) _scene.fog = new THREE.FogExp2(_playerFogHex() != null ? _playerFogHex() : _ff.color, _ff.density);
                _scene.fog.density = _ff.density * getRetroFogScale();
            }
            try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.setFieldFogScale) ThreeRenderer.setFieldFogScale(_retro.fogEnabled ? getRetroFogScale() : 0, getRetroFogLift()); } catch (e) {}
        } else if (_scene) {
            if (_retro.fogEnabled) {
                var p = RETRO_PRESETS[_retro.preset] || RETRO_PRESETS.teal;
                if (_scene.fog && _scene.fog.isFogExp2) {
                    _scene.fog.color.setHex(p.fogColor);
                    _scene.fog.density = _retro.fogDensity;
                } else {
                    _scene.fog = new THREE.FogExp2(p.fogColor, _retro.fogDensity);
                }
            } else if (_scene.fog && _scene.fog.isFogExp2) {
                _scene.fog.density = 0;   // THE BOARD FOG: off = no fog drawn, the object stays (no rebuild)
            } else {
                _scene.fog = new THREE.FogExp2((RETRO_PRESETS[_retro.preset] || RETRO_PRESETS.teal).fogColor, 0);
            }
        }
        // Also reach the background: the landmark materials are built fog:false
        // and the sky dome is its own shader, so without this the mood fog would
        // haze the board but leave the far bodies floating crisp against a clear
        // sky. The renderer flips distance-fog on the solid scenery materials AND
        // banks a matching haze along the dome's horizon (thinning toward the
        // zenith, so the stars / sun / moon stay visible overhead). Thickness is
        // derived from the density slider so one control drives the whole effect.
        if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.setHorizonFog) {
            var _fp = RETRO_PRESETS[_retro.preset] || RETRO_PRESETS.teal;
            var _thick = Math.max(0, Math.min(1, _retro.fogDensity / 0.0005));
            ThreeRenderer.setHorizonFog(_retro.fogEnabled, _fp.fogColor, _thick, _retro.fogHorizon);
        }
    }

    var _sunLight = null;
    var _hemiLight = null;
    var _ambientLight = null;
    var _lastCycle = null;

    // HD-2D lighting model: a STRONG warm directional key (the shadow-caster)
    // with a low cool ambient + hemisphere fill, instead of the old flat
    // ambient-1.0 wash. Every cliff face / building now has a lit side and a
    // shade side, which is most of what made the old look read as "flat".
    // Total top-face illumination stays close to the old level so the authored
    // terrain palette still reads correctly.
    var LIGHT_DAY = {

        sunColor:    0xfff0d6,
        sunIntensity: 1.0,
        sunX: -0.55, sunY: 1.05, sunZ: -0.42,

        skyColor:    0x9db8e0,
        groundColor: 0x8a7458,
        hemiIntensity: 0.45,

        ambientColor: 0xccd4e8,
        ambientIntensity: 0.38,
        exposure: 0.98,
        bloomStrength: 0, bloomThreshold: 1.0
    };

    var LIGHT_NIGHT = {

        sunColor:    0x9db4e8,
        sunIntensity: 0.55,
        sunX: 0.4, sunY: 1.1, sunZ: 0.3,

        skyColor:    0x2c3a5e,
        groundColor: 0x1a1826,
        hemiIntensity: 0.28,

        ambientColor: 0x5a66a0,
        ambientIntensity: 0.32,
        exposure: 0.92,
        bloomStrength: 0, bloomThreshold: 1.0
    };

    // ── Night Mood ───────────────────────────────────────────────────────
    // The old night preset barely darkened the scene (exposure 0.98 → 0.92),
    // so nights read as slightly blue days. The DEEP preset below is the
    // moody extreme — a real drop in exposure/fill so torches, wards and
    // spell glow become the light sources — and the pause-menu "Night Mood"
    // slider blends the active night preset between the two (0 = old soft
    // night, 1 = full deep night). The same value also drives the night
    // colour grade in the cinematic pass and scales down the units' emissive
    // self-glow in three-renderer.js (ThreePost.getNightMood).
    var LIGHT_NIGHT_DEEP = {

        sunColor:    0x8ba4e0,
        sunIntensity: 0.38,
        sunX: 0.4, sunY: 1.1, sunZ: 0.3,

        skyColor:    0x1b2745,
        groundColor: 0x0c0b14,
        hemiIntensity: 0.16,

        ambientColor: 0x353f66,
        ambientIntensity: 0.15,
        exposure: 0.68,
        bloomStrength: 0, bloomThreshold: 1.0
    };

    var _nightMood = 0.40;                     // 0..1 pause-menu slider
    var NIGHT_FACTORY = 0.40;
    try {
        var _nmSaved = (typeof localStorage !== 'undefined') ? localStorage.getItem('ew_nightMood') : null;
        if (_nmSaved !== null) {
            var _nmv = parseFloat(_nmSaved);
            if (!isNaN(_nmv)) _nightMood = Math.max(0, Math.min(1, _nmv));
        }
    } catch (e) {}

    // Blend the two night presets by the Night Mood slider. Colours lerp in
    // RGB via THREE.Color so the result feeds _presetToTarget unchanged.
    var _npColA = null, _npColB = null;
    function _nightPreset() {
        var m = _nightMood;
        if (m <= 0) return LIGHT_NIGHT;
        if (!_npColA) { _npColA = new THREE.Color(); _npColB = new THREE.Color(); }
        function mixHex(a, b) {
            _npColA.setHex(a); _npColB.setHex(b);
            _npColA.lerp(_npColB, m);
            return _npColA.getHex();
        }
        function mixNum(a, b) { return a + (b - a) * m; }
        return {
            sunColor: mixHex(LIGHT_NIGHT.sunColor, LIGHT_NIGHT_DEEP.sunColor),
            sunIntensity: mixNum(LIGHT_NIGHT.sunIntensity, LIGHT_NIGHT_DEEP.sunIntensity),
            sunX: LIGHT_NIGHT.sunX, sunY: LIGHT_NIGHT.sunY, sunZ: LIGHT_NIGHT.sunZ,
            skyColor: mixHex(LIGHT_NIGHT.skyColor, LIGHT_NIGHT_DEEP.skyColor),
            groundColor: mixHex(LIGHT_NIGHT.groundColor, LIGHT_NIGHT_DEEP.groundColor),
            hemiIntensity: mixNum(LIGHT_NIGHT.hemiIntensity, LIGHT_NIGHT_DEEP.hemiIntensity),
            ambientColor: mixHex(LIGHT_NIGHT.ambientColor, LIGHT_NIGHT_DEEP.ambientColor),
            ambientIntensity: mixNum(LIGHT_NIGHT.ambientIntensity, LIGHT_NIGHT_DEEP.ambientIntensity),
            exposure: mixNum(LIGHT_NIGHT.exposure, LIGHT_NIGHT_DEEP.exposure),
            bloomStrength: 0, bloomThreshold: 1.0
        };
    }

    // Smoothed 0(day)→1(night) factor for the per-frame night colour grade.
    // Eased in syncLighting alongside the light lerp so the grade fades in
    // with the same cadence as the sun.
    var _nightF = 0;

    var LIGHT_LERP_SPEED = 1.5;

    var _cur = {
        sunR: 1, sunG: 1, sunB: 1, sunInt: 0.3,
        sunDirX: -0.3, sunDirY: 1.4, sunDirZ: -0.2,
        skyR: 0, skyG: 0, skyB: 0,
        gndR: 0, gndG: 0, gndB: 0,
        hemiInt: 0,
        ambR: 1, ambG: 1, ambB: 1, ambInt: 1.0,
        exposure: 1.0,
        bloomStr: 0, bloomThr: 1.0
    };
    var _target = null;
    var _lerpT = 1.0;

    function _presetToTarget(p) {
        var sc = new THREE.Color(p.sunColor);
        var skc = new THREE.Color(p.skyColor);
        var gc = new THREE.Color(p.groundColor);
        var ac = new THREE.Color(p.ambientColor);
        return {
            sunR: sc.r, sunG: sc.g, sunB: sc.b, sunInt: p.sunIntensity,
            sunDirX: p.sunX, sunDirY: p.sunY, sunDirZ: p.sunZ,
            skyR: skc.r, skyG: skc.g, skyB: skc.b,
            gndR: gc.r, gndG: gc.g, gndB: gc.b,
            hemiInt: p.hemiIntensity,
            ambR: ac.r, ambG: ac.g, ambB: ac.b, ambInt: p.ambientIntensity,
            exposure: p.exposure,
            bloomStr: p.bloomStrength, bloomThr: p.bloomThreshold
        };
    }

    function _lerpVal(a, b, t) { return a + (b - a) * t; }

    /* ══ THE SEAMLESS FIELD — THE FIELD LIGHT (2026-09-22) ══
       While an encounter stands on the room it was struck in (three-renderer.js _fieldGroundDress), the battle's day / night
       rig is REPLACED by the room's own: the sun becomes the room's key (colour · intensity · direction — its shadow frame
       is the board's), the hemisphere the room's, the ambient goes (the building has none), the exposure is the building's
       alone (no day preset), the bloom reads as LIGHT (the building's threshold), the night grade / the tilt-shift never
       run and the AO keeps the building's reach — the cut from the walk to the board changes no light. setFieldLight(null)
       hands every dial back. The user: "I don't want the lighting to change, it makes the transition really abrupt". */
    var _fieldLight = null;
    /* THE WHITE DAYLIGHT (2026-11-03): a tile board whose ground is mostly a white sheet runs the day / night rig's sun, hemisphere and
       ambient × this BY DAY (eased out with the night factor; three-renderer.js _boardWhiteDay, from the board's own tiles — never from the screen). A room fight's field light
       carries the room's own rule already (_hqOpenLR), so this scales only the battle rig. 1 = untouched. */
    var _whiteDay = 1;
    function setWhiteDay(k) {
        var v = (+k > 0 && +k <= 1) ? +k : 1;
        if (v === _whiteDay) return;
        _whiteDay = v; _applyCurrent();
    }
    function getWhiteDay() { return _whiteDay; }
    function _whiteDayK() { return 1 - (1 - _whiteDay) * Math.max(0, Math.min(1, 1 - _nightF)); }   // by DAY only: the night rig keeps its moon
    function setFieldLight(o) {
        _fieldLight = (o && typeof o === 'object') ? o : null;
        if (_sunLight) _sunLight.castShadow = (_shadowQuality !== 'off') && !(_fieldLight && _fieldLight.shadow === false);
        _applyCurrent();
    }
    function getFieldLight() { return _fieldLight; }
    function _applyCurrent() {
        var F = _fieldLight;
        if (_sunLight) {
            if (F && F.sun) { _sunLight.color.setHex(F.sun.color != null ? F.sun.color : 0xffffff); _sunLight.intensity = +F.sun.intensity || 0; }
            else { _sunLight.color.setRGB(_cur.sunR, _cur.sunG, _cur.sunB); _sunLight.intensity = _cur.sunInt * _whiteDayK(); }
            var _sdx = (F && F.sun && F.sun.dir) ? F.sun.dir[0] : _cur.sunDirX, _sdy = (F && F.sun && F.sun.dir) ? F.sun.dir[1] : _cur.sunDirY, _sdz = (F && F.sun && F.sun.dir) ? F.sun.dir[2] : _cur.sunDirZ;
            // Direction only (no shadow frame yet): a unit vector aimed at the
            // origin behaves exactly like the old rig. Once setShadowFrame has
            // fitted the board, park the sun a real distance out along that
            // direction so its ortho shadow camera hangs over the battlefield.
            if (_shadowFrame) {
                var _sf = _shadowFrame;
                var _sd = Math.max(_sf.radius * 1.8, 900);
                _sunLight.position.set(_sdx, _sdy, _sdz).normalize().multiplyScalar(_sd);
                _sunLight.position.x += _sf.cx;
                _sunLight.position.z += _sf.cz;
                if (_sunLight.target) {
                    _sunLight.target.position.set(_sf.cx, 0, _sf.cz);
                    _sunLight.target.updateMatrixWorld();
                }
            } else {
                _sunLight.position.set(_sdx, _sdy, _sdz).normalize();
            }
        }
        if (_hemiLight) {
            if (F && F.hemi) { _hemiLight.color.setHex(F.hemi.sky != null ? F.hemi.sky : 0xffffff); _hemiLight.groundColor.setHex(F.hemi.ground != null ? F.hemi.ground : 0x000000); _hemiLight.intensity = +F.hemi.intensity || 0; }
            else {
                _hemiLight.color.setRGB(_cur.skyR, _cur.skyG, _cur.skyB);
                _hemiLight.groundColor.setRGB(_cur.gndR, _cur.gndG, _cur.gndB);
                _hemiLight.intensity = _cur.hemiInt * _whiteDayK();
            }
        }
        if (_ambientLight) {
            if (F) { _ambientLight.intensity = (F.ambient && F.ambient.intensity) ? +F.ambient.intensity : 0; if (F.ambient && F.ambient.color != null) _ambientLight.color.setHex(F.ambient.color); }
            else {
                _ambientLight.color.setRGB(_cur.ambR, _cur.ambG, _cur.ambB);
                _ambientLight.intensity = _cur.ambInt * _whiteDayK();
            }
        }
        if (_renderer) {
            _renderer.toneMappingExposure = (F ? 1 : _cur.exposure) * _expLk() * (_filmic ? FILMIC_EXPOSURE_COMP : 1.0);
        }
        if (_bloomPass) {
            var _bu = _bloomUser(), _bloomOn = _bu > 0;
            _bloomPass.enabled = _bloomOn;
            if (_bloomOn) {
                // floor the env grade (which is 0 by day/night) to the user level
                // so the glow is always visible, and let bright sky-events add to it
                /* THE FIELD LIGHT: the building's bloom (renderScene's rule) — the look's bar as a share of HQ_BLOOM_THRESHOLD, a white wall never glows */
                var _bs = _bloomSteady(!!F);
                _bloomPass.strength  = _bs.s;
                _bloomPass.threshold = _bs.t;
                _bloomPass.radius    = _bs.r;
            }
        }
    }

    /* ══ THE HDR BLOOM — the helpers ══ */
    function _hdrSupported(renderer) {
        try {
            if (typeof window !== 'undefined' && window.EW_NO_HDR_BLOOM) return false;
            if (!THREE.HalfFloatType || !THREE.NoToneMapping || !THREE.ShaderPass) return false;
            var caps = renderer.capabilities || {}, ext = renderer.extensions;
            if (caps.isWebGL2) return !!(ext && ext.get && (ext.get('EXT_color_buffer_float') || ext.get('EXT_color_buffer_half_float')));
            return !!(ext && ext.get && ext.get('OES_texture_half_float') && ext.get('EXT_color_buffer_half_float') && ext.get('OES_texture_half_float_linear'));
        } catch (e) { return false; }
    }
    /* UnrealBloomPass allocates its mip chain as 8-bit — its bright pass would clamp the HDR magnitude it just found. */
    function _hdrBloomTargets(pass) {
        var list = [];
        if (pass.renderTargetBright) list.push(pass.renderTargetBright);
        if (pass.renderTargetsHorizontal) list = list.concat(pass.renderTargetsHorizontal);
        if (pass.renderTargetsVertical) list = list.concat(pass.renderTargetsVertical);
        for (var i = 0; i < list.length; i++) { var t = list[i]; if (!t || !t.texture) continue; t.texture.type = THREE.HalfFloatType; t.dispose(); }
    }
    var _ToneMapShader = {
        uniforms: { tDiffuse: { value: null }, uExposure: { value: 1.0 }, uMode: { value: 1.0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
            'uniform sampler2D tDiffuse; uniform float uExposure; uniform float uMode; varying vec2 vUv;',
            // the target holds sRGB-ENCODED linear light (the materials’ outputEncoding) — the encode is monotonic past 1.0, so decode, grade, re-encode
            'vec3 dec(vec3 c){ return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045)))); }',
            'vec3 enc(vec3 c){ return mix(1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }',
            'vec3 rrt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
            'vec3 aces(vec3 c){',   // three r128 ACESFilmicToneMapping, verbatim
            '  const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));',
            '  const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));',
            '  c *= uExposure / 0.6; c = inM * c; c = rrt(c); c = outM * c; return clamp(c, 0.0, 1.0); }',
            'void main(){ vec4 t = texture2D(tDiffuse, vUv); vec3 lin = dec(max(t.rgb, 0.0));',
            '  vec3 m = (uMode > 0.5) ? aces(lin) : clamp(lin * uExposure, 0.0, 1.0);',
            '  gl_FragColor = vec4(enc(m), t.a); }'
        ].join('\n')
    };
    function _tmSync() {
        if (!_toneMapPass || !_renderer) return;
        var u = _toneMapPass.material.uniforms;
        u.uExposure.value = _renderer.toneMappingExposure;
        u.uMode.value = _filmic ? 1.0 : 0.0;
    }
    /* A direct render into a CSS-px rect of the canvas, tone-mapped: the HDR chain leaves every material linear, so a
       scene drawn straight to the screen (the splitscreen panes) would come out raw — it draws into a canvas-sized
       half-float scratch target with the caller's viewport / scissor and is blitted through the tone map shader into
       the same rect. Without HDR it is a plain renderer.render. rect = { x, y, w, h } in CSS px, y from the BOTTOM. */
    /* THE PANES (2026-10-07, the combo / Entropy Strike splitscreen): each pane draws into a target of ITS OWN size (one per
       size, kept: two panes of a 1 px different width used to share one and reallocate it twice a frame), then is blitted into
       the caller's viewport / scissor. On the classic renderer a pane used to draw straight to the canvas whenever the chain
       has no HDR (always, since R1): three keys a program on the target it draws to (colour space, tone map), so the first
       split screen of a board compiled a canvas twin of every material in view, the freeze at a combo's / a strike's start.
       Drawn into a target like the frame is, the panes use the frame's programs; the blit encodes to the screen. */
    var _paneRTs = {}, _paneN = 0, _paneBlit = null;
    function _paneTarget(w, h, mk) {
        var key = w + 'x' + h, e = _paneRTs[key];
        if (!e) {
            for (var k in _paneRTs) if (_paneN >= 6) { try { _paneRTs[k].rt.dispose(); if (_paneRTs[k].mat) _paneRTs[k].mat.dispose(); } catch (x) {} delete _paneRTs[k]; _paneN--; }
            e = _paneRTs[key] = mk(w, h); _paneN++;
        }
        return e;
    }
    function _paneDrop() {
        for (var k in _paneRTs) { try { _paneRTs[k].rt.dispose(); if (_paneRTs[k].mat) _paneRTs[k].mat.dispose(); } catch (x) {} }
        _paneRTs = {}; _paneN = 0;
    }
    function renderDirect(scene, cam, rect) {
        if (!_renderer || !scene || !cam) return;
        if (_ng) { _ngDirect(scene, cam, rect); return; }   // WEBGPU_PLAN W3
        if (!_ready || !_composer) { _renderer.render(scene, cam); return; }   // no chain: the frame itself draws to the canvas
        var pr = _renderer.getPixelRatio(), size = _renderer.getDrawingBufferSize(new THREE.Vector2());
        var R2 = rect || { x: 0, y: 0, w: size.x / pr, h: size.y / pr };
        var w = Math.max(1, Math.round(R2.w * pr)), h = Math.max(1, Math.round(R2.h * pr));
        var e = _paneTarget(w, h, function (W, H) {
            return { rt: new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType, stencilBuffer: false }) };
        });
        var prevRT = _renderer.getRenderTarget(), prevAuto = _renderer.autoClear;
        try {
            _renderer.setRenderTarget(e.rt);
            _renderer.autoClear = true;
            _renderer.render(scene, cam);
        } finally { _renderer.setRenderTarget(prevRT); _renderer.autoClear = prevAuto; }
        var mat;
        if (_hdr && _toneMapPass) { _tmSync(); mat = _toneMapPass.material; }
        else {
            if (!_paneBlit) _paneBlit = new THREE.ShaderMaterial({
                uniforms: { tDiffuse: { value: null } },
                vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
                fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = texture2D(tDiffuse, vUv);\n#include <colorspace_fragment>\n}',
                depthTest: false, depthWrite: false, toneMapped: false });
            mat = _paneBlit;
        }
        if (!_paneQuad) { _paneQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); _paneQuad.frustumCulled = false; _paneScene = new THREE.Scene(); _paneScene.add(_paneQuad); _paneCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
        _paneQuad.material = mat;
        mat.uniforms.tDiffuse.value = e.rt.texture;
        var ac = _renderer.autoClear; _renderer.autoClear = false;
        try { _renderer.render(_paneScene, _paneCam); }   // the caller's viewport / scissor stand: the blit lands in the same rect
        finally { _renderer.autoClear = ac; mat.uniforms.tDiffuse.value = null; }
    }
    var _paneQuad = null, _paneScene = null, _paneCam = null;

    /* ══ THE CLOSE-UP LOOK (2026-10-18, mondo: "i want it to match the rest of the battle and if i like the cleaner look i can
       always change the settings, it would get confusing having the closeups use different settings") ══
       The split-screen rig (three-renderer.js _ssRenderFrame: the death close-up, the key close-up, the combo page, the Entropy
       Strike panes) drew each pane through renderDirect: the scene and a bare tone map, so a close-up dropped the models'
       pixelation, the tilt shift, the dither / colour depth / mood grade / grain, the CRT and vignette, the AA and the AO,
       and on the node renderer it was even tone-mapped where the battle's frame is not. renderPanes draws them through the
       battle's own chain instead (render()), every setting as the battle has it:
       - ONE pane (a death, the key): the battle's own camera wears the pane's pose for the frame (_camBorrow) and render()
         draws the frame as any battle frame, so the chain's pipelines, AO and render objects are the ones it already has;
       - SEVERAL panes: each pane draws, unchanged, into its rect of one full-size target (the atlas, the format of the
         frame's scene pass), then the chain runs ONCE with that picture as its scene (a quad in front of the borrowed
         camera): the model mask is drawn per pane (_renderPixelMask's rects), the tilt-shift band sits on the panes'
         centre line, the CRT and vignette frame the whole screen. The AO has no depth to read there (the quad is flat).
       The DoF band centres on the pane's subject (the pane's aim is the screen centre). Off: window.EW_BARE_PANES = true. */
    var _paneMode = null, _cb = null, _atlas = null, _pnV2 = null;
    function _camBorrow(main, src) {
        if (!_cb) _cb = { p: new THREE.Vector3(), q: new THREE.Quaternion(), u: new THREE.Vector3() };
        _cb.p.copy(main.position); _cb.q.copy(main.quaternion); _cb.u.copy(main.up);
        _cb.fov = main.fov; _cb.aspect = main.aspect; _cb.near = main.near; _cb.far = main.far; _cb.zoom = main.zoom;
        if (src) {
            main.position.copy(src.position); main.quaternion.copy(src.quaternion); main.up.copy(src.up);
            main.fov = src.fov; main.aspect = src.aspect; main.near = src.near; main.far = src.far; main.zoom = src.zoom;
        }
        main.updateProjectionMatrix(); main.updateMatrixWorld(true);
    }
    function _camGiveBack(main) {
        main.position.copy(_cb.p); main.quaternion.copy(_cb.q); main.up.copy(_cb.u);
        main.fov = _cb.fov; main.aspect = _cb.aspect; main.near = _cb.near; main.far = _cb.far; main.zoom = _cb.zoom;
        main.updateProjectionMatrix(); main.updateMatrixWorld(true);
    }
    function _atlasFor(W, H) {
        var node = !!_renderer.isWebGPURenderer;
        if (_atlas && _atlas.node !== node) { try { _atlas.rt.dispose(); _atlas.mat.dispose(); } catch (e) {} _atlas = null; }
        if (!_atlas) {
            var o = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, type: THREE.HalfFloatType, depthBuffer: true, stencilBuffer: true };   // stencil: the team outlines' mask
            var rt = node ? new ((window.THREE_GPU && window.THREE_GPU.RenderTarget) || THREE.RenderTarget)(W, H, o) : new THREE.WebGLRenderTarget(W, H, o);
            var mat = new THREE.MeshBasicMaterial({ map: rt.texture, depthTest: false, depthWrite: false, fog: false, transparent: true, blending: THREE.NoBlending });
            mat.toneMapped = false;
            var geo = new THREE.PlaneGeometry(1, 1);
            if (node) {   // the node renderer's target rows run top-down and a map samples them as stored: the picture's top is v 0
                var uvA = geo.attributes.uv; for (var ui = 0; ui < uvA.count; ui++) uvA.setY(ui, 1 - uvA.getY(ui));
                uvA.needsUpdate = true;
            }
            var quad = new THREE.Mesh(geo, mat);
            quad.frustumCulled = false;
            var sc = new THREE.Scene(); sc.add(quad);
            _atlas = { node: node, rt: rt, mat: mat, quad: quad, scene: sc, w: W, h: H };
        } else if (_atlas.w !== W || _atlas.h !== H) { _atlas.rt.setSize(W, H); _atlas.w = W; _atlas.h = H; }
        return _atlas;
    }
    /* list: [{ cam, x, y, w, h }] — each pane's posed camera and its rect in canvas CSS px (top-left origin); aim(i) turns the
       billboards to pane i; main: the battle's camera. Returns false when the chain can't draw them (the caller draws bare). */
    function renderPanes(list, aim, main) {
        if (!_renderer || !_scene || !list || !list.length || !main || !_ready || !_composer) return false;
        if (typeof window !== 'undefined' && window.EW_BARE_PANES) return false;
        var r = _renderer;
        if (list.length === 1) {
            if (aim) aim(0);
            _camBorrow(main, list[0].cam);
            _paneMode = { composite: false };
            try { render(main); } finally { _paneMode = null; _camGiveBack(main); }
            return true;
        }
        var node = !!r.isWebGPURenderer, pr = r.getPixelRatio();
        if (node && _ng && _ng.spPanes && !_ng.spPanesBad && !(typeof window !== 'undefined' && window.EW_PANES_ATLAS)) return _renderPanesInPass(list, aim, main);   // THE PANES IN THE FRAME'S OWN PASS
        var ds = r.getDrawingBufferSize(_pnV2 || (_pnV2 = new THREE.Vector2()));
        var W = Math.max(1, ds.x | 0), H = Math.max(1, ds.y | 0);
        var A = _atlasFor(W, H), rt = A.rt;
        var prevRT = r.getRenderTarget(), prevAuto = r.autoClear, prevSc = r.getScissorTest ? r.getScissorTest() : false;
        var bg = _scene.background, pcc = null, pca = 1;
        var rects = [];
        try {
            /* one clear up front (a node draw with autoClear wipes the whole target, whatever the viewport); a colour
               background is that clear's colour, as in the bare split screen */
            if (bg && bg.isColor) { pcc = r.getClearColor(new THREE.Color()); pca = r.getClearAlpha(); r.setClearColor(bg, 1); _scene.background = null; }
            rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); rt.scissorTest = false;
            if (node) r.setScissorTest(false);
            r.setRenderTarget(rt); r.clear();
            if (pcc) r.setClearColor(pcc, pca);
            r.autoClear = false;
            r._ew_paneRender = true;   // THE SPLIT PANES: no render bundles in a pane (three-renderer.js _ewBunSetup's _projectObject)
            for (var i = 0; i < list.length; i++) {
                var L = list[i];
                var x0 = Math.round(L.x * pr), x1 = Math.min(W, Math.round((L.x + L.w) * pr));
                var y0 = Math.round(L.y * pr), y1 = Math.min(H, Math.round((L.y + L.h) * pr));
                var pw = Math.max(1, x1 - x0), ph = Math.max(1, y1 - y0);
                var vy = node ? y0 : H - y0 - ph;   // GL origin bottom-left, the node renderer's top-left
                rects.push({ cam: L.cam, x: x0 / W, y: vy / H, w: pw / W, h: ph / H });
                if (aim) aim(i);
                rt.viewport.set(x0, vy, pw, ph); rt.scissor.set(x0, vy, pw, ph); rt.scissorTest = !node;
                r.setRenderTarget(rt);
                r._ew_paneBit = 1 << i; r._ew_paneCam = L.cam;   // THE PANE'S OWN UNITS (three-renderer.js _ssPaneOut)
                r.render(_scene, L.cam);
            }
        } finally {
            r._ew_paneRender = false; r._ew_paneBit = 0; r._ew_paneCam = null;
            rt.viewport.set(0, 0, W, H); rt.scissor.set(0, 0, W, H); rt.scissorTest = false;
            r.setRenderTarget(prevRT); r.autoClear = prevAuto;
            if (node && r.setScissorTest) r.setScissorTest(prevSc);
            if (pcc) _scene.background = bg;
        }
        /* the picture into the chain: the quad fills the borrowed camera's view at d (fov 90: half-height = d) */
        _camBorrow(main, null);
        try {
            var d = Math.max(2, main.near * 4);
            main.position.set(0, 0, 0); main.quaternion.set(0, 0, 0, 1); main.up.set(0, 1, 0);
            main.fov = 90; main.aspect = W / H; main.zoom = 1;
            main.updateProjectionMatrix(); main.updateMatrixWorld(true);
            A.quad.position.set(0, 0, -d); A.quad.scale.set(2 * d * main.aspect, 2 * d, 1); A.quad.updateMatrixWorld(true);
            var rowY = {}; for (var ri = 0; ri < rects.length; ri++) rowY[Math.round(rects[ri].y * 100)] = 1;
            _paneMode = { composite: true, scene: A.scene, panes: rects, rows: Object.keys(rowY).length };
            render(main);
        } finally { _paneMode = null; _camGiveBack(main); }
        return true;
    }

    /* ══ THE PANES IN THE FRAME'S OWN PASS (2026-12-04, the steady 60 FPS thread, piece 8; mondo: "Some spells are still laggy,
       especially combos and entropy strikes" + "the game completely freezing"; his own play through the perf beacon: the first
       Entropy Strike a 4.2 s dip with a 1,287 ms frame, "pane: classic draws" 767 ms; a repeat strike 13.6 ms of game code a
       frame and 28.5 ms a frame outside it) ══
       Several panes drew each through ITS OWN camera into the atlas, outside the chain. The renderer keeps what it prepares
       (a piece's draw record, its pipeline, a room group's recording) per pass and per camera object, so for the panes it
       prepared the whole room again, the slow way: no recordings (every piece of the room drawn one by one in every pane,
       every frame) and no late look (each new shader and pipeline built inside the frame: the freeze at the first strike).
       Now the panes are drawn INSIDE the chain's own scene pass, by the battle's OWN camera wearing each pane's pose in
       turn, each in its rect of the pass's target: the same pass, the same camera object, the same scene as any battle
       frame, so the renderer finds everything it already prepared (the recordings replay, nothing is built for a pane),
       and a new look (the strike's own effect) comes in the late way as in any frame. The chain then runs once over that
       picture as before; the old picture's quad wrote no depth, so the chain read the far plane under every pixel, and the
       pass's depth is cleared after the panes to give it the same (the AO, the ink and the sky's rays see what they saw). The single pane (a death, the key) is
       as before. Old way: window.EW_PANES_ATLAS = true (live). three-renderer.js: `_ew_paneMore` (the frame's ticks run in
       the first pane only), _ssRenderFrame (the frame's one matrix walk). */
    function _camPose(main, src) {
        main.position.copy(src.position); main.quaternion.copy(src.quaternion); main.up.copy(src.up);
        main.fov = src.fov; main.aspect = src.aspect; main.near = src.near; main.far = src.far; main.zoom = src.zoom;
        main.updateProjectionMatrix(); main.updateMatrixWorld(true);
    }
    /* the chain's own pose while it runs over the panes' picture (as the atlas's quad was seen: fov 90 from the origin) */
    function _camChainPose(main, W, H) {
        main.position.set(0, 0, 0); main.quaternion.set(0, 0, 0, 1); main.up.set(0, 1, 0);
        main.fov = 90; main.aspect = W / H; main.zoom = 1; main.near = _cb.near; main.far = _cb.far;
        main.updateProjectionMatrix(); main.updateMatrixWorld(true);
    }
    function _renderPanesInPass(list, aim, main) {
        var r = _renderer, pr = r.getPixelRatio();
        var ds = r.getDrawingBufferSize(_pnV2 || (_pnV2 = new THREE.Vector2()));
        var W = Math.max(1, ds.x | 0), H = Math.max(1, ds.y | 0);
        var rects = [], px = [], rowY = {};
        for (var i = 0; i < list.length; i++) {
            var L = list[i];
            var x0 = Math.round(L.x * pr), x1 = Math.min(W, Math.round((L.x + L.w) * pr));
            var y0 = Math.round(L.y * pr), y1 = Math.min(H, Math.round((L.y + L.h) * pr));
            var pw = Math.max(1, x1 - x0), ph = Math.max(1, y1 - y0);
            rects.push({ cam: L.cam, x: x0 / W, y: y0 / H, w: pw / W, h: ph / H });   // (the node renderer's rows run top-down)
            px.push({ x: x0, y: y0, w: pw, h: ph });
            rowY[Math.round(y0 / H * 100)] = 1;
        }
        var IP = { list: list, aim: aim, main: main, px: px, W: W, H: H, drawn: false };
        _camBorrow(main, null);
        try {
            _camChainPose(main, W, H);
            _paneMode = { composite: true, scene: null, panes: rects, rows: Object.keys(rowY).length, inPass: IP };
            render(main);
        } finally { _paneMode = null; _camGiveBack(main); }
        if (!IP.drawn && _ng) {   // the pass did not ask for its scene this frame: the old way from the next frame on
            _ng.spPanesBad = true;
            console.warn('[ThreePost] the panes were not drawn in the scene pass; back to the atlas');
        }
        _paneStat.frames++; _paneStat.panes += list.length;
        return true;
    }
    var _paneStat = { frames: 0, panes: 0, draws: 0 };
    /* the scene pass's one draw of the scene, taken once: one draw a pane */
    function _panesDrawInPass(pass, spUb, frame, IP) {
        var r = frame.renderer, rr = r.render, taken = false;
        r.render = function (sc, cam) {
            if (taken || sc !== pass.scene || cam !== IP.main) return rr.apply(this, arguments);
            taken = true; r.render = rr;
            var rt = pass.renderTarget, main = IP.main, L = IP.list, PX = IP.px, kx = rt.width / IP.W, ky = rt.height / IP.H;
            var ac = r.autoClear, st = r.getScissorTest ? r.getScissorTest() : false;
            try {
                if (st) r.setScissorTest(false);   // (a node draw's viewport bounds it; the first pane's clear is the whole target's)
                for (var i = 0; i < L.length; i++) {
                    if (IP.aim) IP.aim(i);
                    _camPose(main, L[i].cam);
                    var q = PX[i], vx = Math.round(q.x * kx), vy = Math.round(q.y * ky), vw = Math.max(1, Math.round(q.w * kx)), vh = Math.max(1, Math.round(q.h * ky));
                    rt.viewport.set(vx, vy, vw, vh); rt.scissor.set(vx, vy, vw, vh);
                    r._ew_paneIn = true; r._ew_paneMore = i > 0;   // (three-renderer.js _ewGpuCompat: the frame's ticks and the whole-target clear are the first pane's)
                    r._ew_paneBit = 1 << i; r._ew_paneCam = main;   // THE PANE'S OWN UNITS (three-renderer.js _ssPaneOut)
                    if (i > 0) r.autoClear = false;
                    rr.call(r, sc, main);
                    _paneStat.draws++;
                }
                IP.drawn = true;
            } finally {
                r._ew_paneIn = false; r._ew_paneMore = false; r._ew_paneBit = 0; r._ew_paneCam = null; r.autoClear = ac;
                rt.viewport.set(0, 0, rt.width, rt.height); rt.scissor.set(0, 0, rt.width, rt.height);
                if (st) r.setScissorTest(true);
                _camChainPose(main, IP.W, IP.H);
            }
            /* the chain's depth, as it was: the old picture's quad wrote no depth, so the chain read the pass's clear value (the
               far plane) under every pixel. The panes' own depth would be read through the chain's camera, which drew none of
               them, so it is cleared after them (measured: a depth cleared to the quad's own distance made the grass of a
               close-up twice as contrasty as the old way's, the chain's dither and ink taking every pixel for a near one) */
            try { r.clear(false, true, false); } catch (eD) {}
        };
        try { return spUb.call(pass, frame); } finally { r.render = rr; }
    }

    function _initLighting(scene) {

        _sunLight = new THREE.DirectionalLight(0xfff0d6, 1.0);
        _sunLight.position.set(-0.55, 1.05, -0.42).normalize();
        scene.add(_sunLight);
        scene.add(_sunLight.target);
        _sunLight.castShadow = (_shadowQuality !== 'off');
        _sunLight.shadow.mapSize.width = _sunLight.shadow.mapSize.height =
            SHADOW_MAP_SIZE[_shadowQuality] || SHADOW_MAP_SIZE.high;
        _sunLight.shadow.bias = -0.0004;
        _sunLight.shadow.normalBias = 3.0;   // world px — kills acne on the flat cube faces

        _hemiLight = new THREE.HemisphereLight(0x9db8e0, 0x8a7458, 0.45);
        scene.add(_hemiLight);

        _ambientLight = new THREE.AmbientLight(0xccd4e8, 0.38);
        scene.add(_ambientLight);

        _target = _presetToTarget(LIGHT_DAY);

        for (var k in _target) _cur[k] = _target[k];
        _lerpT = 1.0;
        _lastCycle = 'day';
        _applyCurrent();
    }

    /* §4.2 shadow gating (three-renderer.js): true while the day/night grade
       is still easing — the sun is moving, so shadow maps must re-render. */
    function isLightingEasing() { return _lerpT < 1.0; }

    function syncLighting() {
        if (!_sunLight) return;

        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';

        if (cycle !== _lastCycle) {
            _lastCycle = cycle;
            _target = _presetToTarget(cycle === 'night' ? _nightPreset() : LIGHT_DAY);
            _lerpT = 0;
        }

        // Night factor for the colour grade — eased every frame (not gated on
        // _lerpT) so mid-match flips always converge even if the light lerp
        // was interrupted by a preset re-target.
        var _nfTarget = (cycle === 'night') ? 1 : 0;
        _nightF += (_nfTarget - _nightF) * Math.min(1, LIGHT_LERP_SPEED * 0.016 * 1.4);
        if (Math.abs(_nightF - _nfTarget) < 0.002) _nightF = _nfTarget;

        if (_lerpT < 1.0) {

            _lerpT = Math.min(1.0, _lerpT + LIGHT_LERP_SPEED * 0.016);
            var t = _lerpT * _lerpT * (3 - 2 * _lerpT);
            for (var k in _target) {
                _cur[k] = _lerpVal(_cur[k], _target[k], t);
            }

            if (_lerpT >= 1.0) {
                for (var k in _target) _cur[k] = _target[k];
            }
            _applyCurrent();
        }
    }

    // ── Sun shadow rig ───────────────────────────────────────────────────
    // Fit the sun's ortho shadow camera to the board. Called by the renderer
    // whenever the terrain rebuilds (board size / tile size changes).
    // cx/cz = board centre (world px), radius = half the board diagonal + margin.
    function setShadowFrame(cx, cz, radius) {
        _shadowFrame = { cx: cx, cz: cz, radius: radius };
        if (!_sunLight) return;
        var sc = _sunLight.shadow.camera;
        var r = radius * 1.12;
        sc.left = -r; sc.right = r; sc.top = r; sc.bottom = -r;
        sc.near = 1;
        sc.far = Math.max(radius * 1.8, 900) + radius * 2.5;
        sc.updateProjectionMatrix();
        _applyCurrent();   // repark the sun over the new frame
        try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.markShadowsDirty) ThreeRenderer.markShadowsDirty(); } catch (e) {}
    }

    // Every material bakes tone mapping + shadow defines into its program, so
    // flipping either at runtime needs a recompile sweep.
    function _recompileSceneMaterials() {
        if (!_scene) return;
        _scene.traverse(function (o) {
            if (!o.material) return;
            if (Array.isArray(o.material)) {
                for (var i = 0; i < o.material.length; i++) o.material[i].needsUpdate = true;
            } else {
                o.material.needsUpdate = true;
            }
        });
    }

    function setShadowQuality(q) {
        if (q !== 'off' && q !== 'low' && q !== 'high') return;
        _shadowQuality = q;
        var on = (q !== 'off');
        if (_renderer) _renderer.shadowMap.enabled = on;
        if (_sunLight) {
            _sunLight.castShadow = on;
            if (on) {
                var size = SHADOW_MAP_SIZE[q] || SHADOW_MAP_SIZE.high;
                if (_sunLight.shadow.mapSize.width !== size) {
                    _sunLight.shadow.mapSize.width = _sunLight.shadow.mapSize.height = size;
                    if (_sunLight.shadow.map) { _sunLight.shadow.map.dispose(); _sunLight.shadow.map = null; }
                }
            }
        }
        _recompileSceneMaterials();
        /* the gated depth pass (§4.2) must re-render at the new size/state */
        try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.markShadowsDirty) ThreeRenderer.markShadowsDirty(); } catch (e) {}
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_shadows', q); } catch (e) {}
        /* the walk's key light arms its own map from this tier (three-renderer.js _hqShadowArm) — re-arm it now, or Off / Low only
           reached the room after the next door (2026-10-18) */
        try { if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.hq && ThreeRenderer.hq.polishApply) ThreeRenderer.hq.polishApply(); } catch (e) {}
    }
    function getShadowQuality() { return _shadowQuality; }

    // Yaw (rotation.y) that faces a vertical plane's normal toward the sun —
    // used by the renderer's per-unit shadow-proxy planes so a billboard
    // sprite always casts its full silhouette regardless of the free camera.
    function getSunAzimuth() { return Math.atan2(_cur.sunDirX, _cur.sunDirZ); }

    // ── Night Mood API ───────────────────────────────────────────────────
    // 0 = the old soft night, 1 = deep moody night. Re-targets the light lerp
    // immediately when changed mid-night so the slider feels live.
    function setNightMood(v) {
        var s = parseFloat(v);
        if (isNaN(s)) return;
        _nightMood = Math.max(0, Math.min(1, s));
        if (_lastCycle === 'night') {
            _target = _presetToTarget(_nightPreset());
            _lerpT = 0;
        }
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_nightMood', String(_nightMood)); } catch (e) {}
    }
    function getNightMood() { return _nightMood; }

    function setFilmicTone(enabled) {
        _filmic = !!enabled;
        if (_renderer) {
            if (!_hdr && !_ng) _renderer.toneMapping = _filmic ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;   // (the node chain tone-maps itself: _ngTone)   // THE HDR BLOOM: the tone map pass reads _filmic itself
            _renderer.toneMappingExposure = _cur.exposure * _expLk() * (_filmic ? FILMIC_EXPOSURE_COMP : 1.0);
        }
        if (!_hdr && !_ng) _recompileSceneMaterials();
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_filmicTone', _filmic ? '1' : '0'); } catch (e) {}
    }
    function isFilmicTone() { return _filmic; }

    // ── Tilt-shift DoF API ───────────────────────────────────────────────
    function _applyDofUniforms() {
        var _ds = _lkNum('dof', _dofStrength);
        var on = _ds > 0.01;
        var amt = DOF_MAX_BLUR_PX * _ds;
        if (_dofPassH) {
            _dofPassH.enabled = on;
            _dofPassH.material.uniforms['uAmount'].value = amt;
        }
        if (_dofPassV) {
            _dofPassV.enabled = on;
            _dofPassV.material.uniforms['uAmount'].value = amt;
        }
    }
    function setDofStrength(v) {
        var s = parseFloat(v);
        if (isNaN(s)) return;
        _dofStrength = Math.max(0, Math.min(1, s));
        _applyDofUniforms();
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_dofStrength', String(_dofStrength)); } catch (e) {}
    }
    function getDofStrength() { return _dofStrength; }

    // Track the camera's focal point: project it to screen space and slide the
    // sharp band there (damped, so cinematic pans don't snap the blur around).
    /* `focusAt` (renderScene's opts.focus, 2026-10-18): a world point to hold sharp in a scene the battle camera does not drive
       (the walk: the walker); a frame with none reads the battle camera's focal point */
    var _dofProjVec = null;
    function _dofFocusAt(v) {
        if (!_dofPassH || !_dofPassH.enabled) return;
        _dofFocusCur = v;
        _dofPassH.material.uniforms['uFocus'].value = v;
        if (_dofPassV) _dofPassV.material.uniforms['uFocus'].value = v;
    }
    function _updateDofFocus(cam, focusAt) {
        if (!_dofPassH || !_dofPassH.enabled || !cam) return;
        var focal = focusAt || ((typeof ThreeCamera !== 'undefined' && ThreeCamera.getFocalWorld)
                  ? ThreeCamera.getFocalWorld() : null);
        var target = 0.5;
        if (focal) {
            if (!_dofProjVec) _dofProjVec = new THREE.Vector3();
            _dofProjVec.set(focal.x, focal.y, focal.z).project(cam);
            if (_dofProjVec.z > -1 && _dofProjVec.z < 1) {
                target = Math.max(0.22, Math.min(0.82, _dofProjVec.y * 0.5 + 0.5));
            }
        }
        _dofFocusCur += (target - _dofFocusCur) * 0.12;
        _dofPassH.material.uniforms['uFocus'].value = _dofFocusCur;
        if (_dofPassV) _dofPassV.material.uniforms['uFocus'].value = _dofFocusCur;
    }

    var _wardLights = [];
    var _wardLightGroup = null;

    var WARD_LIGHT_COLOR_DAY   = 0xff9944;
    var WARD_LIGHT_COLOR_NIGHT = 0xff8833;
    var WARD_LIGHT_INTENSITY_DAY   = 0.6;
    var WARD_LIGHT_INTENSITY_NIGHT = 1.4;
    var WARD_LIGHT_DISTANCE   = 384;
    var WARD_LIGHT_DECAY      = 1.5;

    function rebuildWardLights(wards, tileTopYFn, tileSize) {
        if (!_scene) return;
        var ts = tileSize || 128;

        if (!_wardLightGroup) {
            _wardLightGroup = new THREE.Group();
            _wardLightGroup.name = 'wardLights';
            _scene.add(_wardLightGroup);
        }

        for (var i = 0; i < _wardLights.length; i++) {
            var entry = _wardLights[i];
            _wardLightGroup.remove(entry.light);
            if (entry.light.dispose) entry.light.dispose();
            if (entry.mesh) {
                _wardLightGroup.remove(entry.mesh);
                if (entry.mesh.geometry) entry.mesh.geometry.dispose();
                if (entry.mesh.material) entry.mesh.material.dispose();
            }
        }
        _wardLights = [];

        if (!wards || !wards.length) return;

        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var isNight = (cycle === 'night');
        var lightColor = isNight ? WARD_LIGHT_COLOR_NIGHT : WARD_LIGHT_COLOR_DAY;
        var lightIntensity = isNight ? WARD_LIGHT_INTENSITY_NIGHT : WARD_LIGHT_INTENSITY_DAY;

        for (var i = 0; i < wards.length; i++) {
            var w = wards[i];
            var topY = tileTopYFn(w.x, w.y);
            var worldX = w.x * ts + ts / 2;
            var worldZ = w.y * ts + ts / 2;
            var worldY = topY + ts * 0.4;

            var pl = new THREE.PointLight(lightColor, lightIntensity, WARD_LIGHT_DISTANCE, WARD_LIGHT_DECAY);
            pl.position.set(worldX, worldY, worldZ);
            pl._ew_wardLight = true; pl._ew_keepLight = true;   // a ward's light is the spell's (THE LAMPS OFF keeps it)
            _wardLightGroup.add(pl);

            // Light only — no glow plane here. The old untextured additive quad
            // read as a glowing BOX floating on the ward; the visible halo is
            // now the renderer's radial glow sprite on the ward torch itself
            // (see _buildWardTorch in three-renderer.js).
            _wardLights.push({ light: pl, mesh: null, x: w.x, y: w.y });
        }
    }

    function _updateWardLights() {
        if (_wardLights.length === 0) return;
        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var isNight = (cycle === 'night');
        var baseIntensity = isNight ? WARD_LIGHT_INTENSITY_NIGHT : WARD_LIGHT_INTENSITY_DAY;
        var baseGlowOpacity = isNight ? 0.7 : 0.35;
        var now = performance.now() * 0.001;

        for (var i = 0; i < _wardLights.length; i++) {
            var entry = _wardLights[i];

            var flicker = 1.0
                + 0.08 * Math.sin(now * 6.3 + i * 1.7)
                + 0.05 * Math.sin(now * 13.1 + i * 3.2)
                + 0.03 * Math.sin(now * 2.1 + i * 5.0);
            entry.light.intensity = baseIntensity;   // STEADY (mondo 11-29: no light breathes on a timer)
            entry.light.color.set(isNight ? WARD_LIGHT_COLOR_NIGHT : WARD_LIGHT_COLOR_DAY);
            if (entry.mesh) {
                entry.mesh.material.opacity = baseGlowOpacity;
            }
        }
    }

    // ── Street lamp lights (Entropy Vale) ───────────────────────────────
    // Warm flickering point-lights crowning the street lamps that line the
    // battlefield — same authored behaviour as the ward/lava lights: dim by day,
    // bright at night, with an additive glow plane and a subtle flame flicker.
    var _streetLampLights = [];
    var _streetLampGroup = null;

    var LAMP_LIGHT_COLOR_DAY   = 0xffcf8a;
    var LAMP_LIGHT_COLOR_NIGHT = 0xffb84d;
    var LAMP_LIGHT_INTENSITY_DAY   = 0.35;
    var LAMP_LIGHT_INTENSITY_NIGHT = 1.6;
    var LAMP_LIGHT_DISTANCE   = 300;
    var LAMP_LIGHT_DECAY      = 1.5;
    /* Real point-lights are the single most expensive thing a lamp adds —
       every extra light multiplies per-fragment shading cost across the WHOLE
       frame (and a changed light count recompiles every shader in the scene).
       The lanterns already read as lit from their self-lit glass + additive
       halo, so only a few of them need to genuinely throw light. Override via
       window.EW_LAMP_LIGHT_MAX (0 disables them entirely). */
    var LAMP_LIGHT_MAX = 3;

    // heads: [{ wx, wy, wz }] world positions of each lantern. Point-lights only —
    // the visible bloom halo is the renderer's _hzGlowCore sprite at each head
    // (this mirrors the lava lights, which likewise contribute light, not glow).
    function rebuildStreetLampLights(heads, tileSize) {
        if (!_scene) return;

        if (!_streetLampGroup) {
            _streetLampGroup = new THREE.Group();
            _streetLampGroup.name = 'streetLampLights';
            _scene.add(_streetLampGroup);
        }

        for (var i = 0; i < _streetLampLights.length; i++) {
            var entry = _streetLampLights[i];
            _streetLampGroup.remove(entry.light);
            if (entry.light.dispose) entry.light.dispose();
        }
        _streetLampLights = [];

        if (!heads || !heads.length) return;

        /* Budget the REAL lights (see LAMP_LIGHT_MAX above): stride-pick a
           handful spread across the lamp line-up; every other lantern keeps
           its (free) self-lit glow but throws no light. */
        var maxLights = (typeof window !== 'undefined' && window.EW_LAMP_LIGHT_MAX != null)
            ? Math.max(0, window.EW_LAMP_LIGHT_MAX | 0) : LAMP_LIGHT_MAX;
        if (maxLights <= 0) return;
        var picked = heads;
        if (heads.length > maxLights) {
            picked = [];
            var stride = heads.length / maxLights;
            for (var pi = 0; pi < maxLights; pi++) picked.push(heads[Math.floor(pi * stride)]);
        }

        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var isNight = (cycle === 'night');
        var lightColor = isNight ? LAMP_LIGHT_COLOR_NIGHT : LAMP_LIGHT_COLOR_DAY;
        var lightIntensity = isNight ? LAMP_LIGHT_INTENSITY_NIGHT : LAMP_LIGHT_INTENSITY_DAY;

        for (var i = 0; i < picked.length; i++) {
            var hd = picked[i];

            var pl = new THREE.PointLight(lightColor, lightIntensity, LAMP_LIGHT_DISTANCE, LAMP_LIGHT_DECAY);
            pl.position.set(hd.wx, hd.wy, hd.wz);
            pl._ew_lampLight = true;
            _streetLampGroup.add(pl);

            _streetLampLights.push({ light: pl });
        }
    }

    function _updateStreetLampLights() {
        if (_streetLampLights.length === 0) return;
        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var isNight = (cycle === 'night');
        var baseIntensity = isNight ? LAMP_LIGHT_INTENSITY_NIGHT : LAMP_LIGHT_INTENSITY_DAY;
        var now = performance.now() * 0.001;

        for (var i = 0; i < _streetLampLights.length; i++) {
            var entry = _streetLampLights[i];
            var flicker = 1.0
                + 0.06 * Math.sin(now * 5.7 + i * 1.9)
                + 0.04 * Math.sin(now * 11.3 + i * 3.7)
                + 0.02 * Math.sin(now * 1.9 + i * 4.4);
            entry.light.intensity = baseIntensity;   // STEADY (mondo 11-29: no light breathes on a timer)
            entry.light.color.set(isNight ? LAMP_LIGHT_COLOR_NIGHT : LAMP_LIGHT_COLOR_DAY);
        }
    }

    var _lavaLights = [];
    var _lavaLightGroup = null;
    var MAX_LAVA_LIGHTS = 4;

    var LAVA_LIGHT_COLOR       = 0xff4411;
    var LAVA_LIGHT_COLOR_NIGHT = 0xff3308;
    var LAVA_LIGHT_INTENSITY_DAY   = 0.7;
    var LAVA_LIGHT_INTENSITY_NIGHT = 2.2;
    var LAVA_LIGHT_BASE_DISTANCE   = 320;
    var LAVA_LIGHT_DECAY       = 1.6;

    function _clusterLavaTiles(tiles, ts, tileTopYFn) {
        var n = tiles.length;
        if (n === 0) return [];

        var k = Math.min(MAX_LAVA_LIGHTS, Math.max(1, Math.ceil(n / 6)));

        var centroids = [];
        for (var c = 0; c < k; c++) {
            var idx = Math.floor(c * n / k);
            var t = tiles[idx];
            centroids.push({ wx: t.x * ts + ts / 2, wz: t.y * ts + ts / 2 });
        }

        var assignments = new Array(n);
        for (var iter = 0; iter < 3; iter++) {

            for (var i = 0; i < n; i++) {
                var t = tiles[i];
                var tx = t.x * ts + ts / 2, tz = t.y * ts + ts / 2;
                var best = 0, bestD = Infinity;
                for (var c = 0; c < k; c++) {
                    var dx = tx - centroids[c].wx, dz = tz - centroids[c].wz;
                    var d = dx * dx + dz * dz;
                    if (d < bestD) { bestD = d; best = c; }
                }
                assignments[i] = best;
            }

            for (var c = 0; c < k; c++) {
                var sx = 0, sz = 0, cnt = 0;
                for (var i = 0; i < n; i++) {
                    if (assignments[i] === c) {
                        var t = tiles[i];
                        sx += t.x * ts + ts / 2;
                        sz += t.y * ts + ts / 2;
                        cnt++;
                    }
                }
                if (cnt > 0) { centroids[c].wx = sx / cnt; centroids[c].wz = sz / cnt; }
            }
        }

        var results = [];
        for (var c = 0; c < k; c++) {
            var sumY = 0, cnt = 0, maxDist = 0;
            for (var i = 0; i < n; i++) {
                if (assignments[i] !== c) continue;
                var t = tiles[i];
                sumY += tileTopYFn(t.x, t.y);
                cnt++;
                var dx = (t.x * ts + ts / 2) - centroids[c].wx;
                var dz = (t.y * ts + ts / 2) - centroids[c].wz;
                var d = Math.sqrt(dx * dx + dz * dz);
                if (d > maxDist) maxDist = d;
            }
            if (cnt > 0) {
                results.push({
                    wx: centroids[c].wx,
                    wy: sumY / cnt + ts * 0.2,
                    wz: centroids[c].wz,
                    count: cnt,
                    radius: maxDist
                });
            }
        }
        return results;
    }

    function rebuildLavaLights(lavaTiles, tileTopYFn, tileSize) {
        if (!_scene) return;
        var ts = tileSize || 128;

        if (!_lavaLightGroup) {
            _lavaLightGroup = new THREE.Group();
            _lavaLightGroup.name = 'lavaLights';
            _scene.add(_lavaLightGroup);
        }

        for (var i = 0; i < _lavaLights.length; i++) {
            var entry = _lavaLights[i];
            _lavaLightGroup.remove(entry.light);
            if (entry.light.dispose) entry.light.dispose();
        }
        _lavaLights = [];

        if (!lavaTiles || !lavaTiles.length) return;

        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var isNight = (cycle === 'night');
        var lightColor = isNight ? LAVA_LIGHT_COLOR_NIGHT : LAVA_LIGHT_COLOR;
        var baseIntensity = isNight ? LAVA_LIGHT_INTENSITY_NIGHT : LAVA_LIGHT_INTENSITY_DAY;

        var clusters = _clusterLavaTiles(lavaTiles, ts, tileTopYFn);

        for (var i = 0; i < clusters.length; i++) {
            var cl = clusters[i];

            var intScale = Math.min(2.0, 1.0 + cl.count * 0.08);
            var dist = LAVA_LIGHT_BASE_DISTANCE + cl.radius + ts * 0.5;

            var pl = new THREE.PointLight(lightColor, baseIntensity * intScale, dist, LAVA_LIGHT_DECAY);
            pl.position.set(cl.wx, cl.wy, cl.wz);
            _lavaLightGroup.add(pl);

            _lavaLights.push({ light: pl });
        }
    }

    function _updateLavaLights() {
        if (_lavaLights.length === 0) return;
        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var isNight = (cycle === 'night');
        var baseIntensity = isNight ? LAVA_LIGHT_INTENSITY_NIGHT : LAVA_LIGHT_INTENSITY_DAY;
        var now = performance.now() * 0.001;

        for (var i = 0; i < _lavaLights.length; i++) {
            var entry = _lavaLights[i];
            var flicker = 1.0
                + 0.10 * Math.sin(now * 1.7 + i * 2.3)
                + 0.05 * Math.sin(now * 4.1 + i * 1.1);
            entry.light.intensity = baseIntensity;   // STEADY (mondo 11-29: no light breathes on a timer)
            entry.light.color.set(isNight ? LAVA_LIGHT_COLOR_NIGHT : LAVA_LIGHT_COLOR);
        }
    }

    var _unitLights = [];
    var _unitLightsSrc = null;   // the units array the lamps last resolved against
    var _unitLightGroup = null;
    var _unitLightSurfaceFn = null;
    var _unitLightTileSize = 128;

    var UNIT_LIGHT_COLOR           = 0xffe0a0;
    var UNIT_LIGHT_INTENSITY_DAY   = 0.45;
    var UNIT_LIGHT_INTENSITY_NIGHT = 1.7;
    var UNIT_LIGHT_DISTANCE        = 320;
    var UNIT_LIGHT_DECAY           = 1.6;
    var UNIT_LIGHT_HEIGHT          = 64;
    /* 💗 THE NEON SIGN GIRL (2026-12-03): her lamp is pink and brighter (she IS the light), steady (no timed flicker, mondo
       11-29); dark (0) while she is invisible (Flicker) so the light never gives her away. */
    var NEON_SIGN_LIGHT_COLOR      = 0xff3fae;

    function rebuildUnitLights(units, unitSurfaceYFn, tileSize) {
        if (!_scene) return;
        var ts = tileSize || 128;
        _unitLightSurfaceFn = unitSurfaceYFn;
        _unitLightTileSize = ts;

        if (!_unitLightGroup) {
            _unitLightGroup = new THREE.Group();
            _unitLightGroup.name = 'unitLights';
            _scene.add(_unitLightGroup);
        }

        for (var i = 0; i < _unitLights.length; i++) {
            _unitLightGroup.remove(_unitLights[i].light);
            if (_unitLights[i].light.dispose) _unitLights[i].light.dispose();
        }
        _unitLights = [];

        if (!units || !units.length) return;

        // Lights exist day AND night — day is a faint warm presence, night is the
        // real torch glow. Intensity is set per-frame in _updateUnitLights so a
        // mid-match day↔night flip doesn't need a structural rebuild to show up.
        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var baseIntensity = (cycle === 'night') ? UNIT_LIGHT_INTENSITY_NIGHT : UNIT_LIGHT_INTENSITY_DAY;

        /* THE STEADY LIGHT LIST (2026-10-07, the online frame-rate pass): a fallen unit keeps its lamp at intensity 0
           (_updateUnitLights) instead of leaving the list — WebGL keys every lit program on the point-light COUNT, so each
           death or respawn recompiled every lit material in the scene mid-fight (a hitch on every kill) */
        for (var i = 0; i < units.length; i++) {
            var u = units[i];
            if (!u) continue;

            var surfY = (u.dead || u._dying) ? 0 : unitSurfaceYFn(u);
            var pl = new THREE.PointLight(u.race === 'neon sign girl' ? NEON_SIGN_LIGHT_COLOR : UNIT_LIGHT_COLOR, baseIntensity, UNIT_LIGHT_DISTANCE, UNIT_LIGHT_DECAY);   // 💗 THE NEON SIGN GIRL: her lamp is her own pink
            pl.position.set(u.x * ts + ts / 2, surfY + UNIT_LIGHT_HEIGHT, u.y * ts + ts / 2);
            if (u.race === 'neon sign girl') pl._ew_keepLight = true;   // THE LAMPS OFF: her pink is her look; every other unit's lamp goes
            _unitLightGroup.add(pl);
            _unitLights.push({ light: pl, unit: u, unitId: u.id });
        }
        _unitLightsSrc = units;
    }

    function _updateUnitLights() {
        if (_unitLights.length === 0) return;
        var cycle = (document.body && document.body.dataset && document.body.dataset.cycle) || 'day';
        var baseIntensity = (cycle === 'night') ? UNIT_LIGHT_INTENSITY_NIGHT : UNIT_LIGHT_INTENSITY_DAY;
        var ts = _unitLightTileSize;
        var now = performance.now() * 0.001;
        /* the online guest swaps every unit object on each snapshot: read the LIVE unit by id (the lamp held the first
           object it saw and stayed on its old tile, lit, after the unit moved or fell) */
        var liveUnits = (window._gameState && window._gameState.units) || null;
        if (liveUnits && liveUnits !== _unitLightsSrc) {
            _unitLightsSrc = liveUnits;
            for (var li = 0; li < _unitLights.length; li++) {
                var lid = _unitLights[li].unitId;
                for (var lj = 0; lj < liveUnits.length; lj++) if (liveUnits[lj] && liveUnits[lj].id === lid) { _unitLights[li].unit = liveUnits[lj]; break; }
            }
        }
        for (var i = 0; i < _unitLights.length; i++) {
            var entry = _unitLights[i];
            var u = entry.unit;
            if (u && (u.dead || u._dying)) { entry.light.intensity = 0; continue; }
            // Re-anchor to the unit's current tile each frame so the glow follows
            // moves immediately instead of waiting for the next full unit rebuild.
            if (u && _unitLightSurfaceFn) {
                entry.light.position.set(u.x * ts + ts / 2, _unitLightSurfaceFn(u) + UNIT_LIGHT_HEIGHT, u.y * ts + ts / 2);
            }
            var flicker = 1.0 + 0.06 * Math.sin(now * 3.5 + i * 2.1) + 0.03 * Math.sin(now * 7.8 + i * 4.3);
            entry.light.intensity = baseIntensity;   // STEADY (mondo 11-29: no light breathes on a timer)
            if (u && u.race === 'neon sign girl') entry.light.intensity = (u.status && u.status.invisible > 0) ? 0 : baseIntensity * 1.6;   // 💗 THE NEON SIGN GIRL
        }
    }

    /* ── THE THIRD PASS (PREMIUM_POLISH_PLAN 3.4 + 6.4, 2026-09-21 — D3 answered: "framerate is good in Disaster City") ──
       SCREEN-SPACE AMBIENT OCCLUSION with NO second scene render: the composer's two render targets carry a DEPTH TEXTURE
       (DEPTH24_STENCIL8 — the stencil the unit outlines stamp still works), the RenderPass writes the scene's depth into the
       read buffer as it always did, and _SsaoPass — right after it — (1) reconstructs view position + a normal off that
       depth at half resolution, samples a 16-vector hemisphere kernel turned by an interleaved-gradient noise, and writes the
       occlusion into its own small target, then (2) composites: a 4 × 4 depth-weighted blur of the AO multiplied into the
       colour. The radius is WORLD units, so each context sets its own (setSsaoScale: the building metres × U, the board a
       tile's share). Needs WebGL2 or WEBGL_depth_texture; off on the phone (no composer). The player's rows: hqPolishGet
       ('ssao') / ('ssaoStrength') → polishApply(); the numbers: HQ_LIGHT_RULES.ssao. Kill-switch window.EW_NO_SSAO. */
    var _SSAO_KERNEL = (function () {
        var k = [], rng = 0x5A0A;
        function r() { rng = (rng * 1664525 + 1013904223) >>> 0; return rng / 4294967296; }
        for (var i = 0; i < 16; i++) {
            var x = r() * 2 - 1, y = r() * 2 - 1, z = r();
            var L = Math.sqrt(x * x + y * y + z * z) || 1; x /= L; y /= L; z /= L;
            var sc = (i + 1) / 16; sc = 0.1 + 0.9 * sc * sc;   // more samples near the centre
            k.push(new THREE.Vector3(x * sc, y * sc, z * sc));
        }
        return k;
    })();
    var _SsaoAoShader = {
        uniforms: { tDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uDRes: { value: new THREE.Vector2(1, 1) }, uProj: { value: new THREE.Matrix4() }, uProjInv: { value: new THREE.Matrix4() },
            uRadius: { value: 1.0 }, uBias: { value: 0.02 }, uStrength: { value: 0.85 }, uSamples: { value: 12 }, uKernel: { value: _SSAO_KERNEL } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: [
            'uniform sampler2D tDepth; uniform vec2 uRes; uniform vec2 uDRes; uniform mat4 uProj; uniform mat4 uProjInv;',
            'uniform float uRadius; uniform float uBias; uniform float uStrength; uniform float uSamples; uniform vec3 uKernel[16];',
            'varying vec2 vUv;',
            '// every depth read lands on a texel CENTRE (THE BANDS, 2026-10-02): see the note on _SsaoPass',
            'float rd(vec2 uv) { return texture2D(tDepth, (floor(uv * uDRes) + 0.5) / uDRes).r; }',
            'vec3 vp(vec2 uv, float d) { vec4 c = vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); vec4 v = uProjInv * c; return v.xyz / v.w; }',
            'void main() {',
            '  vec2 uv0 = (floor(gl_FragCoord.xy * (uDRes / uRes)) + 0.5) / uDRes;',
            '  float d = rd(uv0);',
            '  if (d >= 0.99995) { gl_FragColor = vec4(1.0); return; }',
            '  vec3 p = vp(uv0, d);',
            '  vec2 tx = 1.0 / uDRes;',
            '  // the normal off the depth: the neighbour on each axis that lies closer in depth (an edge never bends it)',
            '  float dr = rd(uv0 + vec2(tx.x, 0.0)), dl = rd(uv0 - vec2(tx.x, 0.0)), du = rd(uv0 + vec2(0.0, tx.y)), dd = rd(uv0 - vec2(0.0, tx.y));',
            '  vec3 px = (abs(dr - d) < abs(dl - d)) ? (vp(uv0 + vec2(tx.x, 0.0), dr) - p) : (p - vp(uv0 - vec2(tx.x, 0.0), dl));',
            '  vec3 py = (abs(du - d) < abs(dd - d)) ? (vp(uv0 + vec2(0.0, tx.y), du) - p) : (p - vp(uv0 - vec2(0.0, tx.y), dd));',
            '  vec3 n = normalize(cross(px, py));',
            '  if (dot(n, -p) < 0.0) n = -n;',
            '  float ang = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2831853;',
            '  vec3 rv = vec3(cos(ang), sin(ang), 0.0);',
            '  vec3 t = normalize(rv - n * dot(rv, n)); vec3 b = cross(n, t); mat3 tbn = mat3(t, b, n);',
            '  float occ = 0.0; float cnt = 0.0;',
            '  for (int i = 0; i < 16; i++) {',
            '    if (float(i) >= uSamples) break;',
            '    vec3 sp = p + (tbn * uKernel[i]) * uRadius;',
            '    vec4 o = uProj * vec4(sp, 1.0); vec2 suv = (o.xy / o.w) * 0.5 + 0.5;',
            '    if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) { cnt += 1.0; continue; }',
            '    float sz = vp(suv, rd(suv)).z;',
            '    float rc = smoothstep(0.0, 1.0, uRadius / max(0.0001, abs(p.z - sz)));',
            '    occ += ((sz >= sp.z + uBias * uRadius) ? 1.0 : 0.0) * rc; cnt += 1.0;',
            '  }',
            '  float ao = 1.0 - (occ / max(1.0, cnt)) * uStrength;',
            '  gl_FragColor = vec4(vec3(clamp(ao, 0.0, 1.0)), 1.0);',
            '}'
        ].join('\n')
    };
    var _SsaoMixShader = {
        uniforms: { tDiffuse: { value: null }, tAO: { value: null }, tDepth: { value: null }, uTexel: { value: new THREE.Vector2(1, 1) }, uNearFar: { value: new THREE.Vector2(1, 1000) }, uOrtho: { value: 0 }, uAoOn: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: [
            'uniform sampler2D tDiffuse; uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 uTexel; uniform vec2 uNearFar; uniform float uOrtho; uniform float uAoOn;',
            'varying vec2 vUv;',
            'float lin(float d) { if (uOrtho > 0.5) return d; float z = d * 2.0 - 1.0; return (2.0 * uNearFar.x * uNearFar.y) / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x)); }',
            'void main() {',
            '  vec4 col = texture2D(tDiffuse, vUv);',
            '  if (uAoOn < 0.5) { gl_FragColor = col; return; }',
            '  float dc = lin(texture2D(tDepth, vUv).r);',
            '  float sum = 0.0, wsum = 0.0;',
            '  for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) {',
            '    vec2 o = (vec2(float(i), float(j)) - 0.5) * uTexel;',
            '    float a = texture2D(tAO, vUv + o).r;',
            '    float dd = lin(texture2D(tDepth, vUv + o).r);',
            '    float w = 1.0 / (1.0 + abs(dd - dc) * 40.0 / max(dc, 0.001));',
            '    sum += a * w; wsum += w;',
            '  }',
            '  float ao = (wsum > 0.0) ? sum / wsum : 1.0;',
            '  gl_FragColor = vec4(col.rgb * ao, col.a);',
            '}'
        ].join('\n')
    };
    /* THE BANDS (2026-10-02, mondo's Firefox on an M1 after R2: thick grey stripes across every floor, menu and battle, gone with
       Post FX off; Chrome never showed them). The AO target is HALF the depth's size, so every AO pixel's centre lies exactly on
       the corner between four depth texels, and the depth is read NEAREST: which texel a tie picks is down to the rounding of the
       interpolated uv. three's full-screen pass is now ONE big triangle (uv 0..2, r148+) instead of r128's two-triangle quad, and
       on that GPU the rounding drifts slowly down the screen — whole bands of rows read the texel row below instead of the one
       above, the normal rebuilt from the neighbours flips, and a flat floor occludes itself in stripes (a vertical door or the
       cube barely changes depth row to row, so it stayed clean). The AO now works out its own depth texel from gl_FragCoord
       (an exact integer) and reads every depth at a texel centre, so nothing is left to rounding. */
    /* RENDERER_PLAN R2 (2026-10-02): three's Pass is a real class in the module add-ons (r148+) — `THREE.Pass.call(this)` throws on
       one, so the pass is a class too. No composer loaded → null, and the SSAO check below already skips it. */
    var _SsaoPass = (typeof THREE !== 'undefined' && THREE.Pass) ? class extends THREE.Pass { constructor() {
        super();
        this.needsSwap = true; this.camera = null; this.rt = null; this.rw = 0; this.rh = 0; this.half = true;
        this.aoMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(_SsaoAoShader.uniforms), vertexShader: _SsaoAoShader.vertexShader, fragmentShader: _SsaoAoShader.fragmentShader, depthTest: false, depthWrite: false });
        this.aoMat.uniforms.uKernel.value = _SSAO_KERNEL;
        this.mixMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(_SsaoMixShader.uniforms), vertexShader: _SsaoMixShader.vertexShader, fragmentShader: _SsaoMixShader.fragmentShader, depthTest: false, depthWrite: false });
        this.fsq = new THREE.Pass.FullScreenQuad(this.aoMat);
    }
        setSize(w, h) { this.fw = w; this.fh = h; }
        render(renderer, writeBuffer, readBuffer) {
            var cam = this.camera, dt = readBuffer.depthTexture;
            var mu = this.mixMat.uniforms;
            if (!cam || !dt) {   // no depth to read: the colour passes through untouched
                mu.tDiffuse.value = readBuffer.texture; mu.uAoOn.value = 0;
                renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); if (this.clear) renderer.clear();
                this.fsq.material = this.mixMat; this.fsq.render(renderer); return;
            }
            var w = Math.max(2, Math.round(readBuffer.width * (this.half ? 0.5 : 1))), h = Math.max(2, Math.round(readBuffer.height * (this.half ? 0.5 : 1)));
            if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }); this.rw = w; this.rh = h; }
            else if (w !== this.rw || h !== this.rh) { this.rt.setSize(w, h); this.rw = w; this.rh = h; }
            var au = this.aoMat.uniforms;
            au.tDepth.value = dt; au.uRes.value.set(w, h); au.uDRes.value.set(readBuffer.width, readBuffer.height);
            au.uProj.value.copy(cam.projectionMatrix); au.uProjInv.value.copy(cam.projectionMatrixInverse);
            renderer.setRenderTarget(this.rt); renderer.clear(true, false, false);
            this.fsq.material = this.aoMat; this.fsq.render(renderer);
            mu.tDiffuse.value = readBuffer.texture; mu.tAO.value = this.rt.texture; mu.tDepth.value = dt; mu.uAoOn.value = 1;
            mu.uTexel.value.set(1 / w, 1 / h); mu.uNearFar.value.set(cam.near || 0.1, cam.far || 1000); mu.uOrtho.value = cam.isOrthographicCamera ? 1 : 0;
            renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); if (this.clear) renderer.clear();
            this.fsq.material = this.mixMat; this.fsq.render(renderer);
        }
        dispose() { if (this.rt) this.rt.dispose(); this.aoMat.dispose(); this.mixMat.dispose(); }
    } : null;
    var _ssaoPass = null, _ssaoAvail = false;
    var _ssao = { scaleHq: 1, scaleBattle: 1 };
    function _ssaoRules() { return (typeof window !== 'undefined' && window.HQ_LIGHT_RULES && window.HQ_LIGHT_RULES.ssao) || {}; }
    function _polishGet(key, def) { try { if (typeof window !== 'undefined' && typeof window.hqPolishGet === 'function') { var v = window.hqPolishGet(key); if (v !== undefined) return v; } } catch (e) {} return def; }
    function _ssaoAttachDepth(renderer) {
        if (!_composer || !THREE.DepthTexture) return false;
        var ok = !!(renderer.capabilities && renderer.capabilities.isWebGL2) || !!(renderer.extensions && renderer.extensions.get('WEBGL_depth_texture'));
        if (!ok) return false;
        [_composer.renderTarget1, _composer.renderTarget2].forEach(function (rt) {
            if (!rt || rt.depthTexture) return;
            var d = new THREE.DepthTexture(rt.width, rt.height);
            d.type = THREE.UnsignedInt248Type; d.format = THREE.DepthStencilFormat; d.minFilter = THREE.NearestFilter; d.magFilter = THREE.NearestFilter;
            rt.depthTexture = d;
        });
        return true;
    }
    function _ssaoWanted() {
        var R = _ssaoRules();
        if (R.on === false) return false;
        if (typeof window !== 'undefined' && (window.EW_NO_SSAO || window.EW_PERF_LOW)) return false;
        return !!_polishGet('ssao', true);
    }
    function _ssaoApply(ctx) {
        if (!_ssaoPass) return;
        if (_fieldLight) ctx = 'hq';   // THE FIELD LIGHT: the room keeps the building's AO reach through the fight
        var on = _ssaoAvail && _ssaoWanted();
        _ssaoPass.enabled = on;
        if (!on) return;
        var R = _ssaoRules(), au = _ssaoPass.aoMat.uniforms;
        au.uStrength.value = Math.max(0, Math.min(1.5, _polishGet('ssaoStrength', (R.strength != null) ? R.strength : 0.85) * 1.15));
        au.uSamples.value = Math.max(4, Math.min(16, R.samples || 12));
        au.uBias.value = (R.bias != null) ? R.bias : 0.02;
        au.uRadius.value = (ctx === 'hq') ? _ssao.scaleHq : _ssao.scaleBattle;
        _ssaoPass.half = (R.half !== false);
    }
    /* the radius in the context's own WORLD units: the building = HQ_LIGHT_RULES.ssao.radiusM × the metre; the board = radiusTile × the tile */
    function setSsaoScale(ctx, unitsPerMetreOrTile) {
        var R = _ssaoRules(), u = Math.max(0.0001, +unitsPerMetreOrTile || 1);
        if (ctx === 'hq') _ssao.scaleHq = u * ((R.radiusM != null) ? R.radiusM : 0.75); else _ssao.scaleBattle = u * ((R.radiusTile != null) ? R.radiusTile : 0.55);
    }
    function getSsao() { return { avail: _ssaoAvail, on: !!(_ssaoPass && _ssaoPass.enabled), radiusHq: _ssao.scaleHq, radiusBattle: _ssao.scaleBattle, strength: _ssaoPass ? _ssaoPass.aoMat.uniforms.uStrength.value : 0, half: _ssaoPass ? _ssaoPass.half : true }; }
    /* 6.4 THE MOTION BLUR: the renderer feeds an amount (0..1) + a screen centre per frame; eased here so a landing never snaps */
    var _motion = { amt: 0, want: 0, cx: 0.5, cy: 0.5, at: 0 };
    function setMotion(amount, cx, cy) { _motion.want = Math.max(0, Math.min(1, +amount || 0)); if (cx != null) _motion.cx = cx; if (cy != null) _motion.cy = cy; }
    function _motionTick(now) {
        var dt = _motion.at ? Math.min(0.1, (now - _motion.at) / 1000) : 0.016; _motion.at = now;
        var k = Math.min(1, dt * ((_motion.want > _motion.amt) ? 9 : 5));
        _motion.amt += (_motion.want - _motion.amt) * k; if (_motion.amt < 0.002 && _motion.want === 0) _motion.amt = 0;
        if (_cinematicPass) { var u = _cinematicPass.material.uniforms; u.uMotion.value = _motion.amt; u.uMotionCenter.value.set(_motion.cx, _motion.cy); }
        return _motion.amt;
    }
    function getMotion() { return { amount: _motion.amt, want: _motion.want, cx: _motion.cx, cy: _motion.cy }; }
    /* THE POLISH SETTINGS: re-read every row the post owns (the sheet calls it after a change) */
    function polishApply() { _ssaoApply(_expCtx === 'hq' ? 'hq' : 'battle'); }
    /* ── RENDERER_PLAN R5 — THE PMNDRS CHAIN (2026-10-02) ───────────────────────────────────────────────────────────────
       The post stack on pmndrs `postprocessing` (index.html loads it as window.EW_PP_LIB). Same shaders, same uniforms, same
       ThreePost.set* API: what changes is how many full-screen passes the frame costs, which is what a DPR 2 Mac pays for.
         RenderPass → AO (half res, writes its own small target) → [N8AO, when the player picks it]
         → PASS A: one shader = AA (SMAA / FXAA) + the AO multiply + bloom + the tone map
         → the tilt-shift DoF (two passes, the battle board only)
         → PASS B: one shader = the cinematic grade + the retro grade (the retro reads the cinematic at its snapped uv, which is
           exactly what the old two passes did).
       The old chain drew the AO mix, the tone map, the SMAA blend, the cinematic and the retro as five separate passes; here
       they are two. The rest of this file still talks to `_bloomPass`, `_cinematicPass`, `_retroPass`, `_toneMapPass`,
       `_ssaoPass`, `_fxaaPass`, `_smaaPass` — in this chain those are small stand-in objects whose `.enabled` and
       `.material.uniforms` _ppSync() reads each frame (the uniforms ARE the effect's uniforms, shared objects). An effect is
       never added or removed per frame (that recompiles): pass A is rebuilt only when its set changes (the AA mode, AO on/off,
       bloom on/off); the cinematic and retro halves of pass B switch on a uniform.
       No library (a CDN miss), an init error, `window.EW_OLD_POST` or localStorage ew_post = 'classic' → the old three.js
       chain below, untouched. */
    var _pp = null, _ppV2 = null;
    function _ppWanted() {
        if (typeof window === 'undefined' || !window.EW_PP_LIB || window.EW_OLD_POST) return false;
        try { if (typeof localStorage !== 'undefined' && localStorage.getItem('ew_post') === 'classic') return false; } catch (e) {}
        return true;
    }
    var _PP_VS = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    /* a ShaderPass fragment shader → a function `vec4 fn(vec2 vUv)` that reads the effect pass's input buffer */
    function _ppFn(src, fn) {
        return src.replace(/uniform\s+sampler2D\s+tDiffuse\s*;/g, '')
            .replace(/varying\s+vec2\s+vUv\s*;/g, '')
            .replace(/\btDiffuse\b/g, 'inputBuffer')
            .replace(/void\s+main\s*\(\s*\)\s*\{/, 'vec4 ' + fn + '(vec2 vUv) {')
            .replace(/gl_FragColor\s*=\s*([^;]+);\s*return\s*;/g, 'return $1;')
            .replace(/gl_FragColor\s*=\s*([^;]+);/g, 'return $1;');
    }
    function _ppMap(obj, skip) {
        var m = new Map();
        for (var k in obj) if (!skip || skip.indexOf(k) < 0) m.set(k, obj[k]);
        return m;
    }
    /* the AO multiply, as an effect: the classic AO target, blurred 4 × 4 by depth, times the colour */
    var _PP_AO_MIX_FS = [
        'uniform sampler2D tAO; uniform sampler2D tDepth; uniform vec2 uTexel; uniform vec2 uNearFar; uniform float uOrtho; uniform float uAoOn;',
        'float lin(float d) { if (uOrtho > 0.5) return d; float z = d * 2.0 - 1.0; return (2.0 * uNearFar.x * uNearFar.y) / (uNearFar.y + uNearFar.x - z * (uNearFar.y - uNearFar.x)); }',
        'void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {',
        '  if (uAoOn < 0.5) { outputColor = inputColor; return; }',
        '  float dc = lin(texture2D(tDepth, uv).r);',
        '  float sum = 0.0, wsum = 0.0;',
        '  for (int j = -1; j <= 2; j++) for (int i = -1; i <= 2; i++) {',
        '    vec2 o = (vec2(float(i), float(j)) - 0.5) * uTexel;',
        '    float a = texture2D(tAO, uv + o).r;',
        '    float dd = lin(texture2D(tDepth, uv + o).r);',
        '    float w = 1.0 / (1.0 + abs(dd - dc) * 40.0 / max(dc, 0.001));',
        '    sum += a * w; wsum += w;',
        '  }',
        '  float ao = (wsum > 0.0) ? sum / wsum : 1.0;',
        '  outputColor = vec4(inputColor.rgb * ao, inputColor.a);',
        '}'
    ].join('\n');
    /* the tone map, as an effect: _ToneMapShader's maths verbatim (decode, ACES / linear × exposure, re-encode) */
    var _PP_TONE_FS = [
        'uniform float uExposure; uniform float uMode;',
        'vec3 dec(vec3 c){ return mix(pow((c + 0.055) / 1.055, vec3(2.4)), c / 12.92, vec3(lessThanEqual(c, vec3(0.04045)))); }',
        'vec3 enc(vec3 c){ return mix(1.055 * pow(max(c, 0.0), vec3(1.0 / 2.4)) - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }',
        'vec3 rrt(vec3 v){ vec3 a = v * (v + 0.0245786) - 0.000090537; vec3 b = v * (0.983729 * v + 0.4329510) + 0.238081; return a / b; }',
        'vec3 aces(vec3 c){',
        '  const mat3 inM = mat3(vec3(0.59719, 0.07600, 0.02840), vec3(0.35458, 0.90834, 0.13383), vec3(0.04823, 0.01566, 0.83777));',
        '  const mat3 outM = mat3(vec3(1.60475, -0.10208, -0.00327), vec3(-0.53108, 1.10813, -0.07276), vec3(-0.07367, -0.00605, 1.07602));',
        '  c *= uExposure / 0.6; c = inM * c; c = rrt(c); c = outM * c; return clamp(c, 0.0, 1.0); }',
        'void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {',
        '  vec3 lin = dec(max(inputColor.rgb, 0.0));',
        '  vec3 m = (uMode > 0.5) ? aces(lin) : clamp(lin * uExposure, 0.0, 1.0);',
        '  outputColor = vec4(enc(m), inputColor.a);',
        '}'
    ].join('\n');
    /* the cinematic + retro, as ONE convolution effect */
    function _ppFrameFS() {
        var cine = _ppFn(_CinematicShader.fragmentShader, 'cineAt');
        var retro = _ppFn(_RetroShader.fragmentShader.replace(/texture2D\(\s*tDiffuse\s*,/g, 'ewSrc('), 'retroAt')
            .replace(/uniform\s+vec2\s+uResolution\s*;/, '').replace(/uniform\s+float\s+uTime\s*;/, '');
        return [
            'uniform float uCineOn; uniform float uRetroOn;',
            cine,
            'vec4 ewSrc(vec2 p) { if (uCineOn > 0.5) return cineAt(p); return texture2D(inputBuffer, p); }',
            retro,
            'void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {',
            '  if (uRetroOn > 0.5) outputColor = retroAt(uv);',
            '  else if (uCineOn > 0.5) outputColor = cineAt(uv);',
            '  else outputColor = inputColor;',
            '}'
        ].join('\n');
    }
    /* THE CLASSIC AO in the new chain: the same AO shader (THE BANDS fix included) into its own half-size target, off the
       composer's stable depth; the multiply happens in pass A. `ctl` is the `_ssaoPass` stand-in the rest of the file drives. */
    function _ppMakeAoPass(PP, ctl, mixU) {
        var P = class extends PP.Pass {
            constructor() {
                super('EwSsaoPass');
                this.needsSwap = false; this.needsDepthTexture = true; this.depth = null; this.rt = null; this.rw = 0; this.rh = 0;
                this.aoMat = ctl.aoMat;
                this.fullscreenMaterial = this.aoMat;
            }
            setDepthTexture(t) { this.depth = t; }
            getDepthTexture() { return this.depth; }
            render(renderer, inputBuffer) {
                var cam = ctl.camera, dt = inputBuffer.depthTexture || this.depth;
                if (!cam || !dt) { mixU.uAoOn.value = 0; return; }
                var w = Math.max(2, Math.round(inputBuffer.width * (ctl.half ? 0.5 : 1))), h = Math.max(2, Math.round(inputBuffer.height * (ctl.half ? 0.5 : 1)));
                if (!this.rt) { this.rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }); this.rw = w; this.rh = h; }
                else if (w !== this.rw || h !== this.rh) { this.rt.setSize(w, h); this.rw = w; this.rh = h; }
                var au = this.aoMat.uniforms;
                au.tDepth.value = dt; au.uRes.value.set(w, h); au.uDRes.value.set(inputBuffer.width, inputBuffer.height);
                au.uProj.value.copy(cam.projectionMatrix); au.uProjInv.value.copy(cam.projectionMatrixInverse);
                renderer.setRenderTarget(this.rt); renderer.clear(true, false, false);
                renderer.render(this.scene, this.camera);
                mixU.tAO.value = this.rt.texture; mixU.tDepth.value = dt; mixU.uAoOn.value = 1;
                mixU.uTexel.value.set(1 / w, 1 / h); mixU.uNearFar.value.set(cam.near || 0.1, cam.far || 1000); mixU.uOrtho.value = cam.isOrthographicCamera ? 1 : 0;
            }
            dispose() { if (this.rt) this.rt.dispose(); this.aoMat.dispose(); super.dispose(); }
        };
        return new P();
    }
    /* N8AO (the AO Quality row = N8AO): loaded on first ask through window.EW_LOAD_N8AO (index.html), slotted after the scene
       render; until it arrives — or if it never does — the classic AO keeps running */
    function _ssaoMode() {
        if (typeof window !== 'undefined' && window.EW_N8AO === false) return 'classic';
        return (+_polishGet('ssaoMode', 0) >= 0.5 || (typeof window !== 'undefined' && window.EW_N8AO === true)) ? 'n8ao' : 'classic';
    }
    function _ppN8Load() {
        var P = _pp; if (!P || P.n8 || P.n8state) return;
        if (typeof window === 'undefined' || typeof window.EW_LOAD_N8AO !== 'function') { P.n8state = 'none'; return; }
        P.n8state = 'loading';
        window.EW_LOAD_N8AO().then(function (mod) {
            if (_pp !== P) return;
            var ds = _renderer.getDrawingBufferSize(new THREE.Vector2());
            var n8 = new mod.N8AOPostPass(P.renderPass.scene || _scene, P.renderPass.camera || new THREE.PerspectiveCamera(), ds.x, ds.y);
            n8.autoDetectTransparency = false;
            n8.configuration.transparencyAware = false;
            n8.configuration.gammaCorrection = false;   // the buffer is pre-tone-map light; the tone map in pass A encodes
            n8.configuration.halfRes = true;
            n8.configuration.depthAwareUpsampling = true;
            n8.configuration.screenSpaceRadius = false;
            try { n8.setQualityMode('Medium'); } catch (e) {}
            n8.enabled = false;
            P.composer.addPass(n8, P.composer.passes.indexOf(P.renderPass) + 1);
            if (P.composer.inputBuffer.depthTexture) n8.setDepthTexture(P.composer.inputBuffer.depthTexture);   // the scene's own depth (no blit, see _ppInit)
            P.composer.autoRenderToScreen = false;
            P.n8 = n8; P.n8state = 'ready';
            console.log('[ThreePost] N8AO ready');
        }).catch(function (e) { P.n8state = 'failed'; console.warn('[ThreePost] N8AO failed to load — the classic AO stays', e); });
    }
    function _ppSetSize() {
        var P = _pp; if (!P || !_renderer) return;
        if (!_ppV2) _ppV2 = new THREE.Vector2();
        var ds = _renderer.getDrawingBufferSize(_ppV2), c = P.composer;
        P.w = ds.x; P.h = ds.y;
        c.inputBuffer.setSize(ds.x, ds.y); c.outputBuffer.setSize(ds.x, ds.y);
        if (c.depthRenderTarget) c.depthRenderTarget.setSize(ds.x, ds.y);
        for (var i = 0; i < c.passes.length; i++) c.passes[i].setSize(ds.x, ds.y);
    }
    /* THE ZERO STRENGTH ON THE CLASSIC CHAIN (2026-11-11, mondo tapped "Turn it off at 0"): this chain's N8AO floored its
       intensity at 0.5 (see _ppSync), so the shipped AO strength 0 still drew a faint contact shading through 7 of the
       frame's 15 renders (about 13 % of a fight frame on the software raster). At strength 0 the AO passes (N8AO, or the
       classic AO + its multiply) now rest, as on the node chain; the slider brings them back the frame it moves above 0.
       The row and the setting stay. Off: window.EW_AO_AT_ZERO = true (live; the same switch as the node chain's). */
    function _ppAoLive() {
        if (!(_ssaoPass && _ssaoPass.enabled)) return false;
        if (typeof window !== 'undefined' && window.EW_AO_AT_ZERO) return true;
        return _ssaoPass.aoMat.uniforms.uStrength.value > 0;
    }
    /* pass A's effect list from the stand-ins; rebuilt (a new EffectPass in the same slot) only when the list changes */
    function _ppPassA(force) {
        var P = _pp, PP = P.lib, fx = P.fx;
        var aa = _aaResolve(), aoClassic = _ppAoLive() && !(P.n8 && _ssaoMode() === 'n8ao');
        var bloom = !!(_bloomPass && _bloomPass.enabled), tone = !!_hdr;
        var sig = aa + '|' + (aoClassic ? 1 : 0) + '|' + (bloom ? 1 : 0) + '|' + (tone ? 1 : 0);
        P.aoClassic = aoClassic;
        if (!force && sig === P.sigA) return;
        var list = [];
        if (aa === 'smaa') list.push(fx.smaa); else if (aa === 'fxaa') list.push(fx.fxaa);
        if (aoClassic) list.push(fx.aoMix);
        if (bloom) list.push(fx.bloom);
        if (tone) list.push(fx.tone);
        var old = P.passA, at = old ? P.composer.passes.indexOf(old) : -1;
        var np = new PP.EffectPass(P.renderPass.camera || null);
        np.setEffects(list);
        if (old) { P.composer.removePass(old); old.setEffects([]); try { old.fullscreenMaterial.dispose(); } catch (e) {} }
        P.composer.addPass(np, at >= 0 ? at : P.composer.passes.indexOf(P.dofH));
        P.composer.autoRenderToScreen = false;
        P.passA = np; P.sigA = sig;
    }
    function _ppSync() {
        var P = _pp, fx = P.fx;
        // the AO: classic pass / N8AO, by the player's AO Quality row
        var aoOn = _ppAoLive(), wantN8 = aoOn && _ssaoMode() === 'n8ao';
        if (wantN8 && !P.n8) _ppN8Load();
        _ppPassA(false);
        P.aoPass.enabled = aoOn && P.aoClassic;
        if (P.n8) {
            P.n8.enabled = aoOn && !P.aoClassic;
            if (P.n8.enabled) {
                var cam = _ssaoPass.camera || P.renderPass.camera, C = P.n8.configuration;
                P.n8.scene = P.renderPass.scene;
                if (cam && cam !== P.n8.camera) {
                    var orthoWas = !!(P.n8.camera && P.n8.camera.isOrthographicCamera);
                    P.n8.camera = cam;
                    if (!!cam.isOrthographicCamera !== orthoWas) {   // N8AO bakes the projection kind into its shaders
                        try { P.n8.configureAOPass(C.depthBufferType, cam.isOrthographicCamera); P.n8.configureDenoisePass(C.depthBufferType, cam.isOrthographicCamera); P.n8.configureEffectCompositer(C.depthBufferType, cam.isOrthographicCamera); } catch (e) {}
                    }
                }
                // every write resets N8AO's frame history, so only a CHANGED value is written
                var au = _ssaoPass.aoMat.uniforms, rad = au.uRadius.value, it = Math.max(0.5, au.uStrength.value * 2.5);
                if (C.aoRadius !== rad * 2.0) C.aoRadius = rad * 2.0;
                if (C.distanceFalloff !== rad * 0.6) C.distanceFalloff = rad * 0.6;
                if (C.intensity !== it) C.intensity = it;
            }
        }
        // the bloom: the stand-in's strength / threshold / radius onto the effect
        if (_bloomPass && _bloomPass.enabled) {
            fx.bloom.intensity = Math.max(0, _bloomPass.strength) * 1.6;
            fx.bloom.luminanceMaterial.threshold = _bloomPass.threshold;
            fx.bloom.mipmapBlurPass.radius = Math.max(0, Math.min(1, _bloomPass.radius));
        }
        // pass B: the two halves on a uniform; the auto exposure reads this pass's input, so it runs while that is live
        var cineOn = !!(_cinematicPass && _cinematicPass.enabled), retroOn = !!(_retroPass && _retroPass.enabled);
        P.frameU.uCineOn.value = cineOn ? 1 : 0; P.frameU.uRetroOn.value = retroOn ? 1 : 0;
        P.passB.enabled = cineOn || retroOn || _aeEnabled();
        _ppScreenPass();
    }
    /* the last live pass draws to the screen */
    function _ppScreenPass() {
        var ps = _pp.composer.passes, last = null;
        for (var i = ps.length - 1; i >= 0; i--) if (ps[i].enabled) { last = ps[i]; break; }
        for (var j = 0; j < ps.length; j++) { var want = (ps[j] === last); if (ps[j].renderToScreen !== want) ps[j].renderToScreen = want; }
    }
    function _ppRender() {
        var P = _pp, r = _renderer;
        if (!_ppV2) _ppV2 = new THREE.Vector2();
        var ds = r.getDrawingBufferSize(_ppV2);
        if (ds.x !== P.w || ds.y !== P.h) _ppSetSize();
        _ppSync();
        var now = performance.now(), dt = P.at ? Math.min(0.1, Math.max(0, (now - P.at) / 1000)) : 0.016; P.at = now;
        var ac = r.autoClear; r.autoClear = false;
        /* THE FRAME TWIN (2026-10-07): pass B (the cinematic + retro frame) compiles on its first draw, and switching it on
           moves the screen write off pass A / the DoF onto it (their to-target variant compiles then too) — mid-cast, the
           first time a spell grades the screen. The first frame each pass-A set draws without pass B, it is drawn once with
           pass B on (both halves off: the picture untouched), then the real frame over it. */
        if (!P.passB.enabled) {
            var wk = P.sigA + (P.dofH.enabled ? 'D' : '-');
            if (!(P.warm || (P.warm = {}))[wk]) {
                P.warm[wk] = 1;
                P.passB.enabled = true; _ppScreenPass();
                try { P.composer.render(0); } catch (x) { console.warn('[ThreePost] frame twin warm-up failed', x); }
                finally { r.setRenderTarget(null); P.passB.enabled = false; _ppScreenPass(); }
            }
        }
        try { P.composer.render(dt); } finally { r.autoClear = ac; r.setRenderTarget(null); }
        var n = 0, ps = P.composer.passes; for (var i = 0; i < ps.length; i++) if (ps[i].enabled && ps[i].needsSwap !== false) n++;
        P.lastPasses = n;
    }
    function _ppInit(renderer, scene, w, h) {
        var PP = window.EW_PP_LIB;
        try {
            _hdr = _hdrSupported(renderer);
            var ac = renderer.autoClear;
            var composer = new PP.EffectComposer(renderer, { depthBuffer: true, stencilBuffer: true, multisampling: 0, frameBufferType: _hdr ? THREE.HalfFloatType : THREE.UnsignedByteType });
            renderer.autoClear = ac;   // the composer turns it off for good; the rest of the game draws with it on
            composer.autoRenderToScreen = false;
            var P = { lib: PP, composer: composer, fx: {}, sigA: null, at: 0, w: 0, h: 0, n8: null, n8state: null, lastIn: null };
            var rp = new PP.RenderPass(scene, null);
            rp.clearPass.overrideClearAlpha = 0;   // the old RenderPass's clearAlpha = 0
            /* no per-frame depth copy: everything that reads depth (the AO, its multiply, N8AO) runs before the first buffer swap,
               so it reads the scene buffer's own depth texture — the copy pmndrs makes into its "stable" target would be a full
               depth + stencil blit every frame for nothing */
            rp.needsDepthBlit = false;
            composer.addPass(rp); P.renderPass = rp;
            // the classic AO + its multiply
            var mixU = { tAO: new THREE.Uniform(null), tDepth: new THREE.Uniform(null), uTexel: new THREE.Uniform(new THREE.Vector2(1, 1)), uNearFar: new THREE.Uniform(new THREE.Vector2(1, 1000)), uOrtho: new THREE.Uniform(0), uAoOn: new THREE.Uniform(0) };
            P.fx.aoMix = new PP.Effect('EwAoMix', _PP_AO_MIX_FS, { blendFunction: PP.BlendFunction.SRC, uniforms: _ppMap(mixU) });
            var aoMat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(_SsaoAoShader.uniforms), vertexShader: _PP_VS, fragmentShader: _SsaoAoShader.fragmentShader, depthTest: false, depthWrite: false });
            aoMat.uniforms.uKernel.value = _SSAO_KERNEL;
            var ctl = { enabled: false, camera: null, half: true, aoMat: aoMat, setSize: function () {}, dispose: function () {} };
            P.aoPass = _ppMakeAoPass(PP, ctl, mixU);
            composer.addPass(P.aoPass);
            _ssaoPass = ctl; _ssaoAvail = !!(renderer.capabilities && renderer.capabilities.isWebGL2); ctl.enabled = _ssaoAvail && _ssaoWanted();
            // pass A's effects (made once; the pass picks from them)
            P.fx.smaa = new PP.SMAAEffect({ preset: PP.SMAAPreset.HIGH, edgeDetectionMode: PP.EdgeDetectionMode.COLOR });
            P.fx.fxaa = new PP.FXAAEffect();
            P.fx.bloom = new PP.BloomEffect({ blendFunction: PP.BlendFunction.ADD, mipmapBlur: true, intensity: 1, luminanceThreshold: BLOOM_USER_THRESHOLD, luminanceSmoothing: 0.08, radius: 0.85 });
            var toneU = { uExposure: new THREE.Uniform(1.0), uMode: new THREE.Uniform(1.0) };
            P.fx.tone = new PP.Effect('EwToneMap', _PP_TONE_FS, { blendFunction: PP.BlendFunction.SRC, uniforms: _ppMap(toneU) });
            // the DoF: the same two tilt-shift passes
            function dof(dx, dy) {
                var m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(_TiltShiftShader.uniforms), vertexShader: _PP_VS, fragmentShader: _TiltShiftShader.fragmentShader, depthTest: false, depthWrite: false });
                m.uniforms.uResolution.value.set(w, h); m.uniforms.uDir.value.set(dx, dy);
                var p = new PP.ShaderPass(m, 'tDiffuse'); p.material = m; return p;
            }
            P.dofH = dof(1, 0); P.dofV = dof(0, 1);
            composer.addPass(P.dofH); composer.addPass(P.dofV);
            // THE ENTROPY STYLE: the grade + the ink, under pass B
            P.style = _ppStylePass(PP, composer, rp); composer.addPass(P.style); _stylePass = P.style; _styleApply();
            // pass B: the cinematic + the retro
            var cu = THREE.UniformsUtils.clone(_CinematicShader.uniforms), ru = THREE.UniformsUtils.clone(_RetroShader.uniforms);
            ru.uResolution = cu.uResolution; ru.uTime = cu.uTime;   // one uniform each: both passes always wrote the same values
            var frameU = { uCineOn: new THREE.Uniform(0), uRetroOn: new THREE.Uniform(0) };
            var fm = _ppMap(cu, ['tDiffuse']); _ppMap(ru, ['tDiffuse', 'uResolution', 'uTime']).forEach(function (v, k) { fm.set(k, v); });
            fm.set('uCineOn', frameU.uCineOn); fm.set('uRetroOn', frameU.uRetroOn);
            P.fx.frame = new PP.Effect('EwFrame', _ppFrameFS(), { attributes: PP.EffectAttribute.CONVOLUTION, blendFunction: PP.BlendFunction.SRC, uniforms: fm });
            P.frameU = frameU;
            P.passB = new PP.EffectPass(null, P.fx.frame);
            var _bRender = P.passB.render;
            P.passB.render = function (r, inp, out, d, s) {
                P.lastIn = inp;
                if (frameU.uCineOn.value > 0.5 && inp) _raySrcRender(r, inp.texture, inp.width, inp.height, cu, composer.inputBuffer && composer.inputBuffer.depthTexture);   // THE RAY SOURCE (+ THE SKY'S RAYS: the scene's own depth)
                return _bRender.call(this, r, inp, out, d, s);
            };
            composer.addPass(P.passB);
            composer.autoRenderToScreen = false;
            // the stand-ins the rest of this file drives
            _bloomPass = { enabled: BLOOM_USER_STRENGTH > 0, strength: BLOOM_USER_STRENGTH, threshold: BLOOM_USER_THRESHOLD, radius: BLOOM_USER_RADIUS };
            _cinematicPass = { enabled: false, material: { uniforms: cu } };
            _retroPass = { enabled: _retroLive(), material: { uniforms: ru } };
            _fxaaPass = { enabled: false, material: { uniforms: { resolution: { value: new THREE.Vector2() } } } };
            _smaaPass = { enabled: false, setSize: function () {} };
            _dofPassH = P.dofH; _dofPassV = P.dofV;
            cu.uResolution.value.set(w, h);
            if (_hdr) {
                var tm = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, uExposure: toneU.uExposure, uMode: toneU.uMode }, vertexShader: _ToneMapShader.vertexShader, fragmentShader: _ToneMapShader.fragmentShader, depthTest: false, depthWrite: false });
                _toneMapPass = { material: tm };   // renderDirect's blit (the splitscreen panes)
                renderer.toneMapping = THREE.NoToneMapping;
                _recompileSceneMaterials();
            }
            _pp = P; _composer = composer;
            _ppPassA(true);
            _ppSetSize();
            _applyDofUniforms(); _aaApply(); _applyCinematicUniforms(); _applyRetroUniforms(); _applySceneFog(); _tmSync();
            return true;
        } catch (e) {
            console.warn('[ThreePost] pmndrs postprocessing failed — falling back to the three.js chain', e);
            try { if (_pp && _pp.composer) _pp.composer.dispose(); } catch (e2) {}
            _pp = null; _composer = null; _bloomPass = null; _cinematicPass = null; _retroPass = null; _fxaaPass = null; _smaaPass = null; _stylePass = null;
            _dofPassH = null; _dofPassV = null; _toneMapPass = null; _ssaoPass = null; _ssaoAvail = false;
            renderer.toneMapping = _filmic ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;
            return false;
        }
    }
    /* ── WEBGPU_PLAN W3 — THE NODE CHAIN (2026-10-04) ───────────────────────────────────────────────────────────────────
       The post stack on the node renderer (?ew_gpu=webgpu / webgl2): neither chain above runs there (EffectComposer and
       pmndrs are WebGL only), so the picture went straight to the screen, tone-mapped by three's own ACES and with no room
       grade. This is three's RenderPipeline doing what the pmndrs chain does, from the same stand-ins and uniform objects:
         pass(scene) → the classic AO (half res, its own target) → AO multiply + bloom (three's BloomNode, off the raw scene
         as pmndrs reads it) + the tone map (decode · ACES / linear × exposure · encode, _ToneMapShader's maths)
         → SMAA / FXAA (three's nodes; after the tone map, in the LDR they were made for)
         → the tilt-shift DoF (two passes, the battle board only)
         → the frame: the cinematic grade + the retro grade in one pass (the retro reads the cinematic at its snapped uv).
       Every part is TSL Fn only (WEBGPU_PLAN rule), so the WebGL 2 backend compiles the same shaders. A node pipeline is
       built per SET of parts (AA mode · AO kind · bloom · DoF · frame) and cached, so a toggle never rebuilds one twice;
       the cinematic / retro halves switch on a uniform, as pmndrs's pass B did. The AO Quality row's second level (N8AO,
       WebGL only) is three's GTAO here, through the same depth-aware blur. The shaders are written in GL screen space
       (y up, as the classic GLSL was) and sample with the y flipped, so every uniform the rest of this file writes (spot
       pools, ripple, motion centre, focus line) means what it always meant. Off: window.EW_NO_NODE_POST (dev). */
    var _ng = null, _ngV2 = null;
    var _NG_ADDONS = { bloom: 'three/addons/tsl/display/BloomNode.js', fxaa: 'three/addons/tsl/display/FXAANode.js',
        smaa: 'three/addons/tsl/display/SMAANode.js', gtao: 'three/addons/tsl/display/GTAONode.js' };
    function _ngStart(renderer, scene, w, h) {
        var G = (typeof window !== 'undefined') ? window.THREE_GPU : null;
        if (!G || !G.TSL || typeof G.RenderPipeline !== 'function') { console.warn('[ThreePost] node renderer without three/webgpu\'s RenderPipeline — direct render, no post'); return; }
        if (window.EW_NO_NODE_POST) { console.log('[ThreePost] node post chain off (EW_NO_NODE_POST) — direct render'); return; }
        var mods = {};
        var loads = Object.keys(_NG_ADDONS).map(function (k) {
            return import(_NG_ADDONS[k]).then(function (m) { mods[k] = m; }, function (e) { console.warn('[ThreePost] node post chain: ' + k + ' did not load', e); });
        });
        Promise.all([renderer.init()].concat(loads)).then(function () {
            if (_renderer !== renderer || _ng) return;   // disposed (or rebuilt) meanwhile
            try { _ngInit(renderer, scene, w, h, G, mods); }
            catch (e) { console.warn('[ThreePost] the node post chain failed — direct render, no post', e); _ngDrop(); }
        }, function (e) { console.warn('[ThreePost] node post chain: renderer.init() failed', e); });
    }
    function _ngInit(renderer, scene, w, h, G, mods) {
        var T = G.TSL;
        var P = { G: G, T: T, mods: mods, pipes: {}, sig: null, cur: null, rp: { scene: scene, camera: null }, cam: null, frameIn: null, lastPasses: 0, ae: null, direct: null };
        // the stand-ins the rest of this file drives (the shapes the pmndrs chain leaves), and their uniform objects
        var cu = THREE.UniformsUtils.clone(_CinematicShader.uniforms), ru = THREE.UniformsUtils.clone(_RetroShader.uniforms);
        ru.uResolution = cu.uResolution; ru.uTime = cu.uTime;   // one uniform each: both passes always wrote the same values
        var aoU = THREE.UniformsUtils.clone(_SsaoAoShader.uniforms); aoU.uKernel.value = _SSAO_KERNEL;
        var dofHU = THREE.UniformsUtils.clone(_TiltShiftShader.uniforms), dofVU = THREE.UniformsUtils.clone(_TiltShiftShader.uniforms);
        dofHU.uDir.value.set(1, 0); dofVU.uDir.value.set(0, 1); dofHU.uResolution.value.set(w, h); dofVU.uResolution.value.set(w, h);
        var toneU = { tDiffuse: { value: null }, uExposure: { value: 1.0 }, uMode: { value: 1.0 } };
        _bloomPass = { enabled: BLOOM_USER_STRENGTH > 0, strength: BLOOM_USER_STRENGTH, threshold: BLOOM_USER_THRESHOLD, radius: BLOOM_USER_RADIUS };
        _cinematicPass = { enabled: false, material: { uniforms: cu } };
        _retroPass = { enabled: _retroLive(), material: { uniforms: ru } };
        _fxaaPass = { enabled: false, material: { uniforms: { resolution: { value: new THREE.Vector2() } } } };
        _smaaPass = { enabled: false, setSize: function () {} };
        _dofPassH = { enabled: false, material: { uniforms: dofHU } }; _dofPassV = { enabled: false, material: { uniforms: dofVU } };
        _ssaoPass = { enabled: false, camera: null, half: true, aoMat: { uniforms: aoU }, setSize: function () {}, dispose: function () {} };
        _ssaoAvail = true; _ssaoPass.enabled = _ssaoWanted();
        _toneMapPass = { material: { uniforms: toneU } };
        cu.uResolution.value.set(w, h);
        P.U = { cu: cu, ru: ru, ao: aoU, dofH: dofHU, dofV: dofVU, tone: toneU };
        P.cineOn = T.uniform(0); P.retroOn = T.uniform(0);
        // THE ENTROPY STYLE: its own uniforms (written each frame in _ngRender)
        P.st = { mode: T.uniform(0), inkW: T.uniform(1), unitK: T.uniform(1), grass: T.uniform(0), ink: T.uniform(0.8), bands: T.uniform(0.7), amount: T.uniform(1), palSh: T.uniform(new THREE.Vector3(0.10, 0.13, 0.26)), palHi: T.uniform(new THREE.Vector3(1.0, 0.93, 0.80)),
            moodK: T.uniform(0), moodSh: T.uniform(new THREE.Vector3()), moodHi: T.uniform(new THREE.Vector3(1, 1, 1)), moodA: T.uniform(new THREE.Vector4(0, 1, 1, 0)),
            glowN: T.uniform(0, 'int'), asp: T.uniform(1), tape: T.uniform(new THREE.Vector2(0, 0)),
            p00: T.uniform(1).onRenderUpdate(function () { return P.cam ? (P.cam.projectionMatrix.elements[0] || 1) : 1; }) };
        P.glowPv = _glowVecs(4); P.glowCv = _glowVecs(3); P.st.glowP = T.uniformArray(P.glowPv, 'vec4'); P.st.glowC = T.uniformArray(P.glowCv, 'vec3');   // THE GLOW IN THE AIR
        P.bS = T.uniform(0); P.bR = T.uniform(0); P.bT = T.uniform(1);
        P.ph = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); P.ph.needsUpdate = true;
        P.maskTex = T.texture(P.ph);
        // the camera the AO reads (its projection after the renderer has set its coordinate system, i.e. at the AO's draw)
        P.m4p = new THREE.Matrix4(); P.m4i = new THREE.Matrix4();
        P.uProj = T.uniform(P.m4p).onRenderUpdate(function () { return P.cam ? P.cam.projectionMatrix : P.m4p; });
        P.uProjInv = T.uniform(P.m4i).onRenderUpdate(function () { return P.cam ? P.cam.projectionMatrixInverse : P.m4i; });
        P.uNear = T.uniform(0.1).onRenderUpdate(function () { return P.cam ? (P.cam.near || 0.1) : 0.1; });
        P.uFar = T.uniform(1000).onRenderUpdate(function () { return P.cam ? (P.cam.far || 1000) : 1000; });
        P.uOrtho = T.uniform(0).onRenderUpdate(function () { return (P.cam && P.cam.isOrthographicCamera) ? 1 : 0; });
        P.uDRes = T.uniform(new THREE.Vector2(1, 1)); P.uARes = T.uniform(new THREE.Vector2(1, 1));
        // the scene pass: colour (half float, as the pmndrs frame buffer) + depth; scene / camera are set per frame
        /* THE TEAM OUTLINES (2026-10-14): depth WITH stencil, as the classic chain's frame buffer. The unit bodies stamp a
           per-unit stencil ref and the inverted-hull rim draws only where its own body did not; with no stencil attachment
           the test passed everywhere and the rim also traced every interior contour (arm over chest, cape over legs), so it
           stopped following the model's perimeter on WebGPU. The AO / DoF still sample this texture: three-renderer.js
           _ewGpuDepthOnlyViews hands them its depth-only view (WebGPU cannot sample a depth-stencil texture as a whole) */
        var spDepth = new THREE.DepthTexture(1, 1);
        spDepth.format = THREE.DepthStencilFormat; spDepth.type = THREE.UnsignedInt248Type;
        P.sp = T.pass(scene, new THREE.PerspectiveCamera(), { stencilBuffer: true, depthTexture: spDepth });
        P.sp.name = 'ew scene';
        if (typeof P.sp.updateBefore === 'function') {   // THE PANES IN THE FRAME'S OWN PASS: a split-screen frame's scene draw is one draw a pane
            var spUb = P.sp.updateBefore;
            P.sp.updateBefore = function (frame) {
                var IP = _paneMode && _paneMode.inPass;
                if (!IP || !frame || !frame.renderer) return spUb.call(this, frame);
                return _panesDrawInPass(this, spUb, frame, IP);
            };
            P.spPanes = true;
        }
        P.sceneTex = P.sp.getTextureNode('output'); P.depthTex = P.sp.getTextureNode('depth');
        // the classic AO (THE BANDS fix kept: every depth read lands on a texel centre), into its own target
        P.aoTex = T.rtt(_ngAoFrag(P), null, null, { resolutionScale: 0.5 });
        P.aoTex.name = 'ew ao';
        _hdr = false;   // the classic look is the LDR one (see _ngTone): the bloom thresholds read as the classic chain's
        renderer.toneMapping = THREE.NoToneMapping;   // the chain tone-maps; the renderer must not do it again on its own
        _pp = null; _ng = P; _composer = P;
        _applyDofUniforms(); _aaApply(); _applyCinematicUniforms(); _applyRetroUniforms(); _applySceneFog(); _tmSync();
        console.log('[ThreePost] node post chain ready (WEBGPU_PLAN W3) — AO + bloom + tone + ' + _aaResolve().toUpperCase() + ' + DoF + cinematic/retro, on three\'s RenderPipeline' +
            (mods.bloom ? '' : ' (no BloomNode)') + (mods.smaa ? '' : ' (no SMAA)') + (mods.gtao ? '' : ' (no GTAO)'));
    }
    function _ngDrop() {
        var P = _ng; _ng = null;
        if (P) {
            for (var k in P.pipes) { var e = P.pipes[k]; try { e.pipe.dispose(); } catch (x) {} (e.made || []).forEach(function (n) { try { if (n && n.dispose) n.dispose(); } catch (x) {} }); }
            try { P.sp.dispose(); } catch (x) {} try { P.aoTex.dispose(); } catch (x) {}
            if (P.ae) { try { P.ae.rt.dispose(); P.ae.mat.dispose(); } catch (x) {} }
            P.direct = null; _paneDrop();
        }
        if (_composer === P) _composer = null;
        _bloomPass = null; _cinematicPass = null; _retroPass = null; _fxaaPass = null; _smaaPass = null; _stylePass = null;
        _dofPassH = null; _dofPassV = null; _toneMapPass = null; _ssaoPass = null; _ssaoAvail = false; _hdr = false;
        if (_renderer) _renderer.toneMapping = _filmic ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;
    }
    /* uniform object {value} → a node reading it each draw */
    function _ngR(P, o, type) { return P.T.reference('value', type, o); }
    /* a smoothstep that also runs edges high → low (GLSL tolerates it; WGSL leaves it undefined) */
    function _ngSS(T, e0, e1, x) { var t = T.clamp(x.sub(e0).div(e1.sub(e0)), 0, 1); return t.mul(t).mul(T.float(3).sub(t.mul(2))); }
    /* the classic AO shader (_SsaoAoShader) in TSL: depth → view position + a normal off the closer neighbours, a 16-vector
       hemisphere kernel turned by interleaved-gradient noise; branch-free (samples stay in uniform control flow) */
    function _ngAoFrag(P) {
        var T = P.T, U = P.U.ao, F = T.float, V2 = T.vec2, V3 = T.vec3;
        var uR = _ngR(P, U.uRadius, 'float'), uB = _ngR(P, U.uBias, 'float'), uS = _ngR(P, U.uStrength, 'float'), uN = _ngR(P, U.uSamples, 'float');
        var kern = T.uniformArray(_SSAO_KERNEL, 'vec3');
        return T.Fn(function () {
            var dRes = P.uDRes, aRes = P.uARes;
            var rd = function (q) { return P.depthTex.sample(T.floor(q.mul(dRes)).add(0.5).div(dRes)).r; };
            var vp = function (q, d) { return T.getViewPosition(q, d, P.uProjInv); };
            var uv0 = T.floor(T.floor(T.screenCoordinate.xy).mul(dRes.div(aRes))).add(0.5).div(dRes).toVar();
            var d = rd(uv0).toVar();
            var p = vp(uv0, d).toVar();
            var tx = F(1).div(dRes);
            var ox = V2(tx.x, 0), oy = V2(0, tx.y);
            var dr = rd(uv0.add(ox)), dl = rd(uv0.sub(ox)), du = rd(uv0.add(oy)), dd = rd(uv0.sub(oy));
            var px = T.select(T.abs(dr.sub(d)).lessThan(T.abs(dl.sub(d))), vp(uv0.add(ox), dr).sub(p), p.sub(vp(uv0.sub(ox), dl)));
            var py = T.select(T.abs(du.sub(d)).lessThan(T.abs(dd.sub(d))), vp(uv0.add(oy), du).sub(p), p.sub(vp(uv0.sub(oy), dd)));
            var n = T.normalize(T.cross(px, py)).toVar();
            n.assign(T.select(T.dot(n, p.negate()).lessThan(0), n.negate(), n));
            var ang = T.fract(F(52.9829189).mul(T.fract(T.dot(T.screenCoordinate.xy, V2(0.06711056, 0.00583715))))).mul(6.2831853);
            var rv = V3(T.cos(ang), T.sin(ang), 0);
            var t = T.normalize(rv.sub(n.mul(T.dot(rv, n)))).toVar(), b = T.cross(n, t).toVar();
            var occ = F(0).toVar(), cnt = F(0).toVar();
            T.Loop(16, function (o) {
                T.If(F(o.i).greaterThanEqual(uN), function () { T.Break(); });
                var k = kern.element(o.i);
                var sp = p.add(t.mul(k.x).add(b.mul(k.y)).add(n.mul(k.z)).mul(uR)).toVar();
                var suv = T.getScreenPosition(sp, P.uProj).toVar();
                var inb = T.step(0, suv.x).mul(T.step(suv.x, 1)).mul(T.step(0, suv.y)).mul(T.step(suv.y, 1));
                var sq = T.clamp(suv, V2(0), V2(1));
                var sz = vp(sq, rd(sq)).z;
                var rc = T.smoothstep(0, 1, uR.div(T.max(0.0001, T.abs(p.z.sub(sz)))));
                occ.addAssign(inb.mul(T.step(sp.z.add(uB.mul(uR)), sz)).mul(rc));
                cnt.addAssign(1);
            });
            var ao = T.clamp(F(1).sub(occ.div(T.max(1, cnt)).mul(uS)), 0, 1);
            var a = T.select(d.greaterThanEqual(0.99995), F(1), ao);
            return T.vec4(a, a, a, 1);
        })();
    }
    /* the AO multiply: an AO texture blurred 4 × 4 by linear depth (the classic mix), × the colour */
    /* THE AO'S OWN DEPTH (2026-12-05, the steady 60 thread, piece 21; his beacon `gp`, Firefox / Mac, 3456 x 1812: the GTAO pass 3-12 ms
       of the GPU side a frame, the GPU side the frame's limit; mondo: the full resolution stays). The AO is drawn at half size, but
       every one of its 24+ taps (and its normals, 4 more) read the FULL-size depth, 6.3 M texels scattered round each pixel, and the
       blur that lays it on the frame read 17 full-size depth texels and turned each into a distance, at every one of the 6.3 M
       pixels. Now one small pass writes the depth at the AO's own size, once: r = the nearest of the 2 x 2 full-size depths it
       covers (what GTAO's own centre read takes), g = that depth as a distance. GTAO reads r; the blur reads g at the AO texels it
       already samples. The same half-size AO, the same edges (the blur's centre still reads the full-size depth); a quarter of the
       depth memory to walk and no per-tap distance maths. Old way: window.EW_AO_FULL_DEPTH = true, then the chain rebuilds. */
    function _ngAoDepth(P) {
        if (P.aoDepth !== undefined) return P.aoDepth;
        var T = P.T, F = T.float, G = P.G, rt = null;
        try {
            rt = T.rtt(T.Fn(function () {
                var g = P.depthTex.gather().sample(T.uv());
                var d = T.min(T.min(g.x, g.y), T.min(g.z, g.w)).toVar();
                var lz = T.select(P.uOrtho.greaterThan(0.5), d, T.perspectiveDepthToViewZ(d, P.uNear, P.uFar).negate());
                return T.vec4(d, lz, 0, 1);
            })(), null, null, { resolutionScale: 0.5, type: G.FloatType, minFilter: G.NearestFilter, magFilter: G.NearestFilter, depthBuffer: false });
            rt.name = 'ew ao depth';
        } catch (e) { console.warn('[ThreePost] the AO depth failed; GTAO reads the full depth', e); rt = null; }
        P.aoDepth = rt;
        return rt;
    }
    function _ngAoDepthOn() { return !(typeof window !== 'undefined' && window.EW_AO_FULL_DEPTH); }
    function _ngAoMix(P, aoTex, aoD) {
        var T = P.T, F = T.float, V2 = T.vec2;
        return T.Fn(function () {
            var u = T.uv();
            var lin = function (d) { return T.select(P.uOrtho.greaterThan(0.5), d, T.perspectiveDepthToViewZ(d, P.uNear, P.uFar).negate()); };
            var texel = F(1).div(P.uARes);
            var dc = lin(P.depthTex.sample(u).r).toVar();
            var sum = F(0).toVar(), wsum = F(0).toVar();
            for (var j = -1; j <= 2; j++) for (var i = -1; i <= 2; i++) {
                var o = V2(i - 0.5, j - 0.5).mul(texel), q = u.add(o);
                var a = aoTex.sample(q).r, dd = aoD ? aoD.sample(q).g : lin(P.depthTex.sample(q).r);
                var wgt = F(1).div(F(1).add(T.abs(dd.sub(dc)).mul(40).div(T.max(dc, 0.001))));
                sum.addAssign(a.mul(wgt)); wsum.addAssign(wgt);
            }
            return T.select(wsum.greaterThan(0), sum.div(wsum), F(1));
        })();
    }
    /* the tone map of a classic render straight into the canvas (renderDirect's panes): what three does INSIDE every material
       there — renderer.toneMapping ACES / linear × the exposure on the raw colour, output linear (no sRGB decode / encode).
       The chain itself draws no tone map (see _ngBuild). The GLSL mat3 column order. */
    function _ngTone(P, c) {
        var T = P.T, V3 = T.vec3, U = P.U.tone;
        var uE = _ngR(P, U.uExposure, 'float'), uM = _ngR(P, U.uMode, 'float');
        var m3 = function (a, b, d, v) { return a.mul(v.x).add(b.mul(v.y)).add(d.mul(v.z)); };   // GLSL mat3(a, b, d) * v
        var lin = T.max(c.rgb, V3(0));
        var a = m3(V3(0.59719, 0.07600, 0.02840), V3(0.35458, 0.90834, 0.13383), V3(0.04823, 0.01566, 0.83777), lin.mul(uE.div(0.6)));
        var ra = a.mul(a.add(0.0245786)).sub(0.000090537), rb = a.mul(a.mul(0.983729).add(0.4329510)).add(0.238081);
        var aces = T.clamp(m3(V3(1.60475, -0.10208, -0.00327), V3(-0.53108, 1.10813, -0.07276), V3(-0.07367, -0.00605, 1.07602), ra.div(rb)), 0, 1);
        return T.vec4(T.select(uM.greaterThan(0.5), aces, T.clamp(lin.mul(uE), 0, 1)), c.a);
    }
    /* one tilt-shift pass (_TiltShiftShader): blur grows with the distance from the focus line (screen v, 0 = the bottom) */
    function _ngDof(P, src, U) {
        var T = P.T, F = T.float, tex = T.convertToTexture(src);
        var uRes = _ngR(P, U.uResolution, 'vec2'), uDir = _ngR(P, U.uDir, 'vec2'), uFo = _ngR(P, U.uFocus, 'float'),
            uBa = _ngR(P, U.uBand, 'float'), uFe = _ngR(P, U.uFeather, 'float'), uAm = _ngR(P, U.uAmount, 'float');
        return { tex: tex, node: T.Fn(function () {
            var u = T.uv(), dist = T.abs(F(1).sub(u.y).sub(uFo));
            var f = T.clamp(dist.sub(uBa).div(T.max(uFe, 0.001)), 0, 1);
            var r = uAm.mul(f).mul(f);
            var st = uDir.div(uRes).mul(r).toVar();
            var c0 = tex.sample(u).toVar();
            var c = c0.mul(0.2270);
            var W = [0.1946, 0.1216, 0.0541, 0.0162];
            for (var k = 0; k < 4; k++) c = c.add(tex.sample(u.add(st.mul(k + 1))).add(tex.sample(u.sub(st.mul(k + 1)))).mul(W[k]));
            return T.select(r.lessThan(0.05), c0, c);
        })() };
    }
    /* the frame: _CinematicShader + _RetroShader as one pass, in GL screen space (y up) with the sample flipped */
    /* THE RAY SOURCE on the node renderer (_RaySrcShader): the frame's input at 1/8 size, the cells too little lit to be a light
       left dark. Drawn only while the rays are on (_ngRender flips autoUpdate); its first draw is the frame twin's warm-up. */
    function _ngRaySrc(P, tex) {
        var T = P.T, F = T.float, V2 = T.vec2, V3 = T.vec3, uRT = _ngR(P, P.U.cu.uRayThr, 'vec2'), uSky = _ngR(P, P.U.cu.uRaySky, 'float'), LUM = V3(0.299, 0.587, 0.114);
        var rt = T.rtt(T.Fn(function () {
            var u = T.uv(), tx = F(1).div(P.uDRes), acc = V3(0).toVar(), cov = F(0).toVar();
            for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
                var q = u.add(V2(i * 2 - 3, j * 2 - 3).mul(tx));
                var s = tex.sample(q).rgb;
                var k = T.smoothstep(uRT.x, uRT.x.mul(1.8).add(0.04), T.dot(s, LUM));
                k = k.mul(T.select(uSky.greaterThan(0.5), T.step(0.999999, P.depthTex.sample(q).r), F(1)));   // THE SKY'S RAYS: the sky only
                acc.addAssign(s.mul(k)); cov.addAssign(k);
            }
            return T.vec4(acc.div(16).mul(T.smoothstep(0.25, 0.5, cov.div(16))), 1);
        })(), null, null, { resolutionScale: 1 / RAY_SRC_DIV });
        rt.name = 'ew ray source';
        rt.autoUpdate = false;
        return rt;
    }
    function _ngFrame(P, tex, made) {
        var T = P.T, F = T.float, V2 = T.vec2, V3 = T.vec3, V4 = T.vec4, cu = P.U.cu, ru = P.U.ru;
        var raySrc = _ngRaySrc(P, tex); if (made) { made.push(raySrc); made.raySrc = raySrc; }
        var f = function (o) { return _ngR(P, o, 'float'); };
        var uRes = _ngR(P, cu.uResolution, 'vec2'), uTime = f(cu.uTime), uScA = f(cu.uScanlineAlpha), uScS = f(cu.uScanlineScale), uChS = f(cu.uChromaShift),
            uVS = f(cu.uVignetteSize), uVSo = f(cu.uVignetteSoft), uVA = f(cu.uVignetteAmount), uCrt = f(cu.uCrtAmount), uCurv = f(cu.uCurvature),
            uNG = f(cu.uNightGrade), uGn = f(cu.uGain), uNT = _ngR(P, cu.uNightTint, 'vec3'), uSD = f(cu.uSpotDim), uSA = _ngR(P, cu.uSpotA, 'vec3'), uSB = _ngR(P, cu.uSpotB, 'vec3'),
            uSSo = f(cu.uSpotSoft), uSL = f(cu.uSpotLift), uTrip = f(cu.uTrip), uHue = f(cu.uHue), uWarp = f(cu.uWarp), uChR = f(cu.uChromaRadial),
            uGT = _ngR(P, cu.uGradeTint, 'vec3'), uGTA = f(cu.uGradeTintAmt), uMo = f(cu.uMotion), uMoC = _ngR(P, cu.uMotionCenter, 'vec2'), uRip = _ngR(P, cu.uRipple, 'vec4'),
            uCA = _ngR(P, cu.uCssA, 'vec4'), uCB = _ngR(P, cu.uCssB, 'vec4'), uCT1 = _ngR(P, cu.uCssT1, 'vec4'), uCT2 = _ngR(P, cu.uCssT2, 'vec4'), uCM = _ngR(P, cu.uCssM, 'vec2'),
            uFm = f(cu.uFilmic), uRy = f(cu.uRays), uRP = _ngR(P, cu.uRayPos, 'vec2'), uRC = _ngR(P, cu.uRayCol, 'vec3'), uRT = _ngR(P, cu.uRayThr, 'vec2');
        var uPx = f(ru.uPixelSize), uLv = f(ru.uLevels), uDS = f(ru.uDitherStrength), uDSc = f(ru.uDitherScale), uTi = _ngR(P, ru.uTint, 'vec3'),
            uTA = f(ru.uTintAmount), uSat = f(ru.uSaturation), uLIO = _ngR(P, ru.uLevelsInOut, 'vec2'), uGr = f(ru.uGrain), uMM = f(ru.uMaskMode), uGO = f(ru.uGradeOn);
        var LUM = V3(0.299, 0.587, 0.114);
        var S = function (p) { return tex.sample(V2(p.x, F(1).sub(p.y))); };
        var M = function (p) { return P.maskTex.sample(V2(p.x, F(1).sub(p.y))); };
        /* THE CLEAN HDR (2026-10-26, FX-WASH): the float frame can carry an overflowed or broken pixel where many additive
           spell shells stack (a light pillar's top); the classic 8-bit frame clamps them. The grade's mixes then turn it into
           blue/black noise inside the white column, so the grade reads a sane value: 0..16, a broken one as black. */
        var SC = function (p) { var v = S(p); return T.select(v.r.add(v.g).add(v.b).equal(v.r.add(v.g).add(v.b)), T.clamp(v, V4(0), V4(16)), V4(0, 0, 0, 1)); };
        var fetchC = function (p) {   // 6.4 MOTION BLUR: eight taps back along the ray from the blur centre
            var res = SC(p).toVar();
            T.If(uMo.greaterThanEqual(0.001), function () {
                var dm = p.sub(uMoC).mul(uMo.mul(0.14)).toVar(), acc = V4(0).toVar();
                for (var i = 0; i < 8; i++) acc.addAssign(SC(T.clamp(p.sub(dm.mul(i / 7)), V2(0.001), V2(0.999))));
                res.assign(acc.mul(0.125));
            });
            return res;
        };
        var spotMask = function (q, s, asp) {
            var dl = T.length(q.sub(s.xy).mul(asp));
            return T.select(s.z.lessThanEqual(0), F(0), F(1).sub(T.smoothstep(s.z, s.z.mul(F(1).add(uSSo)), dl)));
        };
        var cineAt = function (vUv) {
            var cc = vUv.mul(2).sub(1), cv = cc.mul(F(1).add(uCurv.mul(T.dot(cc, cc)))).div(F(1).add(uCurv.mul(2))).mul(0.5).add(0.5);
            var uv = T.select(uCurv.lessThan(0.001).or(uCrt.lessThan(0.001)), vUv, cv).toVar();
            // the spell warp: the frame breathes / melts
            var wt = uTime.mul(2.1);
            var wv = V2(T.sin(uv.y.mul(11).add(wt)).mul(0.65).add(T.sin(uv.y.mul(27).sub(wt.mul(1.7))).mul(0.35)),
                T.cos(uv.x.mul(13).sub(wt.mul(1.3))).mul(0.65).add(T.cos(uv.x.mul(21).add(wt.mul(2.2))).mul(0.35))).mul(uWarp);
            uv.assign(T.select(uWarp.greaterThan(0.00001), T.clamp(uv.add(wv), V2(0.0005), V2(0.9995)), uv));
            // the impact ripple: a thin ring of refraction racing out of the hit
            var rasp = V2(uRes.x.div(T.max(1, uRes.y)), 1), rdv = uv.sub(uRip.xy).mul(rasp), rl = T.length(rdv), rr = rl.sub(uRip.z);
            var rr2 = rr.add(0.03), band = T.exp(rr.mul(rr).mul(-1400)).sub(T.exp(rr2.mul(rr2).mul(-1400)).mul(0.5));
            var ruv = T.clamp(uv.sub(rdv.div(T.max(rl, 0.0001)).div(rasp).mul(band).mul(uRip.w)), V2(0.0005), V2(0.9995));
            uv.assign(T.select(uRip.w.greaterThan(0.00001), ruv, uv));
            var oob = uv.x.lessThan(0).or(uv.x.greaterThan(1)).or(uv.y.lessThan(0)).or(uv.y.greaterThan(1));
            // the CRT look (chroma + scanlines + flicker) and the spell's radial aberration
            var pxs = uChS.mul(uCrt).div(uRes.x), ab = uv.sub(0.5).mul(uChR.mul(2).div(uRes.x)).toVar();
            var r = fetchC(V2(uv.x.sub(pxs), uv.y).sub(ab)).r;
            var center = fetchC(uv);
            var b = fetchC(V2(uv.x.add(pxs), uv.y).add(ab)).b;
            var g = center.g.toVar();
            T.If(uChR.greaterThan(0.01), function () { g.assign(fetchC(uv.add(V2(ab.y.negate(), ab.x).mul(0.6))).g); });
            var col = V3(r, g, b).toVar();
            // the psychedelic grade: cycling hue + saturation blowout (zero trip = the colour untouched)
            var k = V3(0.57735027), ha = uHue.mul(6.2831853), ca = T.cos(ha), sa = T.sin(ha);
            var hc = col.mul(ca).add(T.cross(k, col).mul(sa)).add(k.mul(T.dot(k, col)).mul(F(1).sub(ca))).toVar();
            hc.assign(T.mix(V3(T.dot(hc, LUM)), hc, F(1).add(uTrip.mul(1.3))));
            hc.assign(T.mix(hc, hc.mul(hc).mul(2), uTrip.mul(0.18)));
            col.assign(T.mix(col, hc, uTrip));
            col.assign(T.mix(col, col.mul(uGT), uGTA));   // the archetype colour push
            // THE SCREEN GRADE (2026-10-07): the CSS filter chain + two colour layers, in display space (_CinematicShader's maths)
            T.If(uCB.w.greaterThan(0.001), function () {
                var W3 = V3(0.2126, 0.7152, 0.0722);
                var sg = T.pow(T.clamp(col, 0, 1), V3(1 / 2.2)).toVar(), o = sg.toVar();
                o.assign(T.mix(o, V3(T.dot(o, W3)), uCA.x));
                o.assign(T.mix(o, V3(T.dot(o, V3(0.393, 0.769, 0.189)), T.dot(o, V3(0.349, 0.686, 0.168)), T.dot(o, V3(0.272, 0.534, 0.131))), uCA.y));
                o.assign(T.mix(o, F(1).sub(o), uCA.z));
                var hca = T.cos(uCA.w), hsa = T.sin(uCA.w);
                o.assign(o.mul(hca).add(T.cross(k, o).mul(hsa)).add(k.mul(T.dot(k, o)).mul(F(1).sub(hca))));
                o.assign(T.mix(V3(T.dot(o, W3)), o, uCB.x));
                o.assign(o.sub(0.5).mul(uCB.y).add(0.5));
                o.assign(T.clamp(o.mul(uCB.z), 0, 1));
                var layer = function (t, m) {
                    var sc = t.rgb;
                    var ov = T.mix(o.mul(sc).mul(2), F(1).sub(F(1).sub(o).mul(F(1).sub(sc)).mul(2)), T.step(0.5, o));
                    var scr = F(1).sub(F(1).sub(o).mul(F(1).sub(sc)));
                    var r2 = T.select(m.greaterThan(2.5), ov, T.select(m.greaterThan(1.5), scr, T.select(m.greaterThan(0.5), o.mul(sc), sc)));
                    o.assign(T.mix(o, r2, t.w));
                };
                layer(uCT1, uCM.x);
                layer(uCT2, uCM.y);
                col.assign(T.pow(T.mix(sg, T.clamp(o, 0, 1), T.clamp(uCB.w, 0, 1)), V3(2.2)));
            });
            var asp = V2(uRes.x.div(T.max(uRes.y, 1)), 1);
            var spot = T.select(uSD.greaterThan(0.001), T.max(spotMask(uv, uSA, asp), spotMask(uv, uSB, asp)), F(0)).toVar();
            // THE LIGHT RAYS (_CinematicShader lightRays): the bright pixels between this one and the key light, fading with the distance
            T.If(uRy.greaterThan(0.001), function () {
                var dd = uRP.sub(uv), ln = T.length(dd);
                var st = dd.mul(T.min(ln, 0.6).div(T.max(ln, 0.0001)).div(24)).toVar();
                var jt = T.fract(T.sin(T.dot(uv.mul(uRes), V2(12.9898, 78.233))).mul(43758.5453)).toVar();
                var acc = V3(0).toVar(), w = 1;
                for (var i = 0; i < 24; i++) {   // THE RAY SOURCE: the light sources only (a star throws nothing)
                    var rq = T.clamp(uv.add(st.mul(jt.add(i))), V2(0.001), V2(0.999));
                    acc.addAssign(raySrc.sample(V2(rq.x, F(1).sub(rq.y))).rgb.mul(w));
                    w *= 0.93;
                }
                col.addAssign(acc.mul(uRT.y.div(9)).mul(uRC).mul(uRy));
            });
            col.mulAssign(uGn);   // the Brightness slider (1 = untouched)
            T.If(uFm.greaterThan(0.5), function () {   // Filmic Tone (_CinematicShader ewFilmic: decode · ACES · encode)
                var m3 = function (a, b, d, v) { return a.mul(v.x).add(b.mul(v.y)).add(d.mul(v.z)); };
                var lv = T.pow(T.max(col, V3(0)), V3(2.2)).mul(1.3 / 0.6);
                var a = m3(V3(0.59719, 0.07600, 0.02840), V3(0.35458, 0.90834, 0.13383), V3(0.04823, 0.01566, 0.83777), lv);
                var ra = a.mul(a.add(0.0245786)).sub(0.000090537), rb = a.mul(a.mul(0.983729).add(0.4329510)).add(0.238081);
                var o = m3(V3(1.60475, -0.10208, -0.00327), V3(-0.53108, 1.10813, -0.07276), V3(-0.07367, -0.00605, 1.07602), ra.div(rb));
                col.assign(T.pow(T.clamp(o, 0, 1), V3(1 / 2.2)));
            });
            var sl = T.pow(T.sin(uv.y.mul(uRes.y).mul(uScS).mul(3.14159)).mul(0.5).add(0.5), 1.2);
            col.mulAssign(F(1).sub(uScA.mul(uCrt).mul(F(1).sub(sl))));
            col.mulAssign(F(1).sub(uCrt.mul(0.006).mul(T.sin(uTime.mul(8.3)))));
            // the night grade: cool tint + desaturate + crushed shadows; the pools stay lit (zero = untouched)
            var ng = T.clamp(uNG, 0, 1).mul(F(1).sub(uSL.mul(spot)));
            col.assign(T.mix(col, V3(T.dot(col, LUM)), ng.mul(0.35)));
            col.mulAssign(T.mix(V3(1), uNT, ng));
            var cr = T.clamp(col, 0, 1);   // the crush curve is a 0..1 curve (the classic frame is clamped); past 1 it went negative
            col.assign(T.mix(col, T.max(col, V3(1)).mul(cr.mul(cr).mul(V3(3).sub(cr.mul(2)))), ng.mul(0.30)));
            // the vignette (independent of the CRT look); the night grade closes the corners in further
            var vc = uv.sub(0.5), vig = _ngSS(T, uVS, uVS.sub(uVSo), T.dot(vc, vc));
            col.mulAssign(T.mix(F(1), vig, T.clamp(uVA.add(uNG.mul(0.35)), 0, 1)));
            // the world drops away, the spell does not: hot pixels and the pools keep their light
            var slum = T.dot(col, LUM), keep = T.max(spot, T.smoothstep(0.45, 0.95, slum));
            col.assign(T.mix(V3(slum), col, T.mix(F(1).sub(uSD.mul(0.45)), F(1), keep)));
            col.mulAssign(T.mix(F(1).sub(uSD), F(1), keep));
            return T.select(oob, V4(0, 0, 0, 1), V4(col, center.a));
        };
        var m2 = function (a, b) { return a.mul(2).add(b.mul(3)).sub(a.mul(b).mul(4)); };   // the 2 × 2 Bayer cell: 0 2 / 3 1
        var retroAt = function (vUv) {
            var uv = vUv.toVar();
            T.If(uPx.greaterThan(1), function () {
                var cells = uRes.div(uPx), snapped = T.floor(vUv.mul(cells)).add(0.5).div(cells);
                var mk = T.max(M(snapped).r, M(vUv).r);
                uv.assign(T.select(uMM.greaterThan(0.5), T.mix(vUv, snapped, T.step(0.35, mk)), snapped));
            });
            var src = S(uv).toVar();
            T.If(P.cineOn.greaterThan(0.5), function () { src.assign(cineAt(uv)); });
            var c = src.rgb.toVar();
            T.If(uGO.greaterThan(0.5), function () {   // the grade (Color Grade toggle): levels, saturation, tint
                c.assign(T.clamp(c.sub(uLIO.x).div(T.max(0.001, uLIO.y.sub(uLIO.x))), 0, 1));
                c.assign(T.mix(V3(T.dot(c, LUM)), c, uSat));
                c.assign(T.mix(c, c.mul(uTi), uTA));
            });
            T.If(uGO.greaterThan(0.5).or(uDS.greaterThan(0.001)), function () {   // ordered dither + quantize (cells ride the snapped grid); Dither 0 = no weave
                var dc = T.floor(uv.mul(uRes).div(T.max(1, uDSc)));
                var bay = m2(T.mod(dc.x, 2), T.mod(dc.y, 2)).mul(4).add(m2(T.mod(T.floor(dc.x.mul(0.5)), 2), T.mod(T.floor(dc.y.mul(0.5)), 2))).div(16);
                c.addAssign(bay.sub(0.5).mul(uDS.div(uLv)));
                c.assign(T.floor(c.mul(uLv).add(0.5)).div(uLv));
            });
            var hp = uv.mul(uRes).add(T.fract(uTime));   // a little animated grain over the static dither
            c.addAssign(T.fract(T.sin(T.dot(hp, V2(127.1, 311.7))).mul(43758.5453)).sub(0.5).mul(uGr));
            return V4(T.clamp(c, 0, 1), 1);
        };
        return T.Fn(function () {
            var u = T.uv(), vUv = V2(u.x, F(1).sub(u.y));
            var out = S(vUv).toVar();
            T.If(P.retroOn.greaterThan(0.5), function () { out.assign(retroAt(vUv)); })
                .ElseIf(P.cineOn.greaterThan(0.5), function () { out.assign(cineAt(vUv)); });
            return out;
        })();
    }
    /* the set of parts this frame wants; a pipeline per set, built once */
    function _ngSig(cam) {
        var P = _ng, aa = _aaResolve();
        if (aa === 'smaa' && !P.mods.smaa) aa = P.mods.fxaa ? 'fxaa' : 'off';
        if (aa === 'fxaa' && !P.mods.fxaa) aa = 'off';
        var ao = (_ssaoPass && _ssaoPass.enabled) ? ((_ssaoMode() === 'n8ao' && P.mods.gtao && cam && cam.isPerspectiveCamera) ? 'gtao' : 'classic') : 'off';
        /* THE ZERO STRENGTH (2026-11-10, the frame rate plan, fix 1): both AO looks of this chain multiply the frame by
           mix(1, ao, strength) / 1 - occ * strength, which is exactly 1 at strength 0 (the shipped setup's value), yet the
           half-size AO pass and its full-size mix still drew every frame. At 0 the set is the one without AO: two passes
           fewer, the same picture. _ssaoApply writes the strength each frame before this runs, so the slider brings the
           passes back the frame it moves. The row and the setting stay. Off: window.EW_AO_AT_ZERO = true (live). */
        if (ao !== 'off' && !(_ssaoPass.aoMat.uniforms.uStrength.value > 0) && !(typeof window !== 'undefined' && window.EW_AO_AT_ZERO)) ao = 'off';
        var bloom = !!(_bloomPass && _bloomPass.enabled && P.mods.bloom), dof = !!(_dofPassH && _dofPassH.enabled);
        var frame = !!((_cinematicPass && _cinematicPass.enabled) || (_retroPass && _retroPass.enabled) || _aeEnabled());
        var style = _styleMode() > 0;   // THE ENTROPY STYLE: a part of the set, so Off costs no pass
        return { aa: aa, ao: ao, bloom: bloom, dof: dof, style: style, frame: frame, cam: ao === 'gtao' ? cam : null,
            key: aa + '|' + ao + (ao === 'gtao' ? ':' + cam.uuid + (_ngAoDepthOn() ? '' : ':fd') : '') + '|' + (bloom ? 'B' : '-') + (dof ? 'D' : '-') + (style ? 'S' : '-') + (frame ? 'F' : '-') };
    }
    function _ngBuild(o) {
        var P = _ng, T = P.T, made = [], passes = 1;
        /* NO tone map in the chain: that is the classic look. The classic chain's scene renders into the composer's target, and
           three r153+ applies renderer.toneMapping only to a render into the CANVAS (WebGLRenderer: "_currentRenderTarget ===
           null"), so with Post FX on the classic frame has never been tone-mapped since the R1 upgrade (and its HDR chain never
           runs: _hdrSupported reads !THREE.NoToneMapping, which is 0). Tone-mapping here made the menu's darks black and its
           lights hot ("the whole scene is too dark", 2026-10-04). renderDirect's panes do draw to the canvas there: _ngDirect
           keeps _ngTone. */
        var col = P.sceneTex, lit = col;
        /* THE LDR FRAME (2026-11-05, mondo: "the hit flash is causing these long streaks of light"): the classic chain's scene
           target is 8-bit, so every pass after it (AO mix, bloom, SMAA, the tilt-shift DoF, the rays) reads light clamped
           at 1. This chain's scene target is half float and nothing clamped it before the frame's 0..16, so THE HIT BLINK's
           white (emissive × 60 on a textured body) reached the DoF at ~60: its far taps carry 1/60 of the weight, still a
           full white each, and the two blur passes laid long stripes of the body across the screen (and the rays /
           bloom smeared it the same way). The chain reads the light the classic one reads: 0..1, a broken pixel as black. */
        var ldrIn = function (v) {
            var sum = v.r.add(v.g).add(v.b);
            return T.select(sum.equal(sum), T.clamp(v, T.vec4(0), T.vec4(1)), T.vec4(0, 0, 0, 1));
        };
        if (o.ao !== 'off') {
            var aoT = P.aoTex, aoD = null;
            if (o.ao === 'gtao') {
                aoD = _ngAoDepthOn() ? _ngAoDepth(P) : null;   // THE AO'S OWN DEPTH
                var g = P.mods.gtao.ao(aoD || P.depthTex, null, o.cam);
                g.resolutionScale = 0.5; made.push(g);
                aoT = g.getTextureNode(); o.gtao = g;
            }
            var aoF = _ngAoMix(P, aoT, aoD);
            lit = T.vec4(col.rgb.mul(o.ao === 'gtao' ? T.mix(T.float(1), aoF, T.clamp(_ngR(P, P.U.ao.uStrength, 'float'), 0, 1)) : aoF), col.a);
            passes++;
        }
        if (o.bloom) {
            var bl = P.mods.bloom.bloom(ldrIn(col), P.bS, P.bR, P.bT); made.push(bl);
            lit = T.vec4(lit.rgb.add(bl.rgb), lit.a);
            passes += 11;
        }
        var ldr = ldrIn(lit);
        if (o.aa === 'smaa') { ldr = P.mods.smaa.smaa(ldr); made.push(ldr); passes += 4; }
        else if (o.aa === 'fxaa') { ldr = P.mods.fxaa.fxaa(ldr); made.push(ldr); passes += 2; }
        if (o.dof) {
            var dh = _ngDof(P, ldr, P.U.dofH); made.push(dh.tex);
            var dv = _ngDof(P, dh.node, P.U.dofV); made.push(dv.tex);
            ldr = dv.node; passes += 2;
        }
        if (o.style) { ldr = _ngStyle(P, ldr, made); passes++; }   // THE ENTROPY STYLE: under the cinematic / retro frame
        var frameIn = null;
        if (o.frame) {
            frameIn = T.convertToTexture(ldr); if (frameIn !== ldr) { made.push(frameIn); passes++; }
            ldr = _ngFrame(P, frameIn, made);
        }
        var pipe = new P.G.RenderPipeline(_renderer);
        pipe.outputColorTransform = false;   // the tone map + the encode are the chain's own (the board's output stays linear)
        pipe.outputNode = ldr;
        return { pipe: pipe, made: made, frameIn: frameIn, gtao: o.gtao || null, passes: passes, raySrc: made.raySrc || null };
    }
    function _ngRender() {
        var P = _ng, r = _renderer, sc = P.rp.scene, cam = P.rp.camera;
        if (!sc || !cam) return;
        if (!_ngV2) _ngV2 = new THREE.Vector2();
        var ds = r.getDrawingBufferSize(_ngV2), half = !(_ssaoPass && _ssaoPass.half === false);
        P.cam = cam;
        P.sp.scene = sc; P.sp.camera = cam;
        P.uDRes.value.set(Math.max(1, ds.x), Math.max(1, ds.y));
        /* the CSS-px resolution the frame / DoF / FXAA uniforms read: resize() skips while the chain is still loading (the
           menu sized the canvas then), which left the retro pixel grid at the boot size (blocks too big: "too pixelated") */
        if (!P.css) P.css = new THREE.Vector2();
        r.getSize(P.css);
        var cr = P.U.cu.uResolution.value;
        if (P.css.x > 0 && P.css.y > 0 && (cr.x !== P.css.x || cr.y !== P.css.y)) resize(P.css.x, P.css.y);
        var sc2 = half ? 0.5 : 1;
        if (P.aoTex.getResolutionScale() !== sc2) P.aoTex.setResolutionScale(sc2);
        P.uARes.value.set(Math.max(1, Math.floor(ds.x * sc2)), Math.max(1, Math.floor(ds.y * sc2)));
        var o = _ngSig(cam), e = P.pipes[o.key];
        if (!e) { e = P.pipes[o.key] = _ngBuild(o); console.log('[ThreePost] node post chain: built [' + o.key + ']'); }
        /* THE FRAME TWIN (2026-10-07): a spell grade, a drama dim, an impact ripple or a screen grade switches the frame pass
           on, and that is a different pipeline (its own textures, the frame shader, every pass after the scene recompiled):
           built and compiled in the middle of the cast, the frozen screen at a whole-screen spell. The first frame a set is
           drawn without the frame, its twin with the frame (both halves off: the picture untouched) is drawn first, once, so
           its pipelines exist before any spell asks for them; the real frame then draws over it. */
        if (!o.frame && !(P.warm || (P.warm = {}))[o.key]) {
            P.warm[o.key] = 1;
            var tk = o.key.slice(0, -1) + 'F', te = P.pipes[tk];
            if (!te) {
                var to = { aa: o.aa, ao: o.ao, bloom: o.bloom, dof: o.dof, style: o.style, frame: true, cam: o.cam, key: tk };
                te = P.pipes[tk] = _ngBuild(to); console.log('[ThreePost] node post chain: warmed [' + tk + ']');
            }
            P.cineOn.value = 0; P.retroOn.value = 0;
            var ac0 = r.autoClear;
            try { te.pipe.render(); } catch (x) { console.warn('[ThreePost] frame twin warm-up failed', x); } finally { r.autoClear = ac0; }
        }
        P.sig = o.key; P.cur = e; P.frameIn = e.frameIn; P.lastPasses = e.passes;
        if (e.gtao) {   // GTAO: the AO radius in the context's own world units (setSsaoScale), as the classic one
            var au = P.U.ao; e.gtao.radius.value = au.uRadius.value; e.gtao.thickness.value = au.uRadius.value; e.gtao.samples.value = Math.max(4, Math.min(16, au.uSamples.value | 0));
            if (o.ao === 'gtao') P.uARes.value.set(Math.max(1, Math.round(ds.x * 0.5)), Math.max(1, Math.round(ds.y * 0.5)));
        }
        if (_bloomPass && _bloomPass.enabled) { P.bS.value = Math.max(0, _bloomPass.strength); P.bR.value = Math.max(0, Math.min(1, _bloomPass.radius)); P.bT.value = _bloomPass.threshold; }
        P.cineOn.value = (_cinematicPass && _cinematicPass.enabled) ? 1 : 0;
        P.retroOn.value = (_retroPass && _retroPass.enabled) ? 1 : 0;
        _moodSync({ k: P.st.moodK, sh: P.st.moodSh, hi: P.st.moodHi, a: P.st.moodA, n: P.st.glowN, asp: P.st.asp, tape: P.st.tape }, P.glowPv, P.glowCv, P.cam);
        P.st.mode.value = _styleMode(); P.st.inkW.value = _styleInkPx(); var _smt = _styleMaskTex(); P.st.unitK.value = _smt ? _styleUnitK() : 1; P.st.grass.value = (_smt && (_styleGrassU() || _styleNeon() || _styleLiquid())) ? 1 : 0; P.st.ink.value = +_style.ink || 0; P.st.bands.value = +_style.bands || 0; P.st.amount.value = (_style.amount === undefined) ? 1 : +_style.amount; var _spl = _stylePal(); P.st.palSh.value.set(_spl.sh[0], _spl.sh[1], _spl.sh[2]); P.st.palHi.value.set(_spl.hi[0], _spl.hi[1], _spl.hi[2]);
        if (e.raySrc) e.raySrc.autoUpdate = P.cineOn.value > 0.5 && P.U.cu.uRays.value > 0.001;   // THE RAY SOURCE: drawn only while the rays are on
        var mt = P.U.ru.tMask.value; P.maskTex.value = mt || _smt || P.ph;
        var ac = r.autoClear;
        try { e.pipe.render(); } finally { r.autoClear = ac; }
    }
    /* THE AUTO EXPOSURE on the node renderer: the frame's input (before the grades) down to 16 × 16 by one draw, read back
       without stalling (readRenderTargetPixelsAsync) — the gain follows one read later, which the ease never notices */
    function _ngAeMeasure() {
        var P = _ng, A = P.ae, src = P.frameIn && P.frameIn.value;
        if (!src || (A && A.busy)) return false;
        var T = P.T, G = P.G;
        if (!A) {
            A = P.ae = { busy: false, rt: new G.RenderTarget(16, 16, { depthBuffer: false }), mat: new G.NodeMaterial(), src: T.texture(src) };
            A.mat.fragmentNode = T.Fn(function () {
                var u = T.uv(), c = T.vec3(0).toVar();
                for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) c.addAssign(A.src.sample(u.add(T.vec2((i - 1.5) * 0.0125, (j - 1.5) * 0.0125))).rgb);
                return T.vec4(c.div(16), 1);
            })();
            A.quad = new G.QuadMesh(A.mat);
        }
        A.src.value = src;
        var r = _renderer, prevRT = r.getRenderTarget(), prevAuto = r.autoClear;
        try { r.setRenderTarget(A.rt); r.autoClear = true; A.quad.render(r); }
        catch (e) { AE_ON = false; return false; }
        finally { r.setRenderTarget(prevRT); r.autoClear = prevAuto; }
        A.busy = true;
        r.readRenderTargetPixelsAsync(A.rt, 0, 0, 16, 16).then(function (b) {
            A.busy = false;
            if (!b || b.length < 64) return;
            var stride = b.length >= 1024 ? Math.round((b.length - 64) / 15) : 64;   // WebGPU pads each row to 256 bytes
            var sum = 0, wsum = 0;
            for (var y = 0; y < 16; y++) for (var x = 0; x < 16; x++) {
                var i = y * stride + x * 4, lum = (0.2126 * b[i] + 0.7152 * b[i + 1] + 0.0722 * b[i + 2]) / 255;
                var w = 1 - 0.6 * Math.hypot(x / 15 - 0.5, y / 15 - 0.5) / 0.707;
                sum += lum * w; wsum += w;
            }
            _ae.lum = wsum ? sum / wsum : AE_TARGET;
            _ae.target = Math.max(AE_MIN, Math.min(AE_MAX, Math.pow(AE_TARGET / Math.max(0.03, _ae.lum), 0.55)));
        }, function () { A.busy = false; });
        return true;
    }
    /* renderDirect on the node renderer: the pane into its own half-float target, then the tone map into the caller's
       viewport / scissor (the canvas is drawn with no tone mapping of its own while the chain is up) */
    function _ngDirect(scene, cam, rect) {
        var P = _ng, r = _renderer, T = P.T, G = P.G, pr = r.getPixelRatio();
        var size = r.getDrawingBufferSize(new THREE.Vector2());
        var R2 = rect || { x: 0, y: 0, w: size.x / pr, h: size.y / pr };
        var w = Math.max(1, Math.round(R2.w * pr)), h = Math.max(1, Math.round(R2.h * pr));
        /* THE PANES (2026-10-07): a target per pane size, kept (see renderDirect) — one shared target was resized back and
           forth every frame when the panes differ by a pixel, each resize a new texture + depth on the GPU and new bindings */
        var D = _paneTarget(w, h, function (W, H) {
            var d = { rt: new G.RenderTarget(W, H, { type: THREE.HalfFloatType, stencilBuffer: true }), mat: new G.NodeMaterial() };   // stencil: the team outlines' mask
            d.tex = T.texture(d.rt.texture);
            d.mat.fragmentNode = _ngTone(P, d.tex);
            d.quad = new G.QuadMesh(d.mat);
            return d;
        });
        P.direct = D;
        var prevRT = r.getRenderTarget(), prevAuto = r.autoClear;
        try { r.setRenderTarget(D.rt); r.autoClear = true; r.render(scene, cam); } finally { r.setRenderTarget(prevRT); r.autoClear = prevAuto; }
        _tmSync();
        D.quad.render(r);   // the splitscreen draws its panes with autoClear off: a cleared blit would wipe the panes before it
    }
    /* the warm-up compiles into the scene pass's target, so its pipelines are the ones the frame draws with */
    /* THE WARM TARGET (2026-10-25): three keys a program on the target it draws to (tone map, colour space) — the frame draws the
       scene into the chain's target, so a renderer.compile() with no target set built the CANVAS twin of every material, never
       drawn (sandbox, the Fairy Forest clearing: 14 such programs after one walk, and the stage warm-up saved nothing). The
       classic and pmndrs chains hand their scene target too; with no chain up (Low mode / before init) the frame draws to the
       canvas and null is right. */
    function warmTarget() {
        if (_ng) return _ng.sp.renderTarget;
        if (!_ready) return null;
        if (_pp && _pp.composer) return _pp.composer.inputBuffer || null;
        if (_composer) return _composer.readBuffer || _composer.renderTarget1 || null;
        return null;
    }
    function getPostChain() {
        if (_ng) return { lib: 'node', passes: _ng.lastPasses || 0, effectsA: _ng.sig, ao: _ng.cur ? (_ng.cur.gtao ? 'gtao' : (_ng.sig && _ng.sig.indexOf('|classic|') >= 0 ? 'classic' : 'off')) : 'off', n8ao: 'idle', pipelines: Object.keys(_ng.pipes).length };
        if (_pp) {
            return { lib: 'pmndrs', passes: _pp.lastPasses || 0, effectsA: _pp.sigA, ao: _pp.n8 && _pp.n8.enabled ? 'n8ao' : (_pp.aoPass.enabled ? 'classic' : 'off'), n8ao: _pp.n8state || 'idle' };
        }
        return { lib: _composer ? 'three' : 'none', passes: _composer ? _composer.passes.filter(function (p) { return p.enabled; }).length : 0 };
    }

    /* WEBGPU_PLAN W4: the board renderer was rebuilt (three-renderer.js, after a lost WebGPU device) on the same canvas and
       scene. The node chain's graphs, stand-ins and targets hold no GPU state and stay; its RenderPipelines, the exposure
       readback and the pane blit are rebuilt on first use (an old device's readback would never come back). */
    function swapRenderer(renderer) {
        if (!renderer || renderer === _renderer) return;
        var old = _renderer;
        _renderer = renderer;
        renderer.shadowMap.enabled = (_shadowQuality !== 'off');
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.setClearColor(0x000000, 0);
        renderer.toneMappingExposure = old ? old.toneMappingExposure : renderer.toneMappingExposure;
        if (_ng) { _ng.pipes = {}; _ng.warm = {}; _ng.sig = null; _ng.cur = null; _ng.frameIn = null; _ng.ae = null; _ng.direct = null; renderer.toneMapping = THREE.NoToneMapping; }
        else {
            renderer.toneMapping = old ? old.toneMapping : THREE.LinearToneMapping;
            if (renderer.isWebGPURenderer && _scene && !(typeof window !== 'undefined' && window.EW_PERF_LOW)) {   // the chain never came up on the old one
                var sz = renderer.getSize(new THREE.Vector2());
                _ngStart(renderer, _scene, sz.x || 960, sz.y || 540);
            }
        }
        console.log('[ThreePost] board renderer swapped — the node post chain rebuilds its pipelines');
    }
    function init(renderer, scene, w, h) {
        _renderer = renderer;
        _scene = scene;

        // Filmic (ACESFilmic) tone mapping by default: richer contrast + a real
        // highlight rolloff, which is a big part of the HD-2D look. Falls back
        // to LinearToneMapping (the old pipe: exposure multiply + clamp) via the
        // pause-menu "Filmic Tone" toggle. Either way toneMappingExposure works,
        // so the day/night exposure grade + Brightness slider are unaffected.
        renderer.toneMapping = _filmic ? THREE.ACESFilmicToneMapping : THREE.LinearToneMapping;
        renderer.toneMappingExposure = _filmic ? FILMIC_EXPOSURE_COMP : 1.0;
        renderer.setClearColor(0x000000, 0);

        // Sun shadows (the depth pass is skipped entirely at quality 'off').
        // PCFSoft = the soft-edged look; meshes opt in via castShadow/
        // receiveShadow flags set by the renderer after each rebuild.
        // RENDERER_PLAN R2: the current three.js dropped PCFSoftShadowMap (its PCF now filters through a hardware shadow
        // sampler, which IS the soft look) and warns + falls back to PCF itself; read the chunk so we pick PCF outright there.
        renderer.shadowMap.enabled = (_shadowQuality !== 'off');
        var _pcfSoft = !renderer.isWebGPURenderer && !!(THREE.PCFSoftShadowMap !== undefined && THREE.ShaderChunk && THREE.ShaderChunk.shadowmap_pars_fragment && THREE.ShaderChunk.shadowmap_pars_fragment.indexOf('SHADOWMAP_TYPE_PCF_SOFT') >= 0);
        renderer.shadowMap.type = _pcfSoft ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;

        _initLighting(scene);

        // Low mode must avoid allocating the composer, not merely disable
        // passes: bloom alone owns eleven render targets. Both the board and
        // HQ already support direct rendering with lighting/tone mapping.
        if (typeof window !== 'undefined' && window.EW_PERF_LOW) return;
        /* WEBGPU_PLAN W3: both chains below are WebGL-only (three's EffectComposer, pmndrs postprocessing); the node renderer
           gets the RenderPipeline chain (_ngStart) once its add-on nodes load. Until then — or if they never do — render() /
           renderScene() draw straight to the screen (tone-mapped by the renderer itself) but still run the lights' sync. */
        if (renderer.isWebGPURenderer) {
            _ready = true;
            console.log('[ThreePost] node renderer: building the node post chain (WEBGPU_PLAN W3) — direct render until it is up, sun shadows (' + _shadowQuality + ')');
            _ngStart(renderer, scene, w, h);
            return;
        }

        // RENDERER_PLAN R5: the pmndrs chain first; the three.js chain below is the fallback
        if (_ppWanted() && _ppInit(renderer, scene, w, h)) {
            _ready = true;
            console.log('[ThreePost] initialized (pmndrs postprocessing) — AO + AA/bloom/tone in one pass + DoF + cinematic/retro in one pass, sun shadows (' + _shadowQuality + '), filmic tone (' + (_filmic ? 'on' : 'off') + ')');
            return;
        }

        if (!THREE.EffectComposer || !THREE.RenderPass || !THREE.UnrealBloomPass || !THREE.ShaderPass) {
            console.warn('[ThreePost] postprocessing classes not found — running without post-fx');
            return;
        }

        _hdr = _hdrSupported(renderer);
        var rt = new THREE.WebGLRenderTarget(w, h, {
            minFilter: THREE.LinearFilter,
            magFilter: THREE.LinearFilter,
            format: THREE.RGBAFormat,
            type: _hdr ? THREE.HalfFloatType : THREE.UnsignedByteType,   // THE HDR BLOOM: linear light survives past 1.0
            /* Stencil ON: unit team outlines (three-renderer.js) stamp each
               model body's pixels with a per-unit stencil ref and mask the
               inverted-hull rim against it, so only the true screen-space
               perimeter survives — no stencil attachment would silently
               degrade back to full interior contour lines. The attachment
               becomes DEPTH_STENCIL; nothing else in the chain reads depth
               from this target, so it's free beyond a little VRAM. */
            stencilBuffer: true
        });

        _composer = new THREE.EffectComposer(renderer, rt);

        var renderPass = new THREE.RenderPass(scene, null);
        renderPass.clear = true;
        renderPass.clearAlpha = 0;
        (function (rp) {   // THE SKY'S RAYS: the scene's sky as a mask, while the read buffer's depth is still the scene's
            var r0 = rp.render;
            rp.render = function (r, wb, rb) { var o = r0.apply(this, arguments); try { _skyMaskAfterScene(r, rb); } catch (e) { _skyMaskTex = null; } return o; };
        })(renderPass);
        _composer.addPass(renderPass);

        // THE THIRD PASS 3.4: SSAO right after the scene, off the depth the RenderPass just wrote (no second scene render)
        try {
            _ssaoAvail = _ssaoAttachDepth(renderer);
            if (_ssaoAvail && THREE.Pass && THREE.Pass.FullScreenQuad) { _ssaoPass = new _SsaoPass(); _ssaoPass.enabled = _ssaoWanted(); _composer.addPass(_ssaoPass); }
            else _ssaoAvail = false;
        } catch (e) { _ssaoAvail = false; _ssaoPass = null; console.warn('[ThreePost] SSAO unavailable', e); }
        // THE ENTROPY STYLE: right after the scene (and the AO), while the read buffer's depth is still the scene's
        try {
            _stylePass = new THREE.ShaderPass(_StyleShader);
            (function (sp) {
                var r0 = sp.render;
                sp.render = function (r, wb, rb, dt, mask) {
                    _styleSync(sp.uniforms, rb.width, rb.height, _styleCam() || (_composer.passes[0] && _composer.passes[0].camera), _ssaoAvail ? (rb.depthTexture || null) : null);
                    r0.call(sp, r, wb, rb, dt, mask);
                };
            })(_stylePass);
            _styleApply();
            _composer.addPass(_stylePass);
        } catch (e) { _stylePass = null; console.warn('[ThreePost] the Entropy Style pass failed', e); }

        // Bloom — blooms the raw scene before AA/cinematic. Driven each frame by
        // _applyCurrent (env grade floored to the user strength) and gated by the
        // pause-menu toggle. This pass was previously never created, so bloom did
        // nothing; instantiating it here is what makes the glow visible at all.
        if (THREE.UnrealBloomPass) {
            _bloomPass = new THREE.UnrealBloomPass(
                new THREE.Vector2(w, h), BLOOM_USER_STRENGTH, BLOOM_USER_RADIUS, BLOOM_USER_THRESHOLD
            );
            _bloomPass.enabled = (BLOOM_USER_STRENGTH > 0);
            _composer.addPass(_bloomPass);
            if (_hdr) _hdrBloomTargets(_bloomPass);
        }
        if (_hdr) {
            /* THE TONE MAP PASS — right after the bloom: the HDR frame (+ its bloom) → ACES / linear × exposure → sRGB LDR,
               alpha kept; everything downstream (DoF, AA, cinematic, retro) reads what it always read. */
            _toneMapPass = new THREE.ShaderPass(_ToneMapShader);
            _composer.addPass(_toneMapPass);
            renderer.toneMapping = THREE.NoToneMapping;
            _recompileSceneMaterials();   // r128 keys a material's program on the tone mapping at compile — anything already compiled with ACES rebuilds linear
            _tmSync();
        }

        // Tilt-shift DoF — after bloom (so the glow melts into the blur), before
        // FXAA/cinematic/retro. Two passes of the same separable gaussian.
        _dofPassH = new THREE.ShaderPass(_TiltShiftShader);
        _dofPassH.material.uniforms['uResolution'].value.set(w, h);
        _dofPassH.material.uniforms['uDir'].value.set(1, 0);
        _composer.addPass(_dofPassH);
        _dofPassV = new THREE.ShaderPass(_TiltShiftShader);
        _dofPassV.material.uniforms['uResolution'].value.set(w, h);
        _dofPassV.material.uniforms['uDir'].value.set(0, 1);
        _composer.addPass(_dofPassV);
        _applyDofUniforms();

        if (THREE.FXAAShader) {
            _fxaaPass = new THREE.ShaderPass(THREE.FXAAShader);
            var pixelRatio = renderer.getPixelRatio();
            _fxaaPass.material.uniforms['resolution'].value.set(
                1 / (w * pixelRatio), 1 / (h * pixelRatio)
            );
            _fxaaPass.enabled = _fxaaWanted;
            _composer.addPass(_fxaaPass);
        } else {
            console.warn('[ThreePost] FXAAShader not found — skipping FXAA');
        }
        if (THREE.SMAAPass) {   // 7.5: SMAA beside FXAA — one of the two runs (setAA)
            try { var _pr2 = renderer.getPixelRatio(); _smaaPass = new THREE.SMAAPass(w * _pr2, h * _pr2); _composer.addPass(_smaaPass); } catch (e) { _smaaPass = null; console.warn('[ThreePost] SMAAPass failed', e); }
        }
        _aaApply();

        _cinematicPass = new THREE.ShaderPass(_CinematicShader);
        _cinematicPass.material.uniforms['uResolution'].value.set(w, h);
        (function (cp) {   // THE RAY SOURCE: the light sources of this pass's input, before it draws
            var cr = cp.render;
            cp.render = function (r, wb, rb) {
                if (rb) _raySrcRender(r, rb.texture, rb.width, rb.height, cp.material.uniforms, _skyMaskTex);   // (THE SKY'S RAYS: the mask made right after the scene)
                return cr.apply(this, arguments);
            };
        })(_cinematicPass);
        _applyCinematicUniforms();
        _composer.addPass(_cinematicPass);

        // Retro / Haunted-PS1 pass — LAST, so grade + dither are the final thing
        // the eye sees (per the aesthetic guide's recommended pass order).
        _retroPass = new THREE.ShaderPass(_RetroShader);
        _retroPass.material.uniforms['uResolution'].value.set(w, h);
        _retroPass.enabled = _retroLive();
        _applyRetroUniforms();
        _composer.addPass(_retroPass);
        _applySceneFog();

        _ready = true;
        console.log('[ThreePost] initialized — bloom + tilt-shift DoF + FXAA + cinematic filter + retro filter + sun shadows (' + _shadowQuality + ') + filmic tone (' + (_filmic ? 'on' : 'off') + ')');
    }

    /* ══ THE ROOM SETTINGS (2026-10-20, mondo: "can we not just make those settings work with the current non voxel maps?? why do we
       have to get rid of them??") — the frame pass's own share of Light Rays, Filmic Tone and Night Mood, the same on a voxel board,
       a fight on a room and the walk (render / renderScene feed it):
       - LIGHT RAYS: the god-ray boxes are gone for good (NO LIGHT BOX, 2026-10-04), so the slider (ThreeRenderer's, ew_lightRays)
         drives screen-space shafts: the frame's bright pixels smeared away from the key light (the battle's sun, the room's key).
         The light on screen = real god rays from it; off screen (the battle camera looks down, the sun sits behind it) = shafts
         slanting along the light's direction across the screen. The Polish sheet's Light Shafts row turns them off in the
         building. Strength 0 (the default) = the pass skips the taps.
       - FILMIC TONE: see _filmic.
       - NIGHT MOOD in a room: a room keeps its own night light (the world clock's night row), so the slider grades FROM it — the
         default (NIGHT_FACTORY) is the room as it was, higher deepens the night grade, lower lifts the night. The room's night
         amount: the walk's sky (opts.night), the fight's day / night half (setFieldLight's `night`). Day = untouched. */
    var _rayV = null, _rayLive = false;
    function _raysStrength(ctx) {
        var s = 0;
        try { s = (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.getLightRayStrength) ? +ThreeRenderer.getLightRayStrength() : 0; } catch (e) { s = 0; }
        if (!(s > 0.001)) return 0;
        if (ctx === 'hq' && _polishGet('shafts', true) === false) return 0;
        return Math.min(1.5, s);
    }
    /* the rays' source on screen + colour; returns the strength written (0 = off) */
    function _raysAim(U, cam, dir, light, s) {
        if (!U || !U.uRays) return 0;
        if (!(s > 0.001) || !cam || !dir || !(dir.lengthSq() > 1e-8)) { U.uRays.value = 0; _rayLive = false; return 0; }
        if (!_rayV) _rayV = { c: new THREE.Vector3(), a: new THREE.Vector3(), b: new THREE.Vector3(), f: new THREE.Vector3(), d: new THREE.Vector3(), k: new THREE.Color() };
        var R = _rayV, x = 0.5, y = 1.5, on = false;
        R.d.copy(dir).normalize();
        cam.updateMatrixWorld();
        R.c.setFromMatrixPosition(cam.matrixWorld); cam.getWorldDirection(R.f);
        if (!cam.isOrthographicCamera && R.d.dot(R.f) > 0.15) {   // in front of the eye: the light's own point on screen
            R.a.copy(R.c).addScaledVector(R.d, 1000).project(cam);
            x = R.a.x * 0.5 + 0.5; y = R.a.y * 0.5 + 0.5;
            on = isFinite(x) && isFinite(y) && Math.abs(x - 0.5) < 1.6 && Math.abs(y - 0.5) < 1.6;
        }
        if (!on) {   // behind / beside the eye: the light's direction across the screen, the source parked past the edge
            R.a.copy(R.c).addScaledVector(R.f, 10); R.b.copy(R.a).addScaledVector(R.d, 1);
            R.a.project(cam); R.b.project(cam);
            var dx = R.b.x - R.a.x, dy = R.b.y - R.a.y, l = Math.hypot(dx, dy);
            if (!(l > 1e-6)) { dx = 0; dy = 1; l = 1; }
            x = 0.5 + dx / l * 1.4; y = 0.5 + dy / l * 1.4;
        }
        U.uRayPos.value.set(x, y);
        var k = R.k.setRGB(1, 0.94, 0.82), inten = 1;
        if (light && light.color) { k.copy(light.color); inten = (light.intensity != null) ? +light.intensity : 1; }
        var mx = Math.max(k.r, k.g, k.b, 0.0001);
        var lv = 0.6 + 0.4 * Math.max(0, Math.min(1, inten));   // a moon / a dim key still throws a shaft, a weaker one
        U.uRayCol.value.set(k.r / mx * lv, k.g / mx * lv, k.b / mx * lv);
        /* the bar a pixel must pass is the FRAME's: the auto exposure's 16 × 16 read of it (_aeMeasure runs while the rays are
           on) — a dark forest at night still throws shafts off its moonlit gaps, a bright day map only off its brightest */
        var thr = Math.max(0.06, Math.min(0.5, (_ae.lum > 0 ? _ae.lum : 0.25)));
        if (U.uRayThr) U.uRayThr.value.set(thr, Math.max(1, Math.min(3.5, 0.35 / thr)));
        U.uRays.value = s;
        _rayLive = true;
        return s;
    }
    /* THE FINISHER RAYS (2026-10-28, mondo: "why are there those cheap looking rectangular light rays when this game has actual
       light rays and vfx"): a beat drives the frame's own Light Rays (_raysAim, the screen-space shafts) from a point in the
       world — the column of light over a victim, the moon, a spotlight — for its length, then hands the pass back to the
       slider. The saved setting is never touched; with the slider at 0 the shafts run only while a beat lives (a uniform,
       nothing rebuilt). rayBeat({ x, y, z, color, strength, inMs, holdMs, outMs, ifIdle }) → { move(x, y, z), stop() } (null when ifIdle
       and another beat is live). */
    var _rb = { s: 0, t0: 0, inMs: 1, holdMs: 0, outMs: 1, p: null, light: null, gen: 0 }, _rbD = null;
    function rayBeat(o) {
        o = o || {};
        var s = parseFloat(o.strength);
        if (isNaN(s) || s <= 0 || typeof THREE === 'undefined') return null;
        if (o.ifIdle && _rayBeatCur(performance.now()) > 0.001) return null;   // a script's own beat is live: it keeps the light
        _rb.s = Math.min(1.5, s); _rb.t0 = performance.now();
        _rb.inMs = Math.max(1, +o.inMs || 1); _rb.holdMs = Math.max(0, +o.holdMs || 0); _rb.outMs = Math.max(1, +o.outMs || 1);
        _rb.p = new THREE.Vector3(+o.x || 0, +o.y || 0, +o.z || 0);
        _rb.light = { color: new THREE.Color(o.color != null ? o.color : 0xfff0d0), intensity: 1 };
        var gen = ++_rb.gen;
        return {
            move: function (x, y, z) { if (_rb.gen === gen && _rb.p) _rb.p.set(+x || 0, +y || 0, +z || 0); },
            stop: function () { if (_rb.gen === gen) _rb.s = 0; }
        };
    }
    function _rayBeatCur(now) {
        if (!(_rb.s > 0)) return 0;
        var t = now - _rb.t0;
        if (t < _rb.inMs) return _rb.s * (t / _rb.inMs);
        t -= _rb.inMs;
        if (t < _rb.holdMs) return _rb.s;
        t -= _rb.holdMs;
        if (t < _rb.outMs) return _rb.s * (1 - t / _rb.outMs);
        _rb.s = 0; return 0;
    }
    /* the slider's rays, or a stronger live beat aimed from its point (the eye → the point is the light's direction) */
    function _raysAimFrame(U, cam, ctx) {
        var s = _raysStrength(ctx), b = _rayBeatCur(performance.now());
        if (b > s && cam && _rb.p) {
            if (!_rbD) _rbD = new THREE.Vector3();
            cam.updateMatrixWorld();
            _rbD.setFromMatrixPosition(cam.matrixWorld);
            _rbD.subVectors(_rb.p, _rbD);
            if (U.uRaySky) U.uRaySky.value = 0;   // a finisher's light is its own (the column, the rose window): every light throws
            return _raysAim(U, cam, _rbD, _rb.light, b);
        }
        var sk = _skyRayLight(ctx);
        if (U.uRaySky) U.uRaySky.value = _raySkyOn();
        return sk ? _raysAim(U, cam, sk.dir, sk.light, s) : _raysAim(U, cam, _sunRayDir(), _sunLight, s);
    }
    /* THE SKY'S RAYS (2026-11-14, mondo: "my unit rim light makes light rays but i think i just want the light rays to come from
       above like the sun or the moon"): the slider's rays came off every bright pixel, so a rim-lit unit (THE UNIT RIM LIGHT),
       a lamp, a lit wall all threw shafts. Now only the SKY throws them (uRaySky: the ray source keeps a pixel only where the
       scene drew nothing, i.e. the dome; the 3D moon writes no depth for this), and they aim at the body the dome draws:
       the sun by day, the moon by night, by the world clock where the room has one (ThreeRenderer.getSkyLightDir). The rim
       light, the slider and its 0 = off are untouched; a finisher beat (rayBeat) keeps its own light. No sky on screen = no
       shafts. Back to the old every-light rays: window.EW_RAYS_ANY_LIGHT = true (live). */
    function _raySkyOn() { return (typeof window !== 'undefined' && window.EW_RAYS_ANY_LIGHT) ? 0 : 1; }
    var _skyRayL = null;
    function _skyRayLight(ctx) {
        var o = null;
        try { o = (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.getSkyLightDir) ? ThreeRenderer.getSkyLightDir(ctx === 'hq' ? 'hq' : 'battle') : null; } catch (e) { o = null; }
        if (!o || !o.dir) return null;
        if (!_skyRayL) _skyRayL = { dir: new THREE.Vector3(), light: { color: new THREE.Color(), intensity: 1 } };
        _skyRayL.dir.copy(o.dir);
        if (o.moon) { _skyRayL.light.color.setRGB(0.78, 0.86, 1.0); _skyRayL.light.intensity = 0.5; }
        else { _skyRayL.light.color.setRGB(1.0, 0.94, 0.82); _skyRayL.light.intensity = 1; }
        return _skyRayL;
    }
    /* the classic chain's sky: 1 where the scene drew nothing (depth still cleared), at half size, made right after the
       RenderPass (its depth is gone by the frame pass). Only while sky rays are on; else none (the rays see every light). */
    var _skyMaskC = null, _skyMaskTex = null;
    function _skyMaskAfterScene(r, rb) {
        var U = _cinematicPass && _cinematicPass.material && _cinematicPass.material.uniforms;
        _skyMaskTex = null;
        if (!U || !U.uRaySky || !(U.uRays && U.uRays.value > 0.001) || !(U.uRaySky.value > 0.5) || !rb || !rb.depthTexture) return;
        var W = Math.max(1, rb.width >> 1), H = Math.max(1, rb.height >> 1), M = _skyMaskC;
        if (!M) {
            M = _skyMaskC = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
                mat: new THREE.ShaderMaterial({ uniforms: { tDepth: { value: null } }, vertexShader: _RaySrcShader.vertexShader,
                    fragmentShader: 'uniform sampler2D tDepth; varying vec2 vUv; void main() { gl_FragColor = vec4(vec3(step(0.999999, texture2D(tDepth, vUv).r)), 1.0); }',
                    depthTest: false, depthWrite: false }),
                rt: new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }) };
            var q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), M.mat); q.frustumCulled = false; M.scene.add(q);
        } else if (M.rt.width !== W || M.rt.height !== H) M.rt.setSize(W, H);
        M.mat.uniforms.tDepth.value = rb.depthTexture;
        var prev = r.getRenderTarget();
        r.setRenderTarget(M.rt); r.render(M.scene, M.cam); r.setRenderTarget(prev);
        _skyMaskTex = M.rt.texture;
    }
    /* THE RAY SOURCE (2026-10-24, mondo: "There are light rays thats look like they come from every star in the sky, thats
       defnitely overkill"): the rays used to gather every full-size pixel past the bar, and at night the bar is the dark
       frame's own (0.06), so each star threw a shaft. Now one small draw before the frame pass shrinks the frame to 1/8 size:
       each cell is its 8 × 8 pixels as 16 bilinear taps (2 × 2 pixels each), every tap past the bar counts, and a cell keeps
       its light only when at least a quarter to half of it is lit — a moon, a lamp, a window, a sunlit gap in the trees. A
       star or a glint (a tap or two) is not a light source, so it throws nothing. The frame pass then reads its 24 taps from
       this little picture instead of the full frame (much cheaper, and smoother shafts). WebGL: _raySrcRender (pmndrs pass B
       and the classic chain); the node renderer: _ngRaySrc, an rtt at 1/8. Strength 0 = nothing drawn. */
    var RAY_SRC_DIV = 8;
    var _RaySrcShader = {
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
        fragmentShader: [
            'uniform sampler2D tDiffuse; uniform sampler2D tSky; uniform float uRaySky; uniform vec2 uTexel; uniform vec2 uRayThr; varying vec2 vUv;',
            'void main() {',
            '  vec3 acc = vec3(0.0); float cov = 0.0;',
            '  for (int i = 0; i < 4; i++) for (int j = 0; j < 4; j++) {',
            '    vec2 q = vUv + vec2(float(i) * 2.0 - 3.0, float(j) * 2.0 - 3.0) * uTexel;',
            '    vec3 s = texture2D(tDiffuse, q).rgb;',
            '    float k = smoothstep(uRayThr.x, uRayThr.x * 1.8 + 0.04, dot(s, vec3(0.299, 0.587, 0.114)));',
            '    if (uRaySky > 0.5) k *= step(0.999999, texture2D(tSky, q).r);   // THE SKY\'S RAYS: only where nothing was drawn (the sky)',
            '    acc += s * k; cov += k;',
            '  }',
            '  gl_FragColor = vec4(acc / 16.0 * smoothstep(0.25, 0.5, cov / 16.0), 1.0);',
            '}'
        ].join('\n')
    };
    var _raySrc = null;
    /* WebGL: the frame pass's input (inTex, w × h pixels) → the 1/8 source, into U.tRaySrc. Only while the rays are on.
       skyTex (THE SKY'S RAYS): the scene's depth (pmndrs) or _skyMaskC's mask (the classic chain) — 1 where nothing was drawn.
       None = every light throws rays, as before. */
    function _raySrcRender(r, inTex, w, h, U, skyTex) {
        if (!U || !U.tRaySrc || !(U.uRays && U.uRays.value > 0.001) || !inTex || !(w > 0 && h > 0)) return;
        var W = Math.max(1, Math.floor(w / RAY_SRC_DIV)), H = Math.max(1, Math.floor(h / RAY_SRC_DIV));
        var R = _raySrc;
        if (!R || R.type !== inTex.type) {
            if (R) { try { R.rt.dispose(); } catch (e) {} }
            if (!R) {
                R = { scene: new THREE.Scene(), cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
                      mat: new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null }, tSky: { value: null }, uRaySky: { value: 0 }, uTexel: { value: new THREE.Vector2() }, uRayThr: { value: new THREE.Vector2(0.3, 1) } },
                          vertexShader: _RaySrcShader.vertexShader, fragmentShader: _RaySrcShader.fragmentShader, depthTest: false, depthWrite: false }) };
                var q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), R.mat); q.frustumCulled = false; R.scene.add(q);
            }
            R.type = inTex.type;
            R.rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: inTex.type || THREE.UnsignedByteType, depthBuffer: false, stencilBuffer: false });
            _raySrc = R;
        } else if (R.rt.width !== W || R.rt.height !== H) R.rt.setSize(W, H);
        if (U.uRayThr) R.mat.uniforms.uRayThr.value.copy(U.uRayThr.value);
        var sky = !!(skyTex && U.uRaySky && U.uRaySky.value > 0.5);
        R.mat.uniforms.tSky.value = sky ? skyTex : null; R.mat.uniforms.uRaySky.value = sky ? 1 : 0;
        R.mat.uniforms.tDiffuse.value = inTex;
        R.mat.uniforms.uTexel.value.set(1 / w, 1 / h);
        var prev = r.getRenderTarget();
        r.setRenderTarget(R.rt); r.render(R.scene, R.cam); r.setRenderTarget(prev);
        U.tRaySrc.value = R.rt.texture;
    }
    var _raySunDir = null;
    function _sunRayDir() {
        if (!_sunLight) return null;
        if (!_raySunDir) _raySunDir = new THREE.Vector3();
        _raySunDir.copy(_sunLight.position);
        if (_sunLight.target) _raySunDir.sub(_sunLight.target.position);
        return _raySunDir;
    }
    /* Night Mood over a room's own night: { grade, lift } (grade feeds uNightGrade, lift multiplies the gain) */
    function _roomNight(night) {
        var n = Math.max(0, Math.min(1, +night || 0)), m = _lkNum('nightMood', _nightMood), F = NIGHT_FACTORY;
        if (n <= 0.001) return { grade: 0, lift: 1 };
        if (_looksOffNow) return { grade: n * m * 0.85, lift: 1 };   // MAP LOOKS OFF: the slider means the same in every area
        if (m >= F) return { grade: n * ((m - F) / Math.max(0.001, 1 - F)) * 0.85, lift: 1 };
        return { grade: 0, lift: 1 + n * ((F - m) / Math.max(0.001, F)) * 0.35 };
    }

    function render(cam) {

        syncLighting();
        /* MAP LOOKS OFF: a fight on a room keeps the player's fog colour (the room's fog and the hour's tint write theirs every tick) */
        var _pfh = _playerFogHex();
        if (_pfh != null && _scene && _scene.fog && _scene.fog.color) _scene.fog.color.setHex(_pfh);
        _updateWardLights();
        _updateStreetLampLights();
        _updateLavaLights();
        _updateUnitLights();

        // Night grade — per-frame: the eased night factor × the Night Mood
        // slider. The cinematic pass must run whenever the grade is live,
        // even with CRT + vignette both off.
        // Dramatic dim rides ON TOP of the night grade (max of the two, so a
        // spell beat can't make an actual night brighter) and pulls exposure
        // down beneath it — see dramaDim().
        var _nowMs = performance.now();
        var _dim = _dramaCurrent(_nowMs);
        // ── spell grade beat (spotlight / trip / aberration / warp) ──
        var _gk = _gradeCurrent(_nowMs);
        var _kick = _gradeKickCurrent(_nowMs);
        var _spotOn = false;
        var _pcam = (_paneMode && _paneMode.composite) ? _paneMode.panes[0].cam : cam;   // THE CLOSE-UP LOOK: the panes' picture projects through pane 0
        if (_cinematicPass) {
            var _gu = _cinematicPass.material.uniforms;
            if (_gk > 0.001 || _kick > 0.01) {
                var _dt = Math.min(0.1, Math.max(0, (_nowMs - _grade.lastT) / 1000));
                _grade.lastT = _nowMs;
                _grade.hue += _dt * _grade.hueRate * _gk;
                if (_grade.hue > 64) _grade.hue -= 64;
                var _spotDim = _grade.dim * _gk;
                _spotOn = _spotDim > 0.001 && _grade.focus.length > 0;
                var _w = _gu['uResolution'].value.x, _h = _gu['uResolution'].value.y;
                _writeSpotUniform(_gu, 'uSpotA', _grade.focus[0], _pcam, _w, _h);
                _writeSpotUniform(_gu, 'uSpotB', _grade.focus[1] || _grade.focus[0], _pcam, _w, _h);
                _gu['uSpotDim'].value      = _spotOn ? _spotDim : 0.0;
                _gu['uSpotSoft'].value     = _grade.spotSoft;
                _gu['uSpotLift'].value     = _grade.spotLift;
                _gu['uTrip'].value         = _grade.trip * _gk;
                /* THE PSYCHIC BAND (FX-WASH 2026-10-26): the trip wobbles the hue toward magenta/violet (-43..0 deg)
                   instead of spinning it round the whole wheel — a full turn painted psychic casts poison green */
                _gu['uHue'].value          = -0.06 - 0.06 * Math.sin(_grade.hue * 6.2831853);
                _gu['uWarp'].value         = _grade.warp * _gk;
                _gu['uChromaRadial'].value = _grade.chroma * _gk + _kick + _lkLensChroma();
                _gu['uGradeTint'].value.set(_grade.tint[0], _grade.tint[1], _grade.tint[2]);
                _gu['uGradeTintAmt'].value = _grade.tintAmt * _gk;
            } else if (_gu['uSpotDim'].value !== 0.0 || _gu['uTrip'].value !== 0.0
                       || _gu['uChromaRadial'].value !== _lkLensChroma() || _gu['uWarp'].value !== 0.0
                       || _gu['uGradeTintAmt'].value !== 0.0) {
                _gu['uSpotDim'].value = 0.0;
                _gu['uTrip'].value = 0.0;
                _gu['uWarp'].value = 0.0;
                _gu['uChromaRadial'].value = _lkLensChroma();   // 7.3 THE LENS: the look's own aberration stays under a bare frame
                _gu['uGradeTintAmt'].value = 0.0;
                _grade.lastT = _nowMs;
            }
        }
        var _mb = _motionTick(_nowMs);   // 6.4: a battle never feeds it, so it decays to 0 here
        var _rip = _rippleTick(_pcam, _nowMs);
        if (_cinematicPass) {
            var _nGr = _nightF * _lkNum('nightMood', _nightMood) * 0.85;   // (not _ng: a var here would shadow the node chain in all of render())
            var _rn = _fieldLight ? _roomNight(_fieldLight.night) : null;
            if (_fieldLight) _nGr = _rn.grade;   // THE FIELD LIGHT: the room wears its own night; Night Mood grades from it (_roomNight)
            if (_dim > 0) _nGr = Math.max(_nGr, _dim * 0.92);
            // A spotlit beat carries its own darkness in the grade (the pools
            // lift out of it), so it feeds the night grade too — that's what
            // drains and crushes the world OUTSIDE the pools.
            if (_spotOn) _nGr = Math.max(_nGr, _grade.dim * _gk * 0.85);
            _cinematicPass.material.uniforms['uNightGrade'].value = _nGr;
            var _lc = _lkCin();
            var _sgOn = _cinematicPass.material.uniforms.uCssB ? _sgTick(_cinematicPass.material.uniforms, _nowMs) : false;   // THE SCREEN GRADE
            if (_fieldLight && _expCtx === 'hq') _aeTick(_nowMs);   // THE AUTO EXPOSURE: a fight on a room keeps the building's eye
            var _bg = _brightGain() * (_rn ? _rn.lift : 1); _cinematicPass.material.uniforms['uGain'].value = _bg;
            var _ry = _raysAimFrame(_cinematicPass.material.uniforms, _pcam, _fieldLight ? 'hq' : 'battle');   // (THE FINISHER RAYS: a live rayBeat wins over a weaker slider)
            _cinematicPass.material.uniforms['uFilmic'].value = _filmic ? 1 : 0;
            _cinematicPass.enabled = !!(_lc.crt || _lc.vignette || _nGr > 0.001 || Math.abs(_bg - 1) > 0.002
                || _gk > 0.001 || _kick > 0.01 || _mb > 0.001 || _sgOn || _ry > 0.001 || _filmic);
            if (_rip > 0.00001) _cinematicPass.enabled = true;   // a live impact ripple needs the pass too
        }
        // Exposure is pulled down for a plain dramaDim, but NOT while a
        // spotlight beat is running: exposure is global, and dimming the
        // whole render would take the caster and target down with it.
        if (_renderer && _dim > 0 && !_spotOn) {
            // Written AFTER syncLighting() (which owns the steady value) so
            // the beat wins for its duration and restores itself on release.
            _renderer.toneMappingExposure =
                (_fieldLight ? 1 : _cur.exposure) * _expLk() * (_filmic ? FILMIC_EXPOSURE_COMP : 1.0)
                * (1 - 0.5 * _dim);
        }

        // Impact flash — decaying bloom kick over the steady user strength.
        if (_bloomPass && _bloomPass.enabled) {
            var _pulse = _bloomPulseCurrent(performance.now()) + _swellCurrent(performance.now());
            _bloomPass.strength = _bloomSteady(!!_fieldLight).s + _pulse;
        }

        if (_cinematicPass && _cinematicPass.enabled) {
            _cinematicPass.material.uniforms['uTime'].value = performance.now() * 0.001;
        }

        if (_retroPass && _retroPass.enabled) {
            _retroPass.material.uniforms['uTime'].value = performance.now() * 0.001;
            // Models-only pixelation needs its silhouette mask refreshed before
            // the composer runs. Only when the snap is actually doing something.
            var _wantMask = (_retro.pixelScope !== 'screen') && _lkRetro().pixelSize > 1.0 && cam;
            var _maskOk = _wantMask ? _renderPixelMask(cam, null, (_paneMode && _paneMode.composite) ? _paneMode.panes : null) : false;
            _retroPass.material.uniforms['tMask'].value = _maskOk ? _maskRT.texture : null;
            _retroPass.material.uniforms['uMaskMode'].value = _maskOk ? 1.0 : 0.0;
            if (_maskOk) _styleMaskRetro = true;   // the style reads the same mask: one draw for both
        }
        _styleMaskFor(cam, null, (_paneMode && _paneMode.composite) ? _paneMode.panes : null);   // THE BOLD UNIT LINE

        if (!_ready || !_composer || !cam) {

            if (_renderer && _scene && cam) _renderer.render(_scene, cam);
            return;
        }

        if (_paneMode) _dofFocusAt(0.5); else _updateDofFocus(cam);   // THE CLOSE-UP LOOK: a pane aims at its subject, the screen centre
        /* THE CLOSE-UP LOOK: panes stacked in rows (the four-up) each have their subject on their own centre line, so the sharp
           band reaches from the top row's subject to the bottom row's (one band, the battle's own reach round each) */
        var _bandWas = null;
        if (_paneMode && _paneMode.rows > 1 && _dofPassH && _dofPassH.enabled) {
            _bandWas = _dofPassH.material.uniforms['uBand'].value;
            var _bandPane = _bandWas + 0.5 - 0.5 / _paneMode.rows;
            _dofPassH.material.uniforms['uBand'].value = _bandPane;
            if (_dofPassV) _dofPassV.material.uniforms['uBand'].value = _bandPane;
        }

        var _sc = (_paneMode && _paneMode.scene) || _scene;
        if (_ng) { _ng.rp.camera = cam; _ng.rp.scene = _sc; } else if (_pp) { _pp.renderPass.camera = cam; _pp.renderPass.scene = _sc; } else { _composer.passes[0].camera = cam; _composer.passes[0].scene = _sc; }
        if (_ssaoPass) { _ssaoPass.camera = cam; _ssaoApply('battle'); }
        /* THE FIELD LIGHT: the tilt-shift band runs over the room's board too (2026-10-18, mondo: "the tilt shift seems to only
           affect the voxel maps") — the focus is the battle camera's, the same as a voxel board's */
        /* THE CLOSE-UP LOOK: the panes' picture is not the frame's scene render (three-renderer.js _ewGpuCompat: no light rig
           moved into the quad's scene, no frame ticks — the panes' own draws were the frame) */
        var _inPass = !!(_paneMode && _paneMode.inPass);   // THE PANES IN THE FRAME'S OWN PASS: the panes' draws ARE the frame's scene render
        var _side = !!(_paneMode && _paneMode.composite) && !_inPass;
        try {
            _tmSync();
            if (_side) _renderer._ew_sideRender = true;
            if (_ng) _ngRender(); else if (_pp) _ppRender(); else _composer.render();
            if (((_fieldLight && _expCtx === 'hq') || _rayLive) && !_side && !_inPass) _aeMeasure(performance.now());   // THE AUTO EXPOSURE: the room's fight reads its frame too (and THE LIGHT RAYS' bar)
        } finally {
            if (_side) _renderer._ew_sideRender = false;
            if (_bandWas !== null) { _dofPassH.material.uniforms['uBand'].value = _bandWas; if (_dofPassV) _dofPassV.material.uniforms['uBand'].value = _bandWas; }
        }
    }

    /* ── Render ANOTHER scene through the same post stack ──────────────
       The D.O.O.R. headquarters (three-renderer.js HQ module) is its own
       THREE.Scene with its own camera and lights; it wants the retro grade
       (grain / dither / levels), bloom for the lamp lenses and FXAA, but
       none of the battle-board plumbing: no sun sync, no unit-silhouette
       pixel mask. The tilt-shift band runs only when the caller hands a
       world point to hold sharp (opts.focus — the walk passes the walker;
       the menu and the team room pass none, so they stay crisp).
       Swaps the RenderPass scene for one frame and restores everything —
       the battle scene never notices. Falls back to a bare render when the
       composer isn't up. */
    /* opts.noBloom (2026-10-07, THE TEAM ROOM — mondo: "turn the bloom off"): this scene draws with no bloom, whatever the slider says */
    function renderScene(scene, cam, opts) {
        if (!scene || !cam || !_renderer) return;
        if (!_ready || !_composer) { _renderer.render(scene, cam); return; }
        var rp = _ng ? _ng.rp : _pp ? _pp.renderPass : _composer.passes[0];
        var prevScene = rp.scene;
        var prevDofH = _dofPassH ? _dofPassH.enabled : false;
        var prevDofV = _dofPassV ? _dofPassV.enabled : false;
        var prevCine = _cinematicPass ? _cinematicPass.enabled : false;
        var prevNight = _cinematicPass ? _cinematicPass.material.uniforms['uNightGrade'].value : 0;
        var prevExposure = _renderer.toneMappingExposure;
        var prevBloom = _bloomPass ? _bloomPass.strength : 0;
        var prevThr = _bloomPass ? _bloomPass.threshold : 0, prevRad = _bloomPass ? _bloomPass.radius : 0;
        try {
            rp.scene = scene; rp.camera = cam;
            if (opts && opts.focus) { _applyDofUniforms(); _updateDofFocus(cam, opts.focus); }   // the Tilt-Shift slider decides on/off
            else {
                if (_dofPassH) _dofPassH.enabled = false;
                if (_dofPassV) _dofPassV.enabled = false;
            }
            var _mb2 = _motionTick(performance.now());   // 6.4: the building feeds it (the deck, the fall)
            var prevCss = (_cinematicPass && _cinematicPass.material.uniforms.uCssB) ? _cinematicPass.material.uniforms.uCssB.value.w : 0;
            if (_cinematicPass) {
                if (_cinematicPass.material.uniforms.uCssB) _cinematicPass.material.uniforms.uCssB.value.w = 0;   // THE SCREEN GRADE is the board's
                _cinematicPass.material.uniforms['uNightGrade'].value = 0;
                _cinematicPass.material.uniforms['uTime'].value = performance.now() * 0.001;
                /* THE ROOM SETTINGS: the walk's night (opts.night) under Night Mood, its key light's rays, Filmic Tone */
                var _rn2 = _roomNight(opts && opts.night);
                _cinematicPass.material.uniforms['uNightGrade'].value = _rn2.grade;
                var _bg2 = _brightGain() * _rn2.lift; _cinematicPass.material.uniforms['uGain'].value = _bg2;
                var _kl = opts && opts.keyLight, _kd = (opts && opts.keyDir) || (_kl && _kl.position) || null;
                var _sk2 = _skyRayLight('hq');   // THE SKY'S RAYS: the dome's sun / moon (the room's key where it has no open sky)
                if (_cinematicPass.material.uniforms.uRaySky) _cinematicPass.material.uniforms.uRaySky.value = _raySkyOn();
                var _ry2 = _raysAim(_cinematicPass.material.uniforms, cam, _sk2 ? _sk2.dir : _kd, _sk2 ? _sk2.light : _kl, (opts && opts.keyDir !== undefined || _kl) ? _raysStrength('hq') : 0);
                _cinematicPass.material.uniforms['uFilmic'].value = _filmic ? 1 : 0;
                var _lc2 = _lkCin(); _cinematicPass.enabled = !!(_lc2.crt || _lc2.vignette || _lkLensChroma() > 0.01 || _mb2 > 0.001 || Math.abs(_bg2 - 1) > 0.002
                    || _rn2.grade > 0.001 || _ry2 > 0.001 || _filmic);
            }
            if (_ssaoPass) { _ssaoPass.camera = cam; _ssaoApply('hq'); }
            if (_retroPass && _retroPass.enabled) {
                _retroPass.material.uniforms['uTime'].value = performance.now() * 0.001;
                _retroPass.material.uniforms['tMask'].value = null;
                _retroPass.material.uniforms['uMaskMode'].value = 0.0;
            }
            _styleMaskFor(cam, scene, null);   // THE BOLD UNIT LINE: the walk's bodies
            if (_bloomPass && _bloomPass.enabled) {
                /* THE POST PASS 7.2 (2026-09-21): in the building the bloom reads as LIGHT, not haze — the threshold rides the
                   look (`bloomThr`, default HQ_BLOOM_THRESHOLD: only the emissive surfaces — the neon, the torches, the ley
                   veins, the screens — cross it, a white wall never does), the radius too (`bloomRadius`), the strength the look's */
                var _bsH = _bloomSteady(true);   // THE HDR BLOOM: the look's bar as a share of the default (Map Looks off: the player's)
                _bloomPass.strength = _bsH.s;
                _bloomPass.threshold = _bsH.t;
                _bloomPass.radius = _bsH.r;
                if (opts && opts.noBloom) _bloomPass.strength = 0;
            }
            var _aeNow = performance.now(); _aeTick(_aeNow);
            _renderer.toneMappingExposure = _expLk() * (_filmic ? FILMIC_EXPOSURE_COMP : 1.0);
            _tmSync();
            if (_ng) _ngRender(); else if (_pp) _ppRender(); else _composer.render();
            _aeMeasure(_aeNow);   // THE AUTO EXPOSURE (7.4): read the frame just drawn, every AE_INTERVAL_MS
        } finally {
            rp.scene = prevScene;
            if (_dofPassH) _dofPassH.enabled = prevDofH;
            if (_dofPassV) _dofPassV.enabled = prevDofV;
            if (_cinematicPass) {
                _cinematicPass.enabled = prevCine;
                _cinematicPass.material.uniforms['uNightGrade'].value = prevNight;
                if (_cinematicPass.material.uniforms.uCssB) _cinematicPass.material.uniforms.uCssB.value.w = prevCss;
            }
            if (_bloomPass) { _bloomPass.strength = prevBloom; _bloomPass.threshold = prevThr; _bloomPass.radius = prevRad; }
            _renderer.toneMappingExposure = prevExposure;
        }
    }

    function resize(w, h) {
        if (!_ready || !_composer) return;
        /* THE PERF PASS (2026-10-01): r128's EffectComposer keeps the pixel ratio it was BUILT with — a live Fast/Native
           switch (or the perf lens's resolution) resized the canvas while every composer target (the scene, bloom, AA)
           stayed at the boot ratio, so Fast saved nothing until a reload. The targets follow the renderer's ratio now. */
        if (_ng) { /* the node chain's targets follow the drawing buffer by themselves */ }
        else if (_pp) _ppSetSize();   // the drawing-buffer size; never the pmndrs setSize (it would resize the canvas itself)
        else {
            if (_renderer && _composer._pixelRatio !== _renderer.getPixelRatio()) _composer._pixelRatio = _renderer.getPixelRatio();
            _composer.setSize(w, h);
        }
        if (_fxaaPass) {
            var pixelRatio = _renderer ? _renderer.getPixelRatio() : 1;
            _fxaaPass.material.uniforms['resolution'].value.set(
                1 / (w * pixelRatio), 1 / (h * pixelRatio)
            );
        }
        if (_ssaoPass && _ssaoPass.setSize) _ssaoPass.setSize(w, h);
        if (_smaaPass && _smaaPass.setSize) { var _pr3 = _renderer ? _renderer.getPixelRatio() : 1; try { _smaaPass.setSize(w * _pr3, h * _pr3); } catch (e) {} }
        if (_cinematicPass) {
            _cinematicPass.material.uniforms['uResolution'].value.set(w, h);
        }
        if (_retroPass) {
            _retroPass.material.uniforms['uResolution'].value.set(w, h);
        }
        if (_dofPassH) _dofPassH.material.uniforms['uResolution'].value.set(w, h);
        if (_dofPassV) _dofPassV.material.uniforms['uResolution'].value.set(w, h);
    }

    function setBloom(strength, radius, threshold) {
        if (!_bloomPass) return;
        if (strength !== undefined)  _bloomPass.strength  = strength;
        if (radius !== undefined)    _bloomPass.radius    = radius;
        if (threshold !== undefined) _bloomPass.threshold = threshold;
    }

    function setBloomStrength(v) {
        var s = parseFloat(v);
        if (isNaN(s)) return;
        BLOOM_USER_STRENGTH = Math.max(0, Math.min(BLOOM_MAX_STRENGTH, s));
        if (_bloomPass) {
            var on = BLOOM_USER_STRENGTH > 0;
            _bloomPass.enabled = on;
            if (on) {
                var _bsS = _bloomSteady(!!_fieldLight);
                _bloomPass.strength  = _bsS.s;
                _bloomPass.threshold = _bsS.t;
                _bloomPass.radius    = _bsS.r;
            }
        }
        try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_bloomStrength_v4', String(BLOOM_USER_STRENGTH)); } catch (e) {}
    }

    function getBloomStrength()    { return BLOOM_USER_STRENGTH; }
    function getBloomMaxStrength() { return BLOOM_MAX_STRENGTH; }

    function setExposureScale(v) {
        var s = parseFloat(v);
        if (isNaN(s)) return;
        _exposureUser = Math.max(EXPOSURE_MIN, Math.min(EXPOSURE_MAX, s));
        _expEased = _exposureUser;   // a slider move lands at once — THE ONE BRIGHTNESS: battle and exploring alike
        // Include the filmic compensation — omitting it made the Brightness
        // slider visibly darken the scene until the next day/night ease.
        if (_renderer) _renderer.toneMappingExposure = _cur.exposure * _expLk() * (_filmic ? FILMIC_EXPOSURE_COMP : 1.0);
        try { if (typeof localStorage !== 'undefined') localStorage.setItem(EXPOSURE_KEY, String(_exposureUser)); } catch (e) {}
    }
    function getExposureScale() { return _exposureUser; }
    function getExposureRange() { return { min: EXPOSURE_MIN, max: EXPOSURE_MAX }; }

    // back-compat shims (toggle → strength)
    function setBloomEnabled(enabled) { setBloomStrength(enabled ? (BLOOM_USER_STRENGTH > 0 ? BLOOM_USER_STRENGTH : 0.8) : 0); }
    function isBloomEnabled() { return BLOOM_USER_STRENGTH > 0; }

    function setExposure(val) {
        if (_renderer) _renderer.toneMappingExposure = val;
    }

    function isReady() { return _ready; }

    function setFXAA(enabled) { setAA(enabled ? ((_aaResolve() === 'smaa') ? 'smaa' : 'fxaa') : 'off'); }

    function isFXAAEnabled() { return _aaResolve() !== 'off'; }

    /* persist=false → apply without saving (used by the Performance preset's
       live-apply so a preset doesn't masquerade as an explicit user pref). */
    function setPixelRatio(ratio, persist) {
        var r = parseFloat(ratio);
        if (isNaN(r) || r <= 0) return;
        r = Math.max(0.5, Math.min(r, window.devicePixelRatio || 1, 2));
        if (persist !== false) {
            try { if (typeof localStorage !== 'undefined') localStorage.setItem('ew_pixelRatio', String(r)); } catch (e) {}
        }
        try { window._ewPixelRatio = r; } catch (e) {}
        if (!_renderer) return;
        _renderer.setPixelRatio(r);

        if (_renderer.domElement) {
            var w = _renderer.domElement.clientWidth;
            var h = _renderer.domElement.clientHeight;
            if (w > 0 && h > 0) {
                _renderer.setSize(w, h);
                resize(w, h);
            }
        }
    }

    /* THE ENTROPY STYLE (2026-11-12, mondo: "some sort of shader(s) we can put over the whole game to help give it a unique
       and consistent style ... blend all of these different assets and characters and maps into one"; he picked looks 1 + 2
       of the sheet, "the lines look a little thick"). One screen pass under the CRT / retro passes, two halves:
         THE GRADE  every asset pulled to one palette: shadows lean to deep indigo, lights to warm parchment, the saturation
                    evened (a loud Meshy texture calmed, a grey pack prop lifted), a soft shoulder so nothing clips.
         THE INK    light in five soft bands (hue kept) + a thin dark line where the DEPTH breaks (a silhouette, a ledge, a
                    convex corner), drawn on the near side only so a body never grows. Depth, not colour: a speckled floor
                    or a grass sheet gets no lines. Thin = about one screen pixel; Medium (1.6) is the default (the Ink Lines row).
       A bright saturated pixel (a spell, a team outline, a zone wash: own cyan-blue / enemy pink-orange) keeps its colour
       and takes no ink. No bloom, no fog, no texture touched; the HUD is DOM and never passes through here. Viewer-local.
       Settings > Video > Entropy Style: Grade / VHS Tape / Ink checkboxes, any mix (THE STYLE LAYERS, 11-28). Stored ew_style. Off live: window.EW_NO_ENTROPY_STYLE. */
    /* THE PALETTES (2026-11-22, mondo, on the six palette mock-ups: "let's just add the vhs tape as an option"): the grade's two
       colours, the shadows' lean and the lights' lean, are a pick. 0 = Entropy (indigo shadows, warm parchment lights; the default),
       1 = VHS Tape (violet-magenta shadows, cool cyan lights). Settings > Video > Palette; `_style.palette`. */
    var _STYLE_PALETTES = [{ sh: [0.10, 0.13, 0.26], hi: [1.0, 0.93, 0.80] }, { sh: [0.20, 0.06, 0.30], hi: [0.82, 1.0, 0.98] }];
    /* THE STYLE LAYERS (2026-11-28, mondo: "can i have an option for just ink? Or just checkboxes for the shaders (grade, ink,
       vhs)"): three switches, any mix. gOn = the Entropy grade, vOn = the VHS Tape grade (both on = the two palettes met halfway),
       iOn = the ink (bands + line). _styleMode: 0 off, 1 a grade alone, 2 a grade + ink, 3 the ink alone (no grade: the picture's
       own colours, banded and lined). `mode` / `palette` are written from the switches for the old callers. */
    function _stylePal() {
        if (_style.gOn && _style.vOn) { var a = _STYLE_PALETTES[0], b = _STYLE_PALETTES[1]; return { sh: [0, 1, 2].map(function (i) { return (a.sh[i] + b.sh[i]) / 2; }), hi: [0, 1, 2].map(function (i) { return (a.hi[i] + b.hi[i]) / 2; }) }; }
        return _style.vOn ? _STYLE_PALETTES[1] : _STYLE_PALETTES[0];
    }
    var _style = { mode: 'ink', inkWidth: 1.6, ink: 0.8, bands: 0.7, amount: 1, unitBold: 1.9, palette: 0, gOn: 1, iOn: 1, vOn: 0 };   // Medium lines: mondo 11-12 "i like it with the lines on medium"
    try {
        var _styleSaved = (typeof localStorage !== 'undefined') ? JSON.parse(localStorage.getItem('ew_style') || 'null') : null;
        if (_styleSaved && typeof _styleSaved === 'object') {
            for (var _sk in _style) { if (_styleSaved[_sk] !== undefined) _style[_sk] = _styleSaved[_sk]; }
            if (_styleSaved.gOn === undefined) {   // a pick from the old Off / Grade / Grade + Ink row
                var _sg = _style.mode === 'grade' || _style.mode === 'ink', _sv = Math.round(+_style.palette || 0) === 1;
                _style.gOn = (_sg && !_sv) ? 1 : 0; _style.vOn = (_sg && _sv) ? 1 : 0; _style.iOn = _style.mode === 'ink' ? 1 : 0;
            }
        }
    } catch (e) {}
    function _styleMirror() {
        var g = !!(_style.gOn || _style.vOn), i = !!_style.iOn;
        _style.mode = g ? (i ? 'ink' : 'grade') : (i ? 'line' : 'off');
        _style.palette = (_style.gOn && _style.vOn) ? 2 : (_style.vOn ? 1 : 0);
    }
    _styleMirror();
    var _stylePass = null;
    function _styleMode() {
        if (typeof window !== 'undefined' && window.EW_NO_ENTROPY_STYLE) return 0;
        var g = !!(_style.gOn || _style.vOn), i = !!_style.iOn;
        return g ? (i ? 2 : 1) : (i ? 3 : 0);
    }
    function _styleInkPx() {
        var r = 1; try { r = (_renderer && _renderer.getPixelRatio) ? _renderer.getPixelRatio() : 1; } catch (e) {}
        return Math.max(0.5, +_style.inkWidth || 1) * Math.max(1, r * 0.75);
    }
    /* THE BOLD UNIT LINE (2026-11-12, mondo: "maybe just bolder lines on units, same thinness everywhere else"): the ink
       line of a unit's body is drawn `unitBold` times the map's width; scenery, props and terrain keep the Ink Lines
       width. A unit = the model mask the Pixelate "models" scope always drew (_renderPixelMask: the bodies flagged
       _ew_modelSkin, the held GLBs flagged _ew_pixelate), half size, one extra draw of the bodies a frame, only while
       Grade + Ink is on. Off: Settings > Video > Unit Lines Same, or window.EW_NO_UNIT_INK = true (live). */
    var _styleFrame = 0, _styleMaskAt = -1, _styleMaskRetro = false;
    function _styleUnitK() {
        if (typeof window !== 'undefined' && window.EW_NO_UNIT_INK) return 1;
        var k = (_style.unitBold === undefined) ? 1.9 : +_style.unitBold;
        return (k > 1.001 && _styleMode() > 1) ? Math.min(4, k) : 1;
    }
    /* THE GRASS TAKES NO INK (2026-11-12, mondo: "adding the ink shader makes the grass look kinda weird to me, like it ends up
       being a shadowy blob. Can we exclude grass from the shader or tweak whatever is causing that"): the five light bands cut each
       clump into a lit tip and a near-black foot, and the ink line drew the squares' seams (the depth under the grass: a tuft
       writes none) across the field. The mask's green + blue now carry the grass field's own view depth (_renderPixelMask), and
       a pixel whose scene depth lies at or behind its tuft takes the grade alone: no bands, no line. A wall, a prop or a body in
       front of the grass is nearer than the tuft and keeps both. Old look back, live: window.EW_INK_ON_GRASS = true. */
    function _styleGrassU() {
        if (typeof window === 'undefined' || window.EW_INK_ON_GRASS || _styleMode() <= 1) return null;
        var u = window._ewGgMask;
        return (u && u.mesh && u.mesh.parent && u.mesh.visible !== false && u.value) ? u : null;
    }
    /* 💗 THE NEON TAKES NO INK (2026-12-03, mondo: "im not seeing the pink outline for the neon sign girl"): her body is see-through
       but writes depth (her neon layers are cut against it), so the ink read a depth break all over her and drew her solid black
       inside a thin pink rim. three-renderer.js _nsWear lists her hidden parts (window._ewNeonMask); the mask pass draws them in the
       grass's no-ink colour (green 4/255: "grass at any depth"), so her pixels and 2.5 px round them take the grade alone: no
       bands, no line, the room behind her shows through and her rim is her line. Old look back, live: window.EW_INK_ON_NEON = true. */
    var PIX_LAYER_NEON = 10, _maskMatNeon = null;
    function _styleNeon() {
        if (typeof window === 'undefined' || window.EW_INK_ON_NEON || _styleMode() <= 1) return null;
        var L = window._ewNeonMask;
        return (L && L.length) ? L : null;
    }
    /* a listed part that stands in a scene and is shown (every parent), else null */
    function _neonLive(n, sc) {
        if (!n || !n.isMesh) return false;
        for (var o = n; o; o = o.parent) { if (o.visible === false) return false; if (!o.parent) return o === sc; }
        return false;
    }
    /* 💧 THE LIQUIDS TAKE NO INK (2026-12-06, mondo: "the ink pass makes liquids look really weird like all smudged"): the five
       light bands cut a liquid's fine moving ripples (two scrolling sheets, the caustic web, the glints) into flat blotches that
       crawl with the waves, and the line drew along them. The mask now carries every liquid surface's own view depth in green +
       blue, as it carries the grass's (a hair nearer: the swell), so a pixel whose scene lies at or behind the liquid takes the
       grade alone: no bands, no line. A body, a rock or a wall in front of the liquid is nearer and keeps both; a see-through
       sheet (spell water, runoff) frees the ground seen through it. A liquid = a mesh wearing a material tagged _ew_fluidTop
       (three-renderer.js _buildFluidTopMat: tiles, moats, seas, pools, the room's water, spell sheets) or _ew_liquid, written
       down by the mask's own scan as it arrives (_pixNode). Costs one more draw of those meshes at half size while Grade + Ink
       is on. Old look back, live: window.EW_INK_ON_LIQUID = true. */
    function _liqScan(sc) {
        _liqLive.length = 0;
        if (typeof window === 'undefined' || window.EW_INK_ON_LIQUID || _styleMode() <= 1 || !sc) return;
        for (var i = _pixLiqL.length - 1; i >= 0; i--) {
            var n = _pixLiqL[i], q = n, d = 0;
            while (q.parent && d++ < 64) q = q.parent;
            if (!q.isScene || !_pixLiqMesh(n)) { n._ew_pixLiq = false; try { n.layers.disable(PIX_LAYER_LIQ); } catch (e) {} _pixLiqL.splice(i, 1); continue; }   // left, or dried: an arrival writes it down again
            if (q === sc) _liqLive.push(n);
        }
    }
    /* the mask's look for one look of a liquid piece: the liquid look, the painted ground's own (below), or hidden */
    function _liqSlotMat(m, mesh, qM, all) {
        if (all) return qM;
        if (!_pixLiq1(m)) return _maskMatNone;
        var LP = m._ew_liqPaint;
        if (!LP) return qM;
        var g = mesh.geometry, painted = !!(g && g.attributes && g.attributes.aPaintA && g.attributes.aPaintB && g.attributes.aPaintC);
        if (!painted) return LP.f ? qM : _maskMatNone;   // the unpainted ground (the outer land): the floor sheet alone
        var hasW = false; for (var i = 0; i < 8; i++) if (LP.w[i]) hasW = true;
        if (LP.f && hasW && LP.w.every(function (x) { return !!x; })) return qM;
        return _liqPaintMat(m, LP) || _maskMatNone;
    }
    /* THE FROZEN GROUND (ice / snow painted on a room's ground, three-renderer.js _hqTerrainMat _ew_liqPaint): the liquid mask's look
       with the ground's own per-vertex sheet weights: a pixel is written where the frozen sheets hold more than half of it */
    function _liqPaintMat(m, LP) {
        if (m._ew_liqPM !== undefined && m._ew_liqPMFor === _renderer) return m._ew_liqPM;
        var pm = null, w = LP.w, f = LP.f ? 1 : 0;
        try {
            if (_renderer.isWebGPURenderer) {
                var G = _ng && _ng.G, T = _ng && _ng.T;
                if (!G || !T || !G.MeshBasicNodeMaterial) return null;
                pm = new G.MeshBasicNodeMaterial();
                var A = T.attribute('aPaintA', 'vec3'), B = T.attribute('aPaintB', 'vec3'), C = T.attribute('aPaintC', 'vec3');
                var sum = A.x.add(A.y).add(A.z).add(B.x).add(B.y).add(B.z).add(C.x).add(C.y);
                var hit = T.dot(A, T.vec3(w[0], w[1], w[2])).add(T.dot(B, T.vec3(w[3], w[4], w[5]))).add(C.x.mul(w[6])).add(C.y.mul(w[7]));
                var kk = T.varying(hit.add(T.float(f).mul(T.float(1).sub(sum))));
                var gz = T.varying(T.positionView.z.negate().mul(0.97));
                pm.outputNode = T.Fn(function () {
                    T.If(kk.lessThan(0.5), function () { T.Discard(); });
                    var zt = T.clamp(T.log2(T.max(gz, 0).add(1)).div(20), 0, 1).mul(255);
                    return T.vec4(0, T.floor(zt).div(255), T.fract(zt), 1);
                })();
                pm.lights = false;
            } else {
                pm = new THREE.ShaderMaterial({
                    uniforms: { uWA: { value: new THREE.Vector3(w[0], w[1], w[2]) }, uWB: { value: new THREE.Vector3(w[3], w[4], w[5]) }, uWC: { value: new THREE.Vector3(w[6], w[7], 0) }, uF: { value: f } },
                    vertexShader: 'attribute vec3 aPaintA;\nattribute vec3 aPaintB;\nattribute vec3 aPaintC;\nuniform vec3 uWA;\nuniform vec3 uWB;\nuniform vec3 uWC;\nuniform float uF;\nvarying float vLz;\nvarying float vLk;\nvoid main() {\n  float sum = aPaintA.x + aPaintA.y + aPaintA.z + aPaintB.x + aPaintB.y + aPaintB.z + aPaintC.x + aPaintC.y;\n  vLk = dot(aPaintA, uWA) + dot(aPaintB, uWB) + dot(aPaintC, uWC) + uF * (1.0 - sum);\n  vec4 mv = modelViewMatrix * vec4(position, 1.0); vLz = -mv.z * 0.97; gl_Position = projectionMatrix * mv;\n}',
                    fragmentShader: 'varying float vLz;\nvarying float vLk;\nvoid main() { if (vLk < 0.5) discard; float zt = clamp(log2(max(vLz, 0.0) + 1.0) / 20.0, 0.0, 1.0) * 255.0; gl_FragColor = vec4(0.0, floor(zt) / 255.0, fract(zt), 1.0); }'
                });
            }
            pm.side = THREE.DoubleSide; pm.fog = false; pm.toneMapped = false;
        } catch (e) { try { console.warn('[ThreePost] the frozen ground mask look failed', e); } catch (e2) {} pm = null; }
        m._ew_liqPM = pm; m._ew_liqPMFor = _renderer;
        return pm;
    }
    function _styleLiquid() { return (_liqLive.length && !(typeof window !== 'undefined' && window.EW_INK_ON_LIQUID) && _styleMode() > 1) ? _liqLive : null; }
    /* the mask's look of a liquid: its view depth as log2(1 + 0.97 z) / 20 in green + blue (the grass's code, sGm / gmf read both) */
    function _liqMaskMat() {
        if (!_renderer) return null;
        if (_maskMatLiq && _maskMatLiqFor === _renderer) return _maskMatLiq;
        var m = null;
        try {
            if (_renderer.isWebGPURenderer) {
                var G = _ng && _ng.G, T = _ng && _ng.T;
                if (!G || !T || !G.MeshBasicNodeMaterial) return null;   // the node chain is not up yet: no liquid mask this frame
                m = new G.MeshBasicNodeMaterial();
                var gz = T.varying(T.positionView.z.negate().mul(0.97));
                var zt = T.clamp(T.log2(T.max(gz, 0).add(1)).div(20), 0, 1).mul(255);
                m.outputNode = T.vec4(0, T.floor(zt).div(255), T.fract(zt), 1);
                m.lights = false;
            } else {
                m = new THREE.ShaderMaterial({
                    vertexShader: 'varying float vLz;\nvoid main() {\n  vec4 p = vec4(position, 1.0);\n#ifdef USE_INSTANCING\n  p = instanceMatrix * p;\n#endif\n  vec4 mv = modelViewMatrix * p; vLz = -mv.z * 0.97; gl_Position = projectionMatrix * mv;\n}',
                    fragmentShader: 'varying float vLz;\nvoid main() { float zt = clamp(log2(max(vLz, 0.0) + 1.0) / 20.0, 0.0, 1.0) * 255.0; gl_FragColor = vec4(0.0, floor(zt) / 255.0, fract(zt), 1.0); }'
                });
            }
            m.side = THREE.DoubleSide; m.fog = false; m.toneMapped = false;
        } catch (e) { try { console.warn('[ThreePost] the liquid mask look failed', e); } catch (e2) {} m = null; }
        _maskMatLiq = m; _maskMatLiqFor = m ? _renderer : null;
        return m;
    }
    function _styleMaskFor(cam, sc, panes) {
        _styleFrame++;
        _liqScan(sc || _scene);
        if ((_styleUnitK() <= 1 && !_styleGrassU() && !_styleNeon() && !_styleLiquid()) || !cam) {
            /* no mask this frame: the scan that writes the liquids down still reads its arrivals, so the first pool is seen */
            if (cam && _styleMode() > 1 && !(typeof window !== 'undefined' && window.EW_INK_ON_LIQUID)) { try { _pixScanFor(sc || _scene, performance.now()); } catch (e) {} }
            return;
        }
        /* the retro pass drew it this frame. (Its old sign was "_styleMaskAt is the last frame", which the style's own draw of
           the last frame set as well: the mask was drawn once and then held, a still picture of the first frame, so the bold
           line sat where the bodies had stood. Found 11-12 when the grass's mask never moved with the camera.) */
        var byRetro = _styleMaskRetro; _styleMaskRetro = false;
        if (byRetro && _maskRT) { _styleMaskAt = _styleFrame; return; }
        if (_renderPixelMask(cam, sc || null, panes || null, true)) _styleMaskAt = _styleFrame;   // THE UNIT MASK: the units alone
    }
    function _styleMaskTex() { return (_styleMaskAt === _styleFrame && _maskRT && (_styleUnitK() > 1 || _styleGrassU() || _styleNeon() || _styleLiquid())) ? _maskRT.texture : null; }
    function _styleCam() { return (_ssaoPass && _ssaoPass.camera) || null; }
    /* the classic chains' uniforms, written at the pass's own draw */
    function _styleSync(u, w, h, cam, depthTex) {
        var m = _styleMode();
        if (m > 1 && (!depthTex || !cam)) m = (m === 3) ? 0 : 1;   // no depth to read: the grade alone (the ink alone: nothing)
        u.uMode.value = m; u.tDepth.value = depthTex || null;
        u.uRes.value.set(Math.max(1, w), Math.max(1, h));
        u.uInkW.value = _styleInkPx(); var _smt = _styleMaskTex(); u.tMask.value = _smt; u.uUnitK.value = _smt ? _styleUnitK() : 1; u.uGrass.value = (_smt && (_styleGrassU() || _styleNeon() || _styleLiquid())) ? 1 : 0; u.uInk.value = +_style.ink || 0; u.uBands.value = +_style.bands || 0; u.uAmount.value = (_style.amount === undefined) ? 1 : +_style.amount; _stylePalSync(u);
        if (cam) { u.uNearFar.value.set(cam.near || 0.1, cam.far || 1000); u.uOrtho.value = cam.isOrthographicCamera ? 1 : 0; u.uP00.value = cam.projectionMatrix.elements[0] || 1; }
        _moodSync({ k: u.uMoodK, sh: u.uMoodSh, hi: u.uMoodHi, a: u.uMoodA, n: u.uGlowN, asp: u.uAsp, tape: u.uTape }, u.uGlowP.value, u.uGlowC.value, depthTex ? cam : null);
    }
    function _stylePalSync(u) { var p = _stylePal(); if (u.uPalSh) u.uPalSh.value.set(p.sh[0], p.sh[1], p.sh[2]); if (u.uPalHi) u.uPalHi.value.set(p.hi[0], p.hi[1], p.hi[2]); }
    function _styleApply() {
        var on = _styleMode() > 0;
        if (_stylePass) _stylePass.enabled = on;
    }
    function _styleSave(persist) { _styleMirror(); _styleApply(); if (persist !== false) { try { localStorage.setItem('ew_style', JSON.stringify(_style)); } catch (e) {} } }
    /* the old row's picks: 'off' / 'grade' (the grade(s) on, no ink) / 'ink' (grade + ink) / 'line' (the ink alone) */
    function setStyle(mode, persist) {
        var keepV = !!_style.vOn && !_style.gOn;
        if (mode === 'grade' || mode === 'ink') { if (!_style.gOn && !_style.vOn) { _style.gOn = keepV ? 0 : 1; } _style.iOn = mode === 'ink' ? 1 : 0; }
        else if (mode === 'line') { _style.gOn = 0; _style.vOn = 0; _style.iOn = 1; }
        else { _style.gOn = 0; _style.vOn = 0; _style.iOn = 0; }
        _styleSave(persist);
    }
    /* THE STYLE LAYERS: one switch, 'grade' | 'ink' | 'vhs' */
    function setStyleLayer(which, on, persist) {
        var k = which === 'grade' ? 'gOn' : which === 'ink' ? 'iOn' : which === 'vhs' ? 'vOn' : null;
        if (!k) return;
        _style[k] = on ? 1 : 0;
        _styleSave(persist);
    }
    function setStyleParam(key, value, persist) {
        if (!(key in _style) || key === 'mode') return;
        var v = parseFloat(value); if (isNaN(v)) return;
        if (key === 'palette') {   // the old Palette row: 0 Entropy, 1 VHS Tape, 2 both
            var r = Math.round(v); if (_style.gOn || _style.vOn) { _style.gOn = (r === 0 || r === 2) ? 1 : 0; _style.vOn = r >= 1 ? 1 : 0; }
        } else if (key === 'gOn' || key === 'iOn' || key === 'vOn') _style[key] = v ? 1 : 0;
        else _style[key] = v;
        _styleSave(persist);
    }
    function getStyle() { return { mode: _style.mode, grade: !!_style.gOn, ink: !!_style.iOn, vhs: !!_style.vOn, palette: Math.round(+_style.palette || 0), unitBold: (_style.unitBold === undefined) ? 1.9 : +_style.unitBold, inkWidth: _style.inkWidth, inkStrength: _style.ink, bands: _style.bands, amount: _style.amount, live: _styleMode() }; }
    /* ══ THE ZONE MOODS, the picture's half (2026-12-28, mondo: "softer"; data.js HQ_MOODS, three-renderer.js _ewMoodHold) ══
       The renderer hands the frame's mood over just before the draw and takes it back after, so any other picture through this
       shader (the party builder's stage) has none. `row` = the blended row, `glow` = the lamps near the camera, in the world. */
    var _MOOD_FACTORY = 0.5, _moodAmt = _MOOD_FACTORY, _mood = { k: 0, row: null, air: 0, glow: null }, _glowV = null;
    try { var _mdS = parseFloat(localStorage.getItem('ew_mood')); if (_mdS >= 0 && _mdS <= 1) _moodAmt = _mdS; } catch (e) {}
    function setMoodAmount(v, persist) { v = parseFloat(v); if (isNaN(v)) return; _moodAmt = Math.max(0, Math.min(1, v)); if (persist !== false) { try { localStorage.setItem('ew_mood', String(_moodAmt)); } catch (e) {} } }
    function getMoodAmount() { return _moodAmt; }
    function setMood(k, row, air, glow) { _mood.k = +k || 0; _mood.row = row || null; _mood.air = +air || 0; _mood.glow = glow || null; }
    /* the zone's fog colour stands in for the shipped green; a mood preset he picked himself keeps its own */
    function moodFogOk() { return _playerFogHex() == null || _retro.preset === 'green'; }
    function fightLights() { return { hemi: _hemiLight, sun: _sunLight }; }
    function _glowVecs(n) { var a = []; for (var i = 0; i < 24; i++) a.push(n === 4 ? new THREE.Vector4() : new THREE.Vector3()); return a; }
    /* the mood into one set of uniforms ({ value } each, both renderers): o = { k, sh, hi, a, n, asp, tape }, P / C = the lamp arrays */
    function _moodSync(o, P, C, cam) {
        var M = _mood.row, k = M ? _mood.k : 0, n = 0;
        o.k.value = k;
        if (k > 0) {
            o.sh.value.set(M[24], M[25], M[26]); o.hi.value.set(M[27], M[28], M[29]); o.a.value.set(M[42], M[43], M[44], M[45]);
            var G = _mood.glow, a = k * _mood.air * 3;
            if (G && cam && cam.isPerspectiveCamera) {
                var V = _glowV || (_glowV = new THREE.Vector3());
                for (; n < G.n && n < 24; n++) { V.set(G.p[n].x, G.p[n].y, G.p[n].z).applyMatrix4(cam.matrixWorldInverse); P[n].set(V.x, V.y, V.z, G.p[n].w); C[n].set(G.c[n].x * a, G.c[n].y * a, G.c[n].z * a); }
            }
        }
        o.n.value = n;
        if (cam) o.asp.value = cam.projectionMatrix.elements[5] / (cam.projectionMatrix.elements[0] || 1);
        o.tape.value.set(_style.vOn ? 1 : 0, (performance.now() / 1000) % 600);
    }
    var _StyleShader = {
        uniforms: {
            'tDiffuse': { value: null }, 'tDepth': { value: null },
            'uRes': { value: new THREE.Vector2(1, 1) }, 'uMode': { value: 0 }, 'uInkW': { value: 1 }, 'tMask': { value: null }, 'uUnitK': { value: 1 }, 'uGrass': { value: 0 }, 'uInk': { value: 0.8 }, 'uBands': { value: 0.7 },
            'uPalSh': { value: new THREE.Vector3(0.10, 0.13, 0.26) }, 'uPalHi': { value: new THREE.Vector3(1.0, 0.93, 0.80) }, 'uAmount': { value: 1 }, 'uNearFar': { value: new THREE.Vector2(0.1, 1000) }, 'uOrtho': { value: 0 }, 'uP00': { value: 1 },
            // THE ZONE MOODS (setMood): how much of the zone's grade; its shadow / highlight tints; lift, saturation, gamma, one-colour shadows
            'uMoodK': { value: 0 }, 'uMoodSh': { value: new THREE.Vector3() }, 'uMoodHi': { value: new THREE.Vector3(1, 1, 1) }, 'uMoodA': { value: new THREE.Vector4(0, 1, 1, 0) },
            // THE GLOW IN THE AIR: the lamps near the camera (view space + reach), their colours; the picture's shape
            'uGlowN': { value: 0 }, 'uGlowP': { value: _glowVecs(4) }, 'uGlowC': { value: _glowVecs(3) }, 'uAsp': { value: 1 },
            // THE TAPE (the VHS Tape layer): x on, y the clock
            'uTape': { value: new THREE.Vector2(0, 0) }
        },
        vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);',
            '}'
        ].join('\n'),
        fragmentShader: [
            'uniform sampler2D tDiffuse;',
            'uniform sampler2D tDepth;',
            'uniform vec2 uRes;',
            'uniform float uMode;',
            'uniform float uMoodK; uniform vec3 uMoodSh; uniform vec3 uMoodHi; uniform vec4 uMoodA;',
            'uniform int uGlowN; uniform vec4 uGlowP[24]; uniform vec3 uGlowC[24]; uniform float uAsp;',
            'uniform vec2 uTape;',
            'uniform float uInkW;',
            'uniform sampler2D tMask;',
            'uniform float uUnitK;',
            'uniform float uGrass;',
            'uniform float uInk;',
            'uniform float uBands;',
            'uniform float uAmount;',
            'uniform vec2 uNearFar;',
            'uniform float uOrtho;',
            'uniform float uP00;',
            'uniform vec3 uPalSh;',
            'uniform vec3 uPalHi;',
            'varying vec2 vUv;',
            'float sLum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }',
            '// a spell, a team outline, a zone wash: strong + bright colour keeps itself',
            'float sKeep(vec3 c) { float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)); float s = (mx - mn) / max(mx, 0.001); return smoothstep(0.55, 0.85, s) * smoothstep(0.6, 0.9, mx); }',
            'vec3 sGrade(vec3 c) {',
            '  float l = sLum(c);',
            '  vec3 sh = uPalSh, hi = uPalHi;',
            '  float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)); float s = (mx - mn) / max(mx, 0.001);',
            '  vec3 g = mix(vec3(l), c, mix(1.22, 0.86, smoothstep(0.25, 0.75, s)));',
            '  g = mix(g, g * hi * 1.03, smoothstep(0.35, 0.95, l) * 0.55);',
            '  g = mix(g, mix(sh, g, 0.72) + sh * 0.10, (1.0 - smoothstep(0.0, 0.45, l)) * 0.75);',
            '  g = g / (1.0 + 0.12 * g * g);',
            '  return pow(max(g, vec3(0.0)), vec3(0.96));',
            '}',
            'float sVz(vec2 q) { float d = texture2D(tDepth, q).r; float n = uNearFar.x, f = uNearFar.y; return uOrtho > 0.5 ? n + d * (f - n) : n * f / max(f - d * (f - n), 0.000001); }',
            'float sQ(float z) { return uOrtho > 0.5 ? z : 1.0 / max(z, 0.0001); }',
            '// THE GRASS TAKES NO INK: 1 where the mask drew a grass tuft (its view depth: log2(1 + z) / 20 in green + blue) no farther than the scene',
            'float sGm(vec2 q, float sz) { vec4 mk = texture2D(tMask, q); float gt = mk.g + mk.b / 255.0; return (mk.r < 0.5 && gt > 0.0) ? step((exp2(gt * 20.0) - 1.0) * 0.99, sz) : 0.0; }',
            '// THE WHOLE STEP: one depth break test, s whole texels out from the texel centre tc (see _ngStyle)',
            'float sEdge(vec2 tc, float s, float zc, float qc) {',
            '  vec2 d = s / uRes;',
            '  float lap = sQ(sVz(tc + vec2(d.x, 0.0))) + sQ(sVz(tc - vec2(d.x, 0.0))) + sQ(sVz(tc + vec2(0.0, d.y))) + sQ(sVz(tc - vec2(0.0, d.y))) - 4.0 * qc;',
            '  float dz = uOrtho > 0.5 ? lap : -lap * zc * zc;   // > 0: the neighbours lie farther, this pixel is the near side',
            '  float wpp = (uOrtho > 0.5 ? 1.0 : zc) * 2.0 / (uP00 * uRes.x) * s;   // one line width in world units at this depth',
            '  return smoothstep(0.9, 2.6, dz / max(wpp, 0.0000001));',
            '}',
            '// THE ZONE MOOD\'s grade: a split tone (the shadows lifted into one tint, the highlights into another)',
            'vec3 mGrade(vec3 c) {',
            '  float l = sLum(c); float mx = max(c.r, max(c.g, c.b)), mn = min(c.r, min(c.g, c.b)); float s = (mx - mn) / max(mx, 0.001);',
            '  vec3 g = mix(vec3(l), c, mix(uMoodA.y * 1.12, uMoodA.y * 0.92, smoothstep(0.25, 0.75, s)));',
            '  g = pow(max(g, vec3(0.0)), vec3(uMoodA.z));',
            '  float d = 1.0 - smoothstep(0.0, 0.55, l); g += uMoodSh * d * d * uMoodA.x; g = mix(g, vec3(sLum(g)) * uMoodSh / max(sLum(uMoodSh), 0.05), d * uMoodA.w);',
            '  g *= mix(vec3(1.0), uMoodHi, smoothstep(0.25, 0.9, l)); g = mix(g, g * g * (3.0 - 2.0 * g), 0.18); return g / (1.0 + 0.10 * g * g);',
            '}',
            '// THE GLOW IN THE AIR: the light each lamp near the camera throws into the air between the eye and what this pixel shows (the integral',
            '// of 1 / d2 along the ray, closed form). No blur, no bloom: a wall in front of a lamp hides its glow',
            'vec3 sGlow(vec2 q) {',
            '  vec3 a = vec3(0.0); if (uGlowN < 1) return a;',
            '  vec3 r = vec3((q.x * 2.0 - 1.0) / uP00, (q.y * 2.0 - 1.0) / (uP00 * uAsp), -1.0); float rl = length(r); r /= rl; float D = min(sVz(q), uNearFar.y) * rl;',
            '  for (int i = 0; i < 24; i++) { if (i >= uGlowN) break; vec3 p = uGlowP[i].xyz; float R = uGlowP[i].w; float b = dot(p, r); float h = sqrt(max(dot(p, p) - b * b, 0.0)) + R * 0.05; if (h > R) continue;',
            '    float w = 1.0 - h / R; a += uGlowC[i] * ((atan((D - b) / h) + atan(b / h)) / h * R * 0.05 * w * w); }',
            '  return a;',
            '}',
            'float sTn(vec2 p) { return fract(sin(dot(p, vec2(12.9, 78.2))) * 43758.5); }',
            '// THE TAPE: what a VHS deck does to a picture: the colour smears to the right and sits coarser than the light, each line stands a hair off, a',
            '// ghost at every hard edge, a little snow, the head-switch strip at the very bottom',
            'vec3 sTape(vec2 u) {',
            '  float ln = floor(u.y * 360.0); vec2 q = u + vec2((sTn(vec2(ln, floor(uTape.y * 12.0))) - 0.5) * 0.0011, 0.0); float px = 1.0 / 1280.0;',
            '  float y = sLum(texture2D(tDiffuse, q).rgb) * 0.5 + 0.25 * sLum(texture2D(tDiffuse, q + vec2(px, 0.0)).rgb) + 0.25 * sLum(texture2D(tDiffuse, q - vec2(px, 0.0)).rgb);',
            '  vec3 ch = vec3(0.0); float ws = 0.0; for (int i = 0; i < 7; i++) { float k = float(i); float ww = exp(-k * 0.34); ch += texture2D(tDiffuse, q + vec2((1.5 - k) * px * 2.4, 0.0)).rgb * ww; ws += ww; } ch /= ws; ch -= vec3(sLum(ch));',
            '  float gh = sLum(texture2D(tDiffuse, q - vec2(px * 9.0, 0.0)).rgb);',
            '  vec3 c = max(vec3(y + (y - gh) * 0.05) + ch * 1.10 + (sTn(floor(u * vec2(640.0, 360.0)) + floor(uTape.y * 24.0)) - 0.5) * 0.03, 0.0);',
            '  float bt = smoothstep(0.022, 0.0, u.y); return mix(c, texture2D(tDiffuse, q + vec2(0.016 * sin(u.y * 260.0 + uTape.y * 3.0), 0.0)).rgb * 0.85 + sTn(vec2(floor(u.x * 256.0), ln + floor(uTape.y * 20.0))) * 0.18, bt);',
            '}',
            'void main() {',
            '  vec4 s4 = texture2D(tDiffuse, vUv);',
            '  if (uMode < 0.5) { gl_FragColor = s4; return; }',
            '  if (uTape.x > 0.5) s4.rgb = sTape(vUv);',
            '  vec3 c = clamp(s4.rgb, 0.0, 1.0); float k = sKeep(c); vec3 g = c; float edge = 0.0;',
            '  if (uMode > 1.5) {',
            '    float l = max(sLum(c), 0.001), lb = l * 5.0;',
            '    float q = (floor(lb) + smoothstep(0.35, 0.65, fract(lb))) / 5.0;',
            '    float gm = 0.0;   // THE GRASS TAKES NO INK: 1 where the scene lies at or behind the grass tuft the mask drew here',
            '    if (uGrass > 0.5) { float gsz = sVz(vUv); vec2 gd = 2.5 / uRes;   // the mask is half size: its neighbours too, so the slit between two tufts is grass as well',
            '      gm = max(sGm(vUv, gsz), max(max(sGm(vUv + vec2(gd.x, 0.0), gsz), sGm(vUv - vec2(gd.x, 0.0), gsz)), max(sGm(vUv + vec2(0.0, gd.y), gsz), sGm(vUv - vec2(0.0, gd.y), gsz)))); }',
            '    g = c * (mix(l, q, uBands * (1.0 - gm)) / l);',
            '    float iw = uInkW * (uUnitK > 1.001 ? mix(1.0, uUnitK, step(0.5, texture2D(tMask, vUv).r)) : 1.0);   // THE BOLD UNIT LINE',
            '    vec2 px = iw / uRes;',
            '    vec2 tc = (floor(vUv * uRes) + 0.5) / uRes;   // THE WHOLE STEP: every depth read on a texel centre',
            '    float zc = max(sVz(tc), 0.0001), qc = sQ(zc);',
            '    float sa = max(1.0, floor(iw)), sf = clamp(iw - sa, 0.0, 1.0);',
            '    float ea = sEdge(tc, sa, zc, qc);',
            '    edge = sf > 0.001 ? mix(ea, sEdge(tc, sa + 1.0, zc, qc), sf) : ea;',
            '    // only where the eye sees the break too: a far shape lost in the fog, or two faces of one colour, take no line',
            '    float cd = max(max(length(texture2D(tDiffuse, vUv + vec2(px.x, 0.0)).rgb - c), length(texture2D(tDiffuse, vUv - vec2(px.x, 0.0)).rgb - c)), max(length(texture2D(tDiffuse, vUv + vec2(0.0, px.y)).rgb - c), length(texture2D(tDiffuse, vUv - vec2(0.0, px.y)).rgb - c)));',
            '    edge *= smoothstep(0.03, 0.10, cd) * (1.0 - gm);',
            '  }',
            '  vec3 gd = sGrade(g); if (uMoodK > 0.001) gd = mix(gd, mGrade(g), uMoodK);',
            '  g = uMode < 2.5 ? mix(c, mix(gd, g, k * 0.8), uAmount) : mix(c, g, uAmount);   // 3 = the ink alone: no grade',
            '  g = mix(g, vec3(0.07, 0.06, 0.13), edge * uInk * (1.0 - k));',
            '  if (uGlowN > 0) g = 1.0 - (1.0 - clamp(g, 0.0, 1.0)) * exp(-sGlow(vUv) * (1.0 - 0.75 * smoothstep(0.35, 0.95, max(g.r, max(g.g, g.b)))));',
            '  gl_FragColor = vec4(g, s4.a);',
            '}'
        ].join('\n')
    };
    /* the same pass on the node renderer (TSL Fn only: WebGPU and its WebGL 2 backend compile the one graph) */
    /* THE WHOLE STEP (2026-11-12, mondo: "there are these black screen tears now" in the Main Hall): the ink line read the depth
       a FRACTION of a texel out (Thin on a Retina screen = 1.5 texels, so each read fell on the seam between two texels). The depth
       is read nearest, so on some rows the up read snapped one texel farther than the down read, the two no longer cancelled on a
       flat floor, and the whole row took the ink wherever the floor's speckle let it: dashed black bars across the far floor, fixed
       to the screen. Now every depth read sits on a texel centre, a whole number of texels out (half a texel of slack on any GPU),
       and a width between two whole steps is the blend of the two tests, so Thin / Medium / Bold keep their own widths. All three
       chains + the stage (the one GLSL: sEdge; here: edgeAt). */
    function _ngStyle(P, src, made) {
        var T = P.T, F = T.float, V2 = T.vec2, V3 = T.vec3, S = P.st, tex = T.convertToTexture(src);
        if (made && tex !== src) made.push(tex);
        var LUM = V3(0.2126, 0.7152, 0.0722);
        var lum = function (c) { return T.dot(c, LUM); };
        var satOf = function (c) { var mx = T.max(c.r, T.max(c.g, c.b)), mn = T.min(c.r, T.min(c.g, c.b)); return { mx: mx, s: mx.sub(mn).div(T.max(mx, 0.001)) }; };
        var keep = function (c) { var o = satOf(c); return T.smoothstep(0.55, 0.85, o.s).mul(T.smoothstep(0.6, 0.9, o.mx)); };
        var grade = function (c) {
            var l = lum(c), sh = S.palSh, hi = S.palHi, o = satOf(c);
            var g = T.mix(V3(l), c, T.mix(F(1.22), F(0.86), T.smoothstep(0.25, 0.75, o.s)));
            g = T.mix(g, g.mul(hi).mul(1.03), T.smoothstep(0.35, 0.95, l).mul(0.55));
            g = T.mix(g, T.mix(sh, g, 0.72).add(sh.mul(0.10)), F(1).sub(T.smoothstep(0.0, 0.45, l)).mul(0.75));
            g = g.div(F(1).add(g.mul(g).mul(0.12)));
            return T.pow(T.max(g, V3(0)), V3(0.96));
        };
        var ortho = P.uOrtho.greaterThan(0.5);
        var vz = function (q) { var d = P.depthTex.sample(q).r; return T.select(ortho, P.uNear.add(d.mul(P.uFar.sub(P.uNear))), T.perspectiveDepthToViewZ(d, P.uNear, P.uFar).negate()); };
        var qf = function (z) { return T.select(ortho, z, F(1).div(T.max(z, 0.0001))); };
        /* THE ZONE MOOD's grade, THE GLOW IN THE AIR, THE TAPE: the GLSL mGrade / sGlow / sTape, keep the numbers in step (here uv runs down) */
        var mGrade = function (c) {
            var l = lum(c).toVar(), o = satOf(c), A = S.moodA;
            var g = T.mix(V3(l), c, T.mix(A.y.mul(1.12), A.y.mul(0.92), T.smoothstep(0.25, 0.75, o.s))).toVar();
            g.assign(T.pow(T.max(g, V3(0)), V3(A.z)));
            var d = F(1).sub(T.smoothstep(0, 0.55, l)).toVar();
            g.addAssign(S.moodSh.mul(d.mul(d).mul(A.x))); g.assign(T.mix(g, S.moodSh.mul(lum(g)).div(T.max(lum(S.moodSh), 0.05)), d.mul(A.w)));
            g.mulAssign(T.mix(V3(1), S.moodHi, T.smoothstep(0.25, 0.9, l))); g.assign(T.mix(g, g.mul(g).mul(V3(3).sub(g.mul(2))), 0.18));
            return g.div(g.mul(g).mul(0.10).add(1));
        };
        var sGlow = function (u) {
            var a = V3(0).toVar();
            var r0 = V3(u.x.mul(2).sub(1).div(S.p00), F(1).sub(u.y.mul(2)).div(S.p00.mul(S.asp)), -1).toVar(), rl = T.length(r0).toVar(), r = r0.div(rl).toVar(), D = T.min(vz(u), P.uFar).mul(rl).toVar();
            T.Loop({ start: T.int(0), end: S.glowN, type: 'int', condition: '<' }, function (o) {
                var q = S.glowP.element(o.i).toVar(), R = q.w, b = T.dot(q.xyz, r).toVar(), h = T.sqrt(T.max(T.dot(q.xyz, q.xyz).sub(b.mul(b)), 0)).add(R.mul(0.05)).toVar();
                T.If(h.lessThan(R), function () {
                    var w = F(1).sub(h.div(R));
                    a.addAssign(S.glowC.element(o.i).mul(T.atan(D.sub(b).div(h)).add(T.atan(b.div(h))).div(h).mul(R).mul(0.05).mul(w).mul(w)));
                });
            });
            return a;
        };
        var tn = function (p) { return T.fract(T.sin(T.dot(p, V2(12.9, 78.2))).mul(43758.5)); };
        var sTape = function (u) {
            var tt = S.tape.y, uy = F(1).sub(u.y).toVar(), ln = T.floor(uy.mul(360)).toVar(), px = 1 / 1280;
            var q = u.add(V2(tn(V2(ln, T.floor(tt.mul(12)))).sub(0.5).mul(0.0011), 0)).toVar(), at = function (x) { return tex.sample(q.add(V2(x, 0))).rgb; };
            var y = lum(at(0)).mul(0.5).add(lum(at(px)).mul(0.25)).add(lum(at(-px)).mul(0.25)).toVar();
            var ch = V3(0).toVar(), ws = 0; for (var i = 0; i < 7; i++) { var ww = Math.exp(-i * 0.34); ch.addAssign(at((1.5 - i) * px * 2.4).mul(ww)); ws += ww; }
            ch.assign(ch.div(ws)); ch.assign(ch.sub(V3(lum(ch))));
            var sn = tn(T.floor(V2(u.x, uy).mul(V2(640, 360))).add(T.floor(tt.mul(24)))).sub(0.5).mul(0.03);
            var c = T.max(V3(y.add(y.sub(lum(at(-px * 9))).mul(0.05))).add(ch.mul(1.10)).add(sn), V3(0));
            var bt = F(1).sub(T.smoothstep(0, 0.022, uy));
            var strip = tex.sample(q.add(V2(T.sin(uy.mul(260).add(tt.mul(3))).mul(0.016), 0))).rgb.mul(0.85).add(tn(V2(T.floor(u.x.mul(256)), ln.add(T.floor(tt.mul(20))))).mul(0.18));
            return T.mix(c, strip, bt);
        };
        return T.Fn(function () {
            var u = T.uv(), s4 = tex.sample(u).toVar();
            T.If(S.tape.x.greaterThan(0.5), function () { s4.assign(T.vec4(sTape(u), s4.a)); });
            var c = T.clamp(s4.rgb, 0, 1).toVar(), k = keep(c).toVar(), g = c.toVar(), edge = F(0).toVar();
            T.If(S.mode.greaterThan(1.5), function () {
                var l = T.max(lum(c), 0.001), lb = l.mul(5);
                var q = T.floor(lb).add(T.smoothstep(0.35, 0.65, T.fract(lb))).div(5);
                // THE GRASS TAKES NO INK: 1 where the scene lies at or behind the grass tuft the mask drew here
                var gsz = vz(u).toVar(), gd = V2(2.5).div(P.uDRes).toVar();   // the mask is half size: its neighbours too, so the slit between two tufts is grass as well
                var gmf = function (q) { var mk = P.maskTex.sample(q), gt = mk.g.add(mk.b.div(255)); return T.select(gt.greaterThan(0).and(mk.r.lessThan(0.5)), T.step(T.exp2(gt.mul(20)).sub(1).mul(0.99), gsz), F(0)); };
                var gm = T.select(S.grass.greaterThan(0.5), T.max(gmf(u), T.max(T.max(gmf(u.add(V2(gd.x, 0))), gmf(u.sub(V2(gd.x, 0)))), T.max(gmf(u.add(V2(0, gd.y))), gmf(u.sub(V2(0, gd.y)))))), F(0)).toVar();
                g.assign(c.mul(T.mix(l, q, S.bands.mul(gm.oneMinus())).div(l)));
                var iw = S.inkW.mul(T.select(S.unitK.greaterThan(1.001), T.mix(F(1), S.unitK, T.step(0.5, P.maskTex.sample(u).r)), F(1))).toVar();   // THE BOLD UNIT LINE
                var px = V2(iw).div(P.uDRes).toVar();
                /* THE WHOLE STEP (see the note above _ngStyle): the depth is read on texel centres, a whole number of texels apart */
                var tc = T.floor(u.mul(P.uDRes)).add(0.5).div(P.uDRes).toVar();
                var zc = T.max(vz(tc), 0.0001).toVar(), qc = qf(zc).toVar();
                var sa = T.max(F(1), T.floor(iw)).toVar(), sf = T.clamp(iw.sub(sa), 0, 1).toVar();
                var edgeAt = function (s) {
                    var d = V2(s).div(P.uDRes).toVar();
                    var lap = qf(vz(tc.add(V2(d.x, 0)))).add(qf(vz(tc.sub(V2(d.x, 0))))).add(qf(vz(tc.add(V2(0, d.y))))).add(qf(vz(tc.sub(V2(0, d.y))))).sub(qc.mul(4));
                    var dz = T.select(ortho, lap, lap.negate().mul(zc).mul(zc));
                    var wpp = T.select(ortho, F(1), zc).mul(2).div(S.p00.mul(P.uDRes.x)).mul(s);
                    return T.smoothstep(0.9, 2.6, dz.div(T.max(wpp, 0.0000001)));
                };
                var eDepth = T.mix(edgeAt(sa), edgeAt(sa.add(1)), sf).toVar();
                // only where the eye sees the break too: a far shape lost in the fog, or two faces of one colour, take no line
                var cdf = function (o) { return T.length(T.clamp(tex.sample(u.add(o)).rgb, 0, 1).sub(c)); };
                var cd = T.max(T.max(cdf(V2(px.x, 0)), cdf(V2(px.x.negate(), 0))), T.max(cdf(V2(0, px.y)), cdf(V2(0, px.y.negate()))));
                edge.assign(eDepth.mul(T.smoothstep(0.03, 0.10, cd)).mul(gm.oneMinus()));
            });
            var gd = V3(grade(g)).toVar(); T.If(S.moodK.greaterThan(0.001), function () { gd.assign(T.mix(gd, mGrade(g), S.moodK)); });
            g.assign(T.select(S.mode.lessThan(2.5), T.mix(c, T.mix(gd, g, k.mul(0.8)), S.amount), T.mix(c, g, S.amount)));   // 3 = the ink alone: no grade
            g.assign(T.mix(g, V3(0.07, 0.06, 0.13), edge.mul(S.ink).mul(F(1).sub(k))));
            T.If(S.glowN.greaterThan(0), function () {
                var kb = F(1).sub(T.smoothstep(0.35, 0.95, T.max(g.r, T.max(g.g, g.b))).mul(0.75));
                g.assign(V3(1).sub(V3(1).sub(T.clamp(g, 0, 1)).mul(T.exp(sGlow(u).mul(kb).negate()))));
            });
            return T.vec4(g, s4.a);
        })();
    }
    /* the pmndrs chain's pass. The scene's depth texture belongs to the composer's input buffer; when this pass's turn is
       to draw INTO that buffer, sampling its depth would be a feedback loop, so it draws to a target of its own and a copy
       lands the picture. */
    function _ppStylePass(PP, composer, rp) {
        var m = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(_StyleShader.uniforms), vertexShader: _PP_VS, fragmentShader: _StyleShader.fragmentShader, depthTest: false, depthWrite: false });
        var p = new PP.ShaderPass(m, 'tDiffuse'); p.material = m;
        var cm = new THREE.ShaderMaterial({ uniforms: { tDiffuse: { value: null } }, vertexShader: _PP_VS, fragmentShader: 'uniform sampler2D tDiffuse; varying vec2 vUv; void main() { gl_FragColor = texture2D(tDiffuse, vUv); }', depthTest: false, depthWrite: false });
        var cp = new PP.ShaderPass(cm, 'tDiffuse'); cp.material = cm;
        var rt = null, r0 = p.render;
        p.render = function (r, inp, out, d, st) {
            var own = composer.inputBuffer, dt = (own && own.depthTexture) || null, cam = _styleCam() || rp.camera;
            _styleSync(m.uniforms, inp.width, inp.height, cam, dt);
            if (dt && out === own && m.uniforms.uMode.value > 1.5) {
                if (!rt) {
                    rt = new THREE.WebGLRenderTarget(inp.width, inp.height, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: inp.texture.type, depthBuffer: false, stencilBuffer: false });
                    rt.texture.colorSpace = inp.texture.colorSpace;
                } else if (rt.width !== inp.width || rt.height !== inp.height) rt.setSize(inp.width, inp.height);
                r0.call(this, r, inp, rt, d, st);
                cp.render(r, rt, out, d, st);
            } else r0.call(this, r, inp, out, d, st);
        };
        p.ewDispose = function () { try { if (rt) rt.dispose(); m.dispose(); cm.dispose(); } catch (e) {} };
        return p;
    }

    /* THE STYLE ON A STAGE (2026-11-12, mondo: "make sure the 2 new shaders (ink and the color grade) are on in the party
       builder as well. The 3d models dont have it"). The party builder / creator / codex stage (three-renderer.js
       EWCharViewer) is a WebGL renderer of its OWN, drawing straight to its own see-through canvas, so none of the board's
       chain ever reached it. styleDraw(r, scene, cam) draws that renderer's frame through the same _StyleShader, following
       the same settings (Entropy Style, Ink Lines, Unit Lines: the whole stage is a unit, so its line takes the unit width):
       - the scene into a target of the canvas's size (4x MSAA + a depth texture). The target is flagged isXRRenderTarget:
         the only thing three reads that flag for is "tone map + encode in the materials as if this were the canvas", so
         the picture in it is, sample for sample, the one the canvas showed before;
       - one quad to the canvas: the style on the un-premultiplied colour, drawn back premultiplied (the stage's canvas is
         see-through: an empty pixel stays empty, the shadow blob stays a shadow, an additive glow keeps what it added).
       Returns false (the caller draws its plain frame) when the style is Off or anything fails. */
    var _stg = null;   // per renderer: { r, rt, mat, quad, scene, cam, bad }
    function styleDraw(r, scene, cam) {
        var mode = _styleMode();
        if (!mode || !r || !scene || !cam || !THREE.WebGLRenderTarget || !THREE.DepthTexture) return false;
        if (typeof window !== 'undefined' && window.EW_NO_STAGE_STYLE) return false;
        if (_stg && _stg.r !== r) { try { _stg.rt.dispose(); _stg.rt.depthTexture.dispose(); _stg.mat.dispose(); } catch (e) {} _stg = null; }
        if (_stg && _stg.bad) return false;
        var prevRT = null, prevAuto = true;
        try {
            var size = r.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(1, Math.round(size.x)), h = Math.max(1, Math.round(size.y));
            if (!_stg) {
                var rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: THREE.UnsignedByteType, depthBuffer: true, stencilBuffer: false, samples: 4 });
                rt.isXRRenderTarget = true;                    // tone map + encode in the materials, as on the canvas
                rt.texture.colorSpace = r.outputColorSpace || THREE.SRGBColorSpace;
                rt.texture.internalFormat = 'RGBA8';           // the encoded bytes as they are (no sRGB decode on the read back)
                rt.texture.generateMipmaps = false;
                rt.depthTexture = new THREE.DepthTexture(w, h);
                rt.depthTexture.type = THREE.UnsignedIntType;
                var fs = _StyleShader.fragmentShader
                    .replace("vec3 c = clamp(s4.rgb, 0.0, 1.0);", "float sA = clamp(s4.a, 0.0, 1.0); if (sA < 0.004) { gl_FragColor = s4; return; }\n  vec3 c = clamp(s4.rgb / sA, 0.0, 1.0); vec3 sAdd = max(s4.rgb - c * sA, 0.0);")
                    .replace("gl_FragColor = vec4(g, s4.a);", "gl_FragColor = vec4(g * sA + sAdd, s4.a);");
                var mat = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(_StyleShader.uniforms),
                    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
                    fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false, transparent: false, blending: THREE.NoBlending });
                var quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
                var sc = new THREE.Scene(); sc.add(quad);
                _stg = { r: r, rt: rt, mat: mat, quad: quad, scene: sc, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), w: w, h: h, bad: false };
            } else if (_stg.w !== w || _stg.h !== h) { _stg.rt.setSize(w, h); _stg.w = w; _stg.h = h; }
            var S = _stg, u = S.mat.uniforms;
            prevRT = r.getRenderTarget(); prevAuto = r.autoClear;
            r.setRenderTarget(S.rt); r.autoClear = true;
            r.render(scene, cam);
            r.setRenderTarget(prevRT);
            var pr = 1; try { pr = r.getPixelRatio(); } catch (e) {}
            var uk = (mode > 1) ? _styleUnitK() : 1;
            u.tDiffuse.value = S.rt.texture; u.tDepth.value = S.rt.depthTexture; u.tMask.value = null; u.uUnitK.value = 1;
            u.uMode.value = mode; u.uRes.value.set(w, h);
            u.uInkW.value = Math.max(0.5, +_style.inkWidth || 1) * Math.max(1, pr * 0.75) * uk;
            u.uInk.value = +_style.ink || 0; u.uBands.value = +_style.bands || 0; u.uAmount.value = (_style.amount === undefined) ? 1 : +_style.amount; _stylePalSync(u);
            u.uNearFar.value.set(cam.near || 0.1, cam.far || 1000); u.uOrtho.value = cam.isOrthographicCamera ? 1 : 0; u.uP00.value = cam.projectionMatrix.elements[0] || 1;
            r.render(S.scene, S.cam);
            r.autoClear = prevAuto;
            return true;
        } catch (e) {
            try { r.setRenderTarget(prevRT); r.autoClear = prevAuto; } catch (e2) {}
            if (_stg) _stg.bad = true; else _stg = { r: r, bad: true, rt: { dispose: function () {}, depthTexture: { dispose: function () {} } }, mat: { dispose: function () {} } };
            console.warn('[ThreePost] the stage style failed; the stage draws plain', e);
            return false;
        }
    }

    /* THE RENDER SCALE (2026-11-10, the frame rate plan 2; mondo picked "Plan 2: Render Scale setting"). The 3D picture is
       drawn at a share of the screen's own resolution and the browser stretches it to the window; the HUD, the menus and
       every piece of text are DOM and stay at full sharpness. A Retina screen draws 4 pixels for every one of a plain
       screen, and every screen pass of the post chain pays for each of them, so this is the largest single lever on the
       GPU: 75 % draws 56 % of the pixels, 67 % draws 45 %, 50 % a quarter. The share is of min(devicePixelRatio, 2), the
       ratio "Native" always meant. One stored value (ew_pixelRatio, the absolute ratio, as the Pixel Ratio row always
       wrote it): Fast is still ratio 1 and Native still 100 %. Viewer-local. */
    var RENDER_SCALES = [0.5, 0.67, 0.75, 0.85, 1];
    function _nativeRatio() { return Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2); }
    function setRenderScale(share, persist) {
        var k = parseFloat(share);
        if (isNaN(k) || k <= 0) return;
        setPixelRatio(_nativeRatio() * Math.min(1, k), persist);
    }
    function getRenderScale() {
        var n = _nativeRatio(), r = n;
        try { r = (_renderer && _renderer.getPixelRatio) ? _renderer.getPixelRatio() : ((typeof window !== 'undefined' && window._ewPixelRatio) || n); } catch (e) {}
        var el = _renderer && _renderer.domElement;
        return { ratio: r, native: n, share: r / n, steps: RENDER_SCALES.slice(), w: el ? el.width : 0, h: el ? el.height : 0 };
    }

    function dispose() {

        if (_wardLightGroup) {
            for (var i = 0; i < _wardLights.length; i++) {
                var e = _wardLights[i];
                if (e.light && e.light.dispose) e.light.dispose();
                if (e.mesh) {
                    if (e.mesh.geometry) e.mesh.geometry.dispose();
                    if (e.mesh.material) e.mesh.material.dispose();
                }
            }
            _wardLights = [];
            if (_scene && _wardLightGroup.parent) _scene.remove(_wardLightGroup);
            _wardLightGroup = null;
        }

        if (_lavaLightGroup) {
            for (var i = 0; i < _lavaLights.length; i++) {
                if (_lavaLights[i].light && _lavaLights[i].light.dispose) _lavaLights[i].light.dispose();
            }
            _lavaLights = [];
            if (_scene && _lavaLightGroup.parent) _scene.remove(_lavaLightGroup);
            _lavaLightGroup = null;
        }

        if (_unitLightGroup) {
            for (var i = 0; i < _unitLights.length; i++) {
                if (_unitLights[i].light && _unitLights[i].light.dispose) _unitLights[i].light.dispose();
            }
            _unitLights = [];
            if (_scene && _unitLightGroup.parent) _scene.remove(_unitLightGroup);
            _unitLightGroup = null;
        }

        if (_streetLampGroup) {
            for (var i = 0; i < _streetLampLights.length; i++) {
                if (_streetLampLights[i].light && _streetLampLights[i].light.dispose) _streetLampLights[i].light.dispose();
            }
            _streetLampLights = [];
            if (_scene && _streetLampGroup.parent) _scene.remove(_streetLampGroup);
            _streetLampGroup = null;
        }

        if (_scene && _scene.fog) _scene.fog = null;

        if (_sunLight && _scene) {
            if (_sunLight.target) _scene.remove(_sunLight.target);
            if (_sunLight.shadow && _sunLight.shadow.map) { _sunLight.shadow.map.dispose(); _sunLight.shadow.map = null; }
            _scene.remove(_sunLight);
        }
        if (_hemiLight && _scene) _scene.remove(_hemiLight);
        if (_ambientLight && _scene) _scene.remove(_ambientLight);
        _sunLight = null; _hemiLight = null; _ambientLight = null;
        _lastCycle = null;

        if (_ng) _ngDrop();   // WEBGPU_PLAN W3: the node chain's pipelines, targets and nodes
        if (_composer) {

            if (_ssaoPass) { try { _ssaoPass.dispose(); } catch (e) {} _ssaoPass = null; }
            if (_pp) { try { _pp.composer.dispose(); } catch (e) {} if (_toneMapPass && _toneMapPass.material) { try { _toneMapPass.material.dispose(); } catch (e) {} } _pp = null; }
            if (_composer.renderTarget1) _composer.renderTarget1.dispose();
            if (_composer.renderTarget2) _composer.renderTarget2.dispose();
        }
        if (_maskRT) { _maskRT.dispose(); _maskRT = null; _maskW = _maskH = 0; }
        if (_maskMatSkin) { _maskMatSkin.dispose(); _maskMatSkin = null; }
        if (_maskMatLiq) { try { _maskMatLiq.dispose(); } catch (e) {} _maskMatLiq = null; _maskMatLiqFor = null; }
        if (_maskMatStatic) { _maskMatStatic.dispose(); _maskMatStatic = null; }
        if (_retroPass) {
            _retroPass.material.uniforms['tMask'].value = null;
            _retroPass.material.uniforms['uMaskMode'].value = 0.0;
        }
        _maskScanAt = 0;

        _composer = null;
        _bloomPass = null; _cinematicPass = null; _retroPass = null; _smaaPass = null; _stylePass = null;
        _toneMapPass = null; if (_directRT) { _directRT.dispose(); _directRT = null; } _paneDrop(); _hdr = false;
        _fxaaPass = null;
        _dofPassH = null;
        _dofPassV = null;
        _shadowFrame = null;
        _renderer = null;
        _scene = null;
        _ready = false;
    }

    // Push the current _cin state into the shader uniforms and decide whether the
    // pass runs at all. uCrtAmount/uVignetteAmount are the master gates: 0 fully
    // bypasses that effect, so the CRT look and the vignette are truly separable.
    function _applyCinematicUniforms() {
        if (!_cinematicPass) return;
        var u = _cinematicPass.material.uniforms, C = _lkCin();
        u['uScanlineAlpha'].value  = C.scanline;
        u['uChromaShift'].value    = C.chroma;
        u['uCurvature'].value      = C.curvature;
        u['uVignetteSize'].value   = C.vigSize;
        u['uVignetteSoft'].value   = C.vigSoft;
        u['uVignetteAmount'].value = C.vignette ? C.vigAmount : 0.0;
        u['uCrtAmount'].value      = C.crt ? 1.0 : 0.0;
        _cinematicPass.enabled = !!(C.crt || C.vignette);
    }

    // CRT look = scanlines + chromatic aberration + barrel curvature + flicker.
    // The vignette is now a SEPARATE toggle (setVignetteEnabled).
    function setCinematicFilter(enabled) {
        _cin.crt = !!enabled;
        _ownCin('crt');
        _applyCinematicUniforms();
        _saveCinematic();
    }
    function isCinematicFilterEnabled() { return _cin.crt; }

    function setVignetteEnabled(enabled) {
        _cin.vignette = !!enabled;
        _ownCin('vignette');
        _applyCinematicUniforms();
        _saveCinematic();
    }
    function isVignetteEnabled() { return _cin.vignette; }

    // Tunable keys: scanline, chroma, curvature, vigAmount, vigSize, vigSoft
    function setCinematicParam(key, value) {
        var v = parseFloat(value);
        if (isNaN(v)) return;
        if (!(key in _cin) || typeof _cin[key] !== 'number') return;
        _cin[key] = v;
        _ownCin(key);
        _applyCinematicUniforms();
        _saveCinematic();
    }
    function getCinematicParam(key) { return _cin[key]; }
    function getCinematicState() {
        var out = {};
        for (var k in _cin) out[k] = _cin[k];
        return out;
    }

    // ── Retro / Haunted-PS1 filter API ──────────────────────────────────
    function setRetroFilter(enabled) {
        _retro.enabled = !!enabled;
        _ownRetro('enabled');
        _applyRetroUniforms();
        if (_retroPass) _retroPass.enabled = _retroLive();
        _saveRetro();
    }
    function isRetroFilterEnabled() { return _retro.enabled; }

    function setRetroPreset(name) {
        if (!RETRO_PRESETS[name]) return;
        _retro.preset = name;
        _ownRetro('preset'); _ownRetro('levels'); _ownRetro('tintAmount');
        // re-seed the preset-driven sliders so they reflect the new mood
        var p = RETRO_PRESETS[name];
        _retro.levels = p.levels;
        _retro.tintAmount = p.tintAmount;
        _applyRetroUniforms();
        _applySceneFog();
        _saveRetro();
    }
    function getRetroPreset() { return _retro.preset; }
    function getRetroPresets() {
        return Object.keys(RETRO_PRESETS).map(function (k) {
            return { key: k, label: RETRO_PRESETS[k].label };
        });
    }

    // Tunable keys: pixelSize, ditherStrength, ditherScale, grain, levels, tintAmount
    function setRetroParam(key, value) {
        var v = parseFloat(value);
        if (isNaN(v)) return;
        if (!(key in _retro)) return;
        _retro[key] = v;
        _ownRetro(key);
        _applyRetroUniforms();
        if (_retroPass) _retroPass.enabled = _retroLive();
        _saveRetro();
    }
    function getRetroParam(key) { return _retro[key]; }
    /* 'models' = pixelate only the 3D GLB models (units + Meshy props), leaving
       the pixel-art terrain sprites untouched. 'screen' = the whole frame. */
    function setRetroPixelScope(scope) {
        _retro.pixelScope = (scope === 'screen') ? 'screen' : 'models';
        _ownRetro('pixelScope');
        if (_retroPass && _retro.pixelScope === 'screen') {
            _retroPass.material.uniforms['tMask'].value = null;
            _retroPass.material.uniforms['uMaskMode'].value = 0.0;
        }
        _saveRetro();
    }
    function getRetroPixelScope() { return _retro.pixelScope; }
    function getRetroState() {
        var out = {};
        for (var k in _retro) out[k] = _retro[k];
        return out;
    }

    function setRetroFog(enabled) {
        _retro.fogEnabled = !!enabled;
        _applySceneFog();
        _saveRetro();
    }
    function isRetroFogEnabled() { return _retro.fogEnabled; }
    function setRetroFogDensity(value) {
        var v = parseFloat(value);
        if (isNaN(v)) return;
        _retro.fogDensity = Math.max(0, v);
        _applySceneFog();
        _saveRetro();
    }
    function getRetroFogDensity() { return _retro.fogDensity; }
    // Horizon-haze clear altitude: 0 = fog dissolves at the board horizon (z=0),
    // higher lets it climb up into the sky. See _retro.fogHorizon.
    function setRetroFogHorizon(value) {
        var v = parseFloat(value);
        if (isNaN(v)) return;
        _retro.fogHorizon = Math.max(0, v);
        _applySceneFog();
        _saveRetro();
    }
    function getRetroFogHorizon() { return _retro.fogHorizon; }
    // THE FOG FADE (2026-11-01): 0..1, 1 = the board fog's sharp climb from the rim, 0 = the softest, longest ramp. Read per frame.
    function setRetroFogFade(value) {
        var v = parseFloat(value);
        if (isNaN(v)) return;
        _retro.fogFade = Math.max(0, Math.min(1, v));
        _saveRetro();
    }
    function getRetroFogFade() { var v = +_retro.fogFade; return isFinite(v) ? Math.max(0, Math.min(1, v)) : 1; }
    /* THE ROOM SETTINGS (2026-10-20): a room / a zone part / a fight on a room carries its OWN fog (colour, density, the dome's horizon
       band), so the two sliders work RELATIVE to their factory spots there: Fog Density scales it (0 = none, the factory 55% = the
       room as authored, 100% ≈ 1.8×), Fog Horizon raises (or lowers) the dome's band top by how far the slider sits off its
       factory 15% and lifts the ground mist (the height fog) up to ≈ 3.5× as high. three-renderer.js _hqFogHold applies both to the walk's frame; _applySceneFog to a fight on a room. */
    function getRetroFogScale() { return Math.max(0, _retro.fogDensity / (_RETRO_FACTORY.fogDensity || 0.00044)); }
    function getRetroFogLift() { return _retro.fogHorizon - (_RETRO_FACTORY.fogHorizon || 0); }

    return {
        init: init,
        swapRenderer: swapRenderer,   // WEBGPU_PLAN W4: a rebuilt board renderer (device lost)
        getPostChain: getPostChain,   // RENDERER_PLAN R5: { lib: 'pmndrs' | 'three', passes, effectsA, ao, n8ao } (the F3 lens)
        render: render,
        renderScene: renderScene,
        renderDirect: renderDirect,
        styleDraw: styleDraw,   // THE STYLE ON A STAGE: the Entropy Style on a renderer of its own (the party builder / creator stage)
        renderPanes: renderPanes,
        paneDebug: function () { return { rt: (_ng && _ng.sp) ? _ng.sp.renderTarget : null, atlas: _atlas ? _atlas.rt : null }; },   // (a probe reads the scene pass's own picture)
        paneStats: function () { return { frames: _paneStat.frames, panes: _paneStat.panes, draws: _paneStat.draws, inPass: !!(_ng && _ng.spPanes && !_ng.spPanesBad) }; },   // THE PANES IN THE FRAME'S OWN PASS
        warmTarget: warmTarget,   // WEBGPU_PLAN W3: the target the room warm-up compiles into (the node chain's scene pass), else null
        isHdrBloom: isHdrBloom,
        resize: resize,
        setBloom: setBloom,
        setBloomEnabled: setBloomEnabled,
        isBloomEnabled: isBloomEnabled,
        setBloomStrength: setBloomStrength,
        getBloomStrength: getBloomStrength,
        getBloomMaxStrength: getBloomMaxStrength,
        setExposureScale: setExposureScale,
        getExposureScale: getExposureScale,
        getExposureRange: getExposureRange,
        setExposure: setExposure,
        setFXAA: setFXAA,
        isFXAAEnabled: isFXAAEnabled,
        setAA: setAA, getAA: getAA,
        setPixelRatio: setPixelRatio,
        setRenderScale: setRenderScale,
        setStyle: setStyle,
        setStyleParam: setStyleParam,
        setStyleLayer: setStyleLayer,
        setMoodAmount: setMoodAmount, getMoodAmount: getMoodAmount, setMood: setMood, moodFogOk: moodFogOk, fightLights: fightLights,   // THE ZONE MOODS
        getStyle: getStyle,
        getRenderScale: getRenderScale,
        maskScanStats: _pixScanStats, maskScanCheck: _pixScanCheck,   // THE MASK READS ARRIVALS: whole reads, arrivals read, the slow sweep (the perf lens)
        syncLighting: syncLighting,
        setShadowFrame: setShadowFrame,
        isLightingEasing: isLightingEasing,
        setShadowQuality: setShadowQuality,
        getShadowQuality: getShadowQuality,
        getSunAzimuth: getSunAzimuth,
        setFilmicTone: setFilmicTone,
        isFilmicTone: isFilmicTone,
        setNightMood: setNightMood,
        getNightMood: getNightMood,
        bloomPulse: bloomPulse,
        impactRipple: impactRipple,
        dramaDim: dramaDim,
        dramaClear: dramaClear,
        getDramaDim: getDramaDim,
        spellGrade: spellGrade,
        spellGradeFocus: spellGradeFocus,
        spellGradeKick: spellGradeKick,
        spellGradeClear: spellGradeClear,
        isSpellGradeActive: isSpellGradeActive,
        screenGrade: screenGrade,
        screenGradeClear: screenGradeClear,
        screenGradeFreeze: screenGradeFreeze,
        canScreenGrade: canScreenGrade,
        bloomSwell: bloomSwell,
        rayBeat: rayBeat,
        setImpactFx: setImpactFx,
        getImpactFx: getImpactFx,
        getImpactFxMax: getImpactFxMax,
        setDofStrength: setDofStrength,
        getDofStrength: getDofStrength,
        rebuildWardLights: rebuildWardLights,
        rebuildUnitLights: rebuildUnitLights,
        rebuildLavaLights: rebuildLavaLights,
        rebuildStreetLampLights: rebuildStreetLampLights,
        setCinematicFilter: setCinematicFilter,
        isCinematicFilterEnabled: isCinematicFilterEnabled,
        setVignetteEnabled: setVignetteEnabled,
        isVignetteEnabled: isVignetteEnabled,
        setCinematicParam: setCinematicParam,
        getCinematicParam: getCinematicParam,
        getCinematicState: getCinematicState,
        setRetroFilter: setRetroFilter,
        isRetroFilterEnabled: isRetroFilterEnabled,
        setRetroPreset: setRetroPreset,
        getRetroPreset: getRetroPreset,
        getRetroPresets: getRetroPresets,
        setRetroParam: setRetroParam,
        getRetroParam: getRetroParam,
        setRetroPixelScope: setRetroPixelScope,
        getRetroPixelScope: getRetroPixelScope,
        getRetroState: getRetroState,
        setRetroFog: setRetroFog,
        isRetroFogEnabled: isRetroFogEnabled,
        setRetroFogDensity: setRetroFogDensity,
        getRetroFogDensity: getRetroFogDensity,
        setRetroFogHorizon: setRetroFogHorizon,
        getRetroFogHorizon: getRetroFogHorizon,
        setRetroFogFade: setRetroFogFade, getRetroFogFade: getRetroFogFade,   // THE FOG FADE (2026-11-01)
        getRetroFogScale: getRetroFogScale, getRetroFogLift: getRetroFogLift,   // THE ROOM SETTINGS (2026-10-20)
        setSceneLook: setSceneLook,
        getAutoExposure: getAutoExposure, setAutoExposure: setAutoExposure,   // THE POST PASS 7.4
        setSsaoScale: setSsaoScale, getSsao: getSsao, setMotion: setMotion, getMotion: getMotion, polishApply: polishApply,   // THE THIRD PASS (3.4 · 6.4 · the settings)
        getSceneLookOwned: getSceneLookOwned,
        setExposureContext: setExposureContext,
        setFieldLight: setFieldLight, getFieldLight: getFieldLight, setWhiteDay: setWhiteDay, getWhiteDay: getWhiteDay,   // THE SEAMLESS FIELD: the room's rig over the battle's
        getExposureContext: getExposureContext,
        getSceneLook: getSceneLook,
        getGradeNow: function () { try { var u = _cinematicPass && _cinematicPass.material.uniforms; return u ? { gain: u.uGain.value, night: u.uNightGrade.value, on: !!_cinematicPass.enabled, exposure: _renderer ? _renderer.toneMappingExposure : null } : null; } catch (e) { return null; } },   // a probe: the frame pass's gain + night grade as last drawn (the walk beside the fight)
        getPlayerFogHex: _playerFogHex,
        getWornRetroState: getWornRetroState,
        getWornCinematicState: getWornCinematicState,
        isReady: isReady,
        dispose: dispose
    };
})();

window.ThreePost = ThreePost;
