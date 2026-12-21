from src import *
from scipy.spatial import cKDTree
from scipy.interpolate import RBFInterpolator
import scipy.sparse as sp
from scipy.sparse.linalg import splu
import json
CF=json.load(open('cfg.json')) if __import__('os').path.exists('cfg.json') else {}
d=np.load('multi.npz');TV,TN,TF=d['V'].astype(float),d['N'].astype(float),d['F']
# --- the target in the body's frame (m)
chin=TV[(np.abs(TV[:,0])<.03)&(TV[:,2]>.35)&(TV[:,1]<-.3)&(TV[:,1]>-.55),1].min(); h=TV[:,1].max()-chin
s=CF.get('head',.186)/h; top=Xw[:,1].max()+CF.get('dy',.001)
W=lambda i:int(np.searchsorted(ub,i))
ear=lambda V,m:V[m]
# depth: ear canals line up. source ear box / target ear box centres
se=Xw[(np.abs(Xw[:,0])>.071)&(Xw[:,1]>1.45)&(Xw[:,1]<1.52)&(np.abs(Xw[:,0])<.1)]
te=TV[(np.abs(TV[:,0])>.50)]
off=np.array([0,top-s*TV[:,1].max(),se[:,2].mean()-s*te[:,2].mean()+CF.get('dz',0)])
G=lambda v:v*s+off
TVg=G(TV)
print('scale',s,'off',off,'chin',G(np.array([0,chin,0]))[1],'nose tip z',TVg[:,2].max(),'src tip',Xw[:,2].max(),'back',TVg[TVg[:,1]>1.5][:,2].min(),Xw[:,2].min(),'halfw',TVg[(TVg[:,1]>1.53)][:,0].max(),Xw[Xw[:,1]>1.53][:,0].max(),'ear z',se[:,2].min(),se[:,2].max(),G(te)[:,2].min(),G(te)[:,2].max(),'ear y',se[:,1].min(),se[:,1].max(),G(te)[:,1].min(),G(te)[:,1].max())
np.savez('tg.npz',V=TVg,N=TN,F=TF,s=s,off=off)
# --- picks on the target (pictures of t1.py)
SZ=2400
def grid(cx,cy,S,w,h):
    id,ba,z=rast(np.c_[(TV[:,0]-cx)*S+w/2,h/2-(TV[:,1]-cy)*S,TV[:,2]],TF,w,h); return z
ZE=grid(-.24,.19,2400,800,600); ZM=grid(0,-.2,1500,800,600)
def tE(px,py,z=None): zz=ZE[int(round(py)),int(round(px))] if z is None else z; return G(np.array([-.24+(px-400)/2400,.19-(py-300)/2400,zz]))
def tM(px,py,dz=0): return G(np.array([(px-400)/1500,-.2-(py-300)/1500,ZM[int(round(py)),int(round(px))]]))+[0,0,dz]
# the ball: a sphere through the opening
pts=[]
UP=np.array([(195,300),(205,292),(250,266),(320,239),(380,226),(440,221),(500,224),(570,241),(620,281),(660,333),(695,385)],float)
LO=np.array([(195,300),(205,308),(240,342),(290,374),(350,396),(420,406),(500,402),(570,390),(630,380),(680,382),(695,385)],float)
for y in range(235,400,6):
    for x in range(230,660,8):
        if np.interp(x,UP[:,0],UP[:,1])+10<y<np.interp(x,LO[:,0],LO[:,1])-10: pts.append(tE(x,y))
pts=np.array(pts); A=np.c_[2*pts,np.ones(len(pts))]; so=np.linalg.lstsq(A,(pts**2).sum(1),rcond=None)[0]; BC=so[:3]; BR=np.sqrt(so[3]+(BC**2).sum())
res=np.linalg.norm(pts-BC,axis=1)-BR; print('ball',BC,BR,'resid mm',np.abs(res).max()*1e3,res.std()*1e3)
def onball(px,py,ex):
    p=tE(px,py,0.); dx,dy=p[0]-BC[0],p[1]-BC[1]; r=BR+ex; return np.array([p[0],p[1],BC[2]+np.sqrt(max(r*r-dx*dx-dy*dy,(.45*r)**2))])
def along(C,ts):
    L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(C,axis=0),axis=1))]; L/=L[-1]; return np.c_[np.interp(ts,L,C[:,0]),np.interp(ts,L,C[:,1])]
def param(ids):
    p=Xw[[W(i) for i in ids]][:,:2]; L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))]; return L/L[-1]
src=[];dst=[];wt=[]
def add(vi,t,w=1.):  # welded index (right eye / x<=0 side) and its mirror
    p=Xw[vi]
    for sg in ((1,-1) if abs(p[0])>1e-4 else (1,)):
        if sg<0 and abs(p[0])<=1e-4: continue
        q=p*[sg,1,1]; j=int(np.argmin(np.linalg.norm(Xw-q,axis=1)+isE*9)); tt=t*[sg,1,1]
        if abs(p[0])<=1e-4: tt=t*[0,1,1]
        src.append(j);dst.append(tt);wt.append(w)
