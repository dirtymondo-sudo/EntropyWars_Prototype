/* docs/areas/pvp/western_town.js: WESTERN TOWN, the lane map (13 x 13, starts at both ends of Main Street). mondo 12-25: "Yes, build it like this".
   Build: node bake-pvp-map.js docs/areas/pvp/western_town.js     Notes: docs/notes/areas-complexes.md "WESTERN TOWN, THE PVP MAP"
   The story town's Main Street is too wide and too bare for a fair lane, so nothing is cut: the town's own fronts, props and sheets are set down
   again on the plan below (`front()` reads them out of the story room each time, so a rebuilt front reaches this map on the next bake).
   A change to the board = a change to BOARD first; the baker refuses it when one side gets more than the other. */
'use strict';
const { loadGameData } = require('../../../load-data.js');

/* THE PLAN, north at the top: B = a house, W = a wagon, C = the well / the crates, H = hay, T = a trough and its rail (all solid), 0 / 1 / 2 = levels of 1.75 m. The same turned half round.
   West: assay office, stair landing, the saloon's balcony, the barber's porch, sheriff. East: blacksmith, the bank's porch, the hotel's balcony, stair
   landing, undertaker. Street: wagon + trough + well + hay for one side, wagon + trough + crates + hay for the other. */
const BOARD = [
    'BB000000000BB',
    'BB000000000BB',
    '110000000H0BB',
    '2200WW0000011',
    '2200000000011',
    '220T0000C0011',
    '2200000000022',
    '1100C0000T022',
    '1100000000022',
    '1100000WW0022',
    'BB0H000000011',
    'BB000000000BB',
    'BB000000000BB'
];
const SOLID = { B: 5.25, W: 3.25, C: 2.25, H: 2.25, T: 1.5 };   // how tall each solid square stands to a shot or a sight line, metres (its twin stands as tall)
const S = 13, PAD = 18, N = S + 2 * PAD, Q = 3.5, HALF = N * Q / 2, OPEN_LIGHT = 1.8, LIFT = 1.45;   // OPEN_LIGHT, LIFT: the battle view draws dark timber near black without them

