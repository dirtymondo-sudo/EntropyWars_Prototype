import sys
from jac import *
import scipy.sparse as sp
M=np.load('J.npy'); nn_=len(ub)
YG=X0+G[ub]*HS
def lap():
    r=np.r_[Tw[:,0],Tw[:,1],Tw[:,2],Tw[:,1],Tw[:,2],Tw[:,0]];c=np.r_[Tw[:,1],Tw[:,2],Tw[:,0],Tw[:,0],Tw[:,1],Tw[:,2]]
    d=np.linalg.norm(YG[r]-YG[c],axis=1); W=sp.csr_matrix((np.exp(-(d/.004)**2)+1e-3,(r,c)),(nn_,nn_)); W=sp.diags(1/np.maximum(np.asarray(W.sum(1)).ravel(),1e-9))@W; return W
W=lap()
def sm(D,n,a=.6):
    keep=isE
    for _ in range(n):
        E=D+a*(W@D-D); E[keep]=D[keep]; D=E
    return D
_t=cKDTree(X0[~isE]); _ni=np.where(~isE)[0]; RIM=[]
for sgn in (-1,1):
    e=np.where(isE&(X0[:,0]*sgn>0))[0]; d,_=cKDTree(X0[e]).query(X0[_ni]); RIM.append((e,_ni[d<.0035])); print('rim',len(e),len(RIM[-1][1]))
ND=dict(eyelid=1,epicanthus=2,eyeBags=1,chinCleft=2,cupidsBow=2,nostrils=3,upperLip=2,lowerLip=2,eyeSize=3,eyeOpen=2,eyeTilt=3,eyeSpacing=5,eyeHeight=5,eyeDepth=4)
def carry(k,o,n=None):
    oj=np.einsum('nij,nj->ni',M,o); r=sm(oj,ND.get(k,8) if n is None else n)
    for e,l in RIM: r[e]=oj[e]+r[l].mean(0)-M[e].mean(0)@o[l].mean(0)
    return r
def off(k,v):
    g=0
    return S[k+('+' if v>0 else '-')][hd][rep]*abs(v)
def tile(X,yaw):
    c=np.full((nn_,3),1.)
    return clay(X,vn(X,Tw),Tw,0 if not yaw else .03,1.455,1150,230,300,yaw=yaw)[0]
if __name__=='__main__':
    sel=sys.argv[1].split(','); rows=[]
    for s in sel:
        k,v=s[:-1],1 if s[-1]=='+' else -1; yaw=-.75 if len(sys.argv)>2 and k in sys.argv[2] else 0
        o=off(k,v); r=[X0+o,YG+o,YG+np.einsum('nij,nj->ni',M,o)]; oj=np.einsum('nij,nj->ni',M,o); r+=[YG+sm(oj,4),YG+carry(k,o)]
        rows.append(np.vstack([tile(x,yaw) for x in r]))
    from PIL import Image,ImageDraw
    im=Image.fromarray(np.hstack(rows)); d=ImageDraw.Draw(im)
    for i,s in enumerate(sel): d.text((i*230+4,3),s,fill=(255,255,0))
    im.save('/tmp/face/s.jpg',quality=92)
