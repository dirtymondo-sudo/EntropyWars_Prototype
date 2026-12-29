const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const d1 = require('./d1');

const app = express();
app.disable('x-powered-by');
// Render (and any reverse proxy) fronts this server — trust one hop of
// X-Forwarded-For so req.ip is the real client IP for HTTP rate limiting.
app.set('trust proxy', 1);
const server = http.createServer(app);
// EW_ALLOWED_ORIGINS: optional comma-separated origin allowlist for the
// socket layer (e.g. "https://entropywars.net,http://localhost:3000").
// Unset = '*' (current behavior). Set it in production so arbitrary sites
// can't open sockets against the matchmaker from their visitors' browsers.
const ALLOWED_ORIGINS = (process.env.EW_ALLOWED_ORIGINS || '')
    .split(',').map(s => s.trim()).filter(Boolean);
// pingTimeout 60 s (socket.io's default is 20 s): building a match's board on a weak PC holds the page's main thread for
// tens of seconds, the page can't answer the heartbeat, and the default dropped a seat on the loading screen (online
// playtest 2026-10-23). A closed tab or a dead network still drops at once; only a silent link waits longer.
const io = new Server(server, {
    cors: { origin: ALLOWED_ORIGINS.length ? ALLOWED_ORIGINS : '*' },
    transports: ['websocket', 'polling'],
    pingTimeout: 60000
});
console.log(ALLOWED_ORIGINS.length
    ? '[BOOT] socket origin allowlist: ' + ALLOWED_ORIGINS.join(', ')
    : '[BOOT] EW_ALLOWED_ORIGINS unset — sockets accept any origin (set it in production)');

// gzip everything Express serves (index.html alone drops ~110KB → ~25KB).
// Optional so a stale node_modules can't crash the server.
try { app.use(require('compression')()); } catch (e) { console.warn('[BOOT] compression middleware unavailable:', e.message); }

// 512kb: a fully-completed profile.progress blob (96 champs × 3 ladders of
// unlock keys) runs ~120KB — Express's 100kb default would 413 the progress
// sync. Everything else stays tiny; flood protection is the rate limiters'.
// THE RELATIONSHIP WEB saves whole boards (a big board passes 512 kB): its own body limit, parsed first.
app.use('/api/story-web', express.json({ limit: '8mb' }));
app.use(express.json({ limit: '512kb' }));

// ── HTTP RATE LIMITING ─────────────────────────────────────────────────
// Same token-bucket idea as the socket-event limiter below, keyed per
// client IP per route group. The D1-writing endpoints get tight buckets;
// read-only endpoints just need flood protection. In-memory on purpose —
// single-process server, and a restart forgiving everyone is fine.
const _httpBuckets = new Map(); // "<group>|<ip>" -> { tokens, last }
function httpRateLimit(group, perMinute, burst) {
    return (req, res, next) => {
        const key = group + '|' + (req.ip || req.socket.remoteAddress || 'unknown');
        const now = Date.now();
        let b = _httpBuckets.get(key);
        if (!b) { b = { tokens: burst, last: now }; _httpBuckets.set(key, b); }
        b.tokens = Math.min(burst, b.tokens + ((now - b.last) / 60000) * perMinute);
        b.last = now;
        if (b.tokens < 1) {
            res.set('Retry-After', '60');
            return res.status(429).json({ error: 'Too many requests — slow down.' });
        }
        b.tokens -= 1;
        next();
    };
}
setInterval(() => {
    const cutoff = Date.now() - 10 * 60 * 1000;
    for (const [k, b] of _httpBuckets) if (b.last < cutoff) _httpBuckets.delete(k);
}, 10 * 60 * 1000);
const limitAuth = httpRateLimit('auth', 15, 10);        // register/login
const limitEcon = httpRateLimit('econ', 30, 20);        // wallet reads + writes
const limitRead = httpRateLimit('read', 120, 60);       // profiles/leaderboard/maps browse
const limitMapWrite = httpRateLimit('map-write', 10, 10); // map submit/rate/delete
const limitProgress = httpRateLimit('progress', 20, 12);  // achievement progress sync

// Same-origin fallback when R2's CORS policy blocks the creator GLBs.
// Only these two public repository assets are addressable, never arbitrary paths.
// CHARACTER CREATOR same-origin fallback (sprites.js getCharacterModelFallback):
// when the CDN copy of a creator asset fails (CORS / edge hiccup) the renderer
// retries the SAME file from the repo. Strict allowlists — a request outside
// them is a 404, never a path lookup. Bodies are the character-rig.js output
// (the rigged 30k-tri bases; keep both in Render's repository), hair styles the
// per-style split GLBs, fabrics the 1024² tileables.
const CC_DIR = path.join(__dirname, 'charactercreation');
function sendCreatorFile(res, file, type) {
    res.type(type);
    res.sendFile(file, { maxAge: '1h' }, err => {
        if (err && !res.headersSent) res.sendStatus(err.statusCode === 404 ? 404 : 500);
    });
}
app.get('/api/character-model/:gender', limitRead, (req, res) => {
    const gender = req.params.gender;
    if (gender !== 'male' && gender !== 'female') return res.sendStatus(404);
    sendCreatorFile(res, path.join(CC_DIR, 'Meshy_AI_human_body_base_mesh_' + gender + '_rigged.glb'), 'model/gltf-binary');
});
app.get('/api/character-model/hair/:id', limitRead, (req, res) => {
    const id = req.params.id;
    if (!/^hair\d{3}$/.test(id)) return res.sendStatus(404);
    sendCreatorFile(res, path.join(CC_DIR, 'hair', id + '.glb'), 'model/gltf-binary');
});
app.get('/api/character-model/fabric/:key', limitRead, (req, res) => {
    const key = req.params.key;
    if (!/^[a-z]+(-[a-z]+)?$/.test(key)) return res.sendStatus(404);
    sendCreatorFile(res, path.join(CC_DIR, 'clothingtextures', key + '_basecolor.png'), 'image/png');
});

// Serve ONLY the entry page. Every script/style/asset the game uses loads
// from the CDN, so blanket express.static(__dirname) exposed things that must
// never be public: server.js itself (guard/anti-cheat logic), the internal
// docs, the .git directory, and ./replays/ (per-match logs). Opt back into
// full-directory serving for local tinkering with EW_DEV_STATIC=1.
// THE FRESH CHECK (2026-11-15): off Render, a checkout that is behind main serves a red STALE CHECKOUT page in
// place of the game, and a fresh one gets the [EW BUILD] stamp + code check (fresh-check.js). No-op on Render.
try { app.use(require('./fresh-check.js').middleware()); } catch (e) { console.warn('[fresh-check] off:', e && e.message); }
if (process.env.EW_DEV_STATIC === '1') {
    app.use(express.static(path.join(__dirname), {
        extensions: ['html'],
        index: 'index.html'
    }));
} else {
    const INDEX_HTML = path.join(__dirname, 'index.html');
    app.get(['/', '/index.html'], (req, res) => {
        // Must stay revalidated so a ?v= cache-bust token bump is seen
        // immediately — the CDN assets are immutable, the entry page is not.
        res.set('Cache-Control', 'no-cache');
        res.sendFile(INDEX_HTML);
    });
}

// ── THE RELATIONSHIP WEB (2026-11-18) ── the story-planning web (docs/plans/story-web/) served from the game
// (Settings > Developer > Relationship Web), its boards saved in D1 table story_web_docs (migration 005) so every
// computer that opens it sees the same boards. No account; the page merges by each board's own time stamp.
const STORY_WEB_HTML = path.join(__dirname, 'docs', 'plans', 'story-web', 'relationship-web.html');
const STORY_WEB_PATH = /^(web\/index|boards\/[A-Za-z0-9_-]{1,64}|story\/plan|story\/cast)$/;   // story/plan = THE STORY PLANNER (2026-11-22), story/cast = THE CHARACTER SHEETS (2026-11-25)
const limitStoryWeb = httpRateLimit('story-web', 90, 30);
// The file is an artifact page (no <html>/<head>; claude.ai wraps it), so it gets the same skeleton here.
/* THE ROSTER STAYS FRESH (2026-11-19): races added to the game after the page was built join its roster here (story-web/build/fresh.js,
   read from data.js + sprites.js), so a new unit shows up after a deploy with no rebuild. Done once per file change; on any error the page
   is served as built. */
let storyWebCache = null;
function storyWebPage() {
    const files = [STORY_WEB_HTML, path.join(__dirname, 'data.js'), path.join(__dirname, 'sprites.js')], key = files.map(f => { try { return fs.statSync(f).mtimeMs; } catch { return 0; } }).join('|');
    if (storyWebCache && storyWebCache.key === key) return storyWebCache.page;
    let page = fs.readFileSync(STORY_WEB_HTML, 'utf8');
    try {
        const m = /<script>const EW_DATA = ([\s\S]*?);<\/script>/.exec(page);
        if (m) { const D = JSON.parse(m[1]), added = require('./docs/plans/story-web/build/fresh.js')(D);
            if (added.length) { const js = JSON.stringify(D).replace(/</g, '\\u003c'); page = page.slice(0, m.index) + '<script>const EW_DATA = ' + js + ';</script>' + page.slice(m.index + m[0].length); console.log('[story-web] new from the game:', added.join(', ')); } }
    } catch (e) { console.warn('[story-web] fresh roster skipped:', e.message); }
    storyWebCache = { key, page }; return page;
}
app.get('/dev/relationship-web', (req, res) => {
    let page;
    try { page = storyWebPage(); } catch { return res.sendStatus(404); }
    res.set('Cache-Control', 'no-cache');
    res.type('html').send('<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
        + '<style>:root{color-scheme:light}body{margin:0;font:14px system-ui}img{max-width:100%}[hidden]{display:none!important}</style></head><body>'
        + page + '</body></html>');
});
/* THE WEB'S PASSWORD (2026-11-18, anti-cheat plan E): the boards had no login, so anyone who found the address could
   read or wipe them. The first time the page opens it asks mondo to PICK a password (stored hashed, server_settings
   'story_web_key'); every computer types it once (the page keeps it). Reads and writes need it (x-web-key). */
async function storyWebKeyHash() {
    const r = await d1.getOne("SELECT v FROM server_settings WHERE k = 'story_web_key'");
    return r ? r.v : null;
}
async function storyWebAuthed(req, res) {
    const want = await storyWebKeyHash();
    if (!want) { res.status(401).json({ error: 'Pick a password.', setup: true }); return false; }
    const got = String(req.headers['x-web-key'] || '');
    if (!got || hashToken('web:' + got) !== want) { res.status(401).json({ error: 'Wrong password.', setup: false }); return false; }
    return true;
}
app.post('/api/story-web/key', httpRateLimit('story-web-key', 6, 6), async (req, res) => {
    if (!d1.isConfigured()) return res.status(503).json({ error: 'Database not configured.' });
    try {
        await ensureMigrations();
        const key = req.body && req.body.key;
        if (typeof key !== 'string' || key.length < 6 || key.length > 200) return res.status(400).json({ error: 'Use 6 or more characters.' });
        if (await storyWebKeyHash()) return res.status(409).json({ error: 'A password is already set.' });
        await d1.execute("INSERT OR IGNORE INTO server_settings (k, v) VALUES ('story_web_key', ?1)", [hashToken('web:' + key)]);
        console.log('[WEB] the Relationship Web password was set');
        res.json({ ok: true });
    } catch (err) {
        console.error('[WEB] key error:', err.message);
        res.status(500).json({ error: 'Failed to set the password.' });
    }
});
app.get('/api/story-web', limitStoryWeb, async (req, res) => {
    if (!d1.isConfigured()) return res.status(503).json({ error: 'Database not configured.' });
    try {
        await ensureMigrations();
        if (!await storyWebAuthed(req, res)) return;
        const rows = await d1.getAll('SELECT path, data FROM story_web_docs');
        const docs = {};
        (rows || []).forEach(r => { try { docs[r.path] = JSON.parse(r.data); } catch {} });
        res.set('Cache-Control', 'no-store');
        res.json({ docs });
    } catch (err) {
        console.error('[WEB] load error:', err.message);
        res.status(500).json({ error: 'Failed to load the web.' });
    }
});
app.post('/api/story-web/doc', limitStoryWeb, async (req, res) => {
    if (!d1.isConfigured()) return res.status(503).json({ error: 'Database not configured.' });
    try {
        await ensureMigrations();
        if (!await storyWebAuthed(req, res)) return;
        const { path: p, data } = req.body || {};
        if (typeof p !== 'string' || !STORY_WEB_PATH.test(p)) return res.status(400).json({ error: 'Bad path.' });
        if (data === null) {
            await d1.execute('DELETE FROM story_web_docs WHERE path = ?1', [p]);
            return res.json({ ok: true });
        }
        if (!data || typeof data !== 'object' || Array.isArray(data)) return res.status(400).json({ error: 'Bad document.' });
        const raw = JSON.stringify(data);
        if (raw.length > 1900000) return res.status(400).json({ error: 'Board too large.' }); // D1 caps a value at 2 MB
        const n = await d1.getOne('SELECT COUNT(*) AS n FROM story_web_docs');
        if (n && n.n >= 300) {
            const has = await d1.getOne('SELECT path FROM story_web_docs WHERE path = ?1', [p]);
            if (!has) return res.status(400).json({ error: 'Too many boards.' });
        }
        await d1.execute(
            "INSERT INTO story_web_docs (path, data, updated_at) VALUES (?1, ?2, datetime('now')) "
            + 'ON CONFLICT(path) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
            [p, raw]
        );
        res.json({ ok: true });
    } catch (err) {
        console.error('[WEB] save error:', err.message);
        res.status(500).json({ error: 'Failed to save the web.' });
    }
});

function uuid() { return crypto.randomUUID(); }

// ── ACCOUNT ECONOMY (PvP) — server-authoritative wallet + unlock system ──
// data.js is browser-only (assigns to `window`), so the server keeps its own
// copy of the economy constants + race list. Keep these in sync with data.js.
const ACCT_UNIT_PRICE     = 5000;
const ACCT_STARTING_GOLD  = 0;
const ACCT_FREE_TOKENS    = 1;
const ACCT_MATCH_GOLD_CAP = 5000;
const ACCT_PVP_MODES = new Set(['arena', 'tdm', 'clash']);
// THE ROSTER LOCK (2026-09-20): the starters — the DOOR Agent (the officer), the catgirl, bigfoot and the Sedan
// (the user's free hires). Everything else is bought (Hazard Pay / the free ticket). HOMOSAPIEN OUT (2026-10-23): the
// Homosapien recruit left the game (out of this list and AVAILABLE_RACES).
// Mirror of data.js ACCT_STARTER_UNITS (npm run test:parity). NOTE: this list is
// UNIONED into an existing account on login and never removed — an account that
// already holds the old all-3D roster keeps it until its unlockedUnits row is reset.
const ACCT_STARTER_UNITS = [
    'door agent',
    'catgirl',
    'bigfoot',
    'honda civic',
];
const AVAILABLE_RACES = new Set(['cherub', 'seraph', 'pirate', 'knight', 'shaman', 'mad scientist', 'cowboy', 'men in black', 'telepath', 'marksman', 'priest', 'wizard', 'fortune teller', 'giant', 'fairy', 'martian', 'nordic', 'grey', 'bigfoot', 'shadow entity', 'reptilian', 'ai', 'robot', 'android', 'angel', 'seraphim', 'orb of light', 'demon', 'succubus', 'skeleton', 'mech', 'ghost', 'zombie', 'annunaki', 'skinwalker', 'werewolf', 'gargoyle', 'djinn', 'anubis', 'catgirl', 'mantid', 'antperson', 'mothman', 'siren', 'scarecrow', 'glitch', 'machine elves', 'cyclops', 'cyborg', 'demon prince', 'demon princess', 'dreameater', 'fallen angel', 'goatman', 'halfdemon', 'mermaid', 'nephilim', 'vampire', 'voidweaver', 'cosmic wraith', 'superhero', 'general', 'droid', 'antihero', 'conspiracy theorist', 'overlord', 'chosen one', 'politician', 'atlantean', 'dinosaur', 'dragon', 'ghoul', 'gnome', 'kaiju', 'kraken', 'loch ness monster', 'yeti', 'barbarella', 'black goo', 'golem', 'honda civic', 'ice queen', 'juggernaut', 'ki fighter', 'king arthur', 'king kong', 'minotaur', 'necromancer', 'occulus', 'quarterback', 'robinhood', 'santa clause', 'super sentai', 'swordfighter', 'symbiote', 'valkraye', 'watcher', 'gangster', 'door agent', 'police officer', 'jellyfish', 'cult leader', 'popstar', 'starfish', 'ringmaster', 'bee queen', 'professor', 'deep sea fish', 'clown', 'bunny girl', 'sharkman', 'crystal guardian', 'jack o lantern', 'sidekick', 'mushroom girl', 'tree person', 'sheriff', 'astronaut', 'krampus', 'rabbit', 'luchador', 'firefighter', 'goblin', 'hippie', 'time cop', 'mummy', 'swamp monster', 'undead', 'chef', 'eagleman', 'flesheater', 'mime', 'bligblog', 'unicorn', 'spy', 'chess piece', 'banker', 'sewer gator', 'skater', 'tech ceo', 'magician', 'mole man', 'quetzalcoatl', 'lifeguard', 'delivery boy', 'librarian', 'televangelist', 'influencer', 'referee', 'florida man', 'boltzmann brain', 'wendigo', 'karate frog', 'samurai slug', 'cicada brood', 'haunted doll', 'ninja', 'pope', 'cursed tv', 'virus', 'streamer', 'vtuber', 'pharaoh', 'deep sea diver', 'gambler', 'hacker', 'monk', 'shogun', 'cameraman', 'mechanic', 'janitor', 'trucker', 'gladiator', 'farmer', 'jellyfish ufo', 'bear', 'rat', 'butterfly girl', 'plastic surgeon', 'monarch', 'abomination', 'hollow', 'weatherman', 'cheerleader', 'point guard', 'centaur', 'music producer', 'princess', 'demiurge', 'monster truck', 'nutcracker', 'leopard girl', 'draconian', 'flower girl', 'harpy', 'moth queen', 'leprechaun', 'medic', 'origami girl', 'snowman', 'janus', 'actor', 'octopus girl', 'saturn', 'interface', 'sophia', 'archon', 'ouroboros', 'venus', 'emperor', 'artist', 'tarotdactyl', 'witch', 'sorcerer', 'hydra', 'barbarian', 'amazon', 'rider', 'mammoth', 'beast tamer', 'tangram', 'hourglass girl', 'glass saint', 'topiary', 'neon sign girl', 'claymation']);