Iu=[6780,6781,6758,6759,6760,6761,6762,6757,6756,6763,6775,6773,6768,6767,6769]; Il=[6780,6779,6783,6770,6778,6777,6776,6774,6772,6771,6782,6766,6765,6764]
Fu=[4854,4853,4852,4851,4850,4849,4848,4847,4865,4866,4867,4872,4868,4869]; Fl=[4854,4855,4856,4857,4858,4859,4860,4861,4862,4863,4864,4871,4870]
off2=lambda C,e:C+np.array([0,e])
def loop(ids,C,shift,ex,t0=0,t1=1,w=1):
    P=along(C,t0+(t1-t0)*param(ids))
    for k,(i,p) in enumerate(zip(ids,P)):
        e=np.sin(np.pi*k/(len(ids)-1))**.5 if 0<k<len(ids)-1 else 0
        add(W(i),onball(p[0],p[1]+shift*e,ex),w)
mm=2400/(s*1e3)   # px a mm
loop(Iu,UP,-.15*mm,.0004,.02,.965); loop(Il,LO,.0,.0004,.02,.965)
loop(Fu,UP,-.55*mm,.0016,0,1.0); loop(Fl,LO,.75*mm,.0013,0,1.0)
# the upper lid, row by row (28 columns round the eye): rim, lid, crease
_E=np.unique(np.sort(np.vstack([Tw[:,[0,1]],Tw[:,[1,2]],Tw[:,[0,2]]]),1),axis=0); nb=defaultdict(set)
for a_,b_ in _E: nb[a_].add(b_);nb[b_].add(a_)
F0=[W(i) for i in Fu+Fl[1:-1]]; blk=set(W(i) for i in Iu+Il); lev={i:0 for i in F0}; cur=F0; rings=[F0]
for k in range(1,6):
    nx=[j for j in dict.fromkeys(j for i in cur for j in nb[i]) if j not in lev and j not in blk]
    if k==1: inner=[j for j in nx if len(nb[j]&blk)]; nx=[j for j in nx if j not in inner]
    for j in nx: lev[j]=k
    rings.append(nx); cur=nx
print('rings',[len(r) for r in rings],'inner',len(inner))
Cr=np.array([(174,297),(188,268),(214,235),(260,198),(330,175),(400,163),(480,160),(545,172),(605,205),(655,255),(690,318),(706,368)],float)
tpar={W(i):t for i,t in zip(Fu,param(Fu))}
upper=[]
def colt(j,k):   # the column's rim parameter: down the rows to the nearest vertex
    while k>0: j=min((q for q in nb[j] if lev.get(q)==k-1),key=lambda q:np.linalg.norm(Xw[q]-Xw[j])); k-=1
    return tpar.get(j)
exs=[]
for x_ in range(575,690,12):
    y_=np.interp(x_,Cr[:,0],Cr[:,1])-3; exs.append((np.linalg.norm(tE(x_,y_)-BC)-BR)*1e3)
print('crease stands off the ball mm',np.round(exs,1))
for k,fr_,ex in ((1,.32,.0019),(2,.86,CF.get('lid2',.0024)),(3,1.0,CF.get('lid3',.0027))):
    for j in rings[k]:
        t=colt(j,k)
        if t is None: continue
        p0=along(UP,[t])[0]+[0,-.55*mm*np.sin(np.pi*t)**.5]; p1=along(Cr,[.015+.97*t])[0]; p=p0*(1-fr_)+p1*fr_
        e_=ex*min(1,np.sin(np.pi*np.clip(t,.03,.97))**.5+.45); add(j,onball(p[0],p[1],e_),1.); upper.append(j)
for j in inner:   # the rim's own thickness, between the two loops
    ks=[q for q in nb[j] if q in blk]; kf=[q for q in nb[j] if lev.get(q)==0]
    if ks and kf:
        q0=min(ks,key=lambda q:np.linalg.norm(Xw[q]-Xw[j])); q1=min(kf,key=lambda q:np.linalg.norm(Xw[q]-Xw[j])); dd=dict((a_,b_) for a_,b_ in zip(src,dst))
        if q0 in dd and q1 in dd: add(j,(dd[q0]+dd[q1])/2,1.)
