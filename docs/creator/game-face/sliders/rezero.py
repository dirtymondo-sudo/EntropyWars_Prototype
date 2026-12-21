# the game face's own zero: the old female default sliders go INTO the shape, so every slider starts at 0 on this face
import json,numpy as np
from lib import *
old={"eyeSize":0.15,"eyeTilt":0.35,"eyeOpen":-0.3,"eyelid":0.3,"eyeBags":-0.3,"browHeight":-0.3,"browAngle":0.15,"browRidge":-0.15,"nose":-0.35,"noseWidth":-0.25,"noseLength":-0.3,"noseBridge":-0.25,"noseTip":0.12,"noseDepth":-0.35,"nostrils":-0.3,"mouthHeight":0.1,"upperLip":0.1,"lowerLip":0.15,"cupidsBow":0.3,"mouthCorners":0.15,"mouthDepth":-0.6,"jaw":-0.4,"jawAngle":-0.1,"chinLength":-0.15,"chinJut":0.4,"cheekbones":0.35,"cheekHeight":0.25,"faceFat":-0.05,"head":-0.25,"headHeight":-0.15,"faceAge":-0.5,"neckThick":-0.2}
f=R+'charactercreation/mpfb/custom_shapes/gameFace.json'; import subprocess
J=json.loads(subprocess.check_output(['git','-C',R,'show','999c7d6:charactercreation/mpfb/custom_shapes/gameFace.json']))
n=max(BI.max(),max(J['idx']))+1; G=np.zeros((n,3)); G[J['idx']]=np.array(J['off']).reshape(-1,3)
d=(shape(old)-shape({}))/HS; seen=np.zeros(n,bool)
for i,b in enumerate(BI):
    if not seen[b]: G[b]+=d[i]; seen[b]=True
ks=np.nonzero(np.abs(G).max(1)>2e-5)[0]; print(len(ks), np.abs(d).max())
json.dump({"key":"gameFace","sign":"+","idx":[int(k) for k in ks],"off":[round(float(x),6) for k in ks for x in G[k]]},open(f,'w'))
