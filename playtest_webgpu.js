// playtest_webgpu.js — THE WEBGPU PROOF (2026-12-05): title, 3D main menu, a VS CPU fight on MAP (prebuilt_training), shots at AT
// seconds, then one in-range spell from the active unit -> shots. Prints the backend, skinned bodies drawn, gpuStatus.
//   EW_PROBE_GL=firefox node playtest_webgpu.js   (mondo's browser)  |  EW_PROBE_GL=webgpu node playtest_webgpu.js   (Chromium, headless)
//   OUT=<dir> (shots/webgpu) · MAP=<map id> · AT=5,20,45. Needs npm start. PLAYTEST_NOTES.md "THE WEBGPU RECIPE".
const REPO=__dirname;
const pw=require(REPO+'/node_modules/playwright');
const BROWSER=process.env.BR||'chromium';
const fs=require('fs');const OUT=process.env.OUT||REPO+'/shots/webgpu';fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const MAP=process.env.MAP||'prebuilt_training';
(async()=>{
  const fast=require(REPO+'/probe-fast.js');
  const browser=await fast.launch(pw[BROWSER],{headless:!process.env.EW_PROBE_HEADFUL,args:['--no-sandbox','--disable-dev-shm-usage']});
  const ctx=await browser.newContext({viewport:{width:1280,height:720},ignoreHTTPSErrors:true});
  await ctx.addInitScript(()=>{try{localStorage.setItem('ew_cinematicActionCam','0')}catch(e){}});
  const page=await ctx.newPage();
  page.on('pageerror',e=>console.log('PAGEERR',e.message.split('\n')[0].slice(0,200)));
  page.on('console',m=>{const t=m.text();if(/webgpu|device|lost|GPU|adapter|EW BUILD/i.test(t))console.log('CON',t.slice(0,200));});
  const t0=Date.now();
  await page.goto('http://localhost:3000/?ew_gpu=webgpu',{waitUntil:'load',timeout:180000});
  for(let i=0;i<180;i++){if(await page.evaluate(()=>typeof window._goToVsCpu==='function'&&!!window.GAME).catch(()=>false))break;await sleep(1000);}
  await sleep(8000);
  const facts=()=>page.evaluate(()=>{try{const r=ThreeRenderer.hq.dev.renderer();const b=r&&r.backend;let sk=0,skv=0;try{ThreeRenderer.hq.dev.scene().traverse(o=>{if(o.isSkinnedMesh){sk++;if(o.visible)skv++;}})}catch(e){}
    return {webgpu:!!(b&&b.isWebGPUBackend),backend:b&&b.constructor&&b.constructor.name,adapter:(b&&b.device&&b.device.adapterInfo)?JSON.stringify(b.device.adapterInfo):'',skinned:sk,skinnedVisible:skv,status:ThreeRenderer.gpuStatus&&ThreeRenderer.gpuStatus()}}catch(e){return 'err '+e.message}});
  console.log('MENU',Math.round((Date.now()-t0)/1000)+'s',JSON.stringify(await facts()));
  await page.screenshot({path:OUT+'/0_title.png'});
  await page.evaluate(()=>{try{if(typeof window.doorIdentSkip==='function')window.doorIdentSkip()}catch(e){}window.enterGameFromTitle();});
  for(let i=0;i<90;i++){const r=await page.evaluate(()=>{try{const M=ThreeRenderer.menu.dev.rec();return !!(M&&ThreeRenderer.menu.active()&&M.sedan&&M.sedan.children.length)}catch(e){return false}});if(r)break;await sleep(1000);}
  await sleep(3000);
  console.log('MENU3D',JSON.stringify(await page.evaluate(()=>[window.EW_GPU_PICK,window.EW_GPU_MODE,window.EW_GPU_WHY,window.EW_GPU_ADAPTER])));
  await page.screenshot({path:OUT+'/1_menu.png'});
  await page.evaluate(()=>{window.EW_DISABLE_INTRO_CINE=true;window._goToVsCpu();});
  await sleep(2500);
  await page.evaluate((id)=>{const mi=MS_MAP_LIST.findIndex(x=>x.modeId===id||x.id===id);if(mi>=0)_msSelectedMap=mi;const gi=MS_GAME_MODES.findIndex(x=>x.id==='tdm');if(gi>=0)_msSelectedGM=gi;window._msConfirm();},MAP);
  await sleep(2500);
  const START=()=>{const st=GAME.state;try{window.applyPartyBuild(false)}catch(e){}st.teamLockedIn=true;try{window.startMatch()}catch(e){return 'err '+e.message}return 'started'};
  console.log('start',await page.evaluate(START));
  {let ok=0;for(let i=0;i<150&&ok<5;i++){await sleep(1000);const ph=await page.evaluate(()=>GAME.state.phase);if(ph==='battle')ok++;else{ok=0;if(i%10===9)await page.evaluate(START);}}}
  const LOADING=()=>{const vis=e=>e&&e.offsetParent&&getComputedStyle(e).opacity>0.1;return [...document.querySelectorAll('.ls-status, .ls-hint')].some(vis)||[...document.querySelectorAll('div,span')].some(e=>e.childElementCount===0&&/TAP TO SKIP/.test(e.textContent)&&vis(e));};
  for(let i=0;i<480;i++){if(!(await page.evaluate(LOADING).catch(()=>true)))break;await sleep(1000);}
  console.log('units',await page.evaluate(()=>GAME.state.units.map(u=>u.player+':'+u.race).join(' ')));
  for(const s of (process.env.AT||'5,20,45').split(',').map(Number)){
    const already=(Date.now()-t0);await sleep(Math.max(0,s*1000-0));
    console.log('FIGHT+'+s,JSON.stringify(await facts()));
    await page.screenshot({path:OUT+'/fight_'+s+'s.png'});
  }
  // a spell: the active P1 unit's first damaging spell at the nearest enemy (walked next to it first)
  const r=await page.evaluate(()=>{const st=GAME.state;const c=st.units.find(u=>u.id===st._blitzActiveUnitId)||st.units.find(u=>u.player===1&&u.hp>0);
    const R=window.getSpellRangeTiles||GAME.getSpellRangeTiles;const out=[];
    for(const sp of (c.spells||[])){if(!sp||!sp.name)continue;let tiles=[];try{tiles=R(c,sp)||[]}catch(e){}
      const set=new Set(tiles.map(t=>t.x+','+t.y));out.push(sp.name+':'+tiles.length);
      const foe=st.units.filter(u=>u.player!==c.player&&u.hp>0).find(u=>set.has(u.x+','+u.y));
      const tgt=foe||(tiles.length?tiles[0]:null);
      if(tgt){st.selectedTool=sp.name;c.ap=9;c.mp=999;try{GAME.doSpell(c,tgt.x,tgt.y,tgt.z||0)}catch(e){return 'err '+e.message}return c.race+' casts '+sp.name+' at '+(foe?foe.race:'tile '+tgt.x+','+tgt.y);}}
    return 'nothing in range '+out.join(' ');});
  console.log('SPELL',r);
  for(const ms of [400,900,1500,2500]){await sleep(ms===400?400:ms-[400,900,1500,2500][[400,900,1500,2500].indexOf(ms)-1]);await page.screenshot({path:OUT+'/spell_'+ms+'.png'});}
  await browser.close();process.exit(0);
})().catch(e=>{console.log('FAIL',e);process.exit(1)});