// data.js is the canonical source for the economy. The literals above are the
// hand-synced FALLBACK — keep them as plain `const NAME = <literal>`, because
// check-data-parity.js extracts them from this file's source text. At boot we
// load data.js headlessly (load-data.js vm sandbox) and copy the REAL values
// into ECON; runtime code reads ECON.* only, so a drifted literal shows up as
// a parity-test failure instead of live server behavior.
const ECON = {
    ACCT_UNIT_PRICE, ACCT_STARTING_GOLD, ACCT_FREE_TOKENS, ACCT_MATCH_GOLD_CAP,
    ACCT_PVP_MODES, ACCT_STARTER_UNITS, AVAILABLE_RACES,
};
let _dataJs = null; // the loaded data.js sandbox (null if the load failed)
(function deriveEconomyFromDataJs() {
    let data;
    try {
        data = require('./load-data').loadGameData();
    } catch (e) {
        console.error('[ECON] FAILED to load data.js — running on hand-synced fallback literals:', e.message);
        return;
    }
    _dataJs = data;
    const bad = [];
    const asList = v => (v instanceof Set) ? [...v] : (Array.isArray(v) ? v : null);
    for (const k of ['ACCT_UNIT_PRICE', 'ACCT_STARTING_GOLD', 'ACCT_FREE_TOKENS', 'ACCT_MATCH_GOLD_CAP']) {
        if (typeof data[k] === 'number' && Number.isFinite(data[k])) ECON[k] = data[k];
        else bad.push(k);
    }
    for (const k of ['ACCT_PVP_MODES', 'AVAILABLE_RACES']) {
        const list = asList(data[k]);
        if (list && list.length) ECON[k] = new Set(list); // server code calls .has()
        else bad.push(k);
    }
    {
        const list = asList(data.ACCT_STARTER_UNITS);
        if (list && list.length) ECON.ACCT_STARTER_UNITS = list.slice();
        else bad.push('ACCT_STARTER_UNITS');
    }
    if (bad.length) console.error('[ECON] data.js loaded but missing/invalid: ' + bad.join(', ') + ' — fallback literals kept for those');
    console.log(`[ECON] economy derived from data.js (${ECON.ACCT_STARTER_UNITS.length} starters, ${ECON.AVAILABLE_RACES.size} races, unit price ${ECON.ACCT_UNIT_PRICE})`);
})();

// ── ACHIEVEMENT PROGRESS SYNC — shared logic from data.js ──────────────
// The merge (G-counter join, sanitizing) and the §4.7 reward computation
// live in data.js so client, server and tests share ONE implementation
// (ACHIEVEMENTS_PLAN.md §7, Phase 5). No hand-synced fallback here: if
// data.js failed to load the sync endpoints answer 503 — a server that
// can't evaluate the merge must not overwrite stored progress.
const ACH = {
    merge: (_dataJs && typeof _dataJs.mergeProgressBlobs === 'function') ? _dataJs.mergeProgressBlobs : null,
    computeRewards: (_dataJs && typeof _dataJs.achComputeSyncRewards === 'function') ? _dataJs.achComputeSyncRewards : null,
    /* THE LEDGER (PHASE9_QUALITY_PLAN §4 B2, 2026-09-16): the building's Hazard Pay — each `pay:` claim
       newly merged into the blob's hq.finds.taken pays its row once (data.js hqFindsSyncPay; the taken
       map is the ledger, so a retry pays 0). Unlike the achievement tiers it pays on the FIRST sync too:
       a local credit never reaches the server, so nothing was ever paid before. */
    findsPay: (_dataJs && typeof _dataJs.hqFindsSyncPay === 'function') ? _dataJs.hqFindsSyncPay : null,
    /* THE ONE-WAY DOOR (CAPTURE_PLAN.md Phase 4, 2026-09-25): a capture's bounty is filed on the blob's hq.bounties
       ledger (per day, per door tier); the growth the merge adds is paid once, beside the finds (data.js
       hqCaptureBountySyncPay). And a race the blob's hq.captured ledger names is OWNED — the economy reads union it
       into unlocked_units (data.js hqCapturedUnlockUnion; the user: a captured race needs no shop). */
    bountyPay: (_dataJs && typeof _dataJs.hqCaptureBountySyncPay === 'function') ? _dataJs.hqCaptureBountySyncPay : null,
    capturedUnion: (_dataJs && typeof _dataJs.hqCapturedUnlockUnion === 'function') ? _dataJs.hqCapturedUnlockUnion : null,
};
if (!ACH.merge) console.error('[ACH] mergeProgressBlobs unavailable — /api/progress/sync disabled');

// ── D1 SCHEMA MIGRATIONS ───────────────────────────────────────────────
// Versioned SQL files under ./migrations, applied in filename order and
// recorded in a schema_migrations table. "duplicate column" / "already
// exists" errors are tolerated so the runner converges on the live database
// (built by hand + the old ad-hoc economy ALTERs before this existed).
// Schema changes go in a NEW NNN_*.sql file — never ad-hoc ALTERs in code.
const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

function splitSqlStatements(sql) {
    return sql
        .split('\n').filter(l => !l.trim().startsWith('--')).join('\n')
        .split(';')
        .map(s => s.trim())
        .filter(Boolean);
}

async function runMigrations() {
    await d1.execute("CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT (datetime('now')))");
    const applied = new Set((await d1.getAll('SELECT id FROM schema_migrations')).map(r => r.id));
    let files = [];
    try { files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith('.sql')).sort(); }
    catch (e) { console.warn('[DB] migrations directory missing:', e.message); return; }
    for (const file of files) {
        if (applied.has(file)) continue;
        const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
        for (const stmt of splitSqlStatements(sql)) {
            try { await d1.execute(stmt); }
            catch (e) {
                const msg = (e.message || '').toLowerCase();
                if (msg.includes('duplicate column') || msg.includes('already exists')) continue;
                throw new Error(`migration ${file}: ${e.message}`);
            }
        }
        await d1.execute('INSERT INTO schema_migrations (id) VALUES (?1)', [file]);
        console.log('[DB] applied migration:', file);
    }
}

// Single-flight wrapper: endpoints hitting the DB concurrently on a cold
// boot must not race the runner (a double INSERT into schema_migrations
// would throw). A failed run clears itself so the next request retries.
let _migrationsPromise = null;
function ensureMigrations() {
    if (!d1.isConfigured()) return Promise.resolve();
    if (!_migrationsPromise) {
        _migrationsPromise = runMigrations().catch(err => {
            _migrationsPromise = null;
            throw err;
        });
    }
    return _migrationsPromise;
}

// ── ACCOUNT TOKENS — hashed at rest ────────────────────────────────────
// Only SHA-256(token) is stored and queried (players.token_hash); the
// plaintext column keeps a '#'-prefixed tombstone purely to satisfy its
// UNIQUE constraint. A D1 leak therefore no longer leaks login credentials.
// Legacy plaintext rows still match via the fallback lookup and are
// upgraded in place; backfillTokenHashes() sweeps the rest at boot.
function hashToken(token) {
    return crypto.createHash('sha256').update(String(token)).digest('hex');
}

// The single lookup path for every token-authenticated endpoint.
// `cols` MUST include `id` — the legacy-row upgrade needs it.
async function findPlayerByToken(token, cols) {
    if (!token) return null;
    await ensureMigrations().catch(() => {}); // token_hash column must exist
    const h = hashToken(token);
    let player = await d1.getOne(`SELECT ${cols} FROM players WHERE token_hash = ?1`, [h]);
    if (player) return player;
    // Legacy plaintext row → upgrade: store the hash, tombstone the plaintext.
    player = await d1.getOne(`SELECT ${cols} FROM players WHERE token = ?1`, [token]);
    if (player) {
        try {
            await d1.execute('UPDATE players SET token_hash = ?1, token = ?2 WHERE id = ?3', [h, '#' + h, player.id]);
        } catch (e) { console.warn('[AUTH] token-hash upgrade failed:', e.message); }
    }
    return player;
}

async function backfillTokenHashes() {
    if (!d1.isConfigured()) return;
    let total = 0;
    for (let batch = 0; batch < 50; batch++) {
        const rows = await d1.getAll(
            "SELECT id, token FROM players WHERE (token_hash IS NULL OR token_hash = '') AND token IS NOT NULL AND token != '' AND token NOT LIKE '#%' LIMIT 100"
        );
        if (rows.length === 0) break;
        for (const r of rows) {
            const h = hashToken(r.token);
            await d1.execute('UPDATE players SET token_hash = ?1, token = ?2 WHERE id = ?3', [h, '#' + h, r.id]);
            total++;
        }
        if (rows.length < 100) break;
    }
    if (total) console.log(`[AUTH] hashed ${total} legacy plaintext token(s)`);
}

function parseUnlocked(raw) {
    try { const a = JSON.parse(raw || '[]'); return Array.isArray(a) ? a : []; }
    catch { return []; }
}

// Returns normalized economy for a player row, backfilling starters + token for
// existing accounts that predate the economy (empty unlocked_units).
async function getOrBackfillEconomy(player, progress) {
    let unlocked = parseUnlocked(player.unlocked_units);
    let freeTokens = player.free_tokens || 0;
    const gold = player.gold || 0;
    if (unlocked.length === 0) {
        unlocked = ECON.ACCT_STARTER_UNITS.slice();
        freeTokens = ECON.ACCT_FREE_TOKENS;
        await d1.execute(
            "UPDATE players SET unlocked_units = ?1, free_tokens = ?2 WHERE id = ?3 AND (unlocked_units IS NULL OR unlocked_units = '' OR unlocked_units = '[]')",
            [JSON.stringify(unlocked), freeTokens, player.id]
        );
        console.log(`[ECON] backfilled starters for ${player.id}`);
    } else {
        // Starters are a floor, not just a new-account seed: when the starter
        // list grows, existing accounts pick up the new defaults on next read.
        const missing = ECON.ACCT_STARTER_UNITS.filter(r => !unlocked.includes(r));
        // THE SPY SPLIT (2026-10-27): the Spy was the men in black's female form; whoever owns him keeps her.
        if (unlocked.includes('men in black') && !unlocked.includes('spy') && ECON.AVAILABLE_RACES.has('spy')) missing.push('spy');
        if (missing.length > 0) {
            unlocked = unlocked.concat(missing);
            await d1.execute(
                "UPDATE players SET unlocked_units = ?1 WHERE id = ?2",
                [JSON.stringify(unlocked), player.id]
            );
            console.log(`[ECON] granted new starters (${missing.join(', ')}) to ${player.id}`);
        }
    }
    unlocked = await unionCapturedUnits(player.id, unlocked, progress);
    return { gold, unlockedUnits: unlocked, freeTokens };
}

// THE ONE-WAY DOOR (CAPTURE_PLAN.md §2.6 / Phase 4): every race the synced progress blob's captured ledger names
// joins unlocked_units (persisted, so the ranked party guard and the purchase endpoint see it too). `progress` is the
// merged blob when the caller already holds it; otherwise the stored row is read. Never throws: a failed read keeps
// the list as it was.
async function unionCapturedUnits(playerId, unlocked, progress) {
    if (!ACH.capturedUnion) return unlocked;
    try {
        let prog = progress;
        if (prog === undefined) {
            const prow = await d1.getOne('SELECT data FROM player_progress WHERE player_id = ?1', [playerId]);
            prog = null;
            if (prow) { try { prog = JSON.parse(prow.data); } catch { prog = null; } }
        }
        const u = ACH.capturedUnion(unlocked, prog);
        if (!u || !Array.isArray(u.added) || !u.added.length) return unlocked;
        /* THE CHEAT GUARD: a captured race still joins the PvP roster, at most CHEAT_CAPS.units a day (a hand-edited
           blob naming every race cannot hand over the whole roster at once; the rest join on the next days) */
        let add = u.added.filter(r => ECON.AVAILABLE_RACES.has(r));
        const room = await dailyRoom(playerId, 'units');
        if (add.length > room) {
            console.warn(`[GUARD] ${playerId}: ${add.length} captured races waiting, ${room} may join today`);
            add = add.slice(0, room);
        }
        if (!add.length) return unlocked;
        const list = unlocked.concat(add);
        await d1.execute('UPDATE players SET unlocked_units = ?1 WHERE id = ?2', [JSON.stringify(list), playerId]);
        await dailyAdd(playerId, 'units', add.length);
        console.log(`[ECON] captured units (${add.join(', ')}) joined ${playerId}'s roster`);
        return list;
    } catch (e) {
        console.warn('[ECON] captured-unit union skipped:', e.message);
        return unlocked;
    }
}

// ── THE CHEAT GUARD (2026-11-18, mondo: "i dont want them to be able to edit their wallets and stats and stuff at all")
// The wallet lives on this server, but several endpoints used to take the client's word for HOW MUCH to pay. Now:
//  • a RANKED match pays only against a ticket the server wrote when it recorded that match (applyRankedElo),
//  • a VS-CPU / friendly match pays under a daily ceiling (`cpu`),
//  • story + achievement gold from /api/progress/sync pays under a daily ceiling (`sync`); the rest waits in sync_owed,
//  • captured races still join the PvP roster (mondo 11-18: "units unlocked in story mode ... used in PvP"), at most
//    `units` new races a day (the rest join on the next days by themselves: the blob still names them),
//  • a sell-back gives back what the account spent, plus a small daily allowance for found items (`sell`).
// Notes: docs/notes/anti-cheat.md.
const CHEAT_CAPS = { cpu: 3000, sync: 5000, units: 8, sell: 500 };
function utcDay(offsetDays) { return new Date(Date.now() + (offsetDays || 0) * 86400000).toISOString().slice(0, 10); }
async function dailyUsed(playerId, kind) {
    const r = await d1.getOne('SELECT amount FROM daily_pay WHERE player_id = ?1 AND day = ?2 AND kind = ?3', [playerId, utcDay(), kind]);
    return r ? (r.amount | 0) : 0;
}
async function dailyAdd(playerId, kind, n) {
    if (!(n > 0)) return;
    await d1.execute(
        'INSERT INTO daily_pay (player_id, day, kind, amount) VALUES (?1, ?2, ?3, ?4) '
        + 'ON CONFLICT(player_id, day, kind) DO UPDATE SET amount = amount + excluded.amount',
        [playerId, utcDay(), kind, n]
    );
}
// the room-left of today's ceiling for `kind` (never below 0)
async function dailyRoom(playerId, kind) { return Math.max(0, CHEAT_CAPS[kind] - await dailyUsed(playerId, kind)); }

const rooms = new Map();

// Socket.IO gives each socket a private room named by its id. Keep the other
// seat's reconnect credential out of room-wide lobby messages in both queues.
function emitRoomFull(room, data) {
    if (!room._matchId) room._matchId = uuid();
    for (const role of ['host', 'guest']) {
        if (room[role]) io.to(room[role]).emit('room-full', {
            ...data, matchId: room._matchId, rejoinToken: room.rejoinTokens[role]
        });
    }
}

/* ══ THE ROOM (PvP demo lobby, 2026-11-11, mondo approved "Build as drawn") ════════════════════════════════════════
   Before a match the server referees the room. A friendly room no longer starts the moment the friend types the code:
   both seats show their name and squad (lobby-seat), both press READY (lobby-ready), the server counts 3 s
   (LOBBY_FRIENDLY_COUNT_MS) and only then sends room-full, which starts the match on the path it always took. A rule
   change from the host (friendly-config) clears both READY lamps. A guest who leaves before the start frees the P2 seat
   and the host keeps the room and its code; a host who leaves closes it (lobby-closed). Quick Play pairs as before, then
   shows both seats for LOBBY_QUICK_COUNT_MS before room-full; a seat that leaves in that time sends the other back to
   searching (lobby-cancelled). Both seats draw the room from lobby-state alone: nothing rides the game state. */
