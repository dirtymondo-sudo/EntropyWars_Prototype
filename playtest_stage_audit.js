// playtest_stage_audit.js — THE STAGE AUDIT (2026-12-03; repo-only dev tooling, never uploaded to R2). Every race (or RACES=a,b),
// both genders where it has them, on the Party Builder's stage (EWCharViewer, the hover's own previewSpell); every spell of its
// kit is previewed in turn and the page's errors, the stage's own warnings, a preview that returns nothing and the body it wore
// are written to shots/stage/audit-<W>.json. WORKERS=3 WORKER=0..2 split the list. Needs the server (npm start).
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'stage'); fs.mkdirSync(OUT, { recursive: true });
const W = +(process.env.WORKER || 0), NW = +(process.env.WORKERS || 1), STEP = +(process.env.STEP || 1500);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(__dirname, 'probe-fast.js')).launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 900, height: 600 }, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  let errs = [];
  page.on('console', m => { const t = m.text(); if ((m.type() === 'error' || m.type() === 'warning') && !/Failed to load resource|ERR_|Raycaster|GL_|WebGL|THREE\.|deprecated/i.test(t)) errs.push(t.slice(0, 220)); });
  page.on('pageerror', e => errs.push('PAGEERR ' + e.message.split('\n')[0].slice(0, 200)));
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => !!window.EWCharViewer && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  await page.evaluate(() => { const d = document.createElement('div'); d.id = 'gStage'; d.style.cssText = 'position:fixed;left:0;top:0;width:600px;height:500px;z-index:2147483000;background:#2b2f36'; document.body.appendChild(d); });
  let races = await page.evaluate(() => { const T = (typeof RACE_TREE !== 'undefined') ? RACE_TREE : {}; return Object.keys(T).filter(r => (typeof RACE_MODELS_3D !== 'undefined') && RACE_MODELS_3D[r]); });
  if (process.env.RACES) races = process.env.RACES.split(',');
  if (process.env.SPECIAL || process.env.PLAIN) races = await page.evaluate(([rs, plain]) => rs.filter(r => plain !==  ['male', 'female'].some(g => { const d = RACE_MODELS_3D[r] && RACE_MODELS_3D[r][g]; if (!d) return false;
    const ds = [d].concat(d.overrideForms ? Object.values(d.overrideForms) : []); return ds.some(x => x && (x.procRig || x.jawBone || x.breakable || x.shapeKeys || x.hgGlass || x.sway || x.overrideForms)); })), [races, !!process.env.PLAIN]);
  races = races.filter((_, i) => i % NW === W);
  const res = [];
  for (const race of races) {
    const genders = await page.evaluate((r) => ['male', 'female'].filter(g => RACE_MODELS_3D[r] && RACE_MODELS_3D[r][g]), race);
    for (const g of genders) {
      errs = [];
      const row = { race, gender: g, spells: {} };
      row.mount = await page.evaluate(([r, gg]) => { try { return window.EWCharViewer.mount(document.getElementById('gStage'), r, gg); } catch (e) { return 'ERR ' + e.message; } }, [race, g]);
      for (let i = 0; i < 120; i++) { if (await page.evaluate(() => { const s = window.EWCharViewer.stageInfo && window.EWCharViewer.stageInfo(); return !!(s && s.url) && window.EWCharViewer.hasClips(); }).catch(() => false)) break; await sleep(500); }
      await sleep(800);
      const spells = await page.evaluate((r) => { const out = []; const add = (x) => { if (Array.isArray(x)) x.forEach(add); else if (x && !out.includes(x)) out.push(x); }; add(RACE_TREE[r]); return out; }, race);
      row.mountErrs = errs.splice(0);
      for (const id of spells) {
        const ms = await page.evaluate((sid) => { const sp = (window.SPELL_BY_ID || {})[sid]; if (!sp) return -1; try { return window.EWCharViewer.previewSpell(sp, {}); } catch (e) { return 'THROW ' + e.message; } }, id);
        await sleep(Math.min(4000, Math.max(STEP, (+ms || 0) > 2000 ? 3000 : STEP)));
        const info = await page.evaluate(() => window.EWCharViewer.stageInfo ? window.EWCharViewer.stageInfo() : null);
        row.spells[id] = { ms, url: info && info.url, look: info && info.look, errs: errs.splice(0) };
      }
      res.push(row);
      const bad = Object.entries(row.spells).filter(([, v]) => v.errs.length || !(v.ms > 0));
      console.log(race, g, Object.keys(row.spells).length, 'spells', bad.length ? 'ISSUES ' + bad.map(([k, v]) => k + ':' + (v.ms > 0 ? v.errs[0] : 'ms=' + v.ms)).join(' | ').slice(0, 400) : 'ok');
      fs.writeFileSync(path.join(OUT, `audit-${W}.json`), JSON.stringify(res, null, 1));
    }
  }
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
