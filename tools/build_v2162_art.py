from pathlib import Path
from PIL import Image, ImageOps, ImageDraw
import math
import numpy as np
import cv2
P=Path(__file__).resolve().parents[1]/'assets/img'
R=Image.Resampling.LANCZOS
# Exact previous can silhouette, retained to leave every other crystal pixel unchanged.
def recolor_gem(can_source):
    path=P/'ui/power-metal.png'
    im=Image.open(path).convert('RGBA'); a=np.array(im)
    src=Image.open(can_source).convert('RGB'); v=np.array(src)
    chroma=(cv2.cvtColor(v,cv2.COLOR_RGB2HSV)[:,:,1]>40).astype(np.uint8)*255
    chroma=cv2.morphologyEx(chroma,cv2.MORPH_CLOSE,np.ones((9,9),np.uint8))
    contours,_=cv2.findContours(chroma,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_SIMPLE)
    silhouette=np.zeros_like(chroma);cv2.drawContours(silhouette,[max(contours,key=cv2.contourArea)],-1,255,-1)
    icon=src.convert('RGBA');icon.putalpha(Image.fromarray(cv2.GaussianBlur(silhouette,(3,3),0)));icon=icon.crop(icon.getbbox());icon=ImageOps.contain(icon,(175,209),R)
    x,y=166,101; w,h=icon.size
    mask=np.asarray(icon.getchannel('A'),dtype=float)/255
    region=a[y:y+h,x:x+w,:3].astype(float)
    luma=region@np.array([.2126,.7152,.0722])
    # Slate silver-blue palette sampled conceptually from the surrounding gemstone facets.
    stops=[0,55,105,155,205,255]
    palette=np.array([[26,32,58],[47,61,85],[81,101,121],[132,155,172],[189,210,220],[245,250,252]])
    target=np.stack([np.interp(luma,stops,palette[:,c]) for c in range(3)],axis=-1)
    a[y:y+h,x:x+w,:3]=np.rint(region*(1-mask[...,None])+target*mask[...,None]).astype('uint8')
    Image.fromarray(a).save(path)
    return mask.shape

# Each form uses ONLY its own waste class. No shared body, feet, or ornaments.
FORMS=(('can','tin','foodCan'),('mirror','teaFoil','plasticFilm'))
parts={}
for k in sum(FORMS,()):
    im=Image.open(P/f'monsters/stage03-{k}.png').convert('RGBA');parts[k]=im.crop(im.getbbox())
def part(k,w,h,angle=0,flip=False):
    im=ImageOps.contain(parts[k],(int(w),int(h)),R)
    if flip: im=ImageOps.mirror(im)
    return im.rotate(angle,Image.Resampling.BICUBIC,expand=True)
def pose(form,row,i):
    t=i/11; pulse=math.sin(math.pi*t); walk=math.sin(t*math.tau) if row==1 else 0
    strike=math.sin(math.pi*max(0,(t-.28)/.72)) if row==2 else 0
    charge=pulse if row in (3,4) else 0
    bob=-abs(walk)*5 if row==1 else -charge*8 if row==4 else 2*math.sin(t*math.tau) if row==0 else 0
    canvas=Image.new('RGBA',(400,400)); core,arm,aux=FORMS[form]
    def put(k,w,h,x,y,angle=0,flip=False):
        assert k in FORMS[form]
        a=part(k,w,h,angle,flip);canvas.alpha_composite(a,(round(x+40-a.width/2),round(y+40-a.height/2+bob)))
    # An integrated silhouette: crest, shoulders, broad torso, arms and legs.
    put(aux,148,142,161,100,-5)
    put(arm,88,90,119+5*walk,235-abs(walk)*4,-7-7*walk)
    put(aux,88,90,205-5*walk,235+abs(walk)*4,7+7*walk,True)
    put(arm,111,126,78-8*strike,152-21*charge,-12-16*strike+12*charge)
    put(aux,111,126,245+5*strike,152-24*charge,12+16*strike-12*charge,True)
    put(core,178,205,161,155,4*strike-3*charge)
    # Outer hands overlap torso margins rather than covering its face.
    put(arm,80,89,49-4*strike,188-12*charge,-8-15*strike)
    put(aux,80,89,271+3*strike,188-12*charge,8+15*strike,True)
    if row==5:canvas=canvas.rotate(3*pulse,Image.Resampling.BICUBIC,center=(200,318))
    # Keep the collision floor aligned and avoid cutting any animation frame.
    # Constant scale and common anchor across frames prevent size jitter.
    out=Image.new('RGBA',(320,320)); canvas=canvas.resize((360,360),R); out.alpha_composite(canvas,(-20,-8)); return out

def build():
    for form,name in enumerate(['boss03-atlas.png','boss03-general-atlas.png']):
        atlas=Image.new('RGBA',(3840,1920))
        for row in range(6):
            for i in range(12):atlas.alpha_composite(pose(form,row,i),(320*i,320*row))
        atlas.save(P/'bosses'/name,optimize=True)
        pose(form,0,0).save(P/'bosses'/('boss03.png' if form==0 else 'boss03-general.png'))
        pose(form,2,7).save(P/'bosses'/f'boss03-form{form+1}-preview.png')
if __name__=='__main__':
    import sys
    if len(sys.argv)>1:recolor_gem(sys.argv[1])
    build()
