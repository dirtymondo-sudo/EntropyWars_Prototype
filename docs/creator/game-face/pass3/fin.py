from icp import *
z=np.load('fit.npz');Y=z['Y'].copy()
# free parts of the mouth ride the lips, a little further in
lipm=(np.abs(Xw[:,0])<.026)&(np.abs(Xw[:,1]-1.4325)<.012)&(Xw[:,2]>.118)&seen; mv=(Y-Xw)[lipm].mean(0); mv[0]=0; mv[2]-=CF.get('teeth',.003)
free=~main&~isE; Y[free]=Xw[free]*[.93,1,1]+mv; print('mouth parts moved mm',(mv*1e3).round(1))
# the ears keep their own modelled shape: turned, scaled and set where the picture's ears stand
ei=[(i,t_) for i,t_ in zip(src,dst) if abs(Xw[i,0])>.057 and 1.44<Xw[i,1]<1.495 and Xw[i,2]<.06]
for sg in (1,-1):
    A0=np.array([Xw[i] for i,_ in ei if Xw[i,0]*sg>0]);B0=np.array([t_ for i,t_ in ei if Xw[i,0]*sg>0]); ca,cb_=A0.mean(0),B0.mean(0); U,Sg,Vt=np.linalg.svd((B0-cb_).T@(A0-ca)); Dg=np.diag([1,1,np.sign(np.linalg.det(U@Vt))]); Ro=U@Dg@Vt; sc=(Sg*np.diag(Dg)).sum()/((A0-ca)**2).sum()
    q=(Xw-ca)@Ro.T*sc+cb_; sst=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
    we=main*(Xw[:,0]*sg>0)*sst(.0575,.0640,np.abs(Xw[:,0]))*sst(1.435,1.4445,Xw[:,1])*sst(1.505,1.496,Xw[:,1])*sst(.020,.026,Xw[:,2])*sst(.063,.057,Xw[:,2]); Y=Y*(1-we[:,None])+q*we[:,None]
    print('ear scale',round(sc,3),'resid mm',(np.linalg.norm((A0-ca)@Ro.T*sc+cb_-B0,axis=1)*1e3).round(1))
# a light smooth where a few vertices carry a fold: the mouth's corners, the jaw's underside, the ear's root
ax_=np.abs(Y[:,0]); cor=np.exp(-((ax_-.0215)/.0055)**2-((Y[:,1]-1.4335)/.007)**2)*seen*(Y[:,2]>.09)*(ax_>.0185); jaw=np.exp(-((Y[:,1]-1.4055)/.006)**2)*(Y[:,2]>.06)*(ax_<.04)*main*seen
def lapl(m,k,lam=.5):
    global Y
    G_=sp.coo_matrix((np.ones(len(E_)*2),(np.r_[E_[:,0],E_[:,1]],np.r_[E_[:,1],E_[:,0]])),shape=(n,n)).tocsr(); dg_=np.asarray(G_.sum(1)).ravel()
    for _ in range(k): Y=Y+(lam*m)[:,None]*(G_@Y/np.maximum(dg_,1)[:,None]-Y)
