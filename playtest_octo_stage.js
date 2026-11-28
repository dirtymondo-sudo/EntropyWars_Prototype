// playtest_octo_stage.js — THE LIVING HAIR, close up (2026-11-28; repo-only dev tooling, never uploaded to R2). The party builder's 3D
// stage (EWCharViewer) with the Octopus Girl on it; each hair act of three-renderer.js THE LIVING HAIR is looped by
// `window.__ewHairAct` and shot at several moments, from the front and the side. Needs the server (npm start).
//   TAG=a ACTS=lash,reel,punch,ink,embrace,medusa node playtest_octo_stage.js   -> shots/octo/stage_<TAG>_<act>_<view>_<n>.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'octo'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a';
const ACTS = (process.env.ACTS || 'lash,reel,punch,ink,embrace,medusa').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(__dirname, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/EW BUILD|sway failed/i.test(t) || (m.type() === 'error' && !/Failed to load resource|ERR_|Raycaster/.test(t))) console.log('CON', t.slice(0, 260)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/' + (process.env.GPU ? '?ew_gpu=' + process.env.GPU : ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.EWCharViewer && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'wrStage'; d.style.cssText = 'position:fixed;left:190px;top:0;width:900px;height:900px;z-index:2147483000;background:#2b2f36'; document.body.appendChild(d); });
  const shot = async (name) => { await page.screenshot({ path: `${OUT}/stage_${TAG}_${name}.png`, clip: { x: 190, y: 0, width: 900, height: 900 } }); console.log('SHOT', name); };
  const turn = async (dx) => { await page.mouse.move(640, 450); await page.mouse.down(); for (let k = 1; k <= 10; k++) await page.mouse.move(640 + dx * k / 10, 450); await page.mouse.up(); };
  console.log('mount', await page.evaluate(() => window.EWCharViewer.mount(document.getElementById('wrStage'), 'octopus girl', 'female')));
  for (let i = 0; i < 90; i++) { if (await page.evaluate(() => window.EWCharViewer.hasClips()).catch(() => false)) break; await sleep(1000); }
  await sleep(6000);
  // PHASES="lash:0.12,0.3,0.45;reel:0.05,0.3,0.6" holds each act at those moments (window.__ewHairU); else each act runs and is shot SHOTS times
  const PH = (process.env.PHASES || 'lash:0.1,0.3,0.42,0.6;reel:0.05,0.25,0.5,0.85;punch:0.15,0.25,0.4,0.7;ink:0.1,0.3,0.5,0.8;embrace:0.12,0.3,0.45,0.6;medusa:0.1,0.2,0.4,0.7').split(';').map(x => x.split(':'));
  for (const view of ['front', 'side']) {
    if (view === 'side') { await turn(131); await sleep(1200); }
    for (const [act, us] of PH) {
      if (!ACTS.includes(act)) continue;
      let i = 0;
      for (const u of us.split(',')) {
        await page.evaluate(([a, uu]) => { window.__ewHairAct = a; window.__ewHairU = +uu; }, [act, u]);
        await sleep(+process.env.GAP || 1100); await shot(`${act}_${view}_${i++}`);
      }
    }
  }
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
