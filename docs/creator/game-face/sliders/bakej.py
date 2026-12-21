from cmp import *
import json
O=R+'charactercreation/mpfb/custom_shapes/'
for a,ax in enumerate('XYZ'):
    d=(M-np.eye(3))[:,:,a]   # what 1 m along that axis adds
    json.dump({'key':'gameFaceJ'+ax.lower(),'sign':'+','idx':[int(v) for v in ub],'off':[round(float(x),4) for x in d.ravel()]},open(O+'gameFaceJ'+ax.lower()+'.json','w'),separators=(',',':'))
idx=[];off=[]
for s,(e,l) in enumerate(RIM):
    for g,v in ((0,e),(1,l)):
        for i in v: idx.append(int(ub[i])); off+=[g,s,0]
json.dump({'key':'gameFaceEyes','sign':'+','idx':idx,'off':off},open(O+'gameFaceEyes.json','w'),separators=(',',':'))
