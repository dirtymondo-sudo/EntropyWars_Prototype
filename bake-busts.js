#!/usr/bin/env node
/* bake-busts.js — THE BUSTS (repo tooling, 2026-12-25): every unit as a big cut-out picture, both ways round (mondo: "can you still
   take those 3d pictures in the background"). Read by hud.js THE FIGURES (Settings > Battle Preview > 3D Characters); its FO_WHOLE = the `full` rows below.
   THE SOFT PHOTO (2026-12-26): even light, close to the paint alone (three-renderer.js _figSoftly).
   Every unit's own 3D model stands on the game's stage (EWCharViewer) in a browser and is photographed from both sides, on black
   and on white; the two give a clean see-through edge. Nothing is drawn by hand: a changed model = shoot its keys again.
     node bake-busts.js --out <dir> [--only "clown:male,golem" | framed] [--shard 0/2] [--force] [--restart 40]
     node bake-busts.js --out <dir> --sheet          contact sheets of what is there (<dir>/sheets/*.jpg), to look at
     node bake-busts.js --out <dir> --pack           writes the upload list and prints the --put line
   <out>/<race>_<gender>_<r|l>.webp: r looks to the screen's right (the caster), l to its left (the target).
   Needs npm start (a FRESH checkout) and playwright. Framing that a body needs of its own = FRAMES below.
   Notes: docs/notes/ui-menus-audio.md "THE FACE-OFF". */
'use strict';
const path = require('path'), fs = require('fs');
const REPO = __dirname, PORT = +(process.env.PORT || 3000), SIZE = 936, WIDE = 1.3, YAW = 0.45;   // WIDE: the photo reaches past the body's frame, so the screen can feather its edge (styles-base.css .fo-fig)
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !/^--/.test(process.argv[i + 1]) ? process.argv[i + 1] : true); };
const OUT = path.resolve(arg('out', 'shots/busts'));
const FORCE = !!arg('force', false), RESTART = +arg('restart', 40) || 40, SHARD = String(arg('shard', '0/1')).split('/').map(Number);
const ONLY = typeof arg('only', '') === 'string' && arg('only', '') ? arg('only').split(',').map(s => s.trim()) : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileOf = (key, side) => key.replace(/[ :]/g, '_') + '_' + side + '.webp';
fs.mkdirSync(OUT, { recursive: true });

/* a body the standard photo (half the body's height, the head near the top) does not fit: a wider `frame` for tall hats, horns,
   halos and big heads; `full` = the whole body, found by a wide first photo and cropped to it. <out>/frames.json adds to or beats these. */
const FRAMES = {};
for (const k of ['boltzmann_brain', 'chess piece', 'cursed tv', 'demiurge', 'dreameater', 'honda civic', 'monster truck', 'hollow', 'hydra', 'janus', 'jellyfish', 'jellyfish ufo:female',
  'mammoth', 'occulus', 'ouroboros', 'saturn', 'seraph', 'seraphim', 'starfish', 'tangram', 'unicorn', 'virus', 'voidweaver', 'kraken', 'deep sea fish', 'snowman', 'loch ness monster']) FRAMES[k] = { full: 1 };
for (const [f, l] of [[0.58, 'archon,pope,scarecrow,goatman,halfdemon:male,skeleton,samurai slug,moth queen,astronaut,harpy,origami girl'],
  [0.64, 'angel:male,glass saint,rabbit,demon:male,wendigo,bunny girl,mothman,gnome,mantid,wizard:male,topiary,tree person,artist,sophia:male,fallen angel:male,ghost:male,mech:male,sharkman'],
  [0.72, 'claymation:male,machine elves,jack o lantern,abomination'], [0.85, 'kaiju,tarotdactyl,dragon,dinosaur']]) for (const k of l.split(',')) FRAMES[k] = { frame: f };
FRAMES['chess piece'].hard = 1;   // no paint at all, one plain colour: it needs the stage's light for its form
if (fs.existsSync(path.join(OUT, 'frames.json'))) Object.assign(FRAMES, JSON.parse(fs.readFileSync(path.join(OUT, 'frames.json'), 'utf8')));
const _nk = k => k.replace(/_/g, ' ');
for (const k of Object.keys(FRAMES)) FRAMES[_nk(k)] = FRAMES[k];

