import json,sys,os
from PIL import Image,ImageDraw
K=json.load(open('/tmp/face/slk.json')); a,b=int(sys.argv[1]),int(sys.argv[2]); K=K[a:b]; n=len(K); C=6
W=Image.new('RGB',(C*2*165,((n+C-1)//C)*200)); d=ImageDraw.Draw(W)
for i,(k,l) in enumerate(K):
    for j,s in enumerate('mp'):
        f=f'/tmp/face/out/sl_{k}_{s}.jpg'
        if os.path.exists(f): W.paste(Image.open(f).resize((163,197)),(((i%C)*2+j)*165,(i//C)*200))
    d.text(((i%C)*330+4,(i//C)*200+3),l+' -/+',fill=(255,255,0))
W.save('/tmp/face/s.jpg',quality=92)
