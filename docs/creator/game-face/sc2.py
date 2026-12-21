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
    tc=T(84,C.get('ey',290),.12); nc=np.array([sg*(tc[0]-k*(27.3e-3-abs(ce[0]))),tc[1]-k*(1488.7e-3-ce[1]),cz])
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
NM=(1-ss(.75,1.25,el(0,388,46,26)))*(X[:,2]>.07)*(1-ss(404,414,y_)); NM[isE[rep]]=0
for it in range(C.get('nsm',14)):
    A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+=(.55*NM)[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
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
for i,hx,y in [(8421,42,302),(8422,43,303),(8419,44,299.5),(8405,127,290),(8398,85,276.3),(8400,98,276.4),(8402,113,280.5),(8416,70,278),(8417,55,284.5),(8411,88,307),(8409,111,302),(8413,65,306),(8407,124,293)]:
    j=mp[i]
    for q,sg,(nc,r) in ((j,1,balls[0]),(opp(j),-1,balls[1])):
        z=Q1[q,2]
        for _ in range(4):
            t=T(hx,y,z); dx=t[0]-abs(nc[0]);dy_=t[1]-nc[1]; z=nc[2]+np.sqrt(max((r+C.get('lid',.0009))**2-dx*dx-dy_*dy_,1e-9)) if dx*dx+dy_*dy_<r*r*.95 else z
        t=T(hx,y,z); t[0]*=sg; src.append(Q1[q]);dst.append(t)
nz=C.get('nose',-.0045); lz=C.get('lip',-.002)
tip=int(np.argmax(Q[:,2])); vert(tip,0,C.get('tipy',381),nz)
vert(mp[343],0,401.5,nz*.5); vert(mp[7710],36,384,nz*.3); vert(mp[7728],20,398,nz*.5)
for u,v,hx,y in [(914,522.5,13,428.6),(914.5,529,0,431),(916.5,515,32,434.5),(931,503.5,53.5,441.5),(948,529,0,466.6),(946.5,517,28,461),(941,509,43,453)]: uvc(u,v,hx,y,lz)
uvc(935.5,529,0,446.6,lz); uvc(935,517,27,444.8,lz); uvc(926,529,0,450,lz-.0005); uvc(926,517,27,448,lz-.0005)
for u,v,hx,y in [(846.4,517.5,28,249),(843.8,507,57,243),(841.2,494.8,87,237.5),(842.5,482.5,117,234.5),(848.9,470.2,147,252)]: uvc(u,v,hx,y,C.get('brz',0))
vert(mp[1064],0,533,0); vert(mp[767],0,526,C.get('chz',.002))
# the chin's edge, a soft point
for i,hx,y in [(8134,11,532),(8136,23,529),(8276,36,523.5),(8271,49,515),(8137,60,505.5),(11253,71,496),(8277,81,487.5)]: vert(mp[i],hx,y,C.get('jz',0))
# the inner corner + the bridge: less deep a socket
def near(hx,y):
    q=per(Q1); d=np.hypot(q[:,0]/SC-hx,(c-q[:,1])/SC-y); d[allEye]=99; d[~fr]=99; return int(np.argmin(d))
fr=Q1[:,2]>.095
for hx,y,dz in C.get('push',[[33,276,.004],[30,296,.002],[42,268,.004],[70,262,.003],[95,405,.004],[75,425,.0035],[112,430,.002],[120,390,.002]]):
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
f=RBFInterpolator(src,dst-src,kernel=C.get('kern','linear'),smoothing=C.get('sm',1e-4))
dl=f(Q1); dl[allEye]=0
fade=np.clip((Q1[:,1]-1.32)/.05,0,1); dl*=fade[:,None]
Q2=Q1+dl
X=Q2[rep].copy()
M2=np.clip(M+.9*NM,0,1); M2=np.maximum(M2,(1-ss(.9,1.3,el(0,515,95,40)))*(X[:,2]>.03)*.9); M2[isE[rep]]=0
for it in range(C.get('post',10)):
    for lam in (.5,-.42):
        A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+= (lam*M2)[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
Q2=X[iv]
# THE PROFILE: the face from the side. A low field moves the front of the face to the tables below (mm of depth by height), then the nose is set as a height field
def front_z(P,x0,ys):
    q=per(P); xx=q[:,0]/SC; yy=(c-q[:,1])/SC; a_,b_=Ec[:,0],Ec[:,1]; o=[]
    for y in ys:
        cr=(yy[a_]-y)*(yy[b_]-y)<=0; t=(y-yy[a_])/(yy[b_]-yy[a_]+1e-9); x=xx[a_]+t*(xx[b_]-xx[a_]); zz=P[a_,2]+t*(P[b_,2]-P[a_,2]); m=cr&(np.abs(x-x0)<(1.5 if x0==0 else 5)); o.append(zz[m].max()*1e3 if m.any() else np.nan)
    return np.array(o)
MIDL=C.get('mid',[[60,95],[80,107],[100,115],[125,123],[150,128.5],[175,132.5],[200,134.7],[235,135.6],[255,135.3],[275,133],[290,130.8],[310,129.6],[405,133],[416,132.3],[428,133.4],[437,132.3],[457,128],[466,127.2],[476,122.8],[485,121.8],[505,122.2],[518,120.4],[528,117]])   # measured off mondo's side picture
cur=front_z(Q2,0,[r_[0] for r_ in MIDL]); my=np.array([r_[0] for r_ in MIDL],float); mv=np.array([r_[1] for r_ in MIDL])-cur; print('midline deltas',dict(zip(my.astype(int).tolist(),mv.round(1).tolist())))
q=per(Q2); hx2=q[:,0]/SC; yy2=(c-q[:,1])/SC
from scipy.interpolate import PchipInterpolator
mvf=PchipInterpolator(np.r_[-40,my,540,640],np.r_[0,mv,mv[-1],mv[-1]])(np.clip(yy2,-40,640))
eyeR=1-ss(.95,1.7,np.sqrt(((np.abs(hx2)-84)/48)**2+((yy2-291)/24)**2))
fw=np.interp(yy2,[290,350,390,430,470],[50,62,105,150,170]); fw=np.where(yy2<250,90,fw)
dzf=mvf*np.exp(-(hx2/fw)**2)*(1-eyeR)*ss(.055,.105,Q2[:,2])*1e-3; dzf[allEye]=0
# the eyes come forward, balls and lids as one (they sat 9 mm behind the brow, 5 in the picture): this is what took the dark sockets away
ew=lambda x,y:1-ss(.95,2.0,np.sqrt(((np.abs(x)-84)/54)**2+((y-291)/np.where(y>291,58,30))**2))
EF=C.get('ef',.004); dzf+=EF*ew(hx2,yy2)*ss(.055,.10,Q2[:,2]); dzf[allEye]=EF
dzf+=(.0008*np.exp(-((np.abs(hx2)-40)/17)**2-((yy2-268)/14)**2)+.0020*np.exp(-((np.abs(hx2)-64)/20)**2-((yy2-449)/20)**2))*ss(.055,.10,Q2[:,2])*(~np.isin(np.arange(len(Q2)),allEye))   # the hollow between brow and nose + the mouth's corners
def ray(P,dz):
    s0=D/(D-(P[:,2]-Z0)); z1=P[:,2]+dz; s1=D/(D-(z1-Z0)); O=P.copy(); O[:,2]=z1; O[:,0]=P[:,0]*s0/s1; O[:,1]=(P[:,1]-YC)*s0/s1+YC; return O
Q2=ray(Q2,dzf)
print('field',np.abs(dzf).max()*1e3)
# under the chin: flat to the neck, not a slope
bot=Q2[(np.abs(Q2[:,0])<.01)&(Q2[:,2]>.10),1]; yb=np.sort(bot)[:6].mean(); LF=C.get('lift',.014)
w_=np.exp(-((Q2[:,2]-.064)/.017)**2-((Q2[:,1]-yb+.010)/.015)**2-(Q2[:,0]/.045)**4)*(~np.isin(np.arange(len(Q2)),allEye)); Q2[:,1]+=LF*w_; print('chin bottom',yb,'lifted',int((w_>.3).sum()))
# the nose
yN=[300,312,330,350,368,381,389,395,401,407]
base=lambda y:np.interp(y,[290,310,401,410],[130.8,129.7,132.8,132.6])
bmp=lambda y:np.interp(y,yN,C.get('nb',[0,.6,2.9,6.0,10.4,12.0,11.0,8.6,3.6,0.4]))
wd=lambda y:np.interp(y,yN,C.get('nw',[15,17,20,24,30,35,35,33,30,28]))
ax2=np.abs(hx2)
side_=np.interp(yy2,[300,340,381,407],[5.0,4.2,3.4,2.6])*(ax2/42)**2*0+0       # the plane the nose stands on falls away to the cheeks
r_=ax2/wd(yy2); cs=np.where(r_<1,(.5+.5*np.cos(np.pi*np.clip(r_,0,1)))**.85,0)
wing=2.6*np.exp(-((ax2-25)/8)**2-((yy2-385)/9)**2)
from numpy.linalg import lstsq
rg=(np.maximum(ax2/70,np.abs(yy2-354)/66)<1)&(np.maximum(ax2/44,np.abs(yy2-352)/52)>1)&(Q2[:,2]>.112)&(eyeR<.7); rg[allEye]=0
fb=lambda x,y:np.stack([np.ones_like(x),y,y*y,x*x,x*x*y,x**4],-1)
co=lstsq(fb(hx2[rg]/50,(yy2[rg]-354)/50),Q2[rg,2]*1e3,rcond=None)[0]; sb=fb(hx2/50,(yy2-354)/50)@co; print('nose base mid',[(y,round(float((fb(np.array([0.]),np.array([(y-354)/50]))@co)[0]),1)) for y in (300,330,381,405)])
wq=np.exp(-(ax2/16)**2); sb=sb*(1-wq)+base(yy2)*wq
zN=(sb+bmp(yy2)*cs+wing)*1e-3
mk_=(1-ss(.70,1.15,np.maximum(ax2/44,np.abs(yy2-354)/56)))*ss(.10,.115,Q2[:,2]); 
# (nothing behind the skin: the mouth's roof keeps its place)
fz=front_z(Q2,0,[405])[0]
mk_*=(Q2[:,2]>np.maximum(.112,0)); mk_[allEye]=0
Q2=ray(Q2,(zN-Q2[:,2])*mk_)
# the lids as clean planes: brow to lash line, lash line to cheek (no ledge under the brow, no bag under the eye)
q=per(Q2); hx2=q[:,0]/SC; yy2=(c-q[:,1])/SC; ax2=np.abs(hx2)
UPL=lambda x:np.interp(x,[30,41,47,58,70,85,97,111,120,125],[300,302,297,284,278.8,276.3,276.4,280,284,287.5]); LOL=lambda x:np.interp(x,[44,58,75,90,106,118,127],[303,305,307,307,303.5,296,290])
a_,b_=Ec[:,0],Ec[:,1]
fT=Fh[~np.isin(Fh,allEye).any(1)]; fT=fT[(Q2[fT][:,:,2]>.085).all(1)]
def zat(P,x0,y0):   # the front surface at (x, y), on the triangles
    A2,B2,C2=[np.stack([hx2[fT[:,i]],yy2[fT[:,i]]],1) for i in range(3)]; d=(B2[:,1]-C2[:,1])*(A2[:,0]-C2[:,0])+(C2[:,0]-B2[:,0])*(A2[:,1]-C2[:,1]); d=np.where(np.abs(d)<1e-9,1e-9,d)
    w0=((B2[:,1]-C2[:,1])*(x0-C2[:,0])+(C2[:,0]-B2[:,0])*(y0-C2[:,1]))/d; w1=((C2[:,1]-A2[:,1])*(x0-C2[:,0])+(A2[:,0]-C2[:,0])*(y0-C2[:,1]))/d; w2=1-w0-w1
    m=np.minimum(np.minimum(w0,w1),w2)>-.001; zz=w0*P[fT[:,0],2]+w1*P[fT[:,1],2]+w2*P[fT[:,2],2]; return zz[m].max() if m.any() else np.nan
# the brow bone turns away to the sides (it stood as a flat shelf 9 mm over the eye: the stern look)
gx=np.arange(28,132,4.); BR=np.interp(gx,[28,44,60,76,92,108,124],C.get('brow',[.1352,.1343,.1330,.1314,.1292,.1262,.1222])); nw=np.array([zat(Q2,x,248) for x in gx]); nw=np.interp(gx,gx[~np.isnan(nw)],nw[~np.isnan(nw)])
db=np.clip(np.interp(ax2,gx,np.convolve(np.pad(BR-nw,2,'edge'),np.ones(5)/5,'valid')),-.008,.002)*ss(8,30,ax2)*(1-ss(128,160,ax2))*ss(110,215,yy2)*(1-ss(258,276,yy2))*ss(.09,.11,Q2[:,2]); db[allEye]=0; Q2=ray(Q2,db); print('brow moved mm',(BR-nw)[::4]*1e3)
q=per(Q2); hx2=q[:,0]/SC; yy2=(c-q[:,1])/SC; ax2=np.abs(hx2)
up0=np.array([zat(Q2,x,250) for x in gx]); up1=np.array([zat(Q2,x,UPL(x)-1.5) for x in gx]); lo1=np.array([zat(Q2,x,LOL(x)+2) for x in gx]); lo0=np.array([zat(Q2,x,342) for x in gx])
sg_=lambda v:np.convolve(np.pad(v,2,'edge'),np.ones(5)/5,'valid')
up1[up1<.1215]=np.nan; lo1[lo1<.1215]=np.nan
fx_=lambda v:np.interp(gx,gx[~np.isnan(v)],v[~np.isnan(v)])
up0,up1,lo1,lo0=[sg_(fx_(v)) for v in (up0,up1,lo1,lo0)]
I=lambda v:np.interp(ax2,gx,v)
t=np.clip((yy2-250)/np.maximum(UPL(ax2)-1.5-250,1),0,1); zu=I(up0)*(1-t)+I(up1)*t+.0012*np.sin(np.pi*t)
wu=ss(24,38,ax2)*(1-ss(112,132,ax2))*ss(244,254,yy2)*(yy2<UPL(ax2)-1.2)
t=np.clip((yy2-LOL(ax2)-2)/np.maximum(340-LOL(ax2),1),0,1); zl=I(lo1)*(1-t)+I(lo0)*t+.0010*np.sin(np.pi*t)
wl=ss(40,54,ax2)*(1-ss(112,132,ax2))*(1-ss(332,344,yy2))*(yy2>LOL(ax2)+1.5)
fm=(Q2[:,2]>.105)&(~np.isin(np.arange(len(Q2)),allEye))
print('lids: brow',(up0*1e3).round(1)[::4],'lash',(up1*1e3).round(1)[::4],'low',(lo1*1e3).round(1)[::4],(lo0*1e3).round(1)[::4])
LK=C.get('lk',.85); 
bz=np.full(len(Q2),0.)
for v in eyes:   # never behind the ball
    ce=(Q2[v].min(0)+Q2[v].max(0))/2; rb=(Q2[v].max(0)-Q2[v].min(0))[0]/2; r2=rb**2-(Q2[:,0]-ce[0])**2-(Q2[:,1]-ce[1])**2; bz=np.maximum(bz,np.where(r2>0,ce[2]+np.sqrt(np.maximum(r2,0)),0)+.0012*(r2>0))
FW=C.get('back',.25); dd=lambda zt:(lambda e:np.where(e>0,e,e*FW))(np.maximum(zt,bz)-Q2[:,2])
front_=np.array([Q2[i,2]>zat(Q2,abs(hx2[i]) if hx2[i]>0 else hx2[i],yy2[i])-.0022 if (fm[i] and (wu[i]+wl[i])>.01) else False for i in range(len(Q2))])   # the lid's folded inside keeps its place
Q2=ray(Q2,(dd(zu)*wu+dd(zl)*wl)*fm*front_*LK)
X=Q2[rep].copy(); cp_=X[(np.abs(X[:,0])<.004)&(X[:,2]>.10)]; cp_=cp_[np.argmin(cp_[:,1])]
CM=1-ss(.012,.034,np.linalg.norm((X-cp_)*[.7,1,1],axis=1)); CM[isE[rep]]=0
for it in range(C.get('chin',9)):   # the chin's edge melted: a ball, not a lip
    A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+=(.5*CM)[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
PM=(mk_[rep]>0)*.5+0.; PM=np.maximum(PM,M2*.6)
SM=np.exp(-((hx_-40)/18)**2-((y_-268)/13)**2)*(y_<283)*(X[:,2]>.08); SM=np.maximum(SM,np.exp(-((hx_-72)/16)**2-((y_-450)/20)**2)*(hx_>57)*(X[:,2]>.08)); SM=np.maximum(SM,np.exp(-((hx_-66)/20)**2-((y_-460)/15)**2)*(np.hypot((hx_-0)/56,(y_-447)/24)>1.02)*(X[:,2]>.08))
q3=per(X); h3=np.abs(q3[:,0])/SC; y3=(c-q3[:,1])/SC
SM=np.maximum(SM,ss(36,50,h3)*(1-ss(130,150,h3))*ss(1.5,9,y3-LOL(h3))*(y3>300)*(1-ss(375,400,y3))*(X[:,2]>.08)); SM[isE[rep]]=0
for it in range(C.get('bag',18)):
    A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+=(.5*np.clip(SM,0,1))[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
for it in range(4):
    for lam in (.5,-.45):
        A=np.zeros_like(X); np.add.at(A,Ew[:,0],X[Ew[:,1]]); np.add.at(A,Ew[:,1],X[Ew[:,0]]); X+=(lam*PM)[:,None]*(A/np.maximum(nrm,1)[:,None]-X)
Q2=X[iv]
print('mid now',[(y,round(v,1)) for y,v in zip([255,290,330,350,381,391,401,415,438,453,475,505,525],front_z(Q2,0,[255,290,330,350,381,391,401,415,438,453,475,505,525]))])
print('k',k,'maxmove',np.abs(Q2-Q).max(0)*1e3,'ctl resid mm',(np.linalg.norm(f(src)-(dst-src),axis=1)*1e3).max())
off=(Q2-Q)/HS; b=BI[hd]; out={}
for i in range(len(hd)):
    if np.abs(off[i]).max()>2e-5: out[int(b[i])]=off[i]
ks=sorted(out); key=C.get('key','gameFace')
json.dump({"key":key,"sign":"+","idx":ks,"off":[round(float(x),6) for q in ks for x in out[q]]},open(R+'charactercreation/mpfb/custom_shapes/'+key+'.json','w'))

np.savez('/tmp/face/shape.npz',Q2=Q2,px=per(Q2)[:,0]/SC,py=(c-per(Q2)[:,1])/SC,eye=allEye)
