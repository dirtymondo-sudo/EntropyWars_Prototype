from src import *
from scipy.spatial import cKDTree
from scipy.ndimage import gaussian_filter,distance_transform_edt
L_=R+'charactercreation/mpfb/' if isinstance(R,str) else '../../../../charactercreation/mpfb/'
S=2048; z=np.load('final.npz'); Y=z['Y']; Yh=Y[iv]; UVh=UV[hd]
main=max(comp.values(),key=len); mk=np.zeros(len(hd),bool); mk[np.array(main)]=True; Fm=Fh[mk[Fh].all(1)]
P=np.c_[UVh*S,np.zeros(len(UVh))]; id,ba,_=rast(P,Fm,S,S); N=vn(Y,Tw)[iv]
pos,m0=attr(id,ba,Fm,Yh); nor,_=attr(id,ba,Fm,N)
# pad the islands
d,ix=distance_transform_edt(~m0,return_indices=True); m=d<10; pos=pos[ix[0],ix[1]]; nor=nor[ix[0],ix[1]]
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def blur(a,s):
    q=max(1,int(s/3)); im=np.stack([np.asarray(Image.fromarray(a[...,i].astype('f4')).resize((S//q,S//q),Image.BOX)) for i in range(a.shape[2])],-1); im=np.stack([gaussian_filter(im[...,i],s/q) for i in range(im.shape[2])],-1)
    return np.stack([np.asarray(Image.fromarray(im[...,i]).resize((S,S),Image.BICUBIC)) for i in range(im.shape[2])],-1)
def mblur(a,w,s): return blur(a*w[...,None],s)/np.maximum(blur(w[...,None].astype('f4'),s),1e-3)
# the picture's colours, carried over by the nearest point of the fine sculpt (both halves averaged)
import os
if not (os.path.exists('T.npy') and os.path.getmtime('T.npy')>os.path.getmtime('final.npz')):
  t=np.load('tg.npz'); C=np.load('multi.npz')['C'].astype(float); keep=t['V'][:,1]>1.33; tr=cKDTree(t['V'][keep]); C=C[keep]
  p=pos[m]; T=np.zeros((S,S,3)); a=0
  for sg in (1,-1):
      D,J=tr.query(p*[sg,1,1],k=3,workers=4); wq=1/(D+1e-4); a=a+(C[J]*wq[...,None]).sum(1)/wq.sum(1)[:,None]/2
  T[m]=a
  np.save('T.npy',T.astype('f4'))
T=np.load('T.npy')
x,y_,zz=np.abs(pos[...,0]),pos[...,1],pos[...,2]; ear0=(x>.0575)&(y_>1.445)&(y_<1.502)&(zz>.02)&(zz<.062)
# where: eyes, brows, lips
def dcurve(P_):   # distance (mm) of each texel to a polyline on the face (both eyes), + the parameter along it
    P_=P_*[np.sign(P_[:,0].mean()),1,1]; q=[];tt=[]
    P_=np.abs(P_*[1,1,1]) if 0 else P_
    for i in range(len(P_)-1):
        for f in np.linspace(0,1,60): q.append(P_[i]*(1-f)+P_[i+1]*f); tt.append((i+f)/(len(P_)-1))
    k=cKDTree(np.array(q)); o=np.full((S,S),99.); pr=np.zeros((S,S)); near=m&(zz>.07)&(y_>1.455)&(y_<1.53); dd,jj=k.query(np.c_[x[near],y_[near],zz[near]],workers=4); o[near]=dd*1e3; pr[near]=np.array(tt)[jj]; return o,pr
du,tu=dcurve(Y[z['up']]); dl,tl=dcurve(Y[z['lo']]); crv=Y[z['cr']]; crv=crv*[np.sign(crv[:,0].mean()),1,1]; crv=crv[np.argsort(crv[:,0])]; crv=crv[crv[:,1]>np.interp(crv[:,0],[0,1],[0,0])]; dc,tc=dcurve(crv)
eye=np.minimum(du,dl)
lum=T.mean(-1); fr=m&(zz>.05)
ref=np.array([np.median(T[fr&(y_>1.53)&(y_<1.555)&(x<.03)][:,i]) for i in range(3)]); print('sculpt skin',ref)
red=100*(1-T[...,1]/np.maximum(T[...,0],1)); lipbox=fr&(x<.0225)&(y_<1.4435)&(y_>1.4245)&(zz>.105)
SK=np.array([232,165,148.])
hi=np.asarray(Image.open(L_+'looks_hi/skin_young_caucasian_female.jpg').convert('RGB')).astype('f4'); hl=hi.mean(-1,keepdims=True)
det=hl/np.maximum(blur(hl,90),1); rel=hi/np.maximum(blur(hi,90),1); rel/=np.maximum(rel.mean(-1,keepdims=True),.01); body=SK*np.clip(1+(det-1)*.75,.35,1.12)*np.clip(rel,.6,1.5)
pore=np.clip(hl/np.maximum(blur(hl,5),1),.9,1.08); pw=(sm(4,9,eye)*(~lipbox)*m)[...,None]
pw=pw*(sm(1.56,1.545,y_)*sm(.045,.07,zz))[...,None]; f=SK*(1+(pore-1)*.7*pw)
# soft light painted in, as the picture has it: down the nose, the brow's middle, under the eyes, the chin
G=lambda x0,y0,sx,sy:np.exp(-((x-x0)/sx)**2-((y_-y0)/sy)**2)*fr
f*=1+(.05*G(0,1.475,.0035,.018)+.04*G(0,1.525,.03,.02)+.035*G(.030,1.474,.012,.006)+.03*G(0,1.413,.010,.006))[...,None]*np.array([.6,1,1])
blush=np.clip(.62*G(.033,1.4735,.017,.0135)+.42*G(0,1.4625,.010,.006)+.22*G(0,1.473,.02,.008)+.22*G(0,1.412,.012,.006)+.18*G(.030,1.499,.014,.004),0,.7); f*=1-blush[...,None]*np.array([.03,.27,.25])
f*=1-(.10*G(0,1.4225,.010,.0022))[...,None]*np.array([.5,1,1])
f*=(1+np.clip(-nor[...,1:2],0,.85)*np.array([.34,.27,.24])*(1-blur((ear0*1.)[...,None],14))-np.clip(nor[...,1:2],0,.7)*np.array([.0,.04,.045]))
# lips
print('red in the lip box',np.percentile(red[lipbox],[5,50,95]) if lipbox.any() else None)
lr=np.clip((blur(red[...,None]*fr[...,None],1.2)[...,0]-37)/13,0,1)*sm(.0225,.0195,x)*lipbox; lr=blur(lr[...,None],3)[...,0]; lr=sm(.12,.88,lr)
Tl=mblur(T,(lr>.4)*1.,3)/np.array([176,68,74.]); lipc=np.array([197,92,92.])*np.clip(np.nan_to_num(Tl.mean(-1,keepdims=True),nan=1.),.72,1.3)**.6; lipc*=1+.10*G(0,1.4303,.009,.0022)[...,None]
f=f*(1-lr[...,None]*.92)+lipc*lr[...,None]*.92; print('lip texels',int((lr>.5).sum()))
# round the eyes: crease, a soft brown line at the lashes, the wet rim, the inner corner
def mix(c,a):
    global f; a=np.clip(a,0,1)[...,None]; f=f*(1-a)+np.array(c,float)*a
above=y_>np.interp(x,Y[z['up']][np.argsort(np.abs(Y[z['up']][:,0]))][:,0].__abs__(),Y[z['up']][np.argsort(np.abs(Y[z['up']][:,0]))][:,1])-.0004
mix((168,98,84),.25*np.exp(-(dc/.9)**2)*np.sin(np.pi*np.clip(tc,.05,.95)))
mix((176,104,90),.24*np.exp(-(du/4.5)**2)*above)
wng=np.where(tu<.5,1,sm(1.02,.55,tu))
di,ti=dcurve(Y[z['iu']]); mix((40,24,22),.95*np.exp(-(np.minimum(du,di)/(.55+.75*sm(.8,.0,tu)))**4)*sm(1.0,.9,tu))
mix((160,92,80),.38*np.exp(-(dl/2.2)**2)*sm(1,.8,tl)); mix((84,50,44),.42*np.exp(-(dl/.55)**2)*sm(.9,.35,tl))
mix((190,112,100),.5*G(.0166,1.4316,.0026,.0022))   # (the mouth's corners: a soft shade, or the skin beside the lower lip catches the lamp)
inside=m&(np.minimum(du,dl)<99)&False
# THE BROWS: the picture's own shape (the dark of it), broken into hairs, on their own layer
bz=fr&(y_>1.4965)&(y_<1.521)&(x>.006)&(x<.062); loc=mblur(T,(fr&~(bz&(lum<195)))*1.,20).mean(-1); loc=np.maximum(np.nan_to_num(loc),1); box=np.zeros((S,S)); box[900:1220,1640:1800]=1; ba_=np.clip((loc*.86-lum)/(loc*.45),0,1)*bz*box
rb=np.random.default_rng(4); nz=gaussian_filter(rb.random((S,S)),(.55,2.6)); nz=(nz-nz.mean())/nz.std()   # (the brow runs up and down the sheet)
ba_=gaussian_filter(ba_,.8); ba_=np.clip(ba_**.9*(.90+.07*nz*(1.6-ba_)),0,1)*sm(.0080,.0205,x+.0012*nz); ba_[ba_<.03]=0
ys,xs=np.nonzero(ba_>.03); print('brow box',xs.min(),xs.max(),ys.min(),ys.max())
rows=[]
for sub,px_ in (('looks_hi',2048),('looks',1024)):
    q=Image.fromarray((ba_*255).astype('u1')); q=q if px_==2048 else q.resize((px_,px_),Image.BOX); l,t_,r_,b_=q.point(lambda v:255 if v>6 else 0).getbbox(); l-=1;t_-=1;r_+=1;b_+=1
    o=Image.new('RGBA',(r_-l,b_-t_),(58,38,32,0)); o.putalpha(q.crop((l,t_,r_,b_))); o.save(L_+sub+'/eyebrow_ew_soft_brows.png'); rows.append([l,t_,r_-l,b_-t_])
print('eyebrow_ew_soft_brows hi',rows[0],'lo',rows[1])
# body below the neck line, everything else as the sheet
head=sm(1.335,1.385,y_)*m; ear=(sm(.0575,.0625,x)*(y_>1.445)*(y_<1.502)*(zz>.02)*(zz<.062)); f=f*(1-blur((ear*m*1.)[...,None],14)*np.array([0,.06,.06]))
out=body*(1-head[...,None])+f*head[...,None]
# unseen linings: mouth and teeth sheets as they are
u0=slice(0,int(.125*S)),slice(int(.61*S),int(.75*S)); out[u0]=hi[u0]
im=Image.fromarray(out.clip(0,255).astype('u1')); im.save(L_+'looks_hi/skin_ew_game_face.jpg',quality=93); im.resize((1024,1024),Image.LANCZOS).save(L_+'looks/skin_ew_game_face.jpg',quality=93)
np.savez('uvmap.npz',pos=pos.astype('f4'),m=m,tu=tu.astype('f4'),du=du.astype('f4')); im.crop((1280,600,2048,1520)).save('sk.jpg')
