from sculpt import *
from scipy.interpolate import RBFInterpolator
import json,sys
W=[(410,135),(420,132),(430,129),(447,121),(460,112),(475,98.5),(100,136),(140,158),(180,170),(220,174),(240,174)]
C=json.load(open('cfg.json')) if len(sys.argv)>1 else {}
SC=C.get('SC',.38)*1e-3
Q,o=build(DEF)
eyes=[np.array(sorted(v)) for v in comp.values() if len(v)==80]
eyes.sort(key=lambda v:-Q[v][:,0].mean())
allEye=np.concatenate(eyes)
def per(p): s=D/(D-(p[...,2]-Z0)); return np.stack([p[...,0]*s,(p[...,1]-YC)*s],-1)
def unp(px,py,z): s=(D-(z-Z0))/D; return np.array([px*s,py*s+YC,z])
i0,i1=mp[8421],mp[8405]
k=(80*SC)/(per(Q[i1])[0]-per(Q[i0])[0]); k*=C.get('ek',1.0)
eyY=per(Q[[i0,i1]])[:,1].mean(); c=eyY+SC*297+C.get('dy',-.002)
def T(hx,y,z): return unp(SC*hx,c-SC*y,z)
Q1=Q.copy(); balls=[]
for v in eyes:
    ce=(Q[v].min(0)+Q[v].max(0))/2; r0=(Q[v].max(0)-Q[v].min(0))[0]/2; sg=np.sign(ce[0])
    cz=ce[2]-(k-1)*r0*C.get('eb',.85)
    ap=per(np.array([[27.3e-3,1488.7e-3,.122]]))[0]
    tc=T(84,291.5,.12); nc=np.array([sg*(tc[0]-k*(27.3e-3-abs(ce[0]))),tc[1]-k*(1488.7e-3-ce[1]),cz])
    d=np.linalg.norm(Q-ce,axis=1); w=1-np.clip((d-.0165)/(.034-.0165),0,1); w=w*w*(3-2*w)
    isball=np.zeros(len(Q),bool); isball[v]=True
    w[allEye]=0; w[v]=1
    Q1+=w[:,None]*(nc+(Q-ce)*k-Q)
    balls.append((nc,r0*k))