const LOBBY_FRIENDLY_COUNT_MS = 3000;
const LOBBY_QUICK_COUNT_MS = 5000;
function lobbyStr(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n); }
function lobbyCleanSeat(seat, fallbackName) {
    const s = (seat && typeof seat === 'object') ? seat : {};
    const faces = Array.isArray(s.faces) ? s.faces.slice(0, 5).map(f => ({
        race: lobbyStr(f && f.race, 40).toLowerCase(),
        gender: /^[a-z_]{1,12}$/.test(String(f && f.gender || '')) ? String(f.gender) : 'male',
        unitName: lobbyStr(f && f.unitName, 24),
        /* THE MASTERY LEVEL (2026-11-11): the unit's cosmetic level, shown on the seat; a whole number or nothing */
        lv: (n => (Number.isFinite(n) && n >= 1) ? Math.min(n, 99999) : 0)(Math.floor(Number(f && f.lv))),
    })).filter(f => f.race) : [];
    return { name: lobbyStr(s.name, 16) || fallbackName || 'Player', team: lobbyStr(s.team, 32), faces };
}
function lobbyPayload(room, code) {
    const seats = room.seats || {};
    const seat = role => room[role] ? (seats[role] || { name: room[role + 'Username'] || (role === 'host' ? 'Player 1' : 'Player 2'), team: '', faces: [] }) : null;
    const ready = room.ready || {};
    return {
        code, ranked: !!room.ranked, live: !!room._lobbyLive,
        seats: { host: seat('host'), guest: seat('guest') },
        ready: { host: !!ready.host, guest: !!ready.guest },
        elo: room._lobbyElo || null,
        config: room.ranked ? null : (room.friendlyConfig || null),
        goIn: room._lobbyGoAt ? Math.max(0, Math.ceil((room._lobbyGoAt - Date.now()) / 1000)) : 0,
    };
}
function lobbyBroadcast(room, code) {
    if (rooms.get(code) !== room) return;
    io.to(code).emit('lobby-state', lobbyPayload(room, code));
}
function lobbyStopCount(room) {
    if (room._lobbyTimer) clearTimeout(room._lobbyTimer);
    room._lobbyTimer = null;
    room._lobbyGoAt = 0;
}
/* the countdown ran out: the match starts on today's path (room-full) */
function lobbyStart(room, code) {
    room._lobbyTimer = null;
    if (rooms.get(code) !== room || !room._lobbyLive) return;
    if (!room.host || !room.guest) { lobbyStopCount(room); lobbyBroadcast(room, code); return; }
    if (!room.ranked && !(room.ready && room.ready.host && room.ready.guest)) { lobbyStopCount(room); lobbyBroadcast(room, code); return; }
    room._lobbyLive = false;
    room._lobbyGoAt = 0;
    console.log(`[LOBBY] Room ${code} counted down — starting`);
    if (room.ranked) {
        emitRoomFull(room, room._lobbyFull || {});
        return;
    }
    emitRoomFull(room, {
        host: room.host,
        guest: room.guest,
        hostUsername: room.hostUsername,
        guestUsername: room.guestUsername,
        friendlyConfig: room.friendlyConfig || null
    });
}
function lobbyCount(room, code, ms) {
    if (room._lobbyTimer) return;
    room._lobbyGoAt = Date.now() + ms;
    room._lobbyTimer = setTimeout(() => lobbyStart(room, code), ms);
    io.to(code).emit('lobby-go', { seconds: Math.round(ms / 1000) });
    lobbyBroadcast(room, code);
}
function lobbyMaybeGo(room, code) {
    if (!room._lobbyLive || room.ranked) return;
    if (room.host && room.guest && room.ready && room.ready.host && room.ready.guest) lobbyCount(room, code, LOBBY_FRIENDLY_COUNT_MS);
}
/* the rules a READY agreed to: the drawn map is left out (Random draws again on every emit) */
function lobbyRulesKey(cfg) {
    if (!cfg || typeof cfg !== 'object') return '';
    return JSON.stringify([cfg.mode, cfg.mapChoice != null ? cfg.mapChoice : cfg.mapId, cfg.boardChoice, cfg.teamSize, cfg.rounds, !!cfg.demo]);
}

// Each absent seat owns its deadline. Retiring a room/match invalidates all
// callbacks as well as clearing timers (a queued callback may still execute).
function clearDisconnectDeadlines(room) {
    const pending = room._disconnected;
    room._disconnected = null;
    if (pending) for (const dc of Object.values(pending)) clearTimeout(dc.timer);
}

// Recovery is a server-owned transaction tied to this room and these sockets.
function cancelRecovery(room) {
    if (room._recovery) clearTimeout(room._recovery.timer);
    room._recovery = null;
}
function failRecovery(room, code, recovery, reason) {
    if (rooms.get(code) !== room || room._recovery !== recovery) return;
    cancelRecovery(room);
    clearDisconnectDeadlines(room);
    io.to(code).emit('recovery-failed', { id: recovery.id, matchId: room._matchId, reason });
    replayEnd(room, 'recovery-failed');
    rooms.delete(code); // No fabricated winner or rating loss for a protocol failure.
}
function beginRecovery(room, code, role, socketId) {
    cancelRecovery(room);
    if (!room._matchId) room._matchId = uuid();
    const recovery = room._recovery = { id: uuid(), host: room.host, guest: room.guest,
        snapshot: null, checksum: null, timer: null };
    // 60 s (was 20 s): the host may still be on the loading screen building the board when the other seat comes
    // back (online playtest 2026-10-23: a guest drop on the loading screen ended the match for both). online.js
    // RECOVERY_WAIT_MS is the same window on both pages.
    recovery.timer = setTimeout(() => failRecovery(room, code, recovery,
        'The match could not be restored. Please return to the main menu.'), 60000);
    io.to(code).emit('player-rejoined', { role, socketId, recoveryId: recovery.id, matchId: room._matchId });
}

// ── THE SEAT HOLD (PvP playtest 2026-11-09 B3 + B2) ─────────────────────────
// A dropped seat gets REJOIN_GRACE_MS to come back. A RELOADING page (F5) can't
// rejoin until its whole boot has run, and on a weak PC that boot outlasted the
// 90 s window, so the match was forfeited while the page was still loading; a
// page busy building a board misses the socket heartbeat the same way.
// Now a page in an online battle POSTs /api/seat-hold every 15 s from a worker
// thread (index.html THE SEAT HOLD), which keeps running while the main thread
// is busy, and a reloading page starts it from its first script, before any big
// script downloads (pagehide sends one too). Each hold keeps the seat RELOAD_HOLD_MS from now,
// never past RELOAD_HOLD_CAP_MS after the drop (never under the 90 s grace), and
// the other seat's countdown follows the new deadline. A page that dies stops
// pinging, so its seat runs out RELOAD_HOLD_MS after the last ping.
// After the result, a dropped seat keeps its result for POST_MATCH_HOLD_MS
// (rejoin-room hands it the terminal snapshot) instead of the room closing.
const REJOIN_GRACE_MS = 90 * 1000;
const RELOAD_HOLD_MS = 75 * 1000;
const RELOAD_HOLD_CAP_MS = 8 * 60 * 1000;
const POST_MATCH_HOLD_MS = 5 * 60 * 1000;

function remainingSecondsOf(dc) {
    return Math.max(0, Math.ceil((dc.deadline - Date.now()) / 1000));
}
// (Re)arms one absent seat's forfeit timer for its current deadline. The timer
// re-checks the deadline when it fires, so an extension never forfeits early.
function armDisconnectDeadline(room, code, pending, dc) {
    if (dc.timer) clearTimeout(dc.timer);
    dc.timer = setTimeout(() => {
        if (rooms.get(code) !== room || room._disconnected !== pending ||
            pending[dc.role] !== dc || room[dc.role] !== dc.socketId ||
            room._matchEnded || room._resultProcessed) return;
        if (Date.now() < dc.deadline - 50) return armDisconnectDeadline(room, code, pending, dc);
        clearDisconnectDeadlines(room);

        const role = dc.role;
        console.log(`[IO] ${role} failed to rejoin room ${code} — forfeit`);
        const forfeitPlayer = role === 'host' ? 1 : 2;
        io.to(code).emit('match-forfeit', { forfeitPlayer: forfeitPlayer, role: role });
        // A disconnect-forfeit is a real loss: record the ELO for the
        // remaining player instead of letting the leaver escape rating-free.
        applyRankedElo(room, code, forfeitPlayer === 1 ? 2 : 1, 'disconnect-forfeit');
        replayEnd(room, 'forfeit', { forfeitPlayer });
        rooms.delete(code);
    }, Math.max(0, dc.deadline - Date.now()));
}
// A reloading seat says it is coming back: keep its seat longer (see above).
function holdSeat(room, code, role) {
    const now = Date.now();
    if (!room._holds) room._holds = {};
    room._holds[role] = now + RELOAD_HOLD_MS;
    const dc = room._disconnected && room._disconnected[role];
    if (!dc) return { ok: true, held: true, remainingSeconds: Math.ceil(RELOAD_HOLD_MS / 1000) };
    const want = Math.min(dc.at + RELOAD_HOLD_CAP_MS, now + RELOAD_HOLD_MS);
    if (want > dc.deadline) {
        dc.deadline = want;
        armDisconnectDeadline(room, code, room._disconnected, dc);
        const other = role === 'host' ? room.guest : room.host;
        if (other) io.to(other).emit('opponent-hold', { role, remainingSeconds: remainingSecondsOf(dc) });
    }
    return { ok: true, held: true, remainingSeconds: remainingSecondsOf(dc) };
}
// sendBeacon posts text/plain; fetch posts JSON. Read the token either way.
app.post('/api/seat-hold', httpRateLimit('seat-hold', 30, 12), express.text({ type: 'text/plain', limit: '2kb' }), (req, res) => {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
    const code = body && typeof body.roomCode === 'string' ? body.roomCode.toUpperCase().trim() : '';
    const token = body && body.rejoinToken;
    const room = code && rooms.get(code);
    const role = room && room.rejoinTokens && typeof token === 'string'
        ? ['host', 'guest'].find(seat => room.rejoinTokens[seat] === token) : null;
    // stop: nothing left to hold (no room, a stale token, a decided match). Before the host's
    // match-started the answer is only "not yet", and the page keeps pinging.
    if (!role || room._matchEnded || room._resultProcessed) return res.json({ ok: false, stop: true });
    if (!room._matchStarted) return res.json({ ok: false });
    res.json(holdSeat(room, code, role));
});

/* THE PERF BEACON (2026-12-04, the steady 60 FPS thread; mondo: "im fucking tired of sending you f3 readings"). The page posts
   its own frame numbers once a minute of play (three-renderer.js THE PERF BEACON says what is in a line): no account, no name,
   and no address is stored here. One row a line in D1 `perf_beacons` (migrations/007_perf_beacons.sql), rows older than 14 days
   and rows beyond the newest 8,000 are trimmed now and then. Nothing reads it but a developer's query. */
const PERF_KEEP_DAYS = 14, PERF_KEEP_ROWS = 8000;
let _perfSeen = 0;
app.post('/api/perf', httpRateLimit('perf', 8, 6), express.text({ type: 'text/plain', limit: '12kb' }), (req, res) => {
    res.status(204).end();   // the page waits for nothing
    let b = req.body;
    if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
    if (!b || typeof b !== 'object' || b.v !== 1 || !d1.isConfigured()) return;
    const str = (v, n) => (typeof v === 'string' ? v : '').slice(0, n);
    const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
    let body = '';
    try { body = JSON.stringify(b); } catch (e) { return; }
    if (body.length > 12000) return;
    const env = b.env && typeof b.env === 'object' ? b.env : {};
    const cv = Array.isArray(b.cv) ? num(b.cv[0]) + 'x' + num(b.cv[1]) : '';
    ensureMigrations().then(() => d1.execute(
        'INSERT INTO perf_beacons (sid, seq, mode, room, gpu, browser, os, canvas, secs, frames, fps, mid_ms, p99_ms, worst_ms, cpu_ms, dips, body) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [str(b.sid, 24), num(b.seq) | 0, str(b.mode, 24), str(b.room, 80), str(b.gpu, 12), str(env.br, 24), str(env.os, 16), cv,
            num(b.secs), num(b.frames) | 0, num(b.fps), num(b.mid), num(b.p99), num(b.worst), num(b.cpu), num(b.dipN) | 0, body]
    )).then(() => {
        if (++_perfSeen % 50 !== 1) return null;
        return d1.execute("DELETE FROM perf_beacons WHERE at < datetime('now', ?) OR id <= (SELECT MAX(id) FROM perf_beacons) - ?", ['-' + PERF_KEEP_DAYS + ' days', PERF_KEEP_ROWS]);
    }).catch((e) => { if (_perfSeen < 3) console.warn('[perf beacon]', e && e.message); });
});

function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    let code = '';
    for (let i = 0; i < 5; i++) code += chars[Math.floor(Math.random() * chars.length)];
    return rooms.has(code) ? generateCode() : code;
}

setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
        if (!room.guest && now - room.created > 2 * 60 * 60 * 1000) {
            if (room._lobbyLive) io.to(code).emit('lobby-closed', { role: 'server', reason: 'stale' });   // THE ROOM: say so
            rooms.delete(code);
            console.log(`[IO] Cleaned stale room ${code}`);
        }
    }
}, 10 * 60 * 1000);

function findRoomBySocket(socketId) {
    for (const [code, room] of rooms) {
        if (room.host === socketId || room.guest === socketId) return { code, room };
    }
    return null;
}

// ── MATCH INTEGRITY + REPLAYS ───────────────────────────────────────────────
// The gameplay sim stays on the host client, but the relay is no longer a
// blind pipe:
//  • Direction enforcement — in this protocol only the GUEST emits
//    'game-action' and only the HOST emits 'state-sync' / 'friendly-config' /
//    'ranked-result'. A modified client emitting the other side's events
//    (e.g. a guest pushing a forged state-sync over the host's authority) is
//    dropped and logged.
//  • Turn-ownership gating — the host's state-syncs flow through us, so the
//    server always learns a turn handoff BEFORE the guest can act on it.
//    Mutating guest actions while it isn't player 2's turn are dropped.
//  • Per-socket rate limits — token buckets per event type stop a hacked
//    client from flooding the room (or the disk, via replay logging).
//  • Replays — every started match appends a JSONL action log under
//    ./replays/: header, party configs, the full semantic game-action
//    stream, periodic state snapshots (baseline at battle start, then every
//    60s, then the final state) and an end record. Enough to reconstruct or
//    scrub any ranked match after the fact.

/* THE MATCH IS DECIDED (2026-12-29, performance plan job 05): a side won, or it is a draw. A draw is winner 0 (falsy), so every
   test on `winner` alone read a drawn match as still running: the room never ended, both rematch votes were dropped, and a seat
   leaving the result screen "forfeited". */
function matchDecided(d) { return !!d && (d.winner === 1 || d.winner === 2 || d._winCondition === 'draw'); }

const REPLAY_DIR = path.join(__dirname, 'replays');
try { fs.mkdirSync(REPLAY_DIR, { recursive: true }); } catch (e) { console.error('[REPLAY] mkdir failed:', e.message); }

const RATE_LIMITS = {
    'game-action':  { rate: 12, burst: 30 },   // human input tops out well below this
    'state-sync':   { rate: 30, burst: 60 },   // host throttles to 50ms + heartbeat
    'relay':        { rate: 60, burst: 120 },  // VFX/floating-text bursts on big AOEs
    'party-config': { rate: 2,  burst: 6 },
    'lobby':        { rate: 4,  burst: 12 },   // THE ROOM: lobby-seat / lobby-ready (each one re-sends the room to both seats)
};
const _rateBuckets = new Map(); // socketId -> { evt: { tokens, last } }
function allowEvent(socketId, evt) {
    const cfg = RATE_LIMITS[evt];
    if (!cfg) return true;
    let sock = _rateBuckets.get(socketId);
    if (!sock) { sock = {}; _rateBuckets.set(socketId, sock); }
    const now = Date.now();
    let b = sock[evt];
    if (!b) b = sock[evt] = { tokens: cfg.burst, last: now, warned: 0 };
    b.tokens = Math.min(cfg.burst, b.tokens + ((now - b.last) / 1000) * cfg.rate);
    b.last = now;
    if (b.tokens < 1) {
        if (now - b.warned > 5000) {
            b.warned = now;
            console.warn(`[GUARD] rate limit: dropping '${evt}' from ${socketId}`);
        }
        return false;
    }
    b.tokens -= 1;
    return true;
}

function replayInit(room, code) {
    if (room._replay) return;
    const stamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    room._replay = {
        file: path.join(REPLAY_DIR, `${stamp}_${code}.jsonl`),
        buf: [],
        count: 0,
        hasBaseline: false,
        lastSnapshotAt: 0,
    };
    replayWrite(room, {
        t: Date.now(), e: 'header', v: 1, code,
        ranked: !!room.ranked,
        rankedMode: room.rankedMode || null,
        mapModeId: room.mapModeId || null,
        teamSize: room.teamSize || null,
        host: room.hostUsername || null,
        guest: room.guestUsername || null,
        friendlyConfig: room.friendlyConfig || null,
    });
    // Party configs relayed before match-started were stashed on the room.
    if (room._preMatchEvents) {
        for (const entry of room._preMatchEvents) replayWrite(room, entry);
        room._preMatchEvents = null;
    }
}

function replayWrite(room, entry) {
    const r = room._replay;
    if (!r || r.count > 20000) return; // runaway-match backstop
    r.count++;
    try { r.buf.push(JSON.stringify(entry)); } catch (e) { return; }
    if (r.buf.length >= 25) replayFlush(room);
}

function replayFlush(room) {
    const r = room._replay;
    if (!r || !r.buf.length) return;
    const chunk = r.buf.join('\n') + '\n';
    r.buf = [];
    fs.appendFile(r.file, chunk, (err) => {
        if (err) console.error('[REPLAY] write failed:', err.message);
    });
}

function replayEnd(room, reason, extra) {
    if (!room._replay) return;
    replayWrite(room, Object.assign({ t: Date.now(), e: 'end', reason }, extra || {}));
    replayFlush(room);
    room._replay = null;
}

