
const path=require('path'),fs=require('fs');const REPO='/home/user/EntropyWars_Prototype',PORT=3000,sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function openPage() {
  
  const { chromium } = require(path.join(REPO, 'node_modules/playwright'));
  const fast = require(path.join(REPO, 'probe-fast.js'));
  const browser = await fast.launch(chromium, { headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--ignore-gpu-blocklist'] });
  const context = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 900, height: 1100 } });
  // the creator's files from the checkout where it has them (the same bytes R2 serves)
  await context.route('https://cdn.entropywars.net/Assets/characters/creator/**', async (route) => {
    const u = new URL(route.request().url());
    const f = path.join(REPO, 'charactercreation', decodeURIComponent(u.pathname.replace('/Assets/characters/creator/', '')));
    if (fs.existsSync(f) && fs.statSync(f).isFile()) return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'access-control-allow-origin': '*' } });
    return route.continue();
  });
  const page = await context.newPage();
  const net = { open: 0, last: Date.now() };
  page.on('request', () => { net.open++; net.last = Date.now(); });
  const done = () => { net.open = Math.max(0, net.open - 1); net.last = Date.now(); };
  page.on('requestfinished', done); page.on('requestfailed', done);
  page.on('pageerror', e => console.log('  pageerror', String(e && e.message || e).slice(0, 200)));
  await page.addInitScript(() => { window.EW_NO_OPT_ASSETS = true; window.EW_DISABLE_DOOR_IDENT = true; window.EW_DISABLE_INTRO_CINE = true;  window.EW_DISABLE_JIGGLE = true; window.EW_NO_TITLE_WARM = true; window.EW_NO_PARTY_WARM = true; window.EW_NO_WEAPON_WARM = true; window.EW_NO_MENU_SCENE = true;
    try { localStorage.setItem('ew_hq', 'off'); localStorage.setItem('ew_menu3d', 'off'); } catch (e) {} });
  await page.goto('http://localhost:' + PORT + '/?nohq&nomenu3d', { waitUntil: 'commit', timeout: 90000 });
  const t0 = Date.now();
  for (;;) { const ok = await page.evaluate(() => document.readyState === 'complete' && !!window.EWCharViewer && !!window.normalizeCharacterAppearance && !!window.EW_MH_LOOKS).catch(() => false); if (ok) break; if (Date.now() - t0 > 240000) throw new Error('the game did not boot'); await sleep(1000); }
  console.log('[thumbs] booted', await page.evaluate(() => window.EW_BUILD && window.EW_BUILD.head));
  await page.evaluate(() => { const h = document.createElement('div'); h.id = 'ccpHost'; h.style.cssText = 'position:fixed;left:0;top:0;width:640px;height:640px;z-index:2147483647;background:#14110d'; document.body.appendChild(h); });
  return { browser, page, net };
}


(async()=>{const{page,net}=await openPage();
const quiet=async(ms,cap)=>{const t=Date.now();while(Date.now()-t<cap){if(net.open===0&&Date.now()-net.last>=ms)return;await sleep(100);}};
fs.writeFileSync('/tmp/face/ready','1');let first=true;
for(;;){for(const f of fs.readdirSync('/tmp/face/jobs').filter(x=>x.endsWith('.json')).sort()){const p='/tmp/face/jobs/'+f;let js=JSON.parse(fs.readFileSync(p));
for(const j of js){try{
if(j.eval){const r=await page.evaluate(j.eval);fs.writeFileSync('/tmp/face/out/'+j.name+'.json',JSON.stringify(r));continue;}
await page.evaluate(p=>{const a=window.normalizeCharacterAppearance(p.raw?p.patch:Object.assign({model:'creator',version:2,body:'mpfb_female',idle:'Idle_11',mhChest:'smooth',outfit:'none',bottoms:'none',outer:'none',feet:'none',hair:'bald',wear:['mhw_punkduck_sport_bra','mhw_punkduck_sport_briefs']},p.def===false?{}:window.mpfbFacePatch(null,'mpfb_female',true),p.patch));window.__look=a;return window.EWCharViewer.mount(document.getElementById('ccpHost'),'homosapien','female',{appearance:a});},j);
for(let i=0;i<300;i++){if(/ew-cv-ready/.test(await page.evaluate(()=>document.getElementById('ccpHost').className)))break;await sleep(200);}
await sleep(first?3000:400);first=false;if(j.fast){await sleep(350);await quiet(250,8000);}else{await quiet(500,30000);await sleep(1400);await quiet(300,15000);}
for(const v of j.views||[{}]){const u=await page.evaluate(([v,b])=>{const s=window.EWCharViewer.dev&&window.EWCharViewer.dev.state();try{if(s){if(s.mixer){s.mixer.stopAllAction();s.mixer.timeScale=0;}s.model.traverse(o=>{if(o.isSkinnedMesh)o.skeleton.pose();if(o.morphTargetDictionary&&o.morphTargetDictionary.jawOpen!=null)o.morphTargetInfluences[o.morphTargetDictionary.jawOpen]=(window.EW_JAW_REST||-0.22);});s.model.traverse(o=>{if(o.morphTargetDictionary&&o.morphTargetDictionary.jawOpen!=null){o.morphTargetInfluences.fill(0);o.morphTargetInfluences[o.morphTargetDictionary.jawOpen]=-0.22;for(const k in (v.m||{}))o.morphTargetInfluences[o.morphTargetDictionary[k]]=v.m[k];}});s.model.updateMatrixWorld(true);}}catch(e){console.log(e)}return window.EWCharViewer.snapshot(Object.assign({w:720,h:870,quality:.95,bg:0x24282c,frame:.215,drop:.004},v));},[v,0]);
fs.writeFileSync('/tmp/face/out/'+j.name+(v.tag||'')+'.jpg',Buffer.from(u.split(',')[1],'base64'));}
}catch(e){console.log('FAIL',j.name,e.message)}}
fs.renameSync(p,p+'.done');console.log('done',f);}await sleep(200);}})();
