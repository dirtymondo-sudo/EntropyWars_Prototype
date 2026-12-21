import json,struct,re,numpy as np
R='/home/user/EntropyWars_Prototype/'
D=R+'charactercreation/mpfb/'
def glb(f):
    b=open(f,'rb').read(); jl=struct.unpack('<I',b[12:16])[0]
    return json.loads(b[20:20+jl]), b[28+jl:]
CT={5126:('f4',4),5123:('u2',2),5125:('u4',4),5121:('u1',1),5120:('i1',1),5122:('i2',2)}
NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def acc(j,b,i):
    a=j['accessors'][i];t,s=CT[a['componentType']];n=NC[a['type']];
    out=np.zeros((a['count'],n),t)
    if 'bufferView' in a:
        v=j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride',s*n)
        out=np.array(np.ndarray((a['count'],n),'<'+t,b,o,(st,s)))
    if 'sparse' in a:
        sp=a['sparse'];iv=j['bufferViews'][sp['indices']['bufferView']];vv=j['bufferViews'][sp['values']['bufferView']]
        it=CT[sp['indices']['componentType']][0]
        ix=np.frombuffer(b,'<'+it,sp['count'],iv.get('byteOffset',0)+sp['indices'].get('byteOffset',0))
        out[ix]=np.frombuffer(b,'<'+t,sp['count']*n,vv.get('byteOffset',0)+sp['values'].get('byteOffset',0)).reshape(-1,n)
    return out
j,b=glb(D+'mpfb_female.glb')
m=[x for x in j['meshes'] if len(x['primitives'][0].get('targets',[]))>10][0]; p=m['primitives'][0]
A=p['attributes']; P0=acc(j,b,A['POSITION']).astype(float); UV=acc(j,b,A['TEXCOORD_0']); F=acc(j,b,p['indices']).reshape(-1,3)
BI=acc(j,b,[A[k] for k in A if 'BASE' in k][0])[:,0].astype(int)
names=m['extras']['targetNames']; MT={n:acc(j,b,p['targets'][i]['POSITION']).astype(float) for i,n in enumerate(names) if n=='jawOpen'}
sj,sb=glb(D+'mpfb_shapes.glb'); nd=[n for n in sj['nodes'] if n.get('extras',{}).get('ewShapes')][0]
sp=sj['meshes'][nd['mesh']]['primitives'][0]['attributes']; SP=acc(sj,sb,sp['POSITION']).astype(float); SI=acc(sj,sb,sp['_I'])[:,0].astype(int)
src=open(R+'three-renderer.js').read(); g=re.search(r'var SHAPE_GAIN = \{(.*?)\};',src,re.S).group(1)
GAIN={k:json.loads(v) for k,v in re.findall(r'(\w+): (\[[^\]]*\]|[\d.]+)',g)}
H=P0[:,1].max()-P0[:,1].min(); HS=H/1.70
S={}
for k,s,st,n in nd['extras']['ewShapes']:
    full=np.zeros((max(BI.max(),SI.max())+1,3)); full[SI[st:st+n]]=SP[st:st+n]
    gk=GAIN.get(k,1); gk=gk if isinstance(gk,(int,float)) else gk[0 if s=='+' else 1]
    S[k+s]=full[BI]*gk*HS
REST={'mouthWidth':.25,'lowerLip':-.35,'upperLip':-.2,'mouthCorners':.12,'mouthDepth':-.4}
def shape(l):
    P=P0-.22*MT['jawOpen']
    for k in set(l)|set(REST):
        v=np.clip(l.get(k,0),-1,1)+REST.get(k,0)
        d=S.get(k+('+' if v>0 else '-'))
        if d is not None: P=P+abs(v)*d
    return P
FK=[k for grp in re.search(r'const EW_MPFB_FACE_SLIDERS = \[(.*?)id: .animal',open(R+'sprites.js').read(),re.S).group(1).split('id:')[1:] for k in re.findall(r"\['(\w+)',",grp)]
t=open(R+'sprites.js').read(); t=t[t.index('const EW_MPFB_DEFAULT_FACES ='):]; t=t[t.index('female: {'):]; t=t[:t.index('}')]
DEF={k:float(v) for k,v in re.findall(r'(\w+): (-?[\d.]+)',t)}
