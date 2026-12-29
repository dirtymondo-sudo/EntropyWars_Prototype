        function randInt(n) {
            return Math.floor(Math.random() * n);
        }

        /* ── Seeded engine RNG (mulberry32) ──────────────────────────────
           Extraction stage 5 (see NEXT_SESSION.md): every ENGINE-affecting
           roll (damage variance, crit/dodge/counter, status apply/resist,
           AI tie-breaks, weather/sky events, turn-order shuffles, warp/loot
           picks) goes through engineRng()/engineRandInt() so a battle is
           reproducible from state.rngSeed. Cosmetic rolls (VFX jitter, sfx
           pitch, particles, menu shuffles) MUST stay on Math.random/randInt
           so presentation doesn't pollute the deterministic stream.
           The whole PRNG state is ONE uint32 (state.rngState), so it rides
           state-sync to online guests and into replays automatically —
           keep both fields OFF _serializeState's skip list (online.js).
           _ewRngNext is pure + self-contained: rng.test.js extracts it by
           source text (extractConst-style) — keep it dependency-free. */
        function _ewRngNext(s) {
            s = (s + 0x6D2B79F5) | 0;
            let t = s;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return { s: s, v: ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
        }

        function seedEngineRng(seed) {
            state.rngSeed = seed >>> 0;
            state.rngState = state.rngSeed;
            console.log('[RNG] engine seeded:', state.rngSeed);
        }

        function engineRng() {
            /* Unseeded (setup screens, pre-upgrade replays/snapshots):
               self-seed once rather than throw — determinism only matters
               within a battle, and battles seed at startMatch. */
            if (typeof state.rngState !== 'number' || !isFinite(state.rngState)) {
                state.rngSeed = (Math.random() * 0x100000000) >>> 0;
                state.rngState = state.rngSeed;
            }
            const r = _ewRngNext(state.rngState);
            state.rngState = r.s;
            return r.v;
        }

        function engineRandInt(n) {
            return Math.floor(engineRng() * n);
        }

        /* Real status effects: gates the end-of-round onRoundEnd dispatcher and
           the nameplate status badges. 'regen' was defined with a heal tick but
           missing here, so it never actually ticked (dead code bug — fixed);
           'charm' is hard CC (blockMove) and belongs on the nameplate.
           2026-08-10 status pass: 'lasered' dropped (the on-screen laser beam
           IS the indicator — and the status was never even applied); 'root'
           and 'contract' added — real conditions that were missing their
           nameplate badge. Pure stat changes (Discord, Overclock, Pixie Dust,
           Jack of All, Empowered/Weakened) never belong in this set — they
           read through the stat-change chips. */
        const _STATUS_EFFECT_IDS = new Set(['burn','poison','silence','stun','root','stagger','marked','jammed','drowning','protect','regen','charm','contract',
            // 2026-07-17 spell/status pass: taunt (Provoke), minimize (Shrink
            // Ray), statLock (Fermata), hexed (Hex of Toil).
            'taunt','minimize','statLock','hexed',
            // CHAMP REWORK Phase 3 (2026-09-07): bleed (Serrated DoT), goo
            // (the ooze's contact debuff), wolfForm (the werewolf's night).
            'bleed','goo','wolfForm',
            // CHAMP REWORK Phase 4 (2026-09-07): the §5.1 batch — DoTs
            // (haunted, corroded), regen buffs (stoneform, blessed), the
            // control / link / marker rows and the stance carriers.
            'haunted','corroded','radioactive','grievous','feared','possessed','infected','stoneform',
            'soulBound','voodoo','shadowRealm','tethered','incendiary','sparkling',
            'levitating','blessed','monster','extendedClips','carForm','mechaForm',
            // 2026-07-23 yeti rework: frozen (hard CC with thaw-outs), blind
            // (attack accuracy loss from blizzards).
            'frozen','blind',
            // 2026-11-12 astral projection build 1: sleep (hard CC, damage wakes it), projecting (the spirit of a sleeping body)
            'sleep','projecting',
            // 2026-10-06: Guard's one-round recovery buff.
            'guardRegen',
            // 2026-10-09: Broken (every passive switched off while it lasts).
            'broken',
            // 2026-11-23 THE BUTTERFLY GIRL: flutter (the growing twister on an enemy; its stack is unit._flutter)
            'flutter']);

        const GAME_MODES = {
            normal: {
                id: 'normal',
                label: 'Small',
                desc: '4×4 board, 2v2',
                boardSize: 4,
                boardWidth: 4,
                boardHeight: 4,
                teamSize: 2,
                winHourglasses: 1,
                hiddenItemSpawns: 1,
                blitzMode: true,
                hasTowers: false,
                terrainPatches: {
                    water: [0, 0, 0],
                    desert: [0, 0, 0],
                    mountain: [0, 0, 0]
                },
                spawns: {
                    1: [{x:0,y:1},{x:0,y:2}],
                    2: [{x:3,y:1},{x:3,y:2}]
                },
                defaultBuilds: {
                    1: ['Vessel', 'Vessel'],
                    2: ['Vessel', 'Vessel']
                }
            },
            medium: {
                id: 'medium',
                label: 'Medium',
                desc: '8×8 board, 4v4',
                boardSize: 8,
                boardWidth: 8,
                boardHeight: 8,
                teamSize: 4,
                winHourglasses: 2,
                hiddenItemSpawns: 3,
                blitzMode: true,
                hasTowers: true,
                terrainPatches: {
                    water: [1, 2, 3],
                    desert: [1, 1, 2],
                    mountain: [1, 1, 2]
                },
                spawns: {
                    1: [{x:0,y:2},{x:0,y:3},{x:0,y:4},{x:0,y:5}],
                    2: [{x:7,y:2},{x:7,y:3},{x:7,y:4},{x:7,y:5}]
                },
                defaultBuilds: {
                    1: ['Vessel', 'Vessel', 'Vessel', 'Vessel'],
                    2: ['Vessel', 'Vessel', 'Vessel', 'Vessel']
                }
            },
            large: {
                id: 'large',
                label: 'Large',
                desc: '12×12 board, 6v6',
                boardSize: 12,
                boardWidth: 12,
                boardHeight: 12,
                teamSize: 6,
                winHourglasses: 3,
                hiddenItemSpawns: 8,
                blitzMode: true,
                hasTowers: true,
                terrainPatches: {
                    water: [2, 3, 5],
                    desert: [2, 2, 4],
                    mountain: [2, 2, 4]
                },
                spawns: {
                    1: [{x:0,y:4},{x:1,y:4},{x:0,y:5},{x:0,y:6},{x:1,y:6},{x:0,y:7}],
                    2: [{x:11,y:4},{x:10,y:4},{x:11,y:5},{x:11,y:6},{x:10,y:6},{x:11,y:7}]
                },
                defaultBuilds: {
                    1: ['Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel'],
                    2: ['Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel']
                }
            },
            xlarge: {
                id: 'xlarge',
                label: 'Extra Large',
                desc: '18×20 board, 8v8',
                boardSize: 18,
                boardWidth: 18,
                boardHeight: 20,
                teamSize: 8,
                winHourglasses: 4,
                hiddenItemSpawns: 14,
                blitzMode: true,
                hasTowers: true,
                terrainPatches: {
                    water: [3, 4, 7],
                    desert: [3, 3, 6],
                    mountain: [3, 3, 6]
                },
                spawns: {
                    1: [{x:0,y:7},{x:1,y:7},{x:0,y:8},{x:1,y:8},{x:0,y:11},{x:1,y:11},{x:0,y:12},{x:1,y:12}],
                    2: [{x:17,y:7},{x:16,y:7},{x:17,y:8},{x:16,y:8},{x:17,y:11},{x:16,y:11},{x:17,y:12},{x:16,y:12}]
                },
                defaultBuilds: {
                    1: ['Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel'],
                    2: ['Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel', 'Vessel']
                }
            },
            huge: {
                id: 'huge',
                label: 'Huge',
                desc: '36×30 elliptical disc, 10v10',
                boardSize: 36,
                boardWidth: 36,
                boardHeight: 30,
                teamSize: 10,
                winHourglasses: 5,
                hiddenItemSpawns: 20,
                blitzMode: true,
                hasTowers: true,
                isElliptical: true,
                terrainPatches: {
                    water: [4, 6, 10],
                    desert: [4, 5, 8],
                    mountain: [4, 5, 8]
                },
                spawns: {
                    1: [{x:2,y:11},{x:1,y:12},{x:2,y:12},{x:1,y:13},{x:2,y:13},{x:1,y:14},{x:2,y:14},{x:1,y:15},{x:2,y:15},{x:1,y:16}],
                    2: [{x:33,y:11},{x:34,y:12},{x:33,y:12},{x:34,y:13},{x:33,y:13},{x:34,y:14},{x:33,y:14},{x:34,y:15},{x:33,y:15},{x:34,y:16}]
                },
                defaultBuilds: {
                    1: ['Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel'],
                    2: ['Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel','Vessel']
                }
            },
            prebuilt_custommap: {
                id: 'prebuilt_custommap', label: 'Custom Map', desc: '20×20 prebuilt, 6v6 — elevated urban park: a paved plaza, scattered buildings, trees & a water-lined road',
                boardSize: 20, boardWidth: 20, boardHeight: 20, teamSize: 6,
                winHourglasses: 3, hiddenItemSpawns: 8, blitzMode: true,
                hasTowers: false, isPrebuilt: true,
                terrainPatches: { water: [0,0,0], desert: [0,0,0], mountain: [0,0,0] },
                spawns: { 1: [{x:7,y:19},{x:8,y:19},{x:9,y:19},{x:10,y:19},{x:11,y:19},{x:12,y:19}], 2: [{x:7,y:0},{x:8,y:0},{x:9,y:0},{x:10,y:0},{x:11,y:0},{x:12,y:0}] },
                defaultBuilds: { 1: ["Vessel","Vessel","Vessel","Vessel","Vessel","Vessel"], 2: ["Vessel","Vessel","Vessel","Vessel","Vessel","Vessel"] }
            },
        };

        /* ── 2026-07 map overhaul ─────────────────────────────────────────────
           Every launch map's GAME_MODES entry is GENERATED from the MapForge
           roster (data.js: EW_MAP_META + PREBUILT_MAPS) so sizes and spawns
           can never drift from the authored geometry. Custom Map keeps its
           hand-written entry above. */
        (function _generatePrebuiltGameModes() {
            if (typeof EW_MAP_META === 'undefined' || typeof PREBUILT_MAPS === 'undefined') return;
            EW_MAP_META.forEach(meta => {
                const pb = PREBUILT_MAPS[meta.id];
                if (!pb || !pb.spawns) return;
                const builds = [];
                for (let i = 0; i < meta.teamSize; i++) builds.push(UNIT_CLASS);   // THE JOBS REMOVAL (the user 2026-09-27): one neutral class
                const area = meta.w * meta.h;
                GAME_MODES[meta.id] = {
                    id: meta.id, label: meta.label, desc: meta.desc,
                    boardSize: Math.max(meta.w, meta.h), boardWidth: meta.w, boardHeight: meta.h,
                    teamSize: meta.teamSize,
                    winHourglasses: meta.teamSize >= 8 ? 4 : (area <= 144 ? 2 : 3),
                    hiddenItemSpawns: area >= 529 ? 12 : (area >= 256 ? 8 : (area >= 144 ? 6 : 4)),
                    blitzMode: true, hasTowers: false, isPrebuilt: true,
                    isDelta: !!meta.isDelta, tier: meta.tier || 3, biomes: (meta.biomes || []).slice(),
                    terrainPatches: { water: [0, 0, 0], desert: [0, 0, 0], mountain: [0, 0, 0] },
                    spawns: { 1: pb.spawns[1].map(p => ({ x: p.x, y: p.y })), 2: pb.spawns[2].map(p => ({ x: p.x, y: p.y })) },
                    defaultBuilds: { 1: builds.slice(), 2: builds.slice() },
                };
            });
        })();

        const MULTIPLAYER_MODES = {
            arena: {
                id: 'arena',
                label: 'Arena',
                icon: '🏰',
                desc: 'Win by Wipeout, destroying the Enemy Cube, or finding all 5 Hidden Keys. Composite score determines the winner after 20 rounds.',
                /* 2026-09-07 Arena rules pass: matches end ONLY on a real win
                   condition. The round cap is a "never literally forever"
                   backstop (AI training / balance runs want every objective to
                   stay live, comebacks included) — a tighter limit comes back
                   later. Keys are a FIXED POOL: keySpawnCount are scattered at
                   match start (no round-10 restock), keysToWin secures the
                   THRESHOLD STABILIZED win. Read through battle.js
                   getArenaKeyRules(); every mode without these two fields keeps
                   the legacy "carry every Key on the board" rule.
                   2026-10-06 (mondo): 5 hidden Keys, ALL 5 to win; a 20-round
                   limit where the Arena score decides (battle.js
                   _resolveArenaTimerExpiry); bounty kills score double. */
                roundLimit: 20,
                keySpawnCount: 5,
                keysToWin: 5,
                timeLimitSec: 0,
                hasTowers: true,
                hasNexus: true,
                hasHourglasses: true,
                hasFlags: false,
                respawns: true,
                winConditions: ['tower_destroyed', 'hourglasses_collected', 'wipeout'],
                tiebreaker: null,
                scoringType: null,
                suddenDeath: true,
                compatibleMaps: [],   // generated below from the MapForge roster
            },
            tdm: {
                id: 'tdm',
                label: 'Team Deathmatch',
                icon: '💀',
                desc: 'Most kills in 12 rounds wins. Wipeout also wins instantly. Sudden Death if tied.',
                roundLimit: 12,
                timeLimitSec: 0,
                hasTowers: false,
                hasNexus: false,
                hasHourglasses: false,
                hasFlags: false,
                respawns: true,
                winConditions: ['most_kills', 'wipeout'],
                tiebreaker: 'sudden_death_kill',
                scoringType: 'kills',
                suddenDeath: true,
                compatibleMaps: [],   // generated below from the MapForge roster
            },
            /* SIMULTANEOUS turns (WeGo) — chess meets Pokémon. Each "turn" BOTH
               sides secretly commit one order (ANY living unit + up to 3 AP of
               moves/actions — the same unit may be ordered again next turn),
               then the two orders resolve together: higher priority first
               (Guard/defensive), then higher SPD, initiative token breaks ties.
               A round is teamSize turns, then the normal end-of-round sequence
               runs. Displaced/killed targets are re-acquired within the
               action's range from the unit's REAL position — or the action
               whiffs. Press-turn refunds are disabled; every WEAK/CRIT vents
               straight into the Entropy Gauge instead. isSimul drives
               battle.js's SimulEngine; everything gates on _isSimulMode() so
               the sequential blitz game stays 100% intact. */
            simul: {
                id: 'simul',
                label: 'Simul',
                icon: '♟️',
                desc: 'SIMULTANEOUS turns — both sides secretly order one unit (any unit, 3 AP), then the orders play out together: priority first, then speed. Displaced targets are re-acquired or the action whiffs. Most kills in 12 rounds wins.',
                roundLimit: 12,
                timeLimitSec: 0,
                hasTowers: false,
                hasNexus: false,
                hasHourglasses: false,
                hasFlags: false,
                respawns: true,
                winConditions: ['most_kills', 'wipeout'],
                tiebreaker: 'sudden_death_kill',
                scoringType: 'kills',
                suddenDeath: true,
                isSimul: true,
                compatibleMaps: [],   // generated below from the MapForge roster
            },
            /* CLASSIC JRPG battle — no tactical movement. Both parties stand on
               fixed formation rows facing each other across the battlefield
               (FF / SMT / Pokémon style). A unit's turn is: attack, cast a
               spell, use an item, Guard, or pass — never move. Range and
               line-of-sight are waived (any combatant can reach any other),
               displacement effects deal their damage but never shove anyone
               off their formation tile, and the camera holds a locked
               cinematic side view. isClash gates every branch via
               _isClashMode() so the tactical game stays untouched. */
            clash: {
                id: 'clash',
                label: 'Clash',
                icon: '🎴',
                desc: 'Classic JRPG battle — 4v4, no movement. Two parties face off across the field: attack, cast, use an item, or Guard, then the next unit steps up. Wipe out the enemy party to win.',
                roundLimit: 0,
                timeLimitSec: 0,
                hasTowers: false,
                hasNexus: false,
                hasHourglasses: false,
                hasFlags: false,
                respawns: false,
                winConditions: ['wipeout'],
                tiebreaker: null,
                scoringType: 'kills',
                suddenDeath: false,
                isClash: true,
                compatibleMaps: [],   // pinned to the Clash stage below
            },
            gauntlet: {
                id: 'gauntlet',
                label: 'Gauntlet',
                icon: '⚔️',
                desc: 'Pokémon-style squad battle. Bring a roster of 8, deploy 4 at a time. No respawns, no round limit. Switch a reserve in for 2 AP. Last team standing wins.',
                roundLimit: 0,
                timeLimitSec: 0,
                hasTowers: false,
                hasNexus: false,
                hasHourglasses: false,
                hasFlags: false,
                respawns: false,
                rosterSize: 8,
                deploySize: 4,
                switchApCost: 2,
                winConditions: ['wipeout'],
                tiebreaker: null,
                scoringType: 'kills',
                suddenDeath: false,
                compatibleMaps: [],   // generated below from the MapForge roster
            },
            dungeon: {
                id: 'dungeon',
                label: 'Mystery Dungeon',
                icon: '🗝️',
                desc: 'PvE dungeon crawl. Take a party of 4 into a 10-floor dungeon: find the stairs on every floor, survive to the bottom. No respawns during a run — the fallen return at the Guild Hub.',
                roundLimit: 0,
                timeLimitSec: 0,
                hasTowers: false,
                hasNexus: false,
                hasHourglasses: false,
                hasFlags: false,
                respawns: false,
                isDungeon: true,
                winConditions: ['md_run'],   // resolved by the MD runtime in battle.js, not checkWin's stock branches
                tiebreaker: null,
                scoringType: null,
                suddenDeath: false,
                compatibleMaps: [],   // never map-picked: the hub + generated floors load directly
            },
        };

        /* compatibleMaps are generated from the MapForge roster: every launch
           map and its Δ variants are playable in every mode (Δ = the 8×8
           mirror-balanced ranked cut, plus a 12×12 Arena crop). Gauntlet fields
           8-unit rosters, so it keeps the roomier full boards only. */
        (function _generateCompatibleMaps() {
            if (typeof EW_MAP_META === 'undefined') return;
            /* THE BIG SITE BOARDS ARE OUT (2026-11-11, mondo, asked about the 35 old 16×16 to 24×24 voxel site boards: "yes those should go too"):
               no mode offers them any more. A whole board that is its room's own cut (`arena`, the Fairy Forest 20×20) stays. The roster rows
               and GAME_MODES entries stand: the site ids are what the HQ and the arenas read. */
            const fulls = EW_MAP_META.filter(m => !m.isDelta && m.arena).map(m => m.id);
            const deltas = EW_MAP_META.filter(m => m.isDelta).map(m => m.id);
            const all = ['medium', 'large', 'xlarge'].concat(fulls, ['prebuilt_custommap'], deltas);
            Object.keys(MULTIPLAYER_MODES).forEach(k => { MULTIPLAYER_MODES[k].compatibleMaps = all.slice(); });
            MULTIPLAYER_MODES.tdm.compatibleMaps = ['normal'].concat(all);
            MULTIPLAYER_MODES.gauntlet.compatibleMaps = all.slice();   // Gauntlet played only the big site boards: it deploys 4, so it now takes the 12×12 maps like the other modes
            /* Clash always plays on its fixed JRPG stage — no map picking. THE CLASH TEMPLE (2026-10-20): the stage is the Temple room's
               cut; the old voxel Temple stays pickable beside it in VS CPU (online deals only the stage — online.js). */
            MULTIPLAYER_MODES.clash.compatibleMaps = ['clash_stage'];   // the old voxel Temple left the game 2026-11-11 (mondo: "get rid of all the voxel maps")
            /* Mystery Dungeon never appears in the PvP map picker — its hub and
               generated floors are loaded directly by the MD runtime. */
            MULTIPLAYER_MODES.dungeon.compatibleMaps = [];
        })();

        /* ── Clash stage board registration ──────────────────────────────────
           The Clash battlefield is a real prebuilt map (built in data.js) that
           must NOT be in EW_MAP_META (no Δ variants, no picker card), so its
           GAME_MODES entry is written here by hand — same as the Guild Hub. */
        GAME_MODES.clash_stage = {
            id: 'clash_stage', label: 'Temple',
            desc: '10×10 temple court on a mountain top — two formation columns of 4 facing each other across the flagstones',
            boardSize: 10, boardWidth: 10, boardHeight: 10, teamSize: 4,
            winHourglasses: 0, hiddenItemSpawns: 0,
            blitzMode: true, hasTowers: false, isPrebuilt: true,
            terrainPatches: { water: [0, 0, 0], desert: [0, 0, 0], mountain: [0, 0, 0] },
            spawns: {
                1: [{ x: 3, y: 6 }, { x: 3, y: 5 }, { x: 3, y: 4 }, { x: 3, y: 3 }],
                2: [{ x: 6, y: 6 }, { x: 6, y: 5 }, { x: 6, y: 4 }, { x: 6, y: 3 }],
            },
            defaultBuilds: {
                1: ['Vessel', 'Vessel', 'Vessel', 'Vessel'],
                2: ['Vessel', 'Vessel', 'Vessel', 'Vessel'],
            },
        };
        /* ── Mystery Dungeon board registrations ──────────────────────────────
           The Guild Hub is a real prebuilt map (built in data.js) that must NOT
           be in EW_MAP_META (no Δ variants, no picker card), so its GAME_MODES
           entry is written here by hand. 'md_floor' gets a placeholder that
           _mdRegisterFloor (data.js) overwrites with each generated floor. */
        (function _registerMdGameModes() {
            if (typeof PREBUILT_MAPS === 'undefined') return;
            const hub = PREBUILT_MAPS[typeof MD_HUB_ID !== 'undefined' ? MD_HUB_ID : 'md_hub'];
            if (hub && hub.spawns) {
                GAME_MODES.md_hub = {
                    id: 'md_hub', label: 'Guild Hub', desc: '8×8 hub — the roster hangs out here between dungeon runs',
                    boardSize: 8, boardWidth: hub.w, boardHeight: hub.h, teamSize: 1,
                    winHourglasses: 0, hiddenItemSpawns: 0,
                    blitzMode: true, hasTowers: false, isPrebuilt: true,
                    terrainPatches: { water: [0, 0, 0], desert: [0, 0, 0], mountain: [0, 0, 0] },
                    spawns: { 1: hub.spawns[1].map(p => ({ x: p.x, y: p.y })), 2: hub.spawns[2].map(p => ({ x: p.x, y: p.y })) },
                    defaultBuilds: { 1: ['Vessel'], 2: ['Vessel'] },
                };
            }
        })();

        function _isDungeonMode() {
            return typeof activeMultiplayerMode !== 'undefined' && activeMultiplayerMode === 'dungeon';
        }
        window._isDungeonMode = _isDungeonMode;

        /* Clash (classic JRPG battle): no movement, formation rows, waived
           range/LoS, locked cinematic camera. Every engine/UI branch that
           adapts the game to the classic JRPG flow gates on THIS helper so
           the tactical game stays 100% intact. */
        function _isClashMode() {
            return typeof activeMultiplayerMode !== 'undefined'
                && !!(MULTIPLAYER_MODES[activeMultiplayerMode] && MULTIPLAYER_MODES[activeMultiplayerMode].isClash);
        }
        window._isClashMode = _isClashMode;

        /* Clash: spells whose whole point is moving somebody across the board
           don't exist in a formation battle. Kits are stripped of these at
           unit build time (createUnit) and doSpell hard-rejects them, so the
           UI, the AI and the online mirror can never disagree. Damaging
           spells that merely CARRY a push/pull side-effect stay legal — their
           displacement is separately no-op'd in the engine. */
        const _CLASH_BANNED_SPELL_KINDS = {
            teleport: 1, dash: 1, warpRune: 1, swap: 1, rallyPull: 1,
            escape: 1, skyDrop: 1, skyThrow: 1, leapStrike: 1, placeTrap: 1,
        };
        const _CLASH_BANNED_SPELL_IDS = { grapple: 1, raceGrapple: 1 };
        function _clashSpellAllowed(spell) {
            if (!spell) return false;
            if (_CLASH_BANNED_SPELL_KINDS[spell.kind]) return false;
            if (_CLASH_BANNED_SPELL_IDS[spell.id]) return false;
            return true;
        }
        window._clashSpellAllowed = _clashSpellAllowed;

        /* Simul mode (simultaneous WeGo turns): battle.js's SimulEngine owns
           the plan→resolve loop, the blitz driver early-returns, and the
           single-active-unit invariant (_blitzActiveUnitId) is suspended
           during planning. Everything simultaneous gates on THIS flag so the
           sequential blitz game stays 100% intact. ONLINE
           matches fall back to the standard turn-based scheme — the planning/
           resolution loop has no netcode yet. VS CPU only for now. */
        function _isSimulMode() {
            if (typeof activeMultiplayerMode === 'undefined') return false;
            const m = MULTIPLAYER_MODES[activeMultiplayerMode];
            if (!m || !m.isSimul) return false;
            try {
                const c = state.controllers || {};
                for (const k in c) { if (c[k] === 'remote') return false; }
            } catch (e) {}
            return true;
        }
        window._isSimulMode = _isSimulMode;

        /* Mystery Dungeon persistent progress (independent of the campaign and
           account wallets — mirrors how the challenge saves keep to themselves). */
        const MD_SAVE_KEY = 'ew-md-save-v1';
        /* Mystery Dungeon keeps its OWN character roster, separate from the
           account unlocks: you start ALONE with one delver; clearing the
           dungeon recruits new allies who then hang out at the Guild Hub. */
        const MD_STARTER_RACES = ['door agent'];   // HOMOSAPIEN OUT (2026-10-23): the delver starts as the DOOR Agent
        function loadMdSave() {
            let s = null;
            try {
                const raw = localStorage.getItem(MD_SAVE_KEY);
                s = raw ? JSON.parse(raw) : null;
            } catch (e) { s = null; }
            const out = Object.assign({ bestFloor: 0, clears: 0, runs: 0, goldEarned: 0 }, s || {});
            if (!Array.isArray(out.unlockedRaces) || !out.unlockedRaces.length) {
                out.unlockedRaces = MD_STARTER_RACES.slice();
            }
            return out;
        }
        function saveMdSave(s) {
            try { localStorage.setItem(MD_SAVE_KEY, JSON.stringify(s || {})); } catch (e) {}
        }
        window.loadMdSave = loadMdSave;
        window.saveMdSave = saveMdSave;

        let activeMultiplayerMode = 'arena';

        function getActiveMultiplayerMode() {
            return MULTIPLAYER_MODES[activeMultiplayerMode] || MULTIPLAYER_MODES.arena;
        }

        let activeGameMode = 'medium';

        let _blitzTurnOrder = [];
        let _blitzTurnIndex = 0;

        /* ═══ THE ONE SIDE QUESTION (NPC encounters step S, 2026-11-18; docs/plans/npc-encounters/PLAN.md row S) ═══
           A battle has SIDES: the number on `unit.player` (1 and 2 are the two seats; 0 = a seatless boss; 3+ = a side
           that is neither seat, e.g. a group of onlookers that joins a story fight, step 8). Every FRIEND-OR-FOE question
           in battle.js, ai.js, map.js and hud.js asks these two functions; nothing compares `.player` to `.player` to
           decide who is hostile any more. MEMBERSHIP questions (whose unit is it, whose turn, whose seat, which units go
           on my result screen) still read `.player` directly: those are not friend-or-foe.
           `state.sideTies` (null in every match today) is where step 8 writes which sides stand together:
           { '1|3': 'ally' } (the lower side first). Nothing else changes a side's friends. With no ties the two functions
           are exactly `a === b` / `a !== b`, so PvP and every two-side fight play as before (RULE #2). The ties ride
           state-sync like any rule field. */
        function sideTie(a, b) {
            const t = state.sideTies;
            if (!t || a == null || b == null || a === b) return null;
            return t[a < b ? a + '|' + b : b + '|' + a] || null;
        }
        /* do sides a and b fight on the same side? (a side is always its own friend) */
        function sidesAllied(a, b) {
            return a === b || (!!state.sideTies && sideTie(a, b) === 'ally');
        }
        /* are sides a and b hostile to each other? */
        function sidesHostile(a, b) {
            return a !== b && !(state.sideTies && sideTie(a, b) === 'ally');
        }
        /* every side that has a unit in the fight (dead ones too), lowest first; 1 and 2 are always in it */
        function battleSides() {
            const out = [1, 2];
            for (const u of state.units || []) {
                if (!u) continue;
                for (const p of [u.player, u._origPlayer]) if (p != null && out.indexOf(p) < 0) out.push(p);   // a possessed body's home side too
            }
            return out.sort((a, b) => a - b);
        }
        window.sidesAllied = sidesAllied; window.sidesHostile = sidesHostile; window.battleSides = battleSides;

        function buildBlitzTurnOrder() {
            // Hub-world roster NPCs (Mystery Dungeon) are scenery: never in the turn order.
            const alive = state.units.filter(u => !u.dead && !u._mdNpc);

            /* CHAMP REWORK Phase 3 (2026-09-07): initiative reads the LIVE
               SPD — base + stages (getEffectiveSpd, battle.js) — so the
               werewolf's night stance (+3 SPD stages) and any Slow/Haste
               stage actually reorder the round they are worn. Stages are
               ruler-clamped, so nothing exceeds the S band. Falls back to
               the stored stat when the getter isn't loaded (tests). */
            const _liveSpd = (typeof getEffectiveSpd === 'function')
                ? (u => { try { return getEffectiveSpd(u); } catch (e) { return u.spd || 0; } })
                : (u => u.spd || 0);
            const tiers = {};
            for (const u of alive) {
                const spd = _liveSpd(u);
                if (!tiers[spd]) tiers[spd] = [];
                tiers[spd].push(u);
            }
            /* 🤠 Quickdraw (cowboy passive, plan §5.2): wins every speed tie —
               inside a tier the quickdraw units go before everyone else. */
            const _quick = (typeof unitPassiveValue === 'function')
                ? (u => unitPassiveValue(u, 'speedTiePriority') === true) : (() => false);

            // Trick Room: while active, reverse the speed ordering so the slowest units act first.
            // Own the reversal at round start, BEFORE consuming its duration.
            // Simul reads this same snapshot for every reveal in the round;
            // a mid-round cast affects future rounds, never sealed orders.
            // Rebuilding an existing round cannot consume another duration.
            if (state._trickRoomOrderRound !== state.round) {
                state._trickRoomOrderRound = state.round;
                state._trickRoomOrderReversed = (state._trickRoomRounds || 0) > 0;
                if (state._trickRoomRounds > 0) state._trickRoomRounds--;
            }
            const trickRoomActive = state._trickRoomOrderReversed === true;
            const sortedSpeeds = Object.keys(tiers).map(Number).sort((a, b) => trickRoomActive ? (a - b) : (b - a));

            _blitzTurnOrder = [];
            for (const spd of sortedSpeeds) {
                const tierUnits = tiers[spd];
                // Quickdraw units head the tier, then the rest — both halves
                // keep the P1/P2 alternation and the per-side shuffle.
                for (const bucket of [tierUnits.filter(_quick), tierUnits.filter(u => !_quick(u))]) {
                    if (!bucket.length) continue;
                    /* THE HOME SIDE (2026-11-07): a possessed body rests on its home seat but still takes its turn in its
                       controller's half of the alternation, as it always has — sort by the seat that steers it. */
                    const _seat = (typeof getControllingPlayer === 'function') ? (u => getControllingPlayer(u)) : (u => u.player);
                    const p0 = bucket.filter(u => _seat(u) === 0);
                    const p1 = bucket.filter(u => _seat(u) === 1);
                    const p2 = bucket.filter(u => _seat(u) === 2);

                    /* THE ONE SIDE QUESTION (step S): a side that is neither seat (3, 4, ...) is not dropped from the order any
                       more. Its units join the same alternation after the two seats, one per side per pass, in side order,
                       each side shuffled like the seats. With no such side the order is built exactly as before. */
                    const pX = [];
                    for (const u of bucket) {
                        const s = _seat(u);
                        if (s == null || s === 0 || s === 1 || s === 2) continue;
                        let grp = pX.find(g => g.side === s);
                        if (!grp) { grp = { side: s, units: [] }; pX.push(grp); }
                        grp.units.push(u);
                    }
                    pX.sort((a, b) => a.side - b.side);

                    for (let i = p1.length - 1; i > 0; i--) { const j = engineRandInt(i + 1); [p1[i], p1[j]] = [p1[j], p1[i]]; }
                    for (let i = p2.length - 1; i > 0; i--) { const j = engineRandInt(i + 1); [p2[i], p2[j]] = [p2[j], p2[i]]; }
                    for (const g of pX) for (let i = g.units.length - 1; i > 0; i--) { const j = engineRandInt(i + 1); [g.units[i], g.units[j]] = [g.units[j], g.units[i]]; }

                    /* THE COIN FLIP LEADS (2026-10-21 PvP audit #4): state.startingPlayer (startMatch's flip) takes the
                       tie on round 1 and every odd round, the other side on the even ones — it used to be P1 always,
                       so online the host won every round-1 speed tie. */
                    const _lead = state.startingPlayer === 2 ? 2 : 1;
                    let first = ((state.round % 2 === 1) === (_lead === 1)) ? p1 : p2;
                    let second = (first === p1) ? p2 : p1;
                    let fi = 0, si = 0, xi = 0;
                    const xMax = pX.reduce((m, g) => Math.max(m, g.units.length), 0);
                    while (fi < first.length || si < second.length || xi < xMax) {
                        if (fi < first.length) _blitzTurnOrder.push(first[fi++]);
                        if (si < second.length) _blitzTurnOrder.push(second[si++]);
                        if (xi < xMax) { for (const g of pX) if (xi < g.units.length) _blitzTurnOrder.push(g.units[xi]); xi++; }
                    }

                    for (const boss of p0) _blitzTurnOrder.push(boss);
                }
            }
            _blitzTurnIndex = 0;

            state._blitzTurnOrderIds = _blitzTurnOrder.map(u => u.id);
            /* THE TUTORIAL (ui.js): a lesson dictates who acts first */
            if (typeof window !== 'undefined' && window._tutActive && typeof window._tutTurnOrder === 'function') {
                try {
                    const _tutIds = window._tutTurnOrder();
                    if (Array.isArray(_tutIds) && _tutIds.length) { state._blitzTurnOrderIds = _tutIds; rebuildBlitzTurnOrderFromIds(); }
                } catch (e) { console.warn('[Tutorial] turn order', e); }
            }
            /* THE ENCOUNTER — THE FIRST STRIKE (2026-09-22): the officer who SWUNG opens round 1 (a JRPG's
               pre-emptive strike — the user: "it makes me select my unit first before I can make an action";
               the fastest unit, a party member or the native, used to take the first activation while the
               arrival framed the officer). battle.js _afterVSSplash sets window._ewEncounterFirstId to the
               walker's unit before beginBlitzRound; consumed here, round 1 only; the rest of the order is the
               SPD order as built. Never online (an encounter is VS-CPU). */
            if (typeof window !== 'undefined' && window._ewEncounterFirstId && state.round === 1) {
                const _fid = window._ewEncounterFirstId; window._ewEncounterFirstId = null;
                const _ids = state._blitzTurnOrderIds.slice(), _fi = _ids.indexOf(_fid);
                if (_fi > 0) { _ids.splice(_fi, 1); _ids.unshift(_fid); state._blitzTurnOrderIds = _ids; rebuildBlitzTurnOrderFromIds(); }
            }
        }

        function rebuildBlitzTurnOrderFromIds() {
            if (!state._blitzTurnOrderIds || !state._blitzTurnOrderIds.length) return;
            const idList = state._blitzTurnOrderIds;
            const lookup = {};
            for (const u of state.units) lookup[u.id] = u;
            _blitzTurnOrder = [];
            for (const id of idList) {
                const u = lookup[id];
                if (u) _blitzTurnOrder.push(u);
            }
        }
        window._rebuildBlitzTurnOrderFromIds = rebuildBlitzTurnOrderFromIds;

        function getNextBlitzUnit() {
            for (let i = 0; i < _blitzTurnOrder.length; i++) {
                const u = _blitzTurnOrder[i];
                if (u.dead || u._dying) continue;
                if (unitFinished(u)) continue;
                if (u._skippedTurn) continue;
                if (u._gaveUp) continue;   // 🏳 THE LOSING NPC (battle.js, step 6b): a unit that gave up acts no more
                // ⏳ THE FULL ROUND (battle.js): a held debuff that already covered this unit's turns comes off before it acts
                if (typeof _statusHoldsBeforeTurn === 'function') _statusHoldsBeforeTurn(u);
                // 🧊/⚡ Hard CC skips the whole activation — frozen units stay
                // iced out of the rotation until thawed, and a stunned unit
                // (2026-08-10: stun is blockMove + blockAction now, the real
                // "lose a turn" — Rooted is the move-only lockdown) sits out
                // the one activation its stun covers.
                // CHAMP REWORK Phase 4: generic — ANY status that blocks both
                // move and action (stun, frozen, Stoneform…) skips the
                // activation; a status that blocks only actions (Feared) still
                // activates, and battle.js spends that activation on the flee.
                if (u.status && typeof STATUS_DEFS !== 'undefined') {
                    const _lock = Object.keys(u.status).find(k => (u.status[k] | 0) > 0 && STATUS_DEFS[k]?.blockMove && STATUS_DEFS[k]?.blockAction);
                    if (_lock) {
                        const _ld = STATUS_DEFS[_lock];
                        u._skippedTurn = true;
                        if (typeof window._balTurnSkipped === 'function') window._balTurnSkipped(_lock, u);   // Balance Lab: turns lost
                        if (typeof addLog === 'function') addLog(`${_ld.icon || '⚠'} ${unitDisplayName(u)} is ${_ld.colorText || _ld.label || _lock} — turn skipped!`);
                        continue;
                    }
                }
                _blitzTurnIndex = i;
                return u;
            }
            return null;
        }

        let _bufferingRoundEvents = false;
        let _roundEventBuffer = [];
        let _currentEventGroup = null;

        function _reBeginGroup(label) {

            if (_currentEventGroup && _currentEventGroup.events.length > 0) {
                _roundEventBuffer.push(_currentEventGroup);
            }
            _currentEventGroup = { label: label || '', events: [] };
        }

        function _rePushEvent(evt) {
            if (!_currentEventGroup) _reBeginGroup('auto');
            _currentEventGroup.events.push(evt);
        }

        function _reStartBuffering() {
            _bufferingRoundEvents = true;
            _roundEventBuffer = [];
            _currentEventGroup = null;
        }

        function _reStopBuffering() {

            if (_currentEventGroup && _currentEventGroup.events.length > 0) {
                _roundEventBuffer.push(_currentEventGroup);
            }
            _bufferingRoundEvents = false;
            _currentEventGroup = null;
        }

        function _rePlayGroup(group) {
            for (const evt of group.events) {
                switch (evt.type) {
                    case 'floatingText':
                        _realShowFloatingTextAtTile(evt.x, evt.y, evt.text, evt.kind, evt.opts);
                        break;
                    case 'deathBanner':
                        _realShowDeathBanner(evt.deadUnit, evt.killer);
                        break;
                    case 'shake':
                        _realShakeBoard(evt.intensity);
                        break;
                    case 'flash':
                        _realFlashUnit(evt.unitId, evt.kind);
                        break;
                    case 'dialogue':
                        _realShowBattleDialogue(evt.messages, evt.duration);
                        break;
                    case 'combatBanner':
                        _realShowCombatBanner(evt.title, evt.subtitle, evt.kind);
                        break;
                    case 'hitEffect':
                        _realPlayHitEffect(evt.x, evt.y, evt.opts);
                        break;
                    case 'forceField':
                        // THE FORCE FIELD: a buffered slam into the board's outer edge
                        if (typeof playForceFieldFx === 'function') playForceFieldFx(evt.x, evt.y, evt.dx, evt.dy, evt.z);
                        break;
                    case 'hitstop':
                        _realTriggerHitstop(evt.durationMs);
                        break;
                    case 'boardRender':
                        scheduleBoardRender();
                        break;
                    case 'lightning':
                        // ⚡ storm bolt deferred from applyWeatherTurnEffects —
                        // cracks now, with the camera on the victim.
                        if (window.playStormLightningFx) window.playStormLightningFx(evt.x, evt.y);
                        break;
                }
            }

            scheduleBoardRender();
            renderBattleUpdate();
        }

        // Where a buffered event group happened on the board — the tile the
        // round-start camera should dive to before the group's floats/flashes
        // fire. First event with a usable position wins.
        function _reGroupFocal(group) {
            for (const evt of group.events) {
                if ((evt.type === 'floatingText' || evt.type === 'hitEffect' || evt.type === 'forceField')
                    && Number.isFinite(evt.x) && Number.isFinite(evt.y)) {
                    return { x: evt.x, y: evt.y };
                }
                if (evt.type === 'flash' && evt.unitId != null) {
                    const u = state.units.find(un => un.id === evt.unitId);
                    if (u) return { x: u.x, y: u.y };
                }
                if (evt.type === 'deathBanner' && evt.deadUnit
                    && Number.isFinite(evt.deadUnit.x) && Number.isFinite(evt.deadUnit.y)) {
                    return { x: evt.deadUnit.x, y: evt.deadUnit.y };
                }
            }
            return null;
        }

        function playBufferedRoundEvents(onDone) {
            const groups = _roundEventBuffer;
            _roundEventBuffer = [];
            const _hideChip = () => {
                if (typeof _eorPhaseLabelHide === 'function') _eorPhaseLabelHide();
            };
            if (!groups.length || state.devAutoSim) {
                if (onDone) onDone();
                return;
            }

            const nonEmpty = groups.filter(g => g.events.length > 0);
            if (!nonEmpty.length) {
                if (onDone) onDone();
                return;
            }
            let idx = 0;
            function playNext() {
                if (state.winner || idx >= nonEmpty.length) {
                    _hideChip();
                    if (onDone) onDone();
                    return;
                }
                const group = nonEmpty[idx++];

                // Dive the camera onto the group's subject (a unit drowning in
                // deep water, burning on lava, a fresh respawn…) before its
                // floats fire — same shared framing as every end-of-round beat.
                // Skip the pan for tiles the viewer can't see under fog.
                const focal = _reGroupFocal(group);
                const _focalVisible = !focal || !state.fogOfWar
                    || typeof _isTileVisibleToViewer !== 'function'
                    || _isTileVisibleToViewer(focal.x, focal.y);
                const camOk = focal && !state.cameraDisabled
                    && typeof eorFocusCamera === 'function'
                    && !(typeof _skipVisuals === 'function' && _skipVisuals())
                    && _focalVisible;
                // The label shows whenever it can't leak a fogged position —
                // with the camera parked (camera-off toggle) it's the only
                // thing telling the player WHAT is resolving right now.
                if (_focalVisible && typeof _eorPhaseLabel === 'function' && group.label) {
                    _eorPhaseLabel(group.label);
                }
                if (camOk) {
                    eorFocusCamera(focal.x, focal.y, { duration: 380 });
                }

                window.setTimeout(() => {
                _rePlayGroup(group);

                // Per-beat dwell: long enough to read WHO got hit and by WHAT
                // before the camera moves on (these beats are the whole story
                // of the round for weather / terrain / respawn effects).
                let delayMs = actionMs(420);
                const hasKill = group.events.some(e => e.type === 'deathBanner');
                const hasShake = group.events.some(e => e.type === 'shake');
                const hasDmg = group.events.some(e => (e.type === 'floatingText' && e.kind === 'damage') || e.type === 'lightning');
                if (hasKill) delayMs = actionMs(1400);
                else if (hasShake) delayMs = actionMs(850);
                else if (hasDmg) delayMs = actionMs(800);
                window.setTimeout(playNext, delayMs);
                }, camOk ? 420 : 0);
            }
            playNext();
        }

        let _realShowFloatingTextAtTile = null;
        let _realShowDeathBanner = null;
        let _realShakeBoard = null;
        let _realFlashUnit = null;
        let _realShowBattleDialogue = null;
        let _realShowCombatBanner = null;
        let _realPlayHitEffect = null;
        let _realTriggerHitstop = null;

        function _delayedSpellIdFromName(spellName) {
            if (!spellName) return null;
            if (typeof SPELL_BY_ID === 'undefined' || !SPELL_BY_ID) return null;
            for (const id in SPELL_BY_ID) {
                if (SPELL_BY_ID[id] && SPELL_BY_ID[id].name === spellName) return id;
            }
            return null;
        }

        function processDelayedSpellDetonations(onDone) {
            if (!state._delayedSpells?.length) {
                if (onDone) onDone();
                return;
            }

            const detonating = [];
            state._delayedSpells = state._delayedSpells.filter(ds => {
                ds.roundsLeft--;
                if (ds.roundsLeft <= 0) {
                    detonating.push(ds);
                    return false;
                }
                return true;
            });

            if (!detonating.length || state.devAutoSim) {

                if (state.devAutoSim) {
                    for (const ds of detonating) {
                        _detonateDelayedSpell(ds);
                    }
                    checkWin();
                }
                if (onDone) onDone();
                return;
            }

            let idx = 0;

            function detonateNext() {
                if (state.winner) { if (onDone) onDone(); return; }
                if (idx >= detonating.length) {
                    scheduleBoardRender();
                    if (onDone) onDone();
                    return;
                }

                const ds = detonating[idx++];

                // A unit-tracking laser mark (Headshot) follows its target — aim the
                // detonation camera at wherever the marked unit is standing now.
                if (ds.markedUnitId) {
                    const _mk = state.units.find(u => u.id === ds.markedUnitId && !u.dead);
                    if (_mk) { ds.x = _mk.x; ds.y = _mk.y; ds.z = _mk.z ?? ds.z; }
                }

                const isVisible = !state.fogOfWar || (typeof _isTileVisibleToViewer === 'function' && _isTileVisibleToViewer(ds.x, ds.y));

                const _vfxAllowed = state.phase === 'battle'
                    && !(typeof _skipVisuals === 'function' ? _skipVisuals() : state.animationsDisabled);
                const _spellIdForVfx = ds.spellId || _delayedSpellIdFromName(ds.spellName);
                const _hasDescentVfx = _spellIdForVfx
                    && typeof window !== 'undefined' && window.ThreeVFXEffects
                    && window.ThreeVFXEffects.hasMapping(_spellIdForVfx, 'descent')
                    && _vfxAllowed;

                let _descentVfxMs = 0;
                if (_hasDescentVfx) {
                    try {
                        window.ThreeVFXEffects.fire('descent', _spellIdForVfx, { tx: ds.x, ty: ds.y });
                        _descentVfxMs = window.ThreeVFXEffects.getDescentTotalMs(_spellIdForVfx) || 0;
                    } catch (e) {  }
                }

                /* Spells with a signature apparition but no descent VFX
                   (Crystal Ball, Prophecy of Disaster) conjure it as the
                   "arming" beat before the blast. */
                let _hasArmingVfx = false;
                if (!_hasDescentVfx && isVisible && _vfxAllowed && !ds.markedUnitId
                    && _spellIdForVfx && typeof window !== 'undefined' && window.ThreeVFXEffects
                    && typeof window.ThreeVFXEffects.fireGeometry === 'function') {
                    try {
                        _hasArmingVfx = window.ThreeVFXEffects.fireGeometry(_spellIdForVfx, ds.x, ds.y, ds.aoeRadius || 1, ds.sourcePlayer != null ? { owner: ds.sourcePlayer } : undefined);
                    } catch (e) {  }
                }

                /* ── Camera: the cinematic multi-cam detonation shot (Action
                   Cam toggle) — ground-zero angle for the inbound, reverse-cut
                   wide for the blast. Falls back to the classic tactical dive
                   when ineligible (2D renderer, toggle off, marked shots). ── */
                let _cine = null;
                /* THE SHOT FOCUS (timing playtest 2026-11-07 D1): a shot with no cinematic (a marked shot, any blast
                   with the Action Cam off) waits for the camera's glide before it lands and holds on the hit for the
                   impact aftermath, like a cast. Online it always waits: the guest may see what the host can't. */
                let _shotFocus = false;
                const _detOnline = !!(window._NET && window._NET.online);
                /* Mystery Dungeon lockstep: the camera belongs to the leader —
                   the blast's VFX/damage still play, but no detonation dive. */
                const _mdNoDetCam = typeof window._mdLockstepActive === 'function' && window._mdLockstepActive();
                if (_detOnline && (!isVisible || state.cameraDisabled) && !_mdNoDetCam && _vfxAllowed
                    && typeof playEorShotFocus === 'function') {
                    playEorShotFocus(ds.x, ds.y, { local: false });   // the relay only: the guest judges its own fog
                    _shotFocus = true;
                }
                if (isVisible && !state.cameraDisabled && !_mdNoDetCam && typeof camera !== 'undefined') {
                    if (typeof _eorPhaseLabel === 'function') _eorPhaseLabel('End of Round — Detonations');
                    if (!ds.markedUnitId && typeof window !== 'undefined'
                        && typeof window.playDetonationCinematic === 'function') {
                        try {
                            _cine = window.playDetonationCinematic(ds, { descentMs: _descentVfxMs });
                        } catch (e) { _cine = null; }
                    }
                    if (!_cine) {
                        // Shared end-of-round framing (resting tactical angle,
                        // one tour zoom) matching every other between-round beat.
                        if (typeof playEorShotFocus === 'function') {
                            _shotFocus = playEorShotFocus(ds.x, ds.y, { duration: 380 }) > 0;
                        } else if (typeof eorFocusCamera === 'function') {
                            eorFocusCamera(ds.x, ds.y, { duration: 380 });
                        } else {
                            const _detZoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? getUserZoomScale() : (typeof getDefaultZoom === 'function' ? getDefaultZoom() : 1);
                            camera.moveTo({ x: ds.x, y: ds.y, zoom: _detZoom, duration: 350, _fogAllowed: true });
                        }
                    }
                }

                const _impactDelay = _cine ? _cine.impactMs
                    : Math.max(_shotFocus ? 420 : 0,   // the 380 ms glide arrives first
                        (_descentVfxMs > 0 ? actionMs(_descentVfxMs)
                            : (_hasArmingVfx ? actionMs(1100) : 0)));

                /* Action tile glow: the blast footprint arms while the shell
                   falls and goes white-hot on the detonation frame (no actor
                   tile — the payload comes from the sky). Relayed sibling. */
                if (_vfxAllowed && typeof window !== 'undefined' && window.ThreeVFXEffects
                    && typeof window.ThreeVFXEffects.tileGlow === 'function') {
                    try {
                        window.ThreeVFXEffects.tileGlow(ds.x, ds.y, ds.x, ds.y, {
                            impactMs: Math.max(160, _impactDelay), lingerMs: 560,
                            radius: ds.aoeRadius || 0, hostile: true, noCaster: true,
                            key: 'det' + ds.x + ',' + ds.y,
                            spellId: ds.spellId || null   // THE RIOT PASS phase D: the blast's true-area line takes its spell's colour
                        });
                    } catch (e) {  }
                }

                window.setTimeout(() => {
                    /* THE SHOT HOLD: armed before the hit, so the hit's freeze (and To Be Continued's sepia stop) add to it */
                    if (_shotFocus && typeof window._cineHoldImpactAftermath === 'function') window._cineHoldImpactAftermath(0);
                    _detonateDelayedSpell(ds);

                    /* Descent-less detonations still need a BLAST to look at —
                       a sonic-boom ring + flash in the spell's palette. */
                    if (isVisible && !_hasDescentVfx && !ds.markedUnitId && _vfxAllowed) {
                        if (typeof playSfx === 'function') playSfx('explosion');
                        if (typeof window !== 'undefined' && window.ThreeVFXEffects) {
                            try {
                                const VFX = window.ThreeVFXEffects;
                                const _blastCol = (ds.spellType === 'anomaly' || ds.spellType === 'arcane') ? 0xcc88ff
                                    : (ds.spellType === 'unholy' ? 0xbb55dd : 0xffaa55);
                                if (VFX.sigSonicBoom3D) {
                                    VFX.sigSonicBoom3D(ds.x, ds.y, {
                                        rings: 3, radiusTiles: (ds.aoeRadius || 1) + 1.2,
                                        color: _blastCol, shake: 'hard',
                                    });
                                }
                            } catch (e) {  }
                        }
                    }

                    if (isVisible && typeof showBattleDialogue === 'function') {
                        showBattleDialogue(`💥 ${ds.spellName} detonates!`, 1200);
                    }

                    scheduleBoardRender();
                    renderBattleUpdate();

                    checkWin();
                    if (state.winner) { if (onDone) onDone(); return; }

                    const _postImpactDelay = _cine
                        ? Math.max(actionMs(500), _cine.afterMs)
                        : Math.max(actionMs(500), (_shotFocus && typeof window._cineImpactHoldLeft === 'function')
                            ? window._cineImpactHoldLeft() : 0);
                    window.setTimeout(detonateNext, _postImpactDelay);
                }, _impactDelay);
            }

            detonateNext();
        }

        /* 🜃 THE ELEMENT TERRAINS: a detonation is its own cast — a cell it changes counts as what it was before */
        function _detonateDelayedSpell(ds) {
            if (typeof beginCastTerrainWatch === 'function') beginCastTerrainWatch();
            try { return _detonateDelayedSpellNow(ds); }
            finally { if (typeof endCastTerrainWatch === 'function') endCastTerrainWatch(); }
        }
        function _detonateDelayedSpellNow(ds) {
            const sourceUnit = state.units.find(u => u.id === ds.sourceUnitId);

            // ── Unit-tracking laser mark (Headshot) ──────────────────────────
            // The shot follows the painted target rather than a fixed tile, and
            // only lands if the caster's team STILL has eyes on them. Break line
            // of sight (move out of awareness / into smoke) and the shot is lost.
            if (ds.markedUnitId) {
                const mark = state.units.find(u => u.id === ds.markedUnitId);
                if (!mark || mark.dead) {
                    addLog(`🔴 ${ds.spellName}: the target is already down — the shot is wasted.`);
                    return;
                }
                /* True team vision (isUnitSeenByTeam = same LOS/height/concealment
                   check as the nameplate eye icon). If the target's eye is closed
                   for the caster's team, the shot fails — the old flat awareness
                   check saw through terrain and hit "hidden" units. */
                const stillSeen = !ds.requireVision
                    || (typeof isUnitSeenByTeam === 'function'
                        ? isUnitSeenByTeam(mark, ds.sourcePlayer)
                        : (typeof _isUnitVisibleToViewer !== 'function' || _isUnitVisibleToViewer(mark, ds.sourcePlayer)));
                if (!stillSeen) {
                    addLog(`🔴 ${ds.spellName} loses its lock — ${unitDisplayName(mark)} slipped out of sight!`, ds.sourcePlayer);
                    if (typeof showFloatingTextForUnit === 'function') {
                        showFloatingTextForUnit(mark, 'Sight lost!', 'streak', { durationMs: 1000 });
                    }
                    return;
                }
                /* The shot lands — flash a bright beam down the sight line and
                   play the impact animation on the target (muzzle flash,
                   sparks, blood). Until now the laser just vanished and HP
                   dropped with no visible hit. */
                if (typeof window !== 'undefined' && window.ThreeVFXEffects
                    && state.phase === 'battle'
                    && !(typeof _skipVisuals === 'function' ? _skipVisuals() : state.animationsDisabled)) {
                    try {
                        if (sourceUnit && !sourceUnit.dead && typeof window.ThreeVFXEffects.beam === 'function') {
                            window.ThreeVFXEffects.beam(sourceUnit.x, sourceUnit.y, mark.x, mark.y,
                                ds.spellType || 'tech', ds.spellId || 'headshot', ds.spellName);
                        }
                        const _impactId = (ds.spellId && window.ThreeVFXEffects.hasMapping(ds.spellId, 'impact'))
                            ? ds.spellId
                            : (window.ThreeVFXEffects.hasMapping('headshot', 'impact') ? 'headshot' : null);
                        if (_impactId) window.ThreeVFXEffects.fire('impact', _impactId, { tx: mark.x, ty: mark.y });
                        if (typeof playSfx === 'function') playSfx(ds.impactSfx || 'gun');
                    } catch (e) {  }
                }
                /* Spell cinematics (SPELL_CINEMATICS.md #47 Take Aim): the
                   payoff beat for a marked shot. Relayed by name through
                   CineFX.play, so the guest gets the same moment. */
                if (typeof window !== 'undefined' && window.CineFX && ds.spellId === 'headshot') {
                    window.CineFX.play('slowMo', { scale: 0.4, ms: 700 });
                    window.CineFX.play('grade', { kind: 'scope', ms: 700 });
                }
                const _dsHpB = mark.hp;
                /* THE LOG ORDER (2026-11-07): the shot's header line reads first, then its hit, the kill and EXECUTED */
                addLog(`🎯 ${ds.spellName} lands on ${unitDisplayName(mark)}!`, ds.sourcePlayer);
                // Phase 5 wave A: the Sniper's execute (judged on the HP before the shot).
                const _dsExec = !!ds.executeBelowPct && mark.maxHp > 0 && (mark.hp / mark.maxHp) <= ds.executeBelowPct;
                applyDamageToUnit(mark, ds.dmg, `${ds.spellName} strikes `, {
                    sourceUnit,
                    damageType: ds.damageType || 'physical',
                    spellType: ds.spellType || null,
                    bonusVsStatus: ds.bonusVsStatus || null,
                    spellElement: ds.spellElement || null, elemShare: ds.elemShare,
                    ignoreArmor: !!ds.ignoreArmor,
                    flashColor: 'hit'
                });
                /* 💀 EXECUTED MEANS KILLED (mondo 2026-11-07, timing playtest H10): the shot alone killing an armed target IS
                   the execution (it used to say nothing, and EXECUTED only ever showed on a target the shot left standing);
                   a target the shot leaves standing gets the follow-up, which says EXECUTED only when it really died. */
                const _dsDown = !!(mark.dead || mark._dying || (mark.hp || 0) <= 0);
                const _dsFrac0 = mark.maxHp > 0 ? _dsHpB / mark.maxHp : 0;
                const _dsStub = { name: ds.spellName, damageType: ds.damageType || 'physical', spellType: ds.spellType || null, spellElement: ds.spellElement || null };
                if (_dsExec && !_dsDown && typeof window !== 'undefined' && typeof window._applyExecuteRider === 'function') {
                    window._applyExecuteRider(sourceUnit || null, mark, _dsStub, _dsFrac0);
                } else if (_dsExec && _dsDown && typeof window !== 'undefined' && typeof window._logExecuted === 'function') {
                    window._logExecuted(mark, _dsStub, _dsFrac0);
                }
                // Balance telemetry: the landed shot belongs to the spell that
                // painted the mark (its cast resolved damage-less by design).
                if (typeof _balAddSpellEffect === 'function' && ds.spellId) {
                    _balAddSpellEffect(ds.spellId,
                        Math.max(0, _dsHpB - Math.max(0, mark.hp || 0)),
                        (mark.dead || (mark.hp || 0) <= 0) ? 1 : 0);
                }
                for (const eff of (ds.statusEffects || [])) {
                    if (sourceUnit && !mark.dead) applyStatusPayload(mark, { id: eff.id, duration: eff.duration || 1, bonusDamage: eff.bonusDamage || 0, _element: ds.spellElement || null, ifTargetHas: eff.ifTargetHas || undefined }, `${ds.spellName}: `, sourceUnit);
                }
                /* #21 To Be Continued — the delayed hit LANDS: freeze the
                   victim mid-reaction, sepia grade, arrow banner, sting. The
                   whole joke is one freeze and one overlay. */
                if (typeof window !== 'undefined' && window.CineFX
                    && ds.spellId === 'raceToBeContinued') {
                    window.CineFX.play('toBeContinued', { unitId: mark.id });
                }
                return;
            }

            /* Phase 2 mask: a masked delayed spell blasts exactly its mask's tiles (battle.js stored `aoeMask`). */
            const area = (ds.aoeMask && typeof aoeMaskValid === 'function' && aoeMaskValid(ds.aoeMask) && typeof aoeMaskTiles === 'function')
                ? aoeMaskTiles(ds.aoeMask, ds.x, ds.y, bw(), bh())
                : getSquareArea(ds.x, ds.y, ds.aoeRadius || 1);
            /* timing/counters playtest 2026-11-07 (F1): the blast's own line leads, then each unit it hit (it used to print after them) */
            addLog(`💥 ${ds.spellName} detonates at ${coordLabel(ds.x, ds.y)}!`);
            /* 🦋 THE MONARCH's Chaos Theory: +N for every Programmed stack on the caster's enemies when it goes off */
            if (ds.perProgrammedStack > 0 && typeof window !== 'undefined' && typeof window._monStacksOnBoard === 'function') {
                const _ctStacks = window._monStacksOnBoard(ds.sourcePlayer);
                if (_ctStacks > 0) {
                    ds = Object.assign({}, ds, { dmg: (ds.dmg || 0) + ds.perProgrammedStack * _ctStacks });
                    addLog(`🦋 ${_ctStacks} Programmed stack${_ctStacks !== 1 ? 's' : ''} on the board feed the storm: +${ds.perProgrammedStack * _ctStacks} damage.`);
                }
            }
            /* 🎛 THE MUSIC PRODUCER's Bass Drop: +15 for every track and chord in his song, then the song changes (battle.js _mpDropLands) */
            if (ds.mpDrop && typeof window !== 'undefined' && typeof window._mpDropLands === 'function') ds = window._mpDropLands(ds);
            const allUnits = state.units.filter(u => !u.dead);
            for (const tile of area) {
                const hit = allUnits.find(u => u.x === tile.x && u.y === tile.y && (ds.friendlyFire || sidesHostile(u.player, ds.sourcePlayer)));
                if (hit && !hit.dead) {
                    const _dsHpB = hit.hp;
                    applyDamageToUnit(hit, ds.dmg, `${ds.spellName} detonates: `, {
                        sourceUnit,
                        damageType: ds.damageType || 'magic',
                        spellType: ds.spellType || null,
                        bonusVsStatus: ds.bonusVsStatus || null,
                        spellElement: ds.spellElement || null, elemShare: ds.elemShare
                    });
                    // Balance telemetry: delayed blasts land rounds after the
                    // cast — credit the originating spell's efficiency row.
                    if (typeof _balAddSpellEffect === 'function' && ds.spellId) {
                        _balAddSpellEffect(ds.spellId,
                            Math.max(0, _dsHpB - Math.max(0, hit.hp || 0)),
                            (hit.dead || (hit.hp || 0) <= 0) ? 1 : 0);
                    }
                    for (const eff of (ds.statusEffects || [])) {
                        if (sourceUnit && !hit.dead) applyStatusPayload(hit, { id: eff.id, duration: eff.duration || 1, bonusDamage: eff.bonusDamage || 0, _element: ds.spellElement || null, ifTargetHas: eff.ifTargetHas || undefined }, `${ds.spellName}: `, sourceUnit);
                    }
                    /* THE SPELL AUDIT FIX (2026-10-26): a `groundsFlyers` strike slams a flyer in the blast down (battle.js stored it) */
                    if (ds.groundsFlyers && !hit.dead && typeof forceGroundUnit === 'function') {
                        forceGroundUnit(hit, { byLabel: `by ${ds.spellName}`, byUnit: (sourceUnit && !sourceUnit.dead) ? sourceUnit : null });
                    }
                }
            }

            /* 💥 the blast's tiles react like any spell hit (a nuke on an oil slick blows the whole slick), BEFORE the
               crater's scorch paints the oil away (battle.js triggerTerrainSpellReaction) */
            {
                const _dsSpell = ds.spellId && typeof SPELL_BY_ID !== 'undefined' ? SPELL_BY_ID[ds.spellId] : null;
                if (_dsSpell && sourceUnit && typeof triggerTerrainSpellReaction === 'function') triggerTerrainSpellReaction(sourceUnit, _dsSpell, area);
            }

            if (ds.leaveTerrain) {
                for (const tile of area) {
                    const current = getTerrainAt(tile.x, tile.y);
                    if (current !== 'wall' && current !== ds.leaveTerrain) {
                        setTerrainAt(tile.x, tile.y, ds.leaveTerrain);
                    }
                }
            }

            /* 🏢 Buildings in the blast — a crater-forming detonation (nuke class)
               levels every building it touches; lesser delayed strikes chip 2
               structure hits. Runs AFTER leaveTerrain so collapse rubble stays.
               One hit per building regardless of overlapped footprint tiles. */
            if (typeof damageBuildingAt === 'function' && typeof getBuildingAt === 'function') {
                const _dsBldgs = new Set();
                const _dsLevel = !!ds.demolishesBuildings || (!!ds.terrainDeform && (ds.dmg || 0) >= 150);
                for (const tile of area) {
                    const _b = getBuildingAt(tile.x, tile.y);
                    if (!_b || _dsBldgs.has(_b.id)) continue;
                    _dsBldgs.add(_b.id);
                    damageBuildingAt(tile.x, tile.y, _dsLevel ? Infinity : 2, sourceUnit || null);
                }
            }

            if (ds.terrainDeform && typeof window !== 'undefined' && window.GAME?.applyTerrainDeform) {
                window.GAME.applyTerrainDeform(ds.x, ds.y, ds.aoeRadius || 1, ds.terrainDeform);
            }
            if (ds.leaveTerrain || ds.terrainDeform) {
                if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                if (typeof scheduleBoardRender === 'function') scheduleBoardRender();
            }
        }

        function beginBlitzRound() {

            moveTowers();

            const weStartedBuffering = !_bufferingRoundEvents;
            if (weStartedBuffering) _reStartBuffering();

            for (const u of state.units) {
                if (!u.dead && !u._dying && !(u.hp <= 0)) {   // a body still falling (killed earlier this pass) takes no terrain tick
                    updateTerrainStay(u);
                    _reBeginGroup(`🌍 Terrain: ${unitDisplayName(u)}`);
                    applyTerrainTurnEffects(u);
                    checkFallDamage(u);
                }
            }

            _reBeginGroup('🌦 Weather effects');
            applyWeatherTurnEffects(1);
            applyWeatherTurnEffects(2);

            if (state._visionWards?.length) {
                state._visionWards = state._visionWards.filter(w => {
                    w.remaining--;
                    if (w.remaining <= 0) {
                        addLog(`👁️ Vision ward at ${coordLabel(w.x, w.y)} fades.`);
                        return false;
                    }
                    return true;
                });
            }

            if (weStartedBuffering) _reStopBuffering();

            checkWin();
        }

        function getActiveGameMode() {
            return GAME_MODES[activeGameMode] || GAME_MODES.normal;
        }

        function applyGameMode(modeId, authoritative) {

            /* `authoritative` = this modeId came from the server/host (match
               config, game-mode relay) — the guest MUST apply it or its
               activeGameMode stays stale (loading screen / HUD showed a
               different map than the one actually played). The guard below
               only blocks guest-initiated LOCAL changes. */
            if (!authoritative && isOnlineMatch() && typeof _isGuest === 'function' && _isGuest()) {
                addLog('Only the host can change the map size.');
                return;
            }
            const mode = GAME_MODES[modeId];
            if (!mode) return;
            /* THE ARENAS (EDITOR_PLAN E8, 2026-09-30): an arena's full field (its site's room) attaches now if the room is surveyed,
               else the survey starts for the next launch (map.js _hqArenaWarm) — before the layout below is read */
            try { if (typeof window._hqArenaWarm === 'function') { const _aw = window._hqArenaWarm(modeId, false); if (_aw) _aw.catch(() => {}); } } catch (e) {}
            activeGameMode = modeId;
            CONFIG.boardSize = mode.boardSize;
            CONFIG.boardWidth = mode.boardWidth || mode.boardSize;
            CONFIG.boardHeight = mode.boardHeight || mode.boardSize;
            CONFIG.teamSize = mode.teamSize;
            CONFIG.winHourglasses = mode.winHourglasses;
            CONFIG.hiddenItemSpawns = mode.hiddenItemSpawns;

            const layout = MAP_LAYOUT_PRESETS[modeId] || MAP_LAYOUT_PRESETS.large;
            MAP_SECTIONS = JSON.parse(JSON.stringify(layout.sections));
            BARRIER_ROWS = [...layout.barrierRows];
            BARRIER_OPENINGS_X = [...layout.barrierOpeningsX];
            MAP_HAS_FLOORS = !!layout.hasFloors;
            /* Opt this map into smooth rolling-heightfield terrain rendering
               (three-renderer reads state.naturalTerrain). All other maps stay
               classic flat-cube voxels. */
            state.naturalTerrain = !!layout.naturalTerrain;
            /* Per-terrain tints only exist for the map-editor's Play Test map; every
               other mode clears them so a custom map's colours never leak onto a
               normal match. (three-renderer reads state.terrainTints in _evTintMat.) */
            state.terrainTints = (modeId === '_custom_editor' && window._customEditorTints)
                ? Object.assign({}, window._customEditorTints)
                : ((typeof PREBUILT_MAPS !== 'undefined' && PREBUILT_MAPS[modeId] && PREBUILT_MAPS[modeId].terrainTints)
                    ? Object.assign({}, PREBUILT_MAPS[modeId].terrainTints) : null);
            /* Opt this map into cosmetic 3D street lamps beside its built
               environment (three-renderer reads state.streetLamps). Natural
               terrain (Entropy Vale) already gets lamps via its own gate. */
            state.streetLamps = !!layout.streetLamps;
            /* Per-map environment preset: sky tint / stars / fog / horizon
               scenery theme. three-renderer reads state.mapEnv every frame
               (see _updateEnvironment) — null means the default cosmic dome.
               Custom editor/community maps carry their author-picked env in
               window._customEditorEnv (map.js _mePlayTest / profile.js
               _mePlayCommunityMap), same pattern as _customEditorTints. */
            state.mapEnv = ((modeId === '_custom_editor' || modeId === '_custom_community') && window._customEditorEnv)
                ? JSON.parse(JSON.stringify(window._customEditorEnv))
                : (layout.env ? JSON.parse(JSON.stringify(layout.env)) : null);

            if (!layout.isElliptical) state.zoneMap = null;

            SPAWNS[1] = [...mode.spawns[1]];
            SPAWNS[2] = [...mode.spawns[2]];

            DEFAULT_BUILDS[1] = [...mode.defaultBuilds[1]];
            DEFAULT_BUILDS[2] = [...mode.defaultBuilds[2]];

            [1, 2].forEach(player => {
                const oldSize = state.partyBuilds?.[player]?.length || 0;
                if (oldSize < mode.teamSize) {
                    for (let i = oldSize; i < mode.teamSize; i++) {
                        state.partyBuilds[player][i] = mode.defaultBuilds[player][i] || UNIT_CLASS;
                        state.partyNames[player][i] = getDefaultUnitName(state.partyBuilds[player][i]);
                        state.loadouts[player][i] = emptyLoadout();
                        if (!state.partyMeta[player]) state.partyMeta[player] = [];
                        state.partyMeta[player][i] = {};
                    }
                } else if (oldSize > mode.teamSize) {
                    state.partyBuilds[player].length = mode.teamSize;
                    state.partyNames[player].length = mode.teamSize;
                    state.loadouts[player].length = mode.teamSize;
                    if (state.partyMeta[player]) state.partyMeta[player].length = mode.teamSize;
                }
            });

            /* authoritative applies come FROM the shared match config — no need
               to re-broadcast, and resetting the lock state would wrongly
               un-lock both players at match start. */
            if (!authoritative && isOnlineMatch() && typeof _isHost === 'function' && _isHost()) {
                if (typeof _emit === 'function') _emit('relay', {
                    type: 'game-mode',
                    modeId: modeId
                });
                const lock = window._NET?._lockState;
                if (lock) {
                    lock.host = false;
                    lock.guest = false;
                    lock.guestPartyReceived = false;
                }
                addLog('Map size changed — both players need to re-lock their teams.');
                render();
            }
        }

        function bw() {
            return CONFIG.boardWidth || CONFIG.boardSize;
        }

        function bh() {
            return CONFIG.boardHeight || CONFIG.boardSize;
        }

        function bmax() {
            return Math.max(bw(), bh());
        }

        const RACE_SLOT_RESTRICTIONS = {};
        function isSlotAvailableForRace(race, slot) { return true; }

        function emptyEquipment() {
            return {
                accessory1: null,
                accessory2: null
            };
        }

        function getActiveZodiac(round) {
            if (!round || round < 1) return ZODIAC_CYCLE[0];
            const offset = state.zodiacOffset || 0;
            const idx = (Math.floor((round - 1) / ZODIAC_ROTATION_ROUNDS) + offset) % ZODIAC_CYCLE.length;
            return ZODIAC_CYCLE[idx];
        }

        function getZodiacBonus(unit) {
            if (!unit || !state.activeZodiac) return {
                active: false,
                mult: 1
            };
            const match = unit.zodiac === state.activeZodiac;
            if (!match) return { active: false, mult: 1 };
            /* ZODIAC_EFFECTS (data.js, the race editor's ZODIAC tab): one multiplier per key. `mult` stays the ATK one for the
               old readers; `m(key)` gives any other. */
            const z = unit.zodiac;
            const m = (k) => (typeof zodiacSkyMult === 'function') ? zodiacSkyMult(z, k) : 1.10;
            return { active: true, mult: m('atk'), m };
        }

        /* THE CELESTIAL NEXUS (mondo, 2026-10-17: "they should give a buff to whoever controls the middle nexus"):
           a celestial event buffs every unit of the team that holds the MIDDLE nexus (state.nexusPoints.earth, or on
           an authored map the non-spawn zone nearest the board centre), for as long as the event lasts and they hold
           it. A new event resets that zone to nobody (checkNewSkyEvent). Modes without a middle nexus: no buff. */
        function getCelestialNexusKey() {
            const np = state.nexusPoints;
            if (!np) return null;
            if (np.earth && np.earth.zoneSize) return 'earth';
            const h = state.boardTerrain ? state.boardTerrain.length : 0;
            const w = h && state.boardTerrain[0] ? state.boardTerrain[0].length : 0;
            let best = null, bestD = Infinity;
            for (const k of Object.keys(np)) {
                const n = np[k];
                if (!n || !n.zoneSize || n.isSpawn || /^spawn/.test(k)) continue;
                const d = Math.abs(n.zoneX + n.zoneSize / 2 - w / 2) + Math.abs(n.zoneY + n.zoneSize / 2 - h / 2);
                if (d < bestD) { bestD = d; best = k; }
            }
            return best;
        }

        /* who holds the middle nexus while a celestial event is up (0 = nobody) — claiming it then hands out the buff */
        function getSkyEventHolder() {
            if (!state.skyEvent) return 0;
            const k = getCelestialNexusKey();
            const n = k ? state.nexusPoints[k] : null;
            return (n && n.owner) || 0;
        }

        /* the celestial buff a unit carries (unit.skyBuff = the SKY_EVENTS key, set on a claim of the middle nexus
           during an event, ui.js claimCelestialBuff); it stays until the unit dies or the next buff is claimed */
        function getSkyEventBonus(unit) {
            const none = { atkMult: 1, defMult: 1, healMult: 1, regenPct: 0, active: false, type: null };
            if (!unit || !unit.skyBuff || unit.dead) return none;
            const ev = SKY_EVENTS[unit.skyBuff];
            if (!ev) return none;
            return {
                atkMult: ev.atkMult || 1,
                defMult: ev.defMult || 1,
                healMult: ev.healMult || 1,
                regenPct: ev.regenPct || 0,
                active: true,
                type: unit.skyBuff
            };
        }

        function rollSkyEvent() {
            if (state.skyEvent) return null;
            if (typeof window !== 'undefined' && window._tutWeatherOff) return null;   // THE TUTORIAL: no celestial event unless the lesson asks
            /* the fixed timer (data.js SKY_EVENT_FIRST_ROUND / SKY_EVENT_EVERY); the event itself is random, never a repeat */
            if (state.round < SKY_EVENT_FIRST_ROUND || (state.round - SKY_EVENT_FIRST_ROUND) % SKY_EVENT_EVERY !== 0) return null;
            const pool = SKY_EVENT_KEYS.filter(k => k !== state._lastSkyEventType);
            const type = pool[Math.floor(engineRng() * pool.length)];
            state._lastSkyEventType = type;
            return {
                type,
                remaining: SKY_EVENT_DURATION
            };
        }

        function tickSkyEvent() {
            if (!state.skyEvent) return;
            state.skyEvent.remaining -= 1;
            if (state.skyEvent.remaining <= 0) {
                const ev = SKY_EVENTS[state.skyEvent.type];
                addLog(`The ${ev.label} fades from the sky.`);
                queueAnnouncement(`${ev.icon} ${ev.label} has ended`, '', 'sky-end');
                state.skyEvent = null;
            }
        }

        function checkZodiacRotation() {
            const newSign = getActiveZodiac(state.round);
            if (newSign !== state.activeZodiac) {
                state.activeZodiac = newSign;
                const icon = ZODIAC_ICONS[newSign] || '✦';
                const label = newSign.charAt(0).toUpperCase() + newSign.slice(1);
                addLog(`The stars shift — the constellation ${label} ${icon} now rules the sky.`);
                const _resDesc = (typeof getZodiacResonanceDesc === 'function') ? getZodiacResonanceDesc() : '';
                queueAnnouncement(`${icon} ${label}`, 'The stars have shifted' + (_resDesc ? ' — ' + _resDesc : ''), 'zodiac');
            }
        }

        function checkNewSkyEvent() {
            const ev = rollSkyEvent();
            if (ev) {
                state.skyEvent = ev;
                const meta = SKY_EVENTS[ev.type];
                const nxKey = getCelestialNexusKey();
                addLog(`A ${meta.label} ${meta.icon} appears for ${ev.remaining} rounds!${nxKey ? ' ' + meta.desc + '.' : ''}`);
                if (nxKey && typeof resetCelestialNexus === 'function') resetCelestialNexus(nxKey);
                queueAnnouncement(`${meta.icon} ${meta.label}`, nxKey ? meta.desc : '', 'sky');
            }
        }

        function queueAnnouncement(title, subtitle, kind, opts) {
            if (!state.announcementQueue) state.announcementQueue = [];
            state.announcementQueue.push({
                title,
                subtitle,
                kind,
                shake: opts && opts.shake || null
            });
        }

        function showNextAnnouncement(callback) {
            if (!state.announcementQueue || !state.announcementQueue.length) {
                if (callback) callback();
                return;
            }
            const ann = state.announcementQueue.shift();
            showAnnouncementBanner(ann.title, ann.subtitle, ann.kind, () => {
                showNextAnnouncement(callback);
            }, ann.shake);
        }

        function showAnnouncementBanner(title, subtitle, kind, onDone, shake) {

            if (state.devAutoSim) {
                if (onDone) onDone();
                return;
            }
            // Zodiac shifts and celestial events get the full sky cinematic:
            // crane the camera up at the firmament, rotate the constellation
            // wheel / reveal the event, flash the banner while the star-lines
            // draw, then settle back to the board. Falls back to the plain
            // banner whenever the 3D sky or the camera isn't available.
            if ((kind === 'zodiac' || kind === 'sky') && _canPlaySkyCinematic()) {
                playSkyCinematic(title, subtitle, kind, onDone);
                return;
            }
            // A weather callout pans the camera to where the weather actually
            // formed (stashed by spawnWeather) so the banner and the board tell
            // the same story — same tactical framing as every other EOR beat.
            if (kind === 'weather' && state._lastWeatherSpawnTiles && state._lastWeatherSpawnTiles.length) {
                const _wxTiles = state._lastWeatherSpawnTiles;
                state._lastWeatherSpawnTiles = null;
                if (!state.cameraDisabled && !_skipVisuals() && typeof eorFocusCamera === 'function') {
                    const _wcx = _wxTiles.reduce((s, t) => s + t.x, 0) / _wxTiles.length;
                    const _wcy = _wxTiles.reduce((s, t) => s + t.y, 0) / _wxTiles.length;
                    // Frame a touch wider than the tour zoom so a multi-tile
                    // weather system fits in one look.
                    const _wxZoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged())
                        ? getUserZoomScale()
                        : (typeof getDefaultZoom === 'function' ? getDefaultZoom() * 1.1 : undefined);
                    eorFocusCamera(_wcx, _wcy, { zoom: _wxZoom, duration: 520 });
                }
            }
            _flashAnnouncementBanner(title, subtitle, kind, actionMs(2200), onDone, shake);
        }

        function _canPlaySkyCinematic() {
            if (state.animationsDisabled || state.cameraDisabled) return false;
            if (state.phase !== 'battle') return false;
            if (typeof camera === 'undefined' || !camera || typeof camera.moveTo !== 'function') return false;
            if (typeof ThreeRenderer === 'undefined' || !ThreeRenderer.isActive || !ThreeRenderer.isActive()) return false;
            if (!ThreeRenderer.getSkyShot) return false;
            return true;
        }

        /* The between-round sky spectacle. Sequence:
           1. crane the gaze up past the horizon to the sky subject (the zodiac
              wheel's prime slot, or the sun/moon a celestial event transforms);
           2. zodiac: rotate the wheel so the new sign clicks into place, then
              draw its constellation lines on star by star — the banner drops in
              right as the lines start drawing. Celestial event: the black sun /
              blood moon / eclipse ramps in ON CAMERA (it was held out of the
              dome until now), banner shortly after;
           3. hold the tableau, then ease the camera back to its resting angle
              and hand control back to the round pipeline via onDone. */
        function playSkyCinematic(title, subtitle, kind, onDone) {
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                try {
                    camera._busy = false;
                    if (typeof _resumeShotClock === 'function') _resumeShotClock();
                } catch (e) {}
                try { if (ThreeRenderer.setSkyShotOpen) ThreeRenderer.setSkyShotOpen(false, actionMs(400)); } catch (e) {}   // the room closes again (a no-op when the crane down already closed it)
                if (onDone) onDone();
            };
            try {
                // Claim the camera for the whole spectacle: pause the blitz shot
                // clock (a force-ended turn's activation pan would yank the gaze
                // back to the board mid-shot) and flag busy so the auto-settle
                // watchdog leaves the craned pitch alone.
                if (typeof _pauseShotClock === 'function') _pauseShotClock();
                camera._busy = true;
                if (camera._busyTimer) { clearTimeout(camera._busyTimer); camera._busyTimer = null; }
                if (camera._autoSettleTimer) { clearTimeout(camera._autoSettleTimer); camera._autoSettleTimer = null; }
                const evType = (kind === 'sky' && state.skyEvent && state.skyEvent.type) || null;
                const shot = ThreeRenderer.getSkyShot(kind === 'zodiac' ? 'zodiac' : (evType || 'bloodMoon'));
                const retTilt = (camera._restTilt != null) ? camera._restTilt : 50;
                const retYaw = (camera._restYaw != null) ? camera._restYaw : 0;
                const upMs = actionMs(1250);
                const downMs = actionMs(1050);

                // Crane up OVER THE MIDDLE of the map, folded into one motion
                // with the pitch/yaw swing. Framing the sky from wherever the
                // previous EOR beat parked the camera let nearby hills/props
                // jut into what should be an open-sky tableau; centred, the
                // rig's sky-gaze lift (three-camera.js) floats the eye high
                // above the battlefield for a clean view of the firmament.
                const _skyCx = (typeof bw === 'function') ? Math.floor(bw() / 2) : undefined;
                const _skyCy = (typeof bh === 'function') ? Math.floor(bh() / 2) : undefined;
                camera.moveTo({
                    ...(_skyCx !== undefined ? { x: _skyCx, y: _skyCy } : {}),
                    tilt: shot.tilt, yaw: shot.yaw,
                    duration: upMs, easing: 'easeInOut', _fogAllowed: true
                });
                // THE OPEN SKY SHOT (mondo 10-29): an indoor room's ceiling and fog fade out as the gaze rises, so the
                // wheel / the event reads instead of a black screen; they ease back on the crane down below.
                try { if (ThreeRenderer.setSkyShotOpen) ThreeRenderer.setSkyShotOpen(true, upMs); } catch (e) {}

                window.setTimeout(() => {
                    let revealMs = 0;
                    try {
                        if (kind === 'zodiac' && ThreeRenderer.playZodiacReveal) {
                            const r = ThreeRenderer.playZodiacReveal({ rotMs: actionMs(1900), drawMs: actionMs(1700) });
                            revealMs = r.totalMs;
                            // banner lands just as the wheel locks in and the lines begin
                            window.setTimeout(() => {
                                _flashAnnouncementBanner(title, subtitle, kind, actionMs(2400), null);
                            }, Math.max(0, r.rotMs - actionMs(150)));
                        } else if (ThreeRenderer.playSkyEventReveal) {
                            const r = ThreeRenderer.playSkyEventReveal(evType, { rampMs: actionMs(2100) });
                            revealMs = r.totalMs;
                            window.setTimeout(() => {
                                _flashAnnouncementBanner(title, subtitle, kind, actionMs(2400), null);
                            }, actionMs(650));
                        }
                    } catch (e) { /* sky reveal is decorative — never block the round */ }

                    const holdMs = Math.max(revealMs + actionMs(900), actionMs(3300));
                    window.setTimeout(() => {
                        try {
                            camera.moveTo({ tilt: retTilt, yaw: retYaw, duration: downMs, easing: 'easeInOut', _fogAllowed: true });
                        } catch (e) {}
                        try { if (ThreeRenderer.setSkyShotOpen) ThreeRenderer.setSkyShotOpen(false, downMs); } catch (e) {}
                        window.setTimeout(finish, downMs + actionMs(150));
                    }, holdMs);
                }, upMs + actionMs(120));

                // hard safety net: a stuck cinematic must never wedge the round pipeline
                window.setTimeout(finish, upMs + actionMs(9500));
            } catch (e) {
                finish();
            }
        }

        function _flashAnnouncementBanner(title, subtitle, kind, holdMs, onDone, shake) {
            const el = document.getElementById('announcementBanner');
            if (!el) {
                if (onDone) onDone();
                return;
            }
            const kindClass = kind === 'sky' ? 'banner-sky' : kind === 'sky-end' ? 'banner-sky-end' : kind === 'weather' ? 'banner-weather' : 'banner-zodiac';
            el.className = `announcement-banner ${kindClass}`;
            el.innerHTML = `<div class="banner-title">${title}</div>${subtitle ? `<div class="banner-sub">${subtitle}</div>` : ''}`;
            el.classList.add('visible');

            let shakeTarget = null;
            if (shake && !state.animationsDisabled) {
                const boardEl = document.getElementById('board');
                const boardStageEl = document.getElementById('boardStage');
                shakeTarget = boardEl || boardStageEl;
                if (shakeTarget) {
                    shakeTarget.classList.remove('board-shake', 'board-shake-hard', 'board-shake-sustained');
                    requestAnimationFrame(() => {
                        if (shakeTarget) shakeTarget.classList.add('board-shake-sustained');
                    });
                }
            }

            const duration = holdMs != null ? holdMs : actionMs(2200);
            window.setTimeout(() => {

                if (shakeTarget) {
                    shakeTarget.classList.remove('board-shake-sustained');
                }
                el.classList.remove('visible');
                window.setTimeout(() => {
                    if (onDone) onDone();
                }, actionMs(400));
            }, duration);
        }

        const WEATHER_REGISTRY = {
            tornado: {
                label: 'Tornado',
                icon: '🌪',
                tiles: [4, 6],
                roaming: true,
                homing: true,
                homingSpeed: 3,
                displaces: true,
                displaceTiles: 2,
                duration: [3, 5],
                ignoresTerrain: true,
                // ⏳ THE WEATHER'S TERRAIN (2026-10-21, mondo: "Tornado leaving grass tiles doesnt sound right"): wind leaves no ground behind
                desc: 'Hunts the nearest unit (3 tiles/rnd); shreds and hurls whoever it catches north the round it forms, then east, south, west, turning each round.',
                dmgRange: [32, 71],   // homingDamage's roll, for the forecast (never rolls the engine's dice)
                homingDamage(unit) {
                    return {
                        amount: engineRandInt(40) + 32,
                        text: `${unitDisplayName(unit)} is shredded by the Tornado for`
                    };
                }
            },
            earthquake: {
                label: 'Earthquake',
                icon: '🌋',
                tiles: [6, 9],
                roaming: false,
                /* 🌋 THE WHOLE MAP SHAKES (mondo 2026-12-23: "make sure solar flare and earthquake affect the whole map"): the
                   blow lands on every grounded unit and the ice/crystal cracks board-wide; the rolled 6-9 tile patch stays as
                   the EPICENTRE only (the camera frames it, whoever stands in it is thrown outward, the rocky ground is seeded
                   by its size across the map). spawnWeather keeps it in weather.epicentre. */
                global: true,
                duration: [1, 1],
                instant: true,
                seedTerrain: 'rocks_1',   // ⏳ 2026-10-21: the quake cracks the ground into rocky ground (was mountains)
                cracksIce: true,          // 🌋🧊💎 R12 (2026-11-07): ice under it cracks into water, a crystal vein shatters (battle.js quakeShattersGround)
                desc: 'Shakes the whole map: hits every unit on the ground at once, throws back whoever stands at the epicentre, cracks the ground into rocky ground (ice cracks into water, crystal shatters into shards), then ends.',
                onSpawnEffect(unit) {
                    return {
                        type: 'damage',
                        amount: engineRandInt(40) + 40,
                        text: `${unitDisplayName(unit)} is slammed by the Earthquake for`
                    };
                }
            },
            hurricane: {
                label: 'Hurricane',
                sky: 'wet',   // 🌦 OPPOSITE WEATHERS: a soaking rain / a freezing storm (weathersOppose)
                icon: '🌀',
                tiles: [5, 8],
                roaming: true,
                homing: true,
                homingSpeed: 2,
                displaces: true,
                displaceTiles: 3,
                duration: [3, 5],
                desc: 'Rains over the whole map, leaving everyone Wet. Its eye hunts the nearest unit (2 tiles/rnd) and hurls whoever it catches north the round it forms, then east, south, west, turning each round. -10 DEF in the eye. Floods tiles with water.',
                dmgRange: [24, 43],
                soaks: true,
                /* 🌧️ THE HURRICANE'S RAIN (mondo 2026-11-11: "during a hurricane, there is rain on the screen, but I saw some
                   grass tiles on fire ... Rain should always put out fire"): its rain falls on the whole map, as the
                   Thunderstorm's does (weatherRainIsWide), so it is rain everywhere: ground fire out, no new ground fire,
                   burning units doused, everyone Wet. Only the rain is map-wide: the eye, the fling, the -DEF and the
                   flooded trail stay where the eye is (it is NOT `global`). */
                rainWide: true,
                seedTerrain: 'water',
                statMod: {
                    def: -10
                },
                homingDamage(unit) {
                    return {
                        amount: engineRandInt(20) + 24,
                        text: `${unitDisplayName(unit)} is hurled by the Hurricane for`
                    };
                }
            },
            bloodRain: {
                label: 'Blood Rain',
                sky: 'wet',   // 🌦 OPPOSITE WEATHERS: a soaking rain / a freezing storm (weathersOppose)
                icon: '🩸',
                tiles: [5, 8],
                roaming: true,
                global: true,
                duration: [3, 5],
                desc: 'Falls over the whole map. Damages Divine, heals Unholy. Leaves everyone in the downpour Wet. Leaves pools of blood.',
                soaks: true,
                seedTerrain: 'blood',   // 🩸 2026-10-21: the Blood Pool (was water)
                onTurnEffect(unit) {
                    const isDivine = (unit.types || []).includes('divine');
                    const isUnholy = (unit.types || []).includes('unholy');
                    if (isDivine) return {
                        type: 'damage',
                        amount: engineRandInt(24) + 24,
                        text: `${unitDisplayName(unit)} is burned by Blood Rain for`
                    };
                    if (isUnholy) return {
                        type: 'heal',
                        hpAmount: engineRandInt(24) + 16,
                        mpAmount: engineRandInt(10) + 5,
                        text: `Blood Rain restores ${unitDisplayName(unit)}.`
                    };
                    return null;
                }
            },
            drought: {
                label: 'Drought',
                sky: 'dry',   // 🌦 OPPOSITE WEATHERS: it dries the water, blood and ice / drifts desert (weathersOppose)
                icon: '☀',
                tiles: [7, 10],
                roaming: true,
                global: true,
                duration: [4, 6],
                desc: 'Bakes the whole map: dries up the water, blood and ice spells and storms left behind and bakes the land into desert. Dries out Wet units. Ground fire spreads faster and burns longer. Healing 50% effective. Scorches planted seeds.',
                healMult: 0.5,
                seedTerrain: 'desert',
                evaporates: true
            },

            solarFlare: {
                label: 'Solar Flare',
                icon: '☄',
                tiles: [4, 7],
                roaming: false,
                global: true,   // ☀ THE WHOLE MAP (mondo 2026-12-23: "i dont like how solar flare is just a little zone of tiles, it doesnt really make sense"): the sun lights every tile
                duration: [3, 5],
                seedTerrain: 'scorched',   // ⏳ 2026-10-21: "Scorches the earth" now leaves Scorched ground (was desert)
                heats: true,   // ☀ R2 (2026-11-07): heat — thaws the Frozen, melts the ice, dries the Wet under it (heatUnderWeather)
                desc: 'Bathes the whole map in sunlight: damages Tech, +8 ATK to Divine. Scorches the earth. Its heat thaws the Frozen, melts ice and dries the Wet.',
                onTurnEffect(unit) {
                    const isTech = (unit.types || []).includes('tech');
                    if (isTech) return {
                        type: 'damage',
                        amount: engineRandInt(24) + 16,
                        text: `${unitDisplayName(unit)} is scorched by Solar Flare for`
                    };
                    return null;
                },
                conditionalStatMod(unit) {
                    return (unit.types || []).includes('divine') ? {
                        atk: 8
                    } : {};
                }
            },
            thunderstorm: {
                label: 'Thunderstorm',
                sky: 'wet',   // 🌦 OPPOSITE WEATHERS: a soaking rain / a freezing storm (weathersOppose)
                icon: '⛈',
                tiles: [4, 7],
                roaming: true,
                homing: true,
                homingSpeed: 2,
                global: true,
                duration: [3, 4],
                desc: 'Rains over the whole map, leaving everyone Wet. Its eye hunts the nearest unit (2 tiles/rnd) and strikes with lightning, deadly to the Wet. -5 DEF in the eye. Leaves puddles.',
                element: 'lightning',
                soaks: true,
                seedTerrain: 'water',
                dmgRange: [32, 63],
                statMod: {
                    def: -5
                },
                homingDamage(unit) {
                    return {
                        amount: engineRandInt(32) + 32,
                        text: `${unitDisplayName(unit)} is struck by lightning for`
                    };
                }
            },
            tesseractStorm: {
                label: 'Tesseract Storm',
                icon: '🔷',
                tiles: [5, 8],
                roaming: true,
                global: true,
                duration: [3, 5],
                desc: 'Geometry rains over the whole map, shredding non-Anomaly units. +10 M ATK to Anomaly, -8 DEF to Tech.',
                conditionalStatMod(unit) {
                    const types = unit.types || [];
                    const mods = {};
                    if (types.includes('anomaly')) mods.int = 10;
                    if (types.includes('tech'))    mods.def = -8;
                    return mods;
                },
                onTurnEffect(unit) {
                    const isAnomaly = (unit.types || []).includes('anomaly');
                    if (isAnomaly) return {
                        type: 'heal',
                        hpAmount: 0,
                        mpAmount: engineRandInt(12) + 8,
                        text: `${unitDisplayName(unit)} resonates with the Tesseract Storm.`
                    };
                    if (engineRng() < 0.45) return {
                        type: 'damage',
                        amount: engineRandInt(20) + 16,
                        text: `${unitDisplayName(unit)} is struck by a geometric shard for`
                    };
                    return null;
                }
            },
            blizzard: {
                label: 'Blizzard',
                sky: 'wet',   // 🌦 OPPOSITE WEATHERS: a soaking rain / a freezing storm (weathersOppose)
                icon: '🌨',
                tiles: [4, 6],
                roaming: true,
                homing: true,
                homingSpeed: 2,
                duration: [3, 4],
                desc: 'Hunts the nearest unit (2 tiles/rnd), freezing a trail of ice; batters and blinds whoever it catches — worse if Frozen. -8 DEF in the eye.',
                element: 'cold',
                statMod: {
                    def: -8
                },
                convertTerrain: 'ice',
                blinds: 2,
                dmgRange: [15, 24],   // a Frozen body takes about twice
                dmgSparesType: 'anomaly',
                homingDamage(unit) {
                    const isAnomaly = (unit.types || []).includes('anomaly');
                    if (!isAnomaly) {
                        // 🧊 A Frozen victim can't brace or shelter — the
                        // whiteout batters them roughly twice as hard.
                        const frozenSolid = !!(unit.status && (unit.status.frozen | 0) > 0);
                        return {
                            amount: (engineRandInt(10) + 15) + (frozenSolid ? engineRandInt(10) + 15 : 0),
                            text: frozenSolid
                                ? `${unitDisplayName(unit)} is frozen helpless as the Blizzard batters them for`
                                : `${unitDisplayName(unit)} is battered by the Blizzard for`
                        };
                    }
                    return null;
                }
            },
            sandstorm: {
                label: 'Sandstorm',
                sky: 'dry',   // 🌦 OPPOSITE WEATHERS: it dries the water, blood and ice / drifts desert (weathersOppose)
                icon: '🏜',
                tiles: [5, 7],
                roaming: true,
                homing: true,
                homingSpeed: 2,
                duration: [3, 5],
                desc: 'Hunts the nearest unit (2 tiles/rnd); scours non-Humans it catches and dries out the Wet. -5 VISION in the eye. Drifts sand into desert.',
                seedTerrain: 'desert',   // ⏳ 2026-10-21: the sand it carries piles up where it passes
                dmgRange: [20, 29],
                dmgSparesType: 'human',
                statMod: {
                    vision: -5
                },
                homingDamage(unit) {
                    const isHuman = (unit.types || []).includes('human');
                    if (!isHuman) return {
                        amount: engineRandInt(10) + 20,
                        text: `${unitDisplayName(unit)} is scoured by the Sandstorm for`
                    };
                    return null;
                }
            }
        };
        // ⚡ One storm lightning strike (thunderstorm per-turn tick + homing
        // strike): close CRACK on the bolt, distant rumble rolling in behind
        // it (SFX_AUDIT §1/§5). Global + argument-pure so online.js can relay
        // it and the guest sees the bolt too (RULE #2).
        window.playStormLightningFx = function (x, y) {
            if (!window.ThreeLightning) return;
            if ((state.devAutoSim && !state._devSimShowAnims) || state._aiTurbo) return;
            if (typeof playSfx === 'function') {
                playSfx('lightningStrike');
                window.setTimeout(() => playSfx('thunderRumble'),
                    450 + Math.floor(Math.random() * 350));
            }
            ThreeLightning.strikeFromSky(x, y, {
                durationMs: 300,
                segments: 14,
                jitter: 0.3,
                branchChance: 0.35,
                branchDepth: 1,
                coreWidth: 6,
                glowWidth: 18,
                skyHeight: 650,
            });
        };

        const WEATHER_KEYS = Object.keys(WEATHER_REGISTRY);
        const WEATHER_SPAWN_ROUND = 2;
        const WEATHER_SPAWN_CHANCE = 0.42;
        const WEATHER_MAX_ACTIVE = 2;

        /* 🌦 OPPOSITE WEATHERS NEVER SHARE THE SKY (2026-11-07, the elements playtest E1/E2: Thunderstorm + Drought, then
           Thunderstorm + Sandstorm + Blood Rain, all up at once and all ticking; mondo's 10-29 weathers-together card,
           its recommended option). A weather's `sky` names its side: 'dry' (the Drought dries the water, blood and ice;
           the Sandstorm drifts the desert) against 'wet' (a rain that soaks; the Blizzard's ice). The natural roll never
           forms a weather opposite to one up (spawnWeather, a dungeon floor's sky); a cast weather is the newer one and
           drives the opposite one off on the spot (battle.js summonWeather); tickWeather settles any pair left, the
           newer one staying. The weather that leaves takes its rules with it (its heal cut, its rain, its eye). */
        /* 🌧 ONE WET WEATHER AT A TIME (mondo 2026-11-10, open rule 11 "B": "a new rain replaces the one up"): two
           DIFFERENT wet weathers (Thunderstorm, Hurricane, Blood Rain, Blizzard) no longer share the sky either. They
           ride the same three paths as the opposites: a cast one drives the wet one up off, the natural roll never forms
           a second one, tickWeather settles a leftover pair (the newer stays). The SAME weather cast again still renews
           the one up (battle.js summonWeather). Two dry weathers may still stand together. */
        function weathersOppose(a, b) {
            const da = WEATHER_REGISTRY[a], db = WEATHER_REGISTRY[b];
            if (!(da && db && da.sky && db.sky)) return false;
            return da.sky !== db.sky || (da.sky === 'wet' && a !== b);
        }
        function weatherOpposedUp(type) {
            return (state.activeWeather || []).filter(w => w && weathersOppose(w.type, type));
        }
        /* the newer weather `type` drives off every opposite one up; returns the weathers it ended */
        function driveOffOpposedWeathers(type) {
            const off = weatherOpposedUp(type);
            if (!off.length) return off;
            const nDef = WEATHER_REGISTRY[type];
            state.activeWeather = state.activeWeather.filter(w => !off.includes(w));
            for (const w of off) {
                const def = WEATHER_REGISTRY[w.type];
                addLog(`The ${def.label} ${def.icon} is driven off by the ${nDef.label} ${nDef.icon}.`);
            }
            return off;
        }
        /* any opposite pair still up (an older board, a path that pushed one in): the later one in the list is the newer
           one and stays */
        function settleOpposedWeathers() {
            const list = state.activeWeather || [];
            if (list.length < 2) return;
            for (let i = list.length - 1; i >= 0; i--) {
                const w = list[i];
                if (!w || !state.activeWeather.includes(w)) continue;
                const older = state.activeWeather.slice(0, state.activeWeather.indexOf(w)).filter(o => o && weathersOppose(o.type, w.type));
                if (!older.length) continue;
                const nDef = WEATHER_REGISTRY[w.type];
                state.activeWeather = state.activeWeather.filter(o => !older.includes(o));
                for (const o of older) {
                    const def = WEATHER_REGISTRY[o.type];
                    addLog(`The ${def.label} ${def.icon} is driven off by the ${nDef.label} ${nDef.icon}.`);
                }
            }
        }
        window.weathersOppose = weathersOppose;
        window.weatherOpposedUp = weatherOpposedUp;
        window.driveOffOpposedWeathers = driveOffOpposedWeathers;

        function checkFallDamage() {}
        function canFlyToSky() { return false; }
        function canDescendUnderground() { return false; }
        function canReturnToGround() { return false; }
        function unitHasSpelunkingGear() { return false; }
        function getEntranceAt() { return null; }
        function switchToFloor() {}
        function transitionUnitToFloor() { return false; }

        const FLOOR_IDS = ['earth', 'above', 'below'];
        const FLOOR_LABELS = { earth: '🌍 Earth', above: '🔼 Above', below: '🔽 Below', ground: '🌍 Earth', sky: '🔼 Above', underground: '🔽 Below' };
        const UNDERGROUND_RACES = [];

        function getSectionForRow(y) {

            if (!MAP_HAS_FLOORS) return 'earth';
            if (MAP_SECTIONS.above && y <= MAP_SECTIONS.above.endRow) return 'above';
            if (MAP_SECTIONS.buffer1 && y === MAP_SECTIONS.buffer1.row) return 'buffer';
            if (y <= MAP_SECTIONS.earth.endRow) return 'earth';
            if (MAP_SECTIONS.buffer2 && y === MAP_SECTIONS.buffer2.row) return 'buffer';
            if (MAP_SECTIONS.below) return 'below';
            return 'earth';
        }
        function getSectionForTile(x, y) {

            if (state.zoneMap && state.zoneMap[y] && state.zoneMap[y][x]) {
                const z = state.zoneMap[y][x];
                if (z === 'sanctuary' || z === 'tower') return 'earth';
                if (z === 'passage') return 'earth';
                if (z === 'water_border' || z === 'lava_border') return 'buffer';
                if (z === 'nexus') {

                    const obj = state.boardObjects?.[y]?.[x];
                    if (obj === 'nexus_sky') return 'above';
                    if (obj === 'nexus_cave') return 'below';

                    const t = state.boardTerrain?.[y]?.[x];
                    if (t === 'nexus_sky') return 'above';
                    if (t === 'nexus_cave') return 'below';
                    return 'earth';
                }
                return z;
            }
            return getSectionForRow(y);
        }
        function getSectionForUnit(unit) {
            return getSectionForTile(unit.x, unit.y);
        }
        function isBarrierRow(y) {
            return BARRIER_ROWS.includes(y);
        }

        function findNearestPassableTile(cx, cy, forUnit) {

            const visited = new Set([posKey(cx, cy)]);
            const queue = [{
                x: cx,
                y: cy,
                d: 0
            }];
            while (queue.length) {
                const cur = queue.shift();
                for (const [dx, dy] of [
                        [1, 0],
                        [-1, 0],
                        [0, 1],
                        [0, -1],
                        [1, 1],
                        [1, -1],
                        [-1, 1],
                        [-1, -1]
                    ]) {
                    const nx = cur.x + dx,
                        ny = cur.y + dy;
                    const key = posKey(nx, ny);
                    if (!isInside(nx, ny) || visited.has(key)) continue;
                    visited.add(key);
                    if (unitCanTraverse(forUnit, nx, ny) && !unitAt(nx, ny)) {
                        return {
                            x: nx,
                            y: ny
                        };
                    }
                    if (cur.d < 20) queue.push({
                        x: nx,
                        y: ny,
                        d: cur.d + 1
                    });
                }
            }
            return null;
        }

        /* THE FALL'S NUMBER, read without side effects (the forecast: forced-movement playtest 2026-11-07 K2, Gravity Well's
           yank and a shove off a ledge fell for damage the forecast never showed): applyFallDamage's own math for a body
           landing at (x, y) — 0 when it takes nothing (a flyer's own landing, under the grace, low gravity, a liquid). */
        function fallDamageFor(unit, fromZ, toZ, opts, x, y) {
            if (!unit || unit.dead) return 0;
            const _forced = !!(opts && opts.forced);
            if (!_forced && typeof canFly === 'function' && canFly(unit)) return 0;
            const FALL_THRESHOLD = _forced ? 1 : ((typeof FALL_DAMAGE_THRESHOLD !== 'undefined') ? FALL_DAMAGE_THRESHOLD : 3);
            const drop = (fromZ ?? 0) - (toZ ?? 0);
            if (drop < FALL_THRESHOLD) return 0;
            const lx = (x != null) ? x : unit.x, ly = (y != null) ? y : unit.y;
            const _gravField = (typeof getGravityFieldAt === 'function') ? getGravityFieldAt(lx, ly) : null;
            if (_gravField === 'weak') return 0;
            let _splash = null;
            if (typeof liquidFamilyOf === 'function' && typeof getTerrainAt === 'function') _splash = liquidFamilyOf(getTerrainAt(lx, ly));
            if (!_splash && typeof getLiquidFlowAt === 'function') { const _fl = getLiquidFlowAt(lx, ly); if (_fl) _splash = _fl.t; }
            if (_splash) return 0;
            const FALL_PCT = (typeof FALL_DAMAGE_PCT_PER_LEVEL !== 'undefined') ? FALL_DAMAGE_PCT_PER_LEVEL : 0.05;
            const _wMult = (typeof getUnitFallDamageMult === 'function') ? getUnitFallDamageMult(unit) : 1.0;
            const _zEarthMult = (typeof isEarthZodiacActive === 'function' && isEarthZodiacActive()) ? 1.5 : 1;
            const _gravMult = _gravField === 'super' ? 3 : 1;
            return Math.max(1, Math.round((unit.maxHp || 100) * FALL_PCT * (drop - (FALL_THRESHOLD - 1)) * _wMult * _zEarthMult * _gravMult));
        }
        window.fallDamageFor = fallDamageFor;

        function applyFallDamage(unit, fromZ, toZ, logPrefix, opts) {
            if (!unit || unit.dead) return 0;
            // 🪝 FORCED groundings (Anchor, Gravity Well, Lasso, Stasis Beam,
            // Gravity Crush — opts.forced) are the one case a FLYER takes fall
            // damage: being slammed out of the sky is not a controlled landing.
            // The grace threshold drops to 1 too — every level of the yank
            // counts, where a voluntary hop-down forgives the first 2.
            const _forced = !!(opts && opts.forced);
            if (!_forced && typeof canFly === 'function' && canFly(unit)) return 0;
            const FALL_THRESHOLD = _forced ? 1
                : ((typeof FALL_DAMAGE_THRESHOLD !== 'undefined') ? FALL_DAMAGE_THRESHOLD : 3);
            const drop = (fromZ ?? 0) - (toZ ?? 0);
            if (drop < FALL_THRESHOLD) return 0;
            // 🌌 Low Gravity field (2026-07-17): landing inside the zone erases
            // fall damage entirely — everyone floats down like a feather.
            const _gravField = (typeof getGravityFieldAt === 'function') ? getGravityFieldAt(unit.x, unit.y) : null;
            if (_gravField === 'weak') {
                addLog(`🌫 ${unitDisplayName(unit)} drifts down ${drop} levels — the low gravity cushions the fall!`);
                if (typeof showFloatingTextForUnit === 'function') {
                    showFloatingTextForUnit(unit, '🌫 FEATHER FALL', 'heal', { durationMs: 900 });
                }
                return 0;
            }
            // 💦 Liquid landing (2026-07-14): splashing down into ANY liquid —
            // water, deep water, a poison bog, black ooze/oil, lava, or even the
            // shallow spread-flow at a pool's edge (map.js getLiquidFlowAt) —
            // breaks the fall completely. Lava/deep-water hazards still bite via
            // their own terrain effects; this only negates the impact damage.
            let _splash = null;
            if (typeof liquidFamilyOf === 'function' && typeof getTerrainAt === 'function') {
                _splash = liquidFamilyOf(getTerrainAt(unit.x, unit.y));
            }
            if (!_splash && typeof getLiquidFlowAt === 'function') {
                const _fl = getLiquidFlowAt(unit.x, unit.y);
                if (_fl) _splash = _fl.t;
            }
            if (_splash) {
                const _splashName = _splash === 'lava' ? 'molten lava'
                    : _splash === 'oil' ? 'black ooze'
                    : _splash === 'poison' ? 'bog' : 'water';
                const _splashIcon = _splash === 'lava' ? '🌋' : _splash === 'oil' ? '🛢️' : _splash === 'poison' ? '☠️' : '💦';   // E5: no water drop on a lava fall
                addLog(`${_splashIcon} ${unitDisplayName(unit)} falls ${drop} levels — but the ${_splashName} breaks the fall!`);
                if (typeof showFloatingTextForUnit === 'function') {
                    showFloatingTextForUnit(unit, '💦 SPLASH!', 'heal', { durationMs: 900 });
                }
                return 0;
            }
            // Level 100: fall damage is percent-of-max-HP (5% per level fallen
            // beyond the grace threshold — same knob as battle.js
            // FALL_DAMAGE_PCT_PER_LEVEL), so a 3-level drop stings identically
            // whether the unit has 550 HP or 15,000.
            const FALL_PCT = (typeof FALL_DAMAGE_PCT_PER_LEVEL !== 'undefined') ? FALL_DAMAGE_PCT_PER_LEVEL : 0.05;
            // ⚖️ RACE_PHYSIQUE (2026-07-07): mass scales the landing. A fairy
            // drifts down at half damage; a golem craters at ×1.25; a kaiju
            // hits like a falling building (×1.5). Flyers stay exempt above.
            const _wMult = (typeof getUnitFallDamageMult === 'function') ? getUnitFallDamageMult(unit) : 1.0;
            // ⛰ Earth trine: gravity sides with the reigning earth sign — every
            // fall hits ×1.5 (yours too; mind the ledges under Taurus). Dig a
            // pit or shove someone off a tower while the earth signs rule.
            const _zEarthMult = (typeof isEarthZodiacActive === 'function' && isEarthZodiacActive()) ? 1.5 : 1;
            // 🕳 Super Gravity field (2026-07-17): landing inside Gravity Crush
            // hits 3× harder — the field does the shoving for you.
            const _gravMult = _gravField === 'super' ? 3 : 1;
            const dmg = Math.max(1, Math.round((unit.maxHp || 100) * FALL_PCT * (drop - (FALL_THRESHOLD - 1)) * _wMult * _zEarthMult * _gravMult));
            const prefix = logPrefix || '';
            const _wNote = (_wMult > 1 ? ' Their sheer mass makes it worse!' : (_wMult < 1 ? ' Their light frame softens the landing.' : ''))
                + (_zEarthMult > 1 ? ' ⛰ The earth sign drags them down hard!' : '')
                + (_gravMult > 1 ? ' 🕳 The crushing gravity triples the impact!' : '');
            /* ONE FALL, ONE LINE (playtest 2026-10-28: "Fall: Martian falls 4 levels and takes 95 damage!" then "Fall
               damage: Martian takes 95 HP damage."): the hit writes the one line, "Fall: Martian falls 4 levels for 95 HP
               damage.", with the mass / earth sign / gravity notes after it (battle.js ONE CAST, ONE LINE sink). */
            if (typeof _multiHitLogSink === 'function') {
                const _fSink = _multiHitLogSink();
                _fSink.last = true;
                _fSink.note = _wNote.trim();
                applyDamageToUnit(unit, dmg, `${prefix}${_ctName(unit)} falls ${drop} levels for`, { ignoreArmor: true, logSink: _fSink });
                _multiHitLogFlush(_fSink);
            } else {
                addLog(`${prefix}${unitDisplayName(unit)} falls ${drop} levels and takes ${dmg} damage!${_wNote}`);
                applyDamageToUnit(unit, dmg, `Fall damage: `, { ignoreArmor: true });
            }
            /* 🧊💥 ICE SHATTER, the hard landing (2026-10-23, mondo): a body an enemy sends crashing onto ice breaks it
               into water (battle.js shatterIceAt). Your own jumps and walks off a ledge leave it whole. */
            if (opts && opts.byEnemy && typeof shatterIceAt === 'function' && shatterIceAt(unit.x, unit.y)) {
                addLog(`🧊 ${unitDisplayName(unit)} crashes through the ice!`);
            }
            // Enemy-caused falls (knockbacks, pulls, tremor pits — callers tag
            // opts.byEnemy) flail on the way down (MAL Fall3 via battle.js
            // triggerFallAnim); voluntary drops (move/jump) stay quiet.
            if (opts && opts.byEnemy && !unit.dead && typeof triggerFallAnim === 'function') {
                triggerFallAnim(unit);
            }
            return dmg;
        }

        /* Pure preview twin of applyFallDamage — same threshold, splash-landing,
           physique and zodiac rules, but NO side effects. Drives the jump-tile
           drop warning (ui.js paints damaging landings hazard-crimson), so what
           the overlay predicts is exactly what the landing will deal. atX/atY
           are the LANDING coordinates (applyFallDamage reads unit.x/y because
           the unit has already moved when it runs). Keep the two in lockstep. */
        function predictFallDamage(unit, fromZ, toZ, atX, atY) {
            if (!unit || unit.dead) return 0;
            if (typeof canFly === 'function' && canFly(unit)) return 0;
            const FALL_THRESHOLD = (typeof FALL_DAMAGE_THRESHOLD !== 'undefined') ? FALL_DAMAGE_THRESHOLD : 3;
            const drop = (fromZ ?? 0) - (toZ ?? 0);
            if (drop < FALL_THRESHOLD) return 0;
            const _x = (atX ?? unit.x), _y = (atY ?? unit.y);
            // Gravity fields (2026-07-17) — mirror applyFallDamage: weak = no
            // damage, super = ×3, keyed on the LANDING tile.
            const _gravField = (typeof getGravityFieldAt === 'function') ? getGravityFieldAt(_x, _y) : null;
            if (_gravField === 'weak') return 0;
            let _splash = null;
            if (typeof liquidFamilyOf === 'function' && typeof getTerrainAt === 'function') {
                _splash = liquidFamilyOf(getTerrainAt(_x, _y));
            }
            if (!_splash && typeof getLiquidFlowAt === 'function') {
                const _fl = getLiquidFlowAt(_x, _y);
                if (_fl) _splash = _fl.t;
            }
            if (_splash) return 0;
            const FALL_PCT = (typeof FALL_DAMAGE_PCT_PER_LEVEL !== 'undefined') ? FALL_DAMAGE_PCT_PER_LEVEL : 0.05;
            const _wMult = (typeof getUnitFallDamageMult === 'function') ? getUnitFallDamageMult(unit) : 1.0;
            const _zEarthMult = (typeof isEarthZodiacActive === 'function' && isEarthZodiacActive()) ? 1.5 : 1;
            const _gravMult = _gravField === 'super' ? 3 : 1;
            return Math.max(1, Math.round((unit.maxHp || 100) * FALL_PCT * (drop - (FALL_THRESHOLD - 1)) * _wMult * _zEarthMult * _gravMult));
        }

        const BLOWBACK_DAMAGE = 3;

        /* A blast throws `unit` one tile away from (sourceX, sourceY) — 🧭 THE FORCED MOVE (2026-10-18): through the
           shared slide (battle.js resolveForcedSlide: weight, walls and rebounds, bowling pins, breaches, falls and the
           landing's chain with the blast's heading). A body ON the source tile is thrown the opposite way it faces
           (it used to be a random way). opts.dir {dx, dy} names the heading outright; opts.noAnim / noChain: the caller
           animates / resolves the landing itself. Bombs and storms throw by their own rules (battle.js bombKnockDir,
           vortexFlingDir); the earthquake's shove lands here. */
        function applyBlowback(unit, sourceX, sourceY, logPrefix, opts) {
            opts = opts || {};
            if (!unit || unit.dead) return null;
            const G = window.GAME || {};
            const fromX = unit.x, fromY = unit.y;
            let dx, dy;
            if (opts.dir && (opts.dir.dx || opts.dir.dy)) { dx = Math.sign(opts.dir.dx); dy = Math.sign(opts.dir.dy); }
            else {
                dx = Math.sign(unit.x - sourceX); dy = Math.sign(unit.y - sourceY);
                if (!dx && !dy) {
                    const f = (typeof G.forcedBackDir === 'function') ? G.forcedBackDir(unit) : { dx: 0, dy: -1 };
                    dx = f.dx; dy = f.dy;
                }
            }
            const dist = (typeof getUnitPushDistance === 'function') ? getUnitPushDistance(unit, 1) : 1;
            if (!(dist > 0)) {
                addLog(`${logPrefix || ''}${unitDisplayName(unit)} is far too massive to be blown back!`);
                return null;
            }
            if (typeof G.resolveForcedSlide !== 'function') return null;
            const res = G.resolveForcedSlide(unit, dx, dy, dist, {
                label: logPrefix || '', perStepMs: 200, delayMs: opts.noAnim ? 0 : 300,
                animate: !opts.noAnim, noChain: !!opts.noChain
            });
            const pushed = unit.x !== fromX || unit.y !== fromY;
            if (pushed) {
                addLog(`${logPrefix || ''}${unitDisplayName(unit)} is blown back from ${coordLabel(fromX, fromY)} to ${coordLabel(unit.x, unit.y)}!`);
                if (BLOWBACK_DAMAGE > 0 && !unit.dead) {
                    applyDamageToUnit(unit, BLOWBACK_DAMAGE, `Blowback impact: `, { ignoreArmor: true, scaleByTargetLevel: true });
                }
            }
            return { pushed, fromX, fromY, toX: unit.x, toY: unit.y, dirX: res ? res.dirX : dx, dirY: res ? res.dirY : dy };
        }

        function applyAreaBlowback(centerX, centerY, tiles, ownerPlayer, logPrefix) {
            const results = [];
            if (!Array.isArray(tiles) || !tiles.length) return results;

            const seen = new Set();
            const targets = [];
            for (const tile of tiles) {
                if (!tile || !Number.isFinite(tile.x) || !Number.isFinite(tile.y)) continue;
                const target = unitAt(tile.x, tile.y);
                if (!target || target.dead || seen.has(target.id)) continue;

                if (ownerPlayer != null && sidesAllied(target.player, ownerPlayer)) continue;
                seen.add(target.id);
                targets.push(target);
            }

            for (const target of targets) {
                if (!target || target.dead) continue;
                const result = applyBlowback(target, centerX, centerY, logPrefix);
                if (result) results.push(result);
            }
            return results;
        }

        function rollWeatherTiles(tileRange, preferredTerrain, ignoresTerrain) {
            const count = tileRange[0] + engineRandInt(tileRange[1] - tileRange[0] + 1);
            const size = bw(),
                sizeH = bh();

            let candidates = [];
            if (preferredTerrain) {
                for (let y = 0; y < sizeH; y++) {
                    for (let x = 0; x < size; x++) {
                        const t = getTerrainAt(x, y);
                        if (preferredTerrain === 'mountain') {

                            if (t !== 'mountain') {
                                const dirs = [
                                    [0, 1],
                                    [0, -1],
                                    [1, 0],
                                    [-1, 0]
                                ];
                                const nearMtn = dirs.some(([dx, dy]) => {
                                    const nx = x + dx,
                                        ny = y + dy;
                                    return nx >= 0 && nx < size && ny >= 0 && ny < sizeH && getTerrainAt(nx, ny) === 'mountain';
                                });
                                if (nearMtn) candidates.push({
                                    x,
                                    y
                                });
                            }
                        } else if (t === preferredTerrain) {
                            candidates.push({
                                x,
                                y
                            });
                        }
                    }
                }
            }

            let sx, sy;
            if (candidates.length > 0) {
                const seed = candidates[engineRandInt(candidates.length)];
                sx = seed.x;
                sy = seed.y;
            } else {
                sx = engineRandInt(size);
                sy = engineRandInt(sizeH);
            }
            /* THE WHOLE PLANET IS THE BOARD: the frame's four corners are no ground at all (battle.js planetBlankAt) */
            const _plBlank = (typeof window !== 'undefined' && typeof window.planetBlankAt === 'function') ? window.planetBlankAt : null;
            if (_plBlank) for (let i = 0; i < 16 && _plBlank(sx, sy); i++) { sx = engineRandInt(size); sy = engineRandInt(sizeH); }

            const tiles = [{
                x: sx,
                y: sy
            }];
            const seen = new Set([posKey(sx, sy)]);
            let attempts = 0;
            const maxAttempts = count * 20;
            while (tiles.length < count && attempts < maxAttempts) {
                attempts++;
                const base = tiles[engineRandInt(tiles.length)];
                const dirs = [
                    [0, 1],
                    [0, -1],
                    [1, 0],
                    [-1, 0]
                ];
                const [dx, dy] = dirs[engineRandInt(4)];
                const nx = base.x + dx,
                    ny = base.y + dy;
                if (nx >= 0 && nx < size && ny >= 0 && ny < sizeH && !seen.has(posKey(nx, ny))) {

                    if (!ignoresTerrain && getTerrainAt(nx, ny) === 'mountain') continue;
                    if (_plBlank && _plBlank(nx, ny)) continue;
                    tiles.push({
                        x: nx,
                        y: ny
                    });
                    seen.add(posKey(nx, ny));
                }
            }
            return tiles;
        }

        function rollWeatherDirection() {
            const dirs = [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
                [1, 1],
                [1, -1],
                [-1, 1],
                [-1, -1]
            ];
            return dirs[engineRandInt(dirs.length)];
        }

        /* MAP-WIDE WEATHER (mondo 2026-10-15): a def with `global: true` (Blood Rain, Drought, Tesseract Storm,
           Thunderstorm) covers the whole board instead of a drifting patch. A plain global weather carries every
           board tile in w.tiles (so every tile reader still works) and never drifts; a global HOMING storm
           (Thunderstorm) keeps its single hunting eye in w.tiles while its rain falls on every tile. */
        function weatherDefIsGlobal(w) {
            const def = w && WEATHER_REGISTRY[w.type];
            return !!(def && (def.global || w.global));
        }
        function allWeatherBoardTiles() {
            const out = [];
            const size = bw(), sizeH = bh();
            for (let y = 0; y < sizeH; y++) for (let x = 0; x < size; x++) out.push({ x, y });
            return out;
        }
        function _weatherInBoard(x, y) {
            return x >= 0 && y >= 0 && x < bw() && y < bh();
        }
        // The weather's own footprint: the whole board for a plain global weather, the eye for a homing storm.
        function weatherOnTile(w, x, y) {
            if (!w) return false;
            const def = WEATHER_REGISTRY[w.type];
            if (def && weatherDefIsGlobal(w) && !def.homing) return _weatherInBoard(x, y);
            return !!(w.tiles && w.tiles.some(t => t.x === x && t.y === y));
        }
        // Where its rain falls: the whole board for any global weather (a global homing storm's eye included).
        /* does this weather's RAIN cover the whole board? every global weather, and a storm whose def says `rainWide`
           (the Hurricane: a local eye under a map-wide rain) */
        function weatherRainIsWide(w) {
            const def = w && WEATHER_REGISTRY[w.type];
            return !!(def && (def.global || w.global || def.rainWide));
        }
        function weatherRainsOnTile(w, x, y) {
            if (!w) return false;
            if (weatherRainIsWide(w)) return _weatherInBoard(x, y);
            return !!(w.tiles && w.tiles.some(t => t.x === x && t.y === y));
        }
        window.weatherDefIsGlobal = weatherDefIsGlobal;
        window.weatherOnTile = weatherOnTile;
        window.weatherRainsOnTile = weatherRainsOnTile;
        window.weatherRainIsWide = weatherRainIsWide;
        window.allWeatherBoardTiles = allWeatherBoardTiles;

        /* ══ THE WEATHER'S TERRAIN (2026-10-15, mondo: "let's make the weather affect the terrain. I think it used to but then
           it was removed ... there was a lot of water on the map and then there was a drought. That drought should evaporate
           all that water") ══
           Restored from the old build (cut 2026-04-01): every weather with a `seedTerrain` reshapes the ground it covers —
           the rain storms (Hurricane, Thunderstorm) leave water, Drought and Solar Flare desert, the Tornado grass,
           the Earthquake mountains (2026-10-21: see WEATHER_SEED_PRIORITY below for today's rules). Same moments as before: a static weather on forming (~30% of its tiles), a moving one on
           the tiles it leaves (~60%), every one as it dissipates (~75%). A map-wide weather has no tiles to leave, so it drops
           a patch's worth on random tiles instead (a quarter of its patch each round, half on dissipating).
           Adapted to the liquids (maps-terrain-battle.md "THE LIQUIDS LIKE MINECRAFT"): weather water is a spring like any
           spell's, so a puddle overflows and runs downhill. The old priority still holds (grass < desert < water < deep water
           < mountain: a weather only paints over its own rank or lower) and the mountain cap (a quarter of the board).
           NEW: the Drought (`evaporates`) dries every water tile the fight put down — a spell's, a storm's, Great Flood's
           stack — the moment it forms and again every round it lasts; each tile goes back to what it was before
           (map.js notePaintOrigin), the flood's stacked blocks come off and whoever stood on them settles to the ground.
           The map's own lakes and rivers stay. Host-side engine work; the terrain rides the state-sync to the guest. */
        /* ⏳ 2026-10-21 (mondo: "see how weather affects terrain too and make logically consistent rules for them"):
           Tornado leaves nothing, Earthquake rocky ground, Solar Flare scorched ground, Sandstorm desert, Blood Rain blood;
           the rain storms' water washes a blood pool away, Blood Rain never turns water red; a Drought dries the
           fight's water, blood AND ice. Every weather's ground is a terrain change like a spell's: 3 rounds, then the map's
           own ground comes back (map.js state.terrainTimers); a storm passing over its own terrain again resets the 3. */
        const WEATHER_SEED_PRIORITY = { grass: 0, scorched: 0, desert: 1, water: 2, blood: 2, deep_water: 3, rocks_1: 4, mountain: 4 };
        const WEATHER_SEED_KEEP = new Set(['lava', 'chasm', 'ice', 'snow_wall', 'castle_wall', 'bridge', 'home_base',
            'tower_base', 'well', 'cave_entrance', 'cave_wall', 'descent_point', 'fog_wall', 'storm', 'sky_open',
            'healing_spring', 'cloud_gap']);
        const WEATHER_SEED_ROUND_FRAC = 0.25, WEATHER_SEED_END_FRAC = 0.5;
        function _weatherSeedOk(x, y, newTerrain) {
            if (!_weatherInBoard(x, y)) return false;
            const cur = getTerrainAt(x, y);
            if (!cur || cur === newTerrain || cur.indexOf('void') === 0) return false;
            if (WEATHER_SEED_KEEP.has(cur) || /^(barrier|cloud|nexus|sanctuary|beanstalk|mountain|tree)/.test(cur)) return false;
            const fam = liquidFamilyOf(cur), nfam = liquidFamilyOf(newTerrain);
            // lava, the bogs and oil keep their own rules; rain washes a blood pool away, blood never reddens water
            if (fam && fam !== 'water' && !(fam === 'blood' && nfam === 'water')) return false;
            if (fam === 'water' && nfam === 'blood') return false;
            const rule = getTerrainRule(cur);
            if (rule && rule.passable === false) return false;
            if ((WEATHER_SEED_PRIORITY[newTerrain] ?? 0) < (WEATHER_SEED_PRIORITY[cur] ?? 0)) return false;
            const o = getObjectAt(x, y);
            if (o) { const orule = getObjectRule(o); if (orule && !orule.cosmetic) return false; }
            const col = state.boardColumns?.[y]?.[x];
            if (col && col.some(b => b && b.roof)) return false;   // under a roof: no weather reaches it
            const _mt = state._monumentTiles;
            if (_mt && typeof _mt.has === 'function' && _mt.has(x + ',' + y)) return false;
            if (typeof fieldCellRock === 'function' && fieldCellRock(x, y)) return false;
            if (typeof fieldCellFixed === 'function' && fieldCellFixed(x, y)) return false;   // a room's doorway, water, deck, wall row
            return true;
        }
        function _weatherSeedMountainRoom(terrain) {
            const W = bw(), H = bh();
            let n = 0;
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (getTerrainAt(x, y) === terrain) n++;
            return n < Math.floor(W * H * 0.25);
        }
        function _weatherSeedTile(x, y, terrain) {
            // ⏳ a storm over its own ground again: that tile's 3 rounds start over
            if (_weatherInBoard(x, y) && getTerrainAt(x, y) === terrain && typeof refreshTerrainTimer === 'function') refreshTerrainTimer(x, y, terrain);
            if (!_weatherSeedOk(x, y, terrain)) return false;
            if ((terrain === 'mountain' || terrain === 'rocks_1') && !_weatherSeedMountainRoom(terrain)) return false;
            const ok = liquidFamilyOf(terrain) ? setTerrainSpringAt(x, y, terrain) : setTerrainAt(x, y, terrain);
            if (ok === false) return false;
            if ((liquidFamilyOf(terrain) === 'water' || liquidFamilyOf(terrain) === 'blood') && typeof extinguishTile === 'function') extinguishTile(x, y);
            return true;
        }
        // Each tile at `chance`; returns how many changed.
        function seedWeatherTerrain(def, tiles, chance) {
            if (!def || !def.seedTerrain || !tiles || !tiles.length) return 0;
            let n = 0;
            for (const t of tiles) {
                if (engineRng() > chance) continue;
                if (_weatherSeedTile(t.x, t.y, def.seedTerrain)) n++;
            }
            if (n > 0 && typeof scheduleBoardRender === 'function') scheduleBoardRender();
            return n;
        }
        // A map-wide weather: `count` random tiles of the board that can take its terrain.
        function seedWeatherTerrainRandom(def, count) {
            if (!def || !def.seedTerrain || !(count > 0)) return 0;
            const open = [];
            const W = bw(), H = bh();
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (_weatherSeedOk(x, y, def.seedTerrain)) open.push({ x, y });
            let n = 0;
            while (n < count && open.length) {
                const t = open.splice(engineRandInt(open.length), 1)[0];
                if (_weatherSeedTile(t.x, t.y, def.seedTerrain)) n++;
            }
            if (n > 0 && typeof scheduleBoardRender === 'function') scheduleBoardRender();
            return n;
        }
        // The size of the patch a weather used to cover (map-wide weather seeds by it).
        function _weatherPatchSize(w, def) {
            if (w && w.patch > 0) return w.patch;
            const r = (def && def.tiles) || [5, 8];
            return Math.round((r[0] + r[1]) / 2);
        }
        function _seedTerrainLabel(t) {
            const r = (typeof TERRAIN_RULES !== 'undefined') ? TERRAIN_RULES[t] : null;
            return (r && r.label) ? r.label.toLowerCase() : t;
        }

        // One tile of water the fight put down goes back to what it was; false for the map's own water.
        function _evaporateTile(x, y) {
            const top = getTerrainAt(x, y);
            const rec = state.paintedFrom && state.paintedFrom[x + ',' + y];
            /* ⏳ 2026-10-21: the fight's ice thaws and dries in the same heat — straight back to the map's own ground */
            if ((top === 'ice' || top === 'ice_1') && rec && rec.t !== top
                && state.terrainTimers && state.terrainTimers[x + ',' + y] && typeof revertTerrainTimer === 'function') {
                return revertTerrainTimer(x, y);
            }
            const fam = liquidFamilyOf(top);
            if (fam !== 'water' && fam !== 'blood') return false;   // 🩸 a Blood Pool dries up like water
            if (!rec || liquidFamilyOf(rec.t) === fam) return false;
            const col = state.boardColumns?.[y]?.[x];
            const h0 = getBaseHeightAt(x, y);
            // Great Flood's stack: the water blocks above where the ground stood come off
            if (col && col.length && rec.z !== null && rec.z !== undefined) {
                while (col.length > 1) {
                    const b = col[col.length - 1];
                    if (liquidFamilyOf(b.terrain) !== fam || !(b.z > rec.z)) break;
                    removeBlockAt(x, y, b.z);
                }
            }
            if (liquidFamilyOf(getTerrainAt(x, y)) === fam) {
                const zNow = getBaseHeightAt(x, y);
                const back = (zNow === rec.z && !liquidFamilyOf(rec.t) && rec.t !== 'ice') ? rec.t : liquidBedTerrainAt(x, y);
                setTerrainAt(x, y, back);
            }
            if (state.liquidSprings) delete state.liquidSprings[x + ',' + y];
            const h1 = getBaseHeightAt(x, y);
            if (h1 < h0) {
                // whoever stood on the flood settles to the ground under it
                for (const u of state.units) {
                    if (!u || u.dead || u.x !== x || u.y !== y) continue;
                    if (typeof isUnitAirborne === 'function' && isUnitAirborne(u)) continue;
                    if ((u.z ?? h0) > h1) {
                        u.z = h1;
                        if (window.RenderBus) window.RenderBus.emit('unit:moved', { unit: u, fromX: x, fromY: y });
                    }
                }
            }
            return true;
        }
        function evaporateBattleWater(def) {
            const W = bw(), H = bh();
            let n = 0, lowered = false;
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                const h0 = getBaseHeightAt(x, y);
                if (_evaporateTile(x, y)) { n++; if (getBaseHeightAt(x, y) !== h0) lowered = true; }
            }
            if (n > 0) {
                if (lowered) {
                    if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                    if (typeof invalidateTerrainChunkCache === 'function') invalidateTerrainChunkCache();
                }
                if (def) addLog(`${def.icon} The ${def.label} dries up ${n} tile${n !== 1 ? 's' : ''} of water, blood and ice.`);
                if (typeof scheduleBoardRender === 'function') scheduleBoardRender();
            }
            /* ☀ R1 DRY SKIES DRY BODIES (mondo 2026-11-07): the Drought dries the water off every Wet unit too (on forming and
               every round end) — one still standing in the map's own water, or under a rain, stays wet (battle.js _dryWetUnit) */
            if (def && def.evaporates && typeof _dryWetUnit === 'function') {
                for (const u of (state.units || [])) _dryWetUnit(u, `The ${def.label.toLowerCase()}`);
            }
            return n;
        }
        /* ☀ R2 THE SOLAR FLARE IS HEAT (mondo 2026-11-07): it scorches the earth, so under it the Frozen thaw, ice squares melt
           to water (the normal 3-round terrain timer brings them back) and the Wet dry out — the same three things Drought and
           lava do. On forming and every round end. Host-side; terrain + statuses ride the state-sync. */
        function heatUnderWeather(weather) {
            const def = weather && WEATHER_REGISTRY[weather.type];
            if (!def || !def.heats) return;
            let melted = 0;
            const cells = weatherDefIsGlobal(weather) ? allWeatherBoardTiles() : (weather.tiles || []);
            for (const t of cells) {
                if (!t || !_weatherInBoard(t.x, t.y)) continue;
                const cur = getTerrainAt(t.x, t.y);
                if ((cur === 'ice' || cur === 'ice_1') && setTerrainAt(t.x, t.y, 'water') !== false && getTerrainAt(t.x, t.y) === 'water') melted++;
            }
            for (const u of (state.units || [])) {
                if (!u || u.dead || u._dying || u.hp <= 0 || !weatherRainsOnTile(weather, u.x, u.y)) continue;
                if (typeof _thawFrozenUnit === 'function') _thawFrozenUnit(u, `The ${def.label}'s heat`);
                if (typeof _dryWetUnit === 'function') _dryWetUnit(u, `The ${def.label}'s heat`);
            }
            if (melted) {
                addLog(`${def.icon} The ${def.label}'s heat melts ${melted} tile${melted !== 1 ? 's' : ''} of ice into water.`);
                if (typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
                if (typeof scheduleBoardRender === 'function') scheduleBoardRender();
            }
        }
        window.heatUnderWeather = heatUnderWeather;
        /* 🌧️ THE RAIN ON THE GROUND (2026-10-18, mondo: "a thunderstorm started, yet there is still tiles on fire on the map.
           isnt rain supposed to put out fire? it should be immediately" + "fire spells should still work in the rain im just
           talking about grass tiles being on fire" + "same if it rains on lava"). Nothing ever asked the rain about the ground
           fire: tickBurningTiles only puts out a fire whose own tile turned to water or ice. Now a rain weather (def.soaks:
           Thunderstorm, Hurricane, Blood Rain) puts out every burning tile its rain falls on the moment it forms (fires lit
           later still burn), and hardens the lava the fight put down under it into stone (map.js lavaWaterMixOf) as it forms
           and at every round end while it rains. The map's own lava stays, as a Drought leaves the map's own lakes. Under a
           roof no rain lands. (2026-11-03: fires lit later go out too, see below.) Host-side; state.burningTiles and the terrain ride the state-sync to the guest. */
        function _rainLandsOn(w, x, y) {
            if (!weatherRainsOnTile(w, x, y)) return false;
            const col = state.boardColumns?.[y]?.[x];
            return !(col && col.some(b => b && b.roof));
        }
        function rainOnTheBoard(weather, onForm) {
            const def = weather && WEATHER_REGISTRY[weather.type];
            if (!def || !def.soaks) return;
            let doused = 0, hardened = 0;
            /* mondo 2026-11-03 ("the fire burning in the rain is definitely a bug"): not only the fires up when the rain
               forms: every round end while it rains puts out the ground fire under it too (and igniteTile no longer lights
               a tile the rain falls on, _ewRainOnTile) */
            if (state.burningTiles) {
                for (const k of Object.keys(state.burningTiles)) {
                    const f = state.burningTiles[k];
                    if (f && _rainLandsOn(weather, f.x, f.y) && typeof extinguishTile === 'function' && extinguishTile(f.x, f.y)) doused++;
                }
            }
            const W = bw(), H = bh(), pf = state.paintedFrom || {};
            for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
                if (getTerrainAt(x, y) !== 'lava') continue;
                const rec = pf[x + ',' + y];
                if (!rec || rec.t === 'lava') continue;   // the map's own lava
                if (!_rainLandsOn(weather, x, y)) continue;
                if (setTerrainAt(x, y, 'water') !== false && getTerrainAt(x, y) === 'stone') hardened++;
            }
            if (doused) addLog(`${def.icon} The ${def.label} puts out the fire on ${doused} tile${doused !== 1 ? 's' : ''}.`);
            /* 🌧️🔥 RAIN PUTS OUT BURNING UNITS (mondo 2026-11-07: "yes rain should put out burning units"): the moment the
               rain forms and at every round end, every unit it falls on — flyers too, the rain falls on them — stops
               burning (the per-turn soak below also douses the grounded) */
            if (typeof _douseBurnOnUnit === 'function') {
                for (const u of (state.units || [])) {
                    if (!u || u.dead || u._dying || !(u.status && (u.status.burn || Number(u.status.corroded || 0) > 0))) continue;
                    if (_rainLandsOn(weather, u.x, u.y)) _douseBurnOnUnit(u, `The ${def.label.toLowerCase()}`);
                }
            }
            if (hardened && typeof _invalidateBoardGrid === 'function') _invalidateBoardGrid();
            if ((doused || hardened) && typeof scheduleBoardRender === 'function') scheduleBoardRender();
        }
        window.rainOnTheBoard = rainOnTheBoard;
        /* is a soaking rain falling on this tile right now (no roof over it)? igniteTile asks before it lights the ground */
        window._ewRainOnTile = function (x, y) {
            const list = state.activeWeather;
            if (!Array.isArray(list) || !list.length) return false;
            for (const w of list) {
                const def = w && WEATHER_REGISTRY[w.type];
                if (def && def.soaks && _rainLandsOn(w, x, y)) return true;
            }
            return false;
        };

        // A weather just formed (natural or cast): a static one reshapes ~30% of its tiles; a Drought dries the water.
        function weatherTerrainOnForm(weather) {
            const def = weather && WEATHER_REGISTRY[weather.type];
            if (!def) return;
            if (def.soaks) rainOnTheBoard(weather, true);
            if (def.evaporates) evaporateBattleWater(def);
            if (def.cracksIce && typeof quakeShattersGround === 'function') quakeShattersGround(weather.tiles, def);   // 🌋 R12: the quake cracks ice + crystal
            if (def.heats) heatUnderWeather(weather);
            if (def.seedTerrain && !def.roaming && !weatherDefIsGlobal(weather)) {
                const n = seedWeatherTerrain(def, weather.tiles, 0.3);
                if (n > 0) addLog(`The ${def.label} reshapes ${n} tile${n !== 1 ? 's' : ''} into ${_seedTerrainLabel(def.seedTerrain)}.`);
            } else if (def.seedTerrain && def.instant && weatherDefIsGlobal(weather)) {
                /* 🌋 a map-wide INSTANT weather (the Earthquake) has no rounds to seed in: it cracks a patch's worth of tiles
                   across the whole map the moment it hits */
                const n = seedWeatherTerrainRandom(def, _weatherPatchSize(weather, def));
                if (n > 0) addLog(`The ${def.label} cracks ${n} tile${n !== 1 ? 's' : ''} across the map into ${_seedTerrainLabel(def.seedTerrain)}.`);
            }
        }
        window.weatherTerrainOnForm = weatherTerrainOnForm;
        window.evaporateBattleWater = evaporateBattleWater;

        /* 🌋 AN INSTANT WEATHER STRIKES (the Earthquake; natural from spawnWeather, cast from battle.js _castInstantWeather):
           picks who takes the blow on `tiles` (the whole board for a global one), the throw-back from `epicentre`, cracks the
           ground (weatherTerrainOnForm) and returns the blow for battle.js _landQuake. opts.ownerPlayer = a caster's side
           (its allies are never thrown back), opts.casterUnitId = who gets the kills. */
        function strikeInstantWeather(type, tiles, epicentre, opts) {
            opts = opts || {};
            const def = WEATHER_REGISTRY[type];
            if (!def || !tiles || !tiles.length) return null;
            const weather = opts.weather || { type, tiles, remaining: 0, id: `w_${Date.now()}_${randInt(9999)}` };
            if (def.global) weather.global = true;
            if (!(weather.patch > 0)) weather.patch = (epicentre && epicentre.length) || def.tiles[0];

            const pendingHits = [];
            if (def.onSpawnEffect) {
                const tileSet = new Set(tiles.map(t => posKey(t.x, t.y)));
                for (const unit of state.units) {
                    if (unit.dead || !tileSet.has(posKey(unit.x, unit.y))) continue;
                    if (typeof shadowRealmKey === 'function' && shadowRealmKey(unit)) continue;   // 🌑 nor a quake's first blow
                    if (typeof unitIsSpirit === 'function' && unitIsSpirit(unit)) continue;   // 👁 nor a spirit: nothing of the ground or the sky touches it
                    if (typeof wnWeatherproof === 'function' && wnWeatherproof(unit)) continue;   // ☂ THE FORECAST (2026-11-24)

                    if (typeof isUnitAirborne === 'function' && isUnitAirborne(unit)) continue;
                    const eff = def.onSpawnEffect(unit);
                    if (eff && eff.type === 'damage') {
                        pendingHits.push({ unitId: unit.id, amount: eff.amount, text: eff.text });
                    }
                }
            }
            let blowbackCenter = null;
            /* 🌋 the throw-back comes from the EPICENTRE (the rolled patch), never the board's middle: a map-wide quake
               would otherwise shove every unit on the map away from the centre */
            const _bbTiles = epicentre && epicentre.length ? epicentre : tiles;
            if (type === 'earthquake' && _bbTiles.length > 0) {
                blowbackCenter = {
                    cx: Math.round(_bbTiles.reduce((s, t) => s + t.x, 0) / _bbTiles.length),
                    cy: Math.round(_bbTiles.reduce((s, t) => s + t.y, 0) / _bbTiles.length),
                    tiles: _bbTiles.map(t => ({ x: t.x, y: t.y }))
                };
            }
            const eq = { hits: pendingHits, blowback: blowbackCenter, def, ownerPlayer: opts.ownerPlayer != null ? opts.ownerPlayer : null, casterUnitId: opts.casterUnitId != null ? opts.casterUnitId : null };
            /* pending while the ground cracks, so a shattered crystal's shards join the blow (battle.js quakeShattersGround) */
            const _prevEq = state._pendingEarthquake;
            state._pendingEarthquake = eq;
            weatherTerrainOnForm(weather);   // THE WEATHER'S TERRAIN: the quake cracks the ground into rocky ground
            if (_prevEq) state._pendingEarthquake = _prevEq; else delete state._pendingEarthquake;
            return eq;
        }
        window.strikeInstantWeather = strikeInstantWeather;

        function spawnWeather() {
            if (state.round < WEATHER_SPAWN_ROUND) return;
            /* THE TUTORIAL: a lesson without `weather: true` keeps a calm board (ui.js _tutorialLaunch sets the flag) */
            if (typeof window !== 'undefined' && window._tutWeatherOff) return;
            if ((state.activeWeather || []).length >= WEATHER_MAX_ACTIVE) return;
            if (engineRng() > WEATHER_SPAWN_CHANCE) return;

            /* 🌦 a weather that is already up never forms a second time on top of itself (PvP playtest 10-24: Solar Flare formed
               in round 2 and again in round 3, and the two ran at once) — the roll picks among the kinds not on the board */
            const _upNow = new Set((state.activeWeather || []).map(w => w && w.type));
            /* 🌦 OPPOSITE WEATHERS: nor one opposite to a weather up (a Drought never forms under a Thunderstorm) */
            let availableKeys = WEATHER_KEYS.filter(k => !_upNow.has(k) && !weatherOpposedUp(k).length);
            if (!availableKeys.length) return;
            const type = availableKeys[engineRandInt(availableKeys.length)];
            const def = WEATHER_REGISTRY[type];
            const dur = def.duration[0] + engineRandInt(def.duration[1] - def.duration[0] + 1);
            let tiles = rollWeatherTiles(def.tiles, def.preferredTerrain || null, def.ignoresTerrain);
            const epicentre = tiles.map(t => ({ x: t.x, y: t.y }));   // 🌋 the rolled patch: a map-wide quake's epicentre
            // Homing storms are a single roaming vortex tile that hunts the nearest units.
            if (def.homing && tiles.length > 1) tiles.splice(1);
            // Map-wide weather covers every tile (a global homing storm keeps its eye).
            if (def.global && !def.homing) tiles = allWeatherBoardTiles();
            const direction = (def.roaming && !def.global) ? rollWeatherDirection() : null;
            const weather = {
                type,
                tiles,
                direction,
                remaining: dur,
                id: `w_${Date.now()}_${randInt(9999)}`
            };
            if (def.global) weather.global = true;
            weather.patch = def.tiles[0] + engineRandInt(def.tiles[1] - def.tiles[0] + 1);   // THE WEATHER'S TERRAIN: a map-wide one seeds by it
            addLog(`${def.icon} ${def.label} forms on the battlefield! ${def.desc}`);

            // Remember WHERE the weather formed so the announcement banner can
            // frame it — a storm callout with the storm off-screen tells the
            // player nothing (see showAnnouncementBanner).
            state._lastWeatherSpawnTiles = ((def.global && def.instant) ? epicentre : tiles).map(t => ({ x: t.x, y: t.y }));

            if (def.instant) {
                queueAnnouncement(`${def.icon} ${def.label}`, def.desc, 'weather', { shake: 'hard' });
                state._pendingEarthquake = strikeInstantWeather(type, tiles, def.global ? epicentre : tiles, { weather });
                addLog(`The ${def.label} ${def.icon} is over as quickly as it began.`);
            } else {
                queueAnnouncement(`${def.icon} ${def.label}`, def.desc, 'weather');
                if (!state.activeWeather) state.activeWeather = [];
                weather._casterUnitId = null;
                weather.bornRound = state.round || 0;   // 🧭 a displacing storm's heading turns from this round (vortexFlingDir)
                state.activeWeather.push(weather);
                weatherTerrainOnForm(weather);
            }
        }

        function driftWeather(weather) {
            const def = WEATHER_REGISTRY[weather.type];
            // Homing storms move toward the nearest units in processHomingWeather, not by random drift.
            if (def.homing) return;
            // Map-wide weather already covers the board — nothing to drift.
            if (weatherDefIsGlobal(weather)) return;
            if (!def.roaming || !weather.direction) return;
            const size = bw(),
                sizeH = bh();

            const oldTileKeys = new Set(weather.tiles.map(t => posKey(t.x, t.y)));
            const oldTiles = weather.tiles.map(t => ({
                x: t.x,
                y: t.y
            }));

            let dx = weather.direction[0],
                dy = weather.direction[1];

            if (engineRng() < 0.45) {
                if (engineRng() < 0.5) dx += (engineRng() < 0.5 ? 1 : -1);
                else dy += (engineRng() < 0.5 ? 1 : -1);
                dx = Math.max(-1, Math.min(1, dx));
                dy = Math.max(-1, Math.min(1, dy));
            }

            const speed = engineRng() < 0.20 ? 2 : 1;
            const newTiles = weather.tiles.map(t => ({
                x: Math.max(0, Math.min(size - 1, t.x + dx * speed)),
                y: Math.max(0, Math.min(sizeH - 1, t.y + dy * speed))
            }));

            const seen = new Set();
            weather.tiles = newTiles.filter(t => {
                const k = posKey(t.x, t.y);
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
            });

            // THE WEATHER'S TERRAIN: ~60% of the tiles it moved off take its terrain
            if (def.seedTerrain) {
                const vacated = oldTiles.filter(t => !seen.has(posKey(t.x, t.y)));
                if (vacated.length) seedWeatherTerrain(def, vacated, 0.6);
            }
        }

        function applyWeatherTurnEffects(player) {
            if (!state.activeWeather || !state.activeWeather.length) return;
            /* 🌑 THE REALM LINE (11-07, Blood Rain "restores" the pair in the Shadow Realm): the sky is the board's,
               so nobody in a realm (battle.js shadowRealmKey) gets its rain, its heal or its burn */
            const units = (player ? aliveUnitsFor(player) : state.units.filter(u => !u.dead))
                .filter(u => !(typeof shadowRealmKey === 'function' && shadowRealmKey(u)))
                .filter(u => !(typeof unitIsSpirit === 'function' && unitIsSpirit(u)))   // 👁 no weather on a spirit
                .filter(u => !(typeof wnWeatherproof === 'function' && wnWeatherproof(u)));   // ☂ THE FORECAST (2026-11-24): the Weatherman's umbrella is up
            for (const weather of state.activeWeather) {
                const def = WEATHER_REGISTRY[weather.type];
                // Homing storms resolve all of their effects at end of round (processHomingWeather) —
                // except a map-wide one's rain, which soaks every grounded unit each turn.
                if (def.homing) {
                    if (!def.soaks || !weatherRainIsWide(weather)) continue;
                    for (const unit of units) {
                        if (unit.dead || unit._dying || unit.hp <= 0) continue;
                        if (typeof isUnitAirborne === 'function' && isUnitAirborne(unit)) continue;
                        if (typeof _douseBurnOnUnit === 'function') _douseBurnOnUnit(unit, `The ${def.label.toLowerCase()}`);
                        if (typeof _waterShortsOverclock === 'function') _waterShortsOverclock(unit, `The ${def.label.toLowerCase()}`);   // 💧⚙️ R9: the rain shorts the Overclock (it is Wet)
                        const _wPrevG = Number((unit.status && unit.status.wet) || 0);
                        if (_wPrevG > 0) unit.status.wet = Math.max(_wPrevG, 2);
                        else applyStatusPayload(unit, { id: 'wet', duration: 2 }, `${def.icon} ${def.label}: `, null);
                    }
                    continue;
                }
                if (!def.onTurnEffect && !def.soaks) continue;
                for (const unit of units) {
                    if (unit.dead || unit._dying || unit.hp <= 0 || !weatherOnTile(weather, unit.x, unit.y)) continue;   // the storm that downed it doesn't soak the body
                    // 🌧️ Rain-type weather soaks whoever stands in it (wet =
                    // conducts lightning, resists fire, flash-freezable) —
                    // and the downpour puts out any fire on them on the spot.
                    if (def.soaks && !(typeof isUnitAirborne === 'function' && isUnitAirborne(unit))) {
                        if (typeof _douseBurnOnUnit === 'function') _douseBurnOnUnit(unit, `The ${def.label.toLowerCase()}`);
                        if (typeof _waterShortsOverclock === 'function') _waterShortsOverclock(unit, `The ${def.label.toLowerCase()}`);   // 💧⚙️ R9: the rain shorts the Overclock (it is Wet)
                        const _wPrev = Number((unit.status && unit.status.wet) || 0);
                        if (_wPrev > 0) unit.status.wet = Math.max(_wPrev, 2);
                        else applyStatusPayload(unit, { id: 'wet', duration: 2 }, `${def.icon} ${def.label}: `, null);
                    }
                    const eff = def.onTurnEffect ? def.onTurnEffect(unit) : null;
                    if (!eff) continue;
                    if (_bufferingRoundEvents) _reBeginGroup(`${def.icon} ${def.label} → ${unitDisplayName(unit)}`);
                    if (eff.type === 'damage') {
                        const weatherCaster = weather._casterUnitId ? unitFromId(weather._casterUnitId) : null;
                        applyDamageToUnit(unit, eff.amount, `${eff.text}`, {
                            ignoreArmor: false,
                            sourceUnit: weatherCaster || undefined,
                            // Natural weather has no caster — scale by the
                            // victim's level so storms stay dangerous at L100.
                            scaleByTargetLevel: true
                        });
                        if (weather.type === 'thunderstorm') {
                            // ⚡ While round events are buffered the bolt is
                            // deferred too, so it cracks when the camera is ON
                            // the victim during the replay — not seconds early
                            // while the board is still resolving off-screen.
                            if (_bufferingRoundEvents) {
                                _rePushEvent({ type: 'lightning', x: unit.x, y: unit.y });
                            } else if (window.playStormLightningFx) {
                                window.playStormLightningFx(unit.x, unit.y);
                            }
                        }
                    } else if (eff.type === 'heal') {
                        if (eff.hpAmount) applyHealingToUnit(unit, eff.hpAmount, null, { scaleByTargetLevel: true });
                        if (eff.mpAmount) {
                            // Spell MP costs are flat at all levels, so flat
                            // MP restores stay flat too (classic JRPG Ether:
                            // huge early, modest late).
                            const mpGain = Math.min(Math.round(eff.mpAmount), Math.max(0, unit.maxMp - unit.mp));
                            if (mpGain > 0) {
                                unit.mp = Math.min(unit.maxMp, unit.mp + mpGain);
                                showFloatingTextForUnit(unit, `+${mpGain} MP`, 'mp');
                            }
                        }
                        addLog(eff.text);
                    }
                }

                if (def.convertTerrain) {
                    for (const t of weather.tiles) {
                        const terrain = getTerrainAt(t.x, t.y);
                        if (terrain && terrain !== def.convertTerrain &&
                            terrain !== 'mountain' && terrain !== 'chasm' &&
                            terrain !== 'void' && terrain !== 'lava') {
                            setTerrainAt(t.x, t.y, def.convertTerrain);
                        }
                    }
                }
            }
        }

        /* 🌪 THE STORM'S STRIKE: what a homing storm's eye does to one body it catches — the soak (hurricane,
           thunderstorm), the roll, the blind (blizzard), the lightning — but not the fling (the caller throws it:
           battle.js vortexFlingUnit). The round-end strike below and THE CHAIN's step F (a body that lands on or walks
           through the eye, mondo 2026-10-19) both hit through here, so the two can never drift. Returns true when the
           storm hurt the body. at: the tile it is struck on when that is not where it stands (a walk in passing). */
        function stormStrikeUnit(v, weather, def, at) {
            if (!v || v.dead || v._dying || v.hp <= 0 || !weather || !def) return false;
            if (typeof shadowRealmKey === 'function' && shadowRealmKey(v)) return false;   // 🌑 the storm is the board's
            if (typeof unitIsSpirit === 'function' && unitIsSpirit(v)) return false;   // 👁 no storm strikes a spirit
            if (typeof wnWeatherproof === 'function' && wnWeatherproof(v)) {   // ☂ THE FORECAST (2026-11-24): the umbrella goes up
                if (typeof window !== 'undefined' && window.ThreeVFXEffects && window.ThreeVFXEffects.fire) { try { window.ThreeVFXEffects.fire('brolly', 'wnUmbrella', { tx: v.x, ty: v.y, sx: v.x, sy: v.y }); } catch (e) {} }
                return false;
            }
            const caster = weather._casterUnitId ? unitFromId(weather._casterUnitId) : null;
            // 🌧️ Rain-bearing vortices (hurricane, thunderstorm)
            // drench whoever they sweep over — BEFORE the strike,
            // so a thunderstorm fries its own soaked victims. The
            // drenching also douses any burn on the spot.
            if (def.soaks && !(typeof isUnitAirborne === 'function' && isUnitAirborne(v))) {
                if (typeof _douseBurnOnUnit === 'function') _douseBurnOnUnit(v, `The ${def.label.toLowerCase()}`);
                if (typeof _waterShortsOverclock === 'function') _waterShortsOverclock(v, `The ${def.label.toLowerCase()}`);   // 💧⚙️ R9: the rain shorts the Overclock (it is Wet)
                const _wPrev = Number((v.status && v.status.wet) || 0);
                if (_wPrev > 0) v.status.wet = Math.max(_wPrev, 2);
                else applyStatusPayload(v, { id: 'wet', duration: 2 }, `${def.icon} ${def.label}: `, null);
            }
            /* ☀ R1: a dry sky's eye (the Sandstorm) dries out whoever it catches */
            if (def.sky === 'dry' && typeof _dryWetUnit === 'function') _dryWetUnit(v, `The ${def.label.toLowerCase()}`);
            const hit = def.homingDamage ? def.homingDamage(v) : null;
            // 🌫️ Blinding storms (blizzard): whoever the eye
            // batters staggers out snow-blind — attacks whiff 50%
            // while it lasts. Rides the same immunity as the
            // damage roll (anomaly units shrug the whiteout off).
            // THE SPELL AUDIT Batch D — `weatherStatusImmune: { blizzard: ['blind'] }` (Snowborn): this weather's status never lands.
            const _wsi = (typeof unitPassiveValue === 'function') ? unitPassiveValue(v, 'weatherStatusImmune') : null;
            const _wsiBlind = !!(_wsi && Array.isArray(_wsi[weather.type]) && _wsi[weather.type].includes('blind'));
            if (!(hit && hit.amount > 0)) return false;
            applyDamageToUnit(v, hit.amount, `${String(hit.text || '').replace(/\s+for$/, '')}: `, {
                ignoreArmor: false,
                sourceUnit: (caster && !caster.dead) ? caster : undefined,
                // Elemental storms ride the combo layer
                // (lightning fries the soaked / supercharges
                // tech; blizzard flash-freezes the wet).
                element: def.element || null,
                // Natural storms have no caster — scale by the
                // victim's level (see applyWeatherTurnEffects).
                scaleByTargetLevel: true
            });
            /* the snow-blind lands AFTER the strike (it never changed the strike's damage): a strike that kills leaves no
               status on the body (THE KILLING HIT TOO, battle.js applyStatusPayload) */
            if (def.blinds && !_wsiBlind) {
                applyStatusPayload(v, { id: 'blind', duration: def.blinds }, `${def.icon} ${def.label}: `, null);
            }
            if (weather.type === 'thunderstorm' && window.playStormLightningFx) {
                // ⚡ same crack + delayed rumble as the
                // per-turn strike above — fires live here (the
                // camera is already following the storm).
                window.playStormLightningFx(at ? at.x : v.x, at ? at.y : v.y);
            }
            /* ⛈⚡ R10 (2026-11-07): a bolt that strikes a unit standing in water / on metal arcs through it (battle.js stormBoltConducts) */
            if (def.element === 'lightning' && typeof stormBoltConducts === 'function') stormBoltConducts(v, weather, def, at, hit.amount);
            return true;
        }
        window.stormStrikeUnit = stormStrikeUnit;

        /* THE STORM CHIPS (mondo 2026-10-19: "shouldnt i see the stat change on the name plate right away?"): every
           stat a weather changes for this body where it stands now (getWeatherStatMod's read, one chip per weather), for
           the nameplate badge row (three-renderer _plateStatusBadgesHtml) and the Horologe / unit card chips (hud.js
           _hrlgStatusChips). [{ key, label, kind: 'up'|'dn', title }] */
        const _WEATHER_CHIP_STATS = [['atk', 'ATK'], ['def', 'DEF'], ['int', 'M ATK'], ['vision', 'VISION'], ['move', 'MOV'], ['rng', 'RNG']];
        function getWeatherStatChips(unit) {
            const out = [];
            if (!unit || unit.dead || !state.activeWeather || !state.activeWeather.length) return out;
            for (const w of state.activeWeather) {
                if (!weatherOnTile(w, unit.x, unit.y)) continue;
                const def = WEATHER_REGISTRY[w.type];
                if (!def) continue;
                const mods = Object.assign({}, def.statMod || {});
                if (def.conditionalStatMod) {
                    const cond = def.conditionalStatMod(unit) || {};
                    for (const k in cond) mods[k] = (mods[k] || 0) + cond[k];
                }
                for (const [k, lbl] of _WEATHER_CHIP_STATS) {
                    const n = mods[k] || 0;
                    if (!n) continue;
                    out.push({ key: 'wx-' + w.type + '-' + k, label: `${def.icon} ${lbl}${n > 0 ? '+' : ''}${n}`, kind: n > 0 ? 'up' : 'dn',
                        title: `${def.label}: ${n > 0 ? '+' : ''}${n} ${lbl} while standing in it` });
                }
            }
            return out;
        }
        window.getWeatherStatChips = getWeatherStatChips;

        // End-of-round: homing storms (tornado, hurricane, thunderstorm, blizzard, sandstorm)
        // path toward and damage their two nearest units. Runs before end-of-round healing so
        // healing always resolves last. Cast storms only hunt the caster's enemies; natural
        // storms hunt both teams.
        function processHomingWeather(onDone) {
            const finish = () => { if (onDone) onDone(); };
            if (!state.activeWeather || !state.activeWeather.length) return finish();

            const size = bw(), sizeH = bh();
            const clamp = (v, max) => Math.max(0, Math.min(max - 1, v));

            // The renderer slides each vortex toward its new tile over ~420ms. We move
            // every storm first (Phase 1), let it glide on-screen, then apply damage and
            // displacement (Phase 2) so the storm visibly arrives before anyone is hit.
            const SLIDE_MS = 480;
            const pendingStrikes = [];
            let anyMoved = false;
            // The storm the camera will focus on and follow this round (prefer
            // one that actually strikes; otherwise the first that moves).
            let focusFrom = null, focusStrike = null;
            let _followLeadMs = 0;

            // Phase 1 — advance every homing vortex to its new position. No damage yet.
            for (const weather of state.activeWeather) {
                const def = WEATHER_REGISTRY[weather.type];
                if (!def || !def.homing) continue;

                const tiles = (weather.tiles && weather.tiles.length) ? weather.tiles : null;
                if (!tiles) continue;

                // Current eye position (homing storms are a single vortex tile).
                let cx = clamp(Math.round(tiles.reduce((s, t) => s + t.x, 0) / tiles.length), size);
                let cy = clamp(Math.round(tiles.reduce((s, t) => s + t.y, 0) / tiles.length), sizeH);

                // Eligible targets: living, grounded units. Cast storms spare the caster's team.
                const caster = weather._casterUnitId ? unitFromId(weather._casterUnitId) : null;
                const candidates = state.units.filter(u => {
                    if (!u || u.dead || u._dying) return false;
                    if (typeof shadowRealmKey === 'function' && shadowRealmKey(u)) return false;   // 🌑 no eye hunts into the Shadow Realm
                    if (typeof unitIsSpirit === 'function' && unitIsSpirit(u)) return false;   // 👁 nor a spirit
                    if (typeof isUnitAirborne === 'function' && isUnitAirborne(u)) return false;
                    if (caster && sidesAllied(u.player, caster.player)) return false;
                    return true;
                });
                if (!candidates.length) {
                    weather.tiles = [{ x: cx, y: cy }];
                    continue;
                }

                // Chase the single nearest unit (Chebyshev matches 8-way storm movement).
                const cheb = (u) => Math.max(Math.abs(u.x - cx), Math.abs(u.y - cy));
                candidates.sort((a, b) => cheb(a) - cheb(b));
                const lead = candidates[0];

                // Step toward the target, up to homingSpeed tiles, recording every tile the
                // vortex sweeps through this round (start tile + each step).
                const speed = def.homingSpeed || 1;
                let nx = cx, ny = cy;
                const sweptKeys = new Set([posKey(cx, cy)]);
                const sweptTiles = [{ x: cx, y: cy }];
                for (let step = 0; step < speed; step++) {
                    if (nx === lead.x && ny === lead.y) break;
                    nx = clamp(nx + Math.sign(lead.x - nx), size);
                    ny = clamp(ny + Math.sign(lead.y - ny), sizeH);
                    const k = posKey(nx, ny);
                    if (!sweptKeys.has(k)) { sweptKeys.add(k); sweptTiles.push({ x: nx, y: ny }); }
                }
                if (nx !== cx || ny !== cy) {
                    anyMoved = true;
                    if (!focusFrom) focusFrom = { fromX: cx, fromY: cy, toX: nx, toY: ny };
                }
                weather.tiles = [{ x: nx, y: ny }];

                // Converting storms (blizzard) freeze every tile they pass over.
                if (def.convertTerrain) {
                    for (const t of sweptTiles) {
                        const terrain = getTerrainAt(t.x, t.y);
                        if (terrain && terrain !== def.convertTerrain &&
                            terrain !== 'mountain' && terrain !== 'chasm' &&
                            terrain !== 'void' && terrain !== 'lava') {
                            setTerrainAt(t.x, t.y, def.convertTerrain);
                        }
                    }
                }
                // THE WEATHER'S TERRAIN: ~60% of the tiles the eye leaves behind take its terrain (a map-wide
                // storm's rain seeds the whole board in tickWeather instead)
                if (def.seedTerrain && !weatherDefIsGlobal(weather)) {
                    const left = sweptTiles.filter(t => t.x !== nx || t.y !== ny);
                    if (left.length) seedWeatherTerrain(def, left, 0.6);
                }

                // Only units the vortex actually touches (lands on / sweeps over) get hit.
                const struck = candidates.filter(u => sweptKeys.has(posKey(u.x, u.y)));
                if (!struck.length) {
                    addLog(`${def.icon} The ${def.label} moves to ${coordLabel(nx, ny)}, closing in on ${unitDisplayName(lead)}.`);
                    continue;
                }

                if (!focusStrike) focusStrike = { fromX: cx, fromY: cy, toX: nx, toY: ny };
                pendingStrikes.push({ weather, def, caster, nx, ny, struck });
            }

            // Show the storms gliding to their new tiles before resolving their hits.
            if (typeof scheduleBoardRender === 'function') scheduleBoardRender();

            // Camera: pan to the homing storm and glide along its path so the
            // player watches the vortex hunt and strike. The battle camera
            // lives in another script's closure, so reach it via window.GAME.
            const _cam = (typeof window !== 'undefined' && window.GAME) ? window.GAME._camera : null;
            const _focus = focusStrike || focusFrom;
            if (_cam && _focus && !_skipVisuals() && !state.cameraDisabled
                && typeof getDefaultZoom === 'function') {
                _followLeadMs = 320;
                if (typeof _eorPhaseLabel === 'function') _eorPhaseLabel('End of Round — Storms');
                // Shared end-of-round tour zoom (honors an engaged user zoom);
                // falls back to the old local framing if battle.js hasn't
                // exposed the helper yet.
                const _stormZoom = (typeof getEorFocusZoom === 'function')
                    ? getEorFocusZoom() : getDefaultZoom() * 1.35;
                // Ride the player's resting tilt so the whole end-of-round tour
                // (overview → DoT pans → storm follow → regen) stays at one
                // consistent angle instead of swinging the camera each beat.
                const _stormTilt = (_cam._restTilt != null) ? _cam._restTilt : 52;
                // Fog: never follow the storm onto a tile the viewer can't see
                // (it hunts the nearest unit — often a hidden enemy).
                const _stormSees = (x, y) => !state.fogOfWar || typeof _isTileVisibleToViewer !== 'function'
                    || _isTileVisibleToViewer(Math.round(x), Math.round(y));
                // Swoop focus onto the storm's starting tile…
                if (_stormSees(_focus.fromX, _focus.fromY)) _cam.moveTo({
                    x: _focus.fromX, y: _focus.fromY,
                    zoom: _stormZoom, tilt: _stormTilt,
                    duration: _followLeadMs, easing: 'easeInOut',
                    _fogAllowed: true, _allowZoomChange: true, _bypassCap: true
                });
                // …then glide with it to where it lands this round.
                if (_focus.toX !== _focus.fromX || _focus.toY !== _focus.fromY) {
                    window.setTimeout(() => {
                        if (state.phase !== 'battle' || state.cameraDisabled) return;
                        if (!_stormSees(_focus.toX, _focus.toY)) return;
                        _cam.moveTo({
                            x: _focus.toX, y: _focus.toY,
                            zoom: _stormZoom, tilt: _stormTilt,
                            duration: SLIDE_MS, easing: 'linear',
                            _fogAllowed: true, _allowZoomChange: true, _bypassCap: true
                        });
                    }, _followLeadMs);
                }
            }

            // Phase 2 — now that the vortices have arrived, hurt and displace whoever
            // they swept over.
            const applyStrikes = () => {
                let actedVisibly = false;
                let maxFlingMs = 0;
                for (const ps of pendingStrikes) {
                    const { weather, def, caster, nx, ny, struck } = ps;
                    if (_bufferingRoundEvents) _reBeginGroup(`${def.icon} ${def.label} strikes`);

                    // Damage — and for tornado/hurricane, displace — everyone it caught.
                    for (const v of struck) {
                        if (!v || v.dead) continue;
                        if (stormStrikeUnit(v, weather, def)) actedVisibly = true;
                        if (def.displaces && !v.dead && !(typeof wnWeatherproof === 'function' && wnWeatherproof(v))) {   // ☂ THE FORECAST: the storm never takes the Weatherman
                            /* 🧭 THE FORCED MOVE (2026-10-18): the storm flings on its heading this round — north the
                               round it formed, then east, south, west (battle.js vortexFlingDir) — through the shared
                               slide, one lift-spin-hurl arc, and the landing's chain with the fling's momentum (onto
                               ice it glides on). This storm has taken this body this round: THE CHAIN's step F reads
                               the same stamp and never re-flings it. */
                            (v._vortexStamps || (v._vortexStamps = {}))[String(weather.id || weather.type)] = state.round || 0;
                            const fl = (window.GAME && typeof window.GAME.vortexFlingUnit === 'function')
                                ? window.GAME.vortexFlingUnit(v, weather, def) : null;
                            if (fl && fl.moved) {
                                actedVisibly = true;
                                maxFlingMs = Math.max(maxFlingMs, fl.totalMs || 0);
                            }
                        }
                    }
                }

                if (typeof scheduleBoardRender === 'function') scheduleBoardRender();

                if (actedVisibly && !_skipVisuals()) {
                    // Wait out the longest fling so the round doesn't move on
                    // while a body is still mid-air.
                    window.setTimeout(finish, Math.max(750, maxFlingMs + 200));
                } else {
                    finish();
                }
            };

            // Wait out the camera focus-in and the storm's slide before
            // resolving hits, so the vortex visibly arrives (and the camera
            // catches up to it) before anyone is struck.
            if (!_skipVisuals() && (anyMoved || _followLeadMs > 0)) {
                window.setTimeout(applyStrikes, _followLeadMs + (anyMoved ? SLIDE_MS : 0));
            } else {
                applyStrikes();
            }
        }

        function tickWeather() {
            if (!state.activeWeather) return;
            settleOpposedWeathers();   // 🌦 OPPOSITE WEATHERS: never both tick
            for (const weather of state.activeWeather) {
                driftWeather(weather);
                weather.remaining -= 1;
                /* THE WEATHER'S TERRAIN: a map-wide weather drops a quarter of its patch on random tiles each round
                   (the last round's share comes as it dissipates); a Drought dries what was poured since */
                const def = WEATHER_REGISTRY[weather.type];
                if (!def) continue;
                if (def.soaks) rainOnTheBoard(weather, false);   // 🌧️ the rain keeps hardening the fight's lava
                if (def.heats) heatUnderWeather(weather);   // ☀ R2: the flare's heat keeps thawing, melting and drying
                if (def.seedTerrain && weatherDefIsGlobal(weather) && weather.remaining > 0) {
                    seedWeatherTerrainRandom(def, Math.max(1, Math.round(_weatherPatchSize(weather, def) * WEATHER_SEED_ROUND_FRAC)));
                }
            }
            const expiring = state.activeWeather.filter(w => w.remaining <= 0);
            for (const w of expiring) {
                const def = WEATHER_REGISTRY[w.type];
                addLog(`The ${def.label} ${def.icon} dissipates.`);
                // THE WEATHER'S TERRAIN: what it leaves behind (~75% of its tiles; a map-wide one half a patch)
                if (def.seedTerrain) {
                    const n = weatherDefIsGlobal(w)
                        ? seedWeatherTerrainRandom(def, Math.max(1, Math.round(_weatherPatchSize(w, def) * WEATHER_SEED_END_FRAC)))
                        : seedWeatherTerrain(def, w.tiles || [], 0.75);
                    if (n > 0) addLog(`The ${def.label} leaves behind ${n} ${_seedTerrainLabel(def.seedTerrain)} tile${n !== 1 ? 's' : ''}.`);
                }
            }
            /* ☀ a Drought dries LAST, once every other weather has poured its share and the ones ending have left theirs
               (playtest 10-28: Blood Rain listed before the Drought, or dissipating, left fresh pools on a board the
               Drought had just dried), so the round always ends with the fight's water, blood and ice gone while it lasts */
            for (const weather of state.activeWeather) {
                const def = WEATHER_REGISTRY[weather.type];
                if (def && def.evaporates) evaporateBattleWater(def);
            }
            state.activeWeather = state.activeWeather.filter(w => w.remaining > 0);
        }

        function getWeatherAtTile(x, y) {
            if (!state.activeWeather) return [];
            return state.activeWeather
                .filter(w => weatherOnTile(w, x, y))
                .map(w => WEATHER_REGISTRY[w.type]);
        }

        function getWeatherStatMod(unit) {
            const mods = {
                atk: 0,
                def: 0,
                move: 0,
                vision: 0,
                int: 0,
                rng: 0
            };
            if (!unit || unit.dead || !state.activeWeather) return mods;
            if (typeof shadowRealmKey === 'function' && shadowRealmKey(unit)) return mods;   // 🌑 no sky in the Shadow Realm
            if (typeof unitIsSpirit === 'function' && unitIsSpirit(unit)) return mods;   // 👁 no weather on a spirit
            for (const w of state.activeWeather) {
                if (!weatherOnTile(w, unit.x, unit.y)) continue;
                const def = WEATHER_REGISTRY[w.type];
                if (def.statMod) {
                    for (const k in def.statMod) mods[k] = (mods[k] || 0) + def.statMod[k];
                }
                if (def.conditionalStatMod) {
                    const cond = def.conditionalStatMod(unit);
                    for (const k in cond) mods[k] = (mods[k] || 0) + cond[k];
                }
            }
            return mods;
        }

        function getWeatherHealMult(x, y) {
            if (!state.activeWeather) return 1;
            let mult = 1;
            for (const w of state.activeWeather) {
                if (!weatherOnTile(w, x, y)) continue;
                const def = WEATHER_REGISTRY[w.type];
                if (def.healMult != null) mult *= def.healMult;
            }
            return mult;
        }

        /* THE JOBS REMOVAL (the user 2026-09-27): a default-party slot's race comes from DEFAULT_PARTY_RACES[player][slot]
           (data.js; it used to ride in on the slot's job archetype). Slots past the table wrap around it. */
        function _defaultPartyRace(player, slot) {
            const row = (typeof DEFAULT_PARTY_RACES !== 'undefined' && DEFAULT_PARTY_RACES[player]) || [];
            return row.length ? row[slot % row.length] : getDefaultIdentity().race;
        }

        // Pick a starting race for a default-party slot that the local human
        // (player 1) actually owns. The slot's default race is often a locked
        // vessel, which would make the team fail the unlock gate on Lock In /
        // Start. If that default isn't unlocked, fall back to any owned race.
        // Returns undefined to keep the default when no unlock list applies
        // (dev unlock, etc.).
        function ownedRaceForSlot(defaultRace, taken) {
            if (typeof isUnitUnlocked !== 'function') return undefined;
            const free = r => !(Array.isArray(taken) && taken.includes(r));   // ONE OF EACH: never a race the team already fields
            // Keep the default when the player already owns it.
            if (defaultRace && isUnitUnlocked(defaultRace) && free(defaultRace)) return defaultRace;
            if (typeof AVAILABLE_RACES === 'undefined') return undefined;
            // Otherwise any owned vessel keeps the team legal.
            const anyOwned = AVAILABLE_RACES.filter(r => isUnitUnlocked(r));
            const anyFree = anyOwned.filter(free);
            if (anyFree.length) return anyFree[0];
            if (anyOwned.length) return anyOwned[0];
            return undefined;
        }

        // CPU counterpart of ownedRaceForSlot: the CPU ignores account
        // unlocks but must still obey the 3D-only roster rule — if a slot's
        // default race has no rigged 3D model, swap in a 3D-ready race, so
        // matches stay 3D vs 3D.
        function cpu3DRaceForSlot(defaultRace, taken) {
            if (typeof isRace3DReady !== 'function') return undefined;
            const free = r => !(Array.isArray(taken) && taken.includes(r));   // ONE OF EACH
            const _demoOk = r => typeof demoModeOn !== 'function' || !demoModeOn() || demoRaceIn(r);   // THE DEMO: the CPU fields the demo roster
            if (defaultRace && isRace3DReady(defaultRace) && free(defaultRace) && _demoOk(defaultRace)) return defaultRace;
            if (typeof AVAILABLE_RACES === 'undefined') return undefined;
            const any3D = ((typeof demoRacePool === 'function') ? demoRacePool(AVAILABLE_RACES) : AVAILABLE_RACES).filter(r => isRace3DReady(r));
            const anyFree = any3D.filter(free);
            if (anyFree.length) return anyFree[0];
            if (any3D.length) return any3D[0];
            return undefined;
        }

        /* ONE OF EACH (mondo, 2026-10-20: "disallow more than one of the same unit on a single team"). A unit is its race
           (units are named after their race; a creator look is the same unit), so a team never fields one unit twice.
           THE MALE + THE FEMALE ARE TWO UNITS (mondo 11-22: "let's allow for a player to have a male and female of the same
           unit on the same team"): a race with both genders counts once per gender (a Priest and a Nun, a Knight ♂ and a
           Knight ♀ may stand together; two Nuns may not). teamUnitKey(race, gender) → 'priest|female' / 'priest|male' for
           such a race, the bare race key for every other; an unknown / missing gender reads as the race's first.
           teamDuplicateRaces(list) takes race keys, unit keys or { race, gender } rows → the RACES fielded more than once
           (first-seen order); the forge, the squad desk, the host's guest check and the random rolls all read it. */
        function teamUnitKey(race, gender) {
            let k = String(race && typeof race === 'object' ? (gender = race.gender, race.race) : (race || ''));
            if (k.indexOf('|') >= 0) { const p = k.split('|'); k = p[0]; if (gender == null) gender = p[1]; }
            k = normalizeRaceKey(k);
            if (!k) return '';
            let gs = ['male'];
            try { if (typeof getAvailableGendersForRace === 'function') gs = getAvailableGendersForRace(k) || gs; } catch (e) {}
            if (gs.length < 2) return k;
            return k + '|' + (gs.includes(gender) ? gender : gs[0]);
        }
        function teamDuplicateUnits(list) {   // → the unit keys fielded more than once
            const seen = new Set(), dup = [];
            (list || []).forEach(r => {
                const k = teamUnitKey(r);
                if (!k) return;
                if (seen.has(k)) { if (!dup.includes(k)) dup.push(k); }
                else seen.add(k);
            });
            return dup;
        }
        function teamDuplicateRaces(races) {
            const dup = [];
            teamDuplicateUnits(races).forEach(u => { const r = u.split('|')[0]; if (!dup.includes(r)) dup.push(r); });
            return dup;
        }

        /* HOMOSAPIEN OUT (mondo, 2026-10-23: "take homosapien out of the game"): a race that left the roster (data.js
           RACE_PROFILES still knows it, AVAILABLE_RACES no longer lists it). A saved team that still fields one is never
           touched or deleted — the forge and the squad desk flag it and will not start it until that unit is swapped out.
           teamRemovedRaces(races) → those races (first-seen order). */
        function teamRemovedRaces(races) {
            if (typeof AVAILABLE_RACES === 'undefined' || typeof RACE_PROFILES === 'undefined') return [];
            const out = [];
            (races || []).forEach(r => {
                const k = normalizeRaceKey(r && typeof r === 'object' ? r.race : r);
                if (k && !out.includes(k) && RACE_PROFILES[k] && AVAILABLE_RACES.indexOf(k) < 0) out.push(k);
            });
            return out;
        }

        /* THE DEMO (mondo 2026-11-10, data.js DEMO_RULES): while the Demo switch is on, a team may field only the demo
           roster. teamDemoBarredRaces(races) → the races on it that are outside the 32 (first-seen order; [] with the switch
           off). Ownership of an unlock is the seat's own business (isUnitUnlocked): a host can not read a guest's account. */
        function teamDemoBarredRaces(races) {
            if (typeof demoModeOn !== 'function' || !demoModeOn() || typeof demoRaceIn !== 'function') return [];
            const out = [];
            (races || []).forEach(r => {
                const k = normalizeRaceKey(r && typeof r === 'object' ? r.race : r);
                if (k && !out.includes(k) && !demoRaceIn(k)) out.push(k);
            });
            return out;
        }
        if (typeof window !== 'undefined') window.teamDemoBarredRaces = teamDemoBarredRaces;

        function makeDefaultPartyMeta() {
            const out = {
                1: [],
                2: []
            };
            [1, 2].forEach(player => {
                const builds = (typeof DEFAULT_BUILDS !== 'undefined' ? DEFAULT_BUILDS[player] : []) || [];
                const size = Math.max(CONFIG.teamSize, builds.length);
                for (let i = 0; i < size; i++) {
                    const cls = builds[i] || UNIT_CLASS;
                    const dRace = _defaultPartyRace(player, i);
                    const taken = out[player].map(m => m.race);   // ONE OF EACH
                    // Only the local human (player 1) is gated on unlocks; the
                    // CPU is gated on 3D-model availability instead.
                    const identity = { race: (player === 1 ? ownedRaceForSlot(dRace, taken) : cpu3DRaceForSlot(dRace, taken)) || dRace };
                    out[player].push(resolveIdentityForBuild(cls, identity));
                }
            });
            return out;
        }

        function ensurePartyMeta() {
            if (!state.partyMeta) state.partyMeta = makeDefaultPartyMeta();
            [1, 2].forEach(player => {
                if (!Array.isArray(state.partyMeta[player])) state.partyMeta[player] = [];
                const size = Math.max(CONFIG.teamSize, state.partyBuilds?.[player]?.length || 0);
                for (let i = 0; i < size; i++) {
                    if (!state.partyMeta[player][i]) {
                        const cls = (state.partyBuilds?.[player]?.[i]) || UNIT_CLASS;
                        const dRace = _defaultPartyRace(player, i);
                        const taken = state.partyMeta[player].filter((m, j) => j !== i && m && m.race).map(m => m.race);   // ONE OF EACH: a new slot takes a race the team lacks
                        const identity = { race: (player === 1 ? ownedRaceForSlot(dRace, taken) : cpu3DRaceForSlot(dRace, taken)) || dRace };
                        state.partyMeta[player][i] = resolveIdentityForBuild(cls, identity);
                    }
                }
            });
            return state.partyMeta;
        }

        /* THE JOBS REMOVAL (the user 2026-09-27): every unit is the one neutral class (data.js UNIT_CLASS) */
        function normalizeJobName(job) {
            return (typeof UNIT_CLASS !== 'undefined') ? UNIT_CLASS : 'Vessel';
        }

        /* THE JOBS REMOVAL (2026-09-27): the neutral identity (data.js DEFAULT_IDENTITY) replaces the per-job archetypes */
        function getDefaultIdentity() {
            const base = (typeof DEFAULT_IDENTITY !== 'undefined') ? DEFAULT_IDENTITY : { race: 'door agent' };
            return JSON.parse(JSON.stringify(base));
        }

        function normalizeRaceKey(race) {
            const k = String(race || '').trim().toLowerCase();
            /* PRIEST + NUN MERGED (2026-10-27): an old key reads as the race it became (data.js RACE_MERGED — the nun → the priest) */
            return (typeof RACE_MERGED !== 'undefined' && RACE_MERGED[k]) ? RACE_MERGED[k].race : k;
        }

        function getRaceProfile(race) {
            const key = normalizeRaceKey(race);
            if (RACE_PROFILES[key]) return JSON.parse(JSON.stringify(RACE_PROFILES[key]));
            const fallbackKey = normalizeRaceKey(getDefaultIdentity().race || 'door agent');
            return JSON.parse(JSON.stringify(RACE_PROFILES[fallbackKey] || RACE_PROFILES['door agent']));
        }

        /* THE RACE EDITOR (2026-10-06): the table lives in data.js RACE_TERRAIN_PREFERENCE (one row per race, editable) */
        function getTerrainPreferenceForRace(race) {
            const r = (race || '').toLowerCase();
            return (typeof RACE_TERRAIN_PREFERENCE !== 'undefined' && RACE_TERRAIN_PREFERENCE[r]) || 'none';
        }

        function resolveIdentityForBuild(cls, identity = {}) {
            /* THE JOBS REMOVAL (the user 2026-09-27): cls is the one neutral class — the fallback identity is data.js
               DEFAULT_IDENTITY, no longer a per-job archetype */
            const archetype = (typeof DEFAULT_IDENTITY !== 'undefined') ? DEFAULT_IDENTITY : {};
            const race = normalizeRaceKey(identity.race || archetype.race || 'door agent') || 'door agent';
            const raceProfile = getRaceProfile(race);
            /* PRIEST + NUN MERGED (2026-10-27): an old merged key (a saved 'nun') comes back as its gender of the race it became */
            const _merged = (typeof RACE_MERGED !== 'undefined') ? RACE_MERGED[String(identity.race || '').trim().toLowerCase()] : null;
            if (_merged && _merged.gender) identity = Object.assign({}, identity, { gender: _merged.gender });

            const defaultHand = 'right';

            const validGenders = (typeof getAvailableGendersForRace === 'function')
                ? getAvailableGendersForRace(race) : ['male', 'female'];
            let gender = identity.gender;
            // THE CHARACTER CREATOR (2026-09-11) ships rigged male AND female
            // Homosapien bases, so a slot that carries a creator look may wear
            // either gender even though the roster's stock human model is male-only.
            /* THE INTAKE (2026-09-21): the officer is a D.O.O.R. Agent in the creator's clothes — sprites.js EW_CREATOR_LOOK_RACES names the races a look dresses */
            const lookRace = (typeof ewCreatorLookRace === 'function' ? ewCreatorLookRace(race) : race === 'door agent');
            const creatorLook = lookRace && identity.appearance && typeof normalizeCharacterAppearance === 'function' && normalizeCharacterAppearance(identity.appearance);
            if (creatorLook && (gender === 'male' || gender === 'female')) { /* keep the chosen base */ }
            else if (!gender || !validGenders.includes(gender)) {
                gender = validGenders[randInt(validGenders.length)];
            }
            return {
                race,
                types: [...(raceProfile.types || [])],
                gender,
                appearance: (identity.appearance && typeof identity.appearance.cast === 'string' && identity.appearance.cast) ? { cast: identity.appearance.cast }   // THE CAST ON THE BOARD (sprites.js getRace3DModel): a story character's own model
                    : (lookRace && typeof normalizeCharacterAppearance === 'function' ? normalizeCharacterAppearance(identity.appearance) : null),
                zodiac: identity.zodiac || archetype.zodiac || 'aries',
                sleepPreference: identity.sleepPreference || archetype.sleepPreference || 'none',
                terrainPreference: getTerrainPreferenceForRace(race),
                weatherPreference: identity.weatherPreference || archetype.weatherPreference || 'none',
                dominantHand: identity.dominantHand || defaultHand
            };
        }

        function randomizeIdentity(ownedOnly, forceRace, exclude) {
            let pool = AVAILABLE_RACES;
            // 3D-only roster rule: random picks (both the player's and the
            // CPU's) never land on a race without a rigged 3D model.
            if (typeof isRace3DReady === 'function') {
                const ready3D = pool.filter(r => isRace3DReady(r));
                if (ready3D.length) pool = ready3D;
            }
            if (typeof demoRacePool === 'function') pool = demoRacePool(pool);   // THE DEMO: a random roll stays inside the demo roster
            if (ownedOnly && typeof isUnitUnlocked === 'function') {
                const owned = pool.filter(r => isUnitUnlocked(r));
                if (owned.length) pool = owned;
            }
            /* ONE OF EACH (2026-10-20): `exclude` = the races the team already fields — a roll never lands on one of them
               (only when nothing else is left does the roll repeat, so a slot is never empty) */
            if (Array.isArray(exclude) && exclude.length) {
                const fresh = pool.filter(r => !exclude.includes(r));
                if (fresh.length) pool = fresh;
            }
            /* A pinned race (D.O.O.R. crossings: the CPU fields the site's
               native entities) — honoured when it is a real, 3D-ready race;
               ownership never applies to the CPU's pinned pool. */
            const race = (forceRace && AVAILABLE_RACES.includes(forceRace) && (typeof isRace3DReady !== 'function' || isRace3DReady(forceRace)))
                ? forceRace : pool[randInt(pool.length)];
            const raceProfile = getRaceProfile(race);
            const zodiac = AVAILABLE_ZODIACS[randInt(AVAILABLE_ZODIACS.length)];
            const sleep = AVAILABLE_SLEEP_PREFERENCES[randInt(AVAILABLE_SLEEP_PREFERENCES.length)];

            const validGenders = (typeof getAvailableGendersForRace === 'function')
                ? getAvailableGendersForRace(race) : ['male', 'female'];
            const gender = validGenders[randInt(validGenders.length)];
            return {
                race,
                types: [...(raceProfile.types || [])],
                gender,
                zodiac,
                sleepPreference: sleep,
                terrainPreference: getTerrainPreferenceForRace(race),
                weatherPreference: 'none',
                dominantHand: Math.random() < 0.85 ? 'right' : 'left'
            };
        }

        /* `pool` (optional): an ordered race list to draw from instead of the
           whole roster — the D.O.O.R. HQ mission launcher pins the CPU to a
           site's natives (map.js _hqLaunchMission → window._hqCpuPool). The
           pool's natives (`pool.natives` leading entries) are shuffled among
           themselves so the same door fields a different line-up each time;
           padding races only appear when the natives run out. */
        function randomizePartyIdentities(count, ownedOnly, pool) {
            let picks = null;
            if (Array.isArray(pool) && pool.length) {
                const nat = pool.slice(0, Math.max(1, Math.min(pool.length, pool.natives || pool.length)));
                for (let i = nat.length - 1; i > 0; i--) { const j = randInt(i + 1); [nat[i], nat[j]] = [nat[j], nat[i]]; }
                picks = nat.concat(pool.slice(nat.length));
            }
            /* ONE OF EACH (2026-10-20): every roll skips the races already rolled for this team. A pinned pool (a D.O.O.R.
               crossing's natives, the story's enemies) keeps its own order as before. */
            const metas = [];
            for (let i = 0; i < count; i++) metas.push(randomizeIdentity(ownedOnly, picks ? picks[i % picks.length] : null, metas.map(m => m.race)));

            const bothIdxs = [];
            for (let i = 0; i < metas.length; i++) {
                const avail = (typeof getAvailableGendersForRace === 'function')
                    ? getAvailableGendersForRace(metas[i].race) : ['male'];
                if (avail.length >= 2) bothIdxs.push(i);
            }

            if (bothIdxs.length >= 2) {
                const genders = bothIdxs.map(i => metas[i].gender);
                const allSame = genders.every(g => g === genders[0]);
                if (allSame) {
                    const opposite = genders[0] === 'male' ? 'female' : 'male';

                    const toFlip = Math.max(1, Math.floor(bothIdxs.length / 2));

                    for (let i = bothIdxs.length - 1; i > 0; i--) {
                        const j = randInt(i + 1);
                        [bothIdxs[i], bothIdxs[j]] = [bothIdxs[j], bothIdxs[i]];
                    }
                    for (let k = 0; k < toFlip; k++) {
                        metas[bothIdxs[k]].gender = opposite;
                    }
                }
            }
            return metas;
        }

        function getTypeEffectSummary(attackerTypes = [], defenderTypes = []) {
            let hasStrong = false;
            let hasWeak = false;
            for (const atkType of attackerTypes) {
                const chart = TYPE_CHART[atkType];
                if (!chart) continue;
                for (const defType of defenderTypes) {
                    if (chart.strongVs.includes(defType)) hasStrong = true;
                    if (chart.weakVs.includes(defType)) hasWeak = true;
                }
            }
            return {
                hasStrong,
                hasWeak
            };
        }

        function getTypeDamageMultiplier(sourceUnit, targetUnit, spellType) {
            if (!sourceUnit || !targetUnit) return 1;

            let effectMult = 1;
            let stabMult = 1;

            if (spellType) {

                const summary = getTypeEffectSummary([spellType], targetUnit.types || []);
                if (summary.hasStrong && !summary.hasWeak) effectMult = (typeof TYPE_WEAK_MULT !== 'undefined') ? TYPE_WEAK_MULT : 1.2;
                else if (summary.hasWeak && !summary.hasStrong) effectMult = (typeof TYPE_RESIST_MULT !== 'undefined') ? TYPE_RESIST_MULT : 0.8;

                const casterTypes = sourceUnit.types || [];
                if (casterTypes.includes(spellType)) {
                    stabMult = (typeof STAB_MULTIPLIER !== 'undefined') ? STAB_MULTIPLIER : 1.25;
                }
            } else {

                const summary = getTypeEffectSummary(sourceUnit.types || [], targetUnit.types || []);
                if (summary.hasStrong && !summary.hasWeak) effectMult = (typeof TYPE_WEAK_MULT !== 'undefined') ? TYPE_WEAK_MULT : 1.2;
                else if (summary.hasWeak && !summary.hasStrong) effectMult = (typeof TYPE_RESIST_MULT !== 'undefined') ? TYPE_RESIST_MULT : 0.8;
            }

            return effectMult * stabMult;
        }

        function getTypeCombatNote(sourceUnit, targetUnit, spellType) {
            if (!sourceUnit || !targetUnit) return '';
            // STAB is a silent same-type bonus — the note only ever speaks
            // about the actual weak/resist matchup, so back STAB out first.
            const mult = getTypeDamageMultiplier(sourceUnit, targetUnit, spellType);
            const hasStab = spellType && (sourceUnit.types || []).includes(spellType);
            const stabMult = hasStab ? ((typeof STAB_MULTIPLIER !== 'undefined') ? STAB_MULTIPLIER : 1.25) : 1;
            const effMult = mult / stabMult;
            if (effMult > 1.001) return "It's super effective!";
            if (effMult < 0.999) return "It wasn't very effective...";
            return '';
        }

        function getTerrainPreferenceModifier(unit) {
            if (!unit || !unit.terrainPreference || unit.terrainPreference === 'none') {
                return {
                    atk: 0,
                    armor: 0,
                    int: 0,
                    vision: 0,
                    move: 0,
                    label: ''
                };
            }
            const terrain = getSurfaceTerrainAt(unit.x, unit.y);   // the tile as it stands now (map.js: a spring's runoff wears its liquid)
            if (terrain !== unit.terrainPreference) {
                return {
                    atk: 0,
                    armor: 0,
                    int: 0,
                    vision: 0,
                    move: 0,
                    label: ''
                };
            }
            const label = `${getTerrainRule(terrain).label} Affinity`;
            /* the bonuses live in data.js TERRAIN_PREFERENCE_BONUS (the race editor shows them) */
            const _tb = (typeof TERRAIN_PREFERENCE_BONUS !== 'undefined' && TERRAIN_PREFERENCE_BONUS[terrain]) || null;
            return {
                atk: (_tb && _tb.atk) || 0,
                armor: (_tb && _tb.armor) || 0,
                int: (_tb && _tb.int) || 0,
                vision: (_tb && _tb.vision) || 0,
                move: (_tb && _tb.move) || 0,
                label
            };
        }

        function getTerrainMoveCost(unit, x, y, z) {

            const _has3D = typeof getTerrainAt3D === 'function' && state.boardColumns?.length > 0;
            const terrain = (_has3D && z !== undefined && z !== null)
                ? getTerrainAt3D(x, y, z)
                : getTerrainAt(x, y);
            const rule = getTerrainRule(terrain);

            const _ovrObj = (typeof getObjectAt === 'function') ? getObjectAt(x, y) : null;
            if (_ovrObj && typeof OBJECT_RULES !== 'undefined' && OBJECT_RULES[_ovrObj]) {
                const _ovrRule = OBJECT_RULES[_ovrObj];
                if (_ovrRule.overridesGround) return 1;
            }
            let cost = rule.moveCost || 1;

            if ((terrain === 'mountain' || terrain === 'mountain_2') && unitHasClimbingBoots(unit)) {
                cost = 1;
            }

            if ((terrain === 'mountain' || terrain === 'mountain_2') && unitIsMountainTraverser(unit)) {
                cost = 1;
            }

            if (canFly(unit)) {
                if (terrain === 'lava' || terrain === 'chasm' || terrain === 'void' || terrain === 'cloud_gap') {
                    cost = 2;
                }
                if (terrain === 'mountain' || terrain === 'mountain_2') {
                    cost = 1;
                }

                if (terrain === 'deep_water') {
                    cost = 1;
                }
            }

            const obj = (typeof getObjectAt === 'function') ? getObjectAt(x, y) : null;
            const hasTreeObject = obj === 'tree' || (typeof obj === 'string' && obj.startsWith('tree_'));
            /* Legacy forest terrains (now converted to grass+tree at map load) + tree objects */
            if ((terrain === 'tree' || terrain === 'forest' || terrain === 'forest_2' || hasTreeObject) && unitIsForestAdapted(unit)) {
                cost = 1;
            }

            /* 🐌 THE SLIME ROAD (2026-11-17, the Samurai Slug polish): Black Ooze costs him a plain step (everyone else pays 2) */
            if (unit?.race === 'samurai slug' && terrain === 'swamp') cost = 1;

            if (unit?.race === 'reptilian' && (terrain === 'water' || terrain === 'deep_water')) {
                cost = 1;
            }

            if (unit?.race === 'siren' && (terrain === 'deep_water' || terrain === 'water')) {
                cost = 1;
            }

            if (terrain === 'deep_water' && unitIsDeepWaterAdapted(unit)) {
                cost = Math.min(cost, 1);
            }

            if (terrain === 'lava' && unitIsLavaAdapted(unit)) {
                cost = 1;
            }

            if (terrain === 'desert' && unitIsDesertAdapted(unit)) {
                cost = 1;
            }

            if (terrain === 'wasteland' && unitIsWastelandAdapted(unit)) {
                cost = 1;
            }
            if (unit?.terrainPreference && unit.terrainPreference === terrain) {
                cost = Math.max(1, cost - 1);
            }

            if (obj && typeof OBJECT_RULES !== 'undefined' && OBJECT_RULES[obj]) {
                const oRule = OBJECT_RULES[obj];
                if (oRule.moveCostAdd && !hasTreeObject) {
                    cost += oRule.moveCostAdd;
                } else if (oRule.moveCostAdd && hasTreeObject && !unitIsForestAdapted(unit)) {
                    cost += oRule.moveCostAdd;
                }
            }
            return cost;
        }

        /* THE GROUND CHIPS (mondo 2026-10-24: "There was nothing to indicate that the sand was affecting me negatively ...
           That needs to show just like the attack and defense stages show"): what the tile a body stands on does to it,
           for the nameplate badge row (three-renderer _plateStatusBadgesHtml) and the Horologe / unit card chips (hud.js
           _hrlgStatusChips), beside the storm chips. Two reads, both the engine's own: the per-tile movement cost of this
           ground for THIS body (getTerrainMoveCost: forest, mountain, lava, bog ... after boots, wings, adaptations), and
           the race's terrain affinity stats (getTerrainPreferenceModifier). [{ key, label, kind: 'up'|'dn', title }] */
        const _GROUND_CHIP_GLYPH = { grass: '🌿', water: '💧', deep_water: '🌊', mountain: '⛰', mountain_2: '⛰', desert: '🏜', tree: '🌲',
            forest: '🌲', forest_2: '🌲', dark_woods: '🌲', ice: '🧊', lava: '🌋', poison: '☠', poison_bog: '☠', purple_bog: '☠', sludge: '☢', wasteland: '☢',
            swamp: '🟢', scorched: '🔥', oil: '🛢', storm: '⛈', rocks_1: '🪨', rocks_2: '🪨', rocks_3: '🪨', rocks_4: '🪨', rocks_5: '🪨',
            rock_wall_1: '🪨', rock_wall_2: '🪨', cave_wall: '🪨', cliff: '🪨' };
        const _GROUND_CHIP_STATS = [['atk', 'ATK'], ['armor', 'DEF'], ['int', 'M ATK'], ['vision', 'VISION'], ['move', 'MOV']];
        function getTerrainStatChips(unit) {
            const out = [];
            if (!unit || unit.dead || unit.x == null || unit.y == null || typeof getTerrainAt !== 'function') return out;
            const _chipName = (t) => (getTerrainRule(t) || {}).label || t;
            const _chipGlyph = (t) => _GROUND_CHIP_GLYPH[t] || (getTerrainRule(t) || {}).short || '';
            /* the cost: the block the body stands on (a flyer up in the air has no ground under its feet, and the
               engine walks it through air at cost 1, so it gets no chip) */
            const _has3D = typeof getTerrainAt3D === 'function' && state.boardColumns?.length > 0 && unit.z != null;
            const _onGround = !_has3D || (typeof getWalkableSurfaces === 'function' && (getWalkableSurfaces(unit.x, unit.y) || []).includes(unit.z));
            if (_onGround) {
                const t = _has3D ? getTerrainAt3D(unit.x, unit.y, unit.z) : getTerrainAt(unit.x, unit.y);
                const cost = t ? getTerrainMoveCost(unit, unit.x, unit.y, _has3D ? unit.z : undefined) : 1;
                if (cost > 1 && cost < 99) {
                    /* a thing on the tile that adds to the cost (OBJECT_RULES moveCostAdd: a mountain peak, a beanstalk) names the chip */
                    const _o = (typeof getObjectAt === 'function') ? getObjectAt(unit.x, unit.y) : null;
                    const _oR = (_o && typeof OBJECT_RULES !== 'undefined') ? OBJECT_RULES[_o] : null;
                    const nm = (_oR && _oR.moveCostAdd > 0 && _oR.label) ? _oR.label : _chipName(t);
                    out.push({ key: 'gr-cost-' + t + '-' + cost, label: `${_chipGlyph(t)} MOV COST ${cost}`, kind: 'dn',
                        title: `${nm}: every ${nm} tile costs ${cost} movement to walk onto` });
                }
            }
            /* the affinity: the same column read the engine makes (getTerrainPreferenceModifier) */
            const pref = getTerrainPreferenceModifier(unit);
            if (pref && pref.label) {
                const t = getSurfaceTerrainAt(unit.x, unit.y);
                for (const [k, lbl] of _GROUND_CHIP_STATS) {
                    const n = pref[k] || 0;
                    if (!n) continue;
                    out.push({ key: 'gr-aff-' + t + '-' + k, label: `${_chipGlyph(t)} ${lbl}${n > 0 ? '+' : ''}${n}`, kind: n > 0 ? 'up' : 'dn',
                        title: `${pref.label}: ${n > 0 ? '+' : ''}${n} ${lbl} while standing on ${_chipName(t)}` });
                }
            }
            return out;
        }
        window.getTerrainStatChips = getTerrainStatChips;

        // Flat damage soaked per point of the relevant defense stat. Physical
        // attacks are mitigated by DEF, magical attacks by MDEF.
        // 2026-08-29 stat rework: DEF/MDEF now live on the 0–100 ruler
        // (stored ×1.2 / ×1.6), so the fold divides the old 0.25 by the same
        // factor — armor soak per HIT is byte-identical to pre-rework.
        const DEFENSE_DAMAGE_REDUCTION = 0.25;
        const DEF_ARMOR_FOLD  = DEFENSE_DAMAGE_REDUCTION / 1.2;   // physical soak per DEF point
        const MDEF_ARMOR_FOLD = DEFENSE_DAMAGE_REDUCTION / 1.6;   // magic soak per MDEF point

        // damageType: 'physical' (default) folds DEF into armor, 'magic' folds
        // MDEF in, anything else (e.g. 'dot', 'none') adds no defense-stat soak
        // so callers that only want gear/status armor can pass 'none'.
        // DEF/MDEF axis split: DEF-axis statuses & stages (Glare, Guard Break,
        // Inspired, Iron Dome…) only soak physical hits; MDEF-axis statuses &
        // stages (Veil of Light, Tin Foil Hat, Psychosis, 5G Tower…) only soak
        // magic. Gear armor and everything else stays universal.
        function getEffectiveArmor(unit, damageType) {
            const dt = damageType || 'physical';
            const baseArmor = unit?.armor || 0;
            const sleepMod = getSleepAffinityModifier(unit).armor || 0;
            const terrainMod = getTerrainPreferenceModifier(unit).armor || 0;
            const weatherMod = getWeatherStatMod(unit).def || 0;

            // 5G towers broadcast a mind-scrambling signal: MDEF-only penalty.
            let fiveGPenalty = 0;
            if (dt === 'magic' && unit && state.turrets) {
                for (const t of state.turrets) {
                    if (t.hp > 0 && t.auraDebuff && sidesHostile(t.owner, unit.player)) {
                        const dist = Math.abs(unit.x - t.x) + Math.abs(unit.y - t.y);
                        if (dist <= t.range) {
                            fiveGPenalty += (t.auraDefReduction || 2);
                        }
                    }
                }
            }
            const statusDelta = dt === 'magic'
                ? (typeof getStatusMdefDelta === 'function' ? getStatusMdefDelta(unit) : 0)
                : getStatusArmorDelta(unit);
            // DEF / M DEF BUFFS BITE (2026-10-17, mondo: "every unit has def and m def stats. thats what the buffs affect"):
            // this pool used to be clamped at 0 HERE, before the DEF stat was folded in below, so on any unit without
            // a positive gear/passive mod (nearly all of them) a DEF / M DEF debuff stage, a 5G tower, a bad-weather or
            // bad-terrain penalty was eaten by the clamp and did nothing. Now they come off the whole soak; the only
            // clamp is the final one (soak never goes below 0).
            let armor = baseArmor + sleepMod + terrainMod + weatherMod + statusDelta - fiveGPenalty;

            armor += (unit._bossBuffDef || 0);
            // reads without a stat fold ('none' for the stat cards, other damage types) keep the old shape: the zodiac
            // scales the extra pool only
            if (dt !== 'physical' && dt !== 'magic') { const _zb = getZodiacBonus(unit); if (_zb.active && armor > 0) armor = Math.round(armor * _zb.m('def')); }

            // Fold the relevant defense stat into the flat damage soak.
            // levelPowerStat reads the stat at its LEVEL-CAP equivalent (data.js
            // "LEVEL COMBAT MATH"): DEF/MDEF grow additively while HP rides the
            // level curve, so raw def made armour a rounding error at low level
            // (a level-1 46-DEF unit soaked 1 point of a 9-point hit). Flattening
            // the level component keeps armour worth the same share of a hit at
            // every level; the level ADVANTAGE is levelGapMult's job instead.
            // Adds exactly 0 at the cap, so PvP armour is unchanged.
            // THE SPELL AUDIT Batch D — `statAura` (Iron Discipline: other allies within 2 tiles +5 DEF): flat DEF / MDEF
            // from a teammate's banner, folded like the unit's own stat (battle.js passiveAuraStat — max, never stacked).
            const _aura = (unit && typeof passiveAuraStat === 'function');
            if (dt === 'physical') {
                const _pDef = ((typeof levelPowerStat === 'function') ? levelPowerStat(unit, 'def') : (unit?.def || 0)) + (_aura ? passiveAuraStat(unit, 'def') : 0);
                armor += Math.floor(_pDef * DEF_ARMOR_FOLD);
            } else if (dt === 'magic') {
                const _pMdef = ((typeof levelPowerStat === 'function') ? levelPowerStat(unit, 'mdef') : (unit?.mdef || 0)) + (_aura ? passiveAuraStat(unit, 'mdef') : 0);
                armor += Math.floor(_pMdef * MDEF_ARMOR_FOLD);
            }
            /* the zodiac blessing's DEF / M DEF share scales the WHOLE soak, stat included (it used to scale only the
               extra pool above, which is 0 on nearly every unit, so the blessing did nothing to defence) */
            if ((dt === 'physical' || dt === 'magic') && armor > 0) { const _zb = getZodiacBonus(unit); if (_zb.active) armor = Math.round(armor * _zb.m(dt === 'magic' ? 'mdef' : 'def')); }
            /* the celestial DEF buff (Lunar Eclipse, claimed at the middle nexus): the whole physical and magic soak */
            if (dt === 'physical' || dt === 'magic') { const sky = getSkyEventBonus(unit); if (sky.defMult !== 1 && armor > 0) armor = Math.round(armor * sky.defMult); }
            // the 'none' read returns the signed pool: the stat cards show DEF + it, so a debuff lowers the number
            return dt === 'none' ? armor : Math.max(0, armor);
        }

        function getEffectiveHealBonus(unit, baseAmount = 0, target = null) {
            const baseBonus = unit?.healBonus || 0;
            const terrainMult = target ? getTerrainHealMultiplier(target.x, target.y, target) : 1;
            const skyMult = getSkyEventBonus(unit).healMult || 1;   // the celestial event's healing buff: a share of the whole heal
            // the weather's heal share (Drought) is NOT here: battle.js applyHealingToUnit scales the whole heal by it
            const _zbH = getZodiacBonus(unit), zodiacMult = _zbH.active ? _zbH.m('heal') : 1;
            return Math.round(baseBonus * terrainMult * zodiacMult + baseAmount * (skyMult - 1));
        }

        function getEffectiveRevivePct(unit, basePct = 0.35) {
            if (!unit) return basePct;
            const skyMult = getSkyEventBonus(unit).healMult || 1;
            const weatherHealMult = unit ? getWeatherHealMult(unit.x, unit.y) : 1;
            return Math.max(0.1, Math.min(0.75, basePct * skyMult * weatherHealMult));
        }

        // axis: 'physical' (default) counts ATK-axis statuses/stages (Overclock,
        // Inspired, Discord…); 'magic' counts INT-axis statuses/stages instead
        // (Dark Pact, Harmonize, Neuralyzer, Drowsy…). Environmental and
        // streak bonuses feed both axes.
        function getEffectiveAttackBonus(unit, axis) {
            const sleepMod = getSleepAffinityModifier(unit).atk || 0;
            const terrainMod = getTerrainPreferenceModifier(unit).atk || 0;
            const weatherMod = getWeatherStatMod(unit).atk || 0;
            const streakBonus = getStreakAtkBonus(unit);
            const floorBonus = getSectionBuffs(unit).atk || 0;
            const statusDelta = (axis === 'magic' && typeof getStatusIntDelta === 'function')
                ? getStatusIntDelta(unit)
                : getStatusAtkDelta(unit);
            let bonus = sleepMod + terrainMod + weatherMod + streakBonus + floorBonus + statusDelta;
            { const _zb = getZodiacBonus(unit); if (_zb.active) bonus = Math.round(bonus * _zb.m(axis === 'magic' ? 'int' : 'atk')); }
            /* the celestial ATK buff (Blood Moon, claimed at the middle nexus): that share of ATK on physical hits,
               of M ATK on magic ones */
            {
                const sky = getSkyEventBonus(unit);
                const _sk = axis === 'magic' ? 'int' : 'atk';
                if (sky.atkMult !== 1) bonus += Math.round(((typeof levelPowerStat === 'function') ? levelPowerStat(unit, _sk) : ((_sk === 'int' ? unit.intStat : unit.atk) || 0)) * (sky.atkMult - 1));
            }
            return bonus;
        }

        function getEffectiveInt(unit) {
            if (!unit) return 0;
            const sleepMod = getSleepAffinityModifier(unit).int || 0;
            const terrainMod = getTerrainPreferenceModifier(unit).int || 0;
            const weatherMod = getWeatherStatMod(unit).int || 0;
            // INT-axis statuses (intDelta) + INT stages, via the shared getter.
            const stageMod = (typeof getStatusIntDelta === 'function') ? getStatusIntDelta(unit)
                : (typeof getStatStageDelta === 'function') ? getStatStageDelta(unit, 'int') : 0;
            const _zb = getZodiacBonus(unit);
            return Math.max(0, Math.round(((unit.intStat || 0) + sleepMod + terrainMod + weatherMod + stageMod) * (_zb.active ? _zb.m('int') : 1)));
        }

        /* ── VISION (2026-10-09, mondo: "a vision stat ... replacing awareness") ──────────────────────
           How many tiles (Manhattan) the unit sees: the race's base VISION (2-6) + passive/gear statBonus
           (folded into unit.vision at build) + the day/night, terrain and weather nudges (±1 tile each) +
           any status visionDelta, × the zodiac sky percent. A status with `visionSet` (Blind = 1) pins it.
           Clamped to VISION_RULES.minVision..maxVision. map.js isInVision / computeVisibleTiles read it
           through getUnitVisionRange. */
        function getStatusVisionOverride(unit) {
            if (!unit) return null;
            return getActiveStatusKeys(unit).reduce((override, key) => {
                const value = STATUS_DEFS[key]?.visionSet;
                return value == null ? override : (override == null ? value : Math.min(override, value));
            }, null);
        }

        function getEffectiveVision(unit) {
            if (!unit) return 0;
            const _vr = (typeof VISION_RULES !== 'undefined' && VISION_RULES) || {};
            const lo = Number.isFinite(_vr.minVision) ? _vr.minVision : 1;
            const hi = Number.isFinite(_vr.maxVision) ? _vr.maxVision : 8;
            const override = getStatusVisionOverride(unit);
            if (override != null) return Math.max(lo, Math.min(hi, override));
            const base = (unit.vision != null && Number.isFinite(+unit.vision)) ? +unit.vision : 3;
            const sleepMod = getSleepAffinityModifier(unit).vision || 0;
            const terrainMod = getTerrainPreferenceModifier(unit).vision || 0;
            const weatherMod = getWeatherStatMod(unit).vision || 0;
            const statusMod = getActiveStatusKeys(unit).reduce((n, key) => n + (STATUS_DEFS[key]?.visionDelta || 0), 0);
            const _zb = getZodiacBonus(unit);
            const v = Math.round((base + sleepMod + terrainMod + weatherMod + statusMod) * (_zb.active ? _zb.m('vision') : 1));
            return Math.max(lo, Math.min(hi, v));
        }

        /* Does a status cut this unit off from its team's shared sight (Blind, Jammed)? It still sees
           its own tiles; it only loses the allies' eyes for targeting. */
        function unitLosesSharedVision(unit) {
            if (!unit || !unit.status) return false;
            for (const key of Object.keys(unit.status)) {
                if ((unit.status[key] | 0) > 0 && STATUS_DEFS[key]?.noSharedVision) return true;
            }
            return false;
        }

        /* ── CRT (its own stat since 2026-10-09): the unit's crit percent (race base + passive/gear
           statBonus crt, folded into unit.crt at build) + any status crtDelta, 0..100. */
        function getEffectiveCrit(unit) {
            if (!unit) return 0;
            const base = (unit.crt != null && Number.isFinite(+unit.crt)) ? +unit.crt : 8;
            const statusMod = getActiveStatusKeys(unit).reduce((n, key) => n + (STATUS_DEFS[key]?.crtDelta || 0), 0);
            return Math.max(0, Math.min(100, Math.round(base + statusMod)));
        }

        function getEffectiveInspect(unit) {
            if (!unit) return 0;

            return Math.max(1, unit.inspect || 1);
        }

        function getInspectTileCount(unit) {
            /* ONE TILE A SCAN (mondo 2026-10-23: "inspect shouldnt grow with vision, it should only be 1 tile at a
               time for everyone"): every Inspect searches exactly the tile picked. How FAR away a unit may pick it
               (getEffectiveInspect: RACE_KITS inspect, the scanner trait, gear inspectBonus, Far Sight) is unchanged. */
            return 1;
        }

        function getDebuffIntModifier(sourceUnit, targetUnit) {
            if (!sourceUnit || !targetUnit) return 0;
            const diff = getEffectiveInt(sourceUnit) - getEffectiveInt(targetUnit);
            return Math.max(-0.18, Math.min(0.18, diff * 0.03));
        }

        function getStatusApplyChance(sourceUnit, targetUnit, payload = {}) {
            const baseByStatus = {
                burn: 0.84,
                poison: 0.84,
                marked: 0.88,
                stun: 0.86,
                jammed: 0.8,
                silence: 0.82,
                charm: 0.8,
                sleep: 0.82,
                freeze: 0.84,
                frozen: 0.84,
                blind: 0.9,
                broken: 0.8,
                stagger: 0.9,
                slow: 0.9,
                root: 0.86,
                discord: 0.9,
                // 2026-07-17: new debuffs. Taunt sticks often (a Tank whose
                // Provoke whiffs does nothing all round); minimize/hexed
                // resist like other strong single-target debuffs.
                taunt: 0.9,
                minimize: 0.84,
                hexed: 0.84
            };
            const base = Number(payload.chance ?? baseByStatus[payload.id] ?? 1);
            let chance;
            if (!sourceUnit || !targetUnit || sidesAllied(sourceUnit.player, targetUnit.player) || base >= 0.999) {
                chance = Math.max(0, Math.min(1, base));
            } else {
                chance = Math.max(0.6, Math.min(0.95, base + getDebuffIntModifier(sourceUnit, targetUnit)));
            }
            /* 🜂 Elemental affinity coupling (2026-09-01): resisting an
               element also hardens against its status — resist HALVES the
               stick chance, immune/absorb zeroes it (applyStatusPayload also
               hard-gates those, so the zero mostly keeps this function's
               callers/forecasts honest). Applied OUTSIDE the 0.6 floor above,
               otherwise the floor would cancel the resistance. Coupling map:
               data.js ELEMENTAL_STATUS (burn/frozen/poison, unconditional) +
               ELEMENT_RIDER_STATUS (stun, only off a lightning-element hit —
               payload._element is stamped by applyDamageToUnit). */
            if (targetUnit && typeof statusAffinityElement === 'function'
                && typeof unitElementAffinity === 'function') {
                const _cplEl = statusAffinityElement(payload.id, payload._element || null);
                const _cplAff = _cplEl ? unitElementAffinity(targetUnit, _cplEl) : null;
                if (_cplAff === 'immune' || _cplAff === 'absorb') return 0;
                if (_cplAff === 'resist') chance *= 0.5;
            }
            return chance;
        }

        function getComboKey(weaponA, weaponB) {
            if (!weaponA || !weaponB) return null;
            return [weaponA, weaponB].sort().join('|');
        }

        function getComboForUnits(unitA, unitB) {
            const typeA = (unitA.types || [])[0];
            const typeB = (unitB.types || [])[0];
            if (!typeA || !typeB) return null;
            const key = [typeA, typeB].sort().join('|');
            const combo = COMBO_REGISTRY[key];
            if (!combo) return null;
            return {
                ...combo,
                key,
                typeA,
                typeB,
                // Marks this as a two-unit combo for the HUD (desc bar swaps
                // the MP line for the initiator+partner AP cost).
                _isCombo: true
            };
        }

        const COMBO_COOLDOWN_ROUNDS = 3;

        function getComboPartners(unit, requireEnemyInRange = true) {
            if (!unit || unit.dead) return [];
            if (!unitCanCombo(unit)) return [];
            if ((unit.ap || 0) < COMBO_AP_COST_INITIATOR) return [];
            const rd = state.round || 0;
            if (rd - (unit._lastComboRound || -99) < COMBO_COOLDOWN_ROUNDS) return [];

            const partners = aliveUnitsOnFloor(unit.player).filter(a =>
                a.id !== unit.id &&
                !(typeof isUnitRealmShieldedFrom === 'function' && isUnitRealmShieldedFrom(a, unit)) &&   // 🌑 never across the Shadow Realm's line
                (a.ap || 0) >= COMBO_AP_COST_PARTNER &&
                Math.abs(a.x - unit.x) + Math.abs(a.y - unit.y) === 1 &&
                getComboForUnits(unit, a) !== null &&
                (rd - (a._lastComboRound || -99)) >= COMBO_COOLDOWN_ROUNDS
            );
            if (!requireEnemyInRange) return partners;

            /* Target-availability filter — MUST mirror what doComboAttack and
               the combo target drum (_hrlgComboBlades) actually validate, or
               the Combo button lights up for a pair that dead-ends at "No
               enemy in combo range". That means: range measured from the
               INITIATOR only (doComboAttack never checks the partner's
               distance), 3D combatDist (elevation counts), default range 3
               (not 1), line of sight clear, and — with fog on — the target
               actually visible to the initiator. Support combos (heal/buff
               kinds) aim at ALLIES instead, so they check ally reach. */
            const enemies = state.units.filter(u => sidesHostile(u.player, unit.player) && !u.dead && !u._dying);   // THE ONE SIDE QUESTION (step S)
            const allies = state.units.filter(u => sidesAllied(u.player, unit.player) && !u.dead && !u._dying).filter(a => a.id !== unit.id);
            const _cpDist = (u) => (typeof combatDist === 'function')
                ? combatDist(unit.x, unit.y, unit.z ?? 0, u.x, u.y, u.z ?? 0)
                : Math.abs(unit.x - u.x) + Math.abs(unit.y - u.y);
            const _cpFogSees = (u) => typeof visionGatesTargeting !== 'function' || !visionGatesTargeting(unit)
                || typeof isInVision !== 'function' || isInVision(unit, u.x, u.y, u.z);
            return partners.filter(partner => {
                const combo = getComboForUnits(unit, partner);
                if (!combo) return false;
                const comboRange = combo.range || 3;
                const isOffensive = ['damage', 'multiHit', 'aoe', 'lifeDrain'].includes(combo.kind);
                const pool = isOffensive ? enemies : allies;
                return pool.some(t => {
                    const d = _cpDist(t);
                    if (d < 1 || d > comboRange) return false;
                    if (isOffensive && !_cpFogSees(t)) return false;
                    if (typeof isRangeBlockedByTerrain === 'function'
                        && (Math.abs(unit.x - t.x) + Math.abs(unit.y - t.y)) >= 1
                        && isRangeBlockedByTerrain(unit.x, unit.y, t.x, t.y, unit.z)) return false;
                    return true;
                });
            });
        }

        function getComboTypeSynergy(unitA, unitB) {
            const typesA = unitA.types || [];
            const typesB = unitB.types || [];
            const shared = typesA.filter(t => typesB.includes(t));
            if (shared.length > 0) return {
                mult: 1.30,
                label: 'Same-type synergy!'
            };

            return {
                mult: 1.0,
                label: null
            };
        }

        function getComboTypeSynergyVsTarget(unitA, unitB, target) {
            const base = getComboTypeSynergy(unitA, unitB);

            const targetTypes = target?.types || [];
            let typeBonus = 0;
            for (const atkType of [...(unitA.types || []), ...(unitB.types || [])]) {
                const chart = TYPE_CHART[atkType];
                if (chart) {
                    for (const tType of targetTypes) {
                        if (chart.strongVs.includes(tType)) typeBonus += 0.15;
                        if (chart.weakVs && chart.weakVs.includes(tType)) typeBonus -= 0.10;
                    }
                }
            }
            return {
                mult: base.mult + typeBonus,
                label: base.label,
                typeBonus
            };
        }

        let SPAWNS = {
            1: [{x:0,y:2},{x:0,y:3},{x:0,y:4},{x:0,y:5}],
            2: [{x:7,y:2},{x:7,y:3},{x:7,y:4},{x:7,y:5}]
        };

        function emptyLoadout() {
            return {
                spells: Array(CONFIG.unitSkillSlots).fill(''),
                items: {
                    healPotion: 0,
                    manaPotion: 0,
                    scanner: 0,
                    humanBane: 0,
                    divineBane: 0,
                    unholyBane: 0,
                    techBane: 0,
                    anomalyBane: 0,
                    alienBane: 0,
                    panacea: 0,
                    warpStone: 0
                },
                equipment: emptyEquipment()
            };
        }

        /* ══ THE LAST ROSTER (2026-09-15) — the party you took into battle last.
           battle.js startMatch files the HUMAN seat's party here (standard
           matches only: never a campaign, a Mystery Dungeon floor, the spell
           lab or a tutorial lesson); the D.O.O.R. HQ pause menu (map.js
           _hqOpenPause → PARTY) reads it back and builds each member with
           createUnit for the sheet. Viewer-local (localStorage), nothing on
           `state`, nothing relayed (RULE #2). ══ */
        const LAST_PARTY_KEY = 'ew_last_party_v1';
        function _lastPartySeat() {
            try {
                if (typeof window.isOnlineMatch === 'function' && window.isOnlineMatch() && typeof window.getLocalPlayer === 'function') return window.getLocalPlayer() || 1;
            } catch (e) {}
            return [1, 2].find(p => state.controllers && state.controllers[p] === CTRL.LOCAL) || 1;
        }
        function recordLastParty(opts) {
            opts = opts || {};
            try {
                const seat = opts.seat || _lastPartySeat();
                const builds = Array.isArray(state.partyBuilds?.[seat]) ? state.partyBuilds[seat] : [];
                if (!builds.length) return null;
                const members = builds.map((cls, i) => {
                    const meta = (state.partyMeta && state.partyMeta[seat] && state.partyMeta[seat][i]) || {};
                    const lo = (state.loadouts && state.loadouts[seat] && state.loadouts[seat][i]) || null;
                    return {
                        cls: String(cls || (typeof UNIT_CLASS !== 'undefined' ? UNIT_CLASS : 'Vessel')),
                        name: (state.partyNames && state.partyNames[seat] && state.partyNames[seat][i]) || '',
                        meta: {
                            race: meta.race || '', gender: meta.gender || '',
                            customSpells: Array.isArray(meta.customSpells) ? meta.customSpells.filter(Boolean).slice() : null,
                            spellUpgrades: (meta.spellUpgrades && typeof meta.spellUpgrades === 'object') ? JSON.parse(JSON.stringify(meta.spellUpgrades)) : null,   // THE UPGRADES (Phase 5)
                            zodiac: meta.zodiac || '', appearance: meta.appearance || null,
                        },
                        loadout: lo ? {
                            spells: Array.isArray(lo.spells) ? lo.spells.slice() : [],
                            items: Object.assign({}, lo.items || {}),
                            equipment: Object.assign({}, lo.equipment || {}),
                        } : null,
                    };
                });
                const rec = { v: 1, at: Date.now(), seat, mode: opts.mode || state.gameMode || '', map: opts.map || '', members };
                try { localStorage.setItem(LAST_PARTY_KEY, JSON.stringify(rec)); } catch (e) {}
                window._ewLastPartyCache = rec;
                return rec;
            } catch (e) { console.warn('[roster] could not file the party', e); return null; }
        }
        function loadLastParty() {
            if (window._ewLastPartyCache) return window._ewLastPartyCache;
            try {
                const raw = localStorage.getItem(LAST_PARTY_KEY);
                const rec = raw ? JSON.parse(raw) : null;
                if (rec && rec.v === 1 && Array.isArray(rec.members) && rec.members.length) { window._ewLastPartyCache = rec; return rec; }
            } catch (e) {}
            return null;
        }
        window._ewRecordLastParty = recordLastParty;
        window._ewLoadLastParty = loadLastParty;

        function getItemCapForClass(cls, itemKey, meta) {
            /* THE JOBS REMOVAL (2026-09-27): no Agent job — pass the UNIT and the Field Operative passive's scannerCap lifts it (battle.js' copy wins at runtime)
               THE SPELL AUDIT F6 (2026-10-26): or a class string + the slot's party meta (its kit's rows) */
            if (itemKey === 'scanner') return Math.max(1, (cls && typeof cls === 'object' && typeof unitPassiveMax === 'function') ? (unitPassiveMax(cls, 'scannerCap') || 0)
                : ((meta && Array.isArray(meta.customSpells) && typeof passiveIdsMax === 'function') ? passiveIdsMax(meta.customSpells, 'scannerCap', meta.spellUpgrades) : 0));
            return ITEM_RULES[itemKey].max;
        }

        /* THE ONE-WAY DOOR (CAPTURE_PLAN.md §3.1, 2026-09-25): a `story: true` item (the capture doors) is legal only in a
           story fight — the party's bag is on (state.partyBag, set by map.js for an encounter) and the match is not online. */
        function _storyLoadoutOn() {
            try {
                if (typeof window !== 'undefined' && typeof window.isOnlineMatch === 'function' && window.isOnlineMatch()) return false;
                return !!(typeof state !== 'undefined' && state && state.partyBag && state.partyBag.items);
            } catch (e) { return false; }
        }
        function normalizeLoadoutForClass(loadout, cls, meta) {
            const normalized = emptyLoadout();
            normalized.spells = [];
            for (const [iKey, iRule] of Object.entries(ITEM_RULES)) {
                const cap = (iRule.fieldOnly || (iRule.story && !_storyLoadoutOn())) ? 0 : getItemCapForClass(cls, iKey, meta);   // THE BAG (2026-09-20): a field-only item never enters a battle loadout; THE ONE-WAY DOOR: a story-only item only in a story fight
                normalized.items[iKey] = Math.max(0, Math.min(cap, Number(loadout?.items?.[iKey] || 0)));
            }
            let totalItems = Object.values(normalized.items).reduce((a, b) => a + b, 0);
            while (totalItems > CONFIG.unitItemSlots) {
                const trimOrder = Object.keys(ITEM_RULES).filter(k => ITEM_RULES[k].baneType).concat(['adrenalStim','bulwarkStim','psiStim','manaPotion','healPotion','scanner']);
                let trimmed = false;
                for (const k of trimOrder) { if (normalized.items[k] > 0) { normalized.items[k]--; trimmed = true; break; } }
                if (!trimmed) break;
                totalItems = Object.values(normalized.items).reduce((a, b) => a + b, 0);
            }

            normalized.equipment = { accessory1: null, accessory2: null };
            if (loadout?.equipment) {
                normalized.equipment.accessory1 = loadout.equipment.accessory1 || null;
                normalized.equipment.accessory2 = loadout.equipment.accessory2 || null;
            }
            return normalized;
        }

        function buildDefaultLoadouts(partyMeta) {
            const out = {
                1: [],
                2: []
            };
            [1, 2].forEach(player => {
                const builds = DEFAULT_BUILDS[player] || [];
                const size = Math.max(CONFIG.teamSize, builds.length);
                for (let i = 0; i < size; i++) {

                    if (typeof randomSpellLoadoutForClass === 'undefined') {
                        out[player].push(emptyLoadout());
                    } else {
                        const cls = builds[i] || UNIT_CLASS;
                        const meta = partyMeta?.[player]?.[i] || { race: _defaultPartyRace(player, i) };
                        const race = meta.race || '';
                        out[player].push(optimizeLoadoutForClass(cls, race));
                    }
                }
            });
            return out;
        }

        function buildDefaultPartyNames() {
            return {
                1: DEFAULT_BUILDS[1].map(cls => getDefaultUnitName(cls)),
                2: DEFAULT_BUILDS[2].map(cls => getDefaultUnitName(cls))
            };
        }

        function sanitizeUnitName(name, fallback) {
            const clean = String(name || '').trim();
            return clean ? clean.slice(0, 18) : fallback;
        }

        /* THE NAMES (mondo, 2026-09-30): no random names. A unit is named its race until the player types a name —
           an empty party name IS the default, and createUnit's race label (getRaceLabel) stands in for it. */
        function getDefaultUnitName(cls) {
            return '';
        }

        /* THE JOBS REMOVAL (the user 2026-09-27): one neutral class — any build normalizes to data.js UNIT_CLASS */
        function normalizeClassName(cls, fallback = null) {
            return (typeof UNIT_CLASS !== 'undefined') ? UNIT_CLASS : 'Vessel';
        }

        function repairPartyBuilderState() {
            ensurePartyMeta();
            [1, 2].forEach(player => {
                if (!Array.isArray(state.partyBuilds?.[player])) state.partyBuilds[player] = [];
                if (!Array.isArray(state.partyNames?.[player])) state.partyNames[player] = [];
                if (!Array.isArray(state.loadouts?.[player])) state.loadouts[player] = [];
                if (!Array.isArray(state.partyMeta?.[player])) state.partyMeta[player] = [];

                const repairedClasses = [];
                const repairedNames = [];
                const repairedLoadouts = [];
                const repairedMeta = [];

                /* THE PARTY (2026-09-19): an encounter seats EXACTLY its members — window._ewPartySlots[player] (map.js _msConfirm,
                   cleared once the units are made) caps the pad below CONFIG.teamSize (the reserves roster) */
                const _slotsCap = (typeof window !== 'undefined' && window._ewPartySlots && window._ewPartySlots[player] > 0) ? window._ewPartySlots[player] : null;
                const slotCount = Math.max(_slotsCap || CONFIG.teamSize, state.partyBuilds[player].length);

                for (let idx = 0; idx < slotCount; idx++) {
                    const cls = normalizeClassName(state.partyBuilds[player][idx]);
                    repairedClasses.push(cls);
                    repairedNames.push(normalizeDisplayedUnitName(state.partyNames[player]?.[idx], cls, player, idx));
                    let repairedLo = normalizeLoadoutForClass(state.loadouts[player]?.[idx] || emptyLoadout(), cls, state.partyMeta?.[player]?.[idx]);
                    const archetype = getDefaultIdentity();
                    const priorMeta = state.partyMeta[player]?.[idx] || {};
                    // For the local human (player 1), don't fall back to a locked
                    // default race — pick an owned vessel so the team can pass
                    // the unlock gate on Lock In / Start.
                    const slotRace = _defaultPartyRace(player, idx);
                    const defaultRace = (player === 1 ? ownedRaceForSlot(slotRace) : null) || slotRace || 'door agent';
                    const race = priorMeta.race || defaultRace;

                    // The builder keeps a unit's spells in partyMeta.customSpells
                    // (that's what actually arms the unit — see createUnit), NOT in
                    // loadout.spells. So a fully-built party normally has an empty
                    // repairedLo.spells. Treat the unit as "blank" only when it has
                    // neither loadout spells nor customSpells — otherwise this would
                    // re-roll a chosen party every lock-in / match start.
                    const hasCustomSpells = Array.isArray(priorMeta.customSpells) && priorMeta.customSpells.some(s => s);
                    const hasAnySpell = repairedLo.spells.some(s => s) || hasCustomSpells;
                    if (!hasAnySpell && typeof randomSpellLoadoutForClass === 'function') {
                        // Borrow ONLY the rolled spells for a truly empty slot; keep
                        // the player's chosen items/accessories intact (don't wipe or
                        // randomize them). Items/equipment are only filled from the
                        // fresh roll when the player hasn't set any of their own.
                        const freshLo = randomSpellLoadoutForClass(cls, race, priorMeta.gender);
                        repairedLo.spells = freshLo.spells;
                        const hasItems = Object.values(repairedLo.items || {}).some(v => v > 0);
                        if (!hasItems) repairedLo.items = freshLo.items;
                        const hasEquip = repairedLo.equipment && Object.values(repairedLo.equipment).some(v => v);
                        if (!hasEquip) repairedLo.equipment = freshLo.equipment;
                    }

                    repairedLoadouts.push(repairedLo);
                    const rebuiltMeta = {
                        race: race,
                        gender: priorMeta.gender || archetype.gender || 'other',
                        appearance: (priorMeta.appearance && typeof priorMeta.appearance.cast === 'string' && priorMeta.appearance.cast) ? { cast: priorMeta.appearance.cast }   // THE CAST ON THE BOARD: a story character's own model survives the repair
                            : (typeof ewCreatorLookRace === 'function' ? ewCreatorLookRace(race) : race === 'door agent') && typeof normalizeCharacterAppearance === 'function' ? normalizeCharacterAppearance(priorMeta.appearance) : null,   // HOMOSAPIEN OUT (2026-10-23): the DOOR Agent's creator look survives the repair too
                        zodiac: priorMeta.zodiac || archetype.zodiac || 'aries',
                        sleepPreference: priorMeta.sleepPreference || archetype.sleepPreference || 'none',
                        terrainPreference: getTerrainPreferenceForRace(race),
                        weatherPreference: priorMeta.weatherPreference || archetype.weatherPreference || 'none',
                        dominantHand: priorMeta.dominantHand || 'right'
                    };

                    if (Array.isArray(priorMeta.customSpells) && priorMeta.customSpells.length > 0) {
                        rebuiltMeta.customSpells = priorMeta.customSpells.slice();
                    }
                    /* THE UPGRADES (SPELL_LIBRARY_PLAN.md Phase 5): the kit's upgrade map rides beside customSpells */
                    if (priorMeta.spellUpgrades && typeof priorMeta.spellUpgrades === 'object') {
                        rebuiltMeta.spellUpgrades = JSON.parse(JSON.stringify(priorMeta.spellUpgrades));
                    }

                    if (!rebuiltMeta.customSpells && repairedLo.spells.some(s => s)) {
                        rebuiltMeta.customSpells = repairedLo.spells.filter(Boolean).slice(0, CONFIG.unitSkillSlots);
                    }

                    /* THE PARTY (2026-09-19): the member's id + carried vitals ride the identity into createUnit and out to the commit */
                    if (priorMeta.partyId) rebuiltMeta.partyId = priorMeta.partyId;
                    if ((priorMeta.storyLevel | 0) > 0) { rebuiltMeta.storyLevel = priorMeta.storyLevel | 0; if (Number.isFinite(+priorMeta.storyXp)) rebuiltMeta.storyXp = +priorMeta.storyXp; }   // THE LEVELS (2026-09-21): a story-mode unit is built at its ledger's level (map.js createUnit)
                    ['hp', 'hpMax', 'mp', 'mpMax'].forEach(k => { if (priorMeta[k] != null && Number.isFinite(+priorMeta[k])) rebuiltMeta[k] = priorMeta[k]; });
                    if ((priorMeta.ulv | 0) > 0) rebuiltMeta.ulv = priorMeta.ulv | 0;   // THE MASTERY LEVEL (2026-11-11): the online guest's cosmetic level rides to the unit (battle.js _mlStampUnit)
                    if (priorMeta._campaignLevel != null) rebuiltMeta._campaignLevel = priorMeta._campaignLevel;
                    if (priorMeta._campaignXp != null) rebuiltMeta._campaignXp = priorMeta._campaignXp;
                    if (priorMeta._campaignRosterId) rebuiltMeta._campaignRosterId = priorMeta._campaignRosterId;
                    if (Array.isArray(priorMeta._campaignSpells)) rebuiltMeta._campaignSpells = priorMeta._campaignSpells.slice();
                    if (priorMeta._campaignAlly) rebuiltMeta._campaignAlly = priorMeta._campaignAlly;
                    if (priorMeta._campaignEnemyLevel != null) rebuiltMeta._campaignEnemyLevel = priorMeta._campaignEnemyLevel;
                    if (priorMeta._campaignEnemyXp != null) rebuiltMeta._campaignEnemyXp = priorMeta._campaignEnemyXp;
                    repairedMeta.push(rebuiltMeta);
                }

                state.partyBuilds[player] = repairedClasses;
                state.partyNames[player] = repairedNames;
                state.loadouts[player] = repairedLoadouts;
                state.partyMeta[player] = repairedMeta;
            });
            return true;
        }

        function renderBuilderFallback(reason = null) {
            repairPartyBuilderState();
            const fallbackTarget = document.getElementById('builderOverlay') || builderEl;
            const issueNote = reason ? `<div class="tiny-note" style="margin:0 0 12px;color:#ffd3d3">Builder recovery mode is active because the richer builder hit an error. Core party editing is still available.</div>` : '';
            fallbackTarget.innerHTML = `<div class="builder-center">${issueNote}${[1,2].map(player => {
        const sectionHidden = player === 2 && !state.showPlayer2Builder;
        return `
          <div class="party-builder-section player${player}" ${sectionHidden ? 'style="display:none"' : ''}>
            <div class="party-builder-header">
              <h3 class="party-builder-title">Player ${player} Party</h3>
              <span class="party-badge">${player === 1 ? 'Human Player' : 'Computer Opponent'}</span>
            </div>
            <div class="party-builder-meta">Recovery builder: name editing only, so you can get back into combat fast.</div>
            <div class="slot-grid">${state.partyBuilds[player].map((clsName, idx) => `
              <div class="slot-card">
                <div class="builder-unit-head">
                  ${typeof renderUnitSprite === 'function' ? renderUnitSprite(clsName, player, 'builder-sprite', state.partyMeta?.[player]?.[idx]?.race || '', getDefaultEquipment(clsName), state.partyMeta?.[player]?.[idx]?.gender || '') : `<div class="builder-sprite" style="width:48px;height:48px;background:#333;border-radius:4px"></div>`}
                  <div class="builder-unit-label">Player ${player} Slot ${idx + 1}</div>
                </div>
                <div class="form-grid" style="display:grid;grid-template-columns:1fr;gap:8px;margin-top:10px">
                  <label>Name<input type="text" id="p${player}-slot${idx}-name" maxlength="18" value="${escapeHtml(normalizeDisplayedUnitName(state.partyNames?.[player]?.[idx], clsName, player, idx))}" /></label>
                </div>
              </div>
            `).join('')}</div>
          </div>
        `;
      }).join('')}</div>`;
            /* THE JOBS REMOVAL (the user 2026-09-27): the recovery builder's job select is gone (one neutral class) */
        }

        function isGeneratedDefaultName(name, cls, player = null, idx = null) {
            const clean = String(name || '').trim();
            if (!clean) return true;
            const defaults = new Set([
                getDefaultUnitName(cls),
                `${player === 1 ? 'P1' : 'P2'} ${cls}`,
                `${player === 1 ? 'P1' : 'P2'} ${cls} ${Number(idx) + 1}`,
                `Player ${player} ${cls}`
            ].filter(Boolean));
            if (defaults.has(clean)) return true;
            /* THE NAMES (2026-09-30): the slot's own race label (either gender, any case) is the default too — it is never filed as a name */
            try {
                const race = (typeof state !== 'undefined' && player != null && idx != null) ? state.partyMeta?.[player]?.[idx]?.race : null;
                if (race && typeof getRaceLabel === 'function') {
                    const lc = clean.toLowerCase();
                    if (['male', 'female'].some(g => String(getRaceLabel(race, g) || '').toLowerCase() === lc) || race.toLowerCase() === lc) return true;
                }
            } catch (e) {}
            return false;
        }

        function normalizeDisplayedUnitName(name, cls, player, idx) {
            return isGeneratedDefaultName(name, cls, player, idx) ? getDefaultUnitName(cls) : sanitizeUnitName(name, getDefaultUnitName(cls));
        }

        function optimizeLoadoutForClass(cls, race) {
            return randomSpellLoadoutForClass(cls, race);
        }

        function optimizeUnitLoadout(player, idx) {
            if (isOnlineMatch() && player !== getLocalPlayer()) {
                addLog("You can only reset your own team to defaults.");
                return;
            }
            syncPartyBuildsFromInputs();
            const cls = state.partyBuilds[player][idx];
            const race = state.partyMeta?.[player]?.[idx]?.race || '';
            state.loadouts[player][idx] = optimizeLoadoutForClass(cls, race);
            const fallback = getDefaultUnitName(cls);
            state.partyNames[player][idx] = sanitizeUnitName(state.partyNames[player][idx], fallback);
            addLog(`Reset Player ${player} Slot ${idx + 1} to its default loadout.`);
            state.teamLockedIn = false;
            render();
        }

        /* THE JOBS REMOVAL (the user 2026-09-27): the name is history (no jobs, no secondary job) — kept because
           battle.js calls it. Every unit rolls a random legal kit from its race's pool (data.js buildTreeLegalLoadout);
           the old flat per-job pools (classRestriction / isSpellNativeToClass) are gone with the jobs. */
        function applyRandomSpellsAndSecJob(meta, cls) {
            if (!meta) return;
            if (typeof buildTreeLegalLoadout !== 'function') return;
            const c = cls || UNIT_CLASS;
            meta.customSpells = buildTreeLegalLoadout(meta.race || '', c, '', undefined, undefined, meta.gender);
            /* THE UPGRADES (Phase 5): the leftover SP buys random allowed upgrades (damage first) */
            meta.spellUpgrades = (typeof buildRandomUpgrades === 'function') ? buildRandomUpgrades(meta.race || '', c, meta.customSpells) : {};
        }

        /* THE PLAN DRAFT (2026-10-23, AI plan Phase 4): a HARD CPU in VS CPU picks its races for a plan instead of at
           random — brawl, siege (the mode has a Cube win) or Key hunt (the mode has a Keys win) — scored from data.js
           RACE_BASE_STATS / raceKit and drawn from each role's top ten so teams still vary. Easy / Normal, D.O.O.R.
           crossings and story encounters (a pinned pool / lead), online and the labs keep the random roll. One of each
           unit stays (a race is never picked twice). The plan is readable at window._ewCpuDraftPlan. */
        function _cpuPlanDraft(size) {
            try {
                if ((window.EW_AI_DIFFICULTY || 'normal') !== 'hard') return null;
                if (state.devAutoSim || (typeof isOnlineMatch === 'function' && isOnlineMatch())) return null;
                if (typeof RACE_BASE_STATS === 'undefined' || typeof raceKit !== 'function') return null;
                const mode = (typeof getActiveMultiplayerMode === 'function') ? getActiveMultiplayerMode() : null;
                const wcs = (mode && Array.isArray(mode.winConditions)) ? mode.winConditions : [];
                const plans = ['brawl'];
                if (wcs.includes('tower_destroyed')) plans.push('siege');
                if (wcs.includes('hourglasses_collected') && mode.hasHourglasses !== false) plans.push('keys');
                const plan = plans[randInt(plans.length)];
                let pool = AVAILABLE_RACES.filter(r => RACE_BASE_STATS[r]);
                if (typeof isRace3DReady === 'function') { const r3 = pool.filter(r => isRace3DReady(r)); if (r3.length) pool = r3; }
                if (typeof demoRacePool === 'function') pool = demoRacePool(pool);   // THE DEMO: the hard CPU drafts from the demo roster
                if (pool.length < size) return null;
                const mv = st => (typeof moveFromSpd === 'function') ? moveFromSpd(st.spd || 0) : 3;
                const score = {
                    brawl: r => { const st = RACE_BASE_STATS[r]; return Math.max(st.atk || 0, st.int || 0) + ((st.def || 0) + (st.mdef || 0)) * 0.4 + (st.hp || 0) * 0.08; },
                    siege: r => { const st = RACE_BASE_STATS[r]; return Math.max(st.atk || 0, st.int || 0) * 1.4 + (st.hp || 0) * 0.05 + raceKit(r).range * 20; },
                    keys: r => { const st = RACE_BASE_STATS[r]; return (st.vision || 0) * 60 + raceKit(r).inspect * 90 + mv(st) * 40 + (st.hp || 0) * 0.03; },
                };
                // a plan team: two specialists for siege / keys, the rest brawlers
                const roles = Array.from({ length: size }, (_, i) => (plan !== 'brawl' && i < Math.min(2, size - 1)) ? plan : 'brawl');
                const picks = [];
                for (const role of roles) {
                    const top = pool.filter(r => !picks.includes(r)).sort((a, b) => score[role](b) - score[role](a)).slice(0, 10);
                    if (!top.length) return null;
                    picks.push(top[randInt(top.length)]);
                }
                window._ewCpuDraftPlan = plan;
                return picks;
            } catch (e) { return null; }
        }

        function optimizeRandomizeParty(player) {
            const size = Math.max(CONFIG.teamSize, state.partyBuilds?.[player]?.length || 0);

            if (!state.partyMeta) state.partyMeta = {};
            /* CPU side of a D.O.O.R. crossing: draw from the pinned native pool. */
            const pinned = (player === 2 && typeof window !== 'undefined' && Array.isArray(window._hqCpuPool)) ? window._hqCpuPool : null;
            // Hard VS CPU drafts for a plan (never over a crossing's pool or an encounter's lead)
            const _drafted = (player === 2 && !pinned && !(window._hqEncounterLead || (window._hqPreselect && window._hqPreselect.encounter)))
                ? _cpuPlanDraft(size) : null;
            state.partyMeta[player] = randomizePartyIdentities(size, false, pinned || _drafted);
            /* THE ENCOUNTER · D2 (PHASE9_QUALITY_PLAN §6, 2026-09-16): the native the officer
               hit IS the enemy's lead — seat 1 of P2 wears its race, its gender and the
               room's name for it (data.js hqEncounterLead off _hqPreselect.encounter; the
               pool only pinned the race somewhere in the party). Every other seat is the
               pool's draw as before. */
            const _encSpec = (typeof window !== 'undefined') ? (window._hqEncounterLead || (window._hqPreselect && window._hqPreselect.encounter) || null) : null;   // map.js _msConfirm carries the lead past the preselect's null (measured 2026-09-16)
            const lead = (player === 2 && _encSpec && typeof hqEncounterLead === 'function') ? hqEncounterLead(_encSpec) : null;
            if (lead && state.partyMeta[player].length) {
                const m0 = randomizeIdentity(false, lead.race);
                if (m0.race === lead.race) { m0.gender = lead.gender; state.partyMeta[player][0] = m0; }
            }
            /* THE GROUP (2026-09-21): the target's roaming companions seat 2..k in their own races / genders (data.js hqEncounterLaunch
               → encounter.members); the rule's extra companions and the marker's line stay the pool's draw */
            const _grpMembers = (lead && _encSpec && Array.isArray(_encSpec.members)) ? _encSpec.members : [];
            _grpMembers.forEach((mm, k) => {
                const i = k + 1; if (!mm || !mm.race || i >= state.partyMeta[player].length) return;
                const mi = randomizeIdentity(false, mm.race);
                if (mi.race === mm.race) { if (mm.gender === 'male' || mm.gender === 'female') mi.gender = mm.gender; state.partyMeta[player][i] = mi; }
            });
            state.partyBuilds[player] = state.partyMeta[player].map(() => UNIT_CLASS);   // THE JOBS REMOVAL (2026-09-27)
            state.partyNames[player] = state.partyBuilds[player].map(cls => getDefaultUnitName(cls));
            if (lead && lead.name && state.partyMeta[player][0] && state.partyMeta[player][0].race === lead.race) state.partyNames[player][0] = sanitizeUnitName(lead.name, getDefaultUnitName(state.partyBuilds[player][0]));
            _grpMembers.forEach((mm, k) => { const i = k + 1; if (mm && mm.name && state.partyMeta[player][i] && state.partyMeta[player][i].race === mm.race) state.partyNames[player][i] = sanitizeUnitName(mm.name, getDefaultUnitName(state.partyBuilds[player][i])); });
            state.loadouts[player] = state.partyBuilds[player].map((cls, idx) =>
                optimizeLoadoutForClass(cls, state.partyMeta[player][idx]?.race || '')
            );

            state.partyBuilds[player].forEach((cls, idx) => {
                applyRandomSpellsAndSecJob(state.partyMeta[player][idx], cls);
            });
        }

        function copyUnitSlot(player, idx) {
            syncPartyBuildsFromInputs();
            const cls = state.partyBuilds[player][idx];
            state.copiedUnitBuild = {
                cls,
                name: normalizeDisplayedUnitName(state.partyNames[player][idx], cls, player, idx),
                loadout: JSON.parse(JSON.stringify(normalizeLoadoutForClass(state.loadouts[player][idx] || emptyLoadout(), cls, state.partyMeta?.[player]?.[idx])))
            };
            addLog(`${state.copiedUnitBuild.name} copied.`);
            render();
        }

        function pasteUnitSlot(player, idx) {
            if (!state.copiedUnitBuild) {
                ewToast('Copy a unit first.');
                return;
            }
            syncPartyBuildsFromInputs();
            const copied = state.copiedUnitBuild;
            state.partyBuilds[player][idx] = copied.cls;
            state.partyNames[player][idx] = sanitizeUnitName(copied.name, getDefaultUnitName(copied.cls));
            state.loadouts[player][idx] = normalizeLoadoutForClass(JSON.parse(JSON.stringify(copied.loadout)), copied.cls, state.partyMeta?.[player]?.[idx]);
            state.units = makeUnitsFromBuilds();
            addLog(`Pasted ${copied.name} into Player ${player} Slot ${idx + 1}.`);
            state.teamLockedIn = false;
            render();
        }

        function togglePlayer2BuilderVisibility() {
            state.showPlayer2Builder = !state.showPlayer2Builder;
            render();
        }

        const CTRL = {
            LOCAL: 'local',
            AI: 'ai',
            REMOTE: 'remote',
        };

        function isOnlineMatch() {
            return state.controllers[1] === CTRL.REMOTE || state.controllers[2] === CTRL.REMOTE;
        }

        function isHumanControlled(p) {
            return state.controllers[p] === CTRL.LOCAL || state.controllers[p] === CTRL.REMOTE;
        }

        /* THE ONE SIDE QUESTION (step S): who plays side p. The two seats read state.controllers as always; a side that is
           neither seat (3, 4, ...: onlookers who join a story fight, step 8) and has no entry there is the computer's, so its
           units are auto-played by the stock AI. Every "is this the CPU's unit?" check in battle.js asks this. */
        function sideController(p) {
            const c = state.controllers ? state.controllers[p] : undefined;
            if (c != null || !(p >= 3)) return c;   // seats 1 and 2, side 0 and a missing side read the table as before
            return CTRL.AI;
        }
        window.sideController = sideController;

        function getLocalPlayer() {
            if (window._NET && window._NET.online && window._NET.myPlayer) return window._NET.myPlayer;
            return 1;
        }

        function _buildersToUpdate() {
            return isOnlineMatch() ? [getLocalPlayer()] : [1, 2];
        }

        /* The player's own Music / SFX / Ambience slider levels survive a
           reload (localStorage `ew_audioVolumes`, written by ui.js
           _ewSaveAudioVolumes on every slider input). */
        function _ewSavedVolume(key, fallback) {
            try {
                const o = JSON.parse(localStorage.getItem('ew_audioVolumes') || 'null');
                const v = o ? Number(o[key]) : NaN;
                return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;
            } catch (e) { return fallback; }
        }

        const GS = {
            TITLE: 'title',
            MAIN_MENU: 'main_menu',
            MODE_SELECT: 'mode_select',
            LOBBY: 'lobby',
            PARTY_BUILDER: 'party_builder',
            BATTLE: 'battle',
            POST_MATCH: 'post_match',
            CAMPAIGN_CHAR_CREATE: 'campaign_char_create',
            CAMPAIGN_MAP: 'campaign_map',
            CHALLENGE_PICK: 'challenge_pick',
            /* D.O.O.R. headquarters — the walkable hub (map.js _hqEnter). */
            HQ: 'hq'
        };

        const state = {
            gameState: GS.TITLE,
            phase: 'setup',
            setupStep: 'builder',
            titleScreenVisible: true,
            audioUnlocked: false,
            currentMusic: null,
            currentBattleTrackKey: null,
            lastBattleTrackKey: null,
            musicVolume: _ewSavedVolume('music', 0.68),
            sfxVolume: _ewSavedVolume('sfx', 0.9),
            ambienceVolume: _ewSavedVolume('ambience', 0.8),
            activePlayer: 1,
            round: 0,
            selectedUnitId: null,
            focusedUnitId: null,
            hoverUnitId: null,
            showUnitInfo: false,
            actionMode: null,
            actionMenuView: 'root',
            nametagMode: 'name',   // THE NAMES (2026-09-30): a nameless unit's name IS its race, so 'name' shows a typed name and the race otherwise
            selectedTool: null,
            partyBuilds: structuredClone(DEFAULT_BUILDS),
            partyNames: buildDefaultPartyNames(),
            loadouts: buildDefaultLoadouts(),
            partyMeta: makeDefaultPartyMeta(),
            units: [],
            boardTerrain: [],
            boardHeights: [],
            boardColumns: [],
            boardObjects: [],
            /* Authored thin walls on tile edges (map editor "Walls & Roofs"):
               "x,y,N"/"x,y,W" → {z0,h,tex,texIn,cap,see,low,flip}. Serialized
               to online guests with the rest of the board state. */
            edgeWalls: {},
            hourglasses: [],
            hourglassBuffs: {
                1: 0,
                2: 0
            },
            hiddenItems: [],
            foundByPlayer: {
                1: new Set(),
                2: new Set()
            },
            scannedByPlayer: {
                1: new Set(),
                2: new Set()
            },
            searchedByPlayer: { 1: new Set(), 2: new Set() },   // THE SEARCH MAP (battle.js syncSearchMap)
            placed: false,
            winner: null,
            isRankedMatch: false,

            matchClock: null,
            matchScores: { 1: 0, 2: 0 },
            matchKills: { 1: 0, 2: 0 },
            sideTies: null,         // THE ONE SIDE QUESTION (step S): which sides stand together; null = every side alone (sidesAllied)
            suddenDeathActive: false,
            flags: null,
            roamingNexus: null,
            bombs: [],
            mirrors: [],
            doors: [],              // 🚪 DOOR_RACE_DESIGN (2026-09-14) — battle.js THE DOOR block
            captures: [],           // 🚪 THE ONE-WAY DOOR (CAPTURE_PLAN.md) — the sealed natives' records (battle.js captureDoorSeal)
            sealedUnits: [],        // 🚪 the SEALED bodies, off state.units for the rest of the fight
            _mirrorFreq: { 1: 0, 2: 0 },
            _trickRoomRounds: 0,
            _trickRoomOrderRound: null,
            _trickRoomOrderReversed: false,
            plantedSeeds: [],
            warpRunes: [],
            wards: [],
            _flairRevealTiles: {
                1: null,
                2: null
            },

            controllers: {
                1: CTRL.LOCAL,
                2: CTRL.AI
            },
            aiThinking: false,
            _winLogged: false,
            matchNumber: 1,
            record: {
                1: 0,
                2: 0
            },
            wins: {
                1: 0,
                2: 0
            },
            losses: {
                1: 0,
                2: 0
            },
            hitFlashIds: new Set(),
            healFlashIds: new Set(),
            statusWiggleIds: new Set(),
            attackAnimIds: new Set(),
            castAnimIds: new Set(),
            dodgeAnimIds: new Set(),
            _attackAnimDir: {},
            _dodgeAnimDir: {},
            battleDialogueQueue: [],
            battleDialogueTimer: null,
            selectedPanelFlash: null,
            pendingTarget: null,
            comboPartner: null,
            logEntries: [],
            _fullLogEntries: [],
            logDialogue: [],   // the combat text box beats the combat log keeps (battle.js _clogKeepBeats)
            showPlayer2Builder: false,
            copiedUnitBuild: null,
            savedTeamsSnapshot: null,
            matchHistory: [],
            lastCompletedMatch: null,
            devAutoSim: false,
            cameraDisabled: false,
            cinematicMode: false,
            dioramaMode: true,
            dioramaTiltDeg: 50,
            dioramaYawDeg: 0,
            dioramaCamZ: 900,
            teamVision: true,
            squadLeaderMode: false,
            squadLeaderUnitId: null,
            animationsDisabled: false,
            particleSettings: {
                projectiles: true,
                aoe: true,
                movement: true,
                healing: true,
                buffs: true,
                status: true,
                levelUp: true,
                death: true,
                combos: true,
            },
            fogOfWar: true,
            _fogAnchorUnitId: null,
            _fogRevealTiles: null,
            _visionWards: [],
            builderSelectedPlayer: 1,
            builderSelectedSlot: 0,
            devSimSpeed: 1,
            devSimTimer: null,
            /* TRAINING MATCH (2026-09-07): a VS-CPU game where the CPU's
               turns resolve instantly — battle.js _setAiTurbo flips _aiTurbo
               on while an AI unit is active (anims + camera off, delays ×64)
               and back off for the human's units. Match-select CPU TEMPO. */
            trainingMatch: false,
            partyGauge: 0,   // THE GAUGE CARRIES (2026-09-23): the party record's Entropy Gauge a story fight opens at (battle.js startMatch); 0 = none
            partyBag: null,  // THE SHARED BAG (2026-09-21): { seat, items } in a story fight — battle.js _partyBagBind makes every human-seat unit's items THAT object
            _elemSeen: {},   // THE ELEMENT KNOWLEDGE (2026-09-23): { 'race|element': 1 } — every combat-element hit this match (battle.js applyDamageToUnit; synced, the guest's box reads it)
            storyLevel: 0,   // THE STORY LEVEL (2026-09-21): a crossing filed from the building builds every unit at THE PARTY LEVEL (map.js _msConfirm → createUnit's cap branch); 0 = the PvP cap
            _aiTurbo: false,
            _preTurboVisualPrefs: null,
            activeZodiac: ZODIAC_CYCLE[0],
            zodiacOffset: 0,
            startingPlayer: 1,
            skyEvent: null,
            activeWeather: [],
            announcementQueue: [],
            _recentDefeats: [],
            uiDialog: null,
            teamLockedIn: false,
            pings: [],
            enemySightings: {
                1: {},
                2: {}
            },
            _turnBannerTimer: null,
            userZoomScale: 0,

            floors: null,

            isCampaign: false,
            campaignLevelId: null,
            campaignSave: null
        };

        Object.defineProperty(state, 'dioramaMode', {
            get() { return true; },
            set() {  },
            enumerable: true,
            configurable: false
        });

        document.body.classList.add('diorama-3d');

        Object.defineProperty(state, 'autoPlayers', {
            get() {
                return {
                    1: state.controllers[1] !== CTRL.LOCAL,
                    2: state.controllers[2] !== CTRL.LOCAL,
                };
            },
            set(val) {

                if (val && typeof val === 'object') {
                    if (val[1] === true && state.controllers[1] === CTRL.LOCAL) state.controllers[1] = CTRL.AI;
                    if (val[1] === false && state.controllers[1] === CTRL.AI) state.controllers[1] = CTRL.LOCAL;
                    if (val[2] === true && state.controllers[2] === CTRL.LOCAL) state.controllers[2] = CTRL.AI;
                    if (val[2] === false && state.controllers[2] === CTRL.AI) state.controllers[2] = CTRL.LOCAL;
                }
            },
            enumerable: false,
            configurable: true
        });

        Object.defineProperty(state, 'aiPlayer', {
            get() {
                if (state.controllers[2] === CTRL.AI) return 2;
                if (state.controllers[1] === CTRL.AI) return 1;
                return -1;
            },
            set(val) {

                if (val === -1 || val === null) {

                }
            },
            enumerable: false,
            configurable: true
        });

        const CAMPAIGN_SAVE_KEY = 'ew-campaign-v1';
        const _SAVE_KEYS = {
            gauntlet: 'ew-gauntlet-v1',
            survival: 'ew-survival-v1'
        };

        function _getCampaignSaveKey(type) {
            return _SAVE_KEYS[type] || CAMPAIGN_SAVE_KEY;
        }
        let _activeChallengeType = null;
        let _campaignRosterIdCounter = 0;

        function createRosterInstance(race, gender, _cls, name) {
            const id = 'roster_' + (_campaignRosterIdCounter++);
            const finalGender = gender || 'male';
            const finalName = name || (race.charAt(0).toUpperCase() + race.slice(1));

            /* THE JOBS REMOVAL (the user 2026-09-27): no job, no learn order — a recruit starts with the two
               lowest-tier active spells of its race's families (data.js raceFamilyPoolIds) */
            const tierOf = (sid) => (typeof spellTierOf === 'function') ? spellTierOf(sid) : 1;
            const racePool = (typeof raceFamilyPoolIds === 'function') ? raceFamilyPoolIds(race, finalGender) : [];
            const startingSpells = racePool
                .filter(sid => { const sp = (typeof SPELL_BY_ID !== 'undefined') ? SPELL_BY_ID[sid] : null; return !!sp && sp.kind !== 'passive'; })
                .sort((a, b) => tierOf(a) - tierOf(b))
                .slice(0, 2);

            return {
                id,
                race,
                gender: finalGender,
                name: finalName,
                cls: UNIT_CLASS,
                level: 1,
                xp: 0,
                spells: startingSpells.slice(),
                loadout: {
                    spells: startingSpells.slice(),
                    items: {},
                    equipment: {}
                }
            };
        }

        function newCampaignSave(firstUnit, challengeType) {
            _campaignRosterIdCounter = 0;
            const instance = createRosterInstance(
                firstUnit.race || 'door agent',
                firstUnit.gender || 'male',
                UNIT_CLASS,
                firstUnit.name || 'Recruit'
            );
            const cType = challengeType || 'survival';
            _activeChallengeType = cType;
            return {
                version: 1,
                challengeType: cType,
                gold: 0,
                highestLevelCleared: 0,
                levelStars: {},
                roster: [instance],
                unlockedRaces: [firstUnit.race || 'door agent'],
                unlockedSpells: [],
                partySlots: [instance.id],
                totalGoldEarned: 0,
                totalBattlesWon: 0,
                firstRun: false,

                currentBattle: 1,
                bestStreak: 0,
                runSeed: (Math.random() * 0x7FFFFFFF) | 0,
                runWins: 0,

                gauntletRetries: 0,
                gauntletStartTime: (cType === 'gauntlet') ? Date.now() : null,
                gauntletTotalTime: 0
            };
        }

        function saveCampaign(save) {
            if (!save) return;
            try {

                const maxId = save.roster.reduce((max, r) => {
                    const n = parseInt(r.id.replace('roster_', ''), 10);
                    return isNaN(n) ? max : Math.max(max, n);
                }, -1);
                _campaignRosterIdCounter = maxId + 1;

                const key = _getCampaignSaveKey(save.challengeType || _activeChallengeType);
                localStorage.setItem(key, JSON.stringify(save));
            } catch (e) {
                console.error('[Campaign] Save failed:', e);
            }
        }

        function loadCampaign(challengeType) {
            try {
                const key = _getCampaignSaveKey(challengeType || _activeChallengeType);
                const raw = localStorage.getItem(key);
                if (!raw) return null;
                const save = JSON.parse(raw);
                if (!save || save.version !== 1) {
                    console.warn('[Campaign] Save version mismatch or corrupt — ignoring.');
                    return null;
                }

                const maxId = save.roster.reduce((max, r) => {
                    const n = parseInt(r.id.replace('roster_', ''), 10);
                    return isNaN(n) ? max : Math.max(max, n);
                }, -1);
                _campaignRosterIdCounter = maxId + 1;
                _activeChallengeType = save.challengeType || challengeType || 'survival';

                if (!save.challengeType) save.challengeType = _activeChallengeType;
                if (typeof save.currentBattle !== 'number') save.currentBattle = 1;
                if (typeof save.bestStreak !== 'number') save.bestStreak = 0;
                if (typeof save.runSeed !== 'number') save.runSeed = (Math.random() * 0x7FFFFFFF) | 0;
                if (typeof save.runWins !== 'number') save.runWins = 0;
                if (typeof save.gauntletRetries !== 'number') save.gauntletRetries = 0;
                return save;
            } catch (e) {
                console.error('[Campaign] Load failed:', e);
                return null;
            }
        }

        function deleteCampaignSave(challengeType) {
            try {
                const key = _getCampaignSaveKey(challengeType || _activeChallengeType);
                localStorage.removeItem(key);
            } catch (e) {
                console.error('[Campaign] Delete failed:', e);
            }
        }

        window.createRosterInstance = createRosterInstance;
        window.newCampaignSave = newCampaignSave;
        window.saveCampaign = saveCampaign;
        window.loadCampaign = loadCampaign;
        window.deleteCampaignSave = deleteCampaignSave;
        window._activeChallengeType = null;
        Object.defineProperty(window, '_activeChallengeType', {
            get() { return _activeChallengeType; },
            set(v) { _activeChallengeType = v; },
            configurable: true
        });

        const dirty = {
            screenMode: true,
            builder: true,
            board: true,
            selectedUnit: true,
            teams: true,
            status: true,
            buttons: true,
            actionPanel: true,
            log: true,
            audio: true,
            dialog: true,
            infoPanel: true,
            hud: true
        };

        function markDirty(  ) {
            const flags = arguments;
            if (flags.length === 0) {
                for (const k in dirty) dirty[k] = true;
            } else {
                for (let i = 0; i < flags.length; i++) {
                    if (flags[i] in dirty) dirty[flags[i]] = true;
                }
            }

            try { window.dispatchEvent(_ewStateChangeEvent); } catch (_) {}
        }
        const _ewStateChangeEvent = new Event('ew-state-change');

        // Headless labs (window.EW_SIM_NO_RENDER): the DOM HUD/board/log
        // re-render after every AI action is pure cost when nobody is looking
        // — coalesce battle-phase renders to one per EW_SIM_DOM_RENDER_MS
        // (default 500 ms; dirty flags accumulate, so nothing is lost, the
        // trailing render catches up). Builder/transition phases render
        // normally. Uses the raw timer so the virtual sim clock can't collapse
        // the gap to zero.
        // THE LAB SWEEP (2026-10-30, mondo: the in-browser labs freeze): every
        // auto-sim with the animations hidden coalesces too, at 250 ms when the
        // board is drawn — the HUD, the turn order and the combat log rebuilt
        // after every AI action were 11 % of a Balance Lab's main thread (and
        // ~300 000 thrown-away DOM nodes for the collector) for a screen that
        // changes faster than anyone reads it.
        let _hlRenderLast = 0, _hlRenderTrail = 0;
        function renderIfDirty() {
            if (state.devAutoSim && !state._devSimShowAnims && state.phase === 'battle') {
                const now = performance.now();
                const gap = (window.EW_SIM_DOM_RENDER_MS > 0) ? window.EW_SIM_DOM_RENDER_MS : (window.EW_SIM_NO_RENDER ? 500 : 250);
                if (now - _hlRenderLast < gap) {
                    if (!_hlRenderTrail) {
                        const st = window._ewRawSetTimeout || window.setTimeout;
                        _hlRenderTrail = st(() => { _hlRenderTrail = 0; renderIfDirty(); }, gap);
                    }
                    return;
                }
                _hlRenderLast = now;
            }
            if (dirty.screenMode) {
                dirty.screenMode = false;
                renderScreenMode();
            }
            if (dirty.builder) {
                dirty.builder = false;
                try {
                    renderBuilder();
                } catch (e) {
                    console.error('renderBuilder failed', e);
                    renderBuilderFallback(e);
                }
            }
            if (dirty.board) {
                dirty.board = false;
                renderBoard();
                updateFloorUI();
                renderInventoryPanel();
            }
            if (dirty.selectedUnit) {
                dirty.selectedUnit = false;
                renderSelectedUnitPanel();
                renderInventoryPanel();
            }
            if (dirty.teams) {
                dirty.teams = false;
                renderTeams();
            }

            if (state.phase === 'battle') {
                if (typeof ensureBattleHUD === 'function') ensureBattleHUD();
                const _famUnit = (typeof _getHudActiveUnit === 'function') ? _getHudActiveUnit() : getSelectedUnit();
                if (typeof renderHudActions === 'function') renderHudActions(_famUnit);
                // Keep the subtitle prompt in sync with action-mode/menu state —
                // those changes don't always dirty the log, which used to be the
                // only path into _renderDialogueBox.
                if (typeof _renderDialogueBox === 'function') _renderDialogueBox(null);
                // THE DROP PICK (battle.js): a second click that names where a body goes frames its reach, once
                if (typeof _dropPickCamCheck === 'function') _dropPickCamCheck();
            }
            if (dirty.status) {
                dirty.status = false;
                renderStatus();
            }
            if (dirty.buttons) {
                dirty.buttons = false;
                renderButtons();
            }
            if (dirty.log) {
                dirty.log = false;
                renderLog();
            }
            if (dirty.audio) {
                dirty.audio = false;
                renderAudioControls();
            }
            if (dirty.dialog) {
                dirty.dialog = false;
                renderUiDialog();
            }
            if (dirty.infoPanel) {
                dirty.infoPanel = false;
                renderInfoPanel();
            }
            if (dirty.hud) {
                dirty.hud = false;
                if (state.phase === 'battle') {
                    if (typeof ensureBattleHUD === 'function') ensureBattleHUD();
                    if (typeof renderHudRoster === 'function') renderHudRoster();
                    if (typeof renderHudScoreboard === 'function') renderHudScoreboard();
                    if (typeof renderTurnClock === 'function') renderTurnClock();
                }
            }
            _postRenderHook();
        }

        let _renderRafId = 0;
        function scheduleRender() {
            if (!_renderRafId) {
                _renderRafId = requestAnimationFrame(() => {
                    _renderRafId = 0;
                    renderIfDirty();
                });
            }
        }

        let _hoverRafId = 0;
        let _hoverWork = null;
        function scheduleHoverRender(fn) {
            _hoverWork = fn;
            if (!_hoverRafId) {
                _hoverRafId = requestAnimationFrame(() => {
                    _hoverRafId = false;
                    if (_hoverWork) { _hoverWork(); _hoverWork = null; }
                });
            }
        }

        let _fogVisCacheKey = '';
        let _fogVisCacheResult = null;
        function computeVisibleTilesCached(player) {

            let key = player + '|' + (state.selectedUnitId || '') + '|' + (state.focusedUnitId || '') + '|' + (state.teamVision ? 'T' : 'F') + '|' + (state.squadLeaderMode ? 'SL' : '') + ((typeof VISION_RULES !== 'undefined' && VISION_RULES.enabled === false) ? '|LOS' : '')
                + '|S' + (((typeof fogSoloUnit === 'function') && fogSoloUnit(player)) || {}).id   // Blind / Jammed acting: its own sight only
                + '|R' + ((typeof realmViewKey === 'function' && realmViewKey()) || '')   // 🌑 a Shadow Realm turn is its own screen
                + '|C' + ((state._cube && state._cube.ver) || '') + '|P' + ((state._planet && state._planet.ver) || '');   // THE CUBE: a relay / a turn moves every square
            const alive = state.units;
            for (let i = 0; i < alive.length; i++) {
                const u = alive[i];
                if (!u.dead) key += '|' + u.id + ':' + u.x + ',' + u.y + ',' + (u.z ?? '') + 'v' + ((typeof getUnitVisionRange === 'function') ? getUnitVisionRange(u) : 0)
                    + (u._realmPartnerId && typeof shadowRealmKey === 'function' && shadowRealmKey(u) ? 'r' : '')
                    + (u.status && u.status.radioactive > 0 ? 'g' : '');   // ☢ a Radioactive unit glows through fog (map.js computeVisibleTiles)
            }

            if (state.wards) {
                for (const w of state.wards) key += '|w' + w.x + ',' + w.y + ':' + w.owner;
            }
            if (state.doors) {   // 🚪 an open door shows its twin's 3×3 — a toggle / break must miss the cache
                for (const d of state.doors) key += '|d' + d.x + ',' + d.y + ':' + d.owner + (d.open ? 'o' : 's') + (d.hp > 0 ? '' : 'x');
            }
            if (key === _fogVisCacheKey && _fogVisCacheResult) return _fogVisCacheResult;
            _fogVisCacheResult = computeVisibleTiles(player);
            _fogVisCacheKey = key;
            return _fogVisCacheResult;
        }
        function invalidateFogCache() { _fogVisCacheKey = ''; _fogVisCacheResult = null; _fogDistCacheKey = ''; _fogDistCacheResult = null; }

        let _fogDistCacheKey = '';
        let _fogDistCacheResult = null;
        function computeFogDistancesCached(player) {

            let key = player + '|' + (state.selectedUnitId || '') + '|' + (state.focusedUnitId || '') + '|' + (state.teamVision ? 'T' : 'F') + '|' + (state.squadLeaderMode ? 'SL' : '') + ((typeof VISION_RULES !== 'undefined' && VISION_RULES.enabled === false) ? '|LOS' : '')
                + '|S' + (((typeof fogSoloUnit === 'function') && fogSoloUnit(player)) || {}).id   // Blind / Jammed acting: its own sight only
                + '|R' + ((typeof realmViewKey === 'function' && realmViewKey()) || '')   // 🌑 a Shadow Realm turn is its own screen
                + '|C' + ((state._cube && state._cube.ver) || '') + '|P' + ((state._planet && state._planet.ver) || '');   // THE CUBE: a relay / a turn moves every square
            const alive = state.units;
            for (let i = 0; i < alive.length; i++) {
                const u = alive[i];
                if (!u.dead) key += '|' + u.id + ':' + u.x + ',' + u.y + ',' + (u.z ?? '') + 'v' + ((typeof getUnitVisionRange === 'function') ? getUnitVisionRange(u) : 0)
                    + (u._realmPartnerId && typeof shadowRealmKey === 'function' && shadowRealmKey(u) ? 'r' : '')
                    + (u.status && u.status.radioactive > 0 ? 'g' : '');   // ☢ a Radioactive unit glows through fog (map.js computeVisibleTiles)
            }
            if (state.wards) {
                for (const w of state.wards) key += '|w' + w.x + ',' + w.y + ':' + w.owner;
            }
            if (key === _fogDistCacheKey && _fogDistCacheResult) return _fogDistCacheResult;

            const visible = computeVisibleTilesCached(player);
            const dist = new Map();
            const w = bw(), h = bh();

            const queue = [];
            for (let y = 0; y < h; y++) {
                for (let x = 0; x < w; x++) {
                    const pk = posKey(x, y);
                    if (!visible.has(pk)) continue;

                    const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
                    for (const [ddx, ddy] of dirs) {
                        const nx = x + ddx, ny = y + ddy;
                        if (nx >= 0 && ny >= 0 && nx < w && ny < h && !visible.has(posKey(nx, ny))) {
                            queue.push([x, y, 0]);
                            break;
                        }
                    }
                }
            }

            const visited = new Set();
            for (const [sx, sy] of queue) visited.add(posKey(sx, sy));
            let qi = 0;
            while (qi < queue.length) {
                const [cx, cy, cd] = queue[qi++];
                const dirs = [[1,0],[-1,0],[0,1],[0,-1]];
                for (const [ddx, ddy] of dirs) {
                    const nx = cx + ddx, ny = cy + ddy;
                    if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
                    const npk = posKey(nx, ny);
                    if (visited.has(npk)) continue;
                    visited.add(npk);
                    if (visible.has(npk)) continue;
                    const nd = cd + 1;
                    dist.set(npk, nd);
                    if (nd < 4) queue.push([nx, ny, nd]);
                }
            }

            _fogDistCacheResult = dist;
            _fogDistCacheKey = key;
            return dist;
        }

        let _actionPanelCache = { key: '', canMove: false, hasAttack: false, hasSpells: false, hasCombo: false, hasInspect: false, canTrade: false, hasBombs: false, hasAnyItem: false };
        function getActionPanelCache(unit) {
            /* 👁 VISION (2026-10-09): what the team sees moves with EVERY unit, so the key carries every live unit's tile */
            let _apAlive = 0, _apPos = 0;
            for (let i = 0; i < state.units.length; i++) {
                const _u = state.units[i];
                if (_u.dead) continue;
                _apAlive++;
                _apPos = (_apPos * 31 + (_u.x | 0) * 977 + (_u.y | 0) * 61 + ((_u.z | 0) + 7)) | 0;
            }
            const _apcItemCount = unit.items ? Object.keys(unit.items).reduce((s, k) => s + (unit.items[k] || 0), 0) : 0;
            const _apcStatusKeys = unit.status ? Object.keys(unit.status).filter(k => unit.status[k] > 0).sort().join(',') : '';
            // Include destructible-structure counts so the Attack button refreshes the
            // instant a turret / deployed object / seed is placed or destroyed nearby.
            const _apcBldgHp = state.buildings ? state.buildings.reduce((s, b) => s + b.hp, 0) : -1;
            const _apcStructs = (state.turrets?.length || 0) + ':' + (state._deployedObjects?.length || 0) + ':' + (state.plantedSeeds?.length || 0) + ':' + (state._treeTick || 0) + ':' + _apcBldgHp;
            const key = unit.id + '|' + unit.x + ',' + unit.y + '|' + unit.ap + '|' + (unit.movesThisTurn || 0) + '|' + (unit.actionsThisTurn || 0) + '|' + state.round + '|' + _apAlive + '|' + _apcItemCount + '|' + _apcStatusKeys + '|' + _apcStructs + '|' + _apPos;
            if (key === _actionPanelCache.key) return _actionPanelCache;
            const canMove = (unit.movesThisTurn || 0) < UNIT_MAX_MOVES && canUnitAct(unit) && getMoveTiles(unit).length > 0;
            const enemies = getHostileUnits(unit.player);
            const effRange = getEffectiveRange(unit);
            /* the enemy units + the Cube ask the ATTACK list's own question (battle.js _getAttackValidTargets: the unit's
               height in the reach and the sight line). The old copy measured from height 0 and sighted from the ground, so
               the verb lit for an enemy on a ledge the list then refused (wipeout playtest 2026-10-23: ATTACK lit, the
               click said "No target"). */
            const _apcList = (typeof _getAttackValidTargets === 'function');
            /* Wipeout vs Cube matchup 2026-10-23 (Downtown): ATTACK lit "ENDS TURN" beside the office tower with nothing to
               hit — the old copies below lit it for a building (never a basic-attack target, see _getAttackValidTargets)
               and for structures the list's sight check refuses. With the list available, the list alone answers. */
            let hasAttack = _apcList
                ? _getAttackValidTargets(unit, { combatOnly: true }).length > 0
                : enemies.some(e => {
                    if (visionGatesTargeting(unit) && !isInVision(unit, e.x, e.y, e.z)) return false;
                    const d = distToTarget(unit.x, unit.y, e);
                    return d >= 1 && d <= effRange && !isRangeBlockedByTerrain(unit.x, unit.y, e.x, e.y);
                });
            if (!hasAttack && !_apcList && state.towers) {
                const enemyPlayer = enemyOf(unit.player);
                const tw = state.towers[enemyPlayer];
                if (tw && tw.hp > 0) {
                    const d = Math.abs(tw.x - unit.x) + Math.abs(tw.y - unit.y);
                    if (d >= 1 && d <= effRange && !isRangeBlockedByTerrain(unit.x, unit.y, tw.x, tw.y)) hasAttack = true;
                }
            }
            // Structures (turrets, deployed objects, seeds) occupy a tile and may sit
            // directly BELOW a flying unit — i.e. on the unit's own tile (d === 0). Use
            // d <= effRange (no lower bound) so a flyer can attack straight down and the
            // Attack button isn't greyed out in that case.
            if (!hasAttack && !_apcList && state.turrets) {
                for (const t of state.turrets) {
                    if (sidesHostile(t.owner, unit.player) && t.hp > 0) {
                        const d = Math.abs(t.x - unit.x) + Math.abs(t.y - unit.y);
                        if (d <= effRange && !isRangeBlockedByTerrain(unit.x, unit.y, t.x, t.y)) { hasAttack = true; break; }
                    }
                }
            }

            if (!hasAttack && !_apcList && state._deployedObjects) {
                for (const obj of state._deployedObjects) {
                    if (obj.hp <= 0) continue;
                    const isOwn = sidesAllied(obj.ownerPlayer, unit.player);
                    if (isOwn && !(obj.detonateOnAttack && obj.blastRadius > 0)) continue;
                    const d = Math.abs(obj.x - unit.x) + Math.abs(obj.y - unit.y);
                    if (d <= effRange && !isRangeBlockedByTerrain(unit.x, unit.y, obj.x, obj.y)) { hasAttack = true; break; }
                }
            }

            if (!hasAttack && !_apcList && state.plantedSeeds) {
                for (const s of state.plantedSeeds) {
                    if (sidesAllied(s.owner, unit.player)) continue;
                    const d = Math.abs(s.x - unit.x) + Math.abs(s.y - unit.y);
                    if (d <= effRange && !isRangeBlockedByTerrain(unit.x, unit.y, s.x, s.y)) { hasAttack = true; break; }
                }
            }
            // 🪓 Trees / 🔨 smashable terrain do NOT light the Attack button any
            // more — they stay attackable through the target menu and the
            // right-click chop hold, but a verb lit purely by scenery reads as
            // "there's something to fight" when there isn't. Only enemies,
            // towers, turrets, deployables, seeds and buildings light it.
            // 🏢 Buildings are NOT basic-attack targets (they take only area effects — battle.js buildingHitsForSpell),
            // so a building in reach never lights the Attack button any more.
            // Nothing attackable from where the unit stands, but it may be able to
            // step into range and still afford the swing (move-then-attack). Keep
            // the Attack button enabled in that case so it matches the quick-action
            // (click-an-enemy) menu, which already offers the move-then-attack.
            // combatOnly: a merely-reachable tree/column must not re-light it.
            if (!hasAttack && typeof attackHasReachableTarget === 'function') {
                hasAttack = attackHasReachableTarget(unit, { combatOnly: true });
            }
            _actionPanelCache = {
                key: key,
                canMove: canMove,
                hasAttack: hasAttack,
                hasSpells: canCastAnySpell(unit),
                hasCombo: getComboPartners(unit).length > 0,
                hasInspect: getInspectTiles(unit).some(t => !state.scannedByPlayer[unit.player].has(scanKey(t.x, t.y))),
                canTrade: aliveUnitsFor(unit.player).filter(a => a.id !== unit.id && Math.max(Math.abs(a.x - unit.x), Math.abs(a.y - unit.y)) <= 1).length > 0,
                hasBombs: state.bombs.some(b => b.ownerUnitId === unit.id),
                hasAnyItem: Object.keys(ITEM_RULES).some(k => (unit.items?.[k] || 0) > 0)
            };
            return _actionPanelCache;
        }
        function invalidateActionPanelCache() { _actionPanelCache = { key: '' }; }

        function transitionTo(newState) {
            const prev = state.gameState;
            if (prev === newState) return;
            state.gameState = newState;

            switch (newState) {
                case GS.TITLE:
                case GS.MAIN_MENU:
                case GS.MODE_SELECT:
                case GS.LOBBY:
                    /* THE ONLINE GUARD (SPELL_LIBRARY_PLAN.md §6.6): an online match held the spell tables vanilla; back at the menu the local mods re-apply */
                    if (window.EWSpellMods && window.EWSpellMods.suspended && typeof window.EWSpellMods.setOnline === 'function') { try { window.EWSpellMods.setOnline(false); } catch (e) { console.warn('[SpellMods] online guard', e); } }
                    if (window.EWRaceMods && window.EWRaceMods.suspended && typeof window.EWRaceMods.setOnline === 'function') { try { window.EWRaceMods.setOnline(false); } catch (e) { console.warn('[RaceMods] online guard', e); } }
                    if (window.EWDataMods && window.EWDataMods.suspended && typeof window.EWDataMods.setOnline === 'function') { try { window.EWDataMods.setOnline(false); } catch (e) { console.warn('[DataMods] online guard', e); } }
                    state.titleScreenVisible = true;
                    state.phase = 'setup';
                    state.setupStep = 'builder';
                    break;
                case GS.PARTY_BUILDER:
                    state.titleScreenVisible = false;
                    state.phase = 'setup';
                    state.setupStep = 'builder';
                    break;
                case GS.BATTLE:
                    state.titleScreenVisible = false;
                    state.phase = 'battle';
                    state.setupStep = 'ready';
                    break;
                case GS.POST_MATCH:

                    state.titleScreenVisible = false;
                    state.phase = 'battle';
                    state.setupStep = 'ready';
                    break;
            }
            dirty.screenMode = true;
        }

        function updateFloorUI() {}

        const MatchStateIO = {
            snapshot() {
                return JSON.parse(JSON.stringify({
                    gameState: state.gameState,
                    phase: state.phase,
                    setupStep: state.setupStep,
                    activePlayer: state.activePlayer,
                    round: state.round,
                    selectedUnitId: state.selectedUnitId,
                    focusedUnitId: state.focusedUnitId,
                    actionMode: state.actionMode,
                    actionMenuView: state.actionMenuView,
                    selectedTool: state.selectedTool,
                    partyBuilds: state.partyBuilds,
                    partyNames: state.partyNames,
                    loadouts: state.loadouts,
                    units: state.units,
                    boardTerrain: state.boardTerrain,
                    boardHeights: state.boardHeights,
                    boardColumns: state.boardColumns,
                    boardObjects: state.boardObjects,
                    hourglasses: state.hourglasses,
                    hourglassBuffs: state.hourglassBuffs,
                    hiddenItems: state.hiddenItems,
                    bombs: state.bombs,
                    mirrors: state.mirrors,
                    doors: state.doors,
                    _mirrorFreq: state._mirrorFreq,
                    plantedSeeds: state.plantedSeeds,
                    warpRunes: state.warpRunes,
                    placed: state.placed,
                    winner: state.winner,
                    matchNumber: state.matchNumber,

                }));
            },
            publicViewForPlayer(player) {
                const snap = this.snapshot();
                snap.hourglasses = snap.hourglasses.map(h => (
                    h.carriedBy || h.visibleTo?.[player] ?
                    h :
                    {
                        id: h.id,
                        x: null,
                        y: null,
                        visibleTo: h.visibleTo,
                        carriedBy: h.carriedBy
                    }
                ));
                snap.hiddenItems = snap.hiddenItems.map(item => (
                    item.collectedBy || item.visibleTo?.[player] ?
                    item :
                    {
                        id: item.id,
                        type: item.type,
                        x: null,
                        y: null,
                        visibleTo: item.visibleTo,
                        collectedBy: item.collectedBy
                    }
                ));
                return snap;
            },
            restore(snapshot) {
                Object.assign(state, snapshot);
            }
        };

        function downloadJson(filename, data) {
            const blob = new Blob([JSON.stringify(data, null, 2)], {
                type: 'application/json'
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            (document.getElementById("game-viewport") || document.body).appendChild(a);
            a.click();
            a.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        function serializeLoadoutForExport(loadout = emptyLoadout(), unit = null) {

            const spells = unit && unit.spells && unit.spells.length
                ? unit.spells.map(s => s.name || s)
                : (loadout.spells || []).filter(Boolean).map(id => getSpellById(id)?.name || id);
            return {
                spells,
                items: {
                    ...(loadout.items || {})
                }
            };
        }

        function serializeUnitForExport(unit) {
            return {
                id: unit.id,
                name: unit.name || unit.cls,
                cls: unit.cls,
                race: unit.race || '',
                types: [...(unit.types || [])],
                zodiac: unit.zodiac || '',
                sleepPreference: unit.sleepPreference || 'none',
                player: unit.player,
                hp: unit.hp,
                maxHp: unit.maxHp,
                mp: unit.mp,
                maxMp: unit.maxMp,
                atk: unit.atk,
                def: unit.def || 0,
                range: unit.range,
                move: unit.move,
                vision: unit.vision || 0,
                crt: unit.crt || 0,
                intStat: unit.intStat || 0,
                /* a unit still in its death clip is down (the result's STANDING count reads it the same way): the guest
                   records off the host's first winner snapshot, which lands before the clip sets .dead */
                dead: !!unit.dead || !!unit._dying,
                ap: unit.ap || 0,
                hourglasses: unit.hourglasses || 0,
                hourglassBuff: unit.hourglassBuff || 0,
                gold: unit.gold || 0,
                x: unit.x,
                y: unit.y,
                shield: unit.shield || 0,
                status: {
                    ...(unit.status || {})
                },
                spells: (unit.spells || []).map(spell => spell.name),
                items: {
                    ...(unit.items || {})
                },

                damageDealt: unit._trackDmgDealt || 0,
                damageReceived: unit._trackDmgReceived || 0,
                healingDone: unit._trackHealDone || 0,
                healingReceived: unit._trackHealReceived || 0,
                kills: unit._trackKills || 0,
                deaths: unit._matchDeaths || 0,
                assists: unit._trackAssists || 0,
                crits: unit._matchCrits || 0,
                spellsCast: unit._trackSpellsCast || 0,
                xp: unit._xp || 0,
                level: getUnitLevel(unit),
                basicAttacks: unit._trackBasicAttacks || 0,
                tilesMoved: unit._trackTilesMoved || 0,
                spellLog: {
                    ...(unit._spellLog || {})
                },
                itemLog: {
                    ...(unit._itemLog || {})
                },
                statusesApplied: {
                    ...(unit._statusesApplied || {})
                },
                statusesReceived: {
                    ...(unit._statusLog || {})
                },
            };
        }

        function getCurrentWinCondition() {

            if (state._winCondition) return state._winCondition;

            const t1 = state.towers?.[1];
            const t2 = state.towers?.[2];
            if ((t1 && t1.hp <= 0) || (t2 && t2.hp <= 0)) return 'tower_destruction';
            const recent = (state.logEntries || [])[0] || '';
            if (/forfeit/i.test(recent)) return 'forfeit';
            return 'unknown';
        }

        function getCurrentEndingReason() {
            if (state._endingReason) return state._endingReason;
            return getCurrentWinCondition();
        }

        function buildMatchRecord() {
            const elapsed = state.startTime ? Math.floor((Date.now() - state.startTime) / 1000) : 0;
            return {
                exportedAt: new Date().toISOString(),
                matchNumber: state.matchNumber,
                winner: state.winner,
                winCondition: getCurrentWinCondition(),
                endingReason: getCurrentEndingReason(),
                stalemateRounds: state._stalemateRounds || 0,
                round: state.round,
                elapsedSeconds: elapsed,
                towerHpByTeam: {
                    1: {
                        hp: state.towers?.[1]?.hp ?? 0,
                        maxHp: state.towers?.[1]?.maxHp ?? TOWER_MAX_HP
                    },
                    2: {
                        hp: state.towers?.[2]?.hp ?? 0,
                        maxHp: state.towers?.[2]?.maxHp ?? TOWER_MAX_HP
                    }
                },
                hourglassesHeld: {
                    1: carriedHourglassCount(1),
                    2: carriedHourglassCount(2)
                },
                hourglassBuffs: {
                    1: state.hourglassBuffs?.[1] || 0,
                    2: state.hourglassBuffs?.[2] || 0
                },
                conditions: {
                    cycle: getCurrentCyclePhase(),
                    zodiac: state.activeZodiac || null,
                    skyEvent: state.skyEvent ? {
                        type: state.skyEvent.type,
                        remaining: state.skyEvent.remaining
                    } : null,
                    activeWeather: (state.activeWeather || []).map(w => ({
                        type: w.type,
                        remaining: w.remaining,
                        tiles: w.tiles.length
                    }))
                },
                teams: {
                    1: state.partyBuilds[1].map((cls, idx) => {
                        const unitId = `1-${idx}`;
                        const unit = state.units.find(u => u.id === unitId);
                        return {
                            slot: idx + 1,
                            cls,
                            name: unit?.name || state.partyNames[1][idx] || '',
                            race: unit?.race || 'unknown',
                            loadout: serializeLoadoutForExport(state.loadouts[1][idx], unit),
                            stats: unit ? {
                                dead: !!unit.dead || !!unit._dying,
                                kills: unit._trackKills || 0,
                                assists: unit._trackAssists || 0,
                                deaths: unit._matchDeaths || 0,
                                crits: unit._matchCrits || 0,
                                dmgDealt: unit._trackDmgDealt || 0,
                                dmgReceived: unit._trackDmgReceived || 0,
                                healDone: unit._trackHealDone || 0,
                                healReceived: unit._trackHealReceived || 0,
                                spellsCast: unit._trackSpellsCast || 0,
                                basicAttacks: unit._trackBasicAttacks || 0,
                                tilesMoved: unit._trackTilesMoved || 0,
                                xp: unit._xp || 0,
                                levelReached: getUnitLevel(unit),
                                hourglasses: unit.hourglasses || 0,
                            } : null
                        };
                    }),
                    2: state.partyBuilds[2].map((cls, idx) => {
                        const unitId = `2-${idx}`;
                        const unit = state.units.find(u => u.id === unitId);
                        return {
                            slot: idx + 1,
                            cls,
                            name: unit?.name || state.partyNames[2][idx] || '',
                            race: unit?.race || 'unknown',
                            loadout: serializeLoadoutForExport(state.loadouts[2][idx], unit),
                            stats: unit ? {
                                dead: !!unit.dead || !!unit._dying,
                                kills: unit._trackKills || 0,
                                assists: unit._trackAssists || 0,
                                deaths: unit._matchDeaths || 0,
                                crits: unit._matchCrits || 0,
                                dmgDealt: unit._trackDmgDealt || 0,
                                dmgReceived: unit._trackDmgReceived || 0,
                                healDone: unit._trackHealDone || 0,
                                healReceived: unit._trackHealReceived || 0,
                                spellsCast: unit._trackSpellsCast || 0,
                                basicAttacks: unit._trackBasicAttacks || 0,
                                tilesMoved: unit._trackTilesMoved || 0,
                                xp: unit._xp || 0,
                                levelReached: getUnitLevel(unit),
                                hourglasses: unit.hourglasses || 0,
                            } : null
                        };
                    })
                },
                units: state.units.map(serializeUnitForExport),
                combatLog: [...(state._fullLogEntries || state.logEntries || [])].reverse().map(e => (typeof _ctPlain === 'function' ? _ctPlain(_logMsg(e)) : _logMsg(e)))
            };
        }

        const MATCH_HISTORY_LAB_CAP = 40;
        function recordCompletedMatch() {
            if (state.winner === 1 || state.winner === 2) {
                const lastRecorded = state.lastCompletedMatch?.matchNumber === state.matchNumber;
                if (!lastRecorded) {
                    state.record[state.winner] = (state.record[state.winner] || 0) + 1;
                    state.wins[state.winner] = (state.wins[state.winner] || 0) + 1;
                    const loser = state.winner === 1 ? 2 : 1;
                    state.losses[loser] = (state.losses[loser] || 0) + 1;
                }
            }
            const record = buildMatchRecord();
            state.lastCompletedMatch = record;
            const existingIndex = (state.matchHistory || []).findIndex(entry => entry.matchNumber === record.matchNumber);
            if (existingIndex >= 0) state.matchHistory[existingIndex] = record;
            else state.matchHistory.push(record);
            /* THE LAB SWEEP (2026-10-30): a lab plays hundreds of matches in one tab, and every record carries every unit and the whole
               combat log — the session's Export Match History keeps the last MATCH_HISTORY_LAB_CAP while an auto-sim runs (the Balance
               Lab's own match log and the labs' stats are kept apart, in their stores). The opt-in batch export keeps it all. */
            if (state.devAutoSim && window.EW_BAL_AUTO_EXPORT !== true && state.matchHistory.length > MATCH_HISTORY_LAB_CAP) {
                state.matchHistory.splice(0, state.matchHistory.length - MATCH_HISTORY_LAB_CAP);
            }
        }

        function exportLastMatch() {
            if (!state.lastCompletedMatch) {
                ewToast('No completed match to export yet.');
                return;
            }
            downloadJson(`entropy-wars-match-${state.lastCompletedMatch.matchNumber}.json`, state.lastCompletedMatch);
        }

        function exportMatchHistory() {
            if (!state.matchHistory || !state.matchHistory.length) {
                ewToast('No match history to export yet.');
                return;
            }
            downloadJson('entropy-wars-match-history.json', state.matchHistory);
        }

        function rerollOpponentForNextMatch() {
            const size = Math.max(CONFIG.teamSize, state.partyBuilds?.[2]?.length || 0);

            if (!state.partyMeta) state.partyMeta = {};
            const pinned = (typeof window !== 'undefined' && Array.isArray(window._hqCpuPool)) ? window._hqCpuPool : null;
            state.partyMeta[2] = randomizePartyIdentities(size, false, pinned || _cpuPlanDraft(size));   // Hard: the plan draft
            state.partyBuilds[2] = state.partyMeta[2].map(() => UNIT_CLASS);   // THE JOBS REMOVAL (2026-09-27)
            state.partyNames[2] = state.partyBuilds[2].map(cls => getDefaultUnitName(cls));
            state.loadouts[2] = state.partyBuilds[2].map((cls, idx) => randomSpellLoadoutForClass(cls, state.partyMeta[2][idx]?.race || '', state.partyMeta[2][idx]?.gender));

            state.partyBuilds[2].forEach((cls, idx) => {
                applyRandomSpellsAndSecJob(state.partyMeta[2][idx], cls);
            });
        }

        const boardEl = document.getElementById('board');
        const boardStageEl = document.getElementById('boardStage');
        const projectileLayerEl = document.getElementById('projectileLayer');
        const weatherOutlineSvg = document.getElementById('weatherOutlineSvg');
        const tornadoAnimLayer = document.getElementById('tornadoAnimLayer');
        const rainAnimLayer = document.getElementById('rainAnimLayer');
        const logEl = document.getElementById('log');
        const teamsEl = document.getElementById('teams');
        const builderEl = document.getElementById('builder');
        const phaseBox = document.getElementById('phaseBox');
        const turnLabel = document.getElementById('turnLabel');
        const roundLabel = document.getElementById('roundLabel');
        const objectiveLabel = document.getElementById('objectiveLabel');
        const cycleLabel = document.getElementById('cycleLabel');
        const terrainLabel = document.getElementById('terrainLabel');
        const actionPanel = document.getElementById('actionPanel');
        const selectedUnitPanel = document.getElementById('selectedUnitPanel');
        const audioControlsPanel = document.getElementById('audioControlsPanel');
        const mapCenterEl = document.querySelector('.map-center');
        const skyBackdropEl = document.querySelector('.sky-backdrop');
        let lastRenderedCycle = null;
        const scoreboardEl = document.getElementById('scoreboard');
        const unitHoverHud = document.getElementById('unitHoverHud');
        const sideP1HeldEl = document.getElementById('sideP1Held');
        const sideP2HeldEl = document.getElementById('sideP2Held');
        const autoBtn = document.getElementById('autoBtn');
        const forfeitBtn = document.getElementById('forfeitBtn');
        const resultOverlay = document.getElementById('resultOverlay');
        const nextMatchBtn = document.getElementById('nextMatchBtn');
        const exportLastMatchBtn = document.getElementById('exportLastMatchBtn');
        const exportMatchHistoryBtn = document.getElementById('exportMatchHistoryBtn');
        const startOverBtn = document.getElementById('startOverBtn');
        const startOverlay = document.getElementById('startOverlay');
        const enterGameBtn = document.getElementById('enterGameBtn');
        const musicVolumeSlider = document.getElementById('musicVolumeSlider');
        const sfxVolumeSlider = document.getElementById('sfxVolumeSlider');
        const ambienceVolumeSlider = document.getElementById('ambienceVolumeSlider');
        const musicVolumeValue = document.getElementById('musicVolumeValue');
        const sfxVolumeValue = document.getElementById('sfxVolumeValue');
        const ambienceVolumeValue = document.getElementById('ambienceVolumeValue');
        const skipTrackBtn = document.getElementById('skipTrackBtn');

        let audioTracks;

        if (boardStageEl) {
            const _boardWheelParent = boardStageEl.parentElement || boardStageEl;
            _boardWheelParent.addEventListener('wheel', (e) => {
                if (state.phase !== 'battle' && state.phase !== 'editor') return;
                if (state.thirdPersonCamera) return;
                /* Scrolling over the Horologe action menu cycles its blade
                   drum, and over a sub/quick panel it scrolls the list — never
                   zoom the camera from there. (The menu handles its own wheel
                   with preventDefault; panels keep native scrolling, so no
                   preventDefault here.) */
                if (e.target && e.target.closest &&
                    e.target.closest('.hrlg-rig, .hrlg-panel, .hrlg-hub, .hrlg-crown')) return;
                e.preventDefault();
                const step = 0.1;
                const delta = e.deltaY > 0 ? -step : step;

                const currentTransform = (boardStageEl?.style.transform || '').match(/scale\(([^)]+)\)/);
                const displayedZoom = currentTransform ? parseFloat(currentTransform[1]) : getDefaultZoom();
                let oldZoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? state.userZoomScale : displayedZoom;
                if (typeof camera !== 'undefined' && camera.handZoomBase) oldZoom = camera.handZoomBase(oldZoom);   // THE VIEW OWNER (battle.js)
                const newZoom = Math.round(Math.max(0.3, Math.min(10.0, oldZoom + delta)) * 100) / 100;
                if (Math.abs(newZoom - oldZoom) < 0.01) return;
                const _camHand = typeof camera !== 'undefined' && !!camera.handZoom;
                if (_camHand) { camera.snap({ _force: true, zoom: newZoom }); camera.handZoom(newZoom); }
                else state.userZoomScale = newZoom;
                const btn = document.getElementById('zoomToggleBtn');
                if (btn) {
                    btn.textContent = getUserZoomLabel();
                    btn.classList.toggle('active', typeof isUserZoomEngaged === 'function' ? isUserZoomEngaged() : newZoom > 1.05);
                }

                if (_camHand) return;

                const curTransform = (boardStageEl.style.transform || '').match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/);
                const curTx = curTransform ? parseFloat(curTransform[1]) : 0;
                const curTy = curTransform ? parseFloat(curTransform[2]) : 0;
                const curScale = curTransform ? parseFloat(curTransform[3]) : 1;
                const parentRect = (boardStageEl.parentElement || boardStageEl).getBoundingClientRect();
                const mouseX = e.clientX - parentRect.left;
                const mouseY = e.clientY - parentRect.top;
                const stageOriginX = boardStageEl.offsetLeft || 0;
                const stageOriginY = boardStageEl.offsetTop || 0;
                const pointX = (mouseX - stageOriginX - curTx) / curScale;
                const pointY = (mouseY - stageOriginY - curTy) / curScale;
                const newTx = mouseX - stageOriginX - pointX * newZoom;
                const newTy = mouseY - stageOriginY - pointY * newZoom;
                boardStageEl.style.transform = `translate(${newTx}px, ${newTy}px) scale(${newZoom})`;
                if (typeof setBoardZoomState === 'function') setBoardZoomState(newZoom);
            }, {
                passive: false
            });

            let _panActive = false;
            let _panStartX = 0;
            let _panStartY = 0;
            let _panStartTx = 0;
            let _panStartTy = 0;
            let _panStartZoom = 1;
            let _panMoved = false;
            let _panStartT = 0;

            let _panStartFocalPx = 0;
            let _panStartFocalPy = 0;

            let _panStartCamX = 0;
            let _panStartCamY = 0;

            function _getPanTransform() {
                const t = boardStageEl.style.transform || '';
                const match = t.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)\s*scale\(([-\d.]+)\)/);
                if (match) return { tx: parseFloat(match[1]), ty: parseFloat(match[2]), zoom: parseFloat(match[3]) };
                return { tx: 0, ty: 0, zoom: 1 };
            }

            /* THE BATTLE MOUSE (2026-10-04, mondo): in a battle LEFT-drag pans and
               RIGHT-drag orbits (what the middle button did); middle-drag and
               right-drag pan are gone there. A plain left click still selects:
               the pan only arms once the pointer travels past BATTLE_PAN_DRAG_PX,
               and the click that follows a real drag is swallowed. A left press
               on the active unit's own tile is the drag-to-move gesture, never a
               pan. The map editor keeps right-drag pan + middle-drag orbit. */
            const BATTLE_PAN_DRAG_PX = 6;
            let _panArmed = false;           // left button down in a battle, not yet past the drag threshold
            let _swallowClickUntil = 0;
            let _panBtn = 2, _tiltBtn = 1;   // the button that started the live drag, so its release always ends it
            function _panPanButton() { return state.phase === 'battle' ? 0 : 2; }
            function _panOrbitButton() { return state.phase === 'battle' ? 2 : 1; }
            function _panBegin(e) {
                _panActive = true;
                state._userPanning = true;
                _panStartX = e.clientX;
                _panStartY = e.clientY;
                if (typeof camera !== 'undefined') {
                    // a menu two-shot hands the pan the tactical pitch + zoom it left (battle.js _leaveMenuShotForPan)
                    if (camera._menuShot && typeof camera._leaveMenuShotForPan === 'function') camera._leaveMenuShotForPan();
                    const ts = CONFIG.tileSize || BASE_TILE;
                    const gap = CONFIG.tileGap ?? 0;
                    const pad = CONFIG.boardPadding ?? 2;
                    _panStartFocalPx = pad + camera.x * (ts + gap) + ts / 2;
                    _panStartFocalPy = pad + camera.y * (ts + gap) + ts / 2;
                    _panStartZoom = camera.zoom;
                    _panStartCamX = camera.x;
                    _panStartCamY = camera.y;
                } else {
                    const t = _getPanTransform();
                    _panStartTx = t.tx;
                    _panStartTy = t.ty;
                    _panStartZoom = t.zoom;
                }
                /* THE GLIDE SURVIVES THE HAND (battle.js camera.snap): the pan's first step pins the position and lets a
                   running glide finish its angle and zoom (stopping it here froze a return home half way up) */
                if (typeof camera !== 'undefined') { if (window.EW_NO_GLIDE_KEEP) camera._stop(); }
                else if (typeof stopBoardCameraAnimation === 'function') stopBoardCameraAnimation();
            }
            /* THE SHOT KEEPS ITS LENS (2026-11-09, battle.js camera._handGate): a drag step during a playing action shot
               is dropped ('wait'); the first step after it, or the first step on a finished shot's frame (the camera
               has just been taken home), starts the drag again from the view the camera has now ('rebase'). */
            let _handWaited = false;
            function _handGateStep() {
                if (typeof camera === 'undefined' || typeof camera._handGate !== 'function' || state.phase !== 'battle') return '';
                const g = camera._handGate();
                if (g === 'wait') { _handWaited = true; return 'wait'; }
                if (g === 'left' || _handWaited) { _handWaited = false; return 'rebase'; }
                return '';
            }
            // a pan names the position only (the zoom it used to repeat pinned a gliding zoom where the drag began)
            function _panSnap(x, y) {
                if (window.EW_NO_GLIDE_KEEP) camera.snap({ _force: true, x: x, y: y, zoom: _panStartZoom });
                else camera.snap({ _force: true, x: x, y: y });
            }
            window.addEventListener('click', (e) => {
                if (e.button === 0 && performance.now() < _swallowClickUntil) {
                    _swallowClickUntil = 0;
                    e.preventDefault(); e.stopImmediatePropagation();
                }
            }, true);

            _boardWheelParent.addEventListener('mousedown', (e) => {
                if (state.phase !== 'battle' && state.phase !== 'editor') return;
                if (state.thirdPersonCamera) return;
                if (document.pointerLockElement) return;
                if (e.button !== _panPanButton()) return;
                _panMoved = false;
                _panStartT = performance.now();
                _panBtn = e.button;
                if (state.phase === 'battle') {
                    // the canvas mousedown (a child, so it ran first) may have
                    // started a drag-to-move of the active unit — that owns the drag
                    if (typeof window._ewDragMoveActive === 'function' && window._ewDragMoveActive()) return;
                    // only a press on the battlefield itself pans, never one on a HUD piece
                    const t = e.target;
                    if (!(t && (t.tagName === 'CANVAS' || (t.closest && t.closest('#boardStage'))))) return;
                    _panArmed = true;
                    _panStartX = e.clientX;
                    _panStartY = e.clientY;
                    return;
                }
                e.preventDefault();
                _panMoved = false;
                _panBegin(e);
            });

            document.addEventListener('mousemove', (e) => {
                if (!_panArmed) return;
                if (!(e.buttons & 1) || state.phase !== 'battle' || state.thirdPersonCamera) { _panArmed = false; return; }
                if (Math.abs(e.clientX - _panStartX) <= BATTLE_PAN_DRAG_PX && Math.abs(e.clientY - _panStartY) <= BATTLE_PAN_DRAG_PX) return;
                _panArmed = false;
                // start from HERE so the camera doesn't jump the threshold's worth
                _panBegin(e);
                _panMoved = true;
                if (typeof isFollowCamMode === 'function' && isFollowCamMode()
                    && typeof setCameraMode === 'function') {
                    setCameraMode('tactical', { silent: true });
                    if (typeof window._ewToast === 'function') window._ewToast('🗺 TACTICAL CAMERA', 1100);
                }
            });
            document.addEventListener('mouseup', (e) => {
                if (e.button === 0) _panArmed = false;
            });

            document.addEventListener('mousemove', (e) => {
                if (!_panActive) return;
                const dx = e.clientX - _panStartX;
                const dy = e.clientY - _panStartY;
                if ((Math.abs(dx) > 3 || Math.abs(dy) > 3) && !_panMoved) {
                    _panMoved = true;
                    // A free pan detaches the follow camera — hand the player
                    // back to tactical instead of dragging a camera that will
                    // just re-attach to the unit on the next action.
                    if (state.phase === 'battle'
                        && typeof isFollowCamMode === 'function' && isFollowCamMode()
                        && typeof setCameraMode === 'function') {
                        setCameraMode('tactical', { silent: true });
                        if (typeof window._ewToast === 'function') window._ewToast('🗺 TACTICAL CAMERA', 1100);
                    }
                }

                if (typeof camera !== 'undefined') {
                    const _gs = _handGateStep();
                    if (_gs === 'wait') return;
                    if (_gs === 'rebase') { _panBegin(e); return; }

                    if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.isActive()
                        && typeof ThreeCamera !== 'undefined' && ThreeCamera.screenDeltaToWorldXZ) {
                        const delta = ThreeCamera.screenDeltaToWorldXZ(dx, dy);
                        if (delta) {
                            const ts = CONFIG.tileSize || BASE_TILE;

                            const tileX = _panStartCamX - delta.wx / ts;
                            const tileY = _panStartCamY - delta.wz / ts;
                            _panSnap(tileX, tileY);
                            if (ThreeCamera.markUserInput) ThreeCamera.markUserInput();
                            return;
                        }
                    }

                    const ts = CONFIG.tileSize || BASE_TILE;
                    const gap = CONFIG.tileGap ?? 0;
                    const pad = CONFIG.boardPadding ?? 2;
                    const tiltCos = Math.max(0.15, Math.cos((state.dioramaTiltDeg ?? 50) * Math.PI / 180));

                    const yawRad = -(state.dioramaYawDeg ?? 0) * Math.PI / 180;
                    const cosY = Math.cos(yawRad);
                    const sinY = Math.sin(yawRad);
                    const boardDx = (dx * cosY + dy * sinY) / _panStartZoom;
                    const boardDy = (-dx * sinY + dy * cosY) / (_panStartZoom * tiltCos);
                    const newFocalPx = _panStartFocalPx - boardDx;
                    const newFocalPy = _panStartFocalPy - boardDy;
                    const stride = ts + gap;
                    const tileX = (newFocalPx - pad - ts / 2) / stride;
                    const tileY = (newFocalPy - pad - ts / 2) / stride;
                    _panSnap(tileX, tileY);
                    return;
                }

                const newTx = _panStartTx + dx;
                const newTy = _panStartTy + dy;
                boardStageEl.style.transform = `translate(${newTx}px, ${newTy}px) scale(${_panStartZoom})`;
            });

            document.addEventListener('mouseup', (e) => {
                if (!_panActive) return;
                if (e.button !== _panBtn) return;
                _panActive = false;
                state._userPanning = false;
                if (e.button === 0 && _panMoved) _swallowClickUntil = performance.now() + 300;

                if (_panMoved && state._deferredTurnPanUnitId) {
                    const defId = state._deferredTurnPanUnitId;
                    state._deferredTurnPanUnitId = null;
                    const u = state.units?.find(u => u.id === defId && !u.dead);
                    /* THE TURN FRAME (2026-11-07): the same frame the activation pan would have given it (resting angle, a capped zoom) */
                    if (u && typeof window._ewTurnStartCamera === 'function' && window._ewTurnStartCamera(u)) { /* framed */ }
                    else if (u && typeof focusBoardCameraOnTiles === 'function') {
                        const baseZoom = (typeof getUserZoomScale === 'function') ? getUserZoomScale() : 1;
                        const zoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? baseZoom : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                        focusBoardCameraOnTiles([{ x: u.x, y: u.y }], {
                            zoom,
                            holdMs: 99999,
                            persist: true,
                            transitionMs: 500
                        });
                    }
                }
            });

            let _tiltActive = false;
            let _tiltStartX = 0;
            let _tiltStartY = 0;
            let _tiltStartDeg = 50;
            let _yawStartDeg = 0;

            _boardWheelParent.addEventListener('contextmenu', (e) => {
                if (state.phase === 'battle' || state.phase === 'editor') e.preventDefault();
            });

            let _tiltMoved = false;
            let _tiltStartT = 0;
            let _tiltFromHud = false;   // the orbit began on the action menu, which decides its own right-click BACK
            function _orbitDown(e, fromHud) {
                if (state.thirdPersonCamera) return;
                if (state.phase !== 'battle' && state.phase !== 'editor') return;
                if (e.button !== _panOrbitButton()) return;
                if (document.pointerLockElement) return;
                e.preventDefault();
                _tiltActive = true;
                _tiltMoved = false;
                _tiltFromHud = !!fromHud;
                _tiltStartT = performance.now();
                _tiltBtn = e.button;

                // Mark the camera as user-held so a unit activating mid-drag
                // defers its pan (selectUnit → _deferredTurnPanUnitId) instead
                // of fighting the drag — consumed on mouseup below.
                state._userPanning = true;
                // An ORBIT (not a pan): the third-person turn shot keeps its
                // rig so the player orbits around their character — only a
                // real reposition (the pan drag) detaches it.
                state._userOrbiting = true;
                _tiltStartX = e.clientX;
                _tiltStartY = e.clientY;
                _tiltStartDeg = state.dioramaTiltDeg ?? 50;
                _yawStartDeg = state.dioramaYawDeg ?? 0;
                /* THE GLIDE SURVIVES THE HAND (2026-11-09, battle.js camera.snap): the press alone no longer stops an
                   automatic glide (a plain right-click is BACK, and it used to park the camera wherever the glide
                   stood); the first real drag step is a snap(), which takes the angle and leaves the travel. */
                if (typeof camera !== 'undefined' && window.EW_NO_GLIDE_KEEP) camera._stop();
            }
            _boardWheelParent.addEventListener('mousedown', (e) => _orbitDown(e, false));
            /* THE RIGHT-DRAG OVER THE MENU (mondo 2026-10-20: "the right click goes back in the menu even though i am
               right clicking and dragging/holding"): the action menu covers the lower-left of the board (the Abilities
               list + the target list while an AoE is placed), so a right press there orbits the camera too, the same
               as on the board. The menu's own handler (hud.js `_hrlgRightPress`) keeps BACK for a plain right-click. */
            document.addEventListener('mousedown', (e) => {
                if (e.button !== 2 || state.phase !== 'battle') return;
                if (!e.target || !e.target.closest || !e.target.closest('.hrlg-rig')) return;
                _orbitDown(e, true);
            });

            document.addEventListener('mousemove', (e) => {
                if (!_tiltActive) return;
                const dx = e.clientX - _tiltStartX;
                const dy = e.clientY - _tiltStartY;
                if (Math.abs(dx) > 3 || Math.abs(dy) > 3) _tiltMoved = true;
                // THE SHOT KEEPS ITS LENS: no orbit during a playing shot; after it the orbit starts again from the home view
                if (_tiltMoved) {
                    const _gs = _handGateStep();
                    if (_gs === 'wait') return;
                    if (_gs === 'rebase') {
                        _tiltStartX = e.clientX; _tiltStartY = e.clientY;
                        _tiltStartDeg = state.dioramaTiltDeg ?? 50;
                        _yawStartDeg = state.dioramaYawDeg ?? 0;
                        return;
                    }
                }
                // Clamp pitch to [top-down .. craned up into the sky]. 0° is
                // straight down, 90° is dead-level at the horizon, and past 90°
                // the gaze pitches UP at the sky dome (the camera rides the
                // ground floor instead of dipping below the map — see
                // ThreeCamera.sync). 170° = nearly straight up at the zenith.
                const newTilt = Math.round(Math.max(0, Math.min(170, _tiltStartDeg + dy * 0.3)) * 10) / 10;
                const newYaw = Math.round((_yawStartDeg + dx * 0.4) * 10) / 10;
                const tiltChanged = Math.abs(newTilt - (state.dioramaTiltDeg ?? 50)) >= 0.1;
                const yawChanged = Math.abs(newYaw - (state.dioramaYawDeg ?? 0)) >= 0.1;
                if (!tiltChanged && !yawChanged) return;
                if (typeof camera !== 'undefined') {
                    camera.snap({ _force: true, tilt: newTilt, yaw: newYaw });
                }
            });

            document.addEventListener('mouseup', (e) => {
                if (!_tiltActive) return;
                if (e.button !== _tiltBtn) return;
                _tiltActive = false;
                state._userPanning = false;
                state._userOrbiting = false;

                // A clean single right-CLICK on the board (no drag, quick
                // release) mirrors the action-menu BACK button: step out of the
                // open submenu / target-aim mode. Routed through
                // handleBackAction(), which can never end the turn (unlike the
                // crown, which doubles as END TURN at the root menu) — and only
                // when there is actually something to back out of, so a stray
                // right-click at the root menu does nothing at all.
                if (e.button === 2 && !_tiltMoved && !_tiltFromHud && state.phase === 'battle'
                    && (performance.now() - _tiltStartT) < 450
                    && typeof handleBackAction === 'function') {
                    const backable = (state.actionMenuView && state.actionMenuView !== 'root')
                        || state.actionMode || state.selectedTool || state.pendingTarget
                        || state._enemyActionTargetId || state._tileActionTarget
                        || state.showUnitInfo;
                    if (backable) handleBackAction();
                }

                // A unit's turn started while the camera was held — pan to it
                // now so the player isn't left staring at the wrong place.
                if (state._deferredTurnPanUnitId) {
                    const defId = state._deferredTurnPanUnitId;
                    state._deferredTurnPanUnitId = null;
                    const u = state.units?.find(u => u.id === defId && !u.dead);
                    /* THE TURN FRAME (2026-11-07): the same frame the activation pan would have given it (resting angle, a capped zoom) */
                    if (u && typeof window._ewTurnStartCamera === 'function' && window._ewTurnStartCamera(u)) { /* framed */ }
                    else if (u && typeof focusBoardCameraOnTiles === 'function') {
                        const baseZoom = (typeof getUserZoomScale === 'function') ? getUserZoomScale() : 1;
                        const zoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? baseZoom : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                        focusBoardCameraOnTiles([{ x: u.x, y: u.y }], {
                            zoom,
                            holdMs: 99999,
                            persist: true,
                            transitionMs: 500
                        });
                    }
                }
            });

            /* ── EDGE PAN (League-style) ─────────────────────────────────
               Riding the mouse against the viewport edge pans the map in
               that direction. Screen-space step converted through the same
               yaw/tilt math as the right-drag pan, so it always moves the
               way the cursor points regardless of orbit. Only a FREE camera
               edge-pans: hand drags, cinematic
               shots and camera tweens all take priority, and the cursor has
               to be over the battlefield itself — hugging the edge of a HUD
               panel must not drift the camera underneath it. While active it
               counts as a hand pan (state._userPanning), so the focal height
               freezes and any third-person hold releases, exactly like a
               right-drag. */
            const EDGE_PAN_MARGIN = 20;      // px from the viewport edge
            const EDGE_PAN_SPEED = 1000;     // screen px/sec of pan at the edge
            let _edgeMX = -1, _edgeMY = -1, _edgeOverBoard = false;
            let _edgeLastT = 0, _edgeActive = false;
            document.addEventListener('mousemove', (e) => {
                _edgeMX = e.clientX; _edgeMY = e.clientY;
                const t = e.target;
                _edgeOverBoard = !!(t && ((t.tagName === 'CANVAS')
                    || (t.closest && t.closest('#boardStage, #board, .map-center'))));
            }, true);
            document.addEventListener('mouseleave', () => { _edgeMX = _edgeMY = -1; });
            function _edgePanStop() {
                if (!_edgeActive) return;
                _edgeActive = false;
                state._userPanning = false;
                // Same duty as the drag-release handlers: a unit whose turn
                // began mid-pan deferred its activation pan — deliver it now.
                if (state._deferredTurnPanUnitId) {
                    const defId = state._deferredTurnPanUnitId;
                    state._deferredTurnPanUnitId = null;
                    const u = state.units?.find(un => un.id === defId && !un.dead);
                    /* THE TURN FRAME (2026-11-07): the same frame the activation pan would have given it (resting angle, a capped zoom) */
                    if (u && typeof window._ewTurnStartCamera === 'function' && window._ewTurnStartCamera(u)) { /* framed */ }
                    else if (u && typeof focusBoardCameraOnTiles === 'function') {
                        const baseZoom = (typeof getUserZoomScale === 'function') ? getUserZoomScale() : 1;
                        const zoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged())
                            ? baseZoom : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                        focusBoardCameraOnTiles([{ x: u.x, y: u.y }], {
                            zoom, holdMs: 99999, persist: true, transitionMs: 500
                        });
                    }
                }
            }
            function _edgePanTick(now) {
                requestAnimationFrame(_edgePanTick);
                const dt = _edgeLastT > 0 ? Math.min((now - _edgeLastT) / 1000, 0.05) : 0.016;
                _edgeLastT = now;
                if (_edgeMX < 0 || !_edgeOverBoard) return _edgePanStop();
                if (state.phase !== 'battle' && state.phase !== 'editor') return _edgePanStop();
                if (state.cameraDisabled || state.thirdPersonCamera || state._fullMapOverview) return _edgePanStop();
                if (state.uiDialog || document.pointerLockElement) return _edgePanStop();
                if (_panActive || _tiltActive || _touchPanId) return _edgePanStop();
                if (typeof camera === 'undefined' || !camera) return _edgePanStop();
                // scripted moves / action shots own the camera — never fight them
                if (camera._cineShotId != null || camera._rafId || camera.isBusy()) return _edgePanStop();
                // A unit's turn just started while we were drifting: the
                // activation pan wins — a mouse parked against the edge must
                // never leave the player staring at the previous action's
                // framing instead of their active unit.
                if (state._deferredTurnPanUnitId) return _edgePanStop();
                const W = window.innerWidth, H = window.innerHeight;
                let ex = 0, ey = 0;
                if (_edgeMX <= EDGE_PAN_MARGIN) ex = -1;
                else if (_edgeMX >= W - EDGE_PAN_MARGIN) ex = 1;
                if (_edgeMY <= EDGE_PAN_MARGIN) ey = -1;
                else if (_edgeMY >= H - EDGE_PAN_MARGIN) ey = 1;
                if (!ex && !ey) return _edgePanStop();

                const stepPx = EDGE_PAN_SPEED * dt;
                const ts = CONFIG.tileSize || BASE_TILE;
                let dTileX = 0, dTileY = 0;
                if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.isActive()
                    && typeof ThreeCamera !== 'undefined' && ThreeCamera.screenDeltaToWorldXZ) {
                    const d = ThreeCamera.screenDeltaToWorldXZ(ex * stepPx, ey * stepPx);
                    if (d) { dTileX = d.wx / ts; dTileY = d.wz / ts; }
                }
                if (!dTileX && !dTileY) {
                    // CSS diorama fallback — same math as the right-drag pan
                    const zoom = camera.zoom || 1;
                    const gap = CONFIG.tileGap ?? 0;
                    const tiltCos = Math.max(0.15, Math.cos((state.dioramaTiltDeg ?? 50) * Math.PI / 180));
                    const yawRad = -(state.dioramaYawDeg ?? 0) * Math.PI / 180;
                    const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
                    const bdx = (ex * stepPx * cosY + ey * stepPx * sinY) / zoom;
                    const bdy = (-ex * stepPx * sinY + ey * stepPx * cosY) / (zoom * tiltCos);
                    dTileX = bdx / (ts + gap);
                    dTileY = bdy / (ts + gap);
                }
                if (!dTileX && !dTileY) return _edgePanStop();
                // Cap the drift at the board's edge: the focal point can reach
                // the outermost tiles but never leave the map, so an edge pan
                // can't scroll the battlefield off the screen entirely (the
                // right-drag pan is a deliberate hand move; only the automatic
                // edge drift is clamped).
                const _maxX = (typeof bw === 'function' ? bw() : (CONFIG.boardWidth || CONFIG.boardSize || 20)) - 1;
                const _maxY = (typeof bh === 'function' ? bh() : (CONFIG.boardHeight || CONFIG.boardSize || 20)) - 1;
                const _nx = Math.max(0, Math.min(_maxX, camera.x + dTileX));
                const _ny = Math.max(0, Math.min(_maxY, camera.y + dTileY));
                if (_nx === camera.x && _ny === camera.y) return _edgePanStop();
                _edgeActive = true;
                state._userPanning = true;
                if (window.EW_NO_GLIDE_KEEP) camera.snap({ _force: true, x: _nx, y: _ny, zoom: camera.zoom });
                else camera.snap({ _force: true, x: _nx, y: _ny });   // position only: a gliding zoom finishes its trip
            }
            requestAnimationFrame(_edgePanTick);

            let _touchPanId = null;
            let _pinchStartDist = 0;
            let _pinchStartZoom = 1;
            let _twistStartAngle = 0;
            let _twistStartYaw = 0;
            let _twistStartTilt = 50;
            let _touch1Active = false;
            let _touch1StartX = 0;
            let _touch1StartY = 0;
            let _touch1Dragged = false;
            let _touch3Active = false;
            let _touch3StartY = 0;
            let _touch3StartTilt = 50;
            let _touch3StartYaw = 0;
            let _touch3StartX = 0;

            function _getTouchDist(t0, t1) {
                const dx = t0.clientX - t1.clientX;
                const dy = t0.clientY - t1.clientY;
                return Math.sqrt(dx * dx + dy * dy);
            }

            function _getTouchAngle(t0, t1) {
                return Math.atan2(t1.clientY - t0.clientY, t1.clientX - t0.clientX);
            }

            let _suppressNextClick = false;
            _boardWheelParent.addEventListener('click', (e) => {
                if (_suppressNextClick) {
                    e.stopPropagation();
                    e.preventDefault();
                    _suppressNextClick = false;
                }
            }, true);

            function _init2Finger(e) {
                _touchPanId = true;
                _panMoved = false;
                state._userPanning = true;
                const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                _panStartX = midX;
                _panStartY = midY;
                if (typeof camera !== 'undefined') {
                    const ts = CONFIG.tileSize || BASE_TILE;
                    const gap = CONFIG.tileGap ?? 0;
                    const pad = CONFIG.boardPadding ?? 2;
                    _panStartFocalPx = pad + camera.x * (ts + gap) + ts / 2;
                    _panStartFocalPy = pad + camera.y * (ts + gap) + ts / 2;
                    _panStartZoom = camera.zoom;
                    _panStartCamX = camera.x;
                    _panStartCamY = camera.y;
                } else {
                    const t = _getPanTransform();
                    _panStartTx = t.tx;
                    _panStartTy = t.ty;
                    _panStartZoom = t.zoom;
                }
                _pinchStartDist = _getTouchDist(e.touches[0], e.touches[1]);
                _pinchStartZoom = _panStartZoom;
                _twistStartAngle = _getTouchAngle(e.touches[0], e.touches[1]);
                _twistStartYaw = state.dioramaYawDeg ?? 0;
                _twistStartTilt = state.dioramaTiltDeg ?? 50;
                if (typeof camera !== 'undefined') camera._stop();
                else if (typeof stopBoardCameraAnimation === 'function') stopBoardCameraAnimation();
            }

            /* THE TOUCH CAMERA (2026-10-01): a finger that lands on the HUD (the Horologe, a panel, a button, a list) is
               the HUD's — it scrolls / taps there and never drags the board under it */
            const _touchOnHud = (e) => {
                const t = e.target;
                return !!(t && t.closest && t !== boardStageEl && t.tagName !== 'CANVAS'
                    && t.closest('.hrlg-rig, .hrlg-panel, .hrlg-hub, .hrlg-crown, button, a, input, select, textarea, [role="button"], .ew-unitpanel, .ew-combatlog, .ew-scoreboard, .ew-matchmeta, .ew-turn-col, #ew-spell-descbar, #battleMinimap'));
            };
            _boardWheelParent.addEventListener('touchstart', (e) => {
                if (state.phase !== 'battle' && state.phase !== 'editor') return;
                if (state.thirdPersonCamera) return;
                if (!_touch1Active && !_touchPanId && !_touch3Active && _touchOnHud(e)) return;

                if (e.touches.length >= 3) {
                    e.preventDefault();

                    _touch1Active = false;
                    _touchPanId = null;
                    _touch3Active = true;
                    state._userOrbiting = true;   // orbit, not pan — TPS hold survives
                    const midY = (e.touches[0].clientY + e.touches[1].clientY + e.touches[2].clientY) / 3;
                    const midX = (e.touches[0].clientX + e.touches[1].clientX + e.touches[2].clientX) / 3;
                    _touch3StartY = midY;
                    _touch3StartX = midX;
                    _touch3StartTilt = state.dioramaTiltDeg ?? 50;
                    _touch3StartYaw = state.dioramaYawDeg ?? 0;
                    if (typeof camera !== 'undefined') camera._stop();
                    return;
                }

                if (e.touches.length === 2) {
                    e.preventDefault();

                    if (_touch1Active) {
                        _touch1Active = false;
                        _suppressNextClick = true;
                    }
                    _init2Finger(e);
                    return;
                }

                if (e.touches.length === 1) {
                    _touch1Active = true;
                    _touch1Dragged = false;
                    _touch1StartX = e.touches[0].clientX;
                    _touch1StartY = e.touches[0].clientY;
                    if (typeof camera !== 'undefined') {
                        const ts = CONFIG.tileSize || BASE_TILE;
                        const gap = CONFIG.tileGap ?? 0;
                        const pad = CONFIG.boardPadding ?? 2;
                        _panStartFocalPx = pad + camera.x * (ts + gap) + ts / 2;
                        _panStartFocalPy = pad + camera.y * (ts + gap) + ts / 2;
                        _panStartZoom = camera.zoom;
                        _panStartCamX = camera.x;
                        _panStartCamY = camera.y;
                    } else {
                        const t = _getPanTransform();
                        _panStartTx = t.tx;
                        _panStartTy = t.ty;
                        _panStartZoom = t.zoom;
                    }

                }
            }, { passive: false });

            _boardWheelParent.addEventListener('touchmove', (e) => {
                if (state.phase !== 'battle' && state.phase !== 'editor') return;
                if (state.thirdPersonCamera) return;

                if (_touch3Active && e.touches.length >= 3) {
                    e.preventDefault();
                    const midY = (e.touches[0].clientY + e.touches[1].clientY + e.touches[2].clientY) / 3;
                    const midX = (e.touches[0].clientX + e.touches[1].clientX + e.touches[2].clientX) / 3;
                    const dy = midY - _touch3StartY;
                    const dx = midX - _touch3StartX;
                    // Clamp pitch so craning up cranes the gaze into the sky
                    // (past 90° the camera rides the ground floor and looks up
                    // at the sky dome rather than dipping below the map).
                    const newTilt = Math.round(Math.max(0, Math.min(170, _touch3StartTilt + dy * 0.3)) * 10) / 10;
                    const newYaw = Math.round((_touch3StartYaw + dx * 0.4) * 10) / 10;
                    if (typeof camera !== 'undefined') {
                        camera.snap({ _force: true, tilt: newTilt, yaw: newYaw });
                    }
                    return;
                }

                if (_touchPanId && e.touches.length === 2) {
                    e.preventDefault();
                    const midX = (e.touches[0].clientX + e.touches[1].clientX) / 2;
                    const midY = (e.touches[0].clientY + e.touches[1].clientY) / 2;
                    const dx = midX - _panStartX;
                    const dy = midY - _panStartY;
                    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) _panMoved = true;

                    const curDist = _getTouchDist(e.touches[0], e.touches[1]);
                    const zoomRatio = _pinchStartDist > 10 ? (curDist / _pinchStartDist) : 1;
                    const newZoom = Math.round(Math.max(0.3, Math.min(10.0, _pinchStartZoom * zoomRatio)) * 100) / 100;

                    const curAngle = _getTouchAngle(e.touches[0], e.touches[1]);
                    let angleDelta = (curAngle - _twistStartAngle) * (180 / Math.PI);

                    angleDelta = ((angleDelta % 360) + 540) % 360 - 180;
                    const newYaw = Math.round((_twistStartYaw + angleDelta) * 10) / 10;
                    const yawChanged = Math.abs(newYaw - (state.dioramaYawDeg ?? 0)) >= 0.5;

                    /* THE TOUCH CAMERA (2026-10-01, mondo: "one finger drag for pan and two for rotate"): the pair's drag
                       orbits the board the way the middle mouse button does (sideways turns, up / down tilts) while the
                       pinch zooms and a twist turns too — one finger is the pan (below) */
                    if (typeof camera !== 'undefined' && typeof ThreeRenderer !== 'undefined' && ThreeRenderer.isActive()) {
                        const fk = window.EW_FIT_SCALE || 1;
                        const orbitYaw = Math.round((_twistStartYaw + angleDelta + dx * 0.4 * fk) * 10) / 10;
                        const orbitTilt = Math.round(Math.max(0, Math.min(170, _twistStartTilt + dy * 0.3 * fk)) * 10) / 10;
                        state._userOrbiting = true;
                        camera.snap({ _force: true, zoom: newZoom, yaw: orbitYaw, tilt: orbitTilt });
                        if (typeof ThreeCamera !== 'undefined' && ThreeCamera.markUserInput) ThreeCamera.markUserInput();
                        return;
                    }

                    if (typeof camera !== 'undefined') {

                        const snapOpts = { _force: true, zoom: newZoom };
                        if (yawChanged) snapOpts.yaw = newYaw;

                        if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.isActive()
                            && typeof ThreeCamera !== 'undefined' && ThreeCamera.screenDeltaToWorldXZ) {
                            const delta = ThreeCamera.screenDeltaToWorldXZ(dx, dy);
                            if (delta) {
                                const ts = CONFIG.tileSize || BASE_TILE;
                                snapOpts.x = _panStartCamX - delta.wx / ts;
                                snapOpts.y = _panStartCamY - delta.wz / ts;
                                camera.snap(snapOpts);
                                if (ThreeCamera.markUserInput) ThreeCamera.markUserInput();
                                return;
                            }
                        }

                        const ts = CONFIG.tileSize || BASE_TILE;
                        const gap = CONFIG.tileGap ?? 0;
                        const pad = CONFIG.boardPadding ?? 2;
                        const tiltCos = Math.cos((state.dioramaTiltDeg ?? 50) * Math.PI / 180);
                        const yawRad = (state.dioramaYawDeg ?? 0) * Math.PI / 180;
                        const cosY = Math.cos(yawRad);
                        const sinY = Math.sin(yawRad);
                        const boardDx = (dx * cosY + dy * sinY) / _panStartZoom;
                        const boardDy = (-dx * sinY + dy * cosY) / (_panStartZoom * tiltCos);
                        const newFocalPx = _panStartFocalPx - boardDx;
                        const newFocalPy = _panStartFocalPy - boardDy;
                        const stride = ts + gap;
                        snapOpts.x = (newFocalPx - pad - ts / 2) / stride;
                        snapOpts.y = (newFocalPy - pad - ts / 2) / stride;
                        camera.snap(snapOpts);
                        return;
                    }

                    const newTx = _panStartTx + dx;
                    const newTy = _panStartTy + dy;
                    boardStageEl.style.transform = `translate(${newTx}px, ${newTy}px) scale(${newZoom})`;
                    return;
                }

                if (_touch1Active && e.touches.length === 1) {
                    const tx = e.touches[0].clientX;
                    const ty = e.touches[0].clientY;
                    const dx = tx - _touch1StartX;
                    const dy = ty - _touch1StartY;

                    if (!_touch1Dragged) {
                        if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
                            _touch1Dragged = true;
                            state._userPanning = true;
                            if (typeof camera !== 'undefined') camera._stop();
                            else if (typeof stopBoardCameraAnimation === 'function') stopBoardCameraAnimation();
                        } else {
                            return;
                        }
                    }

                    e.preventDefault();

                    if (typeof camera !== 'undefined') {

                        if (typeof ThreeRenderer !== 'undefined' && ThreeRenderer.isActive()
                            && typeof ThreeCamera !== 'undefined' && ThreeCamera.screenDeltaToWorldXZ) {
                            const delta = ThreeCamera.screenDeltaToWorldXZ(dx, dy);
                            if (delta) {
                                const ts = CONFIG.tileSize || BASE_TILE;
                                const tileX = _panStartCamX - delta.wx / ts;
                                const tileY = _panStartCamY - delta.wz / ts;
                                camera.snap({ _force: true, x: tileX, y: tileY });
                                if (ThreeCamera.markUserInput) ThreeCamera.markUserInput();
                                return;
                            }
                        }

                        const ts = CONFIG.tileSize || BASE_TILE;
                        const gap = CONFIG.tileGap ?? 0;
                        const pad = CONFIG.boardPadding ?? 2;
                        const tiltCos = Math.max(0.15, Math.cos((state.dioramaTiltDeg ?? 50) * Math.PI / 180));
                        const yawRad = -(state.dioramaYawDeg ?? 0) * Math.PI / 180;
                        const cosY = Math.cos(yawRad);
                        const sinY = Math.sin(yawRad);
                        const boardDx = (dx * cosY + dy * sinY) / _panStartZoom;
                        const boardDy = (-dx * sinY + dy * cosY) / (_panStartZoom * tiltCos);
                        const newFocalPx = _panStartFocalPx - boardDx;
                        const newFocalPy = _panStartFocalPy - boardDy;
                        const stride = ts + gap;
                        const tileX = (newFocalPx - pad - ts / 2) / stride;
                        const tileY = (newFocalPy - pad - ts / 2) / stride;
                        camera.snap({ _force: true, x: tileX, y: tileY });
                        return;
                    }

                    const newTx = _panStartTx + dx;
                    const newTy = _panStartTy + dy;
                    boardStageEl.style.transform = `translate(${newTx}px, ${newTy}px) scale(${_panStartZoom})`;
                    return;
                }
            }, { passive: false });

            _boardWheelParent.addEventListener('touchend', (e) => {

                if (_touch3Active) {

                    if (e.touches.length === 2) {
                        _touch3Active = false;
                        state._userOrbiting = false;
                        _init2Finger(e);
                    } else if (e.touches.length < 2) {
                        _touch3Active = false;
                        state._userOrbiting = false;
                    }
                }

                if (_touchPanId && e.touches.length < 2) {
                    state._userOrbiting = false;
                    if (typeof camera !== 'undefined') {
                        if (camera.zoom > 0.4) {
                            // (THE VIEW OWNER: two fingers that only turned the board set no zoom)
                            if (window.EW_NO_VIEW_OWNER || !camera.handZoom) state.userZoomScale = camera.zoom;
                            else if (Math.abs(camera.zoom - _pinchStartZoom) > 0.02) camera.handZoom(camera.zoom);
                            const btn = document.getElementById('zoomToggleBtn');
                            if (btn) {
                                btn.textContent = getUserZoomLabel();
                                btn.classList.toggle('active', typeof isUserZoomEngaged === 'function' ? isUserZoomEngaged() : camera.zoom > 1.05);
                            }
                        }
                    } else {
                        const t = _getPanTransform();
                        if (t.zoom > 0.4) {
                            state.userZoomScale = t.zoom;
                            const btn = document.getElementById('zoomToggleBtn');
                            if (btn) {
                                btn.textContent = getUserZoomLabel();
                                btn.classList.toggle('active', typeof isUserZoomEngaged === 'function' ? isUserZoomEngaged() : t.zoom > 1.05);
                            }
                        }
                    }
                    _touchPanId = null;
                    _suppressNextClick = true;

                    if (e.touches.length === 1) {
                        _touch1Active = true;
                        _touch1Dragged = true;
                        _touch1StartX = e.touches[0].clientX;
                        _touch1StartY = e.touches[0].clientY;
                        if (typeof camera !== 'undefined') {
                            const ts = CONFIG.tileSize || BASE_TILE;
                            const gap = CONFIG.tileGap ?? 0;
                            const pad = CONFIG.boardPadding ?? 2;
                            _panStartFocalPx = pad + camera.x * (ts + gap) + ts / 2;
                            _panStartFocalPy = pad + camera.y * (ts + gap) + ts / 2;
                            _panStartZoom = camera.zoom;
                            _panStartCamX = camera.x;
                            _panStartCamY = camera.y;
                        }
                    } else {

                        state._userPanning = false;
                        if (_panMoved && state._deferredTurnPanUnitId) {
                            const defId = state._deferredTurnPanUnitId;
                            state._deferredTurnPanUnitId = null;
                            const u = state.units?.find(u => u.id === defId && !u.dead);
                            /* THE TURN FRAME (2026-11-07): the same frame the activation pan would have given it (resting angle, a capped zoom) */
                            if (u && typeof window._ewTurnStartCamera === 'function' && window._ewTurnStartCamera(u)) { /* framed */ }
                            else if (u && typeof focusBoardCameraOnTiles === 'function') {
                                const baseZoom = (typeof getUserZoomScale === 'function') ? getUserZoomScale() : 1;
                                const zoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? baseZoom : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                                focusBoardCameraOnTiles([{ x: u.x, y: u.y }], {
                                    zoom,
                                    holdMs: 99999,
                                    persist: true,
                                    transitionMs: 500
                                });
                            }
                        }
                    }
                }

                if (_touch1Active && e.touches.length === 0) {
                    if (_touch1Dragged) {
                        _suppressNextClick = true;
                        state._userPanning = false;

                        if (state._deferredTurnPanUnitId) {
                            const defId = state._deferredTurnPanUnitId;
                            state._deferredTurnPanUnitId = null;
                            const u = state.units?.find(u => u.id === defId && !u.dead);
                            /* THE TURN FRAME (2026-11-07): the same frame the activation pan would have given it (resting angle, a capped zoom) */
                            if (u && typeof window._ewTurnStartCamera === 'function' && window._ewTurnStartCamera(u)) { /* framed */ }
                            else if (u && typeof focusBoardCameraOnTiles === 'function') {
                                const baseZoom = (typeof getUserZoomScale === 'function') ? getUserZoomScale() : 1;
                                const zoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged()) ? baseZoom : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                                focusBoardCameraOnTiles([{ x: u.x, y: u.y }], {
                                    zoom,
                                    holdMs: 99999,
                                    persist: true,
                                    transitionMs: 500
                                });
                            }
                        }
                    }
                    _touch1Active = false;
                }
            });

        }

        /* ═══════════════════════════════════════════════════════════════════
           GAMEPAD + INPUT-DEVICE LAYER (window.EWInput / window.EWPad)
           ═══════════════════════════════════════════════════════════════════
           Optional controller support (built/tested around a Switch Pro pad
           over USB in Firefox, works with any Gamepad-API pad). Design rules:
           - NOTHING here replaces mouse/keyboard — the pad drives the SAME
             battle-tested entry points the mouse and keyboard already use:
             synthetic W/A/S/D + ENTER keydowns for walking and the board
             cursor (ui.js owns that logic), the Horologe menu hook
             (window._hrlgPad, hud.js) for the action drum, camera.snap for
             orbit/pan/zoom (what the mouse drag handlers call), and the bare
             globals clickTile / handleBackAction / triggerEndTurn.
           - Bindings are remappable (Controls tab / main-menu Settings) and
             persisted in ew_padBindings; stick options in ew_padOpts.
           - window.EWInput.device ('kbm' | 'pad') says whose buttons to name; the HUD swaps its button hints off it (event
             'ew-input-device', plus body[data-input-device]).                */

        /* THE CONTROLLER IS PLUGGED IN (2026-12-28, mondo: "still shows q and e and my mouse pointer even though i have a controller
           connected, everything needs to be made for controler when conrtoller is plugged in"):
           · `device` = whose buttons the game names. A connected pad keeps it on 'pad' whatever else is touched (Settings > Controls
             "Button Prompts" can make it follow the last device instead).
           · `lead` = what was really touched last: the menu ring + the pad's pointer stand down while the mouse / keyboard lead.
           · THE MOUSE POINTER is hidden while the pad leads; a real move of the mouse (12 px) brings it back until the next pad press, or
             2.5 s of rest. A pointer at rest also gets no events: the browser re-sends "the mouse is here" whenever a list opens under it,
             and that hover used to take the pick away from the pad. */
        const EWInput = {
            device: 'kbm', lead: 'kbm', plugged: false, mouseHidden: false,
            setDevice(d) {
                this.lead = d;
                if (d === 'kbm' && this.plugged && !(window.EWPad && window.EWPad.followsLast())) d = 'pad';
                if (this.device === d) return;
                this.device = d;
                try { document.body && document.body.setAttribute('data-input-device', d); } catch (e) {}
                try { window.dispatchEvent(new CustomEvent('ew-input-device', { detail: d })); } catch (e) {}
            },
            hideMouse(on) {
                if (this.mouseHidden === on) return;
                this.mouseHidden = on; _mTrav = 0;
                document.documentElement.classList.toggle('ew-nocur', on);
                if (on) {   // what the pointer was hovering lets go: the board's hover and its previews
                    document.querySelectorAll('canvas:hover').forEach(c => c.dispatchEvent(new MouseEvent('mouseleave', { relatedTarget: document.body })));
                } else {
                    const t = _mX == null ? null : document.elementFromPoint(_mX, _mY), o = { bubbles: true, cancelable: true, view: window, clientX: _mX, clientY: _mY };
                    if (t) { t.dispatchEvent(new PointerEvent('pointerover', o)); t.dispatchEvent(new MouseEvent('mouseover', o)); }
                }
            }
        };
        window.EWInput = EWInput;
        let _mX = null, _mY = null, _mSX = null, _mSY = null, _mTrav = 0, _mAt = 0, _mRest = null;
        const _mouseSeen = (e) => {
            if (!e.isTrusted || e.pointerType === 'touch') return;
            const moved = !!(e.movementX || e.movementY) || (_mSX != null && (e.screenX !== _mSX || e.screenY !== _mSY));
            const step = Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0) || (moved && _mSX != null ? Math.abs(e.screenX - _mSX) + Math.abs(e.screenY - _mSY) : 0);
            _mX = e.clientX; _mY = e.clientY; _mSX = e.screenX; _mSY = e.screenY;
            if (!moved) { if (EWInput.mouseHidden) e.stopImmediatePropagation(); return; }
            if (e.type !== 'pointermove' || !EWInput.plugged) return;
            const now = performance.now();
            if (now - _mAt > 400) _mTrav = 0;
            _mAt = now; _mTrav += step;
            if (_mTrav >= 12) { EWInput.setDevice('kbm'); EWInput.hideMouse(false); }
            if (_mRest == null && !EWInput.mouseHidden) {
                const rest = () => {
                    const left = 2500 - (performance.now() - _mAt);
                    if (left > 0) { _mRest = setTimeout(rest, left + 20); return; }
                    _mRest = null;
                    if (EWInput.plugged && !document.pointerLockElement) EWInput.hideMouse(true);
                };
                _mRest = setTimeout(rest, 2500);
            }
        };
        ['pointermove', 'mousemove', 'pointerover', 'mouseover', 'pointerenter', 'mouseenter'].forEach(t => window.addEventListener(t, _mouseSeen, { capture: true, passive: true }));
        // Real (trusted) kb/mouse activity takes the lead back. The pad layer dispatches SYNTHETIC events — isTrusted filters those.
        window.addEventListener('keydown', (e) => { if (e.isTrusted) EWInput.setDevice('kbm'); }, { capture: true, passive: true });
        window.addEventListener('pointerdown', (e) => { if (e.isTrusted) { EWInput.setDevice('kbm'); _mAt = performance.now(); if (e.pointerType !== 'touch') EWInput.hideMouse(false); } }, { capture: true, passive: true });
        window.addEventListener('wheel', (e) => { if (e.isTrusted) EWInput.setDevice('kbm'); }, { capture: true, passive: true });

        /* ── small announcement toast (also used by camera-mode switches) ── */
        let _ewToastEl = null, _ewToastTimer = null;
        window._ewToast = function (msg, ms) {
            try {
                if (!_ewToastEl) {
                    _ewToastEl = document.createElement('div');
                    _ewToastEl.id = 'ewInputToast';
                    _ewToastEl.style.cssText =
                        'position:fixed;left:50%;top:16%;transform:translate(-50%,-8px);' +
                        'font-family:DotGothic16,monospace;font-size:15px;letter-spacing:0.18em;' +
                        'color:#e8ecff;background:rgba(8,10,18,0.88);border:1px solid rgba(140,160,220,0.45);' +
                        'padding:8px 18px;z-index:4000;pointer-events:none;opacity:0;white-space:nowrap;' +
                        'clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px);' +
                        'text-shadow:0 1px 3px rgba(0,0,0,0.9);transition:opacity 160ms ease,transform 160ms ease;';
                    document.body.appendChild(_ewToastEl);
                }
                _ewToastEl.textContent = msg;
                _ewToastEl.style.opacity = '1';
                _ewToastEl.style.transform = 'translate(-50%,0)';
                if (_ewToastTimer) clearTimeout(_ewToastTimer);
                _ewToastTimer = setTimeout(() => {
                    _ewToastEl.style.opacity = '0';
                    _ewToastEl.style.transform = 'translate(-50%,-8px)';
                }, ms || 1500);
            } catch (e) {}
        };

        /* ── two-press END TURN (shared by the pad X button and SPACE) ───── */
        let _ewEndTurnArmT = 0;
        window._ewRequestEndTurn = function () {
            if (state.phase !== 'battle' || state.winner) return;
            if (state.autoPlayers?.[state.activePlayer]) return;
            /* an action still playing blocks it — a latch left up with the board at rest does not (the END TURN button
               never asked; SPACE went dead while the button worked, playtest 2026-10-21) */
            if (state._actionExecuting) {
                let busy = true;
                try { busy = !(window.GAME && typeof window.GAME.boardBusy === 'function') || !!window.GAME.boardBusy({ ignoreCamera: true }); } catch (e) {}
                if (busy) return;
            }
            if (typeof getViewerPlayer === 'function' && state.activePlayer !== getViewerPlayer()) return;
            const now = performance.now();
            if (now < _ewEndTurnArmT) {
                _ewEndTurnArmT = 0;
                if (typeof playSfx === 'function') playSfx('uiConfirm');
                if (typeof window._hrlgNoteAction === 'function') window._hrlgNoteAction(700);
                if (typeof triggerEndTurn === 'function') triggerEndTurn();
            } else {
                _ewEndTurnArmT = now + 1600;
                if (typeof playSfx === 'function') playSfx('uiCursorMove');
                window._ewToast('PRESS AGAIN TO END TURN', 1500);
            }
        };

        /* ── pad actions + default bindings (standard-mapping indices) ─────
           Standard mapping is POSITIONAL: 0=bottom, 1=right, 2=left, 3=top
           face button. Nintendo pads confirm with A (right, 1) and cancel
           with B (bottom, 0); Xbox/PS pads confirm with the BOTTOM button.
           The per-vendor default flips just those two.                      */
        const PAD_ACTIONS = [
            { id: 'confirm',    label: 'Confirm / Select' },
            { id: 'cancel',     label: 'Cancel / Back' },
            { id: 'endTurn',    label: 'End Turn (press twice)' },
            { id: 'cameraMode', label: 'Camera Mode' },
            { id: 'targetPrev', label: 'Previous Target' },
            { id: 'targetNext', label: 'Next Target' },
            { id: 'zoomOut',    label: 'Zoom Out' },
            { id: 'zoomIn',     label: 'Zoom In' },
            { id: 'overview',   label: 'Full-Map Overview' },
            { id: 'pause',      label: 'Pause Menu' },
            { id: 'recenter',   label: 'Recenter Camera' },
            { id: 'menuUp',     label: 'Menu / Cursor Up' },
            { id: 'menuDown',   label: 'Menu / Cursor Down' },
            { id: 'menuLeft',   label: 'Menu / Cursor Left' },
            { id: 'menuRight',  label: 'Menu / Cursor Right' },
            { id: 'spellExtra', label: 'Turn Spell / Next Floor / Unit Info' },
            /* THE WALK (2026-12-27): the exploration's own buttons. Its own group: a walk button may be a battle button too */
            { id: 'walkJump',   label: 'Use What Is In Front / Jump', group: 'walk' },
            { id: 'walkUse',    label: 'Use / Talk / Get Off', group: 'walk' },
            { id: 'walkAttack', label: 'Attack', group: 'walk' },
            { id: 'walkDash',   label: 'Dash / Dive', group: 'walk' },
            { id: 'walkFire',   label: 'Attack / Door Gun A', group: 'walk' },
            { id: 'walkAlt',    label: 'Door Gun B / Spin Tricks', group: 'walk' },
            { id: 'walkPrev',   label: 'Previous Party Member', group: 'walk' },
            { id: 'walkNext',   label: 'Next Party Member', group: 'walk' },
            { id: 'walkMap',    label: 'Map', group: 'walk' },
            { id: 'walkPause',  label: 'Pause Menu', group: 'walk' },
            { id: 'walkRun',    label: 'Run', group: 'walk' },
            { id: 'walkView',   label: 'First / Third Person', group: 'walk' },
            { id: 'walkGun',    label: 'Door Gun (hold: recall)', group: 'walk' },
            { id: 'walkBoard',  label: 'Skateboard', group: 'walk' },
            { id: 'walkZoom',   label: 'Camera Distance', group: 'walk' },
            { id: 'walkDoors',  label: 'Door Wheel (hold)', group: 'walk' },
        ];
        const PAD_DEFAULTS_NINTENDO = {
            confirm: 1, cancel: 0, endTurn: 3, cameraMode: 2,
            targetPrev: 4, targetNext: 5, zoomOut: 6, zoomIn: 7,
            overview: 8, pause: 9, recenter: 11,
            menuUp: 12, menuDown: 13, menuLeft: 14, menuRight: 15, spellExtra: 10,
            walkJump: 1, walkDash: 0, walkAttack: 2, walkUse: 3,
            walkPrev: 4, walkNext: 5, walkAlt: 6, walkFire: 7,
            walkMap: 8, walkPause: 9, walkRun: 10, walkView: 11,
            walkGun: 12, walkBoard: 13, walkZoom: 14, walkDoors: 15,
        };
        const PAD_DEFAULTS_GENERIC = {
            ...PAD_DEFAULTS_NINTENDO,
            confirm: 0, cancel: 1, walkJump: 0, walkDash: 1,
        };

        const EWPad = (function () {
            let padIndex = null;
            let padId = '';
            let vendor = 'generic';           // 'nintendo' | 'xbox' | 'playstation' | 'generic'
            let bindings = null;              // action id → button index
            let opts = { invertY: false, invertX: false, sensitivity: 1, deadzone: 0.18, vibration: true, icons: 'auto', prompts: 'plugged' };
            let prevPressed = [];
            let rebind = null;                // { id, cb, until }
            let lastLoopT = 0;
            let idleCheckT = 0;
            let stickPanning = false;         // right stick currently orbiting
            let lastCursorStepT = 0;
            let heldDirKey = null;            // for step repeat
            let heldDirSince = 0;
            let menuRepeatT = 0;
            let everConnected = false;
            let lastCtx = '';                 // the context of the last frame (a change lets go of what the old one held)
            let warned = false;               // one console line for a frame that threw
            let walkSt = null;                // ThreeRenderer.hq.touch.status() of this frame, while the walk runs
            let sceneSkip = false;            // B held over a cutscene = ESC held (the scene's own skip)

            function _detectVendor(id) {
                const s = String(id || '').toLowerCase();
                if (/(nintendo|pro controller|joy-con|057e)/.test(s)) return 'nintendo';
                if (/(sony|playstation|dualshock|dualsense|054c)/.test(s)) return 'playstation';
                if (/(xbox|xinput|microsoft|045e)/.test(s)) return 'xbox';
                return 'generic';
            }
            function _defaults() {
                return vendor === 'nintendo' ? { ...PAD_DEFAULTS_NINTENDO } : { ...PAD_DEFAULTS_GENERIC };
            }
            function _loadBindings() {
                bindings = _defaults();
                try {
                    const raw = localStorage.getItem('ew_padBindings');
                    if (raw) {
                        const saved = JSON.parse(raw);
                        if (saved && typeof saved === 'object') {
                            for (const a of PAD_ACTIONS) {
                                if (Number.isInteger(saved[a.id])) bindings[a.id] = saved[a.id];
                            }
                        }
                    }
                } catch (e) {}
                try {
                    const raw = localStorage.getItem('ew_padOpts');
                    if (raw) {
                        const saved = JSON.parse(raw);
                        if (saved && typeof saved === 'object') {
                            if (typeof saved.invertY === 'boolean') opts.invertY = saved.invertY;
                            if (typeof saved.invertX === 'boolean') opts.invertX = saved.invertX;
                            if (typeof saved.sensitivity === 'number') opts.sensitivity = Math.max(0.3, Math.min(2.5, saved.sensitivity));
                            if (typeof saved.deadzone === 'number') opts.deadzone = Math.max(0.05, Math.min(0.45, saved.deadzone));
                            if (/^(auto|xbox|playstation|nintendo)$/.test(saved.icons)) opts.icons = saved.icons;
                            if (/^(plugged|last)$/.test(saved.prompts)) opts.prompts = saved.prompts;
                            if (typeof saved.vibration === 'boolean') opts.vibration = saved.vibration;
                        }
                    }
                } catch (e) {}
            }
            function _saveBindings() {
                try { localStorage.setItem('ew_padBindings', JSON.stringify(bindings)); } catch (e) {}
            }
            function _saveOpts() {
                try { localStorage.setItem('ew_padOpts', JSON.stringify(opts)); } catch (e) {}
            }

            function getPad() {
                const pads = (navigator.getGamepads && navigator.getGamepads()) || [];
                if (padIndex != null) {
                    const p = pads[padIndex];
                    if (p && p.connected) return p;
                    padIndex = null;
                }
                for (const p of pads) {
                    if (p && p.connected && p.buttons && p.buttons.length) {
                        padIndex = p.index;
                        if (p.id !== padId) {
                            padId = p.id;
                            vendor = _detectVendor(p.id);
                            _loadBindings();
                            _lookChanged();
                        }
                        return p;
                    }
                }
                return null;
            }

            /* button glyphs per vendor — POSITIONAL index → what's printed on
               that physical button. Used by the HUD hints + controls editor. */
            /* whose buttons are shown: the pad's own maker, or the player's pick (a PlayStation pad that reaches the PC as an Xbox one) */
            function _look() { return opts.icons && opts.icons !== 'auto' ? opts.icons : vendor; }
            function _lookChanged() { try { window.dispatchEvent(new CustomEvent('ew-input-device', { detail: window.EWInput && window.EWInput.device })); } catch (e) {} }
            function glyphForButton(idx) {
                const vendor = _look();
                const dpad = { 12: '▲', 13: '▼', 14: '◀', 15: '▶' };
                if (dpad[idx]) return { text: dpad[idx], kind: 'dpad' };
                if (idx === 10) return { text: 'L3', kind: 'stick' };
                if (idx === 11) return { text: 'R3', kind: 'stick' };
                if (idx === 16) return { text: '⌂', kind: 'sys' };
                if (vendor === 'nintendo') {
                    const m = { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '−', 9: '+' };
                    return { text: m[idx] ?? ('B' + idx), kind: idx <= 3 ? 'face' : idx <= 7 ? 'shoulder' : 'sys' };
                }
                if (vendor === 'playstation') {
                    const m = { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 8: 'SHARE', 9: 'OPT' };
                    return { text: m[idx] ?? ('B' + idx), kind: idx <= 3 ? 'face' : idx <= 7 ? 'shoulder' : 'sys' };
                }
                const m = { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 8: 'VIEW', 9: 'MENU' };
                return { text: m[idx] ?? ('B' + idx), kind: idx <= 3 ? 'face' : idx <= 7 ? 'shoulder' : 'sys' };
            }
            /* THE BUTTON PICTURES (2026-12-27, mondo: "the original colors ... for a playstation controller, it has green triangle, blue x"):
               Kenney's Input Prompts (CC0, kenney.nl), drawn in the line so no file loads. A row = the outline, then colour + path pairs ('' = white).
               PlayStation is not in the free copy: its shoulders are Kenney's shapes with our digits, its four symbols our strokes. */
            const PAD_ART = {a:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","#7db700","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M38 42 L42 42 34 22 30 22 22 42 26 42 27.6 38 36.4 38 38 42 M32 27 L34.8 34 29.2 34 32 27"],
                b:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","#e8352b","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M37 28 Q37 28.85 36.45 29.4 L36.4 29.4 Q35.8 30 35 30 L29 30 29 26 35 26 Q35.8 26 36.35 26.55 L36.45 26.65 Q37 27.2 37 28 M41 36 Q41 33.7 39.5 32 41 30.3 41 28 41 25.55 39.25 23.8 L39.2 23.75 Q37.45 22 35 22 L25 22 25 42 35 42 Q37.45 42 39.2 40.25 L39.25 40.2 Q41 38.45 41 36 M37 36 Q37 36.8 36.45 37.35 L36.35 37.45 Q35.8 38 35 38 L29 38 29 34 35 34 Q35.8 34 36.4 34.6 L36.45 34.6 Q37 35.15 37 36"],
                x:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","#009feb","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M23 25 L29 32 23 39 23 40 25.25 42 26.4 42 32 35.5 37.65 42 38.75 42 41 40 41 39 35 32 41 25 41 24 38.75 22 37.65 22 32 28.55 26.4 22 25.25 22 23 24 23 25"],
                y:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","#feb504","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M23 25 L30 32.9 30 42 34 42 34 32.9 41 25 41 24 38.75 22 37.65 22 32 28.55 26.4 22 25.25 22 23 24 23 25"],
                lb:["M48 16 Q56 16 56 24 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 32 Q8 25.4 12.7 20.7 17.4 16 24 16 L48 16","","M40 39 Q41.6 39 42.8 37.8 44 36.65 44 35 44 33.6 43.1 32.5 44 31.45 44 30 44 28.4 42.8 27.2 41.6 26 40 26 L33 26 33 39 40 39 M40 31 L36 31 36 29 40 29 Q40.45 29 40.7 29.3 L41 30 40.7 30.7 Q40.45 31 40 31 M48 16 Q56 16 56 24 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 32 Q8 25.4 12.7 20.7 17.4 16 24 16 L48 16 M40 36 L36 36 36 34 40 34 Q40.45 34 40.7 34.3 L41 35 40.7 35.7 Q40.45 36 40 36 M24 36 L24 26 21 26 21 39 30 39 30 36 24 36"],
                rb:["M16 16 L40 16 Q46.6 16 51.3 20.7 56 25.4 56 32 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 24 Q8 16 16 16","","M40 39 Q41.6 39 42.8 37.8 44 36.65 44 35 44 33.6 43.1 32.5 44 31.45 44 30 44 28.4 42.8 27.2 41.6 26 40 26 L33 26 33 39 40 39 M40 31 L36 31 36 29 40 29 Q40.45 29 40.7 29.3 L41 30 40.7 30.7 Q40.45 31 40 31 M16 16 L40 16 Q46.6 16 51.3 20.7 56 25.4 56 32 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 24 Q8 16 16 16 M40 36 L36 36 36 34 40 34 Q40.45 34 40.7 34.3 L41 35 40.7 35.7 Q40.45 36 40 36 M25 36 L26 35.9 26 36 27 39 30 39 28.5 34.5 Q30 33.05 30 31 30 28.95 28.5 27.45 27.05 26 25 26 L19 26 19 39 22 39 22 36 25 36 M22 33 L22 29 25 29 Q25.85 29 26.4 29.55 27 30.15 27 31 27 31.85 26.4 32.4 25.85 33 25.05 33 L22 33"],
                lt:["M15.7 54 Q8 53.85 8 46 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 31.05 Q55.65 40.3 48.95 47 42.15 53.8 32.65 54 L15.7 54","","M15.7 54 Q8 53.85 8 46 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 31.05 Q55.65 40.3 48.95 47 42.15 53.8 32.65 54 L15.7 54 M37 36 L41 36 41 23 46 23 46 19 32 19 32 23 37 23 37 36 M18 19 L18 36 30 36 30 32 22 32 22 19 18 19"],
                rt:["M48.3 54 L31.35 54 Q21.85 53.8 15.05 47 8.35 40.3 8 31.05 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 46 Q56 53.85 48.3 54","","M38 36 L42 36 42 23 47 23 47 19 33 19 33 23 38 23 38 36 M48.3 54 L31.35 54 Q21.85 53.8 15.05 47 8.35 40.3 8 31.05 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 46 Q56 53.85 48.3 54 M25 23 Q25.8 23 26.4 23.6 27 24.2 27 25 27 25.8 26.45 26.35 L26.35 26.45 Q25.8 27 25 27 L22 27 22 23 25 23 M18 19 L18 36 22 36 22 31 25 31 27.5 36 31.5 36 28.45 29.9 29.2 29.25 29.25 29.2 Q31 27.45 31 25 31 22.5 29.25 20.75 27.5 19 25 19 L18 19"],
                ls:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M41.5 36.6 Q41.1 37 40.5 37 L37.95 37 37.3 36.7 Q37 36.4 37 36 L33 36 33.1 37 Q33.35 38.4 34.4 39.5 L34.5 39.6 Q35.9 40.95 37.85 41 L40.5 41 Q42.75 41 44.35 39.4 L44.4 39.35 Q45.8 37.95 46 36 L46 35.5 Q46 33.2 44.4 31.6 42.8 30 40.5 30 L38 30 Q37.6 30 37.3 29.7 37 29.4 37 29 37 28.6 37.3 28.3 37.6 28 37.95 28 L41.1 28 Q41.4 28 41.7 28.3 L42 29 46 29 45.9 28 Q45.65 26.6 44.6 25.5 L44.5 25.4 Q43.1 24.05 41.2 24 L37.95 24 Q35.95 24 34.5 25.4 L34.4 25.5 Q33 26.95 33 29 33 31.1 34.45 32.55 35.9 34 38 34 L40.5 34 Q41.1 34 41.55 34.45 42 34.9 42 35.5 42 36.1 41.6 36.5 L41.5 36.6 M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M19 24 L19 41 31 41 31 37 23 37 23 24 19 24"],
                rs:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M41.5 36.6 Q41.1 37 40.5 37 L37.95 37 37.3 36.7 Q37 36.4 37 36 L33 36 33.1 37 Q33.35 38.4 34.4 39.5 L34.5 39.6 Q35.9 40.95 37.85 41 L40.5 41 Q42.75 41 44.35 39.4 L44.4 39.35 Q45.8 37.95 46 36 L46 35.5 Q46 33.2 44.4 31.6 42.8 30 40.5 30 L38 30 Q37.6 30 37.3 29.7 37 29.4 37 29 37 28.6 37.3 28.3 37.6 28 37.95 28 L41.1 28 Q41.4 28 41.7 28.3 L42 29 46 29 45.9 28 Q45.65 26.6 44.6 25.5 L44.5 25.4 Q43.1 24.05 41.2 24 L37.95 24 Q35.95 24 34.5 25.4 L34.4 25.5 Q33 26.95 33 29 33 31.1 34.45 32.55 35.9 34 38 34 L40.5 34 Q41.1 34 41.55 34.45 42 34.9 42 35.5 42 36.1 41.6 36.5 L41.5 36.6 M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M25 28 Q25.8 28 26.4 28.6 27 29.2 27 30 27 30.8 26.45 31.35 L26.35 31.45 Q25.8 32 25 32 L22 32 22 28 25 28 M18 24 L18 41 22 41 22 36 25 36 27.5 41 31.5 41 28.45 34.9 29.2 34.25 29.25 34.2 Q31 32.45 31 30 31 27.5 29.25 25.75 27.5 24 25 24 L18 24"],
                view:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M28 43 L29 44 44 44 45 43 45 30 44 29 29 29 28 30 28 43 M20 35 L21 36 26 36 26 33 23 33 23 23.95 34 23.95 34 27 37 27 37 22 36 21 21 21 20 22 20 35 M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M42 32 L42 41 31 41 31 32 42 32"],
                menu:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M21 22 L21 26 43 26 43 22 21 22 M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M21 38 L21 42 43 42 43 38 21 38 M21 30 L21 34 43 34 43 30 21 30"],
                l3:["M56 30 A24 24 0 1 1 8 30 A24 24 0 1 1 56 30 Z","","M43 50 Q43 52.5 39.75 54.25 36.55 56 32 56 27.5 56 24.25 54.25 21 52.5 21 50 L21 47.9 Q17.8 46.55 15 44.3 8 38.7 8 30.65 L8 30.1 8 29.55 8 29 8 28.5 8 28.1 8 27.95 8 27.4 Q8 19.4 15 13.65 18.5 10.85 22.75 9.45 L26.15 12.95 Q21.25 14.05 17.4 17.1 L17.45 17.1 Q12.15 21.4 12 27.4 12.1 33.45 17.4 37.65 23.45 42.5 32 42.5 40.55 42.5 46.55 37.7 L46.6 37.65 Q51.9 33.4 52 27.4 51.85 21.4 46.55 17.1 42.75 14.05 37.9 12.95 L41.25 9.45 Q45.5 10.85 48.95 13.65 56 19.4 56 27.4 L56 27.95 56 28.1 56 28.5 56 29 56 29.55 56 30.1 56 30.65 Q56 38.7 48.95 44.3 46.2 46.55 43 47.9 L43 50 M44.15 19 Q47.7 22 48 25.95 L48 26.05 Q47.7 30 44.2 32.9 L44 33.05 Q39.05 37 32 37 24.85 37 19.8 32.95 L19.7 32.9 Q16.3 30 16 26.1 L16 26.05 Q16.25 22 19.85 19 L19.95 18.9 Q23.65 16.05 28.4 15.3 L28.7 15.6 Q30 17 32 17 33.85 17.05 35.3 15.65 L35.3 15.6 35.6 15.3 Q40.5 16.05 44.2 19 L44.15 19 M30.85 13.5 L24.45 6.85 Q24 6.35 24 5.65 24 4.95 24.45 4.5 24.9 4 25.6 4 L38.4 4 Q39.05 4 39.55 4.5 40 4.95 40 5.65 40 6.35 39.55 6.85 L33.15 13.5 Q32.65 14 32 14 31.3 14 30.85 13.5 M31 30 L31 20 28 20 28 33 37 33 37 30 31 30"],
                r3:["M56 30 A24 24 0 1 1 8 30 A24 24 0 1 1 56 30 Z","","M43 50 Q43 52.5 39.75 54.25 36.55 56 32 56 27.5 56 24.25 54.25 21 52.5 21 50 L21 47.9 Q17.8 46.55 15 44.3 8 38.7 8 30.65 L8 30.1 8 29.55 8 29 8 28.5 8 28.1 8 27.95 8 27.4 Q8 19.4 15 13.65 18.5 10.85 22.75 9.45 L26.15 12.95 Q21.25 14.05 17.4 17.1 L17.45 17.1 Q12.15 21.4 12 27.4 12.1 33.45 17.4 37.65 23.45 42.5 32 42.5 40.55 42.5 46.55 37.7 L46.6 37.65 Q51.9 33.4 52 27.4 51.85 21.4 46.55 17.1 42.75 14.05 37.9 12.95 L41.25 9.45 Q45.5 10.85 48.95 13.65 56 19.4 56 27.4 L56 27.95 56 28.1 56 28.5 56 29 56 29.55 56 30.1 56 30.65 Q56 38.7 48.95 44.3 46.2 46.55 43 47.9 L43 50 M44.15 19 Q47.7 22 48 25.95 L48 26.05 Q47.7 30 44.2 32.9 L44 33.05 Q39.05 37 32 37 24.85 37 19.8 32.95 L19.7 32.9 Q16.3 30 16 26.1 L16 26.05 Q16.25 22 19.85 19 L19.95 18.9 Q23.65 16.05 28.4 15.3 L28.7 15.6 Q30 17 32 17 33.85 17.05 35.3 15.65 L35.3 15.6 35.6 15.3 Q40.5 16.05 44.2 19 L44.15 19 M30.85 13.5 L24.45 6.85 Q24 6.35 24 5.65 24 4.95 24.45 4.5 24.9 4 25.6 4 L38.4 4 Q39.05 4 39.55 4.5 40 4.95 40 5.65 40 6.35 39.55 6.85 L33.15 13.5 Q32.65 14 32 14 31.3 14 30.85 13.5 M33 30 L34 29.9 34 30 35 33 38 33 36.5 28.5 Q38 27.05 38 25 38 22.95 36.5 21.45 35.05 20 33 20 L27 20 27 33 30 33 30 30 33 30 M30 27 L30 23 33 23 Q33.85 23 34.4 23.55 35 24.15 35 25 35 25.85 34.4 26.4 33.85 27 33.05 27 L30 27"],
                guide:["M56 32 A24 24 0 1 1 8 32 A24 24 0 1 1 56 32 Z","","M51.3 45.75 Q51.65 44.05 50.6 40.7 49.55 37.45 46.45 32.2 43.3 26.95 40.05 22.85 L38.7 21.1 40.15 19.75 Q42.85 17.3 44.9 16 45.75 15.5 46.8 15.1 L48.4 14.65 Q48.7 14.65 49.7 15.7 L51.6 18 Q54.5 22.05 55.6 27.3 55.95 28.9 56 31.8 L55.7 36.35 Q55.1 39.45 53.9 42 L52.7 44.3 51.4 46.25 51.15 46.45 51.3 45.8 51.3 45.75 M29.95 13.85 Q28.5 13.1 26.45 12.4 24.45 11.65 23.15 11.45 L20.9 11.3 19.95 11.2 Q20.1 11 21.8 10.25 24.4 9 27.4 8.35 L32.05 8 36.65 8.35 Q38.6 8.75 40.65 9.5 42.65 10.25 43.9 11.1 L44.4 11.4 43.3 11.35 Q39.75 11.1 34.05 13.85 L31.95 14.8 29.95 13.85 M29.6 55.9 Q23.9 55.35 18.95 52.1 L16.3 50.05 Q15.65 49.3 15.65 48.2 15.65 46.05 17.9 42.4 20.2 38.8 24.25 34.45 26.55 32 29.2 29.65 31.8 27.35 32.1 27.4 32.8 27.6 36.9 31.55 40.95 35.5 43 38 46.25 41.95 47.65 45 49 48.05 48.25 49.5 47.7 50.6 44.8 52.35 41.9 54.1 39.3 54.9 L34.5 55.85 29.6 55.9 M12 45.2 Q10.3 42.6 9.4 39.85 8.45 37.15 8.1 33.5 L8 31.2 8.45 27.65 Q8.95 24.55 10.6 21.3 12.2 18 14.35 15.8 15.2 14.85 15.6 14.75 L17.1 15 Q19.55 15.85 23.75 19.6 L25.45 21.15 24.5 22.3 Q21.2 26.35 18.2 31.35 15.1 36.45 13.8 39.95 13.1 41.85 12.85 43.6 12.55 45.35 12.9 46.15 L12.9 46.5 12 45.2"],
                up:["M41 23 L52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 41 23 M41 23 L23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23","","M41 23 L52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 41 23","#e73246","M41 23 L23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23"],
                down:["M23 41 L12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 23 41 M23 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41","","M23 41 L12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 23 41","#e73246","M23 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41"],
                left:["M23 23 L23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 23 23 M23 23 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23","","M23 23 L23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 23 23","#e73246","M23 23 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23"],
                right:["M41 23 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 M41 23 L52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 23","","M41 23 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23","#e73246","M41 23 L52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 23"],
                dpad:["M27 8 L37 8 Q41 8 41 12 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 12 Q23 8 27 8","","M27 8 L37 8 Q41 8 41 12 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 12 Q23 8 27 8"],
                dpadh:["M41 41 L41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 41 41 M41 41 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41","","M41 41 L41 52 Q41 56 37 56 L27 56 Q23 56 23 52 L23 41 23 23 23 12 Q23 8 27 8 L37 8 Q41 8 41 12 L41 23 41 41","#e73246","M41 41 L41 23 52 23 Q56 23 56 27 L56 37 Q56 41 52 41 L41 41 M23 41 L12 41 Q8 41 8 37 L8 27 Q8 23 12 23 L23 23 23 41"],
                na:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M38 42 L42 42 34 22 30 22 22 42 26 42 27.6 38 36.4 38 38 42 M32 27 L34.8 34 29.2 34 32 27"],
                nb:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M37 28 Q37 28.85 36.45 29.4 L36.4 29.4 Q35.8 30 35 30 L29 30 29 26 35 26 Q35.8 26 36.35 26.55 L36.45 26.65 Q37 27.2 37 28 M41 36 Q41 33.7 39.5 32 41 30.3 41 28 41 25.55 39.25 23.8 L39.2 23.75 Q37.45 22 35 22 L25 22 25 42 35 42 Q37.45 42 39.2 40.25 L39.25 40.2 Q41 38.45 41 36 M37 36 Q37 36.8 36.45 37.35 L36.35 37.45 Q35.8 38 35 38 L29 38 29 34 35 34 Q35.8 34 36.4 34.6 L36.45 34.6 Q37 35.15 37 36"],
                nx:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M23 25 L29 32 23 39 23 40 25.25 42 26.4 42 32 35.5 37.65 42 38.75 42 41 40 41 39 35 32 41 25 41 24 38.75 22 37.65 22 32 28.55 26.4 22 25.25 22 23 24 23 25"],
                ny:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M23 25 L30 32.9 30 42 34 42 34 32.9 41 25 41 24 38.75 22 37.65 22 32 28.55 26.4 22 25.25 22 23 24 23 25"],
                nl:["M46 12 L48.15 12.2 Q50.95 12.65 52.4 14.45 54 16.45 54 20 L54 44 Q54 52 46 52 L18 52 Q10 52 10 44 L10 28 Q10 21.4 14.7 16.7 19.4 12 26 12 L46 12","","M46 12 L48.15 12.2 Q50.95 12.65 52.4 14.45 54 16.45 54 20 L54 44 Q54 52 46 52 L18 52 Q10 52 10 44 L10 28 Q10 21.4 14.7 16.7 19.4 12 26 12 L46 12 M25 42 L39 42 39 38 29 38 29 22 25 22 25 42"],
                nr:["M18 12 L38 12 Q44.6 12 49.3 16.7 54 21.4 54 28 L54 44 Q54 52 46 52 L18 52 Q10 52 10 44 L10 20 Q10 16.45 11.6 14.45 13.05 12.65 15.85 12.2 L18 12","","M24 22 L24 42 28 42 28 36 34 36 34.5 36 36 42 40 42 38.1 34.35 38.2 34.25 38.25 34.2 Q40 32.45 40 30 L40 28 Q40 25.5 38.25 23.75 L38.2 23.7 37 22.8 Q35.75 22.05 34.2 22 L24 22 M28 26 L34 26 Q34.8 26 35.4 26.6 L35.45 26.6 Q36 27.15 36 28 L36 30 Q36 30.8 35.45 31.35 L35.35 31.45 Q34.8 32 34 32 L28 32 28 26 M18 12 L38 12 Q44.6 12 49.3 16.7 54 21.4 54 28 L54 44 Q54 52 46 52 L18 52 Q10 52 10 44 L10 20 Q10 16.45 11.6 14.45 13.05 12.65 15.85 12.2 L18 12"],
                zl:["M44 10 Q52 10 52 18 L52 46 Q52 54 44 54 L20 54 Q12 54 12 46 L12 33.95 Q12 24.05 19.05 17 26.05 10 36 10 L44 10","","M39 44 L39 34 36 34 36 47 45 47 45 44 39 44 M44 10 Q52 10 52 18 L52 46 Q52 54 44 54 L20 54 Q12 54 12 46 L12 33.95 Q12 24.05 19.05 17 26.05 10 36 10 L44 10 M20 33 L29 33 20 43 20 47 33 47 33 44 24 44 33 34 33 30 20 30 20 33"],
                zr:["M20 10 L28 10 Q37.95 10 44.95 17 52 24.05 52 33.95 L52 46 Q52 54 44 54 L20 54 Q12 54 12 46 L12 18 Q12 10 20 10","","M38 41 L38 37 41 37 Q41.85 37 42.4 37.55 43 38.15 43 39 43 39.85 42.4 40.4 41.85 41 41.05 41 L38 41 M41 44 L42 43.9 42 44 43 47 46 47 44.5 42.5 Q46 41.05 46 39 46 36.95 44.5 35.45 43.05 34 41 34 L35 34 35 47 38 47 38 44 41 44 M20 10 L28 10 Q37.95 10 44.95 17 52 24.05 52 33.95 L52 46 Q52 54 44 54 L20 54 Q12 54 12 46 L12 18 Q12 10 20 10 M19 33 L28 33 19 43 19 47 32 47 32 44 23 44 32 34 32 30 19 30 19 33"],
                minus:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M20 29 L20 35 44 35 44 29 20 29 M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32"],
                plus:["M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32","","M56 32 Q56 42 48.95 48.95 42 56 32 56 22.05 56 15 48.95 8 42 8 32 8 22.05 15 15 22.05 8 32 8 42 8 48.95 15 56 22.05 56 32 M29 20 L29 29 20 29 20 35 29 35 29 44 35 44 35 35 44 35 44 29 35 29 35 20 29 20"],
                home:["M56 32 Q56 41.65 49.45 48.45 L48.95 48.95 Q42 56 32 56 22.05 56 15 48.95 L14.5 48.45 Q8 41.65 8 32 8 22.05 15 15 L15.95 14.1 Q22.7 8 32 8 41.35 8 48 14.1 L48.95 15 Q56 22.05 56 32","","M56 32 Q56 41.65 49.45 48.45 L48.95 48.95 Q42 56 32 56 22.05 56 15 48.95 L14.5 48.45 Q8 41.65 8 32 8 22.05 15 15 L15.95 14.1 Q22.7 8 32 8 41.35 8 48 14.1 L48.95 15 Q56 22.05 56 32 M20.6 30.55 Q20 31.1 20 31.95 L20 33.15 Q20 33.95 20.6 34.55 21.15 35.1 22 35.1 L24 35.1 24 41.05 24 41.15 Q24.05 41.95 24.6 42.5 25.15 43 26 43 L38 43 Q38.85 43 39.45 42.5 L40 41.15 40 41.05 40 35.1 42 35.1 Q42.85 35.1 43.45 34.55 44 33.95 44 33.15 L44 31.95 Q44 31.1 43.45 30.55 L33.45 20.6 Q32.85 20 32 20 31.15 20 30.6 20.6 L20.6 30.55 M29 38 L29 31.95 35 31.95 35 38 29 38"],
                l1:["M48 16 Q56 16 56 24 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 32 Q8 25.4 12.7 20.7 17.4 16 24 16 L48 16","","M48 16 Q56 16 56 24 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 32 Q8 25.4 12.7 20.7 17.4 16 24 16 L48 16","#14161d","M 24 36 L 24 26 21 26 21 39 30 39 30 36 24 36 M 37 26 L 41 26 41 39 38 39 38 29 35.5 29 35.5 27.5 37 26"],
                r1:["M16 16 L40 16 Q46.6 16 51.3 20.7 56 25.4 56 32 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 24 Q8 16 16 16","","M16 16 L40 16 Q46.6 16 51.3 20.7 56 25.4 56 32 L56 40 Q56 48 48 48 L16 48 Q8 48 8 40 L8 24 Q8 16 16 16","#14161d","M 25 36 L 26 35.9 26 36 27 39 30 39 28.5 34.5 Q 30 33.05 30 31 30 28.95 28.5 27.45 27.05 26 25 26 L 19 26 19 39 22 39 22 36 25 36 M 22 33 L 22 29 25 29 Q 25.85 29 26.4 29.55 27 30.15 27 31 27 31.85 26.4 32.4 25.85 33 25.05 33 L 22 33 M 37 26 L 41 26 41 39 38 39 38 29 35.5 29 35.5 27.5 37 26"],
                l2:["M15.7 54 Q8 53.85 8 46 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 31.05 Q55.65 40.3 48.95 47 42.15 53.8 32.65 54 L15.7 54","","M15.7 54 Q8 53.85 8 46 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 31.05 Q55.65 40.3 48.95 47 42.15 53.8 32.65 54 L15.7 54","#14161d","M 24 30 L 24 20 21 20 21 33 30 33 30 30 24 30 M 34 20 L 41 20 Q 43 20 43 22 L 43 26 Q 43 28 41 28 L 37 28 37 30 43 30 43 33 34 33 34 27 Q 34 25 36 25 L 40 25 40 23 34 23 34 20"],
                r2:["M48.3 54 L31.35 54 Q21.85 53.8 15.05 47 8.35 40.3 8 31.05 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 46 Q56 53.85 48.3 54","","M48.3 54 L31.35 54 Q21.85 53.8 15.05 47 8.35 40.3 8 31.05 L8 18 Q8 10 16 10 L48 10 Q56 10 56 18 L56 46 Q56 53.85 48.3 54","#14161d","M 25 30 L 26 29.9 26 30 27 33 30 33 28.5 28.5 Q 30 27.05 30 25 30 22.95 28.5 21.45 27.05 20 25 20 L 19 20 19 33 22 33 22 30 25 30 M 22 27 L 22 23 25 23 Q 25.85 23 26.4 23.55 27 24.15 27 25 27 25.85 26.4 26.4 25.85 27 25.05 27 L 22 27 M 34 20 L 41 20 Q 43 20 43 22 L 43 26 Q 43 28 41 28 L 37 28 37 30 43 30 43 33 34 33 34 27 Q 34 25 36 25 L 40 25 40 23 34 23 34 20"]};
            const PAD_PS = {
                cross: '<path stroke="#7fa6f2" d="M22.5 22.5L41.5 41.5M41.5 22.5L22.5 41.5"/>', circle: '<circle stroke="#ff5c5c" cx="32" cy="32" r="11.5"/>',
                square: '<path stroke="#f09bd6" d="M22 22H42V42H22Z"/>', triangle: '<path stroke="#3fd9a4" d="M32 19.5L44 40H20Z"/>',
                create: '<path stroke="#fff" d="M32 40V25M24.5 40L20 27M39.5 40L44 27"/>', options: '<path stroke="#fff" d="M21 24H43M21 32H43M21 40H43"/>'
            };
            const PAD_ART_OF = {
                xbox: ['a', 'b', 'x', 'y', 'lb', 'rb', 'lt', 'rt', 'view', 'menu', 'l3', 'r3', 'up', 'down', 'left', 'right', 'guide'],
                playstation: ['cross', 'circle', 'square', 'triangle', 'l1', 'r1', 'l2', 'r2', 'create', 'options', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home'],
                nintendo: ['nb', 'na', 'ny', 'nx', 'nl', 'nr', 'zl', 'zr', 'minus', 'plus', 'l3', 'r3', 'up', 'down', 'left', 'right', 'home']
            };
            const PAD_PIC_NAMES = { LS: 'ls', RS: 'rs', '✚': 'dpad', '◀▶': 'dpadh' };
            const _picMemo = {};
            function _picture(k, label) {
                if (_picMemo[k]) return _picMemo[k];
                let body = '';
                if (PAD_PS[k]) body = '<circle cx="32" cy="32" r="25" fill="#1b1d26" stroke="#aeb4c4" stroke-width="2.5"/><g fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">' + PAD_PS[k] + '</g>';
                else {
                    const a = PAD_ART[k]; if (!a) return '';
                    body = '<path d="' + a[0] + '" fill="#14161d" stroke="#14161d" stroke-width="5" stroke-linejoin="round"/>';
                    for (let i = 1; i < a.length; i += 2) body += '<path fill="' + (a[i] || '#fff') + '" d="' + a[i + 1] + '"/>';
                }
                return (_picMemo[k] = '<svg class="ew-pi" viewBox="3 2 58 59" role="img" aria-label="' + label + '">' + body + '</svg>');
            }
            /* the picture (an <svg> string) of an action's button, of a button number, or of a named part: 'LS', 'RS', '✚', '◀▶' */
            function icon(what) {
                if (PAD_PIC_NAMES[what]) return _picture(PAD_PIC_NAMES[what], what);
                if (!bindings) _loadBindings();
                const idx = typeof what === 'number' ? what : bindings[what];
                const k = (PAD_ART_OF[_look()] || PAD_ART_OF.xbox)[idx];
                return (k && _picture(k, glyphForButton(idx).text)) || '<u class="ew-pad-chip">' + (Number.isInteger(idx) && idx >= 0 ? 'B' + idx : '—') + '</u>';
            }
            function glyphForAction(actionId) {
                if (!bindings) _loadBindings();
                const idx = bindings[actionId];
                if (!Number.isInteger(idx) || idx < 0) return { text: '—', kind: 'sys' };
                return glyphForButton(idx);
            }

            /* THE WORDS (2026-12-28): one table turns every key and mouse word the game writes into the pad's own. Strict on purpose: "ENTER THE
               BAY", "OUTER SPACE" and a unit's lore stay as written, so a key only counts in the company it keeps in our prompts. */
            const SAY_LOOK = /\b(ESC|ENTER|SPACE|WASD|SHIFT|BACKSPACE|TAB|WHEEL|DRAG|SCROLL|R-CLICK|CLICK|[Cc]lick|HOVER|[Hh]over(?:ing)?)\b|[Rr]ight-click|\b[Dd]rag a |\bSpace (?:twice|pauses)\b|\bM CLOSES\b|\b[FBCEWS] [A-Zdho]|A \/ D|\b(HOLD|PRESS|press|Hold) [A-Z]\b|\[E\]|[↑←]/;
            function _say(t, plain) {
                if (!SAY_LOOK.test(t)) return t;
                const g = id => plain ? glyphForAction(id).text : icon(id), pic = (n, w) => plain ? w : icon(n);
                const ok = g('confirm'), no = g('cancel'), st = g('pause'), ls = pic('LS', 'LEFT STICK'), rs = pic('RS', 'RIGHT STICK'), zi = g('zoomIn'), zo = g('zoomOut'), use = g('walkJump');
                const R = [
                    [/\bR FLIPS A \/ B · RIGHT CLICK AIMS\b/g, g('walkFire') + ' SHOOTS A · ' + g('walkAlt') + ' SHOOTS B'],
                    [/(?:E · )?ESC · RIGHT CLICK · CLOSE/g, no + ' CLOSE'], [/ESC \/ P RESUME/g, st + ' RESUME'], [/BACKSPACE (BACK|ROSTER)/g, no + ' $1'],
                    [/↑ ↓ COMMAND/g, pic('✚', 'D-PAD') + ' COMMAND'], [/← → PAGE/g, g('targetPrev') + ' ' + g('targetNext') + ' PAGE'], [/← → MEMBER/g, pic('◀▶', '◀ ▶') + ' MEMBER'],
                    [/\bESC (?=opens\b)|\bESC · (?=PARTY\b|ITEMS\b)/g, st + ' '], [/\bESC\b( or right-click\b)?/g, no],
                    [/\bENTER (?=SELECT\b|CONFIRM\b|confirm\b|equip\b|EQUIP\b|OPENS?\b)/g, ok + ' '],
                    [/\bSPACE (?=ends turn\b|pressed twice\b)/g, g('endTurn') + ' '], [/\bSPACE · NEXT\b/g, ok + ' · NEXT'],
                    [/\b(HOLD |hold )?SPACE (?=UP\b|OLLIES\b|LETS GO\b|to (?:crouch|hop)\b|hops\b|jumps\b)/g, '$1' + g('walkJump') + ' '],
                    [/HOLD A MOUSE BUTTON \+ FLICK/g, rs + ' IN THE AIR'],
                    [/\bWASD \/ arrow keys\b|\bWASD \/ arrows\b/g, 'the left stick'], [/\bWASD (?=SWIM\b|TO\b|to\b)/g, ls + ' '],
                    [/\bA \/ D(?= CARVE\b| carve\b| balance\b|$)/g, ls], [/\bW (?=PUSHES\b|CLIMBS\b)/g, plain ? 'STICK UP ' : ls + ' UP '], [/\bS CLIMBS DOWN\b/g, 'DOWN CLIMBS DOWN'],
                    [/\bSHIFT (?=FASTER\b|to run\b)/g, g('walkRun') + ' '],
                    [/\bC OR W TWICE\b/g, g('walkDash')], [/\bC (?=DOWN\b|DIVES\b)/g, g('walkDash') + ' '],
                    [/\b(HOLD|Hold|hold) F\b/g, '$1 ' + g('walkGun')], [/\bF (?=DRAWS\b|HOLSTERS\b|draws\b|holsters\b)/g, g('walkGun') + ' '],
                    [/\bB (?=DROPS\b|drops\b|again\b)/g, g('walkBoard') + ' '], [/\bPRESS B\b/g, 'PRESS ' + g('walkBoard')],
                    [/\[E\]|\b(PRESS|press) E\b/g, (m, p) => (p ? p + ' ' : '') + use], [/\bE (?=TO |to talk\b)/g, use + ' '],
                    [/\bLEFT CLICK\b/g, g('walkFire')], [/\bRIGHT CLICK\b/g, g('walkAlt')], [/\b(or )?right-click\b/gi, '$1' + no],
                    [/⟲ DRAG(\s*·\s*)⌕ SCROLL(\s*·\s*)✕2 RESET/g, rs + ' + ' + ok + ' TURN$1' + zo + ' ' + zi + ' ZOOM'],
                    [/\bDRAG TO (PAN|TURN)\b/g, rs + ' + ' + ok + ' TO $1'], [/\bWHEEL TO ZOOM\b/g, zo + ' ' + zi + ' TO ZOOM'], [/\bWHEEL IN\b/g, zi + ' IN'], [/\bWHEEL OUT\b/g, zo + ' OUT'],
                    [/\bDRAG A CARD\b/g, 'HOLD ' + ok + ' AND MOVE A CARD'], [/\bDrag a card\b/g, 'Hold ' + ok + ' and move a card'],
                    [/\bM CLOSES\b/g, g('walkMap') + ' CLOSES'], [/\bR-CLICK\b/g, g('walkAlt')], [/\bCLICK WITH THE GUN HOLSTERED\b/g, g('walkAttack') + ' WITH THE GUN HOLSTERED'], [/\bclick places a door, the second click\b/g, g('walkFire') + ' places a door, the second'],
                    [/\bCLICK OR ZOOM IN ON\b/g, 'PICK OR ZOOM IN ON'], [/\bClick anywhere to\b/g, ok + ' to'], [/\bclick (?=Confirm\b|Start Match\b)/g, 'pick '], [/\b(click|Click|CLICK) (?=units\b|\$|[A-Z][a-z’' ]+ itself\b)/g, (m, c) => c === 'click' ? 'pick ' : 'Pick '],
                    [/\bSpace twice\b/g, g('endTurn') + ' twice'], [/\bSpace pauses, Esc exits\b/g, st + ' pauses, ' + no + ' exits'], [/\bHovering (?=an?\b|your\b)/g, 'Aiming at '],
                    [/\bCLICK THE BOARD\b/g, 'AIM ON THE BOARD'], [/\bCLICK (?=TO\b)|\b[Cc]lick (?=(?:again )?to\b)/g, ok + ' '],
                    [/\bCLICK (?=AN?\b|THE\b|DUMMY\b|ONE\b)/g, 'PICK '], [/\bclick (?=an?\b|the\b|any\b|on\b|one\b|DUMMY\b)/g, 'pick '], [/\bClick (?=an?\b|the\b|any\b|one\b|it\b|arrows\b)/g, 'Pick '], [/\bclicking or tapping\b/g, 'picking'],
                    [/\bHOVER (?=AN?\b|THE\b)/g, 'PICK '], [/\bhover (?=an?\b|the\b|over\b)/g, 'pick '], [/\bHover (?=an?\b|the\b|any\b)/g, 'Pick '],
                ];
                for (const [a, b] of R) t = t.replace(a, b);
                return t;
            }

            /* THE SWEEP (2026-12-28): the same table over whatever text the page writes while a pad is plugged in, so a screen nobody thought of is
               covered too. It reads only what was just added or changed, never the page. Where the page's own text stands alone the words become an
               <ew-ps> with the button pictures; where React holds the text node it keeps the node and gets letters. Unplugged = put back. */
            const SAY_SKIP = '[data-pad-raw], script, style, textarea, input, select, [contenteditable="true"], #uimRoot, #edRoot, #ewPadKeys, ew-ps, svg, [class^="slb2"], [class^="me-"], .rce-modal';
            let sayObs = null, sayText = new Map(), sayTimes = new WeakMap();
            function _sayNode(n) {
                const v = n.nodeValue, p = n.parentElement;
                if (!v || v.length < 3 || v.length > 1600 || !p || !SAY_LOOK.test(v) || p.closest(SAY_SKIP)) return;
                const was = sayText.get(n); if (was && was.now === v) return;
                if (_say(v, true) === v) return;
                const c = sayTimes.get(p) || { n: 0, t: 0 }, now = performance.now();   // text rewritten every frame by its owner stays the owner's
                if (now - c.t > 4000) { c.n = 0; c.t = now; } if (++c.n > 30) return; sayTimes.set(p, c);
                let react = false, leaf = false;
                for (const k in p) if (k.charCodeAt(0) === 95 && k.lastIndexOf('__reactProps$', 0) === 0) { react = true; const ch = p[k] && p[k].children; leaf = p.childNodes.length === 1 && (typeof ch === 'string' || typeof ch === 'number'); break; }
                if (react && !leaf) { const w = _say(v, true); if (sayText.size > 400) sayText.forEach((r, q) => { if (!q.isConnected) sayText.delete(q); }); sayText.set(n, { was: v, now: w }); n.nodeValue = w; return; }
                const s = document.createElement('ew-ps'); s._was = v;
                s.innerHTML = _say(v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'), false);
                n.replaceWith(s);
            }
            function _sayIn(root) {
                if (root.nodeType === 3) { _sayNode(root); return; }
                if (root.nodeType !== 1 || !root.firstChild || root.closest(SAY_SKIP)) return;
                const w = document.createTreeWalker(root, 4), hit = [];
                while (w.nextNode()) if (SAY_LOOK.test(w.currentNode.nodeValue)) hit.push(w.currentNode);
                hit.forEach(_sayNode);
            }
            function _sayOn(on) {
                if (on === !!sayObs) return;
                if (on) {
                    sayObs = new MutationObserver(ms => { for (const m of ms) { if (m.type === 'characterData') { if (m.target.isConnected) _sayNode(m.target); } else m.addedNodes.forEach(n => { if (n.isConnected) _sayIn(n); }); } });
                    _sayIn(document.body);
                    sayObs.observe(document.body, { childList: true, characterData: true, subtree: true });
                } else {
                    sayObs.disconnect(); sayObs = null;
                    document.querySelectorAll('ew-ps').forEach(s => s.replaceWith(document.createTextNode(s._was)));
                    sayText.forEach((r, n) => { if (n.isConnected && n.nodeValue === r.now) n.nodeValue = r.was; });
                    sayText.clear();
                }
            }
            window.addEventListener('ew-input-device', () => {
                if (sayObs) _sayOn(false);
                if (EWInput.device === 'pad') _sayOn(true);
            });

            function setBinding(actionId, btnIdx) {
                if (!bindings) _loadBindings();
                if (!PAD_ACTIONS.some(a => a.id === actionId)) return;
                // swap with whichever action already owns that button, so a
                // rebind can never silently leave two actions on one button
                const oldIdx = bindings[actionId];
                const grp = PAD_ACTIONS.find(a => a.id === actionId).group;   // the walk and the battle never meet: each keeps its own set
                for (const a of PAD_ACTIONS) {
                    if (a.group === grp && a.id !== actionId && bindings[a.id] === btnIdx) bindings[a.id] = oldIdx;
                }
                bindings[actionId] = btnIdx;
                _saveBindings();
            }
            function resetBindings() {
                bindings = _defaults();
                _saveBindings();
            }
            function beginRebind(actionId, cb) {
                if (!PAD_ACTIONS.some(a => a.id === actionId)) return;
                rebind = { id: actionId, cb: cb || null, until: performance.now() + 8000 };
                window._ewToast('PRESS THE NEW CONTROLLER BUTTON…', 8000);
            }
            function cancelRebind() {
                if (!rebind) return;
                rebind = null;
                window._ewToast('REBIND CANCELLED', 900);
            }
            window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && rebind && e.isTrusted) cancelRebind(); });

            function rumble(strong, weak, ms) {
                if (!opts.vibration) return;
                const gp = getPad();
                if (!gp) return;
                try {
                    if (gp.vibrationActuator && gp.vibrationActuator.playEffect) {
                        gp.vibrationActuator.playEffect('dual-rumble', {
                            duration: ms, strongMagnitude: strong, weakMagnitude: weak
                        }).catch(() => {});
                    } else if (gp.hapticActuators && gp.hapticActuators[0] && gp.hapticActuators[0].pulse) {
                        gp.hapticActuators[0].pulse(Math.max(strong, weak), ms).catch(() => {});
                    }
                } catch (e) {}
            }

            /* radial deadzone + mild expo so fine aiming is precise */
            function _curve(v) {
                const dz = opts.deadzone;
                const a = Math.abs(v);
                if (a < dz) return 0;
                const n = (a - dz) / (1 - dz);
                return Math.sign(v) * Math.pow(n, 1.5);
            }

            function _btn(gp, idx) {
                const b = gp.buttons[idx];
                if (!b) return false;
                return b.pressed || b.value > 0.5;
            }
            function _btnVal(gp, idx) {
                const b = gp.buttons[idx];
                return b ? (b.value || (b.pressed ? 1 : 0)) : 0;
            }
            function _action(gp, actionId) { return _btn(gp, bindings[actionId]); }
            function _justPressedIdx(gp, pressed) {
                for (let i = 0; i < pressed.length; i++) {
                    if (pressed[i] && !prevPressed[i]) return i;
                }
                return -1;
            }
            function _just(pressed, actionId) {
                const idx = bindings[actionId];
                return idx >= 0 && pressed[idx] && !prevPressed[idx];
            }

            /* ── contexts ─────────────────────────────────────────────────── */
            function _pauseOpen() {
                const ov = document.getElementById('pauseOverlay');
                return !!(ov && ov.classList.contains('active'));
            }
            function _mmSettingsOpen() {
                // Inactive title pages keep layout boxes while CSS fades them out.
                const el = document.getElementById('settingsPage');
                if (!el || !el.classList.contains('active') ||
                    el.closest('[inert], [aria-hidden="true"]') ||
                    getComputedStyle(el).visibility !== 'visible') return false;
                const r = el.getBoundingClientRect();
                return r.width > 0 && r.height > 0 && el.offsetParent !== null;
            }
            function _context() {
                if (rebind) return 'rebind';
                if (oskFor) return 'domnav';
                if (_pauseOpen()) return 'domnav';
                if (_modalRoot()) return 'domnav';
                if (state.uiDialog) return 'dialog';
                if (document.body.classList.contains('ew-scene')) return 'scene';
                if (window.EWCine && window.EWCine.on) return 'cine';
                if (_dlgRoot()) return 'talk';
                if (typeof window._ewPadWalk === 'function' && (walkSt = window._ewPadWalk())) return 'walk';
                if (_mmSettingsOpen()) return 'domnav';
                /* the splash only: the main menu and the walk keep titleScreenVisible up too, and are menus (2026-12-27) */
                if (state.titleScreenVisible) return (typeof GS !== 'undefined' && state.gameState === GS.TITLE) ? 'title' : 'domnav';
                if (state.phase === 'battle' && !state.winner) {
                    const hook = window._hrlgPad;
                    const wasd = typeof window._isWasdActive === 'function' && window._isWasdActive();
                    const menu = hook && hook.view && hook.view !== 'aim' && hook.blades > 0 && !wasd;
                    if (hudNav && menu) return 'domnav';
                    hudNav = false;
                    if (menu) return 'menu';
                    if (hook) return 'aim';       // aim view, WASD walk, or empty drum
                    return 'free';                 // not our turn / spectating
                }
                if (state.phase === 'editor') return 'free';
                return 'domnav';                   // menus outside battle
            }

            /* ══ THE MENUS ON A PAD (2026-12-27, mondo: "can we add controller support") ══
               Every menu page is a mouse page, so the pad gets the mouse's two ways in, on any screen, with nothing to declare:
               1. THE RING: the D-pad / left stick step from one thing you can click to the next one in that DIRECTION (its place on the
                  screen, not its place in the page), and a list scrolls when the next row is out of view. What counts is what the eye
                  sees: on the screen and on TOP (elementFromPoint), so a dialog over a page owns the ring by itself.
               2. THE POINTER: the right stick moves a cursor; A clicks, A held drags. For maps, sliders and anything with no rows.
               L / R step the page's tabs, the triggers scroll, B is ESC (map.js THE BACK). Nothing runs unless a pad is in use. */
            let hudNav = false;   // THE REST OF THE BATTLE SCREEN: ← at the command list puts the ring on it (BUILD and the other tools, the turn order, the log); B or a press goes back
            let navMoved = false, navT0 = 0, navLooks = 0;   // the player has stepped the ring since this menu opened + when it opened
            let navEl = null, navAt = null;   // the thing under the ring + where it last stood (a redraw replaces the element)
            let ringEl = null, ptrEl = null, ptrOn = false, ptrX = 0, ptrY = 0, ptrOver = null, ptrDown = null, navScanT = 0, navTopT = 0;
            const NAV_NATIVE = 'button, select, input, textarea, a[href], summary, [role="button"], [role="tab"], [role="option"], [onclick], [tabindex]:not([tabindex="-1"])';
            function _dlgRoot() {
                const all = document.getElementsByClassName('ew-dlg');
                for (let i = all.length - 1; i >= 0; i--) if (all[i].getClientRects().length) return all[i];
                return null;
            }
            /* a point of the element that is on the screen and not under something else, or null */
            function _navPoint(el, r) {
                const x0 = Math.max(0, r.left), x1 = Math.min(window.innerWidth, r.right), y0 = Math.max(0, r.top), y1 = Math.min(window.innerHeight, r.bottom);
                if (x1 - x0 < 3 || y1 - y0 < 3) return null;
                for (const f of [0.5, 0.12, 0.88]) {
                    const x = x0 + (x1 - x0) * f, y = (y0 + y1) / 2, top = document.elementFromPoint(x, y);
                    if (top && (top === el || el.contains(top))) return { x: x, y: y };
                }
                return null;
            }
            /* a window that owns the pad by itself, in a battle too: the on-screen keys, a question, the tutorial's card, a banner that asks */
            const _elsOf = {};
            function _shown(cls, more) {
                const all = _elsOf[cls] || (_elsOf[cls] = document.getElementsByClassName(cls));
                for (let i = all.length - 1; i >= 0; i--) { const n = all[i]; if ((!more || n.classList.contains(more)) && n.getClientRects().length && getComputedStyle(n).visibility === 'visible') return n; }
                return null;
            }
            function _modalRoot() {
                if (oskFor) return oskEl;
                if (state.uiDialog) { const d = document.getElementById('uiDialogOverlay'); if (d && !d.classList.contains('hidden')) return d; }
                const b = _shown('ew-banner-overlay'); if (b && b.querySelector('button')) return b;
                return _shown('tut-coach', 'center');
            }
            function _navList() {
                /* the hidden mouse pointer (html.ew-nocur) says cursor: none of what it lies on, and the hand cursor is how a row is known */
                const nocur = document.documentElement.classList.contains('ew-nocur');
                if (nocur) document.documentElement.classList.remove('ew-nocur');
                try { return _navScan(_modalRoot() || document.body); } finally { if (nocur) document.documentElement.classList.add('ew-nocur'); }
            }
            function _navScan(host) {
                const out = [], seen = new Set();
                const add = el => {
                    if (seen.has(el) || el.disabled || el.type === 'hidden') return;
                    seen.add(el);
                    const r = el.getBoundingClientRect();
                    if (r.width < 6 || r.height < 6 || r.bottom < 0 || r.right < 0 || r.top > window.innerHeight || r.left > window.innerWidth) return;
                    if (r.width > window.innerWidth * 0.92 && r.height > window.innerHeight * 0.85) return;   // a click-anywhere backdrop is not a row
                    const p = _navPoint(el, r);
                    if (p) out.push({ el: el, r: r, x: p.x, y: p.y });
                };
                host.querySelectorAll(NAV_NATIVE).forEach(add);
                /* rows, cards and map nodes that are plain boxes: the hand cursor starts on them */
                host.querySelectorAll('div, li, label, img, tr, td, span, g, article, section').forEach(el => {
                    if (seen.has(el) || !el.getClientRects().length) return;
                    if (getComputedStyle(el).cursor.indexOf('pointer') < 0) return;
                    const par = el.parentElement;
                    if (par && getComputedStyle(par).cursor.indexOf('pointer') >= 0) return;
                    add(el);
                });
                return out;
            }
            function _scroller(el) {
                for (let n = el; n && n !== document.body && n !== document.documentElement; n = n.parentElement) {
                    if (n.scrollHeight > n.clientHeight + 6 && /(auto|scroll)/.test(getComputedStyle(n).overflowY)) return n;
                }
                return null;
            }
            /* the nearest one that way: the gap between the boxes counts once, being off to the side costs more */
            function _navPick(list, from, dx, dy) {
                let best = null, bestS = 1e9;
                const cx = from.left + from.width / 2, cy = from.top + from.height / 2;
                for (const c of list) {
                    if (c.el === navEl) continue;
                    const r = c.r, mx = r.left + r.width / 2, my = r.top + r.height / 2;
                    const ahead = dx ? (mx - cx) * dx : (my - cy) * dy;
                    if (ahead < 3) continue;
                    const gap = Math.max(0, dx ? (dx > 0 ? r.left - from.right : from.left - r.right) : (dy > 0 ? r.top - from.bottom : from.top - r.bottom));
                    const off = Math.max(0, dx ? Math.max(r.top - from.bottom, from.top - r.bottom) : Math.max(r.left - from.right, from.left - r.right));
                    const side = Math.abs(dx ? my - cy : mx - cx);
                    const sc = gap + off * 3 + side * 0.35 + ahead * 0.15;
                    if (sc < bestS) { bestS = sc; best = c; }
                }
                return best;
            }
            function _mouse(t, type, x, y, o) {
                if (!t) return true;
                o = o || {};
                const C = /^pointer/.test(type) ? window.PointerEvent : window.MouseEvent;
                const quiet = /enter$|leave$/.test(type);
                try {
                    return t.dispatchEvent(new C(type, { bubbles: !quiet, cancelable: !quiet, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y,
                        button: 0, buttons: o.buttons || 0, detail: type === 'click' ? 1 : 0, relatedTarget: o.rel || null, movementX: o.mx || 0, movementY: o.my || 0,
                        pointerId: 1, pointerType: 'mouse', isPrimary: true }));
                } catch (e) { return true; }
            }
            /* what a mouse does to a page by arriving: the hover cards and previews answer the pad too */
            function _hoverTo(el, x, y) {
                const was = ptrOver; ptrOver = el;
                if (was !== el) {
                    if (was && was.isConnected) {
                        _mouse(was, 'pointerout', x, y, { rel: el }); _mouse(was, 'mouseout', x, y, { rel: el });
                        for (let n = was; n && !(el && n.contains(el)); n = n.parentElement) _mouse(n, 'mouseleave', x, y, { rel: el });
                    }
                    if (el) {
                        _mouse(el, 'pointerover', x, y, { rel: was }); _mouse(el, 'mouseover', x, y, { rel: was });
                        for (let n = el; n && !(was && was.isConnected && n.contains(was)); n = n.parentElement) _mouse(n, 'mouseenter', x, y, { rel: was });
                    }
                }
            }
            function _navSet(c, quiet) {
                navEl = c.el; navAt = c.el.getBoundingClientRect(); navTopT = performance.now();
                if (typeof navEl.focus === 'function' && navEl.matches(NAV_NATIVE) && !/^(text|search|number|password|email)$/.test(navEl.type || '') && navEl.tagName !== 'TEXTAREA') { try { navEl.focus({ preventScroll: true }); } catch (e) {} }
                else if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
                const sc = _scroller(navEl);
                if (sc) { navEl.scrollIntoView({ block: 'nearest', inline: 'nearest' }); navAt = navEl.getBoundingClientRect(); }
                const p = _navPoint(navEl, navAt) || c;
                _hoverTo(document.elementFromPoint(p.x, p.y) || navEl, p.x, p.y);
                if (!quiet && typeof playSfx === 'function') playSfx('uiCursorMove');
            }
            /* where the ring starts on a fresh page: what the page itself focused, its main button, else the first thing on it */
            function _navFirst(list) {
                if (!list.length) return null;
                const all = list;
                list = list.filter(c => !/^(INPUT|TEXTAREA)$/.test(c.el.tagName) || /^(range|checkbox|radio)$/.test(c.el.type));   // a search box is no place to start
                if (!list.length) return all[0];
                for (const q of ['[data-pad-first]', '.hq-pause-cmd.cur', '.hq-pause-cmd.sel', '.hq-btn-primary, .tut-btn-primary, .trade-confirm-ready, .pickup-btn-take, [autofocus]']) { const c = list.find(c => c.el.matches(q)); if (c) return c; }
                const inner = c => !c.el.hasAttribute('data-close') && !/^\s*(✕|×|[←‹◂◀<]?\s*back)\s*$/i.test(c.el.textContent || '');   // never on the way out
                const a = list.find(c => c.el === document.activeElement && inner(c));
                if (a) return a;
                const picked = list.find(c => c.el.matches('.sel, .selected, [aria-selected="true"]:not([role="tab"])'));   // a list opens on its own pick
                if (picked) return picked;
                const rows = list.filter(inner);
                return (rows.length ? rows : list).slice().sort((p, q) => (p.r.top - q.r.top) || (p.r.left - q.r.left))[0];
            }
            /* the ring's element still stands and is still on top; a redrawn page gives it the element now in its place */
            function _navKeep(now) {
                if (!navT0) navT0 = now;
                /* a menu that is still fading in answers with what lies behind it: until the player steps, the start is picked again */
                if (!navMoved && (now - navT0 < 900 || navLooks < 4)) {
                    if (now - navScanT < 220) return !!navEl;
                    navScanT = now; navLooks++;
                    const f = _navFirst(_navList());
                    if (f && f.el !== navEl) _navSet(f, true);
                    return !!f;
                }
                if (navEl && navEl.isConnected && !navEl.disabled) {
                    const r = navEl.getBoundingClientRect();
                    if (r.width > 2 && r.height > 2) {
                        navAt = r;
                        if (now - navTopT < 250) return true;
                        navTopT = now;
                        if (_navPoint(navEl, r)) return true;
                    }
                }
                if (now - navScanT < 220) return false;
                navScanT = now;
                const list = _navList(), was = navMoved ? navAt : null;
                navEl = null;
                if (!list.length) return false;
                let c = null;
                if (was) {
                    const x = was.left + was.width / 2, y = was.top + was.height / 2;
                    c = list.filter(q => x >= q.r.left && x <= q.r.right && y >= q.r.top && y <= q.r.bottom).sort((p, q) => p.r.width * p.r.height - q.r.width * q.r.height)[0] || null;
                }
                _navSet(c || _navFirst(list), true);
                return true;
            }
            function _navStep(dx, dy) {
                navMoved = true;
                if (ptrOn) {   // back from the pointer: the ring takes up where the pointer stands
                    navAt = { left: ptrX - 1, right: ptrX + 1, top: ptrY - 1, bottom: ptrY + 1, width: 2, height: 2 }; navEl = null; _ptrHide();
                }
                let list = _navList();
                if (!list.length) return;
                if (!navEl && !navAt) { _navSet(_navFirst(list)); return; }
                const from = navAt, sc = navEl && dy ? _scroller(navEl) : null;
                if (sc) {
                    /* inside a list first: its next row, scrolled into view when it is below the edge; the page around it after its end */
                    let c = _navPick(list.filter(q => sc.contains(q.el) && q.el !== sc), from, dx, dy);
                    if (!c && (dy > 0 ? sc.scrollTop + sc.clientHeight < sc.scrollHeight - 3 : sc.scrollTop > 2)) {
                        const t0 = sc.scrollTop; sc.scrollTop += dy * Math.max(60, sc.clientHeight * 0.5);
                        const mv = sc.scrollTop - t0; list = _navList();
                        c = _navPick(list.filter(q => sc.contains(q.el) && q.el !== sc), { left: from.left, right: from.right, top: from.top - mv, bottom: from.bottom - mv, width: from.width, height: from.height }, dx, dy);
                        if (!c) { navAt = navEl.getBoundingClientRect(); return; }
                    }
                    if (c) { _navSet(c); return; }
                }
                const c = _navPick(list, from, dx, dy);
                if (c) _navSet(c);
            }
            function _click(el, x, y) {
                _mouse(el, 'pointerdown', x, y, { buttons: 1 }); _mouse(el, 'mousedown', x, y, { buttons: 1 });
                _mouse(el, 'pointerup', x, y); _mouse(el, 'mouseup', x, y);
                const t = el.isConnected ? el : document.elementFromPoint(x, y);
                if (!t) return;
                if (typeof t.click === 'function' && t.closest('button, a, label, input, summary')) t.click(); else _mouse(t, 'click', x, y);
            }
            function _navFire() {
                navMoved = true;
                if (!navEl || !navEl.isConnected) return;
                if (navEl.tagName === 'SELECT') { _navAdjust(1, true); return; }
                if (navEl.tagName === 'INPUT' && navEl.type === 'range') return;
                if (navEl.tagName === 'TEXTAREA' || (navEl.tagName === 'INPUT' && !/^(button|checkbox|radio|submit|color|file)$/.test(navEl.type))) { _oskOpen(navEl); return; }
                const p = _navPoint(navEl, navEl.getBoundingClientRect());
                if (p) _click(navEl, p.x, p.y);
                navTopT = 0;
            }
            /* ← → on a slider / a drop-down change it */
            function _navAdjust(dir, wrap) {
                const el = navEl;
                if (!el || ptrOn) return false;
                if (el.tagName === 'INPUT' && el.type === 'range') {
                    const lo = parseFloat(el.min || '0'), hi = parseFloat(el.max || '100');
                    const step = Math.max(parseFloat(el.step) || 0, (hi - lo) / 40) || 1, st = parseFloat(el.step) || 0;
                    let v = parseFloat(el.value || '0') + dir * (st ? Math.max(st, Math.round(step / st) * st) : step);
                    v = Math.max(lo, Math.min(hi, v));
                    /* React reads a value through its own setter */
                    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set; set.call(el, String(v));
                    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
                    return true;
                }
                if (el.tagName === 'SELECT') {
                    const n = el.options.length; let i = el.selectedIndex + dir;
                    if (wrap) i = (i + n) % n;
                    if (i >= 0 && i < n && i !== el.selectedIndex) {
                        const set = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set; set.call(el, el.options[i].value);
                        el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                    return true;
                }
                return false;
            }
            function _navTab(dir) {
                const tabs = _navList().filter(c => c.el.matches('[role="tab"], .bp-subtab'));
                if (!tabs.length) return;
                const host = c => c.el.closest('[role="tablist"]') || c.el.parentElement;
                const own = navEl && navEl.closest('[role="tablist"]'), h0 = own && tabs.some(c => host(c) === own) ? own : host(tabs[0]);
                const row = tabs.filter(c => host(c) === h0);
                let i = row.findIndex(c => c.el.getAttribute('aria-selected') === 'true' || c.el.classList.contains('on') || c.el.classList.contains('active'));
                const c = row[((i < 0 ? 0 : i + dir) + row.length) % row.length];
                navMoved = true; _navSet(c, true); _navFire();
            }
            let wheelT = 0;
            function _navScroll(v, dt) {
                /* the pointer over a map / a preview: the trigger is the mouse wheel (the map's zoom: RT in, LT out) */
                const u = ptrOn ? document.elementFromPoint(ptrX, ptrY) : null, pic = u && u.closest('svg, canvas');
                if (pic && pic.getBoundingClientRect().width > 160) {
                    const now = performance.now(); if (now - wheelT < 70) return; wheelT = now;
                    u.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY: -v * 100, clientX: ptrX, clientY: ptrY, view: window }));
                    return;
                }
                let sc = _scroller(ptrOn ? document.elementFromPoint(ptrX, ptrY) : navEl);
                if (!sc) {
                    const mid = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
                    sc = _scroller(mid);
                }
                if (sc) sc.scrollTop += v * 1500 * dt;
            }
            /* ── the pointer ── */
            function _ptrMove(rx, ry, dt) {
                if (!ptrOn) {
                    ptrOn = true;
                    const r = navEl && navEl.isConnected ? navEl.getBoundingClientRect() : null;
                    ptrX = r ? r.left + r.width / 2 : window.innerWidth / 2; ptrY = r ? r.top + r.height / 2 : window.innerHeight / 2;
                }
                const sp = window.innerHeight * 1.15 * opts.sensitivity * dt, ox = ptrX, oy = ptrY;
                ptrX = Math.max(1, Math.min(window.innerWidth - 2, ptrX + rx * sp)); ptrY = Math.max(1, Math.min(window.innerHeight - 2, ptrY + ry * sp));
                const o = { buttons: ptrDown ? 1 : 0, mx: ptrX - ox, my: ptrY - oy };
                const under = document.elementFromPoint(ptrX, ptrY);
                _hoverTo(under, ptrX, ptrY);
                const t = ptrDown && ptrDown.isConnected ? ptrDown : under;
                _mouse(t, 'pointermove', ptrX, ptrY, o); _mouse(t, 'mousemove', ptrX, ptrY, o);
                if (ptrDown && ptrDown.tagName === 'INPUT' && ptrDown.type === 'range') _rangeAt(ptrDown);
            }
            function _rangeAt(el) {
                const r = el.getBoundingClientRect(), lo = parseFloat(el.min || '0'), hi = parseFloat(el.max || '100');
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, String(lo + (hi - lo) * Math.max(0, Math.min(1, (ptrX - r.left) / r.width))));
                el.dispatchEvent(new Event('input', { bubbles: true }));
            }
            function _ptrPress(down) {
                if (down) {
                    ptrDown = document.elementFromPoint(ptrX, ptrY); if (!ptrDown) return;
                    _mouse(ptrDown, 'pointerdown', ptrX, ptrY, { buttons: 1 }); _mouse(ptrDown, 'mousedown', ptrX, ptrY, { buttons: 1 });
                    if (ptrDown.tagName === 'INPUT' && ptrDown.type === 'range') _rangeAt(ptrDown);
                    return;
                }
                const d = ptrDown; ptrDown = null; if (!d) return;
                const t = document.elementFromPoint(ptrX, ptrY);
                _mouse(d.isConnected ? d : t, 'pointerup', ptrX, ptrY); _mouse(d.isConnected ? d : t, 'mouseup', ptrX, ptrY);
                if (d.tagName === 'INPUT' && d.type === 'range') { d.dispatchEvent(new Event('change', { bubbles: true })); return; }
                if (!t || !(t === d || d.contains(t) || t.contains(d))) return;
                const f = t.closest('button, a, label, input, summary, select, textarea');
                if (f && f.tagName === 'SELECT') { _ptrHide(); navEl = f; navAt = f.getBoundingClientRect(); _navAdjust(1, true); return; }
                if (f && (f.tagName === 'TEXTAREA' || (f.tagName === 'INPUT' && !/^(button|checkbox|radio|submit|color|file|range)$/.test(f.type)))) { _ptrHide(); navEl = f; navAt = f.getBoundingClientRect(); _oskOpen(f); return; }
                if (f) f.click(); else _mouse(t, 'click', ptrX, ptrY);
            }
            function _ptrHide() { ptrOn = false; if (ptrDown) { const d = ptrDown; ptrDown = null; _mouse(d, 'mouseup', ptrX, ptrY); } if (ptrEl) ptrEl.style.display = 'none'; }
            function _navOff() {
                navEl = null; navAt = null; navMoved = false; navT0 = 0; navLooks = 0; _ptrHide();
                if (ptrOver) _hoverTo(null, 0, 0);
                if (ringEl) ringEl.style.display = 'none';
            }
            /* THE KEYS ON THE SCREEN (2026-12-28): A on a name / a search box opens them. The box keeps the focus and gets the letters as if typed,
               so whatever it does with a real key it does with these. A types, X deletes, Y is a space, START or DONE is ENTER, B closes. */
            let oskEl = null, oskFor = null, oskUp = true;
            function _oskOpen(el) {
                if (el.readOnly || el.disabled) return;
                if (!oskEl) {
                    oskEl = document.createElement('div'); oskEl.id = 'ewPadKeys';
                    ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(t => oskEl.addEventListener(t, e => { e.stopPropagation(); if (t === 'mousedown') e.preventDefault(); }));
                    oskEl.addEventListener('click', e => { const k = e.target.closest('[data-k]'); if (k) _oskKey(k.getAttribute('data-k')); });
                    document.body.appendChild(oskEl);
                }
                oskFor = el; oskUp = !el.value;
                try { el.focus({ preventScroll: true }); const n = (el.value || '').length; el.setSelectionRange(n, n); } catch (e) {}
                _oskDraw(); oskEl.style.display = 'block';
                const k = oskEl.querySelector('[data-k="g"]'); if (k) { navMoved = true; navEl = k; navAt = k.getBoundingClientRect(); }
            }
            function _oskDraw() {
                const key = (k, w, t) => '<b role="button" data-k="' + k + '"' + (w ? ' style="grid-column:span ' + w + '"' : '') + '>' + (t || (oskUp ? k.toUpperCase() : k)) + '</b>';
                const at = navEl && oskEl.contains(navEl) ? navEl.getAttribute('data-k') : null;
                const lab = oskFor.getAttribute('aria-label') || oskFor.placeholder || '';
                oskEl.innerHTML = '<div class="pk-line"><small></small><span></span><i></i></div><div class="pk-keys">'
                    + ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm.-!'].map(r => r.split('').map(c => key(c === "'" ? '&#39;' : c)).join('')).join('')
                    + key('shift', 2, 'SHIFT') + key('space', 3, icon('endTurn') + 'SPACE') + key('del', 2, icon('cameraMode') + 'DELETE') + key('done', 3, icon('pause') + 'DONE') + '</div>';
                oskEl.querySelector('small').textContent = lab; oskEl.querySelector('.pk-line span').textContent = oskFor.value || '';
                if (at) { const k = [...oskEl.querySelectorAll('[data-k]')].find(k => k.getAttribute('data-k') === at); if (k) { navEl = k; navAt = k.getBoundingClientRect(); } }
            }
            function _oskKey(k) {
                const el = oskFor; if (!el || !el.isConnected) { _oskClose(false); return; }
                if (k === 'shift') { oskUp = !oskUp; _oskDraw(); return; }
                if (k === 'done') { _oskClose(true); return; }
                const v = el.value || '', max = el.maxLength > 0 ? el.maxLength : 1e9;
                let a = v.length, b = a; try { if (el.selectionStart != null) { a = el.selectionStart; b = el.selectionEnd; } } catch (e) {}
                let nv, at;
                if (k === 'del') { if (a === b) { if (!a) return; a--; } nv = v.slice(0, a) + v.slice(b); at = a; }
                else { const c = k === 'space' ? ' ' : oskUp ? k.toUpperCase() : k; if (v.length - (b - a) + c.length > max) { if (typeof playErrorSfx === 'function') playErrorSfx(); return; } nv = v.slice(0, a) + c + v.slice(b); at = a + c.length; }
                Object.getOwnPropertyDescriptor(el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value').set.call(el, nv);
                try { el.setSelectionRange(at, at); } catch (e) {}
                el.dispatchEvent(new Event('input', { bubbles: true }));
                if (typeof playSfx === 'function') playSfx('uiCursorMove');
                if (oskUp && /[a-z]/i.test(k) && k.length === 1) oskUp = false;
                if (!el.isConnected) { _oskClose(false); return; }
                _oskDraw();
            }
            function _oskClose(done) {
                const el = oskFor; oskFor = null; if (oskEl) oskEl.style.display = 'none';
                navEl = el && el.isConnected ? el : null; if (navEl) navAt = navEl.getBoundingClientRect();
                if (!el || !el.isConnected) return;
                el.dispatchEvent(new Event('change', { bubbles: true }));
                if (done) { _key(el, 'keydown', 'Enter'); _key(el, 'keyup', 'Enter'); }
                if (el.isConnected) el.blur();
            }
            function _navDraw() {
                if (!ringEl) {
                    ringEl = document.createElement('div'); ringEl.id = 'ewPadRing'; ringEl.setAttribute('aria-hidden', 'true');
                    ringEl.innerHTML = '<i></i><i></i><i></i><i></i>';
                    ptrEl = document.createElement('div'); ptrEl.id = 'ewPadPtr'; ptrEl.setAttribute('aria-hidden', 'true');
                    ptrEl.innerHTML = '<svg width="26" height="30" viewBox="0 0 13 15" shape-rendering="crispEdges"><path d="M1 1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H7v1h1v2H6v-2H5v-1H4v1H3v1H1z" fill="#0b0d14"/><path d="M2 3h1v1h1v1h1v1h1v1h1v1h1v1H6v1H4v1H3v1H2z" fill="#f2ead2"/></svg>';
                    document.body.appendChild(ringEl); document.body.appendChild(ptrEl);
                }
                const ring = !ptrOn && navEl && navAt && EWInput.lead === 'pad';
                ringEl.style.display = ring ? 'block' : 'none';
                if (ring) { const r = navAt, st = ringEl.style; st.left = (r.left - 4) + 'px'; st.top = (r.top - 4) + 'px'; st.width = (r.width + 8) + 'px'; st.height = (r.height + 8) + 'px'; }
                ptrEl.style.display = ptrOn && EWInput.lead === 'pad' ? 'block' : 'none';
                if (ptrOn) { ptrEl.style.left = (ptrX - 2) + 'px'; ptrEl.style.top = (ptrY - 2) + 'px'; }
            }

            /* ── synthetic keys: reuse ui.js WASD walking + board kb-cursor ── */
            function _sendKey(key) {
                try {
                    document.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true }));
                } catch (e) {}
            }
            /* a whole press (down + up): ESC in the building is "held" until its key-up */
            function _tapKey(key) {
                const t = (document.activeElement && document.activeElement !== document.body) ? document.activeElement : document.body;
                _key(t, 'keydown', key); _key(t, 'keyup', key);
            }
            function _key(t, type, key) {
                const code = key === ' ' ? 'Space' : key.length === 1 ? 'Key' + key.toUpperCase() : key;
                try { t.dispatchEvent(new KeyboardEvent(type, { key: key, code: code, bubbles: true, cancelable: true, composed: true })); } catch (e) {}
            }
            const DIR_KEYS = { up: 'w', down: 's', left: 'a', right: 'd' };
            function _dirFromStick(x, y) {
                if (Math.abs(x) < 0.55 && Math.abs(y) < 0.55) return null;
                return Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up');
            }
            /* step-repeat for cursor/walk: instant first step, then repeats */
            function _dirStep(dirName, now) {
                if (!dirName) { heldDirKey = null; return; }
                const fresh = heldDirKey !== dirName;
                if (fresh) { heldDirKey = dirName; heldDirSince = now; lastCursorStepT = 0; }
                const heldMs = now - heldDirSince;
                const interval = heldMs > 900 ? 110 : 170;
                if (!fresh && now - lastCursorStepT < interval) return;
                lastCursorStepT = now;
                _sendKey(DIR_KEYS[dirName]);
            }

            function _consumeDeferredTurnPan() {
                if (!state._deferredTurnPanUnitId) return;
                const defId = state._deferredTurnPanUnitId;
                state._deferredTurnPanUnitId = null;
                const u = state.units?.find(un => un.id === defId && !un.dead);
                /* THE TURN FRAME (2026-11-07): the same frame the activation pan would have given it (resting angle, a capped zoom) */
                if (u && typeof window._ewTurnStartCamera === 'function' && window._ewTurnStartCamera(u)) { /* framed */ }
                else if (u && typeof focusBoardCameraOnTiles === 'function') {
                    const baseZoom = (typeof getUserZoomScale === 'function') ? getUserZoomScale() : 1;
                    const zoom = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged())
                        ? baseZoom : ((typeof getDefaultZoom === 'function') ? getDefaultZoom() : 1);
                    focusBoardCameraOnTiles([{ x: u.x, y: u.y }], {
                        zoom, holdMs: 99999, persist: true, transitionMs: 500
                    });
                }
            }

            function _updateZoomChip(newZoom) {
                const btn = document.getElementById('zoomToggleBtn');
                if (btn && typeof getUserZoomLabel === 'function') {
                    btn.textContent = getUserZoomLabel();
                    btn.classList.toggle('active', typeof isUserZoomEngaged === 'function' ? isUserZoomEngaged() : newZoom > 1.05);
                }
            }

            /* ── camera: right stick orbit, triggers zoom, in-battle only ── */
            function _cameraFrame(gp, dt, ctx) {
                if (typeof camera === 'undefined' || !camera) return;
                if (state.phase !== 'battle' && state.phase !== 'editor') return;
                if (state.cameraDisabled) return;

                const rx = _curve((opts.invertX ? -1 : 1) * (gp.axes[2] ?? 0));
                const ry = _curve((opts.invertY ? -1 : 1) * (gp.axes[3] ?? 0));
                const orbiting = (rx !== 0 || ry !== 0);
                if (orbiting) {
                    if (!stickPanning) {
                        stickPanning = true;
                        state._userPanning = true;
                        state._userOrbiting = true;   // orbit, not pan — TPS hold survives
                        camera._stop();
                    }
                    const yaw = (state.dioramaYawDeg ?? camera.yaw ?? 0) + rx * 170 * opts.sensitivity * dt;
                    const tilt = Math.max(0, Math.min(170,
                        (state.dioramaTiltDeg ?? camera.tilt ?? 50) + ry * 100 * opts.sensitivity * dt));
                    camera.snap({ _force: true, tilt: Math.round(tilt * 10) / 10, yaw: Math.round(yaw * 10) / 10 });
                } else if (stickPanning) {
                    stickPanning = false;
                    state._userPanning = false;
                    state._userOrbiting = false;
                    _consumeDeferredTurnPan();
                }

                // analog zoom on the triggers (mirrors the wheel-zoom contract:
                // engage state.userZoomScale so auto-framing respects it)
                const zi = _btnVal(gp, bindings.zoomIn);
                const zo = _btnVal(gp, bindings.zoomOut);
                if (zi > 0.05 || zo > 0.05) {
                    let cur = (typeof isUserZoomEngaged === 'function' && isUserZoomEngaged() && state.userZoomScale)
                        ? state.userZoomScale : (camera.zoom || 1);
                    if (camera.handZoomBase) cur = camera.handZoomBase(cur);   // THE VIEW OWNER
                    const factor = 1 + (zi - zo) * 1.6 * dt;
                    const newZoom = Math.round(Math.max(0.3, Math.min(10.0, cur * factor)) * 1000) / 1000;
                    if (Math.abs(newZoom - cur) > 0.0005) {
                        camera.snap({ _force: true, zoom: newZoom });
                        if (camera.handZoom) camera.handZoom(newZoom); else state.userZoomScale = newZoom;
                        _updateZoomChip(newZoom);
                    }
                }

                // left stick pans the free camera OUTSIDE menus/aiming.
                // In follow mode a free pan makes no sense — detach to tactical
                // (same rule as a mouse right-drag pan).
                if (ctx === 'free') {
                    const lx = _curve(gp.axes[0] ?? 0);
                    const ly = _curve(gp.axes[1] ?? 0);
                    if (lx !== 0 || ly !== 0) {
                        if (typeof isFollowCamMode === 'function' && isFollowCamMode()
                            && typeof setCameraMode === 'function') {
                            setCameraMode('tactical', { silent: true });
                            window._ewToast('🗺 TACTICAL CAMERA', 1100);
                        }
                        const yawRad = -((state.dioramaYawDeg ?? 0) * Math.PI / 180);
                        const cosY = Math.cos(yawRad), sinY = Math.sin(yawRad);
                        const bdx = lx * cosY + ly * sinY;
                        const bdy = -lx * sinY + ly * cosY;
                        const speed = 9 / Math.max(0.35, camera.zoom || 1);   // tiles/sec
                        camera.snap({
                            _force: true,
                            x: camera.x + bdx * speed * dt,
                            y: camera.y + bdy * speed * dt
                        });
                    }
                }
            }

            /* ══ THE WALK ON A PAD (2026-12-27) ══ the exploration takes the pad through the doors the phone's buttons already use
               (ThreeRenderer.hq.touch: the stick, the look, the two mouse buttons) and the keyboard's own key presses for the rest, so
               every rule behind a key stays in one place. Left stick walks (pushed to the rim, or L3, runs), right stick looks.
               A uses what is in front of you, and jumps when there is nothing; on a board / at a wheel / in the water A is SPACE and
               the USE button gets you off. Map.js _ewPadWalk says when the walk is the player's. */
            const walkHeld = {};              // action id → the key it holds down
            let walkRunOn = false, trickArmed = true, wheelOpen = false;
            function _walkBusy(st) { return !!(st.ride || st.swim || st.helm || st.climb); }
            function _walkHold(pressed, id, key) {
                if (_just(pressed, id)) { walkHeld[id] = key; _key(document.body, 'keydown', key); }
                else if (walkHeld[id] && !pressed[bindings[id]]) { const k = walkHeld[id]; delete walkHeld[id]; _key(document.body, 'keyup', k); }
            }
            function _walkRelease() {
                for (const id in walkHeld) { const k = walkHeld[id]; delete walkHeld[id]; _key(document.body, 'keyup', k); }
                walkRunOn = false; walkSt = null;
                try {
                    const H = ThreeRenderer.hq;
                    if (wheelOpen) { wheelOpen = false; H.gunWheelClose(false); }
                    H.touch.pad(0, 0, false); H.touch.stick('up');
                } catch (e) {}
            }
            function _walkFrame(gp, pressed, dt, now) {
                const H = ThreeRenderer.hq, T = H.touch, st = walkSt;
                /* the walk: the stick's own direction, any angle */
                const ax = gp.axes[0] ?? 0, ay = gp.axes[1] ?? 0, mag = Math.min(1, Math.hypot(ax, ay));
                if (_just(pressed, 'walkRun')) walkRunOn = !walkRunOn;
                if (mag <= opts.deadzone) { walkRunOn = walkRunOn && pressed[bindings.walkRun]; T.pad(0, 0, false); }
                else T.pad(ax, ay, walkRunOn || mag > 0.92);
                /* the look */
                const rx = _curve((opts.invertX ? -1 : 1) * (gp.axes[2] ?? 0)), ry = _curve((opts.invertY ? -1 : 1) * (gp.axes[3] ?? 0));
                const rm = Math.hypot(gp.axes[2] ?? 0, gp.axes[3] ?? 0);
                let look = rx || ry;
                /* in the air on the board a flick of the right stick is a trick (the held LT / its button makes it a spin) */
                if (st.ride && st.air) {
                    look = false;
                    if (rm < 0.35) trickArmed = true;
                    else if (rm > 0.7 && trickArmed) { trickArmed = false; _flick(T, gp.axes[2], gp.axes[3], pressed[bindings.walkAlt]); }
                } else trickArmed = rm < 0.35;
                if (look) T.look(rx * 2.7 * opts.sensitivity * dt / 0.0062, ry * 1.9 * opts.sensitivity * dt / 0.0045);
                /* A */
                if (_just(pressed, 'walkJump')) {
                    let t = null; if (!_walkBusy(st)) { try { t = H.target(); } catch (e) {} }
                    if (t && t.kind === 'door' && t.walkThrough) t = null;   // a door you walk through needs no button
                    if (t) { _tapKey('Enter'); rumble(0.15, 0.25, 40); }
                    else _walkHold(pressed, 'walkJump', ' ');
                } else _walkHold(pressed, 'walkJump', ' ');
                if (_just(pressed, 'walkUse')) _tapKey('Enter');
                _walkHold(pressed, 'walkDash', 'c');
                _walkHold(pressed, 'walkGun', 'f');
                if (_just(pressed, 'walkBoard')) _tapKey('b');
                if (_just(pressed, 'walkView')) _tapKey('v');
                if (_just(pressed, 'walkZoom')) T.zoomStep();
                if (_just(pressed, 'walkPrev')) T.cycle(-1);
                if (_just(pressed, 'walkNext')) T.cycle(1);
                /* the two triggers of the door gun; put away, the attack; on the board, a trick the way the left stick points */
                const a = _just(pressed, 'walkFire') || _just(pressed, 'walkAttack'), b = _just(pressed, 'walkAlt');
                if (st.ride && !st.drawn) { if (_just(pressed, 'walkAttack')) _flick(T, mag > 0.4 ? ax : 0, mag > 0.4 ? ay : -1, pressed[bindings.walkAlt]); }
                else if (a || b) { T.fire(a ? 'a' : 'b'); if (st.drawn) rumble(0.35, 0.5, 80); }
                /* the door wheel: held, the right stick picks, letting go takes it */
                if (_just(pressed, 'walkDoors') && st.drawn) { H.gunWheelOpen(); wheelOpen = true; }
                else if (wheelOpen && !pressed[bindings.walkDoors]) { wheelOpen = false; H.gunWheelClose(true); }
                /* last: these two take the walk away */
                if (_just(pressed, 'walkMap')) _tapKey('m');
                else if (_just(pressed, 'walkPause')) _tapKey('p');
            }
            function _flick(T, x, y, spin) {
                const m = Math.hypot(x, y) || 1;
                if (T.stick('down', spin ? 2 : 0)) { T.stick('move', 0, x / m * 90, y / m * 90); T.stick('up'); }
            }
            /* the battle's R / F / I on one button: whichever of them the moment has */
            function _spellExtraKey() {
                if (state.actionMode === 'spell' && state.selectedTool) {
                    const u = typeof getSelectedUnit === 'function' ? getSelectedUnit() : null;
                    const sp = u && (u.spells || []).concat(u._raceAbilities || []).find(s => s && s.name === state.selectedTool);
                    if (sp && sp.orientable) return 'r';
                }
                return state.actionMode && window._ewStackPick ? 'f' : 'i';
            }

            /* a direction from the D-pad / left stick with a key's repeat: the step at once, then again while held */
            let navHeld = '', navNext = 0, navSeen = 0;
            function _navDir(gp, now) {
                let d = _dirFromStick(gp.axes[0] ?? 0, gp.axes[1] ?? 0);
                if (_action(gp, 'menuUp')) d = 'up'; else if (_action(gp, 'menuDown')) d = 'down'; else if (_action(gp, 'menuLeft')) d = 'left'; else if (_action(gp, 'menuRight')) d = 'right';
                if (!d) { navHeld = ''; return null; }
                if (d !== navHeld) { navHeld = d; navNext = now + 360; navSeen = 0; }
                else { if (++navSeen < 5 || now < navNext) return null; navNext = now + 105; }   // five frames held as well: a slow frame must not turn one press into two steps
                return { x: d === 'left' ? -1 : d === 'right' ? 1 : 0, y: d === 'up' ? -1 : d === 'down' ? 1 : 0 };
            }
            /* B: whatever ESC closes. `start` = the START button, which closes a pause menu whole */
            function _back(start) {
                if (_pauseOpen() && typeof closePauseMenu === 'function') { closePauseMenu(); return; }
                const ae = document.activeElement;
                if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) ae.blur();   // ESC in a text box is the box's own
                if (typeof window._hqBackHasTarget === 'function' && window._hqBackHasTarget() && window._hqBack({ step: !start, open: false })) return;
                _tapKey('Escape');
            }
            /* from the picked command to the nearest thing on its left (the tools stand there), else the nearest thing at all */
            function _hudEnter() {
                const row = document.querySelector('.hrlg-blade.sel') || document.querySelector('.hrlg-blade'); if (!row) return;
                navEl = row; navAt = row.getBoundingClientRect();
                const list = _navList().filter(c => !c.el.closest('.hrlg-blade'));
                const c = _navPick(list.filter(q => q.el.closest('.hrlg-push')), navAt, -1, 0) || _navPick(list, navAt, -1, 0) || _navPick(list, navAt, 0, -1);
                if (!c) { navEl = null; navAt = null; return; }
                hudNav = true; navMoved = true; _navSet(c);
            }
            /* a picture that waits for a click: the studio card, the training tape, the walk-on, a loading screen that is ready, a big moment */
            function _skipEl() {
                if (window._doorTapeActive) return document.getElementById('doorTape');
                if (window._doorIdentActive) return document.getElementById('doorIdent');
                for (const c of ['ewi-overlay', 'ls-overlay', 'vs-splash-overlay', 'cs-overlay', 'cin-overlay']) { const el = _shown(c); if (el && !el.id && +getComputedStyle(el).opacity > 0.05) return el; }
                return null;
            }
            /* ── per-frame router ─────────────────────────────────────────── */
            function _frame(gp, dt, now) {
                const pressed = [];
                let anyPressed = false;
                for (let i = 0; i < gp.buttons.length; i++) {
                    pressed[i] = _btn(gp, i);
                    if (pressed[i]) anyPressed = true;
                }
                let anyAxis = false;
                for (let i = 0; i < Math.min(gp.axes.length, 4); i++) {
                    if (Math.abs(gp.axes[i]) > opts.deadzone) { anyAxis = true; break; }
                }
                if (anyPressed || anyAxis) { EWInput.setDevice('pad'); EWInput.hideMouse(true); }

                // rebind capture swallows EVERYTHING until a button lands
                if (rebind) {
                    if (now > rebind.until) { rebind = null; window._ewToast('REBIND TIMED OUT', 900); }
                    else {
                        const idx = _justPressedIdx(gp, pressed);
                        if (idx >= 0) {
                            const r = rebind; rebind = null;
                            setBinding(r.id, idx);
                            if (typeof playSfx === 'function') playSfx('uiConfirm');
                            window._ewToast('BOUND: ' + glyphForButton(idx).text, 1100);
                            rumble(0.4, 0.4, 90);
                            if (r.cb) try { r.cb(idx); } catch (e) {}
                            if (typeof window._ewControlsRerender === 'function') window._ewControlsRerender();
                        }
                    }
                    prevPressed = pressed;
                    return;
                }

                if (_just(pressed, 'confirm') || _just(pressed, 'cancel') || _just(pressed, 'pause')) {
                    const el = _pauseOpen() || _modalRoot() ? null : _skipEl();
                    if (el) {
                        if (window._doorTapeActive && !_just(pressed, 'confirm')) { if (typeof window.doorTapeSkip === 'function') window.doorTapeSkip(); }
                        else _mouse(el, 'click', window.innerWidth / 2, window.innerHeight / 2);
                        prevPressed = pressed; return;
                    }
                }
                /* THE REPLAY PLAYER (online.js): START / A pause it, B leaves, L / R change the speed */
                const rx = !_pauseOpen() && !_modalRoot() && document.getElementById('ewrExit');
                if (rx && rx.getClientRects().length) {
                    if (_just(pressed, 'cancel')) rx.click();
                    else if (_just(pressed, 'confirm') || _just(pressed, 'pause')) document.getElementById('ewrPause')?.click();
                    else if (_just(pressed, 'targetPrev')) _tapKey('ArrowLeft');
                    else if (_just(pressed, 'targetNext')) _tapKey('ArrowRight');
                    prevPressed = pressed; return;
                }
                const ctx = _context();
                if (ctx !== lastCtx) {
                    if (lastCtx === 'walk') _walkRelease();
                    if (sceneSkip) { sceneSkip = false; _key(document.body, 'keyup', 'Escape'); }
                    lastCtx = ctx;
                }
                if (ctx !== 'domnav' && (navEl || ptrOn)) _navOff();
                if (ctx === 'walk') { _walkFrame(gp, pressed, dt, now); prevPressed = pressed; return; }

                /* camera first — the sticks stay live in every battle context
                   except while the drum owns the left stick (menu nav). */
                if (ctx === 'menu' || ctx === 'aim' || ctx === 'free') _cameraFrame(gp, dt, ctx);

                const hook = window._hrlgPad;

                /* ── global battle buttons ── */
                if (ctx === 'menu' || ctx === 'aim' || ctx === 'free') {
                    if (_just(pressed, 'pause') && typeof togglePauseMenu === 'function') togglePauseMenu();
                    if (_just(pressed, 'cameraMode') && typeof cycleCameraMode === 'function') cycleCameraMode();
                    if (_just(pressed, 'overview') && typeof showFullMapOverview === 'function') showFullMapOverview();
                    if (_just(pressed, 'recenter') && typeof setCameraMode === 'function'
                        && typeof getCameraMode === 'function') setCameraMode(getCameraMode());
                    if (_just(pressed, 'endTurn')) window._ewRequestEndTurn();
                    // L/R cycle spell targets whenever the engine has a cycle list
                    const cyc = state.actionMode === 'spell' && state._spellCycleTargets?.length > 1 && typeof cycleSpellTarget === 'function';
                    /* THE FACE-OFF names L / R beside the action (its Q / E): they switch it, and ← → on the D-pad take the targets */
                    const acts = !!(hook && hook.acts);
                    if (cyc && acts && ctx === 'aim') {
                        if (_just(pressed, 'menuLeft')) cycleSpellTarget(-1);
                        if (_just(pressed, 'menuRight')) cycleSpellTarget(1);
                    }
                    if (cyc && !acts) {
                        if (_just(pressed, 'targetPrev')) cycleSpellTarget(-1);
                        if (_just(pressed, 'targetNext')) cycleSpellTarget(1);
                    } else if (hook && hook.blades > 0) {
                        /* THE FACE-OFF (hud.js): L / R switch the action, as Q / E do; elsewhere they step the list */
                        if (_just(pressed, 'targetPrev')) { if (!(hook.act && hook.act(-1))) hook.cycle(-1); }
                        if (_just(pressed, 'targetNext')) { if (!(hook.act && hook.act(1))) hook.cycle(1); }
                    }
                    if (_just(pressed, 'spellExtra')) _tapKey(_spellExtraKey());
                }

                if (ctx === 'menu') {
                    // drum navigation: D-pad or left stick, A fires, B backs out
                    const dir = _navDir(gp, now);   // one step a press, then a held key's repeat
                    if (dir && dir.y) { if (hook.step) hook.step(dir.y); else hook.cycle(dir.y); }
                    if (_just(pressed, 'confirm')) { hook.fire(); rumble(0.25, 0.35, 60); }
                    /* B at the bare command list has nothing to back out of: it must never end the turn (Y twice does) */
                    if (_just(pressed, 'cancel') && hook.backable !== false) hook.crown();
                    /* ← / →: the face-off's target, else THE TILE INFO PANEL's tabs (hud.js) */
                    if (dir && dir.x && !(hook.side && hook.side(dir.x))) {
                        if (dir.x < 0 && hook.view === 'root') _hudEnter();
                        else if (hook.tabs > 1 && typeof hook.tab === 'function') hook.tab(dir.x);
                    }
                } else if (ctx === 'aim') {
                    // board aiming: left stick / D-pad drive the SAME WASD +
                    // kb-cursor pipeline the keyboard uses; A = ENTER, B = back
                    const lx = _curve(gp.axes[0] ?? 0);
                    const ly = _curve(gp.axes[1] ?? 0);
                    let dirName = _dirFromStick(lx, ly);
                    if (!dirName) {
                        if (_action(gp, 'menuUp')) dirName = 'up';
                        else if (_action(gp, 'menuDown')) dirName = 'down';
                        else if (hook && hook.acts && state._spellCycleTargets?.length > 1 && state.actionMode === 'spell') dirName = null;
                        else if (_action(gp, 'menuLeft')) dirName = 'left';
                        else if (_action(gp, 'menuRight')) dirName = 'right';
                    }
                    _dirStep(dirName, now);
                    if (_just(pressed, 'confirm')) {
                        // With a target already picked (L/R cycling arms
                        // state.pendingTarget) and no live board cursor,
                        // A confirms it directly — the two-click contract.
                        const pt = state.pendingTarget;
                        const wasdLive = typeof window._isWasdActive === 'function' && window._isWasdActive();
                        if (!wasdLive && typeof state._kbCursorX !== 'number'
                            && pt && typeof clickTile === 'function') {
                            state._clickedUnitId = null;
                            clickTile(pt.x, pt.y, pt.z);
                        } else {
                            _sendKey('Enter');
                        }
                        rumble(0.25, 0.35, 60);
                    }
                    if (_just(pressed, 'cancel') && typeof handleBackAction === 'function') handleBackAction();
                } else if (ctx === 'free') {
                    if (_just(pressed, 'cancel') && typeof handleBackAction === 'function') handleBackAction();
                    if (_just(pressed, 'confirm')) {
                        // reselect / recentre on the acting unit when idle
                        const u = typeof getSelectedUnit === 'function' && getSelectedUnit();
                        if (u && typeof focusBoardCameraOnTiles === 'function') {
                            focusBoardCameraOnTiles([{ x: u.x, y: u.y }], { holdMs: 99999, persist: true, transitionMs: 300 });
                        }
                    }
                } else if (ctx === 'dialog') {
                    if (_just(pressed, 'confirm') && typeof handleUiDialogPrimary === 'function') handleUiDialogPrimary();
                    if (_just(pressed, 'cancel') && typeof handleUiDialogSecondary === 'function') handleUiDialogSecondary();
                } else if (ctx === 'title') {
                    if ((_just(pressed, 'confirm') || _just(pressed, 'pause'))
                        && typeof enterGameFromTitle === 'function') enterGameFromTitle();
                } else if (ctx === 'talk' || ctx === 'scene') {
                    /* THE DIALOGUE BOX + the cutscenes (map.js EWDlg, three-camera.js EWScene): their own keys. Answers up = ENTER takes the
                       marked one; a plain line = E, the key that turns it and the key that closes it */
                    const dir = _navDir(gp, now);
                    if (dir) _tapKey(dir.x > 0 || dir.y > 0 ? 'ArrowDown' : 'ArrowUp');
                    if (_just(pressed, 'confirm')) {
                        const root = ctx === 'talk' ? _dlgRoot() : null;
                        _tapKey(ctx === 'scene' || (root && root.classList.contains('has-opts')) ? 'Enter' : 'e');
                    }
                    if (ctx === 'scene') {
                        const hold = _action(gp, 'cancel') || _action(gp, 'pause');
                        if (hold !== sceneSkip) { sceneSkip = hold; _key(document.body, hold ? 'keydown' : 'keyup', 'Escape'); }
                    } else if (_just(pressed, 'cancel')) _back();
                } else if (ctx === 'cine') {
                    if (_just(pressed, 'cancel')) _tapKey('Escape');
                } else if (ctx === 'domnav') {
                    const rx = _curve(gp.axes[2] ?? 0), ry = _curve(gp.axes[3] ?? 0);
                    if ((rx || ry) && !oskFor && !hudNav) _ptrMove(rx, ry, dt);
                    const dir = _navDir(gp, now);
                    if (dir && !(dir.x && _navAdjust(dir.x))) _navStep(dir.x, dir.y);
                    else if (!ptrOn && EWInput.lead === 'pad') _navKeep(now);
                    if (ptrOn) {
                        if (_just(pressed, 'confirm')) _ptrPress(true);
                        else if (ptrDown && !pressed[bindings.confirm]) _ptrPress(false);
                    } else if (_just(pressed, 'confirm')) _navFire();
                    const sc = _btnVal(gp, bindings.zoomIn) - _btnVal(gp, bindings.zoomOut);
                    if (Math.abs(sc) > 0.08) _navScroll(sc, dt);
                    if (oskFor) {
                        if (_just(pressed, 'cameraMode')) _oskKey('del');
                        else if (_just(pressed, 'endTurn')) _oskKey('space');
                        else if (_just(pressed, 'pause')) _oskClose(true);
                        else if (_just(pressed, 'cancel')) _oskClose(false);
                        _navDraw(); prevPressed = pressed; return;
                    }
                    if (hudNav) {
                        if (_just(pressed, 'cancel') || _just(pressed, 'confirm') || (navEl && navEl.closest && navEl.closest('.hrlg-blade'))) { hudNav = false; _navOff(); }
                        else { if (_just(pressed, 'endTurn')) window._ewRequestEndTurn(); _navDraw(); }
                        prevPressed = pressed; return;
                    }
                    if (_just(pressed, 'targetPrev')) _navTab(-1);
                    if (_just(pressed, 'targetNext')) _navTab(1);
                    if (_just(pressed, 'cancel')) _back();
                    else if (_just(pressed, 'pause')) _back(true);
                    _navDraw();
                }

                prevPressed = pressed;
            }

            function _loop(t) {
                requestAnimationFrame(_loop);
                const now = performance.now();
                // no pad yet → cheap re-check a couple times a second
                if (padIndex == null && !everConnected && now - idleCheckT < 500) return;
                idleCheckT = now;
                const gp = getPad();
                if (!gp && EWInput.plugged) _unplugged();
                if (!gp) { if (lastCtx) { if (lastCtx === 'walk') _walkRelease(); _navOff(); lastCtx = ''; } prevPressed = []; if (stickPanning) { stickPanning = false; state._userPanning = false; } return; }
                everConnected = true;
                if (!EWInput.plugged) { EWInput.plugged = true; EWInput.setDevice('pad'); EWInput.hideMouse(true); }
                const dt = lastLoopT ? Math.min((now - lastLoopT) / 1000, 0.05) : 0.016;
                lastLoopT = now;
                try { _frame(gp, dt, now); } catch (e) { /* never wedge input on a UI error */ if (!warned) { warned = true; console.warn('[PAD]', e); } }
            }

            function _unplugged() { EWInput.plugged = false; EWInput.setDevice('kbm'); EWInput.hideMouse(false); if (oskFor) _oskClose(false); }
            window.addEventListener('gamepadconnected', (e) => {
                const gp = e.gamepad;
                padIndex = gp.index;
                padId = gp.id;
                vendor = _detectVendor(gp.id);
                _loadBindings();
                everConnected = true;
                EWInput.plugged = true; EWInput.setDevice('pad'); EWInput.hideMouse(true);
                const shortId = String(gp.id).replace(/\s*\(.*$/, '').slice(0, 40);
                window._ewToast('🎮 ' + (shortId || 'CONTROLLER') + ' CONNECTED', 2200);
                if (gp.mapping !== 'standard') {
                    setTimeout(() => window._ewToast('NON-STANDARD PAD MAPPING — REBIND IN CONTROLS IF BUTTONS FEEL WRONG', 3200), 2400);
                }
                if (typeof window._ewControlsRerender === 'function') window._ewControlsRerender();
            });
            window.addEventListener('gamepaddisconnected', (e) => {
                if (padIndex === e.gamepad.index) padIndex = null;
                window._ewToast('🎮 CONTROLLER DISCONNECTED', 1800);
                if (!getPad()) _unplugged();
                if (typeof window._ewControlsRerender === 'function') window._ewControlsRerender();
            });

            _loadBindings();
            requestAnimationFrame(_loop);

            return {
                ACTIONS: PAD_ACTIONS,
                isConnected() { return !!getPad(); },
                getPadId() { getPad(); return padId; },
                getVendor() { getPad(); return vendor; },
                getMapping() { const p = getPad(); return p ? p.mapping : ''; },
                getBinding(id) { if (!bindings) _loadBindings(); return bindings[id]; },
                debugContext() { return _context(); },
                setBinding, resetBindings, beginRebind, cancelRebind,
                isRebinding() { return !!rebind; },
                glyphForAction, glyphForButton, icon,
                /* the button that uses what is in front: on foot the one that also jumps, on a ride / in the water its own */
                /* the battle's key + mouse words, said for the pad while the pad is the device in use (battle.js _promptBarHtml, hud.js the mode line) */
                words(t, plain) {   // `plain` = letters, for a line that is text and not HTML
                    if (!t || EWInput.device !== 'pad') return t;
                    const g = id => plain ? glyphForAction(id).text : icon(id);
                    return _say(String(t).replace(/\bpress CONFIRM\b/g, 'press ' + g('confirm')).replace(/\bclick the target to\b/g, g('confirm') + ' to').replace(/\bright-click to\b/g, g('cancel') + ' to')
                        .replace(/\bENTER\b/g, g('confirm')), plain);
                },
                say(t, plain) { return t && EWInput.device === 'pad' ? _say(String(t), plain) : t; },
                followsLast() { return opts.prompts === 'last'; },
                useIcon() { const st = walkSt; return icon(st && _walkBusy(st) ? 'walkUse' : 'walkJump'); },
                getOpts() { return { ...opts }; },
                setOpt(k, v) {
                    if (!(k in opts)) return;
                    opts[k] = v;
                    _saveOpts();
                    if (k === 'icons') _lookChanged();
                    if (k === 'prompts') EWInput.setDevice(EWInput.lead);
                },
                rumble,
            };
        })();
        window.EWPad = EWPad;