lapl(np.exp(-((ax_-.0225)/.0065)**2-((Y[:,1]-1.4315)/.0065)**2)*seen*(Y[:,2]>.09)*(ax_>.0185),9); lapl(jaw,3); lapl(sum(w_*(1-w_)*4 for w_ in [we+we[mir]]).clip(0,1),3)
# the mouth's corners: the little ball of skin beside each goes back to the cheek's own curve
for sg in (1,-1):
    k0=np.array([.0205*sg,1.4335]); rr_=np.hypot(Y[:,0]-k0[0],(Y[:,1]-k0[1])); base_=main&seen&(Y[:,2]>.085); far=base_&(rr_>.0075)&(rr_<.016)&~((np.abs(Y[:,0])<.0195)&(np.abs(Y[:,1]-1.434)<.0085))
    fq=lambda p:np.stack([np.ones(len(p)),p[:,0]-k0[0],p[:,1]-k0[1],(p[:,0]-k0[0])**2,(p[:,1]-k0[1])**2,(p[:,0]-k0[0])*(p[:,1]-k0[1])],-1)
    co_=np.linalg.lstsq(fq(Y[far]),Y[far,2],rcond=None)[0]; zq=fq(Y)@co_; wq_=np.exp(-(rr_/.0062)**4)*base_*(np.abs(Y[:,0])>.0165)*np.clip((np.abs(Y[:,0])-.0165)/.003,0,1); dz_=np.clip(zq-Y[:,2],-.0007,.0007)*np.exp(-((rr_-.003)/.0050)**2)*base_*np.clip((np.abs(Y[:,0])-.0195)/.003,0,1); Y[:,2]+=dz_; print('corner mm',(dz_*1e3).min().round(2))
# the pit at the very corner of the mouth: its vertex sat 2 mm behind its neighbours, so the skin under it faced the lamp (a white dot)
for i in (2670,2671):
    nb=np.unique(np.r_[E_[E_[:,0]==i,1],E_[E_[:,1]==i,0]]); nb=nb[seen[nb]]; k_=[i,mir[i]]; z1=Y[nb,2].mean()-(.0002 if i==2670 else 0); print('corner pit mm',round((z1-Y[i,2])*1e3,2)); Y[k_,2]=np.maximum(Y[k_,2],z1)
# the balls
for v in eyes:
    wv=np.unique(iv[v]); q=Xq[wv]; c0=(q.min(0)+q.max(0))/2; r0=(q.max(0)-q.min(0))[0]/2; sg=np.sign(c0[0]); Y[wv]=BC*[-sg if BC[0]<0 else sg,1,1]*1+(q-c0)*(BR-CF.get('ball',.0003))/r0
    print('ball',c0,r0*1e3,'->',BR*1e3)
# hidden linings: the mouth's goes with the teeth, and everything unseen stays behind the front of the face
hid=main&~seen; mth=hid&(np.abs(Xw[:,0])<.034)&(Xw[:,1]>1.405)&(Xw[:,1]<1.458)&(Xw[:,2]>.04)
dist=np.where(seen|~main,0,99); 
for k in range(1,7):
    m=dist[E_[:,0]]+1<dist[E_[:,1]]; np.minimum.at(dist,E_[m,1],dist[E_[m,0]]+1); m=dist[E_[:,1]]+1<dist[E_[:,0]]; np.minimum.at(dist,E_[m,0],dist[E_[m,1]]+1)
bw=np.clip((dist-1)/3,0,1)*mth; Y=Y*(1-bw[:,None])+(Xw*[.93,1,1]+mv)*bw[:,None]
SF=9000; _,_,zf=rast(np.c_[TVg[:,0]*SF+800,900-(TVg[:,1]-1.45)*SF,TVg[:,2]],TF,1600,1600)
from scipy.ndimage import minimum_filter
zf=minimum_filter(np.where(zf<-1,9,zf),9)
def behind(V,m,gap):
    x=(V[:,0]*SF+800).astype(int).clip(0,1599); y=(900-(V[:,1]-1.45)*SF).astype(int).clip(0,1599); lim=zf[y,x]-gap; k=m&(V[:,2]>lim)&(lim>.07); V[k,2]=lim[k]; return k.sum()
eyl=hid&(np.minimum(np.linalg.norm(Y-BC,axis=1),np.linalg.norm(Y-BC*[-1,1,1],axis=1))<.027)&(Y[:,2]>.085)
print('behind',behind(Y,(mth&(dist>1))|free,CF.get('mgap',.006)),behind(Y,eyl,.0012))
for sg in (1,-1):
    c_=BC*[sg,1,1]; r=np.linalg.norm(Y-c_,axis=1); m=eyl&(np.abs(Y[:,0]-c_[0])<.022)&(r<BR+.004)&(Y[:,2]>c_[2]+.002); Y[m]=c_+(Y-c_)[m]*np.minimum(1,(BR-.0009)/r[m])[:,None]
