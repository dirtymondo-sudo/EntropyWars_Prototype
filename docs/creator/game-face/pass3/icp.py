from wrap import *
n=len(ub)
# seen from outside?
seen=np.zeros(n,bool); N0=vn(Xw,Tw)
for yaw in np.linspace(-np.pi,np.pi,9)[:-1]:
    for pit in (-.5,0,.45):
        c,s_=np.cos(yaw),np.sin(yaw);R=np.array([[c,0,s_],[0,1,0],[-s_,0,c]]);cp,sq=np.cos(pit),np.sin(pit);R=np.array([[1,0,0],[0,cp,-sq],[0,sq,cp]])@R
        q=(Xw-[0,1.48,.05])@R.T; S=2600; id,ba,z=rast(np.c_[q[:,0]*S+500,500-q[:,1]*S,q[:,2]],Tw,1000,1000)
        px,py=(q[:,0]*S+500).astype(int),(500-q[:,1]*S).astype(int); ok=(px>1)&(py>1)&(px<998)&(py<998)
        zz=np.full(n,-9.); zz[ok]=np.min([z[py[ok]+a,px[ok]+b] for a in(-1,0,1) for b in (-1,0,1)],axis=0); seen|=ok&(q[:,2]>zz-.0008)&((N0@R.T)[:,2]>.05)
seen&=~isE
main=np.zeros(n,bool); main[iv[np.array(max(comp.values(),key=len))]]=True; 
act=np.where(~isE)[0]
# weights
w=seen.astype(float)*main
bl=np.array([W(i) for i in Iu+Il+Fu+Fl]); 
ce=BC*[1,1,1]
rr=lambda X:np.minimum(np.linalg.norm(X-BC,axis=1),np.linalg.norm(X-BC*[-1,1,1],axis=1))
earS=(np.abs(Xw[:,0])>.057)&(Xw[:,1]>1.444)&(Xw[:,1]<1.493)&(Xw[:,2]>.024)&(Xw[:,2]<.060); w[earS]*=CF.get("earw",.15); w[upper]=0
w*=np.clip((Xw[:,1]-1.345)/.045,0,1)
# the target without its lashes: the points of the lid under them, and points inside the eye opening
px=(np.abs(TV[:,0])*-1+.24)*2400+400; py=300-(TV[:,1]-.19)*2400
up=np.interp(px,UP[:,0],UP[:,1]); lo=np.interp(px,LO[:,0],LO[:,1]); fr=TV[:,2]>.25
bad=fr&(px>110)&(px<700)&(((py>up-(75*np.clip((620-px)/80,0,1)+14))&(py<lo+16)))
bad|=fr&(px>100)&(px<215)&(py>225)&(py<330)
# mouth inside / nostril holes stay
P_=TVg[~bad];Nn=TN[~bad]/np.linalg.norm(TN[~bad],axis=1,keepdims=True); 
sel=(P_[:,1]>1.33); P_,Nn=P_[sel],Nn[sel]; sk=np.arange(len(P_)); tr=cKDTree(P_)
E_=np.unique(np.sort(np.vstack([Tw[:,[0,1]],Tw[:,[1,2]],Tw[:,[0,2]]]),1),axis=0)
el=np.linalg.norm(Xw[E_[:,0]]-Xw[E_[:,1]],axis=1); ew_=1/np.maximum(el,.0008); ew_/=ew_.mean()
A=sp.coo_matrix((np.r_[ew_,ew_],(np.r_[E_[:,0],E_[:,1]],np.r_[E_[:,1],E_[:,0]])),shape=(n,n)).tocsr(); dg=np.asarray(A.sum(1)).ravel(); L=sp.eye(n)-sp.diags(1/np.maximum(dg,1e-9))@A
# join the free parts (mouth bag, teeth) by the init only
LL=(L.T@L); 
mir=cKDTree(Xw).query(Xw*[-1,1,1])[1]
lw=np.zeros(n); lt=X.copy(); 
for i,t,wt_ in zip(src,dst,wt): lw[i]=wt_; lt[i]=t
def solve(X,X0,lam,lmw,dw,maxd,ndot):
    N=vn(X,Tw); D,J=tr.query(X,k=12,workers=4)
    cos=(Nn[J]*N[:,None]).sum(-1); score=D+np.where(cos<ndot,1,0); b=score.argmin(1); r=np.arange(n); j=J[r,b]; ok=(score[r,b]<maxd)
    c_=P_[j]; nn=Nn[j]; ww=w*ok*dw
    # point to plane + a little point to point
    a=.12; M=(ww[:,None,None]*((1-a)*nn[:,:,None]*nn[:,None,:]+a*np.eye(3))); rhs=(M@(c_-X0)[:,:,None])[:,:,0]
    M=M+(lmw*lw)[:,None,None]*np.eye(3); rhs+=(lmw*lw)[:,None]*(lt-X0); fx=(~main|isE)*1.+ (Xw[:,1]<1.335)*5; M=M+fx[:,None,None]*np.eye(3)*1.
    rows=np.repeat(np.arange(n*3).reshape(n,3),3,axis=1).ravel(); cols=np.tile(np.arange(n*3).reshape(n,3),(1,3)).ravel()
    K=sp.csc_matrix((M.ravel(),(rows,cols)),shape=(3*n,3*n))+sp.kron(lam*LL,sp.eye(3),format='csc')+1e-7*sp.eye(3*n,format='csc')
    d=splu(K.tocsc()).solve(rhs.ravel()).reshape(n,3); Y=X0+d; Y=(Y+Y[mir]*[-1,1,1])/2
    q=(np.abs(((c_-Y)*nn).sum(1))*ok)[w>.5]; print('lam',lam,'fit mm mean',(q.mean()*1e3).round(3),'p95',(np.percentile(q,95)*1e3).round(2),'matched',ok[w>.5].mean().round(3)); return Y
if __name__=='__main__':
    print('seen',seen.sum(),'of',n,'bad',bad.sum()); Y=X.copy(); 
    for lam,lm,md in [(60,8,.03),(30,8,.025),(12,6,.02),(6,6,.015),(3,5,.012),(1.5,5,.010),(.8,4,.008),(.5,4,.006),(.35,4,.005),(.3,4,.005)]:
        Y=solve(Y,Y if lam<40 else X,lam,lm,1.,md,.55)
    np.savez('fit.npz',Y=Y,w=w,BC=BC,BR=BR); show(np.where(isE[:,None],np.array([0,1.48,.05]),Y),'f.jpg')
