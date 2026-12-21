# the soft eyes: an eye-pack sheet drawn in code (grey violet, brown round the pupil)
import numpy as np
from PIL import Image,ImageFilter
R='/home/user/EntropyWars_Prototype/charactercreation/mpfb/looks/eyes/materials/'
S=2048; yy,xx=np.mgrid[0:S,0:S].astype('f4'); sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
out=np.zeros((S,S,3),'f4')+np.array([236,222,216],'f4'); near=xx+yy<S*1.0132
C=[(296.9,733.0),(722.9,311.0)]; RAD=124*2*1.18
rng=np.random.default_rng(2); ph=np.cumsum(rng.normal(size=720)); ph-=np.linspace(ph[0],ph[-1],720)
def mk(cx,cy):
    dx,dy=(xx-cx*2)/RAD,(yy-cy*2)/RAD; r=np.hypot(dx,dy); th=np.arctan2(dy,dx)
    c=np.zeros((S,S,3),'f4')+np.array([226,212,208],'f4')
    c*=(1-.42*sm(.25,-.9,dy))[...,None]            # the lid's shade on the white
    c=c*(1-.35*sm(1.5,2.6,r))[...,None]+np.array([214,150,138],'f4')*(.35*sm(1.5,2.6,r))[...,None]
    fib=.5+.25*np.sin(th*37+3*np.sin(th*5))+.25*np.sin(th*61+2*np.sin(th*3+1))
    base=np.array([112,98,122],'f4')*(1-0)+np.array([34,30,30],'f4')*(sm(-.2,.9,dy)[...,None])
    base=base*(.90+.16*fib*sm(.35,.7,r)*sm(1.0,.75,r))[...,None]
    br=sm(.80,.40,r)[...,None]; base=base*(1-br)+np.array([92,58,48],'f4')*br
    base*=(1-.60*sm(.70,1.0,r))[...,None]          # limbal ring, soft
    base*=(1-.62*sm(.25,-.85,dy))[...,None]        # the top is in shade
    p=sm(.44,.34,r)[...,None]; base=base*(1-p)+np.array([20,13,14],'f4')*p
    gl=np.exp(-(((dx)/.42)**2+((dy-.62)/.20)**2))[...,None]*sm(1,.85,r)[...,None]; base+=gl*np.array([40,34,40],'f4')
    a=sm(1.04,.95,r)[...,None]; c=c*(1-a)+base*a
    h=np.maximum(sm(.17,.11,np.hypot(dx+.30,dy+.32)),.55*sm(.09,.05,np.hypot(dx-.30,dy-.34)))[...,None]
    return c*(1-h)+np.array([250,246,248],'f4')*h
a=mk(*C[0]); b=mk(*C[1]); d0=np.hypot(xx-C[0][0]*2,yy-C[0][1]*2); d1=np.hypot(xx-C[1][0]*2,yy-C[1][1]*2)
o=np.where((d0<d1)[...,None],a,b); im=Image.fromarray(np.clip(o,0,255).astype('u1')).resize((1024,1024),Image.LANCZOS)
import os
src=Image.open(R+'callharvey3d_harvey_eye2.png'); im=im.convert('RGBA'); im.putalpha(src.split()[3]); im.save(R+'ew_soft_eyes.png')
