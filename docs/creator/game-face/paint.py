import numpy as np,sys
from PIL import Image,ImageFilter
R='/home/user/EntropyWars_Prototype/charactercreation/mpfb/'
z=np.load('tex.npz'); cx,cy,cY,cZ,NZ=[z[k] for k in('cx','cy','cY','cZ','NZ')]
S=2048; ok=~np.isnan(cx); ax=np.abs(np.where(ok,cx,999)); y=np.where(ok,cy,999)
hi=Image.open(R+'looks_hi/skin_young_caucasian_female.jpg').convert('RGB'); src=np.asarray(hi).astype('f4')
lum=src.mean(2)
def blur(a,s):
    im=Image.fromarray(np.clip(a,0,255).astype('u1')); q=im.resize((512,512),Image.BILINEAR).filter(ImageFilter.GaussianBlur(s/4)); return np.asarray(q.resize((S,S),Image.BICUBIC)).astype('f4')
SKIN=np.array([230,163,143],'f4')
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
mix((244,198,178),.55*g(0,170,70,50)); mix((246,202,184),.45*g(0,320,9,45)); mix((244,196,176),.35*g(0,508,24,14)); mix((246,200,182),.4*g(62,330,22,12))
mix((230,122,116),.5*g(98,362,38,26)); mix((234,122,108),.5*g(0,376,27,22)); mix((236,160,146),.22*g(0,515,30,16)); mix((236,150,138),.18*g(84,262,45,12))
mix((206,132,110),.30*g(44,322,16,12)); mix((198,128,106),.30*g(33,272,12,20)); mix((206,132,110),.35*g(0,474,30,5)); mix((206,130,110),.25*g(40,396,7,14)); mix((216,156,138),.28*g(0,415,9,10))
# eyes
UP=[(41,304),(47,299),(58,286),(70,280.2),(85,276.8),(97,277.2),(111,282),(119,286),(122,289)]; LO=[(44,304),(58,305),(75,306.5),(90,306.5),(106,303),(118,296),(126,289)]
CR=[(50,287),(62,275),(80,267),(98,267),(114,272),(128,281)]
d,t=polyd(CR,ax,y); mix((186,116,98),.55*np.exp(-(d/2.2)**2)*np.sin(np.pi*np.clip(t,.03,.97)))
d,t=polyd(UP,ax,y); mix((150,84,70),.55*np.exp(-(d/7)**2)*(y<300)); mix((44,24,20),.96*(1-sm(3.0+3*t,5.6+3.6*t,d))*sm(0,.12,t))
d2,t=polyd(LO,ax,y); mix((176,100,86),.55*np.exp(-(d2/4)**2)); mix((92,50,42),.5*np.exp(-(d2/1.8)**2)*sm(.35,.95,t))
# lips (hx, y)
hx=ax
top=np.interp(hx,[0,6,13,24,38,48,54],[431.5,430,428.4,431.5,437.5,441.5,443.3]); seam=np.interp(hx,[0,12,27,42,54],[447,445.6,444.6,444,443.3]); bot=np.interp(hx,[0,14,28,40,48,54],[466.8,465.4,460.4,453.5,448,443.5])
W=(1-sm(50,56,hx)); inl=sm(-1.8,1.8,y-top)*sm(-2,2,bot-y)*W
f=np.clip((y-seam)/(bot-seam+.01),0,1); lipc=np.where((y<seam)[...,None],np.array([196,80,80],'f4')+np.clip((seam-y)/16,0,1)[...,None]*np.array([14,18,16],'f4'),np.array([188,62,66],'f4')+(np.sin(np.pi*np.clip(f,0,1))[...,None]*np.array([26,38,36],'f4')))
a=(inl*.92*front)[...,None]; face=face*(1-a)+lipc*a
mix((120,44,46),.8*np.exp(-((y-seam)/1.5)**2)*(1-sm(48,55,hx))); mix((190,112,98),.35*g(56,443,3.5,2.5))
# the inside of the mouth, by the lip sheet itself: UV region of the lips behind the seam is dark red
# nostrils
nd=((ax-17)/8.5)**2+((y-393)/5.0)**2; mix((150,84,72),.5*(1-sm(.35,1.3,nd))); d,t=polyd([(28,398),(37,392),(39,382),(35,372)],ax,y); mix((206,136,120),.45*np.exp(-(d/2.6)**2))
# ears keep their drawn folds
head=sm(1.335,1.385,np.where(ok,cY,0))
ear=np.clip(sm(150,166,ax)*sm(270,292,y)*(1-sm(400,418,y)),0,1)*ok
hd=face*(1-ear[...,None])+body*np.array([1.0,.94,.92],'f4')*ear[...,None]
out=body*(1-head[...,None])+np.where(ok[...,None],hd,body)*head[...,None]
# inside of the mouth + teeth sheets: as they are
u0=slice(int(.0*S),int(.125*S)),slice(int(.61*S),int(.75*S)); out[u0]=src[u0]
# grow the head's island by nothing: the triangle margin already pads it
im=Image.fromarray(np.clip(out,0,255).astype('u1'))
im.save(R+'looks_hi/skin_ew_game_face.jpg',quality=92); im.resize((1024,1024),Image.LANCZOS).save(R+'looks/skin_ew_game_face.jpg',quality=92)
im.crop((1280,600,2048,1520)).save('skp.jpg')
