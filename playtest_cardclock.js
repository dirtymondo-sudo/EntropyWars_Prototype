// playtest_cardclock.js — THE CARD WAITS FOR THE MERGE (2026-12-18). Repo-only dev tooling.
// A big room is entered and, while its load card is up, the page's clock jumps ahead (what a hidden tab does to the walk's
// ticks). Reads whether the card dropped on a clock (cap) and whether the room's first merge was live when it dropped.
//   node playtest_cardclock.js [room] [--jump=700000] [--old]      (--old = window.EW_HQ_CARD_CLOCK_OLD, the rule before)
// Needs npm start. Notes: docs/notes/rendering-loading-perf.md "THE CARD WAITS FOR THE MERGE".
const REPO = __dirname, path = require('path');
const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
const fast = require('./probe-fast.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), flags = process.argv.slice(2).filter(a => a.startsWith('--'));
const flag = (k, d) => { const f = flags.find(x => x === '--' + k || x.startsWith('--' + k + '=')); if (!f) return d; const i = f.indexOf('='); return i < 0 ? true : f.slice(i + 1); };
const room = args[0] || 'site_prebuilt_camelot_kingdom', JUMP = Number(flag('jump', 700000)), OLD = !!flag('old', false);
(async () => {
  const browser = await fast.launch(chromium, { headless: true, executablePath: fast.EXE, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-certificate-errors'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((old) => {
    window.EW_HQ_NO_SURVEY = true; window.EW_HQ_NO_ENCOUNTER = true; if (old) window.EW_HQ_CARD_CLOCK_OLD = true;
    var pn = performance.now.bind(performance), off = 0; performance.now = function () { return pn() + off; };
    var raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = function (cb) { return raf(function (t) { cb(t + off); }); };
    window.__jump = function (ms) { off += ms; return off; };
  }, OLD);
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/EW BUILD|the card drops|pageerror|load card gave up|landed in|STALE|MISMATCH/i.test(t)) console.log('CON', t.slice(0, 400)); });
  page.on('pageerror', e => console.log('PAGEERR', String(e.message).split('\n')[0].slice(0, 200)));
  page.on('crash', () => console.log('PAGE CRASHED'));
  await page.goto('http://localhost:3000/?hq&nomenu3d', { waitUntil: 'commit', timeout: 60000 });
  for (let i = 0; i < 150; i++) { try { if (await page.evaluate(() => typeof window._hqEnter === 'function' && typeof ThreeRenderer !== 'undefined' && !!ThreeRenderer.hq)) break; } catch (e) {} await sleep(800); }
  await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room);
  const stats = () => page.evaluate(() => { try { var L = ThreeRenderer.hq.dev.loadStats(), B = ThreeRenderer.hq.batch ? ThreeRenderer.hq.batch() : null; return { at: ThreeRenderer.hq.room(), L: L, B: B }; } catch (e) { return { err: String(e.message) }; } });
  let jumped = false, last = null;
  for (let i = 0; i < 900; i++) {
    await sleep(500);
    let s; try { s = await stats(); } catch (e) { console.log('STATS failed ' + String(e.message).split('\n')[0]); continue; } last = s;
    if (i % 20 === 0) console.log('T+' + i / 2 + ' s ' + JSON.stringify(s).slice(0, 420));
    if (s.at !== room || !s.L) { if (i % 20 === 19 && s.at !== room) await page.evaluate((room) => { window._hqEnter({ from: 'play', room }); }, room); continue; }
    if (!jumped && s.L.readyMs == null && s.L.landedMs != null) { jumped = true; await page.evaluate((ms) => window.__jump(ms), JUMP); console.log('JUMP +' + JUMP + ' ms under the card (landed ' + s.L.landedMs + ' ms, why ' + s.L.why + ', batch ' + s.L.batch + '/' + s.L.batchP + ')'); }
    if (s.L.readyMs != null) break;
  }
  console.log((OLD ? 'OLD RULE' : 'NEW RULE') + ' · jumped ' + jumped + ' · ' + JSON.stringify(last));
  await browser.close(); process.exit(0);
})();
