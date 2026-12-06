"""Extend existing illustrated campus scenery and compose a second boss form.
Development only: requires Pillow and NumPy. No runtime dependencies.
"""
from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance, ImageDraw, ImageFilter
import numpy as np
ROOT=Path(__file__).resolve().parents[1]/'assets/img'
R=Image.Resampling.LANCZOS
# Retain each real-campus illustration in the center; side wings use its own peripheral foliage and paths.
for name,width in [('zhongzheng',3840),('hongdao',4160)]:
 src=Image.open(ROOT/f'backgrounds/cyvs-{name}-anime.jpg').convert('RGB');h=720
 center=src.resize((round(src.width*h/src.height),h),R);cw=center.width;left=(width-cw)//2;right=width-left-cw
 canvas=Image.new('RGB',(width,h));canvas.paste(center,(left,0))
 def wing(side,size):
  # Extend the visible tree-and-campus path, not the central sign or entrance.
  sw=round(cw*.22);edge=center.crop((0,0,sw,h) if side=='left' else (cw-sw,0,cw,h))
  tile=edge.resize((round(sw*1.23),h),R);tw=tile.width
  out=Image.new('RGB',(size,h));x=0;i=0
  while x<size:
   seg=tile if (i+(side=='right'))%2==0 else ImageOps.mirror(tile)
   out.paste(seg,(x,0));x+=tw;i+=1
  # Join the edge to the central original with a short gradient blending the actual edge artwork.
  blend=min(sw//2,120,size);stripe=edge.crop((0,0,blend,h) if side=='left' else (sw-blend,0,sw,h))
  if side=='left': stripe=ImageOps.mirror(stripe);pos=size-blend;mask=Image.linear_gradient('L').rotate(90).resize((blend,h))
  else: stripe=ImageOps.mirror(stripe);pos=0;mask=Image.linear_gradient('L').rotate(270).resize((blend,h))
  out.paste(stripe,(pos,0),mask)
  return out
 canvas.paste(wing('left',left),(0,0));canvas.paste(wing('right',right),(left+cw,0));canvas.save(ROOT/f'backgrounds/cyvs-{name}-panorama.jpg',quality=91,optimize=True)

# Build a genuinely different silhouette on every existing animation frame.
def tight(p):
 im=Image.open(ROOT/p).convert('RGBA');return im.crop(im.getbbox())
def sized(im,w,h):
 im=im.copy();im.thumbnail((w,h),R);return im
for n,parts in [(1,('monsters/tissue.png','monsters/wrapper.png')),(2,('monsters/stage02-wrapper.png','monsters/stage02-straw.png'))]:
 src=Image.open(ROOT/f'bosses/boss0{n}-atlas.png').convert('RGBA');out=Image.new('RGBA',src.size)
 core=tight(parts[0]);ornament=tight(parts[1]);
 for row in range(6):
  for col in range(12):
   frame=src.crop((col*320,row*320,(col+1)*320,(row+1)*320));bbox=frame.getbbox();l,t,r,b=bbox;cx=(l+r)//2;hh=b-t;ww=r-l
   # General-trash form: violet/charcoal body plus large recognizable waste armor and face.
   arr=np.asarray(frame).copy();rgb=arr[:,:,:3].astype(float);lum=rgb[:,:,0]*.299+rgb[:,:,1]*.587+rgb[:,:,2]*.114
   rgb[:,:,0]=lum*.85+25;rgb[:,:,1]=lum*.65+16;rgb[:,:,2]=lum*.95+32;arr[:,:,:3]=np.clip(rgb,0,255).astype('uint8');body=Image.fromarray(arr)
   armor=sized(ornament,int(ww*.51),int(hh*.52));core2=sized(core,int(ww*.68),int(hh*.64));
   # Preserve original moving fists, feet and per-frame anchor; add two large shoulder shapes and central trash face.
   body.alpha_composite(armor,(max(1,l-5),max(1,t+int(hh*.09))));body.alpha_composite(ImageOps.mirror(armor),(min(319-armor.width,r-armor.width+5),max(1,t+int(hh*.09))))
   body.alpha_composite(core2,(cx-core2.width//2,max(1,t+int(hh*.12))));out.alpha_composite(body,(col*320,row*320))
 out.save(ROOT/f'bosses/boss0{n}-general-atlas.png',optimize=True)
