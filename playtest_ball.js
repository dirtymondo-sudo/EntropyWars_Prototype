// playtest_ball.js — THE POINT GUARD'S PROBE (2026-12-24, repo-only dev tooling, never uploaded to R2).
// A real VS CPU board; Player 1's first unit is the Point Guard on flat ground, a foe 3 squares off, a second foe behind it, a friend beside.
// Each act runs through the real doSpell / doAttack on a stepped page clock. At every STEP ms ONE frame is drawn twice: the GAME'S OWN camera
// (what the player sees, its cuts included) and a close side camera. Every other frame is not drawn, so a spell takes seconds, not minutes.
// STAY=<file> keeps the page up for more acts (see the loop at the end).
//   ACTS=pgChestPass,attack,idle FROM=0 TO=3000 STEP=100 TAG=a node playtest_ball.js  -> shots/ball/<TAG>_<act>.jpg (left = game, right = side)
// PORT · RACE · CINE=0 (no action camera) · FLAGS=window flags · CAMDIST · LOOK=orig (the Meshy body) · SWAP (probe-fast EW_PROBE_SWAP)
process.env.EW_PROBE_NO_HOLD = '1';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'ball'); fs.mkdirSync(OUT, { recursive: true });
const E = process.env, TAG = E.TAG || 'pg', RACE = E.RACE || 'point guard', PORT = E.PORT || 3000, STEP = +(E.STEP || 100), FROM = +(E.FROM || 0), TO = +(E.TO || 3000), COLS = +(E.COLS || 3);
const ACTS = (E.ACTS || 'pgChestPass').split(','), W = +(E.W || 480), H = Math.round(W * 9 / 16);
const PLAN = { pgCrossover: ['tile', 1, -2], pgAlleyOop: ['pal', 3], attack: ['foe', 3], idle: ['none', 3], walk: ['none', 3] };
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require('./probe-fast.js').launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'].concat(String(PORT) !== '3000' ? ['--disable-web-security'] : []) });
  const ctx = await browser.newContext({ viewport: { width: 960, height: 540 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(([flags, cine]) => { try { localStorage.setItem('ew_cinematicActionCam', cine); } catch (e) {} for (const f of flags) { const [k, v] = f.split('='); window[k] = v === undefined ? true : (isNaN(+v) ? v : +v); } }, [(E.FLAGS || '').split(',').filter(Boolean), E.CINE || '1']);
  /* creator files made in this checkout and not on R2 yet (or changed): NEW=name,name or every uncommitted / branch-only file under charactercreation/ */
  const cc = require('child_process').execSync('git diff --name-only origin/main -- charactercreation; git ls-files -o --exclude-standard charactercreation', { cwd: __dirname }).toString().split('\n').filter(f => /\.(glb|jpg|png|json)$/.test(f));
  for (const f of cc) { const re = new RegExp('/creator/.*' + (/looks_hi/.test(f) ? 'looks_hi/' : /\/looks\//.test(f) ? 'looks/' : '') + path.basename(f).replace(/\.\w+$/, '') + '(\\.opt)?\\.' + path.extname(f).slice(1)); await ctx.route(re, r => r.fulfill({ status: 200, contentType: /glb$/.test(f) ? 'model/gltf-binary' : 'image/jpeg', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(__dirname, f)) })); }
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/\[VFX\]|\[3D\]|animation library|ball/i.test(t) || (m.type() === 'error' && !/Raycaster|Failed to load resource|ERR_/.test(t))) console.log('CON', t.slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERR', (e.stack || e.message).slice(0, 400)));
  await page.clock.install();
  await page.goto('http://localhost:' + PORT + '/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(500); }
  await sleep(3000);
  console.log(await page.evaluate(() => (window.EW_BUILD || {}).line));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); });
  await sleep(2000);
  const LAUNCH = () => { try { const mi = MS_MAP_LIST.findIndex(x => x.modeId === 'prebuilt_training' || x.id === 'prebuilt_training'); if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); } catch (e) { return e.message; } return 'ok'; };
  await page.evaluate(LAUNCH); await sleep(2000);
  await page.evaluate(([r, o]) => { window.__pgRace = r; window.__pgOrig = o; }, [RACE, E.LOOK === 'orig']);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {} st.partyMeta[1] = st.partyMeta[1] || []; st.partyMeta[1][0] = Object.assign({}, st.partyMeta[1][0], { race: window.__pgRace, gender: 'male' }); delete st.partyMeta[1][0].customSpells; delete st.partyMeta[1][0].appearance; if (window.__pgOrig) st.partyMeta[1][0].appearance = { model: 'original' }; st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return e.message; } return 'started'; };
  console.log(await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { await page.evaluate(LAUNCH); await sleep(2000); console.log('re', await page.evaluate(START)); } } } }
  await page.evaluate(() => { GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 300; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; await sleep(1000); }
  await sleep(4000);
  const STAGE = (gap) => { const st = GAME.state, P = { x: 1, y: GAME.bh() >> 1 }, pg = st.units.find(u => u.player === 1 && u.race === window.__pgRace); if (!pg) return 'no unit: ' + st.units.map(u => u.race).join();
    const foes = st.units.filter(u => u.player === 2), pal = st.units.find(u => u.player === 1 && u !== pg), put = (u, x, y) => { u.x = x; u.y = y; u.z = getHeightAt(x, y); };
    st.fogOfWar = false; st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = {}; u._stHold = {}; u.mp = u.maxMp = 400; });
    let k = 0; st.units.forEach(u => put(u, u.player === 1 ? 0 : GAME.bw() - 1, k++ % 4));
    put(pg, P.x, P.y); put(foes[0], P.x + gap, P.y); if (foes[1]) put(foes[1], P.x + gap + 1, P.y - 1); if (pal) put(pal, P.x + 3, P.y - 2);
    Object.assign(window, { __pg: pg.id, __foe: foes[0].id, __pal: pal && pal.id, __gap: gap });
    pg.facing = { dx: 1, dy: 0 }; st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false;
    try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
    return 'staged foe ' + foes[0].race + ' pal ' + (pal && pal.race); };
  console.log(await page.evaluate(STAGE, 3)); await sleep(9000);
  for (let i = 0; i < 90; i++) { if (await page.evaluate(() => typeof window.EW_FT_WARM === 'function' ? window.EW_FT_WARM() : true).catch(() => false)) break; await sleep(1000); }
  /* the renderer draws only the frames asked for: __pgWant = the next frame; the game's own picture is copied as it reaches the screen */
  await page.evaluate(([W, H, dist]) => { const r = ThreeRenderer.hq.dev.renderer(), o = r.render.bind(r); window.__pgFree = true; window.__pgO = o;
    const g = window.__pgG = document.createElement('canvas'); g.width = W * 2; g.height = H; const c2 = g.getContext('2d');
    r.render = function (s, c) { if (!window.__pgFree && !window.__pgWant) return; const x = o(s, c); if (window.__pgWant && !(r.getRenderTarget && r.getRenderTarget())) { try { c2.drawImage(r.domElement, 0, 0, W, H); } catch (e) {} } return x; };
    window.__pgSide = () => { const ts = CONFIG.tileSize, a = [0, 0, 0]; const u = GAME.state.units.find(q => q.id === window.__pg); if (!window.__pgA) { ThreeRenderer.getUnitWorldPos(window.__pg, a); window.__pgA = a.slice(); } const A = window.__pgA, gp = window.__gap;
      const cam = window.__pgCam || (window.__pgCam = new THREE.PerspectiveCamera(30, W / H, ts * 0.05, ts * 400)), mx = A[0] + ts * gp * 0.42; cam.position.set(mx + ts * 0.4 * dist, A[1] + ts * 1.5 * dist, A[2] + ts * (2.2 + gp * 0.72) * dist); cam.lookAt(mx, A[1] + ts * 0.62, A[2]); if (window.__pgClose) { const U = new THREE.Vector3(...a); ThreeRenderer.getUnitWorldPos(window.__pg, a); const K = window.__pgClose; cam.position.set(a[0] + ts * (K[0]), a[1] + ts * K[1], a[2] + ts * K[2]); cam.lookAt(a[0], a[1] + ts * (K[3] || 0.35), a[2]); }   // js: __pgClose = [x, y, z, look height] in squares off him
      cam.updateMatrixWorld(true);
      r.setRenderTarget(null); o(ThreeRenderer.hq.dev.scene(), cam); c2.drawImage(r.domElement, W, 0, W, H); };
  }, [W, H, +(E.CAMDIST || 1)]);
  const PAUSE = async () => { for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 1000 * k * k)); return; } catch (e) {} } };
  const run = async (act, FROM, TO, STEP, TAG, COLS) => {
    const plan = PLAN[act] || ['foe', 3];
    await page.evaluate(() => { window.__pgFree = true; window.__pgA = null; }); await page.clock.resume(); console.log(await page.evaluate(STAGE, plan[1])); await sleep(3000);
    await PAUSE(); await page.evaluate(() => { window.__pgFree = false; }); await page.clock.runFor(200);
    const r = await page.evaluate(([act, plan]) => { const st = GAME.state, pg = st.units.find(u => u.id === window.__pg), foe = st.units.find(u => u.id === window.__foe), pal = st.units.find(u => u.id === window.__pal);
      pg.ap = 9; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false; window.__pgT0 = performance.now(); window.__pgLog = [];
      if (!window.__pgPW) { window.__pgPW = 1; const f = ThreeAnim.projectile; ThreeAnim.projectile = function () { window.__pgLog.push(['proj', Math.round(performance.now() - window.__pgT0), arguments[4], arguments[5]]); return f.apply(this, arguments); }; const v = VFX3D.fire; VFX3D.fire = function (p, id) { window.__pgLog.push([p, Math.round(performance.now() - window.__pgT0), id]); return v.apply(this, arguments); }; }
      try { if (act === 'idle') return 'idle'; if (act === 'walk') { st.actionMode = 'move'; return 'walk ' + (GAME.doMove || window.doMove)(pg, pg.x, pg.y - 3, pg.z); }
        if (act === 'attack') { st.actionMode = 'attack'; return 'attack ' + (GAME.doAttack || window.doAttack)(pg, foe.x, foe.y, foe.z); }
        const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[act])); pg.spells = [sp]; pg._spellSlots = [act]; st.actionMode = 'spell'; st.selectedTool = sp.name;
        const t = plan[0] === 'pal' ? pal : plan[0] === 'tile' ? { x: pg.x + 2, y: pg.y + 1, z: getHeightAt(pg.x + 2, pg.y + 1) } : foe; return 'spell ' + GAME.doSpell(pg, t.x, t.y, t.z); } catch (e) { return 'threw ' + e.stack; } }, [act, plan]);
    console.log('ACT', act, r); const pics = [];
    let now = 0; for (let m = FROM; m <= TO; m += STEP) {
      while (now < m - 20) { const d = Math.min(40, m - 20 - now); await page.clock.runFor(d); now += d; }
      await page.evaluate(() => { window.__pgWant = true; }); await page.clock.runFor(20); now += 20;
      const o = await page.evaluate(() => { window.__pgWant = false; try { window.__pgSide(); } catch (e) { return { err: e.message }; } const d = ThreeRenderer.devUnitAnim(window.__pg) || {}; return { u: window.__pgG.toDataURL('image/jpeg', 0.85), a: (d.cur || '') + (d.at != null ? ' ' + d.at : '') }; });
      if (o.err) { console.log(o.err); break; } pics.push([m, o]);
    }
    console.log('BEATS', act, JSON.stringify(await page.evaluate(() => window.__pgLog)));
    const js = path.join(OUT, `${TAG}_${act}.json`); fs.writeFileSync(js, JSON.stringify(pics.map(p => [p[0], p[1].a, p[1].u.split(',')[1]])));
    require('child_process').execFileSync('python3', ['-c', `import sys,json,io,base64
from PIL import Image,ImageDraw
P=json.load(open(sys.argv[1]));C=int(sys.argv[3]);I=[Image.open(io.BytesIO(base64.b64decode(p[2]))) for p in P];w,h=I[0].size
S=Image.new('RGB',(w*C,h*((len(I)+C-1)//C)))
for i,im in enumerate(I): ImageDraw.Draw(im).text((4,2),'%d %s'%(P[i][0],P[i][1]),fill=(255,255,0)); S.paste(im,(i%C*w,i//C*h))
S.save(sys.argv[2],quality=80)`, js, path.join(OUT, `${TAG}_${act}.jpg`), String(COLS)]);
    fs.unlinkSync(js); await page.clock.runFor(2500); console.log('DONE', TAG, act);
  };
  for (const act of ACTS) await run(act, FROM, TO, STEP, TAG, COLS);
  /* STAY=<file>: the page stays up; each JSON line { act, from, to, step, tag, cols, js } put in the file is run (js = code run in the page first), so a second look costs seconds */
  for (let idle = 0; E.STAY && idle < 900; idle++) {
    if (fs.existsSync(E.STAY)) { idle = 0; const q = fs.readFileSync(E.STAY, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)); fs.unlinkSync(E.STAY);
      for (const c of q) { if (c.quit) { await browser.close(); return; } if (c.js) console.log('JS', JSON.stringify(await page.evaluate(c.js).catch(e => e.message))); if (c.act) await run(c.act, c.from || 0, c.to || 3000, c.step || 100, c.tag || TAG, c.cols || COLS); } console.log('READY'); }
    await sleep(1000);
  }
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