// State snapshots inside the replay: baseline at battle start, then at most
// one per 60s, plus the final winning state. Full syncs run ~20/s — logging
// them all would be tens of MB per match for no extra information.
function maybeReplaySnapshot(room, data) {
    const r = room._replay;
    if (!r) return;
    const now = Date.now();
    const battleStart = data.phase === 'battle' && !r.hasBaseline;
    const matchEnd = matchDecided(data) && !room._matchEnded;
    if (matchEnd) room._matchEnded = true;
    const periodic = r.hasBaseline && (now - r.lastSnapshotAt) > 60000;
    if (!battleStart && !matchEnd && !periodic) return;
    try {
        if (JSON.stringify(data).length > 2000000) return; // never log a pathological payload
    } catch (e) { return; }
    r.hasBaseline = true;
    r.lastSnapshotAt = now;
    replayWrite(room, {
        t: now,
        e: matchEnd ? 'final-state' : (battleStart ? 'baseline' : 'snapshot'),
        round: data.round,
        state: data,
    });
    if (matchEnd) replayFlush(room);
}

// ── SERVER-AUTHORITATIVE RANKED OUTCOME ────────────────────────────────────
// ELO used to be recorded purely on the host's say-so: a 'ranked-result'
// event with a host-chosen winnerId. Now the winner is DERIVED from the
// host's mirrored state-sync stream (the same state the guest renders from):
//  • the first battle-phase sync stamps the battle start (server-side match
//    duration — the host's durationMs claim is no longer trusted),
//  • a sync carrying winner 1|2 is what actually records the ELO,
//  • 'ranked-result' is accepted only when it AGREES with that mirror,
//  • a disconnect-forfeit records ELO for the remaining player, and
//  • a stall watchdog (turn timer) forfeits a side that holds the turn
//    forever or a host that mutes its sync stream.
const MIN_RANKED_MATCH_MS = 30000;
const TURN_STALL_MS = 5 * 60 * 1000;   // one side holding the turn this long forfeits
const SYNC_SILENCE_MS = 2 * 60 * 1000; // host sync stream dead during guest's turn

// matchId (room._matchId, the id both clients hold) -> the promise of that match's settling, so a bank call that
// arrives while the result is still being written waits for its ticket instead of falling to the daily ceiling
const rankedSettling = new Map();
async function applyRankedElo(room, code, winnerPlayerNum, reason) {
    if (!room.ranked || room._resultProcessed) return;
    if (winnerPlayerNum !== 1 && winnerPlayerNum !== 2) return;
    room._resultProcessed = true;
    const mid = room._matchId;
    const p = applyRankedEloInner(room, code, winnerPlayerNum, reason);
    if (mid) {
        rankedSettling.set(mid, p);
        p.finally(() => setTimeout(() => rankedSettling.delete(mid), 60000));
    }
    return p;
}
async function applyRankedEloInner(room, code, winnerPlayerNum, reason) {
    room._matchEnded = true;
    clearDisconnectDeadlines(room);

    // Duration is measured server-side from the first battle-phase sync.
    const durationMs = room._battleStartAt ? Date.now() - room._battleStartAt : 0;
    replayWrite(room, {
        t: Date.now(), e: 'ranked-result', reason,
        winner: winnerPlayerNum, durationMs,
    });
    replayFlush(room);

    if (durationMs < MIN_RANKED_MATCH_MS) {
        console.warn(`[ELO] Rejected fast match (${durationMs}ms, ${reason}) in room ${code}`);
        return;
    }
    if (!d1.isConfigured()) {
        console.warn('[ELO] D1 not configured — skipping server-side ELO');
        return;
    }

    // Auth snapshots taken at match-started survive the socket teardown a
    // disconnect-forfeit implies (authenticatedSockets drops on disconnect).
    const hostAuth = authenticatedSockets.get(room.host) || room._hostAuth;
    const guestAuth = authenticatedSockets.get(room.guest) || room._guestAuth;
    if (!hostAuth || !guestAuth) {
        console.warn(`[ELO] Unauthenticated players in room ${code} — skipping`);
        return;
    }

    const hostPlayerId = hostAuth.playerId;
    const guestPlayerId = guestAuth.playerId;
    /* THE CHEAT GUARD (plan D): the host's own team was never checked against its account (only the guest sends a
       party-config). The host's snapshots carry partyMeta[1]; a host that fielded units it does not own gets no Elo
       and no pay for the match. */
    if (room._hostPartyCheck) {
        let bad = null;
        try { bad = await room._hostPartyCheck; } catch (e) { bad = null; }
        if (bad && bad.length) {
            console.warn(`[GUARD] ranked match in room ${code} voided: host ${hostAuth.username} fielded unowned units (${bad.join(', ')})`);
            replayWrite(room, { t: Date.now(), e: 'blocked', from: 'host', reason: 'unowned-units', races: bad });
            return;
        }
    }
    const actualWinnerId = winnerPlayerNum === 1 ? hostPlayerId : guestPlayerId;
    const actualLoserId = winnerPlayerNum === 1 ? guestPlayerId : hostPlayerId;
    const teamSize = room.teamSize || 4;
    const mapModeId = room.mapModeId || null;

    try {
        const winner = await d1.getOne('SELECT id, elo, total_games FROM players WHERE id = ?1', [actualWinnerId]);
        const loser = await d1.getOne('SELECT id, elo, total_games FROM players WHERE id = ?1', [actualLoserId]);
        if (!winner || !loser) {
            console.warn('[ELO] Player not found in DB');
            return;
        }

        const winnerK = winner.total_games < 10 ? 40 : winner.total_games < 30 ? 32 : 24;
        const loserK = loser.total_games < 10 ? 40 : loser.total_games < 30 ? 32 : 24;

        const expectedWinner = 1 / (1 + Math.pow(10, (loser.elo - winner.elo) / 400));
        const expectedLoser = 1 / (1 + Math.pow(10, (winner.elo - loser.elo) / 400));

        const winnerDelta = Math.round(winnerK * (1 - expectedWinner));
        const loserDelta = Math.round(loserK * (0 - expectedLoser));

        const newWinnerElo = winner.elo + winnerDelta;
        const newLoserElo = Math.max(100, loser.elo + loserDelta);

        await d1.execute(
            `UPDATE players SET elo = ?1, peak_elo = MAX(peak_elo, ?1), wins = wins + 1,
             total_games = total_games + 1, last_seen = datetime('now') WHERE id = ?2`,
            [newWinnerElo, actualWinnerId]
        );
        await d1.execute(
            `UPDATE players SET elo = ?1, losses = losses + 1,
             total_games = total_games + 1, last_seen = datetime('now') WHERE id = ?2`,
            [newLoserElo, actualLoserId]
        );

        const matchId = uuid();
        await d1.execute(
            `INSERT INTO matches (id, winner_id, loser_id, winner_elo_before, winner_elo_after,
             loser_elo_before, loser_elo_after, team_size, map_mode_id, duration_ms)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`,
            [matchId, actualWinnerId, actualLoserId, winner.elo, newWinnerElo,
             loser.elo, newLoserElo, teamSize, mapModeId, durationMs]
        );

        /* THE CHEAT GUARD (plan A): one pay ticket per seat for THIS match; /api/economy/bank pays a ranked match
           only against it, once */
        if (room._matchId) {
            for (const pid of [hostPlayerId, guestPlayerId]) {
                await d1.execute('INSERT OR IGNORE INTO match_payouts (player_id, match_id) VALUES (?1, ?2)', [pid, room._matchId]);
            }
        }

        console.log(`[ELO] ${hostAuth.username} vs ${guestAuth.username} (${reason}): winner=${actualWinnerId === hostPlayerId ? hostAuth.username : guestAuth.username} (${winner.elo}→${newWinnerElo}), loser=(${loser.elo}→${newLoserElo})`);

        // Refresh cached ratings (live socket entry AND the match snapshot).
        const isHostWinner = actualWinnerId === hostPlayerId;
        for (const [auth, won] of [[hostAuth, isHostWinner], [guestAuth, !isHostWinner]]) {
            auth.elo = won ? newWinnerElo : newLoserElo;
        }
        const liveHost = authenticatedSockets.get(room.host);
        const liveGuest = authenticatedSockets.get(room.guest);
        if (liveHost) liveHost.elo = isHostWinner ? newWinnerElo : newLoserElo;
        if (liveGuest) liveGuest.elo = isHostWinner ? newLoserElo : newWinnerElo;

        const hostSocket = io.sockets.sockets.get(room.host);
        const guestSocket = io.sockets.sockets.get(room.guest);
        if (hostSocket) {
            hostSocket.emit('elo-update', {
                myNewElo: isHostWinner ? newWinnerElo : newLoserElo,
                myEloDelta: isHostWinner ? winnerDelta : loserDelta,
                opponentNewElo: isHostWinner ? newLoserElo : newWinnerElo,
            });
        }
        if (guestSocket) {
            const isGuestWinner = !isHostWinner;
            guestSocket.emit('elo-update', {
                myNewElo: isGuestWinner ? newWinnerElo : newLoserElo,
                myEloDelta: isGuestWinner ? winnerDelta : loserDelta,
                opponentNewElo: isGuestWinner ? newLoserElo : newWinnerElo,
            });
        }
    } catch (err) {
        console.error('[ELO] Error calculating ELO:', err.message);
    }
}

// ── RANKED TURN TIMER / STALL WATCHDOG ─────────────────────────────────────
// A player who simply stops playing used to be able to hold a ranked match
// hostage forever (the client shot clock is host-enforced, so a modified
// host just disables it). Server-side: forfeit whichever side has held the
// turn past TURN_STALL_MS, or a host whose sync stream goes dead during the
// guest's turn (the 1.2s handoff heartbeat makes real silence impossible).
setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms) {
        if (!room.ranked || !room._matchStarted || room._matchEnded || room._resultProcessed) continue;
        if (room._disconnected || room._recovery) continue;   // rejoin window has its own 90s timer
        if (!room._battleStartAt) continue; // battle not underway yet
        const ls = room._lastState;
        let stalled = 0, why = '';
        if (ls && ls.activePlayer === 2 && room._lastSyncAt && now - room._lastSyncAt > SYNC_SILENCE_MS) {
            stalled = 1; why = 'host sync stream silent';
        } else if (room._turnMark && (room._turnMark.activePlayer === 1 || room._turnMark.activePlayer === 2)
                   && now - room._turnMark.at > TURN_STALL_MS) {
            stalled = room._turnMark.activePlayer;
            why = `turn held ${Math.round((now - room._turnMark.at) / 1000)}s`;
        }
        if (!stalled) continue;
        console.warn(`[GUARD] room ${code}: P${stalled} forfeits on turn timer (${why})`);
        io.to(code).emit('match-forfeit', {
            forfeitPlayer: stalled,
            role: stalled === 1 ? 'host' : 'guest',
            reason: 'turn-timer',
        });
        applyRankedElo(room, code, stalled === 1 ? 2 : 1, 'stall-forfeit');
        replayEnd(room, 'stall-forfeit', { forfeitPlayer: stalled });
        rooms.delete(code);
    }
}, 15000);

const queues = {};

// ── THE ONLINE PVP POOL (2026-10-06, mondo: "why is online pvp using the old voxel maps and not the new arena maps? why are
// they doing maps that are anything other than 8x8?"). Online PvP is 4v4 on the 12×12 ARENAS only (12 since 2026-10-06, mondo: "make all arena maps 12x12"): each site's `<site>_delta`
// that became a 12×12 cut of its own room (data.js HQ_ARENA_RULES, bake-arenas.js) plus the kept sites' own 12×12 boards
// (HQ_ARENA_RULES.keep). The full launch maps (16×16 and up) and the sites still on their old voxel Δ are OUT. At boot the
// pool is read from data.js hqArenaPvpPool(); this literal is the boot-failure fallback — keep it synced by hand.
let MAP_POOL = [
    { modeId: 'prebuilt_stonehenge_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_giza_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_camelot_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_stadium_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_atlantis_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_babel_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_olympus_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_mars_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_area51_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_antarctica_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_skinwalker_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_hollow_earth_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_fairy_forest_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_moon_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_technoticlan_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_agartha_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_vatican_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_bohemian_grove_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_gobekli_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_dumb_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_northpole_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_derelict_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_lookingglass_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_haunted_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_lodge_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_singularity_delta', w: 12, h: 12, team: 4 },
    { modeId: 'prebuilt_saturn_delta', w: 12, h: 12, team: 4 },
    { modeId: 'custom_hwing_threshold', w: 12, h: 12, team: 4 },   // the Threshold, Janus's room (2026-12-01)
];
(function derivePvpPoolFromDataJs() {
    if (!_dataJs) return;
    try {
        /* THE ARENA SIZES (2026-10-17): the pool holds every size (9 / 10 / 11 / 12 / 13), each row its board side and team size (5v5 on
           the odd boards) from data.js — pickRandomMap deals a queue only its own team size */
        const rows = require('vm').runInContext('typeof hqArenaPvpPool === "function" ? hqArenaPvpPool().map(function (id) { var e = PREBUILT_MAPS[id] || {}; var w = e.w | 0; return { id: id, w: w, team: (typeof hqArenaTeamFor === "function") ? hqArenaTeamFor(w) : 4 }; }) : null', _dataJs);
        const ids = Array.isArray(rows) ? rows : null;
        if (Array.isArray(ids) && ids.length) {
            MAP_POOL = ids.map(r => ({ modeId: String(r.id), w: r.w || 12, h: r.w || 12, team: r.team || 4 }));
            console.log(`[MM] online PvP pool derived from data.js (${MAP_POOL.length} arenas)`);
        } else console.error('[MM] data.js hqArenaPvpPool() gave nothing — the fallback arena list stands');
    } catch (e) { console.error('[MM] could not read the arena pool from data.js — the fallback arena list stands:', e.message); }
})();

// THE ARENA SIZES (2026-10-17): a 4v4 queue deals the 10×10 / 12×12 arenas, a 5v5 queue the 9×9 / 11×11 / 13×13 ones
function pickRandomMap(teamSize) {
    const own = MAP_POOL.filter(m => (m.team || 4) === (teamSize || 4));
    const pool = own.length ? own : MAP_POOL.filter(m => (m.team || 4) === 4);
    return pool[Math.floor(Math.random() * pool.length)] || MAP_POOL[0];
}

function getQueue(teamSize) {
    if (!queues[teamSize]) queues[teamSize] = [];
    return queues[teamSize];
}

function removeFromAllQueues(socketId) {
    for (const ts in queues) {
        const q = queues[ts];
        const idx = q.findIndex(e => e.socketId === socketId);
        if (idx !== -1) {
            q.splice(idx, 1);
            return true;
        }
    }
    return false;
}

setInterval(() => {
    const now = Date.now();
    for (const queueKey in queues) {
        const q = queues[queueKey];
        if (q.length < 2) continue;

        q.sort((a, b) => a.elo - b.elo);

        const matched = new Set();

        for (let i = 0; i < q.length - 1; i++) {
            if (matched.has(i)) continue;

            const a = q[i];
            const waitTimeA = now - a.joinedAt;

            let eloRange = 200;
            if (waitTimeA > 30000) eloRange = 400;
            if (waitTimeA > 60000) eloRange = 800;
            if (waitTimeA > 90000) eloRange = Infinity;

            for (let j = i + 1; j < q.length; j++) {
                if (matched.has(j)) continue;

                const b = q[j];
                const waitTimeB = now - b.joinedAt;
                const maxWait = Math.max(waitTimeA, waitTimeB);

                let range = eloRange;
                if (maxWait > 30000) range = Math.max(range, 400);
                if (maxWait > 60000) range = Math.max(range, 800);
                if (maxWait > 90000) range = Infinity;

                if (Math.abs(a.elo - b.elo) <= range) {

                    matched.add(i);
                    matched.add(j);

                    const rankedMode = a.rankedMode || 'arena';
                    // Clash always plays 4v4 on its fixed JRPG stage.
                    const actualTeamSize = rankedMode === 'clash' ? 4 : ((a.teamSize === 5) ? 5 : 4);   // THE ARENA SIZES: the queue's own size (a queue key is size + mode, so both sides agree)
                    const code = generateCode();
                    const map = rankedMode === 'clash' ? { modeId: 'clash_stage' } : pickRandomMap(actualTeamSize);

                    let host = a, guest = b;
                    if (b.elo > a.elo || (b.elo === a.elo && Math.random() > 0.5)) {
                        host = b;
                        guest = a;
                    }

                    const rejoinTokens = { host: uuid(), guest: uuid() };
                    rooms.set(code, {
                        host: host.socketId,
                        guest: guest.socketId,
                        hostUsername: host.username,
                        guestUsername: guest.username,
                        created: Date.now(),
                        ranked: true,
                        mapModeId: map.modeId,
                        teamSize: actualTeamSize,
                        rankedMode: rankedMode,
                        rejoinTokens,
                        _disconnected: null,
                        _matchStarted: false,
                        /* THE ROOM: both seats on screen for LOBBY_QUICK_COUNT_MS before the match starts */
                        _lobbyLive: true,
                        seats: { host: host.seat || null, guest: guest.seat || null },
                        ready: { host: true, guest: true },
                        _lobbyElo: { host: host.elo, guest: guest.elo },
                        _lobbyQueue: { host: { teamSize: host.teamSize, rankedMode: host.rankedMode }, guest: { teamSize: guest.teamSize, rankedMode: guest.rankedMode } }
                    });

                    const hostSocket = io.sockets.sockets.get(host.socketId);
                    const guestSocket = io.sockets.sockets.get(guest.socketId);

                    if (hostSocket) hostSocket.join(code);
                    if (guestSocket) guestSocket.join(code);

                    console.log(`[MM] Matched ${host.username} (${host.elo}) vs ${guest.username} (${guest.elo}) → Room ${code} on ${map.modeId} [${rankedMode}] (${actualTeamSize}v${actualTeamSize})`);

                    const _lobbyRoom = rooms.get(code);
                    const _lobbyState = lobbyPayload(_lobbyRoom, code);
                    if (hostSocket) {
                        hostSocket.emit('match-found', {
                            roomCode: code,
                            role: 'host',
                            opponent: guest.username,
                            opponentElo: guest.elo,
                            mapModeId: map.modeId,
                            teamSize: actualTeamSize,
                            rankedMode: rankedMode,
                            lobby: _lobbyState,
                            countdown: Math.round(LOBBY_QUICK_COUNT_MS / 1000)
                        });
                    }
                    if (guestSocket) {
                        guestSocket.emit('match-found', {
                            roomCode: code,
                            role: 'guest',
                            opponent: host.username,
                            opponentElo: host.elo,
                            mapModeId: map.modeId,
                            teamSize: actualTeamSize,
                            rankedMode: rankedMode,
                            lobby: _lobbyState,
                            countdown: Math.round(LOBBY_QUICK_COUNT_MS / 1000)
                        });
                    }

                    /* THE ROOM: the VS screen counts down, then room-full starts the match as before */
                    _lobbyRoom._lobbyFull = {
                        host: host.socketId,
                        guest: guest.socketId,
                        hostUsername: host.username,
                        guestUsername: guest.username,
                        ranked: true,
                        mapModeId: map.modeId,
                        teamSize: actualTeamSize,
                        rankedMode: rankedMode
                    };
                    lobbyCount(_lobbyRoom, code, LOBBY_QUICK_COUNT_MS);

                    break;
                }
            }
        }

        const indices = [...matched].sort((a, b) => b - a);
        for (const idx of indices) {
            q.splice(idx, 1);
        }
        if (indices.length) broadcastPlayerCount();   // THE ROOM: the paired seats left the queue
    }
}, 3000);

