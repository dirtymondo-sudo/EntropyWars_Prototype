from lib import *
from scipy.optimize import least_squares
import sys,json
P=shape(DEF); top=P[:,1].max()
hd=np.where(P0[:,1]>top-.29)[0]; mp=-np.ones(len(P0),int); mp[hd]=np.arange(len(hd))
Fh=F[(mp[F]>=0).all(1)]; Fh=mp[Fh]
B=(P0-.22*MT['jawOpen'])[hd]; Sh={k:v[hd] for k,v in S.items()}
ear=np.zeros(len(hd),bool)
for k in ('earSize+','earOut+','earLobe+','earPoint+','earSize-'): ear|=np.abs(Sh[k]).sum(1)>2e-4
E=np.vstack([Fh[:,[0,1]],Fh[:,[1,2]],Fh[:,[2,0]]]); E=np.unique(np.sort(E,1),axis=0); 
Ec=E[~ear[E].any(1)]
Z0=P0[hd][:,2].mean(); D=.881; YC=top-.127
def build(l):
    Q=B.copy()
    for k in FK:
        v=l.get(k,0)+REST.get(k,0)
        d=Sh.get(k+('+' if v>0 else '-'))
        if d is not None: Q+=abs(v)*d
    s=D/(D-(Q[:,2]-Z0)); o=np.empty((len(Q),2)); o[:,0]=Q[:,0]*s; o[:,1]=(Q[:,1]-YC)*s
    return Q,o
def wid(o,y,EE=Ec):
    a=o[EE[:,0]];b=o[EE[:,1]]; c=(a[:,1]-y)*(b[:,1]-y)<0; a=a[c];b=b[c]
    t=(y-a[:,1])/(b[:,1]-a[:,1]); x=a[:,0]+t*(b[:,0]-a[:,0]); return x.max()
def uvpt(u,v,side=1): # sheet px 1024 -> tri + bary
    p=np.array([u/1024,v/1024]); T=UV[F[(mp[F]>=0).all(1)]]
    a,b,c=T[:,0],T[:,1],T[:,2]; d=(b[:,1]-c[:,1])*(a[:,0]-c[:,0])+(c[:,0]-b[:,0])*(a[:,1]-c[:,1]); d=np.where(d==0,1e-12,d)
    w0=((b[:,1]-c[:,1])*(p[0]-c[:,0])+(c[:,0]-b[:,0])*(p[1]-c[:,1]))/d; w1=((c[:,1]-a[:,1])*(p[0]-c[:,0])+(a[:,0]-c[:,0])*(p[1]-c[:,1]))/d; w2=1-w0-w1
    i=np.argmax(np.minimum(np.minimum(w0,w1),w2)); return Fh[i],np.array([w0[i],w1[i],w2[i]])
Q0,o0=build(DEF)
ring=[i for i in range(8380,8470) if P[i,1]>top-.14 and P[i,1]<top-.09 and P[i,0]>.012]
rx=P[ring]
if __name__=='__main__' and 'info' in sys.argv:
    for i in ring: print(i,(P[i]*1000).round(1))
    for q in [(914,531),(948,531),(931,503),(931,560),(916,524),(846,470),(846,500),(846,520),(843,480)]:
        t,w=uvpt(*q); print(q,(w@Q0[t]*1000).round(1),w.round(2))
    for i in (343,317,7728,7710,7703,7678,1064,820,767,7794,362,454,14536,496,492): print(i,(P[i]*1000).round(1))
