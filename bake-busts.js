#!/usr/bin/env node
/* bake-busts.js — THE BUSTS (repo tooling, 2026-12-25): the big cut-out figures of the battle panel's face-off (hud.js DeckBust).
   Every unit's own 3D model stands on the game's stage (EWCharViewer) in a browser and is photographed from both sides, on black
   and on white; the two give a clean see-through edge. Nothing is drawn by hand: a changed model = shoot its keys again.
     node bake-busts.js --out <dir> [--only "clown:male,golem:male"] [--shard 0/2] [--force] [--restart 40]
     node bake-busts.js --out <dir> --sheet          contact sheets of what is there (<dir>/sheets/*.jpg), to look at
     node bake-busts.js --out <dir> --pack           writes sprites.js RACE_BUSTS and prints the --put line
   <out>/<race>_<gender>_<r|l>.webp: r looks to the screen's right (the caster), l to its left (the target).
   Needs npm start (a FRESH checkout) and playwright. Framing that a body needs of its own = FRAMES below.
   Notes: docs/notes/ui-menus-audio.md "THE FACE-OFF". */
'use strict';
const path = require('path'), fs = require('fs');
const REPO = __dirname, PORT = +(process.env.PORT || 3000), SIZE = 720, YAW = 0.45;
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i < 0 ? d : (process.argv[i + 1] && !/^--/.test(process.argv[i + 1]) ? process.argv[i + 1] : true); };
const OUT = path.resolve(arg('out', 'shots/busts'));
const FORCE = !!arg('force', false), RESTART = +arg('restart', 40) || 40, SHARD = String(arg('shard', '0/1')).split('/').map(Number);
const ONLY = typeof arg('only', '') === 'string' && arg('only', '') ? arg('only').split(',').map(s => s.trim()) : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const fileOf = (key, side) => key.replace(/[ :]/g, '_') + '_' + side + '.webp';
fs.mkdirSync(OUT, { recursive: true });

/* a body the standard photo (half the body's height, the head near the top) does not fit: { frame, drop, yaw } */
const FRAMES = JSON.parse(fs.existsSync(path.join(OUT, 'frames.json')) ? fs.readFileSync(path.join(OUT, 'frames.json'), 'utf8') : '{}');

async function open() {
  const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.newContext({ viewport: { width: 640, height: 640 }, ignoreHTTPSErrors: true })).newPage();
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
  if (ONLY) keys = keys.filter(k => ONLY.includes(k));
  keys = keys.filter((k, i) => i % SHARD[1] === SHARD[0]);
  if (!FORCE) keys = keys.filter(k => !fs.existsSync(path.join(OUT, fileOf(k, 'l'))));
  console.log('[busts]', keys.length, 'to shoot');
  let since = 0, n = 0; const tries = {};
  for (let i = 0; i < keys.length; i++) {
    const key = keys[i], [race, gender] = key.split(':');
    if (since >= RESTART) { await browser.close().catch(() => {}); ({ browser, page } = await open()); since = 0; }
    try {
      await page.evaluate(([r, g]) => { document.getElementById('bustHost').className = ''; return window.EWCharViewer.mount(document.getElementById('bustHost'), r, g); }, [race, gender]);
      let ready = false;
      for (let t = 0; t < 120; t++) { const s = await page.evaluate(() => [/ew-cv-ready/.test(document.getElementById('bustHost').className), EWCharViewer.hasClips()]); if (s[0] && s[1]) { ready = true; break; } if (s[0] && t > 50) { ready = true; break; } await sleep(400); }
      if (!ready) throw new Error('never ready');
      await sleep(3200);
      const f = Object.assign({ frame: 0.5, drop: 0.09, yaw: YAW }, FRAMES[key] || FRAMES[race] || {});
      const shots = await page.evaluate(async ([f, size]) => {
        const P = HTMLCanvasElement.prototype, was = P.toDataURL, out = [];
        const px = async u => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, size, size); return [c, x, x.getImageData(0, 0, size, size)]; };
        for (const yaw of [f.yaw, -f.yaw]) {
          let two;
          P.toDataURL = function () { return was.call(this, 'image/png'); };
          try { two = [0, 0xffffff].map(bg => window.EWCharViewer.snapshot({ w: size, h: size, frame: f.frame, drop: f.drop, yaw, bg })); } finally { P.toDataURL = was; }
          if (!two[0] || !two[1]) return null;
          const [c, x, k] = await px(two[0]), w = (await px(two[1]))[2], a = k.data, b = w.data;
          for (let i = 0; i < a.length; i += 4) {
            const al = Math.max(0, Math.min(255, 255 - ((b[i] - a[i]) + (b[i + 1] - a[i + 1]) + (b[i + 2] - a[i + 2])) / 3));
            for (let j = 0; j < 3; j++) a[i + j] = Math.min(255, a[i + j] * 255 / Math.max(1, al));
            a[i + 3] = al < 6 ? 0 : al;
          }
          x.putImageData(k, 0, 0);
          out.push(c.toDataURL('image/webp', 0.86));
        }
        return out;
      }, [f, SIZE]);
      if (!shots) throw new Error('no snapshot');
      ['r', 'l'].forEach((s, j) => fs.writeFileSync(path.join(OUT, fileOf(key, s)), Buffer.from(shots[j].split(',')[1], 'base64')));
      n++; since++;
      if (n % 10 === 0) console.log('[busts]', n + '/' + keys.length);
    } catch (e) {
      const m = String(e && e.message || e); console.log('  FAILED', key, m.slice(0, 140));
      if (/crash|closed|Target/i.test(m)) { await browser.close().catch(() => {}); ({ browser, page } = await open()); since = 0; if (!tries[key]) { tries[key] = 1; i--; } }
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
  const f = path.join(REPO, 'sprites.js'), src = fs.readFileSync(f, 'utf8');
  const row = "const RACE_BUSTS = '" + all.join(' ').replace(/([a-z_]+)_(female|male)/g, (m, r, g) => r + (g === 'male' ? '.m' : '.f')) + "';";
  if (!/const RACE_BUSTS = '[^']*';/.test(src)) throw new Error('sprites.js has no RACE_BUSTS row');
  fs.writeFileSync(f, src.replace(/const RACE_BUSTS = '[^']*';/, row));
  console.log(all.length, 'units in sprites.js RACE_BUSTS');
  fs.writeFileSync(path.join(OUT, 'put.txt'), all.flatMap(k => ['r', 'l'].map(s => path.join(OUT, k + '_' + s + '.webp') + ' Assets/characters/busts/' + k + '_' + s + '.webp')).join(' '));
  console.log('upload: node sync-zip.js --put $(cat ' + path.join(OUT, 'put.txt') + ')');
}
(arg('pack', false) ? Promise.resolve().then(pack) : arg('sheet', false) ? sheet() : shoot()).then(() => process.exit(0), e => { console.error(e); process.exit(1); });