app.get('/api/queue-stats', limitRead, (req, res) => {
    // Per-queue breakdown so the filler-bot manager (bots.js) can tell whether a
    // real human is stuck waiting with nobody to play. `humans`/`bots` split lets
    // it summon exactly one filler per lonely queue and never bot-vs-bot.
    const now = Date.now();
    const stats = {};
    for (const key in queues) {
        const q = queues[key];
        let humans = 0, bots = 0, oldestHuman = Infinity, oldestHumanElo = null;
        for (const e of q) {
            if (e.isBot) { bots++; }
            else { humans++; if (e.joinedAt < oldestHuman) { oldestHuman = e.joinedAt; oldestHumanElo = e.elo; } }
        }
        stats[key] = {
            total: q.length,
            humans,
            bots,
            oldestHumanWaitMs: isFinite(oldestHuman) ? (now - oldestHuman) : 0,
            oldestHumanElo, // ELO of the longest-waiting human (the one a filler fills for)
        };
    }
    res.json({ queues: stats, rooms: rooms.size });
});

// ── FILLER-BOT ELO SYNC ────────────────────────────────────────────────
// Lets bots.js pin a bot account's ELO to within ±100 of the human it's about
// to fill for, so the match forms instantly and the human's ELO swing is fair.
// Gated by a shared secret (BOT_ADMIN_SECRET) so real players can't move their
// own rating; disabled entirely when the secret is unset.
app.post('/api/bot/sync-elo', limitEcon, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const secret = process.env.BOT_ADMIN_SECRET;
    if (!secret) {
        return res.status(503).json({ error: 'Bot admin not enabled (set BOT_ADMIN_SECRET).' });
    }
    if ((req.headers['x-bot-secret'] || '') !== secret) {
        return res.status(403).json({ error: 'Forbidden.' });
    }
    const { token, elo } = req.body || {};
    if (!token) {
        return res.status(401).json({ error: 'Token required.' });
    }
    let target = Math.round(Number(elo));
    if (!isFinite(target)) {
        return res.status(400).json({ error: 'Invalid elo.' });
    }
    target = Math.max(100, Math.min(4000, target));
    try {
        const player = await findPlayerByToken(token, 'id');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        await d1.execute('UPDATE players SET elo = ?1, peak_elo = MAX(peak_elo, ?1) WHERE id = ?2', [target, player.id]);
        res.json({ ok: true, elo: target });
    } catch (err) {
        console.error('[BOT] sync-elo error:', err.message);
        res.status(500).json({ error: 'Failed to sync elo.' });
    }
});

const authenticatedSockets = new Map();

// Sockets that have identified themselves as filler bots (via `bot-hello`).
// Used only to split humans-vs-bots in /api/queue-stats so bots.js can decide
// when a real human is stuck waiting. Has no effect on matchmaking itself.
const botSockets = new Set();

const USERNAME_RE = /^[A-Za-z0-9_]{2,16}$/;

app.post('/api/register', limitAuth, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured. Set CF_ACCOUNT_ID, CF_D1_DATABASE_ID, CF_API_TOKEN.' });
    }

    const { username } = req.body || {};
    if (!username || !USERNAME_RE.test(username)) {
        return res.status(400).json({ error: 'Invalid username. 2-16 chars, alphanumeric and underscores only.' });
    }

    try {
        await ensureMigrations();

        const existing = await d1.getOne('SELECT id FROM players WHERE username = ?1', [username]);
        if (existing) {
            return res.status(409).json({ error: 'Username already taken.' });
        }

        const id = uuid();
        const token = uuid();
        const tokenHash = hashToken(token);
        const starters = JSON.stringify(ECON.ACCT_STARTER_UNITS);

        // Only the hash is stored; the client keeps the plaintext token from
        // this response. The token column gets the '#'-tombstone (UNIQUE-safe).
        await d1.execute(
            'INSERT INTO players (id, username, token, token_hash, elo, peak_elo, wins, losses, total_games, gold, unlocked_units, free_tokens) VALUES (?1, ?2, ?3, ?4, 1200, 1200, 0, 0, 0, ?5, ?6, ?7)',
            [id, username, '#' + tokenHash, tokenHash, ECON.ACCT_STARTING_GOLD, starters, ECON.ACCT_FREE_TOKENS]
        );

        console.log(`[AUTH] Registered: ${username} (${id})`);
        res.json({
            id, token, username, elo: 1200, peakElo: 1200, wins: 0, losses: 0,
            gold: ECON.ACCT_STARTING_GOLD, unlockedUnits: ECON.ACCT_STARTER_UNITS.slice(), freeTokens: ECON.ACCT_FREE_TOKENS,
        });
    } catch (err) {
        console.error('[AUTH] Register error:', err.message);
        res.status(500).json({ error: 'Registration failed.' });
    }
});

app.post('/api/login', limitAuth, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }

    const { token } = req.body || {};
    if (!token) {
        return res.status(400).json({ error: 'Token required.' });
    }

    try {
        await ensureMigrations();
        const player = await findPlayerByToken(token,
            'id, username, elo, peak_elo, wins, losses, total_games, gold, unlocked_units, free_tokens');

        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }

        await d1.execute('UPDATE players SET last_seen = datetime(\'now\') WHERE id = ?1', [player.id]);

        const econ = await getOrBackfillEconomy(player);

        console.log(`[AUTH] Login: ${player.username} (${player.id})`);
        res.json({
            id: player.id,
            username: player.username,
            elo: player.elo,
            peakElo: player.peak_elo,
            wins: player.wins,
            losses: player.losses,
            totalGames: player.total_games,
            gold: econ.gold,
            unlockedUnits: econ.unlockedUnits,
            freeTokens: econ.freeTokens,
        });
    } catch (err) {
        console.error('[AUTH] Login error:', err.message);
        res.status(500).json({ error: 'Login failed.' });
    }
});

// ── ECONOMY ENDPOINTS ──────────────────────────────────────────────────
app.get('/api/economy/:id', limitEcon, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        await ensureMigrations();
        const token = req.headers['x-auth-token'] || req.query.token;
        // Resolve by token when supplied (authoritative); otherwise fall back to id.
        const player = token
            ? await findPlayerByToken(token, 'id, gold, unlocked_units, free_tokens')
            : await d1.getOne('SELECT id, gold, unlocked_units, free_tokens FROM players WHERE id = ?1', [req.params.id]);
        if (!player) {
            return res.status(404).json({ error: 'Player not found.' });
        }
        const econ = await getOrBackfillEconomy(player);
        res.json(econ);
    } catch (err) {
        console.error('[ECON] Get error:', err.message);
        res.status(500).json({ error: 'Failed to load economy.' });
    }
});

app.post('/api/economy/bank', limitEcon, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        await ensureMigrations();
        const { token, matchGold, mode, matchId } = req.body || {};
        if (!token) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        if (!ECON.ACCT_PVP_MODES.has(mode)) {
            return res.status(400).json({ error: 'Unrecognized PvP mode.' });
        }
        const player = await findPlayerByToken(token, 'id, gold, unlocked_units, free_tokens');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        let amt = Math.round(Number(matchGold));
        if (!isFinite(amt) || amt < 0) amt = 0;
        amt = Math.min(amt, ECON.ACCT_MATCH_GOLD_CAP); // server-enforced anti-cheat cap

        /* THE CHEAT GUARD: a ranked match (matchId) pays once, against the ticket the server wrote when IT recorded
           that match; anything else (VS-CPU, friendly) pays under the daily ceiling. */
        let ticketed = false;
        if (typeof matchId === 'string' && matchId) {
            const settling = rankedSettling.get(matchId);
            if (settling) { try { await Promise.race([settling, new Promise(r => setTimeout(r, 8000))]); } catch (e) {} }
            const r = await d1.execute('UPDATE match_payouts SET used = 1 WHERE player_id = ?1 AND match_id = ?2 AND used = 0', [player.id, matchId.slice(0, 64)]);
            ticketed = !!(r && r.meta && r.meta.changes);
        }
        if (!ticketed) {
            const room = await dailyRoom(player.id, 'cpu');
            if (amt > room) {
                if (matchId) console.warn(`[GUARD] ${player.id}: bank for match ${String(matchId).slice(0, 12)} with no server ticket — daily ceiling`);
                amt = room;
            }
            await dailyAdd(player.id, 'cpu', amt);
        }

        if (amt > 0) await d1.execute('UPDATE players SET gold = gold + ?1 WHERE id = ?2', [amt, player.id]);
        const updated = await d1.getOne('SELECT gold, unlocked_units, free_tokens FROM players WHERE id = ?1', [player.id]);
        res.json({
            gold: updated.gold,
            banked: amt,
            dailyLeft: ticketed ? undefined : await dailyRoom(player.id, 'cpu'),
            unlockedUnits: parseUnlocked(updated.unlocked_units),
            freeTokens: updated.free_tokens,
        });
    } catch (err) {
        console.error('[ECON] Bank error:', err.message);
        res.status(500).json({ error: 'Failed to bank Hazard Pay.' });
    }
});

app.post('/api/economy/purchase', limitEcon, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        await ensureMigrations();
        const { token, raceKey, useToken } = req.body || {};
        if (!token) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        if (!raceKey || !ECON.AVAILABLE_RACES.has(raceKey)) {
            return res.status(400).json({ error: 'Unknown unit.' });
        }
        const player = await findPlayerByToken(token, 'id, gold, unlocked_units, free_tokens');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        // Backfill starters first so a pre-economy account can purchase.
        await getOrBackfillEconomy(player);
        const fresh = await d1.getOne('SELECT id, gold, unlocked_units, free_tokens FROM players WHERE id = ?1', [player.id]);
        const unlocked = parseUnlocked(fresh.unlocked_units);
        if (unlocked.includes(raceKey)) {
            return res.status(409).json({ error: 'Already owned.' });
        }
        /* THE DEFEATED LEDGER (2026-09-20, the user: "a unit shouldn't become available for purchase until the player
           has defeated one in battle"): a non-starter is buyable only once the merged progress blob (data.js
           mergeProgressBlobs carries hq.defeated; the client's commit marks every enemy body that fell) names it. */
        if (!ECON.ACCT_STARTER_UNITS.includes(raceKey)) {
            let defeated = false;
            try {
                const prow = await d1.getOne('SELECT data FROM player_progress WHERE player_id = ?1', [player.id]);
                const prog = prow ? JSON.parse(prow.data) : null;
                const led = prog && prog.hq && prog.hq.defeated;
                defeated = !!(led && typeof led === 'object' && typeof led[raceKey] === 'string');
            } catch (e) { defeated = false; }
            if (!defeated) {
                return res.status(403).json({ error: 'Not yet on file — defeat one in battle first.' });
            }
        }
        const newUnlocked = JSON.stringify(unlocked.concat([raceKey]));

        let result;
        if (useToken && (fresh.free_tokens || 0) > 0) {
            // Atomic: guard on token availability AND the exact prior unlock list
            // so a double-click cannot redeem twice or double-add.
            result = await d1.execute(
                'UPDATE players SET free_tokens = free_tokens - 1, unlocked_units = ?1 WHERE id = ?2 AND free_tokens > 0 AND unlocked_units = ?3',
                [newUnlocked, player.id, fresh.unlocked_units]
            );
        } else {
            if ((fresh.gold || 0) < ECON.ACCT_UNIT_PRICE) {
                return res.status(402).json({ error: 'Insufficient Hazard Pay.' });
            }
            // Atomic: WHERE gold >= price prevents double-spend on concurrent clicks.
            result = await d1.execute(
                'UPDATE players SET gold = gold - ?1, unlocked_units = ?2 WHERE id = ?3 AND gold >= ?1 AND unlocked_units = ?4',
                [ECON.ACCT_UNIT_PRICE, newUnlocked, player.id, fresh.unlocked_units]
            );
        }
        const changes = result && result.meta ? (result.meta.changes || 0) : 0;
        if (!changes) {
            return res.status(409).json({ error: 'Purchase failed — please retry.' });
        }

        const updated = await d1.getOne('SELECT gold, unlocked_units, free_tokens FROM players WHERE id = ?1', [player.id]);
        console.log(`[ECON] ${player.id} unlocked "${raceKey}" via ${useToken ? 'token' : 'gold'} → gold=${updated.gold}, tokens=${updated.free_tokens}`);
        res.json({
            gold: updated.gold,
            unlockedUnits: parseUnlocked(updated.unlocked_units),
            freeTokens: updated.free_tokens,
        });
    } catch (err) {
        console.error('[ECON] Purchase error:', err.message);
        res.status(500).json({ error: 'Failed to complete purchase.' });
    }
});

// ── THE DISPENSARY (2026-09-20): spend Hazard Pay on goods (an atomic debit that
// refuses an overdraft) or refund it (a sell-back, a NEGATIVE amount, capped). The
// goods themselves live in the client's local bag (door.hq.bag, like the party);
// only the wallet is the server's. `reason` is logged, never trusted.
const SPEND_GOLD_CAP = 100000;   // the most one call may debit
const SPEND_REFUND_CAP = 1000;   // the most one call may credit back (a sell-back)
app.post('/api/economy/spend', limitEcon, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        await ensureMigrations();
        const { token, amount, reason } = req.body || {};
        if (!token) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        const amt = Math.round(Number(amount));
        if (!isFinite(amt) || amt === 0 || amt > SPEND_GOLD_CAP || amt < -SPEND_REFUND_CAP) {
            return res.status(400).json({ error: 'Bad amount.' });
        }
        const player = await findPlayerByToken(token, 'id, gold, unlocked_units, free_tokens');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        await getOrBackfillEconomy(player);
        let result;
        if (amt > 0) {
            // Atomic: WHERE gold >= amount refuses an overdraft and a double-click.
            result = await d1.execute('UPDATE players SET gold = gold - ?1, spent_total = spent_total + ?1 WHERE id = ?2 AND gold >= ?1', [amt, player.id]);
            const changes = result && result.meta ? (result.meta.changes || 0) : 0;
            if (!changes) {
                return res.status(402).json({ error: 'Insufficient Hazard Pay.' });
            }
        } else {
            /* THE CHEAT GUARD: a sell-back gives back what this account SPENT here (spent_total − refunded_total);
               beyond that only a small daily allowance (a found item sold), never free money */
            const want = -amt;
            const led = await d1.getOne('SELECT spent_total, refunded_total FROM players WHERE id = ?1', [player.id]);
            const back = Math.max(0, ((led && led.spent_total) | 0) - ((led && led.refunded_total) | 0));
            const fromSpent = Math.min(want, back);
            const extra = want - fromSpent;
            if (extra > 0 && extra > await dailyRoom(player.id, 'sell')) {
                console.warn(`[GUARD] ${player.id}: sell-back of ${want} refused (${back} spent to give back, daily allowance used up)`);
                return res.status(403).json({ error: 'Sell-back limit reached for today.' });
            }
            await d1.execute('UPDATE players SET gold = gold + ?1, refunded_total = refunded_total + ?2 WHERE id = ?3', [want, fromSpent, player.id]);
            await dailyAdd(player.id, 'sell', extra);
        }
        const updated = await d1.getOne('SELECT gold, unlocked_units, free_tokens FROM players WHERE id = ?1', [player.id]);
        console.log(`[ECON] ${player.id} ${amt > 0 ? 'spent' : 'refunded'} ${Math.abs(amt)} (${String(reason || '').slice(0, 40)}) → gold=${updated.gold}`);
        res.json({
            gold: updated.gold,
            spent: amt,
            unlockedUnits: parseUnlocked(updated.unlocked_units),
            freeTokens: updated.free_tokens,
        });
    } catch (err) {
        console.error('[ECON] Spend error:', err.message);
        res.status(500).json({ error: 'Failed to spend Hazard Pay.' });
    }
});

// ── ACHIEVEMENT PROGRESS ENDPOINTS (ACHIEVEMENTS_PLAN.md §7, Phase 5) ──
// Durability + multi-device continuity for profile.progress — NOT anti-
// cheat (§2.2 sets that expectation; a forged blob only pollutes the
// forger's own profile, and its payouts are bounded once-ever by the
// finite catalog). The blob is monotonic, so sync is one idempotent
// exchange: client pushes its full local blob, we merge (per-bucket max /
// per-record best / earliest-ts union), store, pay out what the merge
// newly unlocked (§4.7 — the client could only mirror those rewards
// locally), and return the merged blob + the authoritative wallet.