# nose + mouth
def uvw(u,v): t,w=uvpt(u,v); return iv[t[int(np.argmax(w))]]
midv=np.where(np.abs(Xw[:,0])<1e-4)[0]
tipv=midv[np.argmax(Xw[midv,2])]; nm=TVg[np.abs(TVg[:,0])<.0006]; tz=nm[np.argmax(nm[:,2])]; add(tipv,tz*[0,1,1])
def front_mid(y): m=nm[np.abs(nm[:,1]-y)<.0005]; return np.array([0,y,m[:,2].max()])
G1=lambda py,b=-.2,S=1500: G(np.array([0,b-(py-300)/S,0]))[1]
sub=bh[mp[343]] if 0 else None
bmid=lambda i:iv[np.where(hd==i)[0][0]] if i in hd else iv[mp[i]]
add(iv[mp[343]],front_mid(G1(183))); 
add(iv[mp[7710]],tM(262,90)*[1,1,1] if Xw[iv[mp[7710]],0]<0 else tM(538,90))
al=iv[mp[7728]]; add(al,tM(300,166) if Xw[al,0]<0 else tM(500,166),.6)
def lip(u,v,px,py,dz=0,w=1.):   # nearest vertex to a point of the sheet; the picture's left = x<0
    i=uvw(u,v); 
    if Xw[i,0]>1e-4: px=800-px
    add(i,tM(px,py,dz) if abs(Xw[i,0])>1e-4 else np.array([0,*(tM(400,py,dz)[1:])]),w); return i

# lips: (sheet u, v) -> the clay picture's pixel
for u,v,px,py,dz,w in [(914,522.5,352,266,0,1),(914.5,529,400,277,0,1),(916.5,515,300,288,0,1),(948,529,400,427,0,1),(946.5,517,340,419,0,1),(941,509,285,396,0,1),(935.5,529,400,340,-.0010,1),(935,517,335,333,-.0010,1),(926,529,400,344,.0000,1),(926,517,335,338,.0000,1),(931,503.5,197,330,-.0004,1)]:
    i=lip(u,v,px,py,dz,w); print('lip',u,v,ub[i],(Xw[i]*1e3).round(1),(dst[-1]*1e3).round(1))
chv=midv[(Xw[midv,2]>.09)&(Xw[midv,1]<1.42)]; cb=W(991); cm=TVg[(np.abs(TVg[:,0])<.001)&(TVg[:,2]>.085)&(TVg[:,1]<1.425)]; c0=cm[np.argmin(cm[:,1])]; add(cb,c0*[0,1,1]); print('chin',ub[cb],Xw[cb],c0)
tpv=midv[np.argmax(Xw[midv,1])]; add(tpv,np.array([0,TVg[:,1].max(),TVg[np.argmax(TVg[:,1]),2]]),.3)
# ears, from the side
def side(V,F,z,y):
    c,sn=0.,-1.; q=np.c_[-V[:,2],V[:,1],V[:,0]]; S=8000; id,ba,zz=rast(np.c_[(q[:,0]+z)*S+20,20-(q[:,1]-y)*S,-V[:,0]],F,40,40); return id[20,20],-zz[20,20]
def mirL(V): return V
for zs,ys,zt,yt in [(.0405,1.4885,.0407,1.4938),(.0495,1.4475,.0466,1.4518),(.0298,1.4743,.0291,1.480),(.0543,1.4765,.0528,1.476),(.0557,1.448,.052,1.4532)]:
    fi,_=side(Xw,Tw,zs,ys); fj,xt=side(TVg,TF,zt,yt); tri=Tw[fi]; i=tri[np.argmin(np.hypot(Xw[tri][:,1]-ys,Xw[tri][:,2]-zs))]
    t=np.array([xt,yt+Xw[i,1]-ys,zt+Xw[i,2]-zs]); 
    if Xw[i,0]*xt<0: t[0]*=-1
    add(i,t,.6); print('ear',ub[i],(Xw[i]*1e3).round(1),(t*1e3).round(1))
src=np.array(src);dst=np.array(dst);wt=np.array(wt)
_,u=np.unique(src,return_index=True); src,dst,wt=src[u],dst[u],wt[u]
# the neck stays the body's
fade=lambda y:(lambda t:t*t*(3-2*t))(np.clip((y-CF.get('n0',1.315))/(CF.get('n1',1.40)-CF.get('n0',1.315)),0,1))
upper=np.array(upper+[int(np.argmin(np.linalg.norm(Xw-Xw[j]*[-1,1,1],axis=1)+isE*9)) for j in upper]); neck=np.where((Xw[:,1]<1.345)&~isE)[0][::6]
S_=np.r_[Xw[src],Xw[neck]];D_=np.r_[dst-Xw[src],np.zeros((len(neck),3))]
f=RBFInterpolator(S_,D_,kernel='linear',smoothing=1e-5); X=Xw+f(Xw); X[isE]=Xw[isE]
np.savez('init.npz',X=X,src=src,dst=dst,wt=wt,BC=BC,BR=BR)
def show(X,fn):
    N=vn(X,Tw);W_=Image.new('RGB',(1800,1200)); Nt=TN
    cam=[(0,1.49,2500,0),(0,1.49,2500,-.6),(0,1.49,2500,-1.5708)]
    for r,(V_,N_,F_) in enumerate(((X,N,Tw),(TVg,TN,TF))):
        for k,(cx,cy,S,y) in enumerate(cam): W_.paste(Image.fromarray(clay(V_,N_,F_,cx+(0 if not y else (-.02 if y>-1 else -.03)),cy,S,600,600,y)[0]),(k*600,r*600))
    W_.save(fn)
if __name__=='__main__': show(X,'i.jpg')
