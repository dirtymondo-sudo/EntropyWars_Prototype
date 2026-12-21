import sys;sys.path.insert(0,'/tmp/face')
from src import *
from scipy.spatial import cKDTree
J=json.load(open(R+'charactercreation/mpfb/custom_shapes/gameFace.json')); G=np.zeros((max(BI.max(),max(J['idx']))+1,3)); G[J['idx']]=np.array(J['off']).reshape(-1,3)
X0=(shape({}))[hd][rep]; Yg=X0+G[ub]*HS
def fit(sig=.0075,lam=.12):
    N=vn(X0,Tw); t=cKDTree(X0); out=np.zeros((len(ub),3,3)); used=np.zeros(len(ub),bool); used[np.unique(Tw)]=True
    for i in range(len(ub)):
        nb=np.array(t.query_ball_point(X0[i],sig*2.4)); nb=nb[(N[nb]@N[i])>-.2]
        if isE[i]: nb=nb[isE[nb]]
        if len(nb)<8: nb=t.query(X0[i],16)[1]
        dx=X0[nb]-X0[i]; w=np.exp(-(dx**2).sum(1)/(2*sig*sig)); mx=(w[:,None]*X0[nb]).sum(0)/w.sum(); my=(w[:,None]*Yg[nb]).sum(0)/w.sum()
        a=X0[nb]-mx; b=Yg[nb]-my; A=(w[:,None]*a).T@a; B=(w[:,None]*b).T@a; s=np.sqrt(np.trace((w[:,None]*b).T@b)/np.trace(A)); l=lam*np.trace(A)
        out[i]=(B+l*s*np.eye(3))@np.linalg.inv(A+l*np.eye(3))
    return out
if __name__=='__main__':
    M=fit(); np.save('J.npy',M); sv=np.linalg.svd(M,compute_uv=False); print('sv pct',np.percentile(sv,[1,25,50,75,99],axis=0).round(2))
    for nm,p in (('nose tip',(0,1.455,.147)),('lip',(0,1.433,.13)),('brow',(.03,1.505,.11)),('eye',(.03,1.49,.11)),('chin',(0,1.405,.11))):
        i=np.argmin(((X0-p)**2).sum(1)); print(nm,X0[i].round(3),M[i].round(2).tolist())
