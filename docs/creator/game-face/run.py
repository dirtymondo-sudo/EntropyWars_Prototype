from fit import *
L=[ # vertex or uv, half-x, y(ref px), weight
 (8421,44,303,3),(8405,124,291,3),(8398,85,274.6,3),(8411,86,306,3),(8402,112,281,2),(8417,58,287,2),(8409,110,302,1.5),
 (7710,34,385,3),(343,0,401,2.5),((914,522.5),13,428.6,2.5),((948,529),0,466.6,2.5),((931,503.5),53.5,443,3),
 ((846,508),29,250,1.5),((846,488),75,241,1.5),((846,470),125,250,1.5),(1064,0,533,3)]
W=[(410,135),(420,132),(430,129),(447,121),(460,112),(475,98.5),(60,90),(100,136),(140,158),(180,170),(220,174),(240,174)]
idx=[]
for a,*_ in L:
    if isinstance(a,tuple): idx.append(uvpt(*a))
    else: idx.append((np.array([mp[a]]),np.array([1.])))
Et=E
def pred(o,s,c):
    pts=np.array([w@o[t] for t,w in idx]); return pts
fixed={'headSize':0,'underbite':0,'chinCleft':-.1,'earPoint':0,'faceAge':-.6}
free=[k for k in FK if k not in fixed]
prior=dict(DEF)
LAM=float(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1]!='info' else 1.0
CAP=float(sys.argv[2]) if len(sys.argv)>2 else .9
def look(x): return {**fixed,**dict(zip(free,x))}
YB=top-YC;SC=float(sys.argv[4])
def res(v,full=False):
    s=v[-2]*1e-3;c=v[-1]*1e-3; Q,o=build(look(v[:-2])); r=[]
    pts=pred(o,s,c)
    for (a,hx,y,w),p in zip(L,pts): r+=[w*(p[0]-s*hx)*1e3*(hx>0),w*(p[1]-(c-s*y))*1e3]
    for y,h in W:
        try: x=wid(o,c-s*y)
        except ValueError: x=0
        r.append((1.3 if y>300 else .8)*(x-s*h)*1e3)
    r.append(1.5*(o[:,1].max()-(c-s*37))*1e3)
    if full: return r,pts,o,s,c
    r+=list(LAM*(v[:-2]-np.array([prior.get(k,0) for k in free])))
    return np.array(r)
x0=np.array([np.clip(prior.get(k,0),-CAP+.01,CAP-.01) for k in free]+[SC,(YB+SC*1e-3*37)*1e3])
lo=np.array([-CAP]*len(free)+[SC-.004,-1e3]);hi=np.array([CAP]*len(free)+[SC+.004,1e3])
if __name__=='__main__':
    f=least_squares(res,x0,bounds=(lo,hi),diff_step=1e-2,max_nfev=40)
    l={k:round(float(v),2) for k,v in look(f.x[:-2]).items()}
    r,pts,o,s,c=res(f.x,True)
    print('scale',f.x[-2:],'cost0',(res(x0)**2).sum(),'cost',(f.fun**2).sum()); 
    for (a,hx,y,w),p in zip(L,pts): print(a,'want',hx,y,'got',(p[0]/s).round(1),((c-p[1])/s).round(1))
    for (y,h) in W: print('w',y,h,round(wid(o,c-s*y)/s,1))
    print('top',round((c-o[:,1].max())/s,1)); print(json.dumps(l)); json.dump(l,open(sys.argv[3] if len(sys.argv)>3 else 'f.json','w'))
