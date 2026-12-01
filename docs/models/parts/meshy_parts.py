# usage: python3 -I gen.py preview|refine|status  (state in parts.json)
import json, sys, time, urllib.request, os
OUT='/mnt/project-files/golem-skeleton-parts/meshy'; ST=OUT+'/tasks.json'
API='https://api.meshy.ai/openapi/v2/text-to-3d'
G_STYLE=" Single separate stone piece of a stone golem, sculpted from one solid chunk of weathered grey granite with rounded chipped edges and shallow cracks, chunky low-poly game asset, closed watertight solid, nothing else attached, plain background."
G_TEX="Weathered dark grey granite, rough chipped stone surface, patches of olive-green moss and lichen in the hollows, thin cracks glowing warm orange-amber like embers, hand-painted PS1 game texture, matte stone."
B_STYLE=" Single separate anatomical human bone, realistic, one piece, nothing else attached, game asset, plain background."
B_TEX="Aged ivory human bone, pale yellowed beige, porous matte surface, darker brown-grey staining in the crevices and joints, slightly dirty, realistic anatomical skeleton texture."
PARTS={
 # golem
 'g_head':"A stone golem's head: a squarish boulder block with a heavy brow ridge, two deep eye sockets with glowing amber eyes, a flat nose and a grim straight mouth carved in the front, tall flat-topped box shape."+G_STYLE,
 'g_chest':"A huge rough boulder shaped like a golem's barrel chest: one solid rock, wider than tall, rounded front with two broad bulging pectoral lumps, NO arms, NO shoulders, NO armor, NO straps, natural rock."+G_STYLE,
 'g_belly':"A stone golem's belly: one wide rounded flat boulder like a stomach plate, wider than tall, thick."+G_STYLE,
 'g_pelvis':"A stone golem's pelvis: one wide heavy rock shaped like hips and a loincloth block, wide trapezoid boulder narrowing toward the bottom."+G_STYLE,
 'g_shoulder':"A stone golem's shoulder: one big round domed boulder like a shoulder pauldron, roughly as wide as tall."+G_STYLE,
 'g_upperarm':"A stone golem's upper arm: one thick upright cylindrical boulder, standing vertically, twice as tall as wide, slightly tapered at the bottom."+G_STYLE,
 'g_forearm':"A stone golem's forearm: one thick upright rock, standing vertically, twice as tall as wide, wider at the bottom like a gauntlet."+G_STYLE,
 'g_fist':"A big blocky clenched rock fist ONLY, cut off at the wrist, no forearm, chunky square knuckles facing forward, thick thumb across the front, roughly cube-shaped, natural rock."+G_STYLE,
 'g_thigh':"A massive rough natural boulder pillar for a golem's thigh, standing upright, taller than wide, wider at the top and tapering toward the bottom, NO base, NO plinth, NO carving."+G_STYLE,
 'g_shin':"A rough natural rock pillar for a golem's shin, standing upright, taller than wide, irregular rounded shape slightly wider at the bottom, NO base, NO plinth, NO carving."+G_STYLE,
 'g_foot':"A heavy natural rock shaped like a big blocky golem foot seen from the side: low and long, rounded heel at the back, three thick stubby rounded rock toes at the front, flat sole, about three times longer than tall, NOT a box."+G_STYLE,
 # skeleton
 's_cranium':"Human skull without the lower jaw: the cranium with the upper teeth, empty eye sockets, nasal cavity, cheekbones, facing forward."+B_STYLE,
 's_mandible':"Human lower jaw bone (mandible) alone with its lower teeth, U-shaped, facing forward."+B_STYLE,
 's_ribhalf':"Asymmetric piece: only the ribs of ONE side of a human chest, like a rib cage sliced down the middle, twelve curved ribs stacked like a comb, open on the inner side, attached to nothing."+B_STYLE,
 's_thoracic':"A short straight vertical column of human thoracic vertebrae from the upper back, stacked vertebrae with spinous processes pointing back, standing upright."+B_STYLE,
 's_lumbar':"A short vertical column of five human lumbar vertebrae from the lower back, big chunky vertebrae stacked upright."+B_STYLE,
 's_cervical':"A short vertical column of seven small human neck vertebrae, stacked upright."+B_STYLE,
 's_pelvis':"Human pelvis bone ONLY (the two hip bones and the sacrum, a wide basin), NO thigh bones, NO legs, NO spine, facing forward."+B_STYLE,
 's_humerus':"A human upper arm bone (humerus) alone, standing vertically upright, round ball head at the top, two knuckled condyles at the bottom."+B_STYLE,
 's_forearm':"Exactly two long thin bones only, the radius and the ulna of ONE human forearm, lying parallel and touching, standing vertically upright, NO hand, NO wrist bones, NO fingers."+B_STYLE,
 's_hand':"A human skeletal hand: carpal, metacarpal and finger bones joined as one piece, fingers straight and slightly spread, palm facing forward, standing upright with the wrist at the bottom and fingertips at the top."+B_STYLE,
 's_femur':"A human thigh bone (femur) alone, standing vertically upright, ball head angled at the top, two knee condyles at the bottom."+B_STYLE,
 's_shin':"The two human lower leg bones, tibia and fibula side by side joined as one piece, standing vertically upright."+B_STYLE,
 's_foot':"A human skeletal foot: ankle, heel, metatarsal and toe bones joined as one piece, lying flat, toes pointing forward."+B_STYLE,
 's_rib':"One single human rib: a thin flat bone bent into an open half-moon arc, like a crescent or a curved bow, shaped like the letter C, about half a circle, open on one side, NOT a closed ring, nothing attached"+B_STYLE,
 's_sternum':"One human breastbone (sternum) alone: a flat vertical bone shaped like a short dagger, wide handle at the top, standing upright, facing forward."+B_STYLE,
 's_clavicle':"One human collarbone (clavicle) alone: a slender S-curved bone lying horizontally."+B_STYLE,
 's_scapula':"One human shoulder blade (scapula) alone: a wide flat thin triangular plate of bone, as wide as it is tall, with a raised spine ridge running across its back surface and a shallow cup at its upper outer corner, standing upright"+B_STYLE,
 's_pelvis2':"Human pelvis skeleton bone: the two wing-shaped hip bones joined to the sacrum at the back and to each other at the front, a wide bowl, upright, facing forward, ends at the hip sockets."+B_STYLE,
 's_skull_nojaw':"A human skull WITHOUT its lower jaw: the cranium and face only, ending at the upper teeth, the mandible removed so the bottom is open behind the upper teeth, no lower teeth, no chin, facing forward."+B_STYLE,
 's_skull_nojaw2':"The upper part of a human skull alone, anatomical cranium with the upper jaw (maxilla) and upper row of teeth only. The lower jawbone is missing entirely: no chin, no lower teeth. Facing forward."+B_STYLE,
}
def req(method,url,body=None):
    r=urllib.request.Request(url,data=json.dumps(body).encode() if body else None,method=method,headers={'Authorization':'Bearer x','Content-Type':'application/json'})
    return json.loads(urllib.request.urlopen(r,timeout=60).read())
