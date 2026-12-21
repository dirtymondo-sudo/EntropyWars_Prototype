from cmp import *
from PIL import Image,ImageDraw
def t2(X,cx,cy,S_,yaw=0,w=230,h=170):
    c=np.full((nn_,3),1.);N=vn(X,Tw); a=clay(X,N,Tw,cx,cy,S_,w,h,yaw=yaw)[0].astype(float)
    if isE.any():
        C=np.full((nn_,3),1.); C[isE]=[.6,.75,1.15]; m=clay(X,N,Tw,cx,cy,S_,w,h,yaw=yaw,C=C*100)[0]; a=np.where(a>30,a*m/100.,a)
    return a.clip(0,255).astype('u1')
P={'e':(0,1.492,2100,0),'s':(.03,1.455,1000,-.9),'f':(0,1.45,800,0)}
import sys
N_=int(sys.argv[1]); sel=sys.argv[2].split(','); mode=sys.argv[3]; cols=[]
for k in sel:
    r=[]
    for v in (-1,1):
        o=off(k,v); oj=np.einsum('nij,nj->ni',M,o)
        for X in (X0+o,YG+carry(k,o)): r.append(t2(X,P[mode][0],P[mode][1],P[mode][2],P[mode][3]))
    cols.append(np.vstack(r))
im=Image.fromarray(np.vstack([np.hstack(cols[i:i+8]+[np.zeros_like(cols[0])]*(8-len(cols[i:i+8]))) for i in range(0,len(cols),8)])); d=ImageDraw.Draw(im)
for i,k in enumerate(sel): d.text((i%8*230+4,3+i//8*680),k,fill=(255,255,0))
im.save('/tmp/face/s.jpg',quality=92)
