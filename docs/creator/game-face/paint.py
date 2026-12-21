import numpy as np,sys
from PIL import Image,ImageFilter
R='/home/user/EntropyWars_Prototype/charactercreation/mpfb/'
z=np.load('/tmp/face/tex.npz'); cx,cy,cY,cZ,NZ,NY=[z[k] for k in('cx','cy','cY','cZ','NZ','NY')]
S=2048; ok=~np.isnan(cx); ax=np.abs(np.where(ok,cx,999)); y=np.where(ok,cy,999)
hi=Image.open(R+'looks_hi/skin_young_caucasian_female.jpg').convert('RGB'); src=np.asarray(hi).astype('f4')
lum=src.mean(2)
def blur(a,s):
    im=Image.fromarray(np.clip(a,0,255).astype('u1')); q=im.resize((512,512),Image.BILINEAR).filter(ImageFilter.GaussianBlur(s/4)); return np.asarray(q.resize((S,S),Image.BICUBIC)).astype('f4')
SKIN=np.array([231,160,143],'f4')
det=lum/(blur(lum,90)+1e-3)
body=SKIN*np.clip(1+(det-1)*.75,.35,1.12)[...,None]
# keep the colour of what is not skin tone (nails, chest, inside of the mouth)
rel=(src/(blur(src[...,0],90)[...,None]*0+np.stack([blur(src[...,i],90) for i in range(3)],-1)+1e-3)); rel=rel/rel.mean(2,keepdims=True)
body*=np.clip(rel,.6,1.5)
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
g=lambda x0,y0,sx,sy:np.exp(-(((ax-x0)/sx)**2+((y-y0)/sy)**2)/2)
rng=np.random.default_rng(3); n=Image.fromarray((rng.random((S,S))*255).astype('u1')).filter(ImageFilter.GaussianBlur(1.2)); n=(np.asarray(n).astype('f4')-127)/255
face=np.repeat(SKIN[None,None],S,0).repeat(S,1).copy(); face*=(1+n*.07)[...,None]
front=sm(-.2,.35,NZ)
def mix(col,a): 
    global face; a=np.clip(a,0,1)[...,None]*front[...,None]; face=face*(1-a)+np.array(col,'f4')*a
def polyd(P,x,yy):
    d=np.full(x.shape,1e9,'f4'); t_=np.zeros(x.shape,'f4'); P=np.array(P,float); L=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]
    for i in range(len(P)-1):
        a,b=P[i],P[i+1]; v=b-a; t=np.clip(((x-a[0])*v[0]+(yy-a[1])*v[1])/(v@v),0,1); q=np.hypot(x-a[0]-t*v[0],yy-a[1]-t*v[1]); m=q<d; d[m]=q[m]; t_[m]=((L[i]+t*(L[i+1]-L[i]))/L[-1])[m]
    return d,t_
