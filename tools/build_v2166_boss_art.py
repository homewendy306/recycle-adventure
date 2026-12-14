"""Build both Boss costumes with matching silhouettes, rigging and animation frames."""
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps
from pathlib import Path
import math
P=Path(__file__).resolve().parents[1]/'assets/img/bosses'
N,S=12,320
REASSEMBLY_COLUMNS,REASSEMBLY_FRAMES=7,28
REASSEMBLY_WIDTH,REASSEMBLY_HEIGHT=448,364
REASSEMBLY_ORIGIN=(64,22)

# The painted source supplies only the interior armor regions. Each mask is
# drawn in cell coordinates around an existing armor piece, away from the face
# and outer edge. Offsets align the artwork to the original joints and feet.
ARMOR={
    1: ((4,7), (
        ((59,156),(82,144),(113,154),(128,175),(112,201),(87,213),(61,199)),
        ((115,143),(147,133),(183,135),(211,150),(206,179),(184,198),(144,205),(119,186)),
        ((201,149),(223,143),(249,152),(262,176),(258,202),(237,219),(208,214),(197,186)),
    )),
    2: ((3,5), (
        ((45,102),(75,92),(91,102),(93,126),(77,183),(62,199),(47,193),(46,171)),
        ((116,182),(136,176),(169,177),(184,191),(180,234),(154,245),(125,233)),
        ((175,153),(190,134),(221,130),(238,145),(249,170),(247,202),(220,225),(196,225),(182,205)),
    )),
    3: ((5,6), (
        ((48,148),(71,134),(103,141),(110,165),(99,199),(72,216),(49,210),(43,187)),
        ((201,162),(225,146),(248,147),(260,165),(258,199),(237,216),(207,212),(197,189)),
        ((116,214),(140,204),(178,203),(196,213),(195,237),(173,250),(137,247),(116,234)),
        ((135,78),(151,56),(188,58),(201,74),(197,100),(182,123),(147,131),(132,117)),
    )),
}

def add_parts(art, sheet, stage, general):
    (dx,dy),regions=ARMOR[stage]
    x=round((S-art.width)/2)
    y=278-art.height

    # Use the standalone registered cell rather than sampling neighboring art.
    tile_x,tile_y=(stage-1)*330,int(general)*320
    painted=sheet.crop((tile_x,tile_y,tile_x+S,tile_y+S))
    paint=painted.crop((x-dx,y-dy,x-dx+art.width,y-dy+art.height)).convert('RGBA')
    mask=Image.new('L',art.size)
    draw=ImageDraw.Draw(mask)
    for polygon in regions:
        draw.polygon([(u-x,v-y) for u,v in polygon],fill=255)
    result=Image.composite(paint,art,mask.filter(ImageFilter.GaussianBlur(4)))
    result.putalpha(art.getchannel('A'))
    return result

def form_art(base, general):
    # Keep the texture and silhouette while giving each form a distinct palette.
    mid, highlight = ('#b252e6', '#ffe4ff') if general else ('#16b897', '#dfffea')
    rgb = base.convert('RGB')
    palette = ImageOps.colorize(ImageOps.grayscale(rgb), '#171b31', highlight, mid, midpoint=126)
    art = Image.blend(rgb, palette, .78)
    art.putalpha(base.getchannel('A'))
    return art

def smoothstep(value):
    value=max(0,min(1,value))
    return value*value*(3-2*value)

def armor_layers(costume, regions):
    remaining=Image.new('L',(S,S),255)
    all_parts=Image.new('L',(S,S))
    pieces=[]
    for polygon in regions:
        mask=Image.new('L',(S,S))
        ImageDraw.Draw(mask).polygon(polygon,fill=255)
        mask=ImageChops.multiply(remaining,mask)
        remaining=ImageChops.subtract(remaining,mask)
        mask=mask.filter(ImageFilter.GaussianBlur(1.5))
        all_parts=ImageChops.lighter(all_parts,mask)
        piece=costume.copy()
        piece.putalpha(ImageChops.multiply(piece.getchannel('A'),mask))
        box=piece.getbbox()
        pieces.append((piece.crop(box),((box[0]+box[2])/2,(box[1]+box[3])/2)))
    return pieces,all_parts

def transition_body(body, mask):
    # Shadowed sockets on the inside of the old armor still have the same outline.
    sockets=ImageOps.colorize(ImageOps.grayscale(body),'#081723','#425367').convert('RGBA')
    carrier=Image.composite(sockets,body,mask)
    carrier.putalpha(body.getchannel('A'))
    return carrier

def scatter_piece(frame, piece, center, position, opacity):
    cx,cy=center
    side=1 if cx>=156 else -1
    dx=(cx-156)*.78+side*14
    dy=(cy-170)*.53-22
    # The plate tilts as it follows a short outward arc around the shoulder.
    angle=-side*25*position
    sprite=piece.rotate(angle,resample=Image.Resampling.BICUBIC,expand=True)
    if opacity<1:
        sprite.putalpha(sprite.getchannel('A').point(lambda a: round(a*opacity)))
    left=REASSEMBLY_ORIGIN[0]+cx+dx*position-sprite.width/2
    top=REASSEMBLY_ORIGIN[1]+cy+dy*position-19*math.sin(math.pi*position)-sprite.height/2
    frame.alpha_composite(sprite,(round(left),round(top)))

