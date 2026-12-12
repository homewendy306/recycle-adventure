from PIL import Image, ImageDraw, ImageFilter, ImageOps
from pathlib import Path
import math, json
import numpy as np
import cv2
P=Path(__file__).resolve().parents[1]/'assets/img'
R=Image.Resampling.LANCZOS
# Original artwork preserved outside the bottle silhouette. The external inputs are only needed to regenerate the gem.
def gem(old,can):
    im=Image.open(old).convert('RGBA'); a=np.array(im); mask=np.zeros(a.shape[:2],np.uint8)
    cv2.fillPoly(mask,[np.array([(284,92),(326,96),(336,118),(319,144),(323,167),(310,198),(279,239),(252,275),(222,310),(189,312),(172,294),(175,265),(193,224),(220,188),(239,153),(266,127),(280,121)],np.int32)],255)
    mask=cv2.dilate(mask,np.ones((7,7),np.uint8)); clean=cv2.inpaint(a[:,:,:3].copy(),mask,7,cv2.INPAINT_TELEA); m=cv2.GaussianBlur(mask,(7,7),0)/255.; a[:,:,:3]=(a[:,:,:3]*(1-m[:,:,None])+clean*m[:,:,None]).astype('uint8')
    out=Image.fromarray(a); src=Image.open(can).convert('RGB'); v=np.array(src); hsv=cv2.cvtColor(v,cv2.COLOR_RGB2HSV); chroma=(hsv[:,:,1]>40).astype(np.uint8)*255
    chroma=cv2.morphologyEx(chroma,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8)); contours,_=cv2.findContours(chroma,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE); silhouette=np.zeros_like(chroma);cv2.drawContours(silhouette,[max(contours,key=cv2.contourArea)],-1,255,-1); silhouette=cv2.GaussianBlur(silhouette,(3,3),0)
    icon=src.convert('RGBA');icon.putalpha(Image.fromarray(silhouette));icon=icon.crop(icon.getbbox());icon=ImageOps.contain(icon,(175,209),R);out.alpha_composite(icon,(166,101));out.putalpha(im.getchannel('A'));out.save(P/'ui/power-metal.png')
# Build original combined boss from the six actual stage-3 enemy sprites.
parts={}
for k in ['can','tin','foodCan','mirror','teaFoil','plasticFilm']:
    im=Image.open(P/f'monsters/stage03-{k}.png').convert('RGBA');parts[k]=im.crop(im.getbbox())
def part(k,w,h,angle=0,flip=False):
    im=ImageOps.contain(parts[k],(int(w),int(h)),R)
    if flip: im=ImageOps.mirror(im)
    return im.rotate(angle,Image.Resampling.BICUBIC,expand=True)
def make_pose(form,row,i):
    t=i/11; pulse=math.sin(math.pi*t); walk=math.sin(t*math.tau); strike=max(0,math.sin(math.pi*max(0,(t-.30)/.70))) if row==2 else 0
    charge=pulse if row in (3,4) else 0; bob= -int(abs(walk)*8) if row==1 else -int(charge*10) if row==4 else int(2*walk) if row==0 else 0
    canvas=Image.new('RGBA',(320,320));
    def place(k,w,h,x,y,angle=0,flip=False):
        a=part(k,w,h,angle,flip);canvas.alpha_composite(a,(round(x-a.width/2),round(y-a.height/2+bob)))
    # legs and cape behind the main torso, hands attached as shoulder appendages
    place('plasticFilm',208,196,161,126,5*walk if row==1 else 0)
    place('foodCan',93,91,115+6*walk,235-abs(walk)*5 if row==1 else 235,-8-6*walk)
    place('tin',91,96,206-6*walk,232+abs(walk)*5 if row==1 else 232,8+6*walk,True)
    if form==0:
        place('teaFoil',121,116,163,95,-8)
        place('can',174,196,161,160,5*strike-4*charge)
        place('tin',112,115,63-18*strike,159-28*charge,-13-30*strike+20*charge)
        place('foodCan',112,111,257+5*charge,159-31*charge,13+25*charge,True)
        place('mirror',57,85,172,183,-7)
    else:
        place('teaFoil',154,155,162,153,4*charge)
        place('mirror',158,201,165,154,-4*strike)
        place('plasticFilm',102,100,64-16*strike,157-22*charge,-8-30*strike)
        place('can',99,120,253,159-35*charge,12+25*charge,True)
        place('teaFoil',73,71,169,75,7)
    if row==5:
        canvas=canvas.rotate(6*pulse,Image.Resampling.BICUBIC,center=(160,278))
    return canvas
for form,name in enumerate(['boss03-atlas.png','boss03-general-atlas.png']):
    atlas=Image.new('RGBA',(3840,1920))
    for row in range(6):
        for i in range(12): atlas.alpha_composite(make_pose(form,row,i),(320*i,320*row))
    atlas.save(P/'bosses'/name,optimize=True)
    if form==0: make_pose(0,0,0).save(P/'bosses/boss03.png')
    make_pose(form,2,7).save(P/'bosses'/f'boss03-form{form+1}-preview.png')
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
    line(8,145,20,(12,59,94,255));line(15,141,15,(93,219,255,255));line(19,136,9,(238,255,255,255));line(133,145,16,(159,181,204,255));line(10,20,16,(160,190,214,255));line(-12,12,12,(35,52,76,255));d.line([point(12,-13),point(12,13)],fill=(229,201,123,255),width=5)
    glow=sword.filter(ImageFilter.GaussianBlur(5));cell.alpha_composite(glow);cell.alpha_composite(sword);cell.alpha_composite(body,(80,164));sheet.alpha_composite(cell,(i*400,0))
sheet.save(P/'player/hero-lamp-swing-atlas.png',optimize=True)
(P/'player/lamp-anchors.json').write_text(json.dumps(anchors))
if __name__=='__main__':
    import sys
    if len(sys.argv)==3:gem(*sys.argv[1:])
