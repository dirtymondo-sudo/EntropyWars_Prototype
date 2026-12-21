import numpy as np,ctypes
L=ctypes.CDLL('./r.so')
def rast(P,F,w,h):
    P=np.ascontiguousarray(P,'f8');F=np.ascontiguousarray(F,'i4');id=np.full(w*h,-1,'i4');ba=np.zeros((w*h,3),'f4');z=np.full(w*h,-1e9)
    p=lambda a:a.ctypes.data_as(ctypes.c_void_p)
    L.rast(p(P),p(F),len(F),w,h,p(id),p(ba),p(z)); return id.reshape(h,w),ba.reshape(h,w,3),z.reshape(h,w)
def attr(id,ba,F,A):
    m=id>=0;o=np.zeros(id.shape+(A.shape[1],));o[m]=(A[F[id[m]]]*ba[m][...,None]).sum(1);return o,m
def clay(V,N,F,cx,cy,S,w,h,yaw=0,C=None,L=(.35,.45,.82)):
    c,s=np.cos(yaw),np.sin(yaw);R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);q=V@R.T;n=N@R.T
    id,ba,z=rast(np.c_[(q[:,0]-cx)*S+w/2,h/2-(q[:,1]-cy)*S,q[:,2]],F,w,h)
    nn,m=attr(id,ba,F,n);nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9;l=np.array(L);l=l/np.linalg.norm(l)
    v=np.clip(nn@l,0,1)*.8+.15;im=np.full((h,w,3),30.)
    if C is None: im[m]=(v[...,None]*225)[m].repeat(3,-1)
    else: im[m]=attr(id,ba,F,C)[0][m]
    return im.clip(0,255).astype('u1'),z