jd=MT['jawOpen'][hd][rep]; dn=jd[:,1]<-.35*np.abs(jd[:,1]).max()
sq=np.array([(197,330),(260,337),(330,336),(370,339),(400,343)],float); sx=np.array([abs(tM(a_,b_)[0]) for a_,b_ in sq])[::-1]; sy=np.array([G1(b_) for _,b_ in sq])[::-1]
seam=np.interp(np.abs(Y[:,0]),sx,sy); nearS=main&(np.abs(Y[:,0])<.0165)&(np.abs(Y[:,1]-seam)<.006)&(Y[:,2]>.098)
u1=nearS&~dn&(dist>=1)&(dist<=3); l1=nearS&dn&(dist>=1)&(dist<=3); u0_=nearS&~dn&seen&(np.abs(Y[:,1]-seam)<.0012); l0_=nearS&dn&seen&(np.abs(Y[:,1]-seam)<.0012)
print('lip rows',u1.sum(),l1.sum(),u0_.sum(),l0_.sum())
Y[u0_,1]=np.minimum(Y[u0_,1],seam[u0_]-.0002); Y[l0_,1]=np.maximum(Y[l0_,1],seam[l0_]+.0001); Y[l0_,2]-=.0004
u1&=dist==1; Y[u1,1]=np.minimum(Y[u1,1],seam[u1]-.0003); Y[u1,2]-=.0006; Y[l1,1]=np.maximum(Y[l1,1],seam[l1]+.0005); Y[l1,2]-=.0022
upl=np.exp(-((Y[:,1]-seam-.0015)/.0025)**2)*(np.abs(Y[:,0])<.019)*seen*main*~dn*(Y[:,2]>.1); lapl(upl,7,.5)
Y=(Y+Y[mir]*[-1,1,1])/2
if __name__=='__main__':
    np.savez('final.npz',Y=Y,up=[W(i) for i in Fu],lo=[W(i) for i in Fl],iu=[W(i) for i in Iu],il=[W(i) for i in Il],cr=np.array([j for j in rings[3] if colt(j,3) is not None]))
    show(Y,'g.jpg'); N=vn(Y,Tw); C=np.full((n,3),215.);C[isE]=[90,140,255]
    W_=Image.new('RGB',(1600,1200));W_.paste(Image.fromarray(clay(Y,N,Tw,-.0269,1.491,16000,800,600)[0]),(0,0));W_.paste(Image.fromarray(clay(Y,N,Tw,-.0269,1.491,16000,800,600,C=C)[0]),(800,0))
    W_.paste(Image.fromarray(clay(Y,N,Tw,0,1.434,22000,800,600)[0]),(0,600));W_.paste(Image.fromarray(clay(TVg,TN,TF,0,1.434,22000,800,600)[0]),(800,600));W_.save('e.jpg'); C=np.zeros((n,3)); C[main&seen]=215; C[main&~seen]=[255,60,60]; C[isE]=[90,140,255]; C[~main&~isE]=[60,255,60]; Image.fromarray(clay(Y,N,Tw,0,1.455,9000,1200,900,C=C)[0]).save('h.jpg')
    HS_=HS; o=(Y-Xq)/HS_; out={}
    for k,b in enumerate(ub):
        if np.abs(o[k]).max()>2e-5: out[int(b)]=o[k]
    ks=sorted(out); RR='../../../../'; json.dump({"key":"gameFace","sign":"+","idx":ks,"off":[round(float(x),6) for q in ks for x in out[q]]},open(RR+'charactercreation/mpfb/custom_shapes/gameFace.json','w')); print(len(ks))
