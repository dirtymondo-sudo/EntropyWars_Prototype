// playtest_pad.js — A CONTROLLER, SIMULATED (2026-12-27). Repo-only dev tooling: a fake Gamepad-API pad drives the real page (state.js EWPad).
//   node playtest_pad.js [menu,walk,panels,battle]     ROOM=<hq room> · MAP=<pvp map> · PADID="Xbox ..." ; needs npm start. Pictures: shots/pad/.
const REPO = __dirname, pw = require(REPO + '/node_modules/playwright'), fs = require('fs');
const PARTS = (process.argv[2] || 'menu,walk,battle').split(','), OUT = REPO + '/shots/pad'; fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const INIT = (id) => {
  const P = window.__pad = { id, index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [P];
};
(async () => {
  const browser = await require(REPO + '/probe-fast.js').launch(pw.chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 1280), height: +(process.env.H || 720) }, ignoreHTTPSErrors: true });
  await ctx.addInitScript(INIT, process.env.PADID || 'Xbox 360 Controller (XInput STANDARD GAMEPAD)');
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 300)));
  page.on('console', m => { const t = m.text(); if (/EW BUILD|\[PAD\]/i.test(t)) console.log('CON', t.slice(0, 300)); });
  /* held at least two of the game's frames: a slow software picture must not miss the press */
  const frames = n => page.evaluate(n => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), n);
  const press = async (i, hold) => { await page.evaluate(i => { __pad.buttons[i] = { pressed: true, value: 1 }; }, i); await frames(2); if (hold) await sleep(hold); await page.evaluate(i => { __pad.buttons[i] = { pressed: false, value: 0 }; }, i); await frames(2); await sleep(120); };
  const stick = async (ax, x, y, ms) => { await page.evaluate(([a, x, y]) => { __pad.axes[a] = x; __pad.axes[a + 1] = y; }, [ax, x, y]); await sleep(ms); await page.evaluate(a => { __pad.axes[a] = 0; __pad.axes[a + 1] = 0; }, ax); await frames(2); };
  const st = (n) => page.evaluate(() => { const r = document.getElementById('ewPadRing'), on = r && r.style.display === 'block'; let under = ''; if (on) { const b = r.getBoundingClientRect(), e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); under = e ? ((e.closest('button') || e).textContent || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 50) : ''; }
    const pg = document.querySelector('.title-page.active'); return { ctx: EWPad.debugContext(), dev: EWInput.device, ring: under, page: pg && pg.id }; }).then(o => (console.log(n, JSON.stringify(o)), o));
  const shot = async n => { await page.screenshot({ path: OUT + '/' + n + '.png' }); console.log('SHOT', n); };
  await page.goto('http://localhost:3000/', { waitUntil: 'load', timeout: 180000 });
  for (let i = 0; i < 180; i++) { if (await page.evaluate(() => typeof window._goToVsCpu === 'function' && !!window.GAME && !!window.EWPad && (!window._titleReady || window._titleReady())).catch(() => false)) break; await sleep(1000); }
  await page.evaluate(() => { try { window.doorIdentSkip(); } catch (e) {} }); await sleep(2500);
  const H = { page, press, stick, st, shot, sleep, frames };
  for (const p of PARTS) { console.log('=== ' + p); await module.exports.PART[p](H); }
  await browser.close(); process.exit(0);
})().catch(e => { console.error('PROBE FAIL', e); process.exit(1); });
const A = 0, B = 1, X = 2, Y = 3, LB = 4, RB = 5, MAPB = 8, START = 9, UP = 12, DOWN = 13, LEFT = 14, RIGHT = 15;
exports.PART = {
  async menu({ page, press, stick, st, shot, sleep }) {
    await st('title'); await press(A); await sleep(5000); await st('main menu'); await shot('main_menu');
    for (const [n, b] of [['down', DOWN], ['down', DOWN], ['right', RIGHT], ['up', UP]]) { await press(b); await st(n); }
    await page.evaluate(() => { const b = [...document.querySelectorAll('button,[role=button]')].find(x => x.getClientRects().length && /settings/i.test(x.textContent)); console.log('[PAD] settings button', !!b); if (b) b.click(); }); await sleep(1500);
    await st('settings'); for (let i = 0; i < 3; i++) { await press(RB); await st('RB'); }
    await shot('settings_controls'); for (let i = 0; i < 12; i++) await press(DOWN); await st('down x12'); await shot('settings_scrolled');
    await stick(2, 0.8, -0.5, 500); await st('pointer'); await shot('settings_pointer');
    await press(B); await sleep(1200); await st('B');
  },
  async walk({ page, press, stick, st, shot, sleep, frames }) {
    const fast = require('./probe-fast.js');
    await page.evaluate(r => { window.EW_HQ_NO_SURVEY = true; try { if (GS && GAME.state.gameState === GS.TITLE) window.enterGameFromTitle(); } catch (e) {} window._hqEnter({ from: 'play', room: r }); }, process.env.ROOM || 'central_egress');
    await fast.roomReady(page, { timeout: 240000 }); await sleep(4000);
    const w = n => page.evaluate(() => { const k = ThreeRenderer.hq.dev.walk(), t = ThreeRenderer.hq.target(), p = document.getElementById('hqPrompt'); return { x: +k.x.toFixed(2), z: +k.z.toFixed(2), y: +k.y.toFixed(2), air: k.air, yaw: +k.camYaw.toFixed(2), fp: k.fp, paused: k.paused, keys: Object.keys(k.keys).filter(q => k.keys[q]).join(), target: t && (t.kind + ':' + t.id), prompt: p && p.style.display !== 'none' ? p.innerText.replace(/\s+/g, ' ') : '' }; }).then(o => (console.log('  ' + n, JSON.stringify(o)), o));
    await st('walk'); await w('start'); await stick(2, 0.9, 0, 700); await w('looked right'); await stick(0, 0, -1, 2500); await w('walked'); await shot('walk');
    await page.evaluate(() => { __pad.buttons[0] = { pressed: true, value: 1 }; }); await frames(3); await w('A held'); await page.evaluate(() => { __pad.buttons[0] = { pressed: false, value: 0 }; }); await sleep(1500); await w('A let go');
    await press(11); await w('R3 view'); await press(11); await press(LEFT); await w('zoom');
    /* stand before somebody */
    const who = await page.evaluate(() => { const c = ThreeRenderer.hq.dev.chars().filter(c => c.kind !== 'player')[0]; if (!c) return null; const a = (c.face || 0) * Math.PI / 180; ThreeRenderer.hq.dev.teleport({ x: c.x + Math.sin(a) * 1.3, z: c.z - Math.cos(a) * 1.3, face: (c.face || 0) + 180 }); return c.id; });
    console.log('  before', who); await sleep(1500); const t = await w('before them'); await shot('prompt'); await press(t.target ? A : Y); await sleep(900); await st('A = talk'); await shot('talk');
    for (let i = 0; i < 8; i++) { const c = await st('talk ' + i); if (c.ctx === 'walk') break; await press(i > 5 ? B : A); await sleep(500); }
    await press(START); await sleep(900); await st('START'); await shot('pause'); await press(DOWN); await st('down'); await press(A); await sleep(400); await st('A'); await press(B); await sleep(500); await press(B); await sleep(500); await st('B');
    if ((await st('?')).ctx !== 'walk') { await press(START); await sleep(500); }
    await press(MAPB); await sleep(1500); await st('MAP'); await shot('map'); await press(B); await sleep(600); await st('B'); await w('end');
    await press(RB); await sleep(1000); await w('RB'); await press(DOWN); await sleep(800); await w('board'); await shot('board');
    console.log('  ride', JSON.stringify(await page.evaluate(() => ThreeRenderer.hq.touch.status())));
  },
  async panels({ page, press, st, shot, sleep }) {   // the pause menu + the map only: where the ring starts, and that it moves
    await page.evaluate(() => { window.EW_HQ_NO_SURVEY = true; try { if (GAME.state.gameState === GS.TITLE) window.enterGameFromTitle(); } catch (e) {} window._hqEnter({ from: 'play', room: 'central_egress' }); });
    await require('./probe-fast.js').roomReady(page, { timeout: 240000 }); await sleep(2500);
    await press(START); await sleep(3500); await st('START'); await shot('pause'); await press(DOWN); await st('down'); await press(A); await sleep(600); await st('A'); await shot('pause_page'); await press(B); await sleep(500); await st('B');
    for (let i = 0; i < 3 && (await st('?')).ctx !== 'walk'; i++) { await press(B); await sleep(500); }
    await press(MAPB); await sleep(3500); await st('MAP'); await shot('map_open'); await press(DOWN); await st('down'); await press(DOWN); await st('down'); await shot('map'); await press(B); await sleep(600); await st('B');
  },
  async battle({ page, press, stick, st, shot, sleep }) {
    await page.evaluate(() => { try { if (GAME.state.gameState === GS.TITLE) window.enterGameFromTitle(); } catch (e) {} window.EW_DISABLE_INTRO_CINE = true; window._goToVsCpu(); }); await sleep(2500);
    await st('match select'); await shot('match_select'); for (const b of [DOWN, DOWN, RIGHT, RIGHT]) { await press(b); await st('step'); }
    const MAP = process.env.MAP || 'prebuilt_training';
    await page.evaluate(id => { let mi = MS_MAP_LIST.findIndex(x => x.modeId === id || x.id === id); if (mi < 0) mi = 0; _msSelectedMap = mi; const gi = MS_GAME_MODES.findIndex(x => x.id === 'tdm'); if (gi >= 0) _msSelectedGM = gi; window._msConfirm(); }, MAP); await sleep(9000);
    await st('party'); await shot('party'); for (const b of [RIGHT, DOWN, DOWN]) { await press(b); await st('step'); }
    const go = () => page.evaluate(() => { try { window.applyPartyBuild(false); } catch (e) {} GAME.state.teamLockedIn = true; try { window.startMatch(); } catch (e) { return e.message; } return 'started'; });
    console.log(await go()); let ok = 0; for (let i = 0; i < 150 && ok < 4; i++) { await sleep(1000); if (await page.evaluate(() => GAME.state.phase) === 'battle') ok++; else { ok = 0; if (i % 10 === 9) await go(); } }
    for (let i = 0; i < 200; i++) { if (!(await page.evaluate(() => { const v = e => e && e.offsetParent && getComputedStyle(e).opacity > 0.1; return [...document.querySelectorAll('.ls-status, .ls-hint')].some(v); }))) break; await sleep(1000); }
    const b = n => page.evaluate(() => { const s = GAME.state, u = s.units.find(x => x.id === s._blitzActiveUnitId), h = window._hrlgPad; return { active: s.activePlayer, unit: u && u.race, at: u && [u.x, u.y], ap: u && u.ap, mode: s.actionMode, tool: s.selectedTool, cur: [s._kbCursorX, s._kbCursorY], view: h && h.view, blades: h && h.blades, sel: [...document.querySelectorAll('.hrlg-blade.sel')].map(e => e.innerText.replace(/\s+/g, ' ').slice(0, 30)).join('|'), yaw: Math.round(s.dioramaYawDeg || 0) }; }).then(o => (console.log('  ' + n, JSON.stringify(o)), o));
    for (let i = 0; i < 120; i++) { if (await page.evaluate(() => GAME.state.activePlayer === 1 && !!window._hrlgPad && window._hrlgPad.blades > 0)) break; await sleep(1000); }
    await sleep(4000); await st('battle'); await b('turn'); await shot('battle_menu'); if (process.env.FO) return module.exports.faceoff({ page, press, st, shot, sleep, b });
    await press(DOWN); await b('down'); await press(UP); await b('up'); await press(B); await b('B at the root (the turn must stay)');
    await press(A); await sleep(2500); await st('A'); await b('A'); await shot('battle_aim');
    for (const k of [UP, RIGHT, UP]) { await press(k); await sleep(400); await b('cursor'); } await shot('battle_cursor');
    await press(A); await sleep(3500); await b('A confirm'); await shot('battle_after');
    await stick(2, 0.9, 0, 900); await b('camera'); await press(START); await sleep(700); await st('START'); await shot('battle_pause'); await press(DOWN); await st('down'); await press(B); await sleep(500); await st('B');
    await press(B); await sleep(800); await b('B');
  },
};
/* FO=1 battle: an enemy set down beside the unit, the attack aimed: the paper's button pictures, the pointer hidden and back, the tools ring, no key words left */
exports.faceoff = async ({ page, press, st, shot, sleep, b }) => {
  const words = n => page.evaluate(() => { const v = e => { const r = e.getBoundingClientRect(); return r.width && getComputedStyle(e).visibility !== 'hidden'; }, w = document.createTreeWalker(document.body, 4), out = []; while (w.nextNode()) { const t = w.currentNode, p = t.parentElement; if (p && !/SCRIPT|STYLE/.test(p.tagName) && /\b(ESC|ENTER|SPACE|WASD|[Cc]lick|CLICK|[Hh]over|DRAG|WHEEL)\b|^\s*[QEFBTXC]\s*$/.test(t.nodeValue) && p.getClientRects().length && v(p)) out.push(t.nodeValue.trim().slice(0, 60) + ' <' + p.className + '>'); } return { nocur: document.documentElement.classList.contains('ew-nocur'), hidden: EWInput.mouseHidden, cursor: getComputedStyle(document.elementFromPoint(640, 300)).cursor, fo: [...document.querySelectorAll('.fo-k')].map(e => e.innerHTML.includes('<svg') ? 'PIC ' + e.querySelector('svg').getAttribute('aria-label') : e.textContent), out }; }).then(o => console.log('  words ' + n, JSON.stringify(o)));
  await page.evaluate(() => { const s = GAME.state, u = s.units.find(x => x.id === s._blitzActiveUnitId), e = s.units.filter(x => x.player !== u.player); [[0, -1], [1, -1], [0, -2]].forEach(([dx, dy], i) => { if (e[i]) { e[i].x = u.x + dx; e[i].y = u.y + dy; } }); window.renderBoard && renderBoard(); window.renderAll && renderAll(); });
  await sleep(2500); await press(DOWN); await press(UP); await sleep(600); await press(DOWN); await b('attack row'); await shot('fo_menu'); await press(A); await sleep(2500); await b('A = attack'); await st('aim'); await words('aim'); await shot('fo_aim');
  await press(RB); await sleep(1500); await b('RB'); await words('RB'); await shot('fo_rb'); await press(RIGHT); await sleep(1000); await b('right = target'); await shot('fo_target');
  await page.mouse.move(300, 300); await page.mouse.move(420, 340, { steps: 6 }); await page.evaluate(() => 1); await words('mouse moved'); await sleep(3200); await press(B); await words('pad again');
  for (let i = 0; i < 4; i++) { await press(B); await sleep(500); } await b('root');
  await press(DOWN); await press(A); await sleep(1200); await b('abilities'); await shot('fo_abilities'); for (let i = 0; i < 6; i++) { await press(A); await sleep(1500); const o = await b('spell ' + i); if (o.view === 'aim' || await page.evaluate(() => !!document.querySelector('.fo-k'))) break; await press(DOWN); } await words('spell'); await shot('fo_spell');
  for (let i = 0; i < 4; i++) { await press(B); await sleep(500); } await press(LEFT); await sleep(500); await st('left = tools'); await shot('fo_tools'); await press(DOWN); await st('tools down'); await press(B); await sleep(400); await st('back');
};
