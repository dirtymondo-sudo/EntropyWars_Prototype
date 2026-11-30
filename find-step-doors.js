#!/usr/bin/env node
/* find-step-doors.js — THE DOORWAY STEP SCAN (2026-11-30, repo-only tooling; mondo: "a building kinda buried underground"). For every walk-in of Disaster
   City (a hollow texbuilding), its doorway and each of its `gaps`: the ground 1.2 m outside against the floor 1.5 m inside, read from the room's
   height sheet. Lists every doorway with more than 0.6 m between them (a door buried behind a step, a door in the air, a door in the Hills' slope).
   A 0.88 line = the square outside is a walked slope to the door: look, usually fine.   node find-step-doors.js   (5 s)
   Notes: docs/notes/areas-complexes.md "THE DOORS OFF THE STEPS". */
const vm=require('vm');const D=require(process.cwd()+'/load-data.js').loadGameData();
const r=JSON.parse(vm.runInContext(`JSON.stringify((()=>{const T=DOOR_HQ.rooms['site_prebuilt_downtown_streets'].terrain;return {c:T.slope.cells,f:T.features.filter(f=>f&&f.k==='texbuilding'&&f.hollow&&typeof f.y!=='number')};})())`,D));
const c=r.c,h=new Int16Array(new Uint8Array(Buffer.from(c.d,'base64')).buffer),NX=c.nx;
const at=(x,z)=>{const i=Math.floor((x-c.x0)/3.5),j=Math.floor((z-c.z0)/3.5);if(i<0||j<0||i>=NX||j>=c.nz)return null;const k=(j*NX+i)*4;return (h[k]+h[k+1]+h[k+2]+h[k+3])/400;};
let n=0;for(const f of r.f){const q=(f.rot||0)*Math.PI/180,cs=Math.cos(q),sn=Math.sin(q),w=Math.max(2,f.w),d=Math.max(2,f.d);const W=(lx,lz)=>[f.x+lx*cs-lz*sn,f.z+lx*sn+lz*cs];
 const L=w-0.12,cols=Math.max(1,Math.round(L/1.75)),cw=L/cols;let lx=isFinite(+f.doorLx)?+f.doorLx:(-L/2+((f.door>=1?Math.min(cols-1,Math.round(f.door)-1):Math.floor((cols-1)/2))+0.5)*cw);
 const floor=at(f.x,f.z);const ways=[['main',lx,d/2+1.2,lx,d/2-1.5]];(f.gaps||[]).forEach(g=>{const u=+g.u;ways.push(g.side==='f'?['gap f',u,d/2+1.2,u,d/2-1.5]:g.side==='b'?['gap b',u,-d/2-1.2,u,-d/2+1.5]:g.side==='r'?['gap r',w/2+1.2,u,w/2-1.5,u]:['gap l',-w/2-1.2,u,-w/2+1.5,u]);});
 for(const [nm,ox,oz,ix,iz] of ways){const o=W(ox,oz),i=W(ix,iz),go=at(o[0],o[1]),gi=at(i[0],i[1]);if(go==null||gi==null)continue;if(Math.abs(go-gi)>0.6){n++;console.log(f.id,nm,'door at',o[0].toFixed(1),o[1].toFixed(1),'outside',go.toFixed(2),'inside',gi.toFixed(2),'diff',(go-gi).toFixed(2));}}}
console.log(n,'doorways on a step, of',r.f.length,'walk-ins');
