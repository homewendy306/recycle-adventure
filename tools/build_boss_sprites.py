from PIL import Image, ImageDraw, ImageFilter
import math, random
from pathlib import Path
P=Path(__file__).resolve().parents[1]/'assets/img'; S=320; N=12
base=Image.open(P/'bosses/boss01.png').convert('RGBA').resize((480,480),Image.Resampling.LANCZOS)
# Separate the existing artwork into articulated forearms and central body.
polys=[[(0,261),(32,220),(65,195),(100,205),(137,247),(126,313),(105,361),(72,380),(28,366),(0,322)],[(333,230),(370,200),(413,198),(454,216),(480,260),(480,323),(445,355),(396,367),(352,337),(329,288)]]
parts=[]; body=base.copy()
for poly in polys:
 m=Image.new('L',base.size);ImageDraw.Draw(m).polygon(poly,fill=255); m=m.filter(ImageFilter.GaussianBlur(1.1));part=Image.new('RGBA',base.size);part.paste(base,(0,0),m);parts.append(part);body.paste((0,0,0,0),(0,0,480,480),m)
# 6 rows, fixed foot anchor, independent articulated poses.
rows=['idle','walk','normal','skill','ultimate','hurt']; atlas=Image.new('RGBA',(S*N,S*len(rows)))
for row,name in enumerate(rows):
 for i in range(N):
  t=i/(N-1); pulse=math.sin(math.pi*t); sx=sy=1; dy=0; angle=0; a=b=0; ax=bx=ay=by=0
  if name=='idle': sy=1+.018*math.sin(t*math.tau);sx=1-.009*math.sin(t*math.tau);a=2*math.sin(t*math.tau);b=-a
  elif name=='walk': dy=-9*abs(math.sin(t*math.tau));angle=3*math.sin(t*math.tau);a=8*math.sin(t*math.tau);b=-a
  elif name=='normal':
   k=math.sin(math.pi*min(1,t/.50)) if t<.50 else 0; strike=math.sin(math.pi*max(0,(t-.35)/.65));a=-33*k+28*strike;ax=-18*strike;ay=-8*k;angle=5*k-8*strike;sx=1+.035*strike;sy=1-.045*strike
  elif name=='skill': a=-32*pulse;b=32*pulse;ay=by=-18*pulse;sy=1+.06*pulse;angle=4*math.sin(t*math.tau)
  elif name=='ultimate': a=-58*pulse;b=58*pulse;ay=by=-30*pulse;dy=-14*pulse;sy=1+.065*pulse;sx=1+.055*pulse
  elif name=='hurt': angle=6*pulse;sx=1+.06*pulse;sy=1-.08*pulse
  pose=Image.new('RGBA',(560,560));pose.alpha_composite(body,(40,40))
  for part,rot,pivot,dx,offy in zip(parts,[a,b],[(105,230),(375,220)],[ax,bx],[ay,by]):
   q=part.rotate(rot,Image.Resampling.BICUBIC,center=pivot);pose.alpha_composite(q,(40+int(dx),40+int(offy)))
  # preserve foot anchoring while leaving margins for large attacks
  pose=pose.rotate(angle,Image.Resampling.BICUBIC,center=(280,510))
  pose=pose.resize((round(286*sx),round(286*sy)),Image.Resampling.LANCZOS)
  cell=Image.new('RGBA',(S,S));cell.alpha_composite(pose,((S-pose.width)//2,round(302-pose.height+dy*.52)));atlas.alpha_composite(cell,(i*S,row*S))
atlas.save(P/'bosses/boss01-atlas.png',optimize=True)
# Original effects: impact fist crescent, paper tornado, and radial paper storm.
E=256; out=Image.new('RGBA',(E*N,E*3)); rng=random.Random(91)
particles=[(rng.random(),rng.random(),rng.random(),rng.random()) for _ in range(32)]
for r in range(3):
 for i in range(N):
  t=i/(N-1); fade=math.sin(math.pi*(.07+.88*t))**.8; im=Image.new('RGBA',(E*2,E*2));d=ImageDraw.Draw(im);cx=cy=256
  def line(points,c,w):d.line(points,fill=(*c[:3],int(c[3]*fade)),width=w,joint='curve')
  if r==0:
   for j in range(4):
    rad=90+90*t-j*18; pts=[(cx+rad*math.cos(a),cy+rad*.8*math.sin(a)) for a in [(-2.25+2.8*k/32+t*.7) for k in range(33)]];line(pts,[(246,125,35,210),(255,207,80,245),(255,245,184,255),(255,255,240,210)][j],17-j*3)
  elif r==1:
   for j in range(7):
    pts=[]
    for k in range(65):
     a=k/64*math.tau*1.5+t*math.tau+j*.65; y=70+k/64*350;rad=35+110*math.sin(k/64*math.pi);pts.append((cx+math.cos(a)*rad,y))
    line(pts,[(195,150,78,120),(255,222,154,210),(255,249,219,240)][j%3],8)
  else:
   for j in range(4):
    rad=20+190*t-j*12
    if rad>0:
     d.ellipse((cx-rad,cy-rad*.38,cx+rad,cy+rad*.38),outline=(255,165+j*20,55+j*45,int(230*fade)),width=9-j)
   for j in range(12):
    a=j*math.tau/12+t*.4;rad=40+170*t;line([(cx+math.cos(a)*rad*.4,cy+math.sin(a)*rad*.4),(cx+math.cos(a)*rad,cy+math.sin(a)*rad)],(255,223,147,220),5)
  for j,(a,b,c,v) in enumerate(particles[:12 if r==0 else 25 if r==1 else 32]):
   theta=a*math.tau+t*(3 if r==1 else 1); rad=(35+155*b)*(.4+.6*t);x=cx+math.cos(theta)*rad;y=cy+math.sin(theta)*rad*(.72 if r==2 else 1);w=7+14*c;h=w*.7;pts=[(x-w,y-h),(x+w,y-h+4),(x+w-3,y+h),(x-w+3,y+h-3)];d.polygon(pts,fill=(255,241,210,int(245*fade)),outline=(130,100,70,int(180*fade)))
  out.alpha_composite(im.resize((E,E),Image.Resampling.LANCZOS),(i*E,r*E))
out.save(P/'effects/boss-attack-atlas.png',optimize=True)