def build_reassembly(stage, costumes, forms, rings, stills):
    regions=ARMOR[stage][1]
    separated,masks=zip(*(armor_layers(costume,regions) for costume in costumes))
    carriers=[transition_body(body,mask) for body,mask in zip(forms,masks)]
    width,height=REASSEMBLY_WIDTH,REASSEMBLY_HEIGHT
    origin=REASSEMBLY_ORIGIN
    final_frame=REASSEMBLY_FRAMES-1
    sheet=Image.new('RGBA',(width*REASSEMBLY_COLUMNS,height*(REASSEMBLY_FRAMES//REASSEMBLY_COLUMNS)))

    for index in range(REASSEMBLY_FRAMES):
        progress=index/final_frame
        frame=Image.new('RGBA',(width,height))
        if index in (0,final_frame):
            frame.alpha_composite(stills[int(index==final_frame)],origin)
        else:
            shift=smoothstep((progress-.37)/.22)
            actor=Image.blend(rings[0],rings[1],shift)
            actor.alpha_composite(Image.blend(carriers[0],carriers[1],shift))
            frame.alpha_composite(actor,origin)
            for part,(piece,center) in enumerate(separated[0]):
                time=progress-.014*part
                distance=smoothstep(time/.40)
                fade=1-smoothstep((time-.27)/.19)
                if fade>0:
                    scatter_piece(frame,piece,center,distance,fade)
            for part,(piece,center) in enumerate(separated[1]):
                time=progress-.014*part
                distance=1-smoothstep((time-.46)/.39)
                fade=smoothstep((time-.36)/.21)
                if fade>0:
                    scatter_piece(frame,piece,center,distance,fade)
            edge=smoothstep((progress-.87)/.13)
            if edge>0:
                assembled=Image.new('RGBA',(width,height))
                assembled.alpha_composite(stills[1],origin)
                frame=Image.blend(frame,assembled,edge)
        sheet.paste(frame,((index%REASSEMBLY_COLUMNS)*width,(index//REASSEMBLY_COLUMNS)*height))

    sheet.save(P/f'boss{stage:02d}-reassembly.webp',lossless=True,method=5)

with Image.open(P/'boss-armor-source.webp') as source:
    armor_sheet=source.convert('RGB')

for stage in range(1,4):
    stem=f'boss{stage:02d}'
    original=Image.open(P/f'{stem}-source.webp').convert('RGBA')
    alpha=original.getchannel('A')
    box=alpha.point(lambda x:255 if x>10 else 0).getbbox()
    # Trim empty transparent margin, preserve all visible artwork.
    box=(max(0,box[0]-3),max(0,box[1]-3),min(original.width,box[2]+3),min(original.height,box[3]+3))
    base=original.crop(box)
    base.thumbnail((259,245),Image.Resampling.LANCZOS)
    costumes,forms,rings,stills=[],[],[],[]
    for general in (False,True):
        tag='-general' if general else ''
        atlas=Image.new('RGBA',(S*N,S*6))
        body=form_art(base,general)
        art_base=add_parts(body,armor_sheet,stage,general)
        color=(219,141,255) if general else (94,255,201)
        ring=Image.new('RGBA',(S,S));d=ImageDraw.Draw(ring)
        for bounds,opacity,width in [((36,251,284,288),190,4),((49,255,271,284),240,2)]:
            if general:
                for angle in range(0,360,60):
                    d.arc(bounds,angle,angle+40,fill=(*color,opacity),width=width)
            else:
                d.ellipse(bounds,outline=(*color,opacity),width=width)
        aura=Image.alpha_composite(ring.filter(ImageFilter.GaussianBlur(4)),ring)
        forms.append(Image.new('RGBA',(S,S)))
        forms[-1].alpha_composite(body,(round((S-body.width)/2),278-body.height))
        costumes.append(Image.new('RGBA',(S,S)))
        costumes[-1].alpha_composite(art_base,(round((S-art_base.width)/2),278-art_base.height))
        rings.append(aura)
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
                art=art_base.resize((round(art_base.width*sx),round(art_base.height*sy)),Image.Resampling.LANCZOS)
                art=art.rotate(angle,Image.Resampling.BICUBIC,expand=True)
                cell=aura.copy()
                x=round((S-art.width)/2+dx);y=round(278-art.height+dy)
                assert x>=0 and y>=0 and x+art.width<=S and y+art.height<=S,(stage,row,i,x,y,art.size)
                cell.alpha_composite(art,(x,y))
                atlas.alpha_composite(cell,(i*S,row*S))
                if row==0 and i==0:
                    cell.save(P/f'{stem}{tag}.png')
                    stills.append(cell)
        atlas.save(P/f'{stem}{tag}-atlas.png',compress_level=3)
    build_reassembly(stage,costumes,forms,rings,stills)
    if stage==3:
        for source,dest in [(f'{stem}.png',f'{stem}-form1-preview.png'),(f'{stem}-general.png',f'{stem}-form2-preview.png')]:
            (P/dest).write_bytes((P/source).read_bytes())