function town(room) {
const F = [], P = [], T = loadGameData({ quiet: true }).DOOR_HQ.rooms.site_prebuilt_area51_ow_town.terrain, F0 = T.features;
const c=i=>(i-6)*Q,r2=v=>Math.round(v*100)/100;
const WD='zl_urban_WoodCladding2a__urban_WoodGeneric1b',WD2='zl_urban_WoodCladding1a__urban_WoodGeneric1a',FL='urban:WoodFlooring1d',GL='urban:GlassWindowTall1a',TRIM='zl_urban_WoodFlooring1d__urban_WoodGeneric1a';
const p=(key,x,z,o)=>P.push(Object.assign({key,x:r2(x),z:r2(z)},o));
/* a story front, moved: its look without the porch and without the inside; its texbuilding stays the solid (shut) */
function front(id,x,z,rot,y,o){o=o||{};const b=F0.find(f=>f.id==='des:'+id),L=F0.find(f=>f.id==='des:'+id+':look'),hd=b.d/2,hw=b.w/2,h=b.h;
  const parts=L.parts.filter(q=>{const [px,py,pz]=q.p;if(!o.porch&&pz>hd+0.45&&!(o.keepHang&&pz<hd+0.01))return false;
    if(q.roof)return true;const inside=Math.abs(px)<hw-0.2&&Math.abs(pz)<hd-0.2&&py<h-0.05;const big=q.size&&(q.size[0]>=b.w-0.05||q.size[2]>=b.d-0.05);
    if(inside&&!(big&&q.p[0]===0&&q.p[2]===0&&q.size[1]>=h-0.1))return false; if(q.glow&&q.size&&q.size[1]<1.3&&Math.abs(pz)<hd-0.2&&q.size[0]>b.w-1)return false; return true;});
  const hole=L.parts.find(q=>q.hole);if(hole&&!o.noDoor){const [hx,ww,hh]=hole.hole;parts.push({s:'box',p:[hx,0,hd-0.05],size:[ww,hh,0.08],key:WD2,tint:0x7a5638},{s:'box',p:[hx,1.0,hd],size:[ww,0.12,0.05],key:TRIM,tint:0x4a3020},{s:'box',p:[hx,0,hd+0.0],size:[0.05,hh,0.04],key:TRIM,tint:0x3a2618});}
  if(y)parts.push({s:'box',p:[0,-y,0],size:[b.w+0.3,y,b.d+0.3],key:'zl_hz_Stone_09__rock_wall_1',tint:0xb09880,uv:[3.5,1.75]});
  (o.add||[]).forEach(q=>parts.push(q));parts.forEach((q,i)=>{if(q.roof){q=Object.assign({},q);delete q.roof;parts[i]=q;}});
  F.push({k:'texbuilding',id:'wt:'+id,seed:1,x,z,w:b.w,d:b.d,rot,storeys:b.storeys,h:h+(y||0),skin:false,hollow:false});
  F.push({k:'arch',id:'wt:'+id+':look',x,z,rot,y:y||0,parts,cast:true});}
/* a deck you stand on: whole squares, its own top (planks), front dressed by `parts` in the front's frame (+z = the street) */
const deck=(id,x,z,w,dd,h)=>F.push({k:'plateau',id:'wt:'+id,x,z,w,d:dd,h,edge:0.3,bld:{skin:false}});
const plankTop=(parts,w,dd,h,t)=>{parts.push({s:'box',p:[0,h-0.05,-dd/2],size:[w,0.1,dd],key:FL,tint:t||0xd8b890,uv:[1.75,1.75],under:true});parts.push({s:'box',p:[0,h-0.34,0.02],size:[w+0.06,0.24,0.14],key:TRIM,tint:0x4a3626});};
const steps=(parts,x,w,h)=>{const n=6;for(let i=0;i<n;i++){parts.push({s:'box',p:[x,h*(i+1)/n-0.1,1.5-(i+0.5)*0.25],size:[w,0.1,0.32],key:FL,tint:0xc8a880,under:true});}for(const q of [-1,1])parts.push({s:'box',p:[x+q*w/2,0,0.74],size:[0.12,h,0.12],key:WD2,tint:0x6a4a34});};
const post=(parts,x,y,z,h,t)=>parts.push({s:'box',p:[x,y,z],size:[0.2,h,0.2],key:WD2,tint:t||0x5a3424});
for(const s of [1,-1]){ // s=1 west (front looks east, rot 270), s=-1 east (rot 90)
  const rot=s>0?270:90,X=v=>-s*v,Z=v=>s*v;
  /* THE BALCONY: the hotel's / the saloon's ground floor comes forward, its roof is the balcony (4 x 2 squares, two levels up) */
  { const a=[],tint=s>0?0xd8785a:0xe0c090,trim=s>0?0x5a3424:0x6a4630,h=3.5;deck(s>0?'saloon_balcony':'hotel_balcony',X(19.25),Z(-5.25),7,14,h);
    a.push({s:'box',p:[0,0,-3.5],size:[14,h-0.1,7],top:false,key:WD,tint,uv:[3.5,1.75]});plankTop(a,14,7,h);
    for(const x of [-6.9,-3.5,3.5,6.9])post(a,x,0,0.02,h-0.3,trim);
    for(const x of [-5.2,5.2]){a.push({s:'box',p:[x,0.95,0.03],size:[2.3,1.5,0.08],key:GL,tint:0xffd890,glow:0.8},{s:'box',p:[x,0.8,0.08],size:[2.7,0.15,0.16],key:TRIM,tint:trim},{s:'box',p:[x,2.45,0.08],size:[2.7,0.15,0.16],key:TRIM,tint:trim},{s:'box',p:[x,0.95,0.09],size:[0.08,1.5,0.06],key:TRIM,tint:trim});}
    for(const x of [-2.2,2.2])a.push({s:'box',p:[x,0.95,0.03],size:[1.3,1.4,0.08],key:GL,tint:0xffd890,glow:0.8},{s:'box',p:[x,0.8,0.08],size:[1.7,0.14,0.16],key:TRIM,tint:trim},{s:'box',p:[x,2.35,0.08],size:[1.7,0.14,0.16],key:TRIM,tint:trim});
    a.push({s:'box',p:[0,0,0.03],size:[2.0,2.7,0.06],tint:0x140e0a});for(const q of [-1,1]){post(a,q*1.1,0,0.06,2.75,trim);a.push({s:'box',p:[q*0.5,0.55,0.1],size:[0.94,1.35,0.06],key:WD2,tint:0xa86a40,ry:q*14});}
    a.push({s:'box',p:[0,2.72,0.06],size:[2.5,0.2,0.2],key:TRIM,tint:trim});
    /* a low kerb and end posts: you can walk, jump or be thrown off the edge */
    a.push({s:'box',p:[0,h,-0.1],size:[14,0.22,0.14],key:TRIM,tint:trim});for(const q of [-1,1])a.push({s:'box',p:[q*6.93,h,-0.1],size:[0.22,1.1,0.22],key:WD2,tint:trim},{s:'box',p:[q*6.93,h+1.1,-0.1],size:[0.32,0.1,0.32],key:TRIM,tint:0x3a2618});
    for(const q of [-1,1])a.push({s:'cyl',p:[q*6.93,h+1.2,-0.1],r:0.1,h:0.24,key:GL,tint:0xffc060,glow:1,seg:8,uv:'fit'});
    F.push({k:'arch',id:'wt:'+(s>0?'saloon':'hotel')+':ground',x:X(15.75),z:Z(-5.25),rot,y:0,cast:true,parts:a}); }
  /* THE RAISED PORCH: 3 x 2 squares, one level up, in front of the barber / the bank */
  { const a=[],h=1.75,trim=s>0?0x8a3a30:0x6a6458;deck(s>0?'barber_porch':'bank_porch',X(19.25),Z(7),7,10.5,h);
    a.push({s:'box',p:[0,0,-3.5],size:[10.5,h-0.1,7],top:false,key:s>0?WD:'zl_hz_Stone_09__rock_wall_1',tint:s>0?0xb8a890:0xc8b8a0,uv:[3.5,1.75]});plankTop(a,10.5,7,h);for(const x of [-5.15,-1.75,1.75,5.15])post(a,x,0,0.02,h-0.1,trim);steps(a,0,2.4,h);
    F.push({k:'arch',id:'wt:'+(s>0?'barber':'bank')+':porch',x:X(15.75),z:Z(7),rot,y:0,cast:true,parts:a}); }
  /* THE STAIR LANDING in the alley beside the balcony: 2 squares, one level up */
  { const a=[],h=1.75;deck(s>0?'stair_w':'stair_e',X(19.25),Z(-14),7,3.5,h);
    a.push({s:'box',p:[0,0,-3.5],size:[3.5,h-0.1,7],top:false,key:WD2,tint:0x8a6a4c,uv:[3.5,1.75]});plankTop(a,3.5,7,h,0x9a7c5c);steps(a,0,2.4,h);
    for(let i=0;i<6;i++)a.push({s:'box',p:[(s>0?-1:-1)*(1.65-i*0.19),h,-3.5],size:[0.2,h*(6-i)/6-0.02,2.4],key:FL,tint:0x9a7c5c});
    F.push({k:'arch',id:'wt:stair'+s,x:X(15.75),z:Z(-14),rot,y:0,cast:true,parts:a}); }
}
/* the fronts */
const upDoor=(t)=>[{s:'box',p:[0,3.5,8.8],size:[1.6,2.3,0.1],key:WD2,tint:0x7a5638},{s:'box',p:[0,5.8,8.86],size:[2.0,0.16,0.16],key:TRIM,tint:t}];
front('saloon',-31.5,-5.25,270,0,{noDoor:true,add:upDoor(0x5a3424)});
front('hotel',33.25,5.25,90,0,{noDoor:true,add:upDoor(0x6a4630).map(q=>Object.assign({},q,{p:[q.p[0],q.p[1],q.p[2]+1.75]}))});
front('barber',-28,7,270,1.75); front('bank',29.75,-7,90,1.75);
front('assay',-21,-21,270,0); front('jail',-21,17.5,270,0);
front('undertaker',21,21,90,0); front('smith',21,-17.5,90,0);
/* the street goes on past the board */
front('store',-22.75,-36.75,270,0,{porch:true}); front('stables',24.5,-35,90,0,{porch:true});
front('telegraph',-21,33.25,270,0,{porch:true});
{ front('church',0,-58,0,0,{porch:true}); }
{ const g=F0.find(f=>f.id==='des:w:townlimit');F.push(Object.assign({},g,{id:'wt:limit',x:0,z:43,rot:0})); }
/* the rock behind the town */
[[-52,-80,28,21,5.25],[-56,-84,21,14,8.75],[46,-80,35,21,5.25],[52,-84,21,14,8.75],[74,-52,14,35,5.25],[-74,-40,14,28,5.25]].forEach(q=>F.push({k:'plateau',x:q[0],z:q[1],w:q[2],d:q[3],h:q[4],edge:0.5}));

/* street cover, whole squares: one piece on each square of the plan */
const at=(x,y,f)=>f(c(x),c(y));
p('covered_wagon',(c(4)+c(5))/2,c(3),{face:0,span:6.4}); p('covered_wagon',(c(7)+c(8))/2,c(9),{face:180,span:6.4});
at(4,7,(x,z)=>{p('ancient_well',x,z,{});p('wooden_bucket',x+1.3,z+1.1);});
at(8,5,(x,z)=>{for(const[a,b,y,f]of[[-.75,-.65,0,4],[.75,-.7,0,-6],[-.7,.75,0,10],[.75,.7,0,0],[-.05,0,1.08,18]])p('psx_wooden_crate_2',x+a,z+b,{y,face:f,h:1.3,floor:true});p('mh_sack',x+.9,z+.8,{y:1.3,floor:true});});
const troughs=(x,z)=>{p('hitching_rail',x,z-0.9,{face:0});p('water_trough',x,z+0.1,{face:0,span:2.8});p('wooden_barrel',x-1.1,z+1.1);p('wooden_barrel',x+0.1,z+1.15);p('wooden_barrel',x+1.15,z+1.05);};
at(3,5,troughs); at(9,7,troughs);
const bales=(x,z)=>{for(let l=0;l<3;l++)for(let i=0;i<2;i++)for(let j=0;j<(l>1?1:2);j++)p('hay_bale',x-.75+i*1.5+(l%2?.08:0),z-.5+j*1.0+(l>1?.5:0),{y:l*.72,span:1.48,face:l*3,floor:true});};
at(3,10,bales); at(9,2,bales);
/* outside the board */
p('gallows',-2,-33,{face:180}); p('decor_windpump_tower',40,-60,{h:12}); p('decor_windpump_wheel',40,-59,{y:11.1,span:4.6});
for(const z of[-50,-28,28,46])p('telegraph_pole',12.6,z,{face:0}); p('horse',-12.5,-27.5,{face:90}); p('horse_brown',9,-29,{face:250}); p('hearse_carriage',10.5,32,{face:90});
p('canvas_tent',-14,50,{face:0}); p('campfire',-8,53,{}); p('canvas_tent',12,54,{face:180}); p('hand_cart',-10.5,30,{face:20});
for(const q of[[-40,-55],[38,-46],[-46,24],[46,34],[-38,46],[34,52]])p('wdes_cactus_1',q[0],q[1]);
for(const q of[[-5,-26],[6,-44],[7,28],[-7,36]])p('tumbleweed',q[0],q[1]);
/* small things on the board nobody bumps into, at the walls */
p('barber_pole',-22.4,3.2,{y:2.6,floor:true}); p('rocking_chair',-22,9.8,{face:90,y:1.75,floor:true}); p('iron_garden_bench',22.1,-9.8,{face:270,y:1.75,floor:true});
/* THE GROUND: the desert, and packed dirt from boardwalk to boardwalk (one value a square) */
const pal=T.paint.pal.slice(),dirt=pal.indexOf('dirt_2')+1,D=Buffer.alloc(N*N),b64=u=>Buffer.from(u).toString('base64');
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+0.5)*Q-HALF,z=(j+0.5)*Q-HALF;if(Math.abs(x)<15&&z>-61&&z<63)D[j*N+i]=dirt;}
/* the boardwalk: planks one square wide before every front, a hand's height, never a level */
for(const s of [-1,1]){const a=[];for(const [z0,z1] of [[-54,-12.25-3.5],[-12.25,54]]){const L=z1-z0,m=(z0+z1)/2;a.push({s:'box',p:[0,0,s*m],size:[3.4,0.12,L],key:FL,tint:0xc0a07c,uv:[1.75,1.75]},{s:'box',p:[s*1.7*1,0,s*m],size:[0.14,0.15,L],key:TRIM,tint:0x5a4030});}
 F.push({k:'arch',id:'wt:walk'+s,x:s*14,z:0,rot:0,y:0,parts:a.map(q=>Object.assign({},q,{p:[q.p[0]*-1,q.p[1],q.p[2]*s]}))});}
