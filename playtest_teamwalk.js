// playtest_teamwalk.js — THE WALK IN PROBE (2026-12-24; repo-only dev tooling, never uploaded to R2).
// Stands a team in the Select Your Team room, then swaps teams and shoots the walk out / walk in frame by frame (the room's clock
// is stepped, so a slow machine shows the same walk), and checks: nobody is left behind, everyone ends on a spot, a unit in both
// teams never leaves, pressing again mid-walk never piles bodies up, leaving the page mid-walk ends it. Needs npm start.
//   A=race:gender,… B=… node playtest_teamwalk.js · TAG=x · EW_PROBE_GL=firefox + GPU=webgpu = mondo's browser
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'teamwalk'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', sleep = ms => new Promise(r => setTimeout(r, ms));
const T = (v, d) => (process.env[v] || d).split(',').map(x => { const [race, gender] = x.split(':'); return { race, gender, appearance: null }; });
const A = T('A', 'professor:male,skater:female,mummy:male,cowboy:male,catgirl:female'), B = T('B', 'clown:male,gangster:male,mummy:male,politician:male,chef:male');
const AT = (process.env.AT || '0.3,0.9,1.5,2.1,2.8,3.6,5.5').split(',').map(Number);
(async () => {
  const browser = await require('./probe-fast.js').launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const page = await (await browser.newContext({ viewport: { width: +(process.env.W || 1600), height: +(process.env.H || 900) }, ignoreHTTPSErrors: true })).newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  page.on('console', m => { const t = m.text(); if (/TEAM ROOM|EW BUILD\]/.test(t)) console.log('CON', t.slice(0, 200)); });
  await page.goto('http://localhost:3000/' + (process.env.GPU ? '?ew_gpu=' + process.env.GPU : ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._openSquadDesk === 'function' && !!window.ProfileSystem).catch(() => false)) break; await sleep(500); }
  await sleep(2500);
  await page.evaluate(([A, B]) => {   // two saved teams: the desk's own arrow swaps them
    const PS = window.ProfileSystem; if (!PS.getActiveProfile()) PS.createProfile('Probe');
    const p = PS.getActiveProfile(), kit = (r, g) => { try { return raceDefaultKit(r, g); } catch (e) { return []; } }, now = Date.now();
    p.teamPresets = [['Team One', A, 9e7], ['Team Two', B, 8e7]].map(([name, l, t]) => ({ id: name, name, createdAt: new Date(now + t).toISOString(), lastUsed: new Date(now + t).toISOString(), gameMode: 'arena',
      slots: l.map(s => ({ cls: UNIT_CLASS, race: s.race, gender: s.gender, appearance: null, unitName: '', customSpells: kit(s.race, s.gender), spellUpgrades: {}, zodiac: 'aries', loadout: { items: {}, equipment: {} } })) }));
    PS.saveProfile(PS.getActiveProfileIndex(), p); window._openSquadDesk('cpu');
  }, [A, B]);
  /* the room's clock: performance.now runs only as far as the probe lets it */
  const built = await page.evaluate(async ([A, B]) => {
    const TR = ThreeRenderer.teamRoom, wait = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 200 && !TR.dev.rec(); i++) await wait(100);
    TR.ahead(A.concat(B), { all: true });
    for (let i = 0; i < 600; i++) { if (TR.revealed() && TR.aheadHas(A) && TR.aheadHas(B)) return i / 5; await wait(200); }
    return 'not all in';
  }, [A, B]);
  console.log('both teams built, s:', built);
  const state = () => page.evaluate(() => { const T = ThreeRenderer.teamRoom.dev.rec(), U = T.U, f = m => m.def && [JSON.parse(m.mkey)[0], +(m.wrap.position.x / U).toFixed(2), +(m.wrap.position.z / U).toFixed(2), m.go ? (m.go.wait ? 'wait' : 'walk') : 'stand', m.wrap.visible ? 1 : 0].join(' '); return { in: T.members.map(f), out: T.leaving.map(f), doors: [T.doors.out.k, T.doors.in.k], stage: T.unitGroup.children.length, bench: T.bench.length }; });
  const set = t => page.evaluate(t => ThreeRenderer.teamRoom.setTeam(t), t);
  await page.evaluate(() => { const real = performance.now.bind(performance); let base = real(), t = base; window.__step = s => { t += s * 1000; }; performance.now = () => t; window.__real = real; });
  /* the steps between two pictures are walked, not drawn (the software renderer takes most of a second a picture) */
  const run = secs => page.evaluate(async n => {
    const P = ThreePost, draw = P.renderScene, f = () => new Promise(r => requestAnimationFrame(r));
    P.renderScene = () => {};
    for (let i = 0; i < n; i++) { __step(0.05); await f(); }
    P.renderScene = draw; await f(); await f();
  }, Math.round(secs / 0.05));
  const film = async (name, at) => { let t = 0; for (const s of at) { await run(s - t); t = s; await page.screenshot({ path: path.join(OUT, `${TAG}_${name}_${s.toFixed(1)}.jpg`), type: 'jpeg', quality: 88 }); } };
  await set(A); if (process.env.FILM_IN) await film('in', AT); else await run(6); console.log('A stands', JSON.stringify(await state()));
  await page.evaluate(() => document.querySelector('[data-sq-step="1"]').click()); console.log('plate', await page.evaluate(() => document.querySelector('.sq-plate-name').textContent)); await film('swap', AT); await run(3); console.log('B stands', JSON.stringify(await state()));
  if (!process.env.NO_CHECKS) {
    for (let i = 0; i < 6; i++) { await set(i % 2 ? B : A); await run(0.7); } console.log('spam', JSON.stringify(await state()));
    await run(7); console.log('after spam', JSON.stringify(await state()));
    await set(A); await run(1.2); await page.evaluate(() => { const h = ThreeRenderer.teamRoom.dev.rec().host; ThreeRenderer.teamRoom.leave(); window.__h = h; }); console.log('left mid-walk', JSON.stringify(await state()));
  }
  await browser.close(); process.exit(0);
})().catch(e => { console.log(e); process.exit(1); });
