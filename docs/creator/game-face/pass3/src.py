import sys;sys.path.insert(0,'..')
from ras import *;from PIL import Image
from sculpt import *
bh=BI[hd]; ub,iv=np.unique(bh,return_inverse=True); rep=np.zeros(len(ub),int); rep[iv]=np.arange(len(hd))
def vn(X,T):
    fn=np.cross(X[T[:,1]]-X[T[:,0]],X[T[:,2]]-X[T[:,0]]);n=np.zeros_like(X)
    for i in range(3): np.add.at(n,T[:,i],fn)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
Tw=iv[Fh]; Tw=Tw[(Tw[:,0]!=Tw[:,1])&(Tw[:,1]!=Tw[:,2])&(Tw[:,0]!=Tw[:,2])]
Xq=Q[rep]
Xw=(Q+.22*MT['jawOpen'][hd])[rep]   # the lips parted, as modelled
eyes=[np.array(sorted(v)) for v in comp.values() if len(v)==80]
allEye=np.concatenate(eyes); isE=np.zeros(len(ub),bool); isE[iv[allEye]]=True
cw=defaultdict(list)
if __name__=='__main__':
    for v in sorted(comp.values(),key=len)[::-1][:12]: print(len(v),(Q[v].min(0)*1e3).round(),(Q[v].max(0)*1e3).round())
    N=vn(Xw,Tw); C=np.full((len(ub),3),215.); C[isE]=[90,140,255]
    print('bounds',Xw.min(0),Xw.max(0)); e=Q[eyes[0]].mean(0); print('eye',[Q[v].mean(0) for v in eyes])
    W=Image.new('RGB',(1600,1200)); ex=-abs(e[0])
    W.paste(Image.fromarray(clay(Xw,N,Tw,ex,e[1],16000,800,600)[0]),(0,0));W.paste(Image.fromarray(clay(Xw,N,Tw,ex,e[1],16000,800,600,C=C)[0]),(800,0))
    W.paste(Image.fromarray(clay(Xw,N,Tw,0,1.42,9000,800,600)[0]),(0,600)); W.paste(Image.fromarray(clay(Xw,N,Tw,0,1.47,2300,800,600,yaw=-1.5708)[0]),(800,600)); W.save('t2.jpg')