st=json.load(open(ST)) if os.path.exists(ST) else {}
mode=sys.argv[1]; only=sys.argv[2].split(',') if len(sys.argv)>2 else list(PARTS)
if mode=='preview':
    for k in only:
        if st.get(k,{}).get('preview'): continue
        poly=6000 if k in('s_ribhalf','s_hand','s_foot','g_fist','s_cranium') else 3500
        r=req('POST',API,{'mode':'preview','prompt':PARTS[k][:800],'ai_model':'latest','should_remesh':True,'topology':'triangle','target_polycount':poly,'target_formats':['glb']})
        st.setdefault(k,{})['preview']=r['result']; print(k,r['result'])
elif mode=='refine':
    for k in only:
        e=st.get(k,{})
        if not e.get('preview') or e.get('refine'): continue
        tex=G_TEX if k.startswith('g_') else B_TEX
        r=req('POST',API,{'mode':'refine','preview_task_id':e['preview'],'ai_model':'meshy-6','enable_pbr':True,'texture_prompt':tex,'target_formats':['glb']})
        e['refine']=r['result']; print(k,r['result'])
elif mode=='refimg':
    import base64
    uri='data:image/png;base64,'+base64.b64encode(open(sys.argv[3],'rb').read()).decode()
    for k in only:
        e=st[k]
        r=req('POST',API,{'mode':'refine','preview_task_id':e['preview'],'ai_model':'meshy-6','enable_pbr':True,'texture_image_url':uri,'target_formats':['glb']})
        e.setdefault('old_refines',[]).append(e.get('refine')); e['refine']=r['result']; e.pop('refine_glb',None); e.pop('refine_status',None); print(k,r['result'])
        if os.path.exists(f'{OUT}/{k}.glb'): os.rename(f'{OUT}/{k}.glb', f'{OUT}/{k}.v1tex.glb')
elif mode=='remesh':
    POLY=dict(x.split('=') for x in sys.argv[3].split(','))
    for k in only:
        e=st[k]
        r=req('POST','https://api.meshy.ai/openapi/v1/remesh',{'input_task_id':e['refine'],'target_formats':['glb'],'topology':'triangle','target_polycount':int(POLY.get(k,POLY.get('*',1500)))})
        e['remesh']=r['result']; e.pop('remesh_glb',None); print(k,r['result'])
elif mode=='rstatus':
    for k in only:
        e=st[k]
        if not e.get('remesh'): continue
        t=req('GET','https://api.meshy.ai/openapi/v1/remesh/'+e['remesh']); print(k,t['status'],t.get('progress'))
        if t['status']=='SUCCEEDED' and not os.path.exists(f'{OUT}/{k}.lo.glb'):
            urllib.request.urlretrieve(t['model_urls']['glb'],f'{OUT}/{k}.lo.glb')
elif mode=='status':
    for k in only:
        e=st.get(k,{})
        for s in ('preview','refine'):
            if e.get(s):
                t=req('GET',API+'/'+e[s]); e[s+'_status']=t['status']; e[s+'_prog']=t.get('progress')
                if t['status']=='SUCCEEDED': e[s+'_glb']=t['model_urls'].get('glb')
                print(k,s,t['status'],t.get('progress'),t.get('consumed_credits',''), (t.get('task_error') or {}).get('message',''))
elif mode=='fetch':
    for k in only:
        e=st.get(k,{}); u=e.get('refine_glb')
        if u and not os.path.exists(f'{OUT}/{k}.glb'):
            urllib.request.urlretrieve(u,f'{OUT}/{k}.glb'); print('got',k)
json.dump(st,open(ST,'w'),indent=1)
