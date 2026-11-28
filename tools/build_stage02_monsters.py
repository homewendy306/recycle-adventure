"""Build stage 02 sprites from original generated transparent character art.
Requires Pillow, NumPy, OpenCV and SciPy. Does not modify stage 01 assets.
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageEnhance
import numpy as np
from scipy.ndimage import label, find_objects, binary_dilation
import cv2, math
P=Path(__file__).resolve().parents[1]
A=P/'assets/img'
source=Image.open(P/'tools/art/stage02-monsters.png').convert('RGBA')
a=np.asarray(source); labels,n=label(a[:,:,3]>32)
parts=[]
for i,sl in enumerate(find_objects(labels),1):
    if sl is None or (labels[sl]==i).sum()<1000: continue
    y,x=sl; r=(max(0,x.start-4),max(0,y.start-4),min(source.width,x.stop+4),min(source.height,y.stop+4))
    im=source.crop(r); ar=np.array(im); mask=labels[r[1]:r[3],r[0]:r[2]]==i
    ar[:,:,3]*=binary_dilation(mask,iterations=3).astype(np.uint8)
    parts.append((x.start,y.start,Image.fromarray(ar)))
assert len(parts)==6
parts.sort(key=lambda q:(q[1]>500,q[0]))
# Top row: bottle, straw, shampoo. Bottom: wrapper, cup, boss.
ids=['bottle','straw','shampoo','wrapper','plasticCup','boss02']
art={key:part[2] for key,part in zip(ids,parts)}

def fit(im,w,h):
    im=im.crop(im.getbbox()); s=min(w/im.width,h/im.height)
    return im.resize((round(im.width*s),round(im.height*s)),Image.Resampling.LANCZOS)

def anchored(im,size,foot,dx=0,dy=0):
    im=im.crop(im.getbbox()); out=Image.new('RGBA',(size,size))
    out.alpha_composite(im,((size-im.width)//2+round(dx),foot-im.height+round(dy)))
    return out

def pose(im,sx,sy,angle):
    return im.resize((max(1,round(im.width*sx)),max(1,round(im.height*sy))),Image.Resampling.BICUBIC).rotate(angle,Image.Resampling.BICUBIC,expand=True)

for k in ids[:-1]:
    base=fit(art[k],105,110)
    stem=f'stage02-{k}'
    still=anchored(base,128,120); still.save(A/'monsters'/f'{stem}.png')
    atlas=Image.new('RGBA',(128*6,128*3))
    for row in range(3):
        for i in range(6):
            t=i/6; s=math.sin(t*math.tau); pulse=math.sin(math.pi*i/5)
            if row==0: sx,sy,angle,dy=1+.025*s,1-.035*s,1.5*s,0
            elif row==1: sx,sy,angle,dy=1+.055*s,1-.075*s,4*s,-4*abs(s)
            else: sx,sy,angle,dy=1+.10*pulse,1-.10*pulse,-7*pulse,0
            posed=pose(base,sx,sy,angle).crop(pose(base,sx,sy,angle).getbbox())
            if posed.width>124 or posed.height>116+dy: posed=fit(posed,124,int(116+dy))
            frame=anchored(posed,128,120,dy=dy)
            if row==2:
                rgb=ImageEnhance.Brightness(frame.convert('RGB')).enhance(1+.3*pulse);rgb.putalpha(frame.getchannel('A'));frame=rgb
            atlas.alpha_composite(frame,(128*i,128*row))
    atlas.save(A/'monsters'/f'{stem}-atlas.png',optimize=True)

# Baked boss clips. Localized mesh warps create distinct arm motions, not just a single still.
base=anchored(fit(art['boss02'],270,240),320,278)
y,x=np.mgrid[0:320,0:320].astype(np.float32)
raw=np.array(base).astype(np.float32)/255; raw[:,:,:3]*=raw[:,:,3:4]
def gauss(cx,cy,sx,sy):return np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)
L=gauss(55,211,46,58); R=gauss(263,207,46,58); TOP=gauss(160,100,100,110)
LEG_L=gauss(110,262,36,24);LEG_R=gauss(210,262,36,24)
def boss_frame(row,i):
    t=i/11; s=math.sin(math.tau*i/12); p=math.sin(math.pi*t); wind=math.sin(math.pi*min(1,t*2)) if t<.5 else 0
    # Positive forward displacement is left, because the source faces left in the engine.
    dx=np.zeros_like(x);dy=np.zeros_like(y);sx=sy=1.;ang=0.;lift=0
    if row==0: sy=1+.018*s;sx=1-.014*s;dy-=2*s*TOP
    elif row==1: ang=2.5*s;dy-=8*max(s,0)*LEG_L+8*max(-s,0)*LEG_R;dx+=4*s*(L-R);lift=-2*abs(s)
    elif row==2:
        # Wind-up pulls the left fist back; impact extends it forward.
        hit=math.exp(-((t-.55)/.18)**2);dx+=12*wind*L-35*hit*L;dy-=12*hit*L;ang=-5*hit+3*wind;sx=1+.035*hit
    elif row==3: dx+=-14*p*L+14*p*R;dy-=32*p*(L+R);sy=1+.025*p;ang=3*math.sin(math.tau*t)*p
    elif row==4: dx+=-20*p*L+20*p*R;dy-=43*p*(L+R);sy=1+.07*p;sx=1+.035*p;lift=-9*p
    else: ang=6*p;sx=1+.045*p;sy=1-.075*p;dx+=6*p*TOP
    warped=cv2.remap(raw,x-dx,y-dy,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(0,0,0,0))
    alpha=warped[:,:,3:4];warped[:,:,:3]=np.divide(warped[:,:,:3],alpha,out=np.zeros_like(warped[:,:,:3]),where=alpha>1e-5)
    im=Image.fromarray(np.uint8(np.clip(warped*255,0,255))).crop(Image.fromarray(np.uint8(alpha[:,:,0]*255)).getbbox())
    im=pose(im,sx,sy,ang); im=fit(im,304,270) if im.width>304 or im.height>270 else im
    frame=anchored(im,320,278,dy=lift)
    if row==5:
        rgb=ImageEnhance.Brightness(frame.convert('RGB')).enhance(1+.22*p);rgb.putalpha(frame.getchannel('A'));frame=rgb
    return frame
boss=Image.new('RGBA',(3840,1920))
for row in range(6):
    for i in range(12):boss.alpha_composite(boss_frame(row,i),(i*320,row*320))
boss.save(A/'bosses/boss02-atlas.png',optimize=True)
# Fallback retains square canvas and is compatible with existing renderer.
base.save(A/'bosses/boss02.png',optimize=True)
print('Built five 18-frame small monster atlases and one 72-frame boss atlas.')