# light + colour
mix((240,184,166),.4*g(0,170,70,50)); mix((246,202,184),.45*g(0,320,9,45)); mix((244,196,176),.35*g(0,508,24,14)); mix((246,200,182),.4*g(62,330,22,12))
mix((228,112,108),.36*g(92,350,42,30)); mix((230,118,108),.34*g(0,372,44,24)); mix((236,160,146),.22*g(0,515,30,16)); mix((236,150,138),.18*g(84,262,45,12))
mix((214,146,126),.2*g(44,322,16,12)); mix((214,146,126),.25*g(33,272,12,20)); mix((206,132,110),.35*g(0,474,30,5)); mix((206,130,110),.25*g(40,396,7,14)); mix((216,156,138),.28*g(0,415,9,10))
# eyes
UP=[(40,303),(46,297),(56,285.5),(70,278.8),(85,276.3),(98,276.4),(112,280.5),(121,285),(127,288.5)]; LO=[(43,303),(58,305),(75,307),(90,307),(106,303.5),(118,296),(128,289)]
CR=[(50,287),(62,275),(80,267),(98,267),(114,272),(128,281)]
d,t=polyd(CR,ax,y); mix((186,116,98),.55*np.exp(-(d/2.2)**2)*np.sin(np.pi*np.clip(t,.03,.97)))
d,t=polyd(UP,ax,y); mix((150,84,70),.55*np.exp(-(d/7)**2)*(y<300)); mix((70,42,38),.85*(1-sm(1.2+1.6*t,3.6+2.4*t,d))*sm(0,.25,t))
d2,t=polyd(LO,ax,y); mix((176,100,86),.55*np.exp(-(d2/4)**2)); mix((92,50,42),.35*np.exp(-(d2/1.6)**2)*sm(.45,.95,t))
# lips (hx, y)
hx=ax
top=np.interp(hx,[0,6,13,24,38,48,54],[431.5,430,428.4,431.5,437.5,441.5,443.3]); seam=np.interp(hx,[0,12,27,42,54],[447,445.6,444.6,444,443.3]); bot=np.interp(hx,[0,14,28,40,48,54],[466.8,465.4,460.4,453.5,448,443.5])
W=(1-sm(50,56,hx)); inl=sm(-3.5,3.5,y-top)*sm(-4.5,3.5,bot-y)*W
f=np.clip((y-seam)/(bot-seam+.01),0,1); lipc=np.where((y<seam)[...,None],np.array([206,96,94],'f4')+np.clip((seam-y)/16,0,1)[...,None]*np.array([2,10,10],'f4'),np.array([178,64,68],'f4')+(np.clip(f*1.5,0,1)[...,None]*np.array([30,48,44],'f4')))
a=(inl*.92*front)[...,None]; face=face*(1-a)+lipc*a
mix((140,56,56),.7*np.exp(-((y-seam)/1.6)**2)*(1-sm(48,55,hx))); mix((190,112,98),.25*g(56,442,3.5,2.5))
# the inside of the mouth, by the lip sheet itself: UV region of the lips behind the seam is dark red
# nostrils
nd=((ax-17)/8.5)**2+((y-393)/5.0)**2; mix((176,100,88),.4*(1-sm(.2,1.4,nd))); d,t=polyd([(28,398),(37,392),(39,382),(35,372)],ax,y); mix((206,136,120),.45*np.exp(-(d/2.6)**2))
# ears keep their drawn folds
head=sm(1.335,1.385,np.where(ok,cY,0))
ear=np.clip(sm(150,166,ax)*sm(270,292,y)*(1-sm(400,418,y)),0,1)*ok
hd=face*(1-ear[...,None])+(SKIN*np.clip(1+(det-1)*.75,.45,1.1)[...,None]*np.array([1.0,.95,.94],'f4'))*ear[...,None]
# the light the stage does not give: skin that faces down is painted lighter, skin that faces up a little deeper (flat, soft, like the picture)
ny=(blur(127+120*np.where(ok,NY,0),10)-127)/120/np.maximum(blur(np.where(ok,255,0),10)/255,.15)
hd=hd*(1+np.clip(-ny,0,.8)[...,None]*np.array([.52,.39,.34],'f4')-np.clip(ny,0,.6)[...,None]*np.array([.02,.08,.09],'f4'))
hd=hd*(1+((.55*g(46,270,20,11)+.6*g(33,287,9,13))*np.where(ok,1,0))[...,None]*np.array([.12,.16,.14],'f4'))
out=body*(1-head[...,None])+np.where(ok[...,None],hd,body)*head[...,None]
# inside of the mouth + teeth sheets: as they are
u0=slice(int(.0*S),int(.125*S)),slice(int(.61*S),int(.75*S)); out[u0]=src[u0]
# grow the head's island by nothing: the triangle margin already pads it
im=Image.fromarray(np.clip(out,0,255).astype('u1'))
im.save(R+'looks_hi/skin_ew_game_face.jpg',quality=92); im.resize((1024,1024),Image.LANCZOS).save(R+'looks/skin_ew_game_face.jpg',quality=92)
# THE LAYERS: brows + lashes drawn in face units, laid on the sheet as looks PNGs (1024 + 2048)
from PIL import ImageDraw
K=8
def layer(fn,name,kind,rgb,blurp):
    W_,H_=200*K,360*K; c_=Image.new('L',(W_,H_),0); fn(ImageDraw.Draw(c_)); c_=c_.filter(ImageFilter.GaussianBlur(blurp*K)); A=np.asarray(c_).astype('f4')
    u=np.clip(ax*K,0,W_-1).astype(int); v=np.clip(y*K,0,H_-1).astype(int); a=np.where(ok&(ax<198)&(y<358),A[v,u],0)*front; a[:900]=0;a[1220:]=0;a[:,:1640]=0;a[:,1800:]=0
    rows=[]
    for sub,px,div in (('looks_hi',2048,1),('looks',1024,2)):
        q=Image.fromarray(np.clip(a,0,255).astype('u1')); q=q.resize((px,px),Image.BOX) if div>1 else q
        l,t_,r_,b_=q.point(lambda v:255 if v>3 else 0).getbbox(); l-=1;t_-=1;r_+=1;b_+=1
        o=Image.new('RGBA',(r_-l,b_-t_),rgb+(0,)); o.putalpha(q.crop((l,t_,r_,b_))); o.save(R+sub+'/'+kind+name+'.png'); rows.append([l,t_,r_-l,b_-t_])
    print(kind+name,'hi',rows[0],'lo',rows[1])
