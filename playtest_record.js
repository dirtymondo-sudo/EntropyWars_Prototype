// playtest_record.js — THE SPELL RECORDER (2026-12-04, mondo: "screen record during battle, but only during the spell animations, and
// make an mp4"). Repo-only dev tooling, never uploaded to R2, nothing in it reaches a player.
// A real VS CPU match on MAP; each act is cast through the real engine call (GAME.doSpell / doEntropyStrike) on a PAUSED page clock
// (Playwright clock) stepped one 60th of a second at a time, a picture a step, so the cloud's 1-2 frames a second come out as a smooth
// 60 FPS video. The page's CSS animations (banners, the strike's panes) are paused and seeked to the same clock every step.
// The Entropy Gauge is filled by the probe before each strike (the dev refill: the game itself is not changed).
// Every act is cast once unrecorded first (its models, clips and VFX files load), then staged again and recorded.
//   MAP=prebuilt_training RACES=demiurge/male,saturn/male FOES=werewolf/male,vampire/female ACTS=strike:human,demiurge:dmTesseract \
//   TAG=training node playtest_record.js   ->  OUT/<TAG>_<act>.mp4 (+ OUT/frames/... removed after encoding)
// MAP = a match-select modeId or a /label regex/ (e.g. MAP=/threshold/i) · GPU (default webgl2 = the node renderer on WebGL 2)
// VW/VH (1280x720) · FPS (60) · MAXS (seconds cap a clip, 24) · TAIL (ms after the action ends, 500) · KEEP=1 keeps the frames
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
process.env.EW_PROBE_NO_HOLD = '1';   // the clock is paused for every picture: no frame to hold
const REPO = __dirname;
const OUT = process.env.OUT || path.join(REPO, 'shots', 'record'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'rec', MAPQ = process.env.MAP || 'prebuilt_training', GPU = process.env.GPU || 'webgl2';
const RG = (process.env.RACES || 'demiurge/male').split(',').map(x => x.split('/'));
const FG = (process.env.FOES || '').split(',').filter(Boolean).map(x => x.split('/'));
const ACTS = (process.env.ACTS || 'strike:human').split(',').filter(Boolean);
const FPS = +(process.env.FPS || 60), MAXS = +(process.env.MAXS || 24), TAIL = +(process.env.TAIL || 500);
const VW = +(process.env.VW || 1280), VH = +(process.env.VH || 720);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const T00 = Date.now(), lap = (s) => console.log('T+' + Math.round((Date.now() - T00) / 1000) + 's ' + s);

(async () => {
  const browser = await require(path.join(REPO, 'probe-fast.js')).launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(() => { try { localStorage.setItem('ew_cinematicActionCam', '1'); localStorage.setItem('ew_tutorialDone', '1'); } catch (e) {} window.EW_DISABLE_INTRO_CINE = true; });
  const page = await ctx.newPage();
  const errs = [];
  page.on('console', m => { const t = m.text(); if (m.type() === 'error' && !/Raycaster|Failed to load resource|ERR_|favicon/.test(t)) errs.push(t.slice(0, 200)); });
  page.on('pageerror', e => { console.log('PAGEERR', String(e.stack || e.message).slice(0, 900)); errs.push('PAGEERR ' + e.message.slice(0, 200)); });
  if (!process.env.NOCLOCK) await page.clock.install();
  await page.goto('http://localhost:' + (process.env.PORT || 3000) + '/?nomenu3d&ew_gpu=' + GPU, { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME).catch(() => false)) break; await sleep(1000); }
  await sleep(4000);
  console.log('build', await page.evaluate(() => JSON.stringify(window.EW_BUILD || null)));
  console.log('renderer', await page.evaluate(() => { try { const r = ThreeRenderer.hq.dev.renderer(); return (r && (r.isWebGPURenderer ? 'node renderer ' + ((r.backend && r.backend.isWebGPUBackend) ? 'webgpu' : 'webgl2') : 'classic webgl')); } catch (e) { return 'n/a'; } }));
  await page.evaluate(() => window._goToVsCpu()); await sleep(2500);
  const LAUNCH = (q) => { try {
      let mi = -1; if (q.charAt(0) === '/') { const m = /^\/(.*)\/([a-z]*)$/.exec(q), re = new RegExp(m[1], m[2]); mi = MS_MAP_LIST.findIndex(x => re.test(x.name) || re.test(x.modeId)); }
      else mi = MS_MAP_LIST.findIndex(x => x.modeId === q || x.id === q);
      if (mi >= 0) _msSelectedMap = mi;
      const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi;
      window.__recMap = mi >= 0 ? MS_MAP_LIST[mi].modeId : null;
      if (typeof window._msConfirm === 'function') { window._msConfirm(); return 'confirm ' + (mi >= 0 ? MS_MAP_LIST[mi].modeId + ' (' + MS_MAP_LIST[mi].name + ')' : 'NOT FOUND ' + q); }
    } catch (e) { return 'err:' + e.message; } return 'none'; };
  console.log('launch', await page.evaluate(LAUNCH, MAPQ));
  { let aw = 'none'; for (let i = 0; i < 120; i++) { aw = await page.evaluate(() => { try { const a = (typeof window.hqArenaOf === 'function' && window.__recMap) ? window.hqArenaOf(window.__recMap) : null; return !a ? 'none' : a.ready ? 'ready' : a.failed ? 'failed' : 'wait'; } catch (e) { return 'err'; } }); if (aw !== 'wait') break; await sleep(1000); } console.log('arena room ' + aw); await sleep(1500); }
  await page.evaluate(([rg, fg]) => { window.__recRG = rg; window.__recFG = fg; }, [RG, FG]);
  const START = () => { const st = GAME.state; try { window.applyPartyBuild(false); } catch (e) {}
    const lay = (p, list) => { if (!list || !list.length) return; st.partyMeta[p] = st.partyMeta[p] || []; list.forEach((r, i) => { st.partyMeta[p][i] = Object.assign({}, st.partyMeta[p][i], { race: r[0], gender: r[1] || 'male' }); delete st.partyMeta[p][i].customSpells; delete st.partyMeta[p][i].appearance; }); };
    lay(1, window.__recRG); lay(2, window.__recFG);
    st.teamLockedIn = true; try { window.startMatch(); } catch (e) { return 'err ' + e.message; } return 'started'; };
  console.log('start', await page.evaluate(START));
  { let ok = 0; for (let i = 0; i < 120 && ok < 5; i++) { await sleep(1000); const ph = await page.evaluate(() => GAME.state.phase); if (ph === 'battle') ok++; else { ok = 0; if (i % 10 === 9) { console.log('restart (phase ' + ph + ')'); await page.evaluate(LAUNCH, MAPQ); await sleep(2500); await page.evaluate(START); } } } }
  await page.evaluate(() => { window.GAME.state.controllers = { 1: 'local', 2: 'local' }; });
  const LOADING = () => { const vis = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis) || [...document.querySelectorAll('div,span')].some(e => e.childElementCount === 0 && /TAP TO SKIP/.test(e.textContent) && vis(e)); };
  for (let i = 0; i < 600; i++) { if (!(await page.evaluate(LOADING).catch(() => true))) break; if (i % 30 === 0) console.log('loading…'); await sleep(1000); }
  await sleep(8000);
  lap('match on: ' + await page.evaluate(() => GAME.state.units.map(u => 'P' + u.player + ' ' + u.race + '/' + u.gender).join(', ')));
  /* the spot: the flattest open ground near the middle with room round it */
  console.log('spot', await page.evaluate(() => {
    const bw = GAME.bw(), bh = GAME.bh(); let best = null, bs = 1e9;
    for (let y = 2; y < bh - 2; y++) for (let x = 2; x < bw - 4; x++) { let hs = [], bad = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 4; dx++) { const X = x + dx, Y = y + dy; if (!GAME.isInside(X, Y)) { bad += 5; continue; } hs.push(getHeightAt(X, Y) || 0); try { if (getObjectAt(X, Y)) bad += 2; if (typeof isWaterTile === 'function' && isWaterTile(X, Y)) bad += 3; } catch (e) {} }
      const s = (Math.max(...hs) - Math.min(...hs)) * 4 + bad + Math.hypot(x + 1 - bw / 2, y - bh / 2) * 0.3; if (s < bs) { bs = s; best = { x, y }; } }
    window.__recSpot = best || { x: bw >> 1, y: bh >> 1 }; return JSON.stringify(window.__recSpot) + ' of ' + bw + 'x' + bh; }));
  /* THE STAGE: the caster at the spot, the foes in a knot `gap` squares east (a 3-wide front, so an area spell finds them all),
     the rest of his team a square behind him; everyone at full health (9000), no statuses, no cooldowns */
  const STAGE = ([race, gap]) => { const st = GAME.state, P = window.__recSpot, put = (u, x, y) => { u.x = x; u.y = y; try { u.z = getHeightAt(x, y); } catch (e) {} };
    const mine = st.units.filter(u => u.player === 1), foes = st.units.filter(u => u.player === 2);
    const pg = (race && mine.find(u => u.race === race)) || mine[0]; if (!pg) return { err: 'no caster ' + race };
    st.units.forEach(u => { u.dead = false; u._dying = false; u.maxHp = Math.max(u.maxHp, 9000); u.hp = u.maxHp; u.status = {}; u._stHold = {}; u.statuses && (u.statuses.length = 0); u.mp = u.maxMp = Math.max(u.maxMp || 0, 400); u._spellCooldowns = {}; u._spellsUsedThisTurn = {}; u._lastComboRound = -99; });
    try { (st.deployables || []).length = 0; } catch (e) {} try { if (st._activeZones) st._activeZones.length = 0; } catch (e) {}
    put(pg, P.x, P.y);
    const fs0 = [[0, 0], [1, -1], [1, 1], [2, 0], [0, -2], [0, 2]]; foes.forEach((u, i) => { const o = fs0[i] || [3, i - 6]; put(u, Math.min(GAME.bw() - 1, P.x + gap + o[0]), Math.max(0, Math.min(GAME.bh() - 1, P.y + o[1]))); });
    const ms0 = [[-1, -1], [-1, 1], [-2, 0], [-1, -2], [-1, 2]]; mine.filter(u => u !== pg).forEach((u, i) => { const o = ms0[i] || [-3, i]; put(u, Math.max(0, P.x + o[0]), Math.max(0, Math.min(GAME.bh() - 1, P.y + o[1]))); });
    st.units.forEach(u => { try { setUnitFacing(u, u.player === 1 ? 1 : -1, 0); } catch (e) {} });
    st.controllers = { 1: 'local', 2: 'local' }; st._blitzActiveUnitId = pg.id; st.selectedUnitId = pg.id; st.aiThinking = false; st.currentPlayer = 1; st._actionExecuting = false; st.winner = null;
    pg.ap = 9; pg.movesLeft = 9; pg.hasMoved = false; pg.hasAttacked = false;
    try { ThreeRenderer.invalidateUnits(); GAME.markDirty(); GAME.renderIfDirty && GAME.renderIfDirty(); } catch (e) {}
    window.__recId = pg.id; window.__recFoe = foes[0] && foes[0].id; window.__recPal = (mine.find(u => u !== pg) || {}).id;
    return { ok: 'staged ' + pg.race + ' at ' + pg.x + ',' + pg.y };
  };
  /* every unit has its body and a clip playing (never film a body standing still for its clips) */
  const READY = () => GAME.state.units.filter(u => !u.dead).every(u => { try { const a = ThreeRenderer.devUnitAnim(u.id); return a && a.cur; } catch (e) { return false; } });
  /* THE CAST: a strike (the gauge filled first) or a spell at the foe / the friend / itself, or a tile near the foes */
  const FIRE = ([kind, arg]) => { const st = GAME.state, pg = st.units.find(u => u.id === window.__recId), foe = st.units.find(u => u.id === window.__recFoe), pal = st.units.find(u => u.id === window.__recPal);
    if (kind === 'strike') { st.entropyGauge = st.entropyGauge || {}; st.entropyGauge[1] = window.ENTROPY_GAUGE_MAX || 100; try { if (window._updateEntropyGaugeHUD) window._updateEntropyGaugeHUD(); } catch (e) {} const ms = window.doEntropyStrike(pg, arg); return ms ? 'strike ' + arg + ' ' + ms + ' ms' : 'strike refused'; }
    const sp = JSON.parse(JSON.stringify(SPELL_BY_ID[arg])); if (!sp) return 'no spell ' + arg;
    pg.spells = [sp]; pg._spellSlots = [arg];
    const self = !!sp.aoeOriginSelf || !(sp.range > 0), order = self ? [pg, foe, pal] : (sp.type === 'heal' || sp.type === 'buff') ? [pal, pg, foe] : [foe, pal, pg];
    const arm = () => { pg.ap = 9; pg._spellCooldowns = {}; pg._spellsUsedThisTurn = {}; pg.mp = 400; st.actionMode = 'spell'; st.selectedTool = sp.name; };
    for (const t of order) { if (!t) continue; arm(); const r = GAME.doSpell(pg, t.x, t.y, t.z); if (r) return 'spell ' + arg + ' on ' + (t === pg ? 'self' : t === pal ? 'friend' : 'foe'); }
    for (const [dx, dy] of [[1, 0], [2, 0], [2, 1], [1, 1], [1, -1], [3, 0], [0, 1]]) { const X = pg.x + dx, Y = pg.y + dy; if (!GAME.isInside(X, Y) || st.units.some(u => !u.dead && u.x === X && u.y === Y)) continue; arm(); const r = GAME.doSpell(pg, X, Y, getHeightAt(X, Y)); if (r) return 'spell ' + arg + ' on tile +' + dx + ',' + dy; }
    return 'spell refused ' + arg; };
  const BUSY = () => { try { return !!GAME.state._actionExecuting || (typeof camera !== 'undefined' && camera._cineShotId != null) || !!document.querySelector('.ews-root, .ews-overlay, .entropy-strike-cine'); } catch (e) { return !!GAME.state._actionExecuting; } };
  /* the page's CSS animations follow the paused clock: each one is paused and set to (clock now - when it was first seen) */
  const CSS_SYNC = (t) => { window.__recT = t; let n = 0; for (const a of document.getAnimations()) { try { if (a.__recS == null) { a.__recS = t; a.pause(); } const end = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming().endTime : Infinity; const ct = t - a.__recS; if (isFinite(end) && ct >= end) { a.finish(); } else { a.currentTime = ct; } n++; } catch (e) {} } return n; };
  const CSS_FREE = () => { for (const a of document.getAnimations()) { try { if (a.__recS != null) { a.__recS = null; a.play(); } } catch (e) {} } };
  const PAUSE = async () => { for (let k = 1; k <= 12; k++) { try { await page.clock.pauseAt(new Date((await page.evaluate(() => Date.now())) + 300 * k * k)); return true; } catch (e) { if (k === 12) console.log('  pause failed', String(e.message).slice(0, 80)); } } return false; };
  const parse = (a) => { if (a.indexOf('strike:') === 0) return { kind: 'strike', arg: a.slice(7), race: null, name: 'strike_' + a.slice(7) }; const [race, id] = a.split(':'); return { kind: 'spell', arg: id, race, name: race.replace(/\s+/g, '-') + '_' + id }; };
  const summary = [];
  for (const a0 of ACTS) {
    const A = parse(a0);
    const gap = A.kind === 'strike' ? 2 : await page.evaluate((id) => { const s = SPELL_BY_ID[id]; if (!s) return 2; if (s.aoeOriginSelf || !(s.range > 0)) return 1; return Math.max(1, Math.min(3, s.range || 1)); }, A.arg);
    /* 1. the rehearsal: cast once in the page's own time, unrecorded (every file the act needs comes in) */
    let st0 = await page.evaluate(STAGE, [A.race, gap]); if (st0.err) { console.log('SKIP', a0, st0.err); summary.push([a0, 'SKIP ' + st0.err]); continue; }
    for (let i = 0; i < 90; i++) { if (await page.evaluate(READY).catch(() => false)) break; await sleep(1000); }
    await sleep(3000);
    if (!process.env.DBGONLY) console.log('REHEARSE', a0, await page.evaluate(FIRE, [A.kind, A.arg]).catch(e => 'threw ' + e.message));
    await sleep(1500); for (let i = 0; i < 240; i++) { if (!(await page.evaluate(BUSY).catch(() => false))) break; await sleep(1000); }
    await sleep(4000);
    /* 2. the take */
    st0 = await page.evaluate(STAGE, [A.race, gap]); console.log(st0.ok);
    for (let i = 0; i < 90; i++) { if (await page.evaluate(READY).catch(() => false)) break; await sleep(1000); }
    await sleep(6000);   // the bodies settle into their idles where they were put, the plates and the camera catch up
    const dir = path.join(OUT, 'frames', TAG + '_' + A.name); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
    if (process.env.DBG) { await page.screenshot({ path: path.join(OUT, TAG + '_pre.jpg'), type: 'jpeg' }); console.log('DBG', JSON.stringify(await page.evaluate(() => { const c = [...document.querySelectorAll('canvas')].map(c => c.id + ' ' + c.width + 'x' + c.height + ' ' + getComputedStyle(c).display + ' ' + getComputedStyle(c).visibility + ' op' + getComputedStyle(c).opacity + ' z' + getComputedStyle(c).zIndex); return c; }))); if (process.env.DBGEVAL) console.log('DBGEVAL', JSON.stringify(await page.evaluate(process.env.DBGEVAL).catch(e => 'threw ' + e.message))); if (process.env.DBGONLY) { await browser.close(); process.exit(0); } }
    if (!(await PAUSE())) { summary.push([a0, 'clock would not pause']); continue; }
    await page.clock.runFor(50);
    /* a clean picture: the match HUD (scoreboard, turn column, command rig, log, minimap) is hidden for the take; the spell's own
       letterbox + name, the strike's panes and banners, the plates and the hit numbers stay */
    await page.evaluate(() => { let st = document.getElementById('rec-hide'); if (!st) { st = document.createElement('style'); st.id = 'rec-hide'; document.head.appendChild(st); } st.textContent = '#reactHudLayer > *, #ewCombatLog, #ewMinimap, #battleMinimap, #battleSubtitleText, .ew-ap-press, .ew-reserves-box, #ew-spell-descbar, .rec-hid { visibility: hidden !important; }';
      /* the combat log's own box (found by its title: it fades out under a spell's camera, a few frames too late) */
      [...document.querySelectorAll('span,div')].filter(e => e.childElementCount === 0 && /^COMBAT LOG$/.test(e.textContent.trim())).forEach(e => { let q = e; for (let i = 0; i < 12 && q && q !== document.body; i++, q = q.parentElement) { const cs = getComputedStyle(q); if (cs.position === 'fixed' || cs.position === 'absolute') { q.classList.add('rec-hid'); break; } } }); });
    await page.evaluate(CSS_SYNC, 0);
    const fired = await page.evaluate(FIRE, [A.kind, A.arg]).catch(e => 'threw ' + e.message);
    lap('TAKE ' + a0 + ': ' + fired);
    if (!/^(strike|spell) /.test(fired) || /refused|no spell/.test(fired)) { summary.push([a0, fired]); await page.clock.resume(); continue; }
    let f = 0, done = null, prev = 0; const tf0 = Date.now();
    for (; f < MAXS * FPS; f++) {
      const want = Math.round((f + 1) * 1000 / FPS); try { await page.clock.runFor(want - prev); } catch (e) { console.log('  runFor', String(e.message).slice(0, 100)); } prev = want;
      await page.evaluate(CSS_SYNC, want);
      await page.screenshot({ path: path.join(dir, 'f' + String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 94, timeout: 60000 }).catch(e => console.log('  shot', String(e.message).slice(0, 80)));
      if (process.env.DOMDUMP && f === +process.env.DOMDUMP) console.log('DOM', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('body *')].filter(e => { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false; const r = e.getBoundingClientRect(); if (r.width < 20 || r.height < 10) return false; const p = e.parentElement; return !p || p === document.body || getComputedStyle(p).position === 'static' && p.parentElement === document.body || (cs.position === 'fixed' || cs.position === 'absolute') && !(p.closest('[data-recdump]')); }).slice(0, 80).map(e => (e.tagName + '#' + e.id + '.' + String(e.className && e.className.baseVal != null ? e.className.baseVal : e.className).slice(0, 60) + ' ' + Math.round(e.getBoundingClientRect().x) + ',' + Math.round(e.getBoundingClientRect().y) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height) + ' p:' + (e.parentElement.id || e.parentElement.className || e.parentElement.tagName))))));
      if (done == null && f > FPS * 0.5 && !(await page.evaluate(BUSY).catch(() => false))) done = f;
      if (done != null && (f - done) * 1000 / FPS >= TAIL) { f++; break; }
      if (f % 60 === 59) lap('  ' + a0 + ' frame ' + (f + 1) + ' (' + ((Date.now() - tf0) / (f + 1) / 1000).toFixed(2) + ' s a frame)');
    }
    await page.evaluate(CSS_FREE); await page.evaluate(() => { const st = document.getElementById('rec-hide'); if (st) st.textContent = ''; document.querySelectorAll('.rec-hid').forEach(e => e.classList.remove('rec-hid')); }); await page.clock.resume();
    const mp4 = path.join(OUT, TAG + '_' + A.name + '.mp4');
    try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%05d.jpg'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]); } catch (e) { console.log('ffmpeg failed', String(e.message).slice(0, 200)); }
    lap('CLIP ' + mp4 + ' ' + f + ' frames = ' + (f / FPS).toFixed(2) + ' s' + (done == null ? ' (CAPPED, the action ran past ' + MAXS + ' s)' : ''));
    summary.push([a0, fired, f, done == null ? 'capped' : 'ok', mp4]);
    if (!process.env.KEEP) fs.rmSync(dir, { recursive: true, force: true });
    for (let i = 0; i < 60; i++) { if (!(await page.evaluate(BUSY).catch(() => false))) break; await sleep(1000); }
    await sleep(2000);
  }
  console.log('SUMMARY ' + JSON.stringify(summary, null, 1));
  console.log('ERRORS', errs.length, JSON.stringify(errs.slice(0, 10)));
  await browser.close();
})().catch(e => { console.error('FATAL', e); process.exit(1); });