// Login-time / debugging pull of the stored blob.
app.get('/api/progress', limitProgress, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        await ensureMigrations();
        const token = req.headers['x-auth-token'] || req.query.token;
        if (!token) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        const player = await findPlayerByToken(token, 'id');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        const row = await d1.getOne('SELECT data, updated_at FROM player_progress WHERE player_id = ?1', [player.id]);
        let progress = null;
        if (row) { try { progress = JSON.parse(row.data); } catch {} }
        res.json({ progress, updatedAt: row ? row.updated_at : null });
    } catch (err) {
        console.error('[ACH] Progress get error:', err.message);
        res.status(500).json({ error: 'Failed to load progress.' });
    }
});

/* THE CHEAT GUARD (2026-11-18, mondo: "I don't want them to be able to edit their wallets"): a capture bounty and a
   daily find are paid per DATE, so a forged blob naming dates in the future (2099-01-01, -02, ...) printed new Hazard
   Pay on every sync. A date past tomorrow (UTC; tomorrow covers a clock ahead of UTC) is dropped before the merge, so
   nothing ever pays for a day that has not come yet. A real player never writes one. */
function dropFutureDays(progress) {
    const hq = progress && progress.hq;
    if (!hq || typeof hq !== 'object') return;
    const max = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
    const late = d => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}/.test(d) && d.slice(0, 10) > max;
    /* (11-18, plan C) and a bounty day older than a week is not taken in (a forged blob cannot back-fill 64 days) */
    const min = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
    if (hq.bounties && typeof hq.bounties === 'object') {
        Object.keys(hq.bounties).forEach(d => { if (late(d) || (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < min)) delete hq.bounties[d]; });
    }
    const taken = hq.finds && hq.finds.taken;
    if (taken && typeof taken === 'object') {
        Object.keys(taken).forEach(k => { if (late(taken[k])) delete taken[k]; });
    }
}
app.post('/api/progress/sync', limitProgress, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    if (!ACH.merge) {
        return res.status(503).json({ error: 'Progress sync unavailable.' });
    }
    try {
        await ensureMigrations();
        const { token, progress } = req.body || {};
        if (!token) {
            return res.status(401).json({ error: 'Authentication required.' });
        }
        if (!progress || typeof progress !== 'object' || Array.isArray(progress)) {
            return res.status(400).json({ error: 'progress blob required.' });
        }
        let rawLen;
        try { rawLen = JSON.stringify(progress).length; } catch {
            return res.status(400).json({ error: 'Unserializable progress blob.' });
        }
        // ~120KB at full 96-champ completion; anything past this is not a
        // real blob (the merge additionally hard-caps key counts).
        if (rawLen > 400000) {
            return res.status(400).json({ error: 'Progress blob too large.' });
        }
        const player = await findPlayerByToken(token, 'id');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }
        dropFutureDays(progress);

        const row = await d1.getOne('SELECT data FROM player_progress WHERE player_id = ?1', [player.id]);
        let stored = null;
        if (row) { try { stored = JSON.parse(row.data); } catch { stored = null; } }
        // merge() sanitizes both sides — with no (or unparseable) stored row
        // this still scrubs the client blob before it becomes the baseline.
        const merged = ACH.merge(stored, progress);
        await d1.execute(
            "INSERT INTO player_progress (player_id, data, updated_at) VALUES (?1, ?2, datetime('now')) "
            + 'ON CONFLICT(player_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at',
            [player.id, JSON.stringify(merged)]
        );

        // §4.7 reconciliation: tier gold for unlock keys the merge newly
        // added, one free token per newly-mastered champ. Only against an
        // existing baseline — the FIRST sync stores silently, so a veteran's
        // migration-seeded pre-unlocks (never paid client-side either) don't
        // arrive as a windfall. Idempotent: a key is only ever new once.
        let rewardGold = 0, rewardTokens = 0, findsGold = 0, bountyGold = 0;
        if (stored && ACH.computeRewards) {
            const r = ACH.computeRewards(stored, merged);
            rewardGold = r.gold || 0;
            rewardTokens = r.tokens || 0;
        }
        if (ACH.findsPay) {
            findsGold = Math.max(0, Math.round(Number(ACH.findsPay(stored, merged)) || 0));
            rewardGold += findsGold;
        }
        if (ACH.bountyPay) {
            bountyGold = Math.max(0, Math.round(Number(ACH.bountyPay(stored, merged)) || 0));
            rewardGold += bountyGold;
        }
        /* THE CHEAT GUARD: story + achievement gold pays under CHEAT_CAPS.sync a day; the rest waits in sync_owed and
           pays on the next days' syncs (an honest big first sync arrives over a few days, a forged one cannot print) */
        {
            const owedRow = await d1.getOne('SELECT sync_owed FROM players WHERE id = ?1', [player.id]);
            const due = rewardGold + ((owedRow && owedRow.sync_owed) | 0);
            const pay = Math.min(due, await dailyRoom(player.id, 'sync'));
            if (due !== rewardGold || pay !== rewardGold) {
                await d1.execute('UPDATE players SET sync_owed = ?1 WHERE id = ?2', [due - pay, player.id]);
                if (due - pay > 0) console.log(`[GUARD] ${player.id}: story gold ${due - pay} waits for the next days`);
            }
            await dailyAdd(player.id, 'sync', pay);
            rewardGold = pay;
        }
        if (rewardGold > 0 || rewardTokens > 0) {
            await d1.execute(
                'UPDATE players SET gold = gold + ?1, free_tokens = free_tokens + ?2 WHERE id = ?3',
                [rewardGold, rewardTokens, player.id]
            );
            console.log(`[ACH] ${player.id}: synced unlocks paid +${rewardGold}g (${findsGold}g Hazard Pay, ${bountyGold}g capture bounties), +${rewardTokens} token(s)`);
        }

        // Normalize through the starter backfill like the economy endpoints —
        // the client absorbs this wallet into its mirror, and a pre-economy
        // account's raw row would hand it an empty unlock list.
        const fresh = await d1.getOne('SELECT id, gold, unlocked_units, free_tokens FROM players WHERE id = ?1', [player.id]);
        const econ = await getOrBackfillEconomy(fresh, merged);
        res.json({
            progress: merged,
            rewardGold, rewardTokens,
            gold: econ.gold,
            unlockedUnits: econ.unlockedUnits,
            freeTokens: econ.freeTokens,
        });
    } catch (err) {
        console.error('[ACH] Progress sync error:', err.message);
        res.status(500).json({ error: 'Failed to sync progress.' });
    }
});

app.get('/api/player/:id', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }

    try {
        const player = await d1.getOne(
            'SELECT id, username, elo, peak_elo, wins, losses, total_games, created_at FROM players WHERE id = ?1',
            [req.params.id]
        );
        if (!player) {
            return res.status(404).json({ error: 'Player not found.' });
        }
        res.json({
            id: player.id,
            username: player.username,
            elo: player.elo,
            peakElo: player.peak_elo,
            wins: player.wins,
            losses: player.losses,
            totalGames: player.total_games,
            createdAt: player.created_at,
        });
    } catch (err) {
        res.status(500).json({ error: 'Failed to load player.' });
    }
});

app.get('/api/check-username/:username', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }

    const username = req.params.username;
    if (!USERNAME_RE.test(username)) {
        return res.json({ available: false, reason: 'Invalid format.' });
    }

    try {
        const existing = await d1.getOne('SELECT id FROM players WHERE username = ?1', [username]);
        res.json({ available: !existing });
    } catch (err) {
        res.status(500).json({ error: 'Check failed.' });
    }
});

app.get('/api/leaderboard', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const limit = Math.min(parseInt(req.query.limit) || 50, 100);
    try {
        const rows = await d1.getAll(
            'SELECT id, username, elo, peak_elo, wins, losses, total_games, created_at FROM players ORDER BY elo DESC LIMIT ?1',
            [limit]
        );
        res.json({
            players: rows.map((r, i) => ({
                rank: i + 1,
                id: r.id,
                username: r.username,
                elo: r.elo,
                peakElo: r.peak_elo,
                wins: r.wins,
                losses: r.losses,
                totalGames: r.total_games,
                createdAt: r.created_at,
            }))
        });
    } catch (err) {
        console.error('[API] Leaderboard error:', err.message);
        res.status(500).json({ error: 'Failed to load leaderboard.' });
    }
});

app.get('/api/matches', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const playerId = req.query.playerId;
    if (!playerId) {
        return res.status(400).json({ error: 'playerId required.' });
    }
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    try {
        const rows = await d1.getAll(
            `SELECT m.id, m.winner_id, m.loser_id, m.winner_elo_before, m.winner_elo_after,
                    m.loser_elo_before, m.loser_elo_after, m.team_size, m.map_mode_id,
                    m.duration_ms, m.created_at,
                    pw.username AS winner_name, pl.username AS loser_name
             FROM matches m
             LEFT JOIN players pw ON pw.id = m.winner_id
             LEFT JOIN players pl ON pl.id = m.loser_id
             WHERE m.winner_id = ?1 OR m.loser_id = ?1
             ORDER BY m.created_at DESC LIMIT ?2`,
            [playerId, limit]
        );
        res.json({
            matches: rows.map(m => {
                const isWinner = m.winner_id === playerId;
                return {
                    id: m.id,
                    result: isWinner ? 'win' : 'loss',
                    opponent: isWinner ? m.loser_name : m.winner_name,
                    opponentId: isWinner ? m.loser_id : m.winner_id,
                    eloBefore: isWinner ? m.winner_elo_before : m.loser_elo_before,
                    eloAfter: isWinner ? m.winner_elo_after : m.loser_elo_after,
                    eloDelta: isWinner
                        ? (m.winner_elo_after - m.winner_elo_before)
                        : (m.loser_elo_after - m.loser_elo_before),
                    teamSize: m.team_size,
                    mapModeId: m.map_mode_id,
                    durationMs: m.duration_ms,
                    createdAt: m.created_at,
                };
            })
        });
    } catch (err) {
        console.error('[API] Matches error:', err.message);
        res.status(500).json({ error: 'Failed to load matches.' });
    }
});

app.get('/api/player/:id/rank', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        const player = await d1.getOne(
            'SELECT elo FROM players WHERE id = ?1',
            [req.params.id]
        );
        if (!player) {
            return res.status(404).json({ error: 'Player not found.' });
        }

        const result = await d1.getOne(
            'SELECT COUNT(*) as rank FROM players WHERE elo > ?1',
            [player.elo]
        );
        res.json({ rank: (result ? result.rank : 0) + 1, elo: player.elo });
    } catch (err) {
        res.status(500).json({ error: 'Failed to get rank.' });
    }
});

app.post('/api/maps', limitMapWrite, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const token = req.headers['x-auth-token'];
    if (!token) {
        return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
        const player = await findPlayerByToken(token, 'id, username');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }

        const { name, description, mapJson } = req.body || {};
        if (!name || !mapJson) {
            return res.status(400).json({ error: 'name and mapJson required.' });
        }
        if (name.length > 40) {
            return res.status(400).json({ error: 'Name too long (max 40 chars).' });
        }
        if ((description || '').length > 200) {
            return res.status(400).json({ error: 'Description too long (max 200 chars).' });
        }

        let parsed;
        try {
            parsed = typeof mapJson === 'string' ? JSON.parse(mapJson) : mapJson;
        } catch {
            return res.status(400).json({ error: 'Invalid map JSON.' });
        }
        if (!parsed.w || !parsed.h || !parsed.grid) {
            return res.status(400).json({ error: 'Map JSON must have w, h, and grid.' });
        }

        const jsonStr = typeof mapJson === 'string' ? mapJson : JSON.stringify(mapJson);
        if (jsonStr.length > 500000) {
            return res.status(400).json({ error: 'Map data too large (max 500KB).' });
        }

        const countResult = await d1.getOne(
            'SELECT COUNT(*) as cnt FROM community_maps WHERE author_id = ?1',
            [player.id]
        );
        if (countResult && countResult.cnt >= 20) {
            return res.status(400).json({ error: 'Max 20 maps per player.' });
        }

        const teamSize = Math.max(1, Math.min(
            (parsed.spawns?.[1] || []).length,
            (parsed.spawns?.[2] || []).length
        ));

        const id = uuid();
        await d1.execute(
            `INSERT INTO community_maps (id, author_id, author_name, name, description, map_json, width, height, team_size)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)`,
            [id, player.id, player.username, name, description || '', jsonStr, parsed.w, parsed.h, teamSize]
        );

        console.log(`[MAPS] ${player.username} submitted map "${name}" (${parsed.w}x${parsed.h})`);
        res.json({ id, name });
    } catch (err) {
        console.error('[MAPS] Submit error:', err.message);
        res.status(500).json({ error: 'Failed to submit map.' });
    }
});

app.get('/api/maps', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const sort = req.query.sort || 'newest';
    const limit = Math.min(parseInt(req.query.limit) || 20, 50);
    const offset = parseInt(req.query.offset) || 0;

    let orderBy = 'created_at DESC';
    if (sort === 'popular') orderBy = 'plays DESC';
    if (sort === 'top_rated') orderBy = 'CASE WHEN rating_count >= 3 THEN CAST(rating_sum AS REAL)/rating_count ELSE 0 END DESC, rating_count DESC';
    if (sort === 'featured') orderBy = 'featured DESC, created_at DESC';

    try {
        const rows = await d1.getAll(
            `SELECT id, author_id, author_name, name, description, width, height, team_size,
                    plays, rating_sum, rating_count, featured, created_at
             FROM community_maps ORDER BY ${orderBy} LIMIT ?1 OFFSET ?2`,
            [limit, offset]
        );
        res.json({
            maps: rows.map(m => ({
                id: m.id,
                authorId: m.author_id,
                authorName: m.author_name,
                name: m.name,
                description: m.description,
                width: m.width,
                height: m.height,
                teamSize: m.team_size,
                plays: m.plays,
                rating: m.rating_count >= 1 ? (m.rating_sum / m.rating_count).toFixed(1) : null,
                ratingCount: m.rating_count,
                featured: !!m.featured,
                createdAt: m.created_at,
            }))
        });
    } catch (err) {
        console.error('[MAPS] Browse error:', err.message);
        res.status(500).json({ error: 'Failed to load maps.' });
    }
});

app.get('/api/maps/:id', limitRead, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    try {
        const m = await d1.getOne(
            `SELECT id, author_id, author_name, name, description, map_json, width, height, team_size,
                    plays, rating_sum, rating_count, featured, created_at
             FROM community_maps WHERE id = ?1`,
            [req.params.id]
        );
        if (!m) {
            return res.status(404).json({ error: 'Map not found.' });
        }

        await d1.execute('UPDATE community_maps SET plays = plays + 1 WHERE id = ?1', [m.id]);

        res.json({
            id: m.id,
            authorId: m.author_id,
            authorName: m.author_name,
            name: m.name,
            description: m.description,
            mapJson: m.map_json,
            width: m.width,
            height: m.height,
            teamSize: m.team_size,
            plays: m.plays + 1,
            rating: m.rating_count >= 1 ? (m.rating_sum / m.rating_count).toFixed(1) : null,
            ratingCount: m.rating_count,
            featured: !!m.featured,
            createdAt: m.created_at,
        });
    } catch (err) {
        console.error('[MAPS] Get map error:', err.message);
        res.status(500).json({ error: 'Failed to load map.' });
    }
});

app.post('/api/maps/:id/rate', limitMapWrite, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const token = req.headers['x-auth-token'];
    if (!token) {
        return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
        const player = await findPlayerByToken(token, 'id');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }

        const rating = parseInt(req.body.rating);
        if (!rating || rating < 1 || rating > 5) {
            return res.status(400).json({ error: 'Rating must be 1-5.' });
        }

        const mapId = req.params.id;
        const map = await d1.getOne('SELECT id, author_id FROM community_maps WHERE id = ?1', [mapId]);
        if (!map) {
            return res.status(404).json({ error: 'Map not found.' });
        }

        if (map.author_id === player.id) {
            return res.status(400).json({ error: 'Cannot rate your own map.' });
        }

        const existing = await d1.getOne(
            'SELECT rating FROM map_ratings WHERE map_id = ?1 AND player_id = ?2',
            [mapId, player.id]
        );

        if (existing) {
            const oldRating = existing.rating;
            await d1.execute(
                'UPDATE map_ratings SET rating = ?1 WHERE map_id = ?2 AND player_id = ?3',
                [rating, mapId, player.id]
            );

            await d1.execute(
                'UPDATE community_maps SET rating_sum = rating_sum + ?1 - ?2 WHERE id = ?3',
                [rating, oldRating, mapId]
            );
        } else {
            await d1.execute(
                'INSERT INTO map_ratings (map_id, player_id, rating) VALUES (?1, ?2, ?3)',
                [mapId, player.id, rating]
            );
            await d1.execute(
                'UPDATE community_maps SET rating_sum = rating_sum + ?1, rating_count = rating_count + 1 WHERE id = ?2',
                [rating, mapId]
            );
        }

        res.json({ ok: true, rating });
    } catch (err) {
        console.error('[MAPS] Rate error:', err.message);
        res.status(500).json({ error: 'Failed to rate map.' });
    }
});

