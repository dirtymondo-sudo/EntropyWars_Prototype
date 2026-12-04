// playtest_freedtex.js — THE FREED SHEET PROBE (2026-12-04, mondo's black battle on WebGPU: "Texture with '' label has been
// destroyed" in Queue::submit; repo-only dev tooling, never uploaded to R2). A real VS CPU board (a Mime on Player 1), then what
// the memory budget does to a dropped file whose look something drawn still wears: its colour sheets are disposed while the
// battle keeps drawing them. Pictures before / after + the renderer's GPU error count. Needs the server (npm start).
//   WebGPU: EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu GPU=webgpu xvfb-run -a node playtest_freedtex.js
//   MODE=sweep: no hand frees, the memory budget's own sweep runs in the fight (FLAGS=EW_MEM_MB=60); 80 s of counts
//   MODE=raw: the GPU copies destroyed by hand (the positive control: the error count must grow)
//   TAG=before|after · FLAGS=EW_NO_FREED_HEAL,... (window flags) · N=<meshes whose sheets go> (40)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(__dirname, 'shots', 'freedtex'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', MAP = process.env.MAP || 'prebuilt_training', N = +(process.env.N || 40);
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { try { localStorage.setItem('ew_cinematicActionCam', '0'); } catch (e) {} for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  await ctx.addInitScript(() => {   // every GPU bind group remembers the textures its views come from (the DEAD readout)
    try { const cv = GPUTexture.prototype.createView; GPUTexture.prototype.createView = function () { const v = cv.apply(this, arguments); try { v.__ftTex = this; } catch (e) {} return v; };
      const cb = GPUDevice.prototype.createBindGroup; GPUDevice.prototype.createBindGroup = function (d) { const g = cb.apply(this, arguments); try { g.__ftTex = (d.entries || []).map(e => e.resource && e.resource.__ftTex).filter(Boolean); } catch (e) {} return g; };
      const sb = GPURenderPassEncoder.prototype.setBindGroup; GPURenderPassEncoder.prototype.setBindGroup = function (i, g) { try { if (window.__ftWatch && g && g.__ftTex && g.__ftTex.some(t => t._ew_dead)) { const k = (window.__ftCur || '?') + ' slot ' + i; window.__ftWatch[k] = (window.__ftWatch[k] || 0) + 1; } } catch (e) {} return sb.apply(this, arguments); };
    } catch (e) {} });
  const page = await ctx.newPage();
  page.on('console', m => { const t = m.text(); if (/destroyed|GPU error|recorded group|freed sheet|shadow map was remade|SWEEP|MEMORY BUDGET|\[MEM\]/i.test(t)) console.log('CON', m.type(), t.slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.goto('http://localhost:3000/' + (process.env.GPU ? '?ew_gpu=' + process.env.GPU : ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  console.log('launch', await page.evaluate((id) => {
    try {
      const mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  }, MAP));
  await sleep(2500);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[1] = st.partyMeta[1] || [];
    ['mime', 'homosapien'].forEach((r, i) => { st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i] || st.partyMeta[1][0], { race: r, gender: 'male' }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; });
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 120 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(15000);
  const status = async (name) => {
    const s = await page.evaluate(() => ThreeRenderer.gpuStatus());
    const m = /GPU errors (\d+)/.exec(s); console.log('STATUS', name, 'errors=' + (m ? m[1] : 0), 'frames', await page.evaluate(() => (ThreeRenderer.hq.dev.renderer().info.render.frame)), JSON.stringify(await page.evaluate(() => ThreeRenderer.freedSheets && ThreeRenderer.freedSheets())));
    await page.screenshot({ path: `${OUT}/${TAG}_${name}.png` });
    return m ? +m[1] : 0;
  };
  console.log('units', await page.evaluate(() => GAME.state.units.map(u => u.player + ':' + u.race).join(' ')));
  const e0 = await status('0_battle');
  /* what _mmEvict does to a worn file: every sheet of the look disposed while the battle still draws it (here the board's own
     textured pieces, the units left alone) */
  if (process.env.MODE === 'sweep') {   // the real thing: the memory budget's own sweep in the fight (FLAGS=EW_MEM_MB=60 squeezes it)
    for (let k = 1; k <= 8; k++) { await sleep(10000); const e = await status('sweep_' + k * 10 + 's'); console.log('MEM', JSON.stringify(await page.evaluate(() => [ThreeRenderer.hq.mem(), ThreeRenderer.freedSheets && ThreeRenderer.freedSheets()]))); }
    await browser.close(); return;
  }
  console.log('DISPOSE', await page.evaluate(([N, MODE]) => {
    const sc = ThreeRenderer.hq.dev.scene(); const seen = new Set(); let meshes = 0, texs = 0, bundled = 0; const names = [];
    sc.traverse(o => {
      if (meshes >= N || !o.isMesh || o.isSkinnedMesh || !o.visible) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material]; let hit = false;
      ms.forEach(m => { if (!m) return; for (const k in m) { const t = m[k]; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && t.image && !seen.has(t)) { seen.add(t); if (MODE === 'raw') { const B = ThreeRenderer.hq.dev.renderer().backend, g = B.get(t).texture; if (g) { g.destroy(); texs++; hit = true; names.push((o.name || o.type) + ':' + (o.parent && o.parent.name) + ':' + g.width + 'x' + g.height + ':' + (m.type) + ':' + k); } } else { t.dispose(); texs++; hit = true; } } } });
      if (hit) { meshes++; let q = o; while (q && !q._ew_bun) q = q.parent; if (q) bundled++; if (names.length < 8 && MODE !== 'raw') names.push(o.name || o.type); }
    });
    return { meshes, texs, bundled, names };
  }, [N, process.env.MODE || 'dispose']));
  await sleep(6000);
  const e1 = await status('1_after_dispose');
  await sleep(10000);
  const e2 = await status('2_ten_s_later');
  console.log('DEAD', JSON.stringify(await page.evaluate(() => {   // which draws still bind a destroyed GPU copy (watched for 3 s)
    const r = ThreeRenderer.hq.dev.renderer(), B = r.backend, out = {}; const d0 = B.draw; window.__ftWatch = {};
    B.draw = function (ro) { try { window.__ftCur = (ro.object.name || ro.object.type) + '<' + (ro.object.parent && ro.object.parent.name) + ' ' + ro.material.type + ' shg ' + ro._ew_shg + ' bundle ' + !!ro.bundle; ro.getBindings().forEach(g => g.bindings.forEach(b => { if (!b.isSampledTexture) return; const t = (b.textureNode && b.textureNode.value) || b.texture; const td = t && B.get(t);
      const dead = td && td.texture && td.texture._ew_dead; if (!dead) return; const k = (ro.object.name || ro.object.type) + '<' + (ro.object.parent && ro.object.parent.name) + ' ' + ro.material.type + ' ' + b.name + ' w' + (t.image && t.image.width) + ' shg ' + ro._ew_shg + ' bundle ' + !!ro.bundle; out[k] = (out[k] || 0) + 1; })); } catch (e) {} return d0.apply(this, arguments); };
    return new Promise(res => setTimeout(() => { B.draw = d0; res({ dead: out, stale: window.__ftWatch, gen: window.__ewShHeal && window.__ewShHeal.gen }); }, 3000));
  })));
  await sleep(15000);
  const e3 = await status('3_thirty_s_later');
  console.log('RESULT', JSON.stringify({ before: e0, afterDispose: e1, later: e2, last: e3, stillGrowing: e3 > e2 }));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
