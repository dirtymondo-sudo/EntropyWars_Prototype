// playtest_stage_forms.js — THE STAGE'S FORMS (2026-12-03; repo-only dev tooling, never uploaded to R2). The Party Builder's stage
// (EWCharViewer, the hover's own previewSpell) with one race on it; each spell in turn is previewed and shot, with the hero's body
// (its model url) and the acts it ran logged, so a form swap / a body act missing on the stage shows. Needs the server (npm start).
//   RACE='time cop' GENDER=male SPELLS=racePoliceNightstick,raceQuickDraw MARKS=600,1600,2600 TAG=a node playtest_stage_forms.js
//   -> shots/stage/<TAG>_<spell>_<n>.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'stage'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a', RACE = process.env.RACE || 'time cop', GENDER = process.env.GENDER || 'male';
const MARKS = (process.env.MARKS || '700,1700,2800').split(',').map(Number);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(__dirname, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/EW BUILD|STAGEACT/i.test(t) || (m.type() === 'error' && !/Failed to load resource|ERR_|Raycaster/.test(t))) console.log('CON', t.slice(0, 260)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.EWCharViewer && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'gStage'; d.style.cssText = 'position:fixed;left:140px;top:0;width:1000px;height:800px;z-index:2147483000;background:#2b2f36'; document.body.appendChild(d); });
  const shot = async (name) => { await page.screenshot({ path: `${OUT}/${TAG}_${name}.png`, clip: { x: 140, y: 0, width: 1000, height: 800 } }); };
  console.log('mount', await page.evaluate(([r, g]) => window.EWCharViewer.mount(document.getElementById('gStage'), r, g), [RACE, GENDER]));
  for (let i = 0; i < 90; i++) { if (await page.evaluate(() => window.EWCharViewer.hasClips()).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  let spells = process.env.SPELLS ? process.env.SPELLS.split(',') : await page.evaluate((r) => {
    const out = []; const add = (x) => { if (Array.isArray(x)) x.forEach(add); else if (x && !out.includes(x)) out.push(x); };
    try { add((typeof RACE_TREE !== 'undefined' ? RACE_TREE : {})[r]); } catch (e) {} return out; }, RACE);
  console.log('SPELLS', spells.join(','));
  await shot('idle');
  for (const id of spells) {
    const ms = await page.evaluate((sid) => { const sp = (window.SPELL_BY_ID || {})[sid]; if (!sp) return -1; return window.EWCharViewer.previewSpell(sp, {}); }, id);
    const t0 = Date.now(); const infos = [];
    for (let i = 0; i < MARKS.length; i++) {
      const wait = MARKS[i] - (Date.now() - t0); if (wait > 0) await sleep(wait);
      infos.push(await page.evaluate(() => { const s = window.EWCharViewer.stageInfo ? window.EWCharViewer.stageInfo() : {}; return JSON.stringify(s); }));
      await shot(`${id}_${i}`);
    }
    console.log('SPELL', id, 'ms', ms, infos.join(' | '));
    await sleep(Math.max(1200, (ms || 0) + 1500 - (Date.now() - t0)));
  }
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