app.delete('/api/maps/:id', limitMapWrite, async (req, res) => {
    if (!d1.isConfigured()) {
        return res.status(503).json({ error: 'Database not configured.' });
    }
    const token = req.headers['x-auth-token'];
    if (!token) {
        return res.status(401).json({ error: 'Authentication required.' });
    }

    try {
        const player = await findPlayerByToken(token, 'id');
        if (!player) {
            return res.status(401).json({ error: 'Invalid token.' });
        }

        const map = await d1.getOne(
            'SELECT id, author_id FROM community_maps WHERE id = ?1',
            [req.params.id]
        );
        if (!map) {
            return res.status(404).json({ error: 'Map not found.' });
        }
        if (map.author_id !== player.id) {
            return res.status(403).json({ error: 'Not your map.' });
        }

        await d1.execute('DELETE FROM map_ratings WHERE map_id = ?1', [map.id]);
        await d1.execute('DELETE FROM community_maps WHERE id = ?1', [map.id]);

        res.json({ ok: true });
    } catch (err) {
        console.error('[MAPS] Delete error:', err.message);
        res.status(500).json({ error: 'Failed to delete map.' });
    }
});

/* THE ROOM (PvP demo lobby): a page holds a counter socket (query ewc=1) for its whole life and a game socket while it is
   in a lobby or a match, so counting sockets counted each player in a room twice. Players online = the counter sockets
   (every socket when no page sends the flag yet); searching = the humans in the Quick Play queues, per queue too, so the
   hub can say "N searching" and Quick Play can say when nobody else is in the player's queue. */
function broadcastPlayerCount() {
    let count = 0;
    for (const s of io.sockets.sockets.values()) {
        if (s.handshake && s.handshake.query && s.handshake.query.ewc === '1') count++;
    }
    if (!count) count = io.engine.clientsCount;
    let searching = 0;
    const perQueue = {};
    for (const key in queues) {
        const humans = queues[key].filter(e => !e.isBot).length;
        if (humans) perQueue[key] = humans;
        searching += humans;
    }
    io.emit('player-count', { count, searching, queues: perQueue });
}