async function open() {
  const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.newContext({ viewport: { width: 256, height: 256 }, ignoreHTTPSErrors: true })).newPage();
  page.on('pageerror', e => console.log('  pageerror', String(e.message).slice(0, 160)));
  await page.addInitScript(() => { window.EW_DISABLE_DOOR_IDENT = true; window.EW_NO_MENU_SCENE = true; window.EW_NO_TITLE_WARM = true;
    try { localStorage.setItem('ew_hq', 'off'); localStorage.setItem('ew_menu3d', 'off'); } catch (e) {} });
  await page.goto('http://localhost:' + PORT + '/?nohq&nomenu3d', { waitUntil: 'commit' });
  for (let i = 0; i < 200; i++) { if (await page.evaluate(() => document.readyState === 'complete' && !!window.EWCharViewer && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await page.evaluate(() => { const h = document.createElement('div'); h.id = 'bustHost'; h.style.cssText = 'position:fixed;inset:0;z-index:2147483647'; document.body.appendChild(h); });
  return { browser, page };
}

async function shoot() {
  let { browser, page } = await open();
  let keys = await page.evaluate(() => { const o = []; for (const r in RACE_MODELS_3D) for (const g of ['male', 'female']) if (RACE_MODELS_3D[r][g]) o.push(r + ':' + g); return o; });
  if (ONLY) keys = keys.filter(k => ONLY.includes(k) || ONLY.includes(k.split(':')[0]) || (ONLY[0] === 'framed' && (FRAMES[_nk(k)] || FRAMES[_nk(k.split(':')[0])])));
  keys = keys.filter((k, i) => i % SHARD[1] === SHARD[0]);
  if (!FORCE) keys = keys.filter(k => !fs.existsSync(path.join(OUT, fileOf(k, 'l'))));
  console.log('[busts]', keys.length, 'to shoot');
  let since = 0, n = 0; const tries = {};
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i], [race, gender] = key.split(':');
    if (since >= RESTART) { await browser.close().catch(() => {}); ({ browser, page } = await open()); since = 0; }
    const tm = Date.now();
    try {
      await page.evaluate(([r, g]) => { document.getElementById('bustHost').className = ''; return window.EWCharViewer.mount(document.getElementById('bustHost'), r, g); }, [race, gender]);
      let ready = false;
      for (let t = 0; t < 120; t++) { const s = await page.evaluate(() => [/ew-cv-ready/.test(document.getElementById('bustHost').className), EWCharViewer.hasClips()]); if (s[0] && s[1]) { ready = true; break; } if (s[0] && t > 50) { ready = true; break; } await sleep(400); }
      if (!ready) throw new Error('never ready');
      await sleep(3200);
      const f = Object.assign({ frame: 0.5, drop: 0.09, yaw: YAW }, FRAMES[_nk(key)] || FRAMES[_nk(race)] || {});
      const t0 = Date.now(), shots = await page.evaluate(async ([f, size, WIDE]) => {
        const P = HTMLCanvasElement.prototype, was = P.toDataURL, out = [];
        const px = async (u, cut, bg) => { const im = u, c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
          x.imageSmoothingQuality = 'high'; if (cut) { x.fillStyle = bg; x.fillRect(0, 0, size, size); x.drawImage(im, cut[0], cut[1], cut[2], cut[2], 0, 0, size, size); } else x.drawImage(im, 0, 0, size, size); return [c, x, x.getImageData(0, 0, size, size)]; };
        for (const yaw of [f.yaw, -f.yaw]) {
          let two;
          let cut = null;
          const snap = (o, n) => { P.toDataURL = function () { const k = document.createElement('canvas'); k.width = this.width; k.height = this.height; k.getContext('2d', { willReadFrequently: true }).drawImage(this, 0, 0); return k; };   /* the picture itself, no PNG in between */
            try { return [0, 0xffffff].map(bg => window.EWCharViewer.snapshot(Object.assign({ w: n, h: n, yaw, bg, soft: !f.hard }, o))); } finally { P.toDataURL = was; } };
          /* the box of what is drawn, in parts of the picture (0..1) */
          const box = async t => { const p = (await px(t[0]))[2].data, q = (await px(t[1]))[2].data; let x0 = size, x1 = 0, y0 = size, y1 = 0;
            for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const i = (y * size + x) * 4; if (q[i] - p[i] < 200) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } return [x0 / size, x1 / size, y0 / size, y1 / size]; };
          if (f.full) {
            /* THE WHOLE BODY: a wide photo finds it, a second one stands as close as that allows (always centred on the stage), the square is cut out */
            const W = 5, wide = await box(snap({ span: [0.5 - W / 2, 0.5 + W / 2] }, size)); if (wide[1] <= wide[0]) return null;
            const top = 0.5 + W * (0.5 - wide[2]), bot = 0.5 + W * (0.5 - wide[3]), mid = (top + bot) / 2, half = Math.max((top - bot) / 2, W * Math.max(0.5 - wide[0], wide[1] - 0.5)) * 1.08;
            const n = size * 2; two = snap({ span: [mid - half, mid + half] }, n);
            const b = await box(two), m = Math.max(b[1] - b[0], b[3] - b[2]) * 1.05, cx = (b[0] + b[1]) / 2, cy = (b[2] + b[3]) / 2;
            cut = [(cx - m / 2) * n, (cy - m / 2) * n, m * n];
          } else two = snap({ frame: f.frame * WIDE, drop: f.drop }, Math.round(size * 1.5));   // (half as big again, scaled down: smooth lines and paint)
          if (!two[0] || !two[1]) return null;
          const [c, x, k] = await px(two[0], cut, '#000'), w = (await px(two[1], cut, '#fff'))[2], a = k.data, b = w.data;
          for (let i = 0; i < a.length; i += 4) {
            const al = Math.max(0, Math.min(255, 255 - ((b[i] - a[i]) + (b[i + 1] - a[i + 1]) + (b[i + 2] - a[i + 2])) / 3));
            for (let j = 0; j < 3; j++) a[i + j] = Math.min(255, a[i + j] * 255 / Math.max(1, al));
            a[i + 3] = al < 6 ? 0 : al;
          }
          x.putImageData(k, 0, 0);
          let seen = 0; for (let i = 3; i < a.length; i += 4) if (a[i] > 128) seen++;
          if (seen < a.length / 4 * 0.01 || seen > a.length / 4 * 0.97) return null;   // nothing stood there yet, or the canvas read back black: not a picture (a fresh browser tries again)
          out.push(c.toDataURL('image/webp', 0.86));
        }
        return out;
      }, [f, SIZE, WIDE]);
      if (!shots) throw new Error('no snapshot');
      if (process.env.TIMES) console.log('  ', key, 'load', t0 - tm, 'photo', Date.now() - t0);
      ['r', 'l'].forEach((s, j) => fs.writeFileSync(path.join(OUT, fileOf(key, s)), Buffer.from(shots[j].split(',')[1], 'base64')));
      n++; since++;
      if (n % 10 === 0) console.log('[busts]', n + '/' + keys.length);
    } catch (e) {
      const m = String(e && e.message || e); console.log('  FAILED', key, m.slice(0, 140));
      if (/crash|closed|Target|no snapshot/i.test(m)) { await browser.close().catch(() => {}); ({ browser, page } = await open()); since = 0; }
      if (!tries[key]) { tries[key] = 1; i--; }
    }
  }
  console.log('[busts] done', n); await browser.close();
}

