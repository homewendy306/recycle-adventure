"""Build the six atlas variants from the three supplied, unredrawn WebP images."""
from PIL import Image, ImageDraw, ImageFilter
from pathlib import Path
import math
P=Path(__file__).resolve().parents[1]/'assets/img/bosses'
N,S=12,320
for stage in range(1,4):
    stem=f'boss{stage:02d}'
    original=Image.open(P/f'{stem}-source.webp').convert('RGBA')
    alpha=original.getchannel('A')
    box=alpha.point(lambda x:255 if x>10 else 0).getbbox()
    # Trim empty transparent margin, preserve all visible artwork.
    box=(max(0,box[0]-3),max(0,box[1]-3),min(original.width,box[2]+3),min(original.height,box[3]+3))
    base=original.crop(box)
    base.thumbnail((259,245),Image.Resampling.LANCZOS)
    for general in (False,True):
        tag='-general' if general else ''
        atlas=Image.new('RGBA',(S*N,S*6))
        color=(211,115,255) if general else (95,242,143)
        for row in range(6):
            for i in range(N):
                t=i/N if row<2 else i/(N-1)
                wave=math.sin(t*math.tau); pulse=math.sin(math.pi*t)
                sx=sy=1; angle=dx=dy=0
                if row==0: sx=1-.012*wave;sy=1+.016*wave
                elif row==1: dy=-5*abs(wave);angle=2.5*wave;sx=1+.015*wave
                elif row==2: angle=-5*math.sin(math.pi*min(1,t/.45)) if t<.45 else 8*math.sin(math.pi*(t-.45)/.55);dx=-12*math.sin(math.pi*(t-.45)/.55) if t>.45 else 5*pulse;sy=1-.035*pulse
                elif row==3: angle=5*wave;dy=-8*pulse;sx=1+.035*pulse
                elif row==4: dy=-13*pulse;sx=1+.045*pulse;sy=1+.04*pulse;angle=3*wave
                elif row==5: dx=9*pulse;angle=-6*pulse;sy=1-.06*pulse;sx=1+.025*pulse
                art=base.resize((round(base.width*sx),round(base.height*sy)),Image.Resampling.LANCZOS)
                art=art.rotate(angle,Image.Resampling.BICUBIC,expand=True)
                cell=Image.new('RGBA',(S,S))
                ring=Image.new('RGBA',(S,S));d=ImageDraw.Draw(ring)
                d.ellipse((36,251,284,288),outline=(*color,140),width=4)
                d.ellipse((49,255,271,284),outline=(*color,220),width=2)
                cell.alpha_composite(ring.filter(ImageFilter.GaussianBlur(4)))
                cell.alpha_composite(ring)
                x=round((S-art.width)/2+dx);y=round(278-art.height+dy)
                assert x>=0 and y>=0 and x+art.width<=S and y+art.height<=S,(stage,row,i,x,y,art.size)
                cell.alpha_composite(art,(x,y))
                atlas.alpha_composite(cell,(i*S,row*S))
                if row==0 and i==0: cell.save(P/f'{stem}{tag}.png')
        atlas.save(P/f'{stem}{tag}-atlas.png',compress_level=3)
    if stage==3:
        for source,dest in [(f'{stem}.png',f'{stem}-form1-preview.png'),(f'{stem}-general.png',f'{stem}-form2-preview.png')]:
            (P/dest).write_bytes((P/source).read_bytes())
