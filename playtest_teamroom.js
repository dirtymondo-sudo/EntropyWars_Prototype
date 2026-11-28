// playtest_teamroom.js — THE TEAM ROOM PROBE (2026-11-28; repo-only dev tooling, never uploaded to R2).
// Opens Select Your Team (VS CPU) with a saved team of big units (Janus, both Demiurge forms, the Sea Nettle) and shoots the room
// (THE HIGH CEILING), then presses RANDOM, EDIT, SAVE TEAM and checks the forge opened on the rolled units and the desk came back
// on the saved team (THE RANDOM TEAM, KEPT). Needs the server (npm start). Out: shots/teamroom/<TAG>_*.png
//   TAG=a node playtest_teamroom.js · GPU=webgpu (with EW_PROBE_HEADFUL=1 EW_PROBE_GL=webgpu xvfb-run -a) draws on WebGPU.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'shots', 'teamroom'); fs.mkdirSync(OUT, { recursive: true });
const TAG = process.env.TAG || 'run', SKIP_RANDOM = !!process.env.NO_RANDOM;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const BIG = (process.env.TEAM || 'janus:male,demiurge:female,demiurge:male,jellyfish:female').split(',').map(x => x.split(':'));
(async () => {
  const browser = await require('./probe-fast.js').launch(chromium, { headless: !process.env.EW_PROBE_HEADFUL, args: ['--no-sandbox', '--disable-dev-shm-usage'] });
  const ctx = await browser.newContext({ viewport: { width: +(process.env.W || 1728), height: +(process.env.H || 1000) }, ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => console.log('PAGEERR', e.message.split('\n')[0].slice(0, 240)));
  page.on('console', m => { const t = m.text(); if (/TEAM ROOM|EW BUILD/.test(t) || (m.type() === 'error' && !/Failed to load resource|ERR_|Raycaster/.test(t))) console.log('CON', t.slice(0, 240)); });
  await page.goto('http://localhost:3000/' + (process.env.GPU ? '?ew_gpu=' + process.env.GPU : ''), { waitUntil: 'load', timeout: 120000 });
  for (let i = 0; i < 120; i++) { if (await page.evaluate(() => typeof window._openSquadDesk === 'function' && !!window.ProfileSystem).catch(() => false)) break; await sleep(1000); }
  await sleep(3000);
  console.log('build', await page.evaluate(() => JSON.stringify((window.EW_BUILD || {}).head || null)));
  console.log('team', await page.evaluate((big) => {
    const PS = window.ProfileSystem; let p = PS.getActiveProfile(); if (!p) { PS.createProfile('Probe'); p = PS.getActiveProfile(); }
    const kit = (r, g) => { try { return raceDefaultKit(r, null, g) || []; } catch (e) { return []; } };
    const now = new Date(Date.now() + 864e5).toISOString();
    p.teamPresets = (p.teamPresets || []).filter(t => t.id !== 'probe-big');
    p.teamPresets.push({ id: 'probe-big', name: 'Big Team', createdAt: now, lastUsed: now, gameMode: 'arena',
      slots: big.map(([r, g]) => ({ cls: UNIT_CLASS, race: r, gender: g, appearance: null, unitName: '', customSpells: kit(r, g), spellUpgrades: {}, zodiac: 'aries', loadout: { items: {}, equipment: {} } })) });
    PS.saveProfile(PS.getActiveProfileIndex(), p);
    window._openSquadDesk('cpu');
    return document.querySelector('.sq-plate-name') && document.querySelector('.sq-plate-name').textContent;
  }, BIG));
  const waitRoom = async (n, label) => {
    for (let i = 0; i < 180; i++) {
      const s = await page.evaluate(() => { const T = ThreeRenderer.teamRoom.dev.rec(); if (!T) return null; return { rev: T.revealed, shown: T.members.filter(m => m.shown).length, n: T.members.length, ceil: +(T.ceilH || 0).toFixed(2), tops: T.members.map(m => +(m.top || m.h).toFixed(2)), dist: +T.cam.dist.toFixed(2) }; }).catch(() => null);
      if (s && s.rev && s.shown >= Math.min(n, s.n) && s.n) { await sleep(+(process.env.SETTLE || 30000)); const s2 = await page.evaluate(() => { const T = ThreeRenderer.teamRoom.dev.rec(); return { ceil: +(T.ceilH || 0).toFixed(2), tops: T.members.map(m => +(m.top || m.h).toFixed(2)), hs: T.members.map(m => +m.h.toFixed(2)), dist: +T.cam.dist.toFixed(2) }; }); console.log(label, JSON.stringify(s2)); return s2; }
      if (i % 15 === 0) console.log(label, 'waiting', JSON.stringify(s));
      await sleep(1000);
    }
  };
  await waitRoom(4, 'big');
  await page.screenshot({ path: path.join(OUT, TAG + '_1_big_team.png') });
  /* MAXTOP=<s>: every member's real top (meshes + bones, as the room measured it) through idles and forced poses, the max kept;
     the camera and the ceiling are read on each pass (THE STILL ROOM: both must never move) */
  if (process.env.MAXTOP) {
    const r = await page.evaluate(async (secs) => {
      const T = ThreeRenderer.teamRoom.dev.rec(), U = T.U, v = new THREE.Vector3(), box = new THREE.Box3(), max = {}, wide = {}, cams = new Set(), ceils = new Set();
      const end = performance.now() + secs * 1000;
      while (performance.now() < end) {
        T.nextPose = 0; T.members.forEach(m => { if (m.pose && Math.random() < 0.02) {} });
        T.members.forEach(m => { if (!m.shown) return; let top = 0; box.makeEmpty(); m.wrap.updateMatrixWorld(true);
          m.wrap.traverse(n => { if (!n.isMesh || n === m.blob || !n.visible || !n.geometry) return;
            if (n.isSkinnedMesh) { (n.skeleton ? n.skeleton.bones : []).forEach(b => { b.getWorldPosition(v); top = Math.max(top, v.y + 0.12 * U); }); return; }
            if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); box.union(n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld)); });
          if (!box.isEmpty()) top = Math.max(top, box.max.y); const k = m.def && m.mkey; max[k] = Math.max(max[k] || 0, +(top / U).toFixed(2));
          /* THE WIDE ROOM: how far out from the room's middle the member reaches (meshes + bones), against the side wall */
          let side = box.isEmpty() ? 0 : Math.max(Math.abs(box.min.x), Math.abs(box.max.x));
          m.wrap.traverse(n => { if (n.isSkinnedMesh && n.skeleton) n.skeleton.bones.forEach(b => { b.getWorldPosition(v); side = Math.max(side, Math.abs(v.x) + 0.15 * U); }); });
          wide[k] = Math.max(wide[k] || 0, +(side / U).toFixed(2)); });
        cams.add(T.camera.position.z.toFixed(1) + '/' + T.camera.position.y.toFixed(2)); ceils.add(T.ceilMesh.position.y / U);
        await new Promise(r => setTimeout(r, 250));
      }
      return { max, wide, wall: 8, ceils: [...ceils], camZY: [...cams].slice(0, 6), camCount: cams.size };
    }, +process.env.MAXTOP);
    console.log('maxtop', JSON.stringify(r));
  }
  if (SKIP_RANDOM) { await browser.close(); return; }
  const plate = () => page.evaluate(() => ({ name: (document.querySelector('.sq-plate-name') || {}).textContent, units: [...document.querySelectorAll('.sq-plate-slot em')].map(e => e.textContent), acts: [...document.querySelectorAll('#sqActions button')].map(b => b.textContent) }));
  await page.click('[data-sq-random]');
  await sleep(1500);
  const rolled = await plate(); console.log('rolled', JSON.stringify(rolled));
  await waitRoom(4, 'random');
  await page.screenshot({ path: path.join(OUT, TAG + '_2_random.png') });
  await page.click('[data-sq-edit]');
  await sleep(6000);
  console.log('forge', await page.evaluate(() => JSON.stringify((GAME.state.partyMeta[1] || []).slice(0, CONFIG.teamSize).map(m => m.race + ':' + m.gender))));
  await page.screenshot({ path: path.join(OUT, TAG + '_3_forge.png') });
  const saved = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /SAVE TEAM/.test(x.textContent)); if (!b) return 'no save button'; b.click(); return 'clicked'; });
  console.log('save', saved);
  await sleep(4000);
  console.log('desk after save', JSON.stringify(await plate()));
  console.log('saved teams', await page.evaluate(() => JSON.stringify(ProfileSystem.getActiveProfile().teamPresets.map(t => t.name + ' [' + t.slots.map(s => s.race).join(',') + ']'))));
  await sleep(4000);
  await page.screenshot({ path: path.join(OUT, TAG + '_4_desk_saved.png') });
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
