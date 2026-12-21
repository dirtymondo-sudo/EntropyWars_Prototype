// playtest_onetwin.js — THE ONE TWIN's proof (2026-12-21, the master plan's job 03). Repo-only dev tooling.
// A VS CPU fight on MAP with the clock held still, then the SAME standing frame three ways in one page:
//   A joined (the one twin a unit) · B the old way (a pair a piece) · C joined again (the noise floor)
// once for each unit of player 1 (the lens on it, a grey box across its feet so the see-through twin shows):
// a picture (OUT/<race>_<A|B|C>.png) and the draws of one picture (all, the twins', by unit).
// The pictures must match (compare with `python3 -I playtest_onetwin_diff.py OUT`); the draws must drop.
//   EW_PROBE_GL=firefox node playtest_onetwin.js   (mondo's browser)  |  EW_PROBE_GL=webgpu node playtest_onetwin.js
//   OUT=<dir> (shots/onetwin) · MAP=<map id> (prebuilt_training) · GPU=webgpu|webgl2 · Q=<more of the address> · RACES=race[:gender],… (player 1)
//   ONLY=<race regex> · ZOOM=5 · NOCOVER=1 · SETTLE=<ms>. Needs npm start.
const REPO = __dirname;
const pw = require(REPO + '/node_modules/playwright');
const fs = require('fs'); const OUT = process.env.OUT || REPO + '/shots/onetwin'; fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MAP = process.env.MAP || 'prebuilt_training', GPU = process.env.GPU || 'webgpu';
(async () => {
  const fast = require(REPO + '/probe-fast.js');
  const browser = await fast.launch(pw[process.env.BR || 'chromium'], { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  /* the held clock: while window.__hold is a number, performance.now() and every frame's timestamp answer it (poses stand still) */
  await ctx.addInitScript(() => {
    try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {}
    const now = performance.now.bind(performance), raf = window.requestAnimationFrame.bind(window);
    window.__hold = null; window.__realNow = now;
    performance.now = function () { return window.__hold != null ? window.__hold : now(); };
    window.requestAnimationFrame = function (cb) { return raf(function (t) { return cb(window.__hold != null ? window.__hold : t); }); };
  });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 300)));
  page.on('console', m => { const t = m.text(); if (/one twin|EW BUILD|device lost/i.test(t)) console.log('CON', t.slice(0, 300)); });
  await page.goto('http://localhost:3000/?nomenu3d&ew_gpu=' + GPU + (process.env.Q ? '&' + process.env.Q : ''), { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(6000);
  await page.evaluate(() => { try { if (typeof window.doorIdentSkip === 'function') window.doorIdentSkip(); } catch (e) {} try { window.enterGameFromTitle(); } catch (e) {} });
  await sleep(3000);
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); });
  await sleep(2500);
  await page.evaluate((id) => { const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi >= 0) _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP);
  await sleep(2500);
  const RACES = (process.env.RACES || '').split(',').map(x => x.trim()).filter(Boolean);   // player 1's party: race[:gender],…
  const START = (races) => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    if (races.length) { st.partyMeta[1] = st.partyMeta[1] || []; races.forEach((r, i) => { const q = r.split(':'); st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i], { race: q[0], gender: q[1] || 'male' }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; }); }
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START, RACES));
  { let ok = 0; for (let i = 0; i < 150 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await page.evaluate(START, RACES); } } }
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; await sleep(1000); }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });   // nobody moves
  console.log('units', await page.evaluate(() => GAME.state.units.map(u => u.player + ':' + u.race).join(' ')));
  await sleep(Number(process.env.SETTLE || 25000));
  console.log('build', await page.evaluate(() => { try { return JSON.stringify(window.EW_BUILD || null); } catch (e) { return ''; } }));
  if (process.env.PRE) console.log('pre', await page.evaluate((js) => { try { return String(eval(js)); } catch (e) { return 'err ' + e.message; } }, process.env.PRE));
  await page.evaluate(() => { window.__hold = window.__realNow(); });
  /* the draws of one picture: every backend draw for `n` frames, all / the twins' / by unit */
  const COUNT = (n) => new Promise((res) => {
    const R = ThreeRenderer.hq.dev.renderer(), B = R.backend, gl = !B;
    const out = { frames: 0, draws: 0, twins: 0, joined: 0, auras: 0, by: {} };
    const note = (o) => { out.draws++; if (!o || !o._ew_silhouette) return; out.twins++; if (o._ew_oneTwin) out.joined++; if (o._ew_lsAura) out.auras++; let q = o, nm = ''; for (let d = 0; q && d < 30; d++, q = q.parent) if (/^unit_/.test(q.name || '')) { nm = q.name; break; } out.by[nm || '?'] = (out.by[nm || '?'] || 0) + 1; };
    let d0 = null, rb0 = null;
    if (!gl) { d0 = B.draw; B.draw = function (ro) { try { note(ro && ro.object); } catch (e) {} return d0.apply(this, arguments); }; }
    else { rb0 = R.renderBufferDirect; R.renderBufferDirect = function (c, s, g, m, o) { try { note(o); } catch (e) {} return rb0.apply(this, arguments); }; }
    const tick = () => { if (out.frames >= n) { if (!gl) B.draw = d0; else R.renderBufferDirect = rb0; Object.keys(out.by).forEach(k => { out.by[k] = +(out.by[k] / out.frames).toFixed(1); }); ['draws', 'twins', 'joined', 'auras'].forEach(k => { out[k] = +(out[k] / out.frames).toFixed(1); }); res(JSON.stringify(out)); return; } out.frames++; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  });
  const frames = (n) => page.evaluate((n) => new Promise(r => { let k = 0; const t = () => { if (++k >= n) r(k); else requestAnimationFrame(t); }; requestAnimationFrame(t); }), n);
  /* who is joined: a line a fight unit (pieces, how many share the joined pair, its bone list) */
  const WHO = () => { const out = []; ThreeRenderer.hq.dev.scene().traverse(o => { const r = o._ew_oneTw; if (!r || r.dead) return; let q = o, nm = ''; for (let d = 0; q && d < 30; d++, q = q.parent) if (/^unit_/.test(q.name || '')) { nm = q.name; break; } if (!nm) return;
      const u = GAME.state.units.find(x => 'unit_' + x.id === nm), one = r.one; out.push('  ' + nm + ' ' + (u ? u.race : '?') + ': pieces ' + r.targets.length + (one ? ', joined ' + (one.parts ? one.parts.length : 'waiting') + (one.real ? (one.skel ? ', bone list of ' + one.skel.bones.length : ', its own skeleton') + ', ' + one.geo.attributes.position.count + ' verts' + (one.parts.some(p => !p.vis) ? ', hidden ' + one.parts.filter(p => !p.vis).length : '') + (one.parts.some(p => p.flip) ? ', mirrored ' + one.parts.filter(p => p.flip).length : '') : '') : ', a pair a piece') + (r.off ? ' (off)' : '')); }); return out.join('\n'); };
  /* the lens on one unit, a grey box across its feet (so the see-through twin has something to show through) */
  const AIM = ([id, zoom, cover]) => { const st = GAME.state, u = st.units.find(x => x.id === id), c = camera; if (!u) return 'no unit';
    clearInterval(window.__otCam); window.__otCam = setInterval(() => { try { c.x = c._tx = u.x; c.y = c._ty = u.y; c.zoom = c._tz = zoom; } catch (e) {} }, 30);
    const sc = ThreeRenderer.hq.dev.scene(); if (window.__otBox) { sc.remove(window.__otBox); window.__otBox = null; }
    if (cover) { let g = null; sc.traverse(o => { if (!g && o.name === 'unit_' + id) g = o; }); if (g) { const ts = CONFIG.tileSize, cam = ThreeCamera.getCamera(), P = new THREE.Vector3(); g.getWorldPosition(P); const d = new THREE.Vector3().subVectors(cam.position, P); d.y = 0; d.normalize();
        const rt = new THREE.Vector3(-d.z, 0, d.x), bx = new THREE.Mesh(new THREE.BoxGeometry(ts * 1.4, ts * 0.9, ts * 0.1), new THREE.MeshBasicMaterial({ color: 0x777b84 })); bx.position.copy(P).addScaledVector(d, ts * 0.5).addScaledVector(rt, ts * 0.7); bx.position.y += ts * 0.45;   /* a wall across one half of it */ bx.lookAt(bx.position.x + d.x, bx.position.y, bx.position.z + d.z); bx.renderOrder = 0; bx.name = 'otCover'; sc.add(bx); window.__otBox = bx; } }
    return 'aim ' + u.race; };
  const lay = async (old) => { const k = process.env.NOLAY ? -1 : await page.evaluate((old) => window._ewOneTwinStat.old(old), old); await frames(4); await sleep(400); await frames(4); return k; };
  const ids = await page.evaluate(() => GAME.state.units.filter(u => u.player === 1 && u.hp > 0).map(u => [u.id, u.race]));
  const ONLY = process.env.ONLY ? new RegExp(process.env.ONLY, 'i') : null, ZOOM = Number(process.env.ZOOM || 5);
  for (const [id, race] of ids) {
    if (ONLY && !ONLY.test(race)) continue;
    const nm = race.replace(/[^a-z0-9]+/gi, '_');
    await page.evaluate(() => { window.__hold = null; });
    await page.evaluate(AIM, [id, ZOOM, false]); await sleep(2500); console.log(await page.evaluate(AIM, [id, ZOOM, !process.env.NOCOVER])); await sleep(1500);
    await page.evaluate(() => { clearInterval(window.__otCam); window.__hold = window.__realNow(); });
    await frames(3);
    for (const [tag, old] of [['A', false], ['B', true], ['C', false]]) {
      const k = await lay(old);
      console.log(nm + ' ' + tag + (old ? ' old way  ' : ' joined   ') + 'bodies ' + k + ' · ' + await page.evaluate(COUNT, 5));
      if (tag === 'A') console.log(await page.evaluate(WHO));
      await page.screenshot({ path: OUT + '/' + nm + '_' + tag + '.png' });
    }
  }
  console.log('stat ' + await page.evaluate(() => JSON.stringify(window._ewOneTwinStat)));
  await page.evaluate(() => { if (window.__otBox) { ThreeRenderer.hq.dev.scene().remove(window.__otBox); window.__otBox = null; } });
  if (process.env.POST) console.log('post', await page.evaluate((js) => { try { return String(eval(js)); } catch (e) { return 'err ' + e.message; } }, process.env.POST));
  await page.evaluate(() => { window.__hold = null; });
  await sleep(3000);
  await page.screenshot({ path: OUT + '/onetwin_live.png' });
  console.log('status', await page.evaluate(() => { try { return String(ThreeRenderer.gpuStatus && ThreeRenderer.gpuStatus()).slice(0, 400); } catch (e) { return String(e); } }));
  await browser.close(); process.exit(0);
})().catch(e => { console.log('FAIL', e); process.exit(1); });
