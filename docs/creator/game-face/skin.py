from fit import *
from PIL import Image,ImageDraw,ImageFilter
import sys
from collections import defaultdict
L=D_=R+'charactercreation/mpfb/'
S_=2048; z=np.load('shape.npz'); px,py,Q2=z['px'],z['py'],z['Q2']
# texel maps by drawing triangles in UV
T=UV[hd]*S_
cx=np.full((S_,S_),np.nan,'f4');cy=cx.copy();cY=cx.copy();cZ=cx.copy()
inner=np.zeros(len(hd),bool)
N3=np.cross(Q2[Fh[:,1]]-Q2[Fh[:,0]],Q2[Fh[:,2]]-Q2[Fh[:,0]]);N3/=np.linalg.norm(N3,axis=1)[:,None]+1e-12
NZ=np.zeros((S_,S_),'f4'); NY=NZ.copy()
vn=np.zeros((len(hd),3)); 
for a in range(3): np.add.at(vn,Fh[:,a],N3)
vn/=np.linalg.norm(vn,axis=1)[:,None]+1e-9
# only the main shell
par=np.arange(len(hd))
def fnd(a):
    while par[a]!=a: par[a]=par[par[a]];a=par[a]
    return a
for a,b in E: par[fnd(a)]=fnd(b)
bh=BI[hd];first={}
for i,b in enumerate(bh):
    if b in first: par[fnd(i)]=fnd(first[b])
    else: first[b]=i
root=np.array([fnd(i) for i in range(len(hd))]); main=root==np.bincount(root).argmax()
for f in Fh:
    if not main[f[0]]: continue
    t=T[f]; x0,y0=np.floor(t.min(0)-1.5).astype(int);x1,y1=np.ceil(t.max(0)+1.5).astype(int)
    if x1-x0>300 or y1-y0>300: continue
    gx,gy=np.meshgrid(np.arange(x0,x1),np.arange(y0,y1)); gx2=gx+.5;gy2=gy+.5
    d=(t[1,1]-t[2,1])*(t[0,0]-t[2,0])+(t[2,0]-t[1,0])*(t[0,1]-t[2,1])
    if abs(d)<1e-9: continue
    w0=((t[1,1]-t[2,1])*(gx2-t[2,0])+(t[2,0]-t[1,0])*(gy2-t[2,1]))/d; w1=((t[2,1]-t[0,1])*(gx2-t[2,0])+(t[0,0]-t[2,0])*(gy2-t[2,1]))/d; w2=1-w0-w1
    m=(np.minimum(np.minimum(w0,w1),w2)>-.12)&(gx>=0)&(gy>=0)&(gx<S_)&(gy<S_)
    g=gy[m],gx[m]; w=np.stack([w0[m],w1[m],w2[m]],1)
    cx[g]=w@px[f];cy[g]=w@py[f];cY[g]=w@Q2[f][:,1];cZ[g]=w@Q2[f][:,2];NZ[g]=w@vn[f][:,2];NY[g]=w@vn[f][:,1]
ok=~np.isnan(cx)
np.savez('tex.npz',cx=cx,cy=cy,cY=cY,cZ=cZ,NZ=NZ,NY=NY)