io.on('connection', (socket) => {
    console.log(`[IO] Connected: ${socket.id}`);

    broadcastPlayerCount();

    socket.on('authenticate', async (data, callback) => {
        if (!d1.isConfigured()) {
            if (callback) callback({ error: 'Database not configured.' });
            return;
        }
        const token = data && data.token;
        if (!token) {
            if (callback) callback({ error: 'Token required.' });
            return;
        }
        try {
            const player = await findPlayerByToken(token,
                'id, username, elo, peak_elo, wins, losses');
            if (!player) {
                if (callback) callback({ error: 'Invalid token.' });
                return;
            }
            authenticatedSockets.set(socket.id, {
                playerId: player.id,
                username: player.username,
                elo: player.elo,
            });
            console.log(`[AUTH] Socket ${socket.id} authenticated as ${player.username} (ELO ${player.elo})`);
            if (callback) callback({
                ok: true,
                id: player.id,
                username: player.username,
                elo: player.elo,
                peakElo: player.peak_elo,
                wins: player.wins,
                losses: player.losses,
            });
        } catch (err) {
            console.error('[AUTH] Socket auth error:', err.message);
            if (callback) callback({ error: 'Authentication failed.' });
        }
    });

    socket.on('create-room', (data, callback) => {
        const code = generateCode();
        const username = (data && data.username) || 'Player 1';
        const rejoinTokens = { host: uuid(), guest: uuid() };
        rooms.set(code, {
            host: socket.id,
            guest: null,
            hostUsername: username,
            guestUsername: null,
            created: Date.now(),
            rejoinTokens,
            _disconnected: null,
            _matchStarted: false,
            /* THE ROOM: seats, READY lamps and the countdown live here until room-full */
            _lobbyLive: true,
            seats: { host: (data && data.seat) ? lobbyCleanSeat(data.seat, username) : null, guest: null },
            ready: { host: false, guest: false }
        });
        socket.join(code);
        console.log(`[IO] Room ${code} created by ${username} (${socket.id})`);
        if (callback) callback({ code, rejoinToken: rejoinTokens.host });
        lobbyBroadcast(rooms.get(code), code);
    });

    /* THE ROOM: a seat's name, squad faces and team name (shown to both seats) */
    socket.on('lobby-seat', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found || !found.room._lobbyLive) return;
        if (!allowEvent(socket.id, 'lobby')) return;
        const { code, room } = found;
        const role = room.host === socket.id ? 'host' : 'guest';
        if (!room.seats) room.seats = { host: null, guest: null };
        room.seats[role] = lobbyCleanSeat(data, room[role + 'Username']);
        lobbyBroadcast(room, code);
    });

    /* THE ROOM: READY on or off; both on starts the server's countdown, either off stops it */
    socket.on('lobby-ready', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        if (!allowEvent(socket.id, 'lobby')) return;
        const { code, room } = found;
        if (!room._lobbyLive || room.ranked) return;
        const role = room.host === socket.id ? 'host' : 'guest';
        if (!room.ready) room.ready = { host: false, guest: false };
        room.ready[role] = !!(data && data.ready);
        if (!room.ready[role] && room._lobbyTimer) lobbyStopCount(room);
        lobbyMaybeGo(room, code);
        lobbyBroadcast(room, code);
    });

    socket.on('join-room', (data, callback) => {
        const code = (data && data.code) ? data.code.toUpperCase().trim() : '';
        const username = (data && data.username) || 'Player 2';
        const room = rooms.get(code);

        if (!room) {
            if (callback) callback({ error: 'Room not found.' });
            return;
        }
        if (room.guest || room.ranked) {
            if (callback) callback({ error: 'Room is full.' });
            return;
        }
        if (!room._lobbyLive) {
            if (callback) callback({ error: 'That match has already started.' });
            return;
        }

        room.guest = socket.id;
        room.guestUsername = username;
        socket.join(code);
        console.log(`[IO] ${username} (${socket.id}) joined room ${code}`);

        /* THE ROOM: the guest takes the P2 seat; the match waits for both READY lamps and the countdown (lobbyStart) */
        if (!room.seats) room.seats = { host: null, guest: null };
        room.seats.guest = (data && data.seat) ? lobbyCleanSeat(data.seat, username) : null;
        if (!room.ready) room.ready = { host: false, guest: false };
        room.ready.guest = false;

        if (callback) callback({ ok: true, rejoinToken: room.rejoinTokens.guest, lobby: lobbyPayload(room, code) });

        lobbyBroadcast(room, code);
    });

    socket.on('friendly-config', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        const { room } = found;

        if (room.host !== socket.id) return;
        /* THE ROOM: a changed rule clears both READY lamps (nobody starts on rules they did not see) */
        const _rulesChanged = room._lobbyLive && lobbyRulesKey(room.friendlyConfig) !== lobbyRulesKey(data);
        room.friendlyConfig = data;

        socket.to(found.code).emit('friendly-config', data);
        if (room._lobbyLive) {
            if (_rulesChanged && room.ready && (room.ready.host || room.ready.guest)) {
                room.ready = { host: false, guest: false };
                lobbyStopCount(room);
                io.to(found.code).emit('lobby-rules-changed', {});
            }
            lobbyBroadcast(room, found.code);
        }
    });

    // A filler bot (bots.js) announces itself right after connecting. We also
    // retro-tag any queue entry it already created, so ordering vs queue-join
    // never matters.
    socket.on('bot-hello', () => {
        botSockets.add(socket.id);
        for (const ts in queues) {
            for (const e of queues[ts]) {
                if (e.socketId === socket.id) e.isBot = true;
            }
        }
        console.log(`[MM] 🤖 ${socket.id} identified as filler bot`);
    });

    socket.on('queue-join', (data) => {
        const teamSize = (data && data.teamSize === 4) ? 4 : 5;   // THE ARENA SIZES (2026-10-17): 4v4 (10×10 / 12×12) or 5v5 (9×9 / 11×11), nothing else · 5v5 THE DEFAULT (2026-12-16): a join that names no size is 5v5
        const rankedMode = (data && data.rankedMode) || 'arena';

        const auth = authenticatedSockets.get(socket.id);
        const username = auth ? auth.username : ((data && data.username) || 'Player');
        const elo = auth ? auth.elo : ((data && typeof data.elo === 'number') ? data.elo : 1200);
        const playerId = auth ? auth.playerId : null;

        removeFromAllQueues(socket.id);

        const queueKey = teamSize + ':' + rankedMode;
        const q = getQueue(queueKey);
        q.push({
            socketId: socket.id,
            playerId: playerId,
            username: username,
            elo: elo,
            joinedAt: Date.now(),
            teamSize: teamSize,
            rankedMode: rankedMode,
            isBot: botSockets.has(socket.id),
            seat: (data && data.seat) ? lobbyCleanSeat(data.seat, username) : null   // THE ROOM: shown on the VS screen
        });

        console.log(`[MM] ${username} (ELO ${elo}${auth ? ' [verified]' : ''}${botSockets.has(socket.id) ? ' 🤖' : ''}) joined ${teamSize}v${teamSize} ${rankedMode} queue (${q.length} in queue)`);

        socket.emit('queue-status', {
            position: q.length,
            teamSize: teamSize,
            queueSize: q.length
        });
        broadcastPlayerCount();   // THE ROOM: the hub's "N searching"
    });

    socket.on('queue-leave', () => {
        const removed = removeFromAllQueues(socket.id);
        if (removed) {
            console.log(`[MM] ${socket.id} left queue`);
            broadcastPlayerCount();
        }
        socket.emit('queue-left', { ok: true });
    });

    socket.on('game-action', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        const { room, code } = found;
        if (!allowEvent(socket.id, 'game-action')) return;
        if (room._disconnected || room._recovery || (room._matchId && (!data || data.matchId !== room._matchId))) return;

        // Direction: only the GUEST ever emits game-action (the host applies
        // its own input locally and broadcasts state-sync). Anything else is
        // a spoofed/modified client.
        if (socket.id !== room.guest) {
            console.warn(`[GUARD] game-action from non-guest socket in room ${code} — dropped`);
            return;
        }

        // Turn ownership: the host's state-syncs told us whose turn it is,
        // and a handoff always reaches the server before the guest can act on
        // it — so a mutating action while activePlayer is 1 is out-of-turn.
        // Non-mutating UI mirroring (selectUnit/setTool/…) and forfeit stay
        // allowed at any time.
        const MUTATING = { clickTile: 1, engine: 1, triggerEndTurn: 1, useRosterItem: 1, recall: 1, quickMoveTowards: 1, armRepeat: 1 };
        const ls = room._lastState;
        if (data && MUTATING[data.type] && ls && ls.shotClockId != null && data.activationId !== ls.shotClockId) return;
        if (data && MUTATING[data.type] && ls && ls.phase === 'battle' && !ls.winner &&
            typeof ls.activePlayer === 'number' && ls.activePlayer !== 2) {
            console.warn(`[GUARD] out-of-turn '${data.type}' from guest in room ${code} — dropped`);
            replayWrite(room, { t: Date.now(), e: 'blocked', from: 'guest', reason: 'out-of-turn', type: data.type });
            return;
        }

        // Ownership hardening: forfeit/toggleAuto act on the SENDER, and in
        // this protocol only the guest (player 2) emits game-action — pin the
        // player field so a forged payload can't forfeit the host or flip the
        // host onto auto-play. (The host re-derives the sender too.)
        if (data && (data.type === 'forfeit' || data.type === 'toggleAuto')) {
            if (data.player !== 2) {
                console.warn(`[GUARD] '${data.type}' with forged player=${data.player} from guest in room ${code} — pinned to 2`);
            }
            data.player = 2;
        }

        replayWrite(room, { t: Date.now(), e: 'action', from: 'guest', data });
        socket.to(code).emit('game-action', data);
    });

    socket.on('state-sync', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        const { room, code } = found;
        if (!allowEvent(socket.id, 'state-sync')) return;

        // Only the HOST is authoritative — a guest emitting state-sync would
        // let a modified client overwrite the real match state.
        if (socket.id !== room.host) {
            console.warn(`[GUARD] state-sync from non-host socket in room ${code} — dropped`);
            return;
        }

        if (!data || (room._matchId && data._matchId !== room._matchId)) return;
        if (room._recovery && !matchDecided(data)) return;
        if (data && typeof data === 'object') {
            // Rematch: the host clears the winner and restarts. Re-arm the
            // room — forfeits count again and the rematch may report its own
            // ranked result — and start a fresh replay segment.
            if (room._matchEnded && !matchDecided(data) && data.phase) {
                // A snapshot alone is not rematch consent. Require requests
                // from both current seats and two live sockets; a result may
                // have retired the absent opponent's disconnect deadline.
                const votes = room._rematchVotes;
                if (room._disconnected || !votes || votes.host !== room.host ||
                    votes.guest !== room.guest || !io.sockets.sockets.has(room.host) ||
                    !io.sockets.sockets.has(room.guest)) return;
                room._rematchVotes = null;
                cancelRecovery(room);
                room._matchId = uuid();
                io.to(code).emit('match-generation', { matchId: room._matchId });
                clearDisconnectDeadlines(room);
                room._matchEnded = false;
                room._terminalSnapshot = null;
                room._outageAt = null;
                room._resultProcessed = false;
                room._hostPartyCheck = null;
                room._battleStartAt = null;
                room._turnMark = null;
                replayWrite(room, { t: Date.now(), e: 'rematch' });
                if (room._replay) room._replay.hasBaseline = false;
            }
            room._lastState = {
                activePlayer: data.activePlayer,
                shotClockId: data.shotClock && data.shotClock.activationId,
                phase: data.phase,
                winner: data.winner ?? null,
                round: data.round,
            };
            room._lastSyncAt = Date.now();
            /* THE CHEAT GUARD (plan D): the host's own team, read once from its snapshot, checked against its account */
            if (room.ranked && !room._hostPartyCheck && data.partyMeta && d1.isConfigured()) {
                const meta = Array.isArray(data.partyMeta) ? data.partyMeta[1] : data.partyMeta[1] || data.partyMeta['1'];
                const auth = authenticatedSockets.get(room.host);
                if (Array.isArray(meta) && meta.length && auth) {
                    const races = meta.map(m => m && m.race).filter(r => typeof r === 'string' && r);
                    room._hostPartyCheck = d1.getOne('SELECT unlocked_units FROM players WHERE id = ?1', [auth.playerId]).then(row => {
                        if (!row) return null;
                        const owned = new Set(parseUnlocked(row.unlocked_units).concat(ECON.ACCT_STARTER_UNITS));
                        const bad = races.filter(r => !owned.has(r));
                        if (bad.length) console.warn(`[GUARD] host ${auth.username} in room ${code} fielded unowned units: ${bad.join(', ')}`);
                        return bad;
                    }).catch(e => { console.warn('[GUARD] host party check failed:', e.message); return null; });
                }
            }
            // Battle-start stamp: server-side match duration + stall watchdog
            // arming both key off this, never off host-reported numbers.
            if (data.phase === 'battle' && !room._battleStartAt) {
                room._battleStartAt = Date.now();
            }
            // Turn timer bookkeeping: the mark refreshes whenever the active
            // player or round advances; a mark that never refreshes is a stall.
            if (data.phase === 'battle' && !matchDecided(data)) {
                const tm = room._turnMark;
                if (!tm || tm.activePlayer !== data.activePlayer || tm.round !== data.round) {
                    room._turnMark = { activePlayer: data.activePlayer, round: data.round, at: Date.now() };
                }
            }
            maybeReplaySnapshot(room, data);
            // Result bookkeeping must work even when replay recording is off.
            if (matchDecided(data)) {
                room._matchEnded = true;
                room._terminalSnapshot = { ...data, _matchId: room._matchId };
                delete room._terminalSnapshot._csum;
                room._outageAt = null;
                cancelRecovery(room);
                clearDisconnectDeadlines(room);
            }
            // Ranked outcome is DERIVED from this mirrored stream — the same
            // state the guest renders — not from the host's ranked-result claim.
            if (room.ranked && room._matchStarted && !room._resultProcessed
                && (data.winner === 1 || data.winner === 2)) {
                applyRankedElo(room, code, data.winner, 'state-sync');
            }
            // Host-stamped state checksum (online.js _ewStateChecksum): keep a
            // short seq→hash window so the guest's post-apply report (relay
            // 'state-checksum') can be compared below. The stamp itself is
            // STRIPPED before forwarding — the guest must recompute the hash
            // from its own applied state, not echo the host's.
            if (data._csumSeq != null && data._csum != null) {
                if (!room._csums) room._csums = new Map();
                room._csums.set(data._csumSeq, data._csum);
                for (const k of room._csums.keys()) {
                    if (room._csums.size <= 64) break; // insertion order ⇒ oldest first
                    room._csums.delete(k);
                }
                delete data._csum;
            }
        }
        socket.to(code).emit('state-sync', { ...data, _matchId: room._matchId });
    });

    socket.on('party-config', async (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        const { room } = found;
        if (!allowEvent(socket.id, 'party-config')) return;
        if (room._disconnected || room._recovery || (room._matchId && (!data || data.matchId !== room._matchId))) return;

        // Ranked guest parties get server-side validation before relay: clamp
        // every array to the match team size (a modified client could field
        // extra units) and verify the account actually OWNS each race it
        // fields — the client-side shop check is trivially bypassed.
        if (room.ranked && room.guest === socket.id && data && typeof data === 'object') {
            const ts = room.teamSize || 4;
            if (Array.isArray(data.builds) && data.builds.length > ts) data.builds = data.builds.slice(0, ts);
            if (Array.isArray(data.loadouts) && data.loadouts.length > ts) data.loadouts = data.loadouts.slice(0, ts);
            if (Array.isArray(data.meta) && data.meta.length > ts) data.meta = data.meta.slice(0, ts);

            const auth = authenticatedSockets.get(socket.id);
            if (auth && d1.isConfigured() && Array.isArray(data.meta)) {
                try {
                    const row = await d1.getOne('SELECT unlocked_units FROM players WHERE id = ?1', [auth.playerId]);
                    if (row) {
                        // Starters are an account floor even before backfill runs.
                        const owned = new Set(parseUnlocked(row.unlocked_units).concat(ECON.ACCT_STARTER_UNITS));
                        const illegal = data.meta
                            .map(m => m && m.race)
                            .filter(r => r && !owned.has(r));
                        if (illegal.length > 0) {
                            console.warn(`[GUARD] party-config with unowned units (${illegal.join(', ')}) from ${auth.username} in room ${found.code} — dropped`);
                            replayWrite(room, { t: Date.now(), e: 'blocked', from: 'guest', reason: 'unowned-units', races: illegal });
                            return;
                        }
                    }
                } catch (e) {
                    console.warn('[GUARD] party ownership check failed:', e.message);
                }
            }
        }

        if (rooms.get(found.code) !== room || findRoomBySocket(socket.id)?.room !== room ||
            room._disconnected || room._recovery || (room._matchId && data.matchId !== room._matchId)) return;

        // Loadouts are needed to reconstruct a match; they usually arrive
        // before match-started, so stash them until the replay file opens.
        const entry = {
            t: Date.now(), e: 'party-config',
            from: room.host === socket.id ? 'host' : 'guest',
            data,
        };
        if (room._replay) {
            replayWrite(room, entry);
        } else {
            (room._preMatchEvents = room._preMatchEvents || []).push(entry);
            if (room._preMatchEvents.length > 8) room._preMatchEvents.shift();
        }
        socket.to(found.code).emit('party-config', data);
    });

    socket.on('relay', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        if (!allowEvent(socket.id, 'relay')) return;
        if (found.room._matchId && (!data || data.matchId !== found.room._matchId)) return;

        // Guest state-checksum report (anomaly detection). The guest hashes
        // its applied state after each sync (online.js _ewStateChecksum) and
        // reports it here; compare against the host's stamp for that seq. A
        // mismatch means the guest's mirror diverged from what the host
        // serialized — a desync bug or a tampered client. LOG-ONLY (console
        // + replay 'anomaly' record) until the false-positive rate is known;
        // no forfeits. Consumed here — never forwarded to the other client.
        if (data && data.type === 'state-checksum') {
            if (socket.id !== found.room.guest) return; // only the guest reports
            const expected = found.room._csums ? found.room._csums.get(data.seq) : undefined;
            if (expected === undefined) return; // seq aged out of the window
            found.room._csums.delete(data.seq);
            if (expected !== data.csum) {
                const n = found.room._csumMismatches = (found.room._csumMismatches || 0) + 1;
                console.warn(`[GUARD] state-checksum mismatch in room ${found.code} (seq ${data.seq}, round ${data.round}): host ${expected} vs guest ${data.csum} — mismatch #${n}`);
                replayWrite(found.room, {
                    t: Date.now(), e: 'anomaly', kind: 'state-checksum',
                    seq: data.seq, round: data.round ?? null,
                    host: expected, guest: data.csum, count: n,
                });
            }
            return;
        }

        // Consent belongs to the authenticated room seat, not data.from.
        // Do not collect requests during play or while either seat is absent.
        if (data && data.type === 'rematch-request') {
            const room = found.room;
            if ((room._matchId && data.matchId !== room._matchId) || !room._matchEnded || room._disconnected || room._recovery ||
                !io.sockets.sockets.has(room.host) || !io.sockets.sockets.has(room.guest)) return;
            const role = socket.id === room.host ? 'host' : 'guest';
            if (!room._rematchVotes) room._rematchVotes = {};
            room._rematchVotes[role] = socket.id;
            data = { ...data, from: role === 'host' ? 1 : 2 };
        }

        // Only the small semantic relays matter for replays — the VFX /
        // floating-text / camera streams are re-derivable from the actions.
        const SEMANTIC = { 'rematch-request': 1, 'guest-locked': 1, 'host-locked': 1, 'pickup-response': 1 };
        if (data && SEMANTIC[data.type]) {
            replayWrite(found.room, {
                t: Date.now(), e: 'relay',
                from: found.room.host === socket.id ? 'host' : 'guest',
                data,
            });
        }
        socket.to(found.code).emit('relay', data);
    });

    socket.on('ranked-result', (data) => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        const { room, code } = found;

        if (room.host !== socket.id) return;
        if (!room.ranked) return;
        if (room._resultProcessed) return;
        if (!data || (data.winnerId !== 1 && data.winnerId !== 2)) return;

        // The host's claim must AGREE with the winner its own mirrored
        // state-sync stream reported. No mirrored winner yet → the
        // winner-carrying sync is still in flight; the state-sync handler
        // will record the ELO from the mirror, so nothing is lost by
        // ignoring the claim here. A contradicting claim is a forged result.
        const mirrored = room._lastState ? room._lastState.winner : null;
        if (mirrored !== data.winnerId) {
            if (mirrored === 1 || mirrored === 2) {
                console.warn(`[GUARD] ranked-result winner=${data.winnerId} contradicts mirrored state winner=${mirrored} in room ${code} — dropped`);
                replayWrite(room, {
                    t: Date.now(), e: 'blocked', from: 'host',
                    reason: 'result-mismatch', claimed: data.winnerId, mirrored,
                });
            }
            return;
        }
        applyRankedElo(room, code, data.winnerId, 'ranked-result');
    });

    socket.on('match-started', () => {
        const found = findRoomBySocket(socket.id);
        if (!found) return;
        found.room._matchStarted = true;
        // Snapshot both players' auth now: a disconnect-forfeit needs the
        // leaver's identity for ELO, but authenticatedSockets drops it the
        // moment the socket disconnects.
        if (!found.room._hostAuth) found.room._hostAuth = authenticatedSockets.get(found.room.host) || null;
        if (!found.room._guestAuth) found.room._guestAuth = authenticatedSockets.get(found.room.guest) || null;
        replayInit(found.room, found.code);
        console.log(`[IO] Room ${found.code} match started`);
    });

    socket.on('recovery-snapshot', data => {
        const found = findRoomBySocket(socket.id);
        if (!found || !allowEvent(socket.id, 'state-sync')) return;
        const { room, code } = found, r = room._recovery;
        if (!r || socket.id !== r.host || room.host !== r.host || room.guest !== r.guest ||
            !data || data.id !== r.id || data.matchId !== room._matchId || r.snapshot) return;
        const state = data.state;
        if (!state || !Array.isArray(state.units) || !state.phase || typeof data.checksum !== 'string') return;
        r.snapshot = state;
        r.checksum = data.checksum;
        io.to(r.guest).emit('recovery-snapshot', { id: r.id, matchId: room._matchId, state });
    });
    socket.on('recovery-applied', data => {
        const found = findRoomBySocket(socket.id);
        if (!found || !allowEvent(socket.id, 'state-sync')) return;
        const { room, code } = found, r = room._recovery;
        if (!r || socket.id !== r.guest || room.host !== r.host || room.guest !== r.guest ||
            !io.sockets.sockets.has(r.host) || !io.sockets.sockets.has(r.guest) ||
            !data || data.id !== r.id || data.matchId !== room._matchId || !r.snapshot) return;
        if (data.checksum !== r.checksum) return failRecovery(room, code, r,
            'The restored match did not match the host. Please return to the main menu.');
        r.guestApplied = true;
        io.to(r.host).emit('recovery-verify', { id: r.id, matchId: room._matchId });
    });
    socket.on('recovery-confirmed', data => {
        const found = findRoomBySocket(socket.id);
        if (!found || !allowEvent(socket.id, 'state-sync')) return;
        const { room, code } = found, r = room._recovery;
        if (!r || socket.id !== r.host || !r.guestApplied || !data || data.id !== r.id ||
            data.matchId !== room._matchId || !io.sockets.sockets.has(r.host) || !io.sockets.sockets.has(r.guest)) return;
        if (data.checksum !== r.checksum) return failRecovery(room, code, r,
            'The host changed during recovery. Please start a new match.');
        room._lastState = { activePlayer: r.snapshot.activePlayer, shotClockId: r.snapshot.shotClock && r.snapshot.shotClock.activationId, phase: r.snapshot.phase,
            winner: r.snapshot.winner ?? null, round: r.snapshot.round };
        cancelRecovery(room);
        const pausedMs = room._outageAt ? Date.now() - room._outageAt : 0;
        if (room._turnMark) room._turnMark.at += pausedMs;
        room._lastSyncAt = Date.now();
        room._outageAt = null;
        io.to(code).emit('recovery-complete', { id: r.id, matchId: room._matchId });
    });
    socket.on('recovery-retry', data => {
        const found = findRoomBySocket(socket.id);
        if (!found || !allowEvent(socket.id, 'state-sync')) return;
        const { room } = found, r = room._recovery;
        if (!r || !data || data.id !== r.id || data.matchId !== room._matchId) return;
        if (r.guestApplied) io.to(r.host).emit('recovery-verify', { id: r.id, matchId: room._matchId });
        else if (r.snapshot) io.to(r.guest).emit('recovery-snapshot', { id: r.id, matchId: room._matchId, state: r.snapshot });
        else io.to(r.host).emit('player-rejoined', { recoveryId: r.id, matchId: room._matchId });
    });
    socket.on('recovery-unavailable', data => {
        const found = findRoomBySocket(socket.id);
        if (!found || !allowEvent(socket.id, 'state-sync')) return;
        const r = found.room._recovery;
        if (r && socket.id === r.host && data && data.id === r.id && data.matchId === found.room._matchId)
            failRecovery(found.room, found.code, r, 'The host page lost its active match. Please start a new match.');
    });

    socket.on('rejoin-room', (data, callback) => {
        const code = data && typeof data.roomCode === 'string' ? data.roomCode.toUpperCase().trim() : '';
        const token = data && data.rejoinToken;
        const room = rooms.get(code);

        const role = room && room.rejoinTokens && typeof token === 'string'
            ? ['host', 'guest'].find(seat => room.rejoinTokens[seat] === token) : null;
        const dc = role && room._disconnected && room._disconnected[role];
        // A result retires grace deadlines, but the absent seat still owns its result.
        if (role && room._matchEnded && room._terminalSnapshot && !findRoomBySocket(socket.id) &&
            !io.sockets.sockets.has(room[role])) {
            room[role] = socket.id;
            if (room._postMatchTimer) { clearTimeout(room._postMatchTimer); room._postMatchTimer = null; }
            room._rematchVotes = null;   // a vote from before the drop was cast to the other socket
            socket.join(code);
            console.log(`[IO] ${role} rejoined room ${code} post-match as ${socket.id}`);
            if (typeof callback === 'function') callback({ ok: true, role, myPlayer: role === 'host' ? 1 : 2,
                matchId: room._matchId, result: room._terminalSnapshot });
            io.to(code).emit('result-rejoined', { matchId: room._matchId, role });
            return;
        }
        if (!dc || room._matchEnded || room._resultProcessed ||
            Date.now() >= dc.deadline || findRoomBySocket(socket.id)) {
            if (typeof callback === 'function') callback({ error: 'Room not found or invalid token.' });
            return;
        }

        if (dc.timer) clearTimeout(dc.timer);

        if (role === 'host') {
            room.host = socket.id;
        } else {
            room.guest = socket.id;
        }
        delete room._disconnected[role];
        if (room._holds) delete room._holds[role];
        const waiting = Object.values(room._disconnected)[0];
        if (!waiting) room._disconnected = null;

        socket.join(code);
        console.log(`[IO] ${role} rejoined room ${code} as ${socket.id}`);
        replayWrite(room, { t: Date.now(), e: 'rejoin', role });

        if (typeof callback === 'function') callback({
            ok: true, matchId: room._matchId, role, myPlayer: role === 'host' ? 1 : 2,
            waitingForOpponent: !!waiting,
            remainingSeconds: waiting ? Math.max(0, Math.ceil((waiting.deadline - Date.now()) / 1000)) : 0
        });

        // Connectivity is restored only after both seats are back. Snapshot
        // application acknowledgement remains a separate recovery step.
        if (!waiting) beginRecovery(room, code, role, socket.id);
    });

    // Leaving on purpose (the result screen's Main Menu): the next disconnect
    // closes a finished room at once instead of holding the seat (THE RESULT HOLD).
    socket.on('leave-room', () => { socket._ewLeaving = true; });

    socket.on('disconnect', () => {
        console.log(`[IO] Disconnected: ${socket.id}`);

        removeFromAllQueues(socket.id);

        broadcastPlayerCount();   // THE ROOM: after the queue drop, so "N searching" is already right

        authenticatedSockets.delete(socket.id);
        botSockets.delete(socket.id);
        _rateBuckets.delete(socket.id);

        const found = findRoomBySocket(socket.id);
        if (!found) return;

        const { code, room } = found;
        const role = room.host === socket.id ? 'host' : 'guest';

        // A new socket/session must consent again; queued old requests cannot
        // carry agreement across an outage or into the next match.
        room._rematchVotes = null;
        cancelRecovery(room);
        if (!room._outageAt) room._outageAt = Date.now();

        /* THE ROOM: leaving before the countdown ran out. A friendly guest frees the P2 seat and the host keeps the
           room and its code; a friendly host closes the room (the guest goes back to Friendly with a line saying so);
           in Quick Play the other seat goes back to searching. */
        if (!room._matchStarted && room._lobbyLive) {
            clearDisconnectDeadlines(room);
            lobbyStopCount(room);
            if (!room.ranked && role === 'guest') {
                room.guest = null;
                room.guestUsername = null;
                if (room.seats) room.seats.guest = null;
                room.ready = { host: !!(room.ready && room.ready.host), guest: false };
                room.rejoinTokens.guest = uuid();   // the next friend gets a fresh seat credential
                console.log(`[LOBBY] guest left room ${code} — the host keeps it`);
                socket.to(code).emit('lobby-left', { role });
                lobbyBroadcast(room, code);
                return;
            }
            console.log(`[LOBBY] ${role} left ${room.ranked ? 'Quick Play room' : 'room'} ${code} before the start — closing it`);
            socket.to(code).emit(room.ranked ? 'lobby-cancelled' : 'lobby-closed', { role, queue: room._lobbyQueue ? room._lobbyQueue[role === 'host' ? 'guest' : 'host'] : null });
            rooms.delete(code);
            return;
        }

        if (!room._matchStarted) {
            clearDisconnectDeadlines(room);
            socket.to(code).emit('player-disconnected', { role, reconnectable: false });
            rooms.delete(code);
            return;
        }

        // Match already decided (winner synced or ranked result processed):
        // a departure now is someone leaving the result screen, not a
        // forfeit. Close the room cleanly — postMatch tells the remaining
        // client to keep its result screen instead of reloading.
        // THE RESULT HOLD (PvP playtest 2026-11-09 B2): a seat that DROPS on
        // the result screen (a frozen weak PC misses the 60 s heartbeat, a
        // reload) keeps its result and the rematch for POST_MATCH_HOLD_MS:
        // rejoin-room hands it the terminal snapshot. The room closes at
        // once only when nobody is left, and a seat that leaves on purpose
        // (Main Menu) sends 'leave-room' first, which closes it at once.
        if (room._matchEnded || room._resultProcessed) {
            clearDisconnectDeadlines(room);
            const otherSeat = role === 'host' ? room.guest : room.host;
            const otherLive = !!(otherSeat && io.sockets.sockets.has(otherSeat));
            if (!otherLive || !room._terminalSnapshot || socket._ewLeaving) {
                if (room._postMatchTimer) clearTimeout(room._postMatchTimer);
                console.log(`[IO] ${role} left room ${code} post-match — closing room`);
                socket.to(code).emit('player-disconnected', { role, reconnectable: false, postMatch: true });
                replayEnd(room, 'closed');
                rooms.delete(code);
                return;
            }
            console.log(`[IO] ${role} dropped from room ${code} post-match — result kept ${POST_MATCH_HOLD_MS / 1000}s`);
            socket.to(code).emit('player-disconnected', { role, reconnectable: true, postMatch: true,
                remainingSeconds: Math.ceil(POST_MATCH_HOLD_MS / 1000) });
            if (room._postMatchTimer) clearTimeout(room._postMatchTimer);
            const leftId = socket.id;
            room._postMatchTimer = setTimeout(() => {
                room._postMatchTimer = null;
                if (rooms.get(code) !== room || room[role] !== leftId || !room._matchEnded) return;
                console.log(`[IO] ${role} never came back to room ${code} post-match — closing room`);
                io.to(code).emit('player-disconnected', { role, reconnectable: false, postMatch: true });
                replayEnd(room, 'closed');
                rooms.delete(code);
            }, POST_MATCH_HOLD_MS);
            return;
        }

        // A page that already said it is reloading (pagehide beacon / the boot
        // script, see holdSeat) starts with its longer hold.
        const now = Date.now();
        const held = room._holds && room._holds[role] > now ? room._holds[role] : 0;
        const deadline = Math.max(now + REJOIN_GRACE_MS, Math.min(now + RELOAD_HOLD_CAP_MS, held));
        console.log(`[IO] ${role} disconnected from room ${code} — ${Math.round((deadline - now) / 1000)}s rejoin window`);

        socket.to(code).emit('player-disconnected', { role, reconnectable: true,
            remainingSeconds: Math.ceil((deadline - now) / 1000) });
        replayWrite(room, { t: now, e: 'disconnect', role });

        if (!room._disconnected) room._disconnected = {};
        if (room._disconnected[role]) return; // duplicate notification cannot extend grace
        const pending = room._disconnected;
        const dc = pending[role] = { role, socketId: socket.id, at: now, deadline, timer: null };
        armDisconnectDeadline(room, code, pending, dc);
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`[Entropy Wars] Server running on port ${PORT}`);
    ensureMigrations()
        .then(backfillTokenHashes)
        .catch(err => console.error('[DB] boot migration failed:', err.message));
});


