#!/usr/bin/env python3
"""bake-cape-fix.py (2026-12-01) — take a long cloak off a Meshy auto-rig's ARMS (and legs), no Blender (repo-only tooling).

Why: the Warlock (witch male) wears a floor-long cloak that hangs beside his hands in the A-pose, so Meshy's rig gave the cloak
and the feather mantle to the arm bones: when an animation drops or lifts the arms, the cloak webs out to the hands like wings
(mondo 12-01: "the warlock is messed up"). What it does: the weight an arm bone gives to anything farther than <armNear..armFar> m
from the arm (bare skin, by the texture, only past 0.14-0.2 m) moves to the torso bone at that height (Spine / Spine01 / Spine02 /
Hips); leg weight farther than <legNear..legFar> m from the leg moves to Hips; bare forearm + hand skin fused to the cloak goes
wholly to its arm bone; the triangles that still web an arm vertex to a far cloak vertex are cut. Rig, names, binds, clip kept.

  python3 -I bake-cape-fix.py <in.glb> <out.glb> [armNear armFar legNear legFar]    (Warlock: 0.035 0.06 0.11 0.16)
Notes: docs/notes/champions-combat.md "THE WIZARD SPLIT" (the Warlock fix).
"""
import json,struct,sys,numpy as np
CT={5121:np.uint8,5125:np.uint32,5123:np.uint16,5126:np.float32}
NC={'VEC3':3,'VEC4':4,'MAT4':16}
src,dst=sys.argv[1:3]; an,af,ln,lf=[float(x) for x in (sys.argv[3:7] or [0.06,0.11,0.11,0.16])]
d=open(src,'rb').read();jl=struct.unpack('<I',d[12:16])[0];j=json.loads(d[20:20+jl]);o=20+jl;bl=struct.unpack('<I',d[o:o+4])[0];b=bytearray(d[o+8:o+8+bl])
def acc(i):
    a=j['accessors'][i];bv=j['bufferViews'][a['bufferView']];t=CT[a['componentType']];n=NC[a['type']]
    assert not bv.get('byteStride') or bv['byteStride']==n*np.dtype(t).itemsize
    off=bv.get('byteOffset',0)+a.get('byteOffset',0);return np.frombuffer(b,t,a['count']*n,off).reshape(a['count'],n)
pr=j['meshes'][0]['primitives'][0]['attributes']
P=acc(pr['POSITION']).astype(float);J=acc(pr['JOINTS_0']);Wv=acc(pr['WEIGHTS_0'])
sk=j['skins'][0];names=[j['nodes'][k]['name'] for k in sk['joints']];nb=len(names)
IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1);jp=np.array([np.linalg.inv(m)[:3,3] for m in IB])
D=np.zeros((len(P),nb));
for k in range(4): np.add.at(D,(np.arange(len(P)),J[:,k].astype(int)),Wv[:,k])
def segd(p,a,c):
    ab=c-a;t=np.clip(((p-a)@ab)/(ab@ab),0,1);return np.linalg.norm(p-(a+t[:,None]*ab),axis=1)
def ss(e0,e1,x): t=np.clip((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)
I=names.index
y=P[:,1]
import io
from PIL import Image
img=j['images'][0];bv=j['bufferViews'][img['bufferView']];tex=np.asarray(Image.open(io.BytesIO(bytes(b[bv.get('byteOffset',0):bv.get('byteOffset',0)+bv['byteLength']]))).convert('RGB')).astype(int)
UV=acc(pr['TEXCOORD_0']) if False else None
a=j['accessors'][pr['TEXCOORD_0']];bvu=j['bufferViews'][a['bufferView']];UV=np.frombuffer(b,np.float32,a['count']*2,bvu.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,2)
th,tw_=tex.shape[:2];px=tex[np.clip((UV[:,1]%1*th).astype(int),0,th-1),np.clip((UV[:,0]%1*tw_).astype(int),0,tw_-1)]
R,G,B=px[:,0],px[:,1],px[:,2];skin=(R>110)&(R>G+12)&(G>B-5)
green=(G>=R+3)&(G>=B)&~skin
print('skin verts',skin.sum(),'green',green.sum())
torso=np.where(y>1.36,I('Spine'),np.where(y>1.22,I('Spine01'),np.where(y>1.08,I('Spine02'),I('Hips'))))
moved=np.zeros(len(P));armd=np.full(len(P),9.0)
for s in ('Left','Right'):
    ia,iff,ih=I(s+'Arm'),I(s+'ForeArm'),I(s+'Hand');tip=jp[ih]+(jp[ih]-jp[iff])*0.6
    dist=np.minimum.reduce([segd(P,jp[ia],jp[iff]),segd(P,jp[iff],jp[ih]),segd(P,jp[ih],tip)])
    armd=np.minimum(armd,dist)
    dh=segd(P,jp[ih],jp[ih]+(jp[ih]-jp[iff])*1.0)
    f=np.where(skin,ss(0.14,0.2,dist),ss(an,af,dist))
    for bi in (ia,iff,ih):
        m=D[:,bi]*f;D[:,bi]-=m;np.add.at(D,(np.arange(len(P)),torso),m);moved+=m
    # bare forearm + hand skin fused to the cloak: give it wholly to the arm (no pink strings to the hip)
    segs=[segd(P,jp[ia],jp[iff]),segd(P,jp[iff],jp[ih]),segd(P,jp[ih],tip)]
    near=np.argmin(np.stack(segs,1),1);own=np.array([ia,iff,ih])[near]
    sel=skin&(dist<0.1)&(y<1.4)
    for v in np.where(sel)[0]:
        tot=D[v].sum();aw_=D[v,[ia,iff,ih]].sum()
        if aw_>0.95*tot: continue
        D[v,:]=0;D[v,own[v]]=tot;moved[v]+=1
    iu,il,ifo=I(s+'UpLeg'),I(s+'Leg'),I(s+'Foot')
    dist=np.minimum(segd(P,jp[iu],jp[il]),segd(P,jp[il],jp[ifo]))
    f=ss(ln,lf,dist)
    for bi in (iu,il):
        m=D[:,bi]*f;D[:,bi]-=m;D[:,I('Hips')]+=m;moved+=m
armB=[I(s+k) for s in('Left','Right') for k in('Arm','ForeArm','Hand')]
aw=D[:,armB].sum(1)/D.sum(1)
prim=j['meshes'][0]['primitives'][0];ia_=j['accessors'][prim['indices']];bv=j['bufferViews'][ia_['bufferView']]
IX=np.frombuffer(b,CT[ia_['componentType']],ia_['count'],bv.get('byteOffset',0)+ia_.get('byteOffset',0)).reshape(-1,3)
A_=aw[IX];far=(aw<0.15)&(armd>0.06)
cut=((A_>0.5).any(1))&(far[IX].any(1))
print('triangles cut',cut.sum(),'of',len(IX))
IX[cut]=IX[cut][:,[0]]
top=np.argsort(-D,axis=1)[:,:4];tw=np.take_along_axis(D,top,1);tw/=tw.sum(1,keepdims=True)
J[:]=top.astype(J.dtype);Wv[:]=tw.astype(np.float32)
print('verts changed',(moved>0.02).sum(),'of',len(P))
js=json.dumps(j,separators=(',',':')).encode();js+=b' '*((4-len(js)%4)%4);bb=bytes(b)+b'\0'*((4-len(b)%4)%4)
open(dst,'wb').write(struct.pack('<III',0x46546C67,2,12+8+len(js)+8+len(bb))+struct.pack('<I4s',len(js),b'JSON')+js+struct.pack('<I4s',len(bb),b'BIN\0')+bb)
