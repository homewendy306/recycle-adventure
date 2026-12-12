from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import math, json
import numpy as np
import cv2
P=Path(__file__).resolve().parents[1]/"assets/img"
# Bake twelve whole-body hand-and-sword poses. Each includes the luminous tube, with the hand on top of the grip.
source=Image.open(P/'player/hero-lamp-slash.png').convert('RGBA'); source_frames=[source.crop((i*128,0,(i+1)*128,128)) for i in range(3)]
# remove stray alpha on windup pose, preserve body and hand
for j,im in enumerate(source_frames):
    a=np.array(im); binary=(a[:,:,3]>65).astype(np.uint8); n,l,stats,_=cv2.connectedComponentsWithStats(binary); idx=1+np.argmax(stats[1:,cv2.CC_STAT_AREA]); mask=(l==idx).astype(np.uint8)*255;mask=cv2.dilate(mask,np.ones((3,3),np.uint8));a[:,:,3]=np.minimum(a[:,:,3],mask); source_frames[j]=Image.fromarray(a)
# origin in 400x400 cell: x=144, y=282, displayed at scale 0.95; angles and anchors exported for gameplay.
angles=[-2.10,-1.90,-1.65,-1.38,-1.04,-.64,-.22,.14,.45,.70,.87,.90]
anchors=[]; sheet=Image.new('RGBA',(400*12,400));
for i,angle in enumerate(angles):
    j=0 if i<4 else 1 if i<9 else 2; hx,hy=[(67,52),(113,80),(113,85)][j]
    # lean and body compression reinforce the weight transfer; feet stay at the same ground anchor
    body=source_frames[j]; lean=[-5,-6,-5,-1,5,9,12,10,7,4,1,0][i]; theta=math.radians(lean); pivot=(64,118)
    body=body.rotate(-lean,Image.Resampling.BICUBIC,center=pivot,expand=False)
    dx=hx-pivot[0];dy=hy-pivot[1];hx=pivot[0]+math.cos(theta)*dx-math.sin(theta)*dy;hy=pivot[1]+math.sin(theta)*dx+math.cos(theta)*dy
    x=80+hx;y=164+hy; anchors.append([round((x-144)*.95,3),round((y-282)*.95,3),angle])
    cell=Image.new('RGBA',(400,400)); sword=Image.new('RGBA',(400,400));d=ImageDraw.Draw(sword)
    def point(k,perp=0):return (x+math.cos(angle)*k-math.sin(angle)*perp,y+math.sin(angle)*k+math.cos(angle)*perp)
    def line(a,b,w,color):d.line([point(a),point(b)],fill=color,width=w)
    line(8,95,20,(12,59,94,255));line(15,91,15,(93,219,255,255));line(19,86,9,(238,255,255,255));line(83,95,16,(159,181,204,255));line(10,20,16,(160,190,214,255));line(-12,12,12,(35,52,76,255));d.line([point(12,-13),point(12,13)],fill=(229,201,123,255),width=5)
    glow=sword.filter(ImageFilter.GaussianBlur(5));cell.alpha_composite(glow);cell.alpha_composite(sword);cell.alpha_composite(body,(80,164));sheet.alpha_composite(cell,(i*400,0))
sheet.save(P/'player/hero-lamp-swing-atlas.png',optimize=True)
(P/'player/lamp-anchors.json').write_text(json.dumps(anchors))