async function sheet() {
  const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage({ viewport: { width: 1800, height: 1200 } });
  const only = typeof arg('sheet') === 'string' ? new RegExp(arg('sheet')) : null;
  const files = fs.readdirSync(OUT).filter(f => /_l\.webp$/.test(f) && (!only || only.test(f))).sort(), per = 54;
  fs.mkdirSync(path.join(OUT, 'sheets'), { recursive: true });
  for (let s = 0; s * per < files.length; s++) {
    await page.setContent('<body style="margin:0;background:#5d6a62;display:grid;grid-template-columns:repeat(9,200px);font:13px sans-serif;color:#fff">' + files.slice(s * per, (s + 1) * per).map(f =>
      '<div style="height:200px;position:relative;overflow:hidden;outline:1px solid #0004"><img style="width:200px" src="data:image/webp;base64,' + fs.readFileSync(path.join(OUT, f)).toString('base64') + '"><b style="position:absolute;left:3px;bottom:2px;text-shadow:0 0 3px #000">' + f.replace('_l.webp', '') + '</b></div>').join(''));
    await page.waitForTimeout(400);
    await page.screenshot({ path: path.join(OUT, 'sheets', 'sheet' + s + '.jpg'), type: 'jpeg', quality: 80 });
  }
  console.log(files.length, 'busts'); await browser.close();
}

function pack() {
  const all = fs.readdirSync(OUT).filter(f => /_l\.webp$/.test(f)).map(f => f.replace('_l.webp', '')).sort();
  console.log(all.length, 'units');
  fs.writeFileSync(path.join(OUT, 'put.txt'), all.flatMap(k => ['r', 'l'].map(s => path.join(OUT, k + '_' + s + '.webp') + ' Assets/characters/busts2/' + k + '_' + s + '.webp')).join(' '));
  console.log('upload: node sync-zip.js --put $(cat ' + path.join(OUT, 'put.txt') + ')');
}
(arg('pack', false) ? Promise.resolve().then(pack) : arg('sheet', false) ? sheet() : shoot()).then(() => process.exit(0), e => { console.error(e); process.exit(1); });
