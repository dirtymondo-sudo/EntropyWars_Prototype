// playtest_golem_stage.js — THE GOLEM'S KIT ON THE STAGE (2026-12-01; repo-only dev tooling, never uploaded to R2). The party
// builder's 3D stage (EWCharViewer, the same one a spell hover plays) with the stone Golem (or the Skeleton) on it; each spell
// is previewed (EWCharViewer.previewSpell, the hover's own call) and shot at a few moments, with EWCharViewer.bkInfo read.
// Needs the server (npm start).
//   RACE=golem TAG=a SPELLS=raceBoulderHurl,raceStonefall MARKS=500,900,1300 node playtest_golem_stage.js -> shots/golem/<TAG>_<spell>_<n>.png
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'golem'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'a', RACE = process.env.RACE || 'golem';
const KIT = 'goEmet,goClayGrip,goClayCrush,raceStoneSkin,raceBoulderHurl,raceStonefall,raceTremorStomp,raceEarthenGrasp,sharedFissure,rampart,raceSpikeTrap,groundSlam,raceMudslide,raceStoneDrop,raceQuake,raceRockslide,raceZigguratProtocol,raceAncientMagic,raceSandstoneTomb';
const SPELLS = (process.env.SPELLS || KIT).split(',');
const MARKS = (process.env.MARKS || '450,850,1300').split(',').map(Number);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(__dirname, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/EW BUILD|breakable/i.test(t) || (m.type() === 'error' && !/Failed to load resource|ERR_|Raycaster/.test(t))) console.log('CON', t.slice(0, 260)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.EWCharViewer && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'gStage'; d.style.cssText = 'position:fixed;left:140px;top:0;width:1000px;height:800px;z-index:2147483000;background:#2b2f36'; document.body.appendChild(d); });
  const shot = async (name) => { await page.screenshot({ path: `${OUT}/${TAG}_${name}.png`, clip: { x: 140, y: 0, width: 1000, height: 800 } }); };
  console.log('mount', await page.evaluate((r) => window.EWCharViewer.mount(document.getElementById('gStage'), r, 'male'), RACE));
  for (let i = 0; i < 90; i++) { if (await page.evaluate(() => window.EWCharViewer.hasClips()).catch(() => false)) break; await sleep(1000); }
  await sleep(5000);
  await shot('idle');
  for (const id of SPELLS) {
    const ms = await page.evaluate((sid) => { const sp = (window.SPELL_BY_ID || {})[sid]; if (!sp) return -1; return window.EWCharViewer.previewSpell(sp, {}); }, id);
    const t0 = Date.now(); const infos = [];
    for (let i = 0; i < MARKS.length; i++) {
      const wait = MARKS[i] - (Date.now() - t0); if (wait > 0) await sleep(wait);
      infos.push(await page.evaluate(() => JSON.stringify(window.EWCharViewer.bkInfo())));
      await shot(`${id}_${i}`);
    }
    console.log('SPELL', id, 'ms', ms, infos.join(' | '));
    await sleep(Math.max(1200, (ms || 0) + 1500 - (Date.now() - t0)));
  }
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