def brow(d):
    X=np.linspace(38,149,240); up=np.interp(X,[38,60,90,115,135,149],[243,235.5,230.5,231.5,238.5,249]); lo=np.interp(X,[38,60,90,115,135,149],[251.5,247.5,243,241.5,245,250.5])
    r=np.random.default_rng(5)
    for x,u,l in zip(X,up,lo):
        k=np.clip((x-37)/30,0,1); d.line([(x*K,u*K),(x*K,l*K)],fill=int(40+215*k),width=5)
    for i in range(420):
        x=r.uniform(38,142); u=np.interp(x,X,up);l=np.interp(x,X,lo); yy=r.uniform(u+1,l); L=r.uniform(6,12); s=.75-.62*np.clip((x-38)/70,0,1)
        d.line([(x*K,yy*K),((x+L*.8)*K,(max(yy-L*s,np.interp(x+L*.8,X,up)-.6))*K)],fill=int(r.uniform(150,255)*min(1,.45+(x-38)/45)),width=int(K*.8))
def lash(d):
    P=np.array(UP,float); seg=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; seg/=seg[-1]
    pt=lambda t:(np.interp(t,seg,P[:,0]),np.interp(t,seg,P[:,1]))
    for t in np.linspace(.03,1,160):
        x,yy=pt(t); w=1.2+2.7*t; d.ellipse([(x-w)*K,(yy-w*1.5)*K,(x+w)*K,(yy+w*.5)*K],fill=int(255*min(1,.35+t)))
    # the wing + the lashes
    r=np.random.default_rng(8)
    def spike(x0,y0,dx,dy,bend,w):
        n=16
        for i in range(n):
            f=i/n; x=x0+dx*f; yy=y0+dy*f-bend*np.sin(np.pi*f/2)*0+bend*f*(1-f); q=w*(1-f)**.8; d.ellipse([(x-q)*K,(yy-q)*K,(x+q)*K,(yy+q)*K],fill=255)
    for t in np.linspace(.45,1,10):
        x,yy=pt(t); L=(3.5+8*t**2)*r.uniform(.8,1.15); a=np.radians(78-62*t+r.uniform(-5,5)); spike(x,yy-1,L*np.cos(a),-L*np.sin(a),4*t,.75+.65*t)
    spike(122,286.5,20,-6,4,2.6)
    Q_=np.array(LO,float)
layer(brow,'ew_soft_brows','eyebrow_',(58,38,32),.55); layer(lash,'ew_soft_lashes','eyelash_',(34,20,18),.35)
im.crop((1280,600,2048,1520)).save('/tmp/face/skp.jpg')
