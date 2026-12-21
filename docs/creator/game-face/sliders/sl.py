import json,re,sys
t=open('/home/user/EntropyWars_Prototype/sprites.js').read()
a=t.index('const EW_MPFB_FACE_SLIDERS = ['); b=t.index("id: 'animalEars'",a)
G=re.findall(r"id: '(\w+)', label: '[^']*',(?: \w+: true,)? rows: \[(.*?)\] \}",t[a:b],re.S)
K=[]
for g,r in G:
    if g in('likeness','gameFace','unitFace','head') and g!='head': continue
    K+=re.findall(r"\['(\w+)', '([^']*)'",r)
K=[k for k in K if k[0] not in('wolfHead',)]
look={"gameFace":1,"mhSkin":"ew_game_face","mhBrows":"ew_soft_brows","browTint":"pick","browColor":"#2e1e1a","mhEyes":"ew_soft_eyes","mhLashes":"mindfront_eyelashes_04"}
J=[]
for k,l in K:
    for s in (-1,1):
        v=[{"w":360,"h":435}] if k not in ('noseLength','noseDepth','noseBridge','noseTip','noseCurve','nose','mouthDepth','chinJut','underbite','headDepth','foreheadSlope','browRidge','eyeDepth','cheeks') else [{"w":360,"h":435,"yaw":-.75}]
        v[0].update(frame=.17,drop=.012); J.append({"name":f"sl_{k}_{'p' if s>0 else 'm'}","def":False,"fast":True,"patch":dict(look,**{k:s}),"views":v})
json.dump(J,open('j_sl.json','w')); json.dump(K,open('slk.json','w')); print(len(K),[k for k,_ in K])
