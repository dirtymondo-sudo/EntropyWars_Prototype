// playtest_pick.js — THE PICK PROBE (2026-12-08, repo-only dev tooling, never uploaded to R2).
// mondo 12-08: "hovering over an enemy to try to click on them gives wildly inconsistent results". A real VS CPU match,
// the enemy team set to RACES; for every unit: (1) WHAT IS DRAWN = the pixels that change when that unit alone is hidden
// (the clock frozen), (2) at a grid of those pixels, what the board's own pick (ThreeRenderer.pickAtScreen, the click's
// and the hover's rule) names. A drawn pixel that names another body or the ground is a MISS. Also (3) THE DEAD ZONES:
// every page element lying over the board that takes the pointer (the canvas hears nothing under it).
//   RACES=vampire,tangram,kraken TAG=a node playtest_pick.js  -> shots/pick/<TAG>_<n>_<race>.png (green = names the unit,
//   red = a miss) + <TAG>.json. Needs the server (npm start). Never run two probes at once.
// Notes: docs/notes/champions-combat.md "THE BODY IS THE CLICK".
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const REPO = __dirname;
const OUT = path.join(__dirname, 'shots', 'pick'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run';
const MAP = process.env.MAP || '';
const RACES = (process.env.RACES || 'vampire,tangram,kraken,cicada brood,harpy').split(',');
const RACES1 = (process.env.RACES1 || '').split(',').filter(Boolean);   // P1's team too (every body on the board is measured)
const FLAGS = (process.env.FLAGS || '').split(',').filter(Boolean);
const W = +(process.env.W || 1440), H = +(process.env.H || 900), STEP = +(process.env.STEP || 5);
const ZOOM = +(process.env.ZOOM || 1);
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const fast = require(path.join(REPO, 'probe-fast.js'));
  const browser = await fast.launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true });
  await ctx.addInitScript((flags) => { for (const f of flags) { const [k, val] = f.split('='); window[k] = val === undefined ? true : (isNaN(+val) ? val : +val); } }, FLAGS);
  const page = await ctx.newPage();
  const tool = await ctx.newPage(); await tool.goto('about:blank');
  page.on('console', m => { const t = m.text(); if (/\[PICK\]/.test(t)) console.log('CON', t.slice(0, 300)); });
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  await page.bringToFront();
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  await page.evaluate(() => { window.EW_DISABLE_INTRO_CINE = true; });
  await page.evaluate(() => window._goToVsCpu());
  await sleep(2500);
  console.log('launch', await page.evaluate((id) => {
    try {
      const mi = id ? MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id) : -1;
      if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm map ' + mi; }
    } catch (e) { return 'err:' + e.message; }
    return 'none';
  }, MAP));
  await sleep(2500);
  const START = ({ races, races1 }) => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    st.partyMeta[2] = st.partyMeta[2] || [];
    races.forEach((r, i) => { const [race, gender] = r.split(':'); st.partyMeta[2][i] = Object.assign({}, st.partyMeta[2][i] || st.partyMeta[1][0], { race, gender: gender || 'male' }); delete st.partyMeta[2][i].customSpells; delete st.partyMeta[2][i].appearance; });
    races1.forEach((r, i) => { const [race, gender] = r.split(':'); st.partyMeta[1][i] = Object.assign({}, st.partyMeta[1][i] || st.partyMeta[1][0], { race, gender: gender || 'male' }); delete st.partyMeta[1][i].customSpells; delete st.partyMeta[1][i].appearance; });
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  const RS = { races: RACES, races1: RACES1 };
  console.log('start', await page.evaluate(START, RS));
  for (let i = 0; i < 60; i++) { if (await page.evaluate(() => window.GAME?.state?.phase) === 'battle') break; await sleep(1000); }
  { let ok = 0; for (let i = 0; i < 90 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 8 === 7) { console.log('restart (phase ' + ph + ')'); await page.evaluate(START, RS); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 480; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(+(process.env.SETTLE || 15000));
  console.log('units', await page.evaluate(() => JSON.stringify(GAME.state.units.map(u => [u.id, u.player, u.race, u.gender, u.x, u.y, u.z]))));

  /* a P1 unit's turn, no verb armed: the state of mondo's picture */
  await page.evaluate(() => { const st = GAME.state, me = st.units.find(u => u.player === 1 && !u.dead); st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = me.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false; st.actionMode = null; });
  if (process.env.EVAL) console.log('EVAL', await page.evaluate(process.env.EVAL).catch(e => 'ERR ' + e.message));

  /* THE DEAD ZONES */
  const dead = await page.evaluate(() => {
    const cv = (ThreeRenderer.hq && ThreeRenderer.hq.dev && ThreeRenderer.hq.dev.plCanvas) ? ThreeRenderer.hq.dev.plCanvas() : document.querySelector('canvas');
    const seen = new Map(), W = innerWidth, H = innerHeight;
    const nm = e => (e.id ? '#' + e.id : '') + (e.className && e.className.baseVal === undefined ? '.' + String(e.className).trim().split(/\s+/).slice(0, 3).join('.') : '') || e.tagName;
    for (let y = 4; y < H; y += 8) for (let x = 4; x < W; x += 8) {
      const e = document.elementFromPoint(x, y); if (!e || e === cv) continue;
      let r = seen.get(e); if (!r) { const cs = getComputedStyle(e), b = e.getBoundingClientRect();
        let p = e, chain = []; while (p && p !== document.body && chain.length < 4) { chain.push(nm(p)); p = p.parentElement; }
        r = { el: chain.join(' < '), n: 0, box: [b.left | 0, b.top | 0, b.width | 0, b.height | 0], op: cs.opacity, vis: cs.visibility, pe: cs.pointerEvents, cur: cs.cursor, text: (e.textContent || '').trim().slice(0, 30), bg: cs.backgroundColor, kids: e.childElementCount, x0: x, y0: y }; seen.set(e, r); }
      r.n++;
    }
    return [...seen.values()].sort((a, b) => b.n - a.n);
  });
  console.log('DEAD ZONES (elements over the board that take the pointer; n = 8 px cells)');
  dead.forEach(d => console.log('  ', d.n, JSON.stringify(d)));

  /* in-page helpers */
  await page.evaluate(() => {
    const D = ThreeRenderer.hq.dev, S = D.scene();
    window.__pkGroups = () => { const m = {}; S.traverse(n => { if (n._ew_unitId !== undefined && n.isGroup && !(n.parent && n.parent._ew_unitId !== undefined)) m[n._ew_unitId] = n; }); return m; };
    window.__pkCam = () => ThreeCamera.getCamera();
    /* what the pointer's ray meets among the bodies, nearest first (the first six) */
    window.__pkWhat = (x, y) => { const gs = Object.values(window.__pkGroups()), cv = D.plCanvas(), R = cv.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.camera = window.__pkCam();
      rc.setFromCamera(new THREE.Vector2((x - R.left) / R.width * 2 - 1, -((y - R.top) / R.height) * 2 + 1), window.__pkCam());
      return rc.intersectObjects(gs, true).slice(0, 6).map(h => { const o = h.object, m = Array.isArray(o.material) ? o.material[0] : o.material; let p = o, id = null, hid = false, ch = []; while (p) { if (p.visible === false) hid = true; if (ch.length < 5) ch.push(p.name || p.type); if (p._ew_unitId !== undefined && id == null) id = p._ew_unitId; p = p.parent; }
        return { id, d: +h.distance.toFixed(1), type: o.type, chain: ch.join('<'), hid, mvis: m && m.visible, op: m && m.opacity, tr: m && m.transparent, cw: m && m.colorWrite, layers: o.layers.mask, flags: Object.keys(o).filter(k => /^_ew_/.test(k)).join(',') }; }); };
    window.__pkRect = (id) => { const g = window.__pkGroups()[id]; if (!g) return null; const cam = window.__pkCam(), cv = D.plCanvas(), R = cv.getBoundingClientRect();
      const bx = new THREE.Box3().setFromObject(g); if (bx.isEmpty()) return null; const v = new THREE.Vector3(); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let i = 0; i < 8; i++) { v.set(i & 1 ? bx.max.x : bx.min.x, i & 2 ? bx.max.y : bx.min.y, i & 4 ? bx.max.z : bx.min.z).project(cam); const sx = R.left + (v.x + 1) / 2 * R.width, sy = R.top + (1 - v.y) / 2 * R.height; x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy); }
      const pad = 40; return [Math.max(0, x0 - pad) | 0, Math.max(0, y0 - pad) | 0, Math.min(innerWidth, x1 + pad) | 0, Math.min(innerHeight, y1 + pad) | 0]; };
  });
  /* the diff + the overlay, in a blank page */
  const DIFF = async (a, b, rect, step) => tool.evaluate(async ({ a, b, rect, step }) => {
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.src = 'data:image/png;base64,' + s; });
    const A = await load(a), B = await load(b), c = document.createElement('canvas'); c.width = A.width; c.height = A.height; const x = c.getContext('2d');
    x.drawImage(A, 0, 0); const da = x.getImageData(0, 0, c.width, c.height).data; x.drawImage(B, 0, 0); const db = x.getImageData(0, 0, c.width, c.height).data;
    const pts = [];
    for (let py = rect[1]; py < rect[3]; py += step) for (let px = rect[0]; px < rect[2]; px += step) { const i = (py * c.width + px) * 4; if (Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]) > 36) pts.push([px, py]); }
    return pts;
  }, { a, b, rect, step });
  const PAINT = async (a, rect, marks) => tool.evaluate(async ({ a, rect, marks }) => {
    const i = new Image(); await new Promise(r => { i.onload = r; i.src = 'data:image/png;base64,' + a; });
    const k = 2, c = document.createElement('canvas'), w = rect[2] - rect[0], h = rect[3] - rect[1]; c.width = w * k; c.height = h * k; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(i, rect[0], rect[1], w, h, 0, 0, w * k, h * k);
    marks.forEach(m => { if (m[2] === 3) { x.fillStyle = 'rgba(60,170,255,.85)'; x.fillRect((m[0] - rect[0]) * k - 1, (m[1] - rect[1]) * k - 1, 3, 3); return; } x.fillStyle = m[2] === 1 ? 'rgba(0,255,90,.9)' : m[2] === 2 ? 'rgba(255,210,0,.95)' : 'rgba(255,30,30,.95)'; x.fillRect((m[0] - rect[0]) * k - 1, (m[1] - rect[1]) * k - 1, 3, 3); });
    return c.toDataURL('image/png').split(',')[1];
  }, { a, rect, marks });

  const units = await page.evaluate(() => GAME.state.units.filter(u => !u.dead).map(u => ({ id: u.id, race: u.race, player: u.player, x: u.x, y: u.y })));
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const rows = [];
  let n = 0;
  for (const u of units) {
    if (only && only.indexOf(u.race) < 0) continue;
    n++;
    await page.evaluate(({ u, zoom }) => { try { const st = GAME.state; st._blitzActiveUnitId = u.id; st.currentPlayer = st.activePlayer = u.player; st.selectedUnitId = u.id; st.actionMode = null; st.aiThinking = false; } catch (e) {} try { camera.moveTo({ x: u.x, y: u.y, zoom: (typeof getCloseZoom === 'function' ? getCloseZoom() : 1.4) * zoom, duration: 0, _fogAllowed: true }); } catch (e) {} }, { u, zoom: ZOOM });
    await sleep(n === 1 ? 6000 : 3000);
    /* freeze the clock: both pictures are the same instant */
    await page.evaluate(() => { if (!window.__pkNow) { window.__pkNow = performance.now.bind(performance); window.__pkDate = Date.now; window.__pkMix = THREE.AnimationMixer.prototype.update; } const t = window.__pkNow(), d = window.__pkDate(); performance.now = () => t; Date.now = () => d; THREE.AnimationMixer.prototype.update = function () { return this; }; });
    await sleep(700);
    const rect = await page.evaluate((id) => window.__pkRect(id), u.id);
    if (!rect) { console.log('no body', u.race); await page.evaluate(() => { performance.now = window.__pkNow; Date.now = window.__pkDate; THREE.AnimationMixer.prototype.update = window.__pkMix; }); continue; }
    /* its shadow goes first (both pictures without it): the shadow on the ground and on its neighbours is not the body */
    await page.evaluate((id) => { const g = window.__pkGroups()[id]; g.traverse(o => { if (o.castShadow) { o.__pkS = true; o.castShadow = false; } }); GAME.state.actionMode = null; }, u.id);
    await sleep(900);
    const a0 = (await page.screenshot()).toString('base64');
    await sleep(500);
    const a = (await page.screenshot()).toString('base64');
    /* hidden by its layer (the renderer keeps `visible` for itself); the plate over its head stays: the body alone */
    await page.evaluate((id) => { const g = window.__pkGroups()[id]; const hide = (o, body) => { body = body || o._ew_facingSprite || o._ew_batSwarm; if (body) { o.__pkL = o.layers.mask; o.layers.set(31); } o.children.forEach(c => hide(c, body)); }; hide(g, false);   /* the body alone: its ring, its plate and its marks stay */ }, u.id);
    await sleep(500);
    const b = (await page.screenshot()).toString('base64');
    await page.evaluate((id) => { const g = window.__pkGroups()[id]; g.traverse(o => { if (o.__pkL !== undefined) { o.layers.mask = o.__pkL; delete o.__pkL; } if (o.__pkS) { o.castShadow = true; delete o.__pkS; } }); }, u.id);
    await sleep(300);
    const noise = await DIFF(a0, a, rect, STEP), nz = new Set(noise.map(p => p[0] + ',' + p[1]));
    const pts = (await DIFF(a, b, rect, STEP)).filter(p => !nz.has(p[0] + ',' + p[1]));
    console.log('  ', u.race, 'still-picture noise', noise.length, 'drawn', pts.length, 'rect', JSON.stringify(rect));
    if (pts.length < 20 || process.env.RAW) { fs.writeFileSync(path.join(OUT, TAG + '_raw_' + n + 'a.png'), Buffer.from(a, 'base64')); fs.writeFileSync(path.join(OUT, TAG + '_raw_' + n + 'b.png'), Buffer.from(b, 'base64')); }
    const res = await page.evaluate(({ pts, id }) => {
      const cv = ThreeRenderer.hq.dev.plCanvas(); const out = []; let hit = 0, other = 0, ground = 0, dom = 0; const who = {};
      pts.forEach(p => { const el = document.elementFromPoint(p[0], p[1]); if (el !== cv) { dom++; out.push([p[0], p[1], 2]); return; }
        const r = ThreeRenderer.pickAtScreen(p[0], p[1]); if (r && r.unitId === id) { hit++; out.push([p[0], p[1], 1]); } else { if (r && r.unitId != null) { other++; who[r.unitId] = (who[r.unitId] || 0) + 1; } else ground++; out.push([p[0], p[1], 0]); } });
      const ex = out.filter(m => m[2] === 0).filter((m, i, a) => i % Math.max(1, (a.length / 4) | 0) === 0).slice(0, 4).map(m => ({ at: [m[0], m[1]], what: window.__pkWhat(m[0], m[1]) }));
      return { hit, other, ground, dom, who, out, ex };
    }, { pts, id: u.id });
    /* the hover with no verb armed: which square lights when the pointer is on the body's middle */
    const mid = res.out.filter(m => m[2] === 1); let hov = null;
    if (mid.length) { const c = mid[mid.length >> 1]; hov = await page.evaluate(({ c, id }) => { ThreeRenderer.hoverAtScreen(c[0], c[1]); const hl = ThreeRenderer.hoverTile ? ThreeRenderer.hoverTile() : null; const uu = GAME.state.units.find(q => q.id === id); return { at: c, lit: hl, unit: [uu.x, uu.y] }; }, { c, id: u.id }); }
    /* HULL=1: WHERE THE POINTER NAMES THIS BODY, every STEP px of its box (blue), over the picture */
    let cover = null;
    if (process.env.HULL) {
      cover = await page.evaluate(({ rect, id, step }) => { const cv = ThreeRenderer.hq.dev.plCanvas(), o = []; for (let y = rect[1]; y < rect[3]; y += step) for (let x = rect[0]; x < rect[2]; x += step) { if (document.elementFromPoint(x, y) !== cv) continue; const r = ThreeRenderer.pickAtScreen(x, y); if (r && r.unitId === id) o.push([x, y, 3]); } return o; }, { rect, id: u.id, step: STEP + 2 });
    }
    await page.evaluate(() => { performance.now = window.__pkNow; Date.now = window.__pkDate; THREE.AnimationMixer.prototype.update = window.__pkMix; });
    const png = await PAINT(a, rect, cover ? cover : res.out);
    /* HOVER=1: the real mouse on the middle of the body, no verb armed: the whole screen as the player sees it */
    if (process.env.HOVER) {
      const hx = cover && cover.length ? cover.reduce((q, m) => q + m[0], 0) / cover.length : (rect[0] + rect[2]) / 2, hy = cover && cover.length ? cover.reduce((q, m) => q + m[1], 0) / cover.length : (rect[1] + rect[3]) / 2;
      await page.evaluate(() => { GAME.state.actionMode = null; });
      await page.mouse.move(hx - 30, hy - 20); await sleep(300); await page.mouse.move(hx, hy, { steps: 4 }); await sleep(900);
      await page.evaluate(({ hx, hy }) => { let d = document.getElementById('pkCur'); if (!d) { d = document.createElement('div'); d.id = 'pkCur'; d.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;width:22px;height:22px;margin:-11px 0 0 -11px;border:2px solid #fff;border-radius:50%;box-shadow:0 0 0 2px #000, inset 0 0 0 2px #000'; document.body.appendChild(d); } d.style.left = hx + 'px'; d.style.top = hy + 'px'; }, { hx, hy });
      await sleep(400);
      const lit = await page.evaluate(() => ThreeRenderer.hoverTile());
      console.log('  HOVER (real mouse) at', Math.round(hx), Math.round(hy), 'lit', JSON.stringify(lit), 'unit', u.x, u.y);
      await page.screenshot({ path: path.join(OUT, TAG + '_hover_' + u.race.replace(/\W+/g, '_') + '.png') });
      await page.evaluate(() => { const d = document.getElementById('pkCur'); if (d) d.remove(); });
    }
    const file = path.join(OUT, TAG + '_' + n + '_' + u.race.replace(/\W+/g, '_') + '.png'); fs.writeFileSync(file, Buffer.from(png, 'base64'));
    const tot = res.hit + res.other + res.ground + res.dom;
    const row = { race: u.race, id: u.id, drawn: tot, hit: res.hit, pct: tot ? Math.round(res.hit * 1000 / tot) / 10 : 0, ground: res.ground, other: res.other, underHud: res.dom, who: res.who, hover: hov };
    rows.push(row); console.log('PICK', JSON.stringify(row));
    if (process.env.WHAT) res.ex.forEach(e => console.log('   MISS at', JSON.stringify(e.at), '\n      ' + e.what.map(w => JSON.stringify(w)).join('\n      ')));
  }
  fs.writeFileSync(path.join(OUT, TAG + '.json'), JSON.stringify({ dead, rows }, null, 1));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