/* solid squares (terrain.fieldOut: 1 = the ground + 2 = a floor inside the house over it; `top` = how tall), and the ground no plant grows on: the street, the houses, the way to the church */
const out=Buffer.alloc(N*N),tall=Buffer.alloc(N*N),clear=Buffer.alloc(N*N);
BOARD.forEach((r,y)=>[...r].forEach((q,x)=>{if(!SOLID[q])return;const k=(y+PAD)*N+x+PAD;out[k]=3;tall[k]=Math.round(SOLID[q]*4);}));
for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+0.5)*Q-HALF,z=(j+0.5)*Q-HALF;if(Math.abs(x)<42&&z>-68&&z<58)clear[j*N+i]=1;}
/* lighter timber: the two darkest sheets go to the pack's lighter boards, every tint up, a little of its own light */
const up=t=>[16,8,0].reduce((a,b)=>a|Math.min(255,Math.round((t>>b&255)*LIFT+14))<<b,0);
const SW={'zl_urban_WoodCladding2a__urban_WoodGeneric1b':'urban:WoodCladding1a','zl_urban_WoodBeams2a__urban_WoodGeneric2a':'urban:WoodGeneric1a','urban:WoodFlooring1d':'urban:WoodFlooring1a'};
F.forEach(f=>{if(f.k==='arch')f.parts=f.parts.map(q=>{if(q.glow||/^txt/.test(q.key||'')||!/Wood|Plaster|Brick|Stone/.test(q.key||''))return q;const n=Object.assign({},q,{tint:up(q.tint==null?0xffffff:q.tint),glow:0.2});if(SW[n.key])n.key=SW[n.key];if(SW[n.keyEnd])n.keyEnd=SW[n.keyEnd];if(n.tintEnd!=null)n.tintEnd=up(n.tintEnd);return n;});});

const grid=d=>({res:Q,x0:-HALF,z0:-HALF,nx:N,nz:N,d:b64(d)});
room.terrain={oddField:true,seedOf:room.terrain.seedOf,res:1.75,floor:'desert',cliff:T.cliff,path:'dirt_2',noise:{amp:0,scale:9},backdrop:false,edges:room.terrain.edges,features:F,
 paint:Object.assign({pal,t:'u8'},grid(D),{x0:-HALF+Q/2,z0:-HALF+Q/2}),keepClear:grid(clear),fieldOut:{nx:N,nz:N,x0:-HALF,z0:-HALF,C:Q,d:b64(out),top:b64(tall)}};
room.props=P;room.shell.openLight=OPEN_LIGHT;room.shell.mood=Object.assign({},room.shell.mood,{ambient:1});
room.sub='THE DESERT · MAIN STREET';
}

module.exports = {
    id: 'pvp_western_town', from: 'site_prebuilt_area51_ow_town', x: 1.75, z: 5.25,   // where it stands in the world: the middle of the town's own Main Street
    S, layout: 'edge', pad: PAD, half: null, label: 'Western Town',
    drop: (row, kind) => kind !== 'zone',   // only the blowing dust comes along; the town is set down by town()
    edit: town
};