# THE SOFTENING: a feature-masked smooth over the welded mesh (cheeks, temples, forehead, jaw, chin)
b0=BI[hd]; ub,iv=np.unique(b0,return_inverse=True); rep=np.zeros(len(ub),int); rep[iv]=np.arange(len(hd))
Ew=np.unique(np.sort(iv[E],1),axis=0); Ew=Ew[Ew[:,0]!=Ew[:,1]]
X=Q1[rep].copy(); pp_=per(X); hx_=np.abs(pp_[:,0])/SC; y_=(c-pp_[:,1])/SC
ss=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
el=lambda x0,y0,rx,ry:np.sqrt(((hx_-x0)/rx)**2+((y_-y0)/ry)**2)
M=np.ones(len(X)); 
M*=ss(.9,1.5,el(84,290,52,24)); M*=ss(.9,1.4,el(0,447,60,24)); M*=ss(.85,1.4,el(0,384,42,24))
M*=1-ss(148,160,hx_)*ss(255,275,y_)*(1-ss(410,425,y_)); M*=1-.85*ss(470,505,y_); eb=np.isin(rep,allEye); 
isE=np.zeros(len(hd),bool); isE[allEye]=True; M[isE[rep]]=0; M[X[:,2]<.0]*=.6
nrm=np.zeros(len(X)); np.add.at(nrm,Ew[:,0],1); np.add.at(nrm,Ew[:,1],1)
M*=np.where(nrm>0,1,0)
for it in range(C.get('soft',10)):
    for lam in (.55,C.get('mu',-.35)):
        A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+= (lam*M)[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
Q1=X[iv]
# controls
def opp(i): # mirror vertex
    p=Q[i]*[-1,1,1]; dd=np.linalg.norm(Q-p,axis=1); dd[allEye]=9; return int(np.argmin(dd))
src=[];dst=[]
def ctl(tri,w,tgt):
    p=w@Q1[tri]; src.append(p); dst.append(tgt)
def vert(i,hx,y,z=None):
    for j,s in ((i,1),(opp(i),-1)) if hx else ((i,1),):
        zz=Q1[j,2]+(z or 0); t=T(hx,y,zz); t[0]*=s
        if hx==0: t[0]=0
        src.append(Q1[j]);dst.append(t)
def uvc(u,v,hx,y,z=0,half=529):
    for s in ((1,-1) if hx else (1,)):
        t,w=uvpt(u,half-(half-v)*s); w=np.clip(w,0,1);w/=w.sum(); p=w@Q1[t]; tg=T(hx,y,p[2]+z); tg[0]*=s if hx else 0
        src.append(p);dst.append(tg)
# lids: on the ball
for i,hx,y in [(8421,44,303),(8422,45,304),(8419,46,300.5),(8405,124,291),(8398,85,276.8),(8400,97,277.2),(8402,112,282),(8416,72,280.2),(8417,59,286),(8411,88,306.3),(8409,110,301.5),(8413,66,305.5),(8407,121,295)]:
    j=mp[i]
    for q,sg,(nc,r) in ((j,1,balls[0]),(opp(j),-1,balls[1])):
        z=Q1[q,2]
        for _ in range(4):
            t=T(hx,y,z); dx=t[0]-abs(nc[0]);dy_=t[1]-nc[1]; z=nc[2]+np.sqrt(max((r+C.get('lid',.0009))**2-dx*dx-dy_*dy_,1e-9)) if dx*dx+dy_*dy_<r*r*.95 else z
        t=T(hx,y,z); t[0]*=sg; src.append(Q1[q]);dst.append(t)
nz=C.get('nose',-.0045); lz=C.get('lip',-.002)
tip=int(np.argmax(Q[:,2])); vert(tip,0,C.get('tipy',381),nz)
vert(mp[343],0,401.5,nz*.5); vert(mp[7710],36,384,nz*.3); vert(mp[7728],20,398,nz*.5)
for u,v,hx,y in [(914,522.5,13,428.6),(914.5,529,0,431),(916.5,515,32,434.5),(931,503.5,53.5,443),(948,529,0,466.6),(946.5,517,28,461),(941,509,43,453)]: uvc(u,v,hx,y,lz)
uvc(935.5,529,0,446.6,lz); uvc(935,517,27,444.8,lz); uvc(926,529,0,450,lz-.0005); uvc(926,517,27,448,lz-.0005)
for u,v,hx,y in [(846.4,517.5,28,249),(843.8,507,57,243),(841.2,494.8,87,237.5),(842.5,482.5,117,234.5),(848.9,470.2,147,252)]: uvc(u,v,hx,y,C.get('brz',0))
vert(mp[1064],0,533,0); vert(mp[767],0,526,C.get('chz',.002))
# the chin's edge, a soft point
for i,hx,y in [(8134,11,532),(8136,23,529),(8276,36,523.5),(8271,49,515),(8137,60,505.5),(11253,71,496),(8277,81,487.5)]: vert(mp[i],hx,y,C.get('jz',0))
# the inner corner + the bridge: less deep a socket
def near(hx,y):
    q=per(Q1); d=np.hypot(q[:,0]/SC-hx,(c-q[:,1])/SC-y); d[allEye]=99; d[~fr]=99; return int(np.argmin(d))
fr=Q1[:,2]>.095
for hx,y,dz in C.get('push',[[33,276,.0025],[30,296,.0015],[42,268,.002]]):
    i=near(hx,y); q=per(Q1[i]); vert(i,abs(q[0])/SC,(c-q[1])/SC,dz)
i=near(0,288); vert(i,0,(c-per(Q1[i])[1])/SC,C.get('bridge',-.0015))
# contour
o1=per(Q1)
for y,h in W:
    yy=c-SC*y; a=Ec; p,q=o1[a[:,0]],o1[a[:,1]]; m_=(p[:,1]-yy)*(q[:,1]-yy)<0; A_=a[m_]; t=(yy-p[m_,1])/(q[m_,1]-p[m_,1]); x=p[m_,0]+t*(q[m_,0]-p[m_,0]); 
    if y<=60: continue
    b=np.argmax(x); P3=Q1[A_[b,0]]*(1-t[b])+Q1[A_[b,1]]*t[b]
    print('contour',y,'now',round(x[b]/SC,1),'want',h)
    for s in (1,-1):
        pp=P3*[s,1,1]; tg=T(h,y,P3[2]); tg[0]*=s; src.append(pp);dst.append(tg)
topi=int(np.argmax(Q1[:,1])); vert(topi,0,37)
# cheek fullness, forehead
for u in C.get('extra',[]): pass
# anchors: neck, back of the head
n=len(src)
for y in (1.36,1.33,1.30):
    ring_=np.where(np.abs(Q1[:,1]-y)<.006)[0]
    for i in ring_[::max(1,len(ring_)//10)]: src.append(Q1[i]);dst.append(Q1[i])
bk=np.where((Q1[:,2]<-.02)&(Q1[:,1]>1.42))[0]
for i in bk[::max(1,len(bk)//14)]: src.append(Q1[i]);dst.append(Q1[i])
src=np.array(src);dst=np.array(dst)
_,u=np.unique((src*1e4).round(),axis=0,return_index=True); src,dst=src[u],dst[u]
f=RBFInterpolator(src,dst-src,kernel='linear',smoothing=C.get('sm',1e-4))
dl=f(Q1); dl[allEye]=0
fade=np.clip((Q1[:,1]-1.32)/.05,0,1); dl*=fade[:,None]
Q2=Q1+dl
X=Q2[rep].copy()
for it in range(3):
    for lam in (.5,-.4):
        A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+= (lam*M)[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
Q2=X[iv]
print('k',k,'maxmove',np.abs(Q2-Q).max(0)*1e3,'ctl resid mm',(np.linalg.norm(f(src)-(dst-src),axis=1)*1e3).max())
off=(Q2-Q)/HS; b=BI[hd]; out={}
for i in range(len(hd)):
    if np.abs(off[i]).max()>2e-5: out[int(b[i])]=off[i]
ks=sorted(out); key=C.get('key','gameFace')
json.dump({"key":key,"sign":"+","idx":ks,"off":[round(float(x),6) for q in ks for x in out[q]]},open(R+'charactercreation/mpfb/custom_shapes/'+key+'.json','w'))

np.savez('shape.npz',Q2=Q2,px=per(Q2)[:,0]/SC,py=(c-per(Q2)[:,1])/SC,eye=allEye)
