from cmp import *
from PIL import Image,ImageFilter
import sys,subprocess,io
A=float(sys.argv[1]) if len(sys.argv)>1 else .3
N=vn(YG,Tw); c=np.array([-.0160,1.4346]); wv=np.zeros(nn_)
for s in (-1,1):
    X=YG.copy(); X[:,0]*=-s if s==1 else 1
    d=np.hypot((X[:,0]-c[0])/1.75,X[:,1]-c[1]); w=np.clip(1.25-1.25*(d/.0019)**2,0,1); w[(X[:,2]<.108)|(X[:,1]>1.4362)]=0; wv=np.maximum(wv,w)
print('verts',(wv>0).sum())
vw=wv[iv]; uv=UV[hd]; G_=R.rstrip('/')
Fh_=Fh
for px,p in ((1024,'charactercreation/mpfb/looks/skin_ew_game_face.jpg'),(2048,'charactercreation/mpfb/looks_hi/skin_ew_game_face.jpg')):
    im=Image.open(io.BytesIO(subprocess.check_output(['git','-C',R,'show','999c7d6:'+p]))).convert('RGB'); a=np.asarray(im).astype(float); assert im.size[0]==px
    id_,ba,z=rast(np.c_[uv[:,0]*px,uv[:,1]*px,np.zeros(len(uv))],Fh_,px,px)
    m,_=attr(id_,ba,Fh_,vw[:,None]); m=np.asarray(Image.fromarray((m[...,0]*255).clip(0,255).astype('u1')).filter(ImageFilter.GaussianBlur(px/1024*.8))).astype(float)/255
    print(px,(m>.05).sum()); f=1-m[...,None]*A*np.array([.55,.95,.95]); a*=f
    Image.fromarray(a.clip(0,255).astype('u1')).save(R+p,quality=95,subsampling=0)
