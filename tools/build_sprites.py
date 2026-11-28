from pathlib import Path
from PIL import Image
import cairosvg, io, math
ROOT=Path(__file__).resolve().parents[1]/'assets'/'img'
C=160
clips=[('idle',8,8),('walk',12,18),('jump',8,16),('crouch',6,18),('attack',10,30),('skill',12,24),('dash',8,30),('hurt',6,20)]
D='''<defs><linearGradient id="hair" x2=".3" y2="1"><stop stop-color="#6b4738"/><stop offset=".48" stop-color="#3d2930"/><stop offset="1" stop-color="#211f30"/></linearGradient><linearGradient id="skin" x2=".3" y2="1"><stop stop-color="#fff1d7"/><stop offset=".7" stop-color="#f6c5a4"/><stop offset="1" stop-color="#d68f7c"/></linearGradient><linearGradient id="coat" x2=".4" y2="1"><stop stop-color="#f6fff2"/><stop offset=".38" stop-color="#8ee2bc"/><stop offset="1" stop-color="#278b83"/></linearGradient><linearGradient id="pants" x2=".4" y2="1"><stop stop-color="#64788f"/><stop offset="1" stop-color="#26354d"/></linearGradient><linearGradient id="shoe" x2=".4" y2="1"><stop stop-color="#fcf7e6"/><stop offset=".55" stop-color="#d8e7e1"/><stop offset="1" stop-color="#739ba4"/></linearGradient><linearGradient id="eye" x2="0" y2="1"><stop stop-color="#172d3b"/><stop offset=".5" stop-color="#357f73"/><stop offset="1" stop-color="#a9ed9c"/></linearGradient><linearGradient id="bag" x2=".5" y2="1"><stop stop-color="#ffda8d"/><stop offset="1" stop-color="#ac623d"/></linearGradient></defs>'''
def svg(body,w=160,h=160,defs=D): return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{defs}{body}</svg>'
def raster(s): return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=s.encode()))).convert('RGBA')
def path(d,fill,stroke='#303047',sw=1.8): return f'<path d="{d}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"/>'
def ellipse(x,y,rx,ry,fill,stroke='none',sw=1):return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{fill}" stroke="{stroke}" stroke-width="{sw}"/>'
def group(s,x=0,y=0,a=0):return f'<g transform="translate({x} {y}) rotate({a})">{s}</g>'
def limb(a,b,c,far=False):
    x,y=a; u,v=b; q,r=c; col='#496478' if far else 'url(#pants)';return path(f'M{x-7} {y} Q{u-8} {v} {q-6} {r} L{q+7} {r+1} Q{u+9} {v} {x+7} {y}Z',col)+group(path('M-8 -5Q-11 2 -8 5L12 5Q18 3 14 -2L5 -6L-5 -7Z','url(#shoe)')+path('M-8 3L13 3','none','#4c6c77',1.2)+path('M0 -4L5 -2M4 -5L9 -3','none','#fff',1.4),q,r)
def arm(a,b,c,far=False):
    x,y=a;u,v=b;q,r=c
    return path(f'M{x-6} {y-4} Q{u-8} {v-5} {q-5} {r-4} L{q+6} {r+3} Q{u+8} {v+6} {x+8} {y+5}Z','#58a79e' if far else 'url(#coat)')+ellipse(q,r,6,6,'url(#skin)','#694e51',1.3)+path(f'M{q-2} {r+2}q4 2 6 -1','none','#bf887c',.8)
def hero_pose(state,i,n):
    t=i/(n-1); wave=math.sin(2*math.pi*i/n); bob=0; lean=0; hip=0; blink=state=='idle' and i==6; crouch=0
    feet=[(-10,0),(12,0)]; knees=[(-10,-14),(10,-14)]; hand=(26,-22); elbow=(18,-25); backhand=(-20,-18); backel=(-16,-24)
    if state=='idle': bob=-1.5*(1+wave);hand=(25,-23+wave*2)
    if state=='walk':
        bob=-abs(wave)*3; s=math.sin(2*math.pi*i/n); feet=[(-12+s*17,-max(0,s)*9),(12-s*17,-max(0,-s)*9)]; knees=[(-9+s*8,-15),(9-s*8,-15)];hand=(22-s*9,-20);elbow=(15-s*5,-25);backhand=(-18+s*9,-21);lean=5
    if state=='jump': bob=-2;feet=[(-14,-3-t*4),(16,-8+5*t)];knees=[(-18,-17),(17,-21)];hand=(29,-35+10*t);elbow=(15,-31);lean=-5+10*t
    if state=='crouch': crouch=min(1,t*2)*15;feet=[(-17,0),(17,0)];knees=[(-23,-8),(24,-9)];hand=(29,-12);elbow=(16,-15);lean=11
    if state in ('attack','skill'):
        # Wind-up, contact, follow-through, return; hand anchor exported for weapons.
        poses=[(-18,-43,-12),(-24,-47,-17),(-12,-53,-12),(18,-48,3),(39,-35,14),(43,-29,15),(36,-25,11),(28,-21,7),(24,-23,2),(25,-23,0)]
        if state=='skill': poses=[(-20,-39,-12),(-25,-44,-17),(-23,-51,-18),(-7,-57,-10),(20,-55,0),(45,-43,14),(51,-31,18),(45,-25,16),(36,-23,12),(29,-22,8),(26,-23,3),(25,-23,0)]
        hx,hy,lean=poses[i]; hand=(hx,hy);elbow=(hx*.55,hy*.60-9);backhand=(-19,-20);feet=[(-17,0),(19,0)];knees=[(-15,-14),(15,-14)];bob=-math.sin(t*math.pi)*2
    if state=='dash': lean=23;bob=-2;feet=[(-22,-3),(9,-5)];knees=[(-16,-16),(10,-19)];hand=(17,-27);elbow=(8,-31);backhand=(-30,-16);backel=(-19,-25)
    if state=='hurt': lean=-15+10*t;bob=-math.sin(t*math.pi)*3;hand=(19,-36);elbow=(10,-33);backhand=(-24,-28);backel=(-16,-32)
    return bob,lean,crouch,feet,knees,hand,elbow,backhand,backel,blink
anchors={}; atlas=Image.new('RGBA',(C*12,C*8))
for row,(state,n,fps) in enumerate(clips):
    anchors[state]=[]
    for i in range(n):
        bob,lean,crouch,feet,knees,hand,elbow,bh,be,blink=hero_pose(state,i,n)
        # Feet anchored to ground at (80,143); body is independently tilted for expressive motion.
        base=143; root=base+bob+crouch; hipy=-24-crouch*.1
        legs=limb((-7,hipy+bob+crouch),knees[0],feet[0],True)+limb((7,hipy+bob+crouch),knees[1],feet[1])
        body=arm((-10,-39),be,bh,True)
        body+=path('M-17 -44Q-30 -45 -30 -25L-27 -14Q-19 -9 -12 -18L-9 -37Z','url(#bag)')+path('M-26 -36L-15 -35L-16 -23L-26 -24Z','#d18f50','#784d42',1.2)+ellipse(-20,-30,2,2,'#ffebae')
        body+=path('M-12 -43L8 -45Q20 -41 20 -30L17 -19Q4 -14 -15 -20L-19 -32Z','url(#coat)')+path('M-12 -42L-3 -35L7 -43L13 -38L4 -30L-5 -31Z','#fff5d7','#416f70',1.1)+path('M-3 -34L1 -20','none','#28696b',1.4)+path('M-14 -23L16 -23L16 -19Q2 -15 -15 -19Z','#368d86','#366c70',1.2)+path('M-12 -33L-8 -23','none','#e3fff1',1.6)+path('M9 -32l5 2l-4 5l-3 -3Z','#f6d075','#7a7953',.8)
        body+=arm((12,-38),elbow,hand)
        # Large, hand-drawn chibi head with layered hair, rim light, expressive eyes.
        head=path('M-28 -72Q-34 -99 -11 -108Q17 -116 35 -93L37 -73L28 -56L-25 -57Z','url(#hair)')
        head+=ellipse(-24,-68,7,9,'url(#skin)','#724e4f',1.4)+path('M-26 -71q-5 4 1 7','none','#c58a77',1.3)
        head+=path('M-24 -89Q-16 -104 9 -101Q31 -99 35 -82L34 -67Q32 -53 15 -49Q-3 -45 -17 -55Q-25 -61 -25 -72Z','url(#skin)','#6b4b4a',1.6)
        head+=path('M-29 -77Q-38 -91 -25 -106Q-15 -119 5 -115L1 -121Q18 -118 24 -111Q41 -108 41 -92L46 -87L36 -81L33 -91L26 -85L20 -98L13 -84L8 -95L-1 -82L-4 -94L-17 -78L-17 -90L-25 -75Z','url(#hair)','#302a3a',2)
        head+=path('M-27 -97Q-13 -114 9 -110M4 -113Q23 -111 32 -98','none','#a87756',2.4)+path('M-19 -101Q-8 -107 1 -107M22 -104L28 -99','none','#d79d6b',1.2)
        head+=path('M-8 -108L-4 -117L6 -116L10 -109Z','#e5b966','#6b4d43',1.4)+path('M-4 -115L4 -115','none','#fff3a8',1)
        for ex,ey,rx in [(4,-76,6),(25,-76,5.2)]:
            if blink or (state=='hurt' and i<2): head+=path(f'M{ex-rx} {ey}q{rx} 6 {rx*2} 0','none','#473646',2)
            else:
                head+=ellipse(ex,ey,rx,10,'#fffaf1','#543a40',1.2)+ellipse(ex+1.4,ey+.7,rx*.68,8,'url(#eye)')+ellipse(ex+2,ey-2,rx*.37,5,'#17283b')+ellipse(ex-.3,ey-4,2.2,2.7,'#fff')+ellipse(ex+3,ey+4,1.2,1.4,'#d6ffb7')+path(f'M{ex-rx-1} {ey-6}q{rx} -6 {rx*2+1} -1','none','#493241',2)
        head+=ellipse(-5,-63,5,2.5,'#efa29c')+ellipse(29,-64,3,2,'#efa29c')+path('M16 -66l2 2','none','#b77d6b',1)+path('M12 -57Q18 -53 23 -58','none','#9a514b',1.6)
        if state in ('attack','skill') and 3<=i<=6: head+=path('M12 -58Q19 -61 24 -58Q20 -51 12 -58Z','#923f43','#6b3e45',1)
        body+=group(head,0,0,-lean*.35)
        # scarf tails (behind head / shoulder)
        body+=path('M-14 -48Q-26 -45 -31 -39L-24 -38L-30 -30Q-14 -32 -8 -43Z','#e8ab56','#7a5942',1.2)+path('M-17 -47Q0 -43 13 -47L11 -41Q-2 -37 -16 -41Z','#f9c66b','#936647',1.2)
        art=group(legs,80,base)+group(body,80,root,lean)
        # Transform hand by same body rotation, store relative to foot origin.
        rad=math.radians(lean); hx=hand[0]*math.cos(rad)-hand[1]*math.sin(rad);hy=hand[0]*math.sin(rad)+hand[1]*math.cos(rad)+bob+crouch
        anchors[state].append([round(hx,2),round(hy,2)])
        atlas.alpha_composite(raster(svg(art)),(i*C,row*C))
(ROOT/'player').mkdir(exist_ok=True);atlas.save(ROOT/'player'/'hero-atlas.png',optimize=True)
# Weapon art, with real item silhouettes, not emoji. All weapons point right in neutral frame.
W={
'newspaper':path('M12 17L48 10L55 43L20 51Z','#fcf2d9','#665f61',2)+path('M20 23L45 18M21 29L47 24M23 35L48 30M24 41L40 38','none','#9a9588',2)+path('M12 17L20 51L13 46L6 21Z','#cdc5b3'),
'cardboard':path('M9 20L32 9L55 20L54 48L31 58L9 45Z','#d7a16c','#735345',2)+path('M9 20L31 31L55 20M31 31V58','none','#80573c',2)+path('M25 12L47 23L40 27L17 17Z','#f1d6a0','none')+path('M31 31L39 27V38L31 42Z','#f1d6a0','none'),
'tissue':path('M8 35L13 20L25 24L34 9L42 23L55 25L58 43L43 53L28 49L16 56L7 45Z','#f5eee3','#a99b91',2)+path('M13 35L28 39L34 22M28 39L43 44L51 35M20 25L25 30','none','#c7b9ad',2),
'straw':path('M8 50L39 19L46 19L55 7L60 11L49 25L43 25L13 55Z','#eec4d2','#a85f7b',1.8)+path('M13 48L40 22','none','#fff0f2',2),
'bottle':path('M7 31Q8 22 19 22L25 17L44 17L49 22L57 22L57 41L49 41L44 46L25 46L19 41Q8 41 7 35Z','#91d8eb','#337a9f',2)+path('M55 22H62V41H55Z','#398ebc','#2a638e',1.5)+path('M14 27L43 23M14 36L43 41','none','#e8ffff',2)+path('M27 19V44L39 44V19Z','#c8f1b7','#73b8a1',1),
'shampoo':path('M8 20Q8 13 18 13H42Q51 13 51 23V45Q51 54 42 54H18Q8 54 8 45Z','#c9abed','#76619d',2)+path('M49 24H58V43H49Z','#514c7d')+path('M58 25L63 25V31H58Z','#514c7d')+ellipse(28,34,12,10,'#f8e0f8','#a38cc2')+path('M16 19L16 43','none','#f7e5ff',2),
'can':path('M13 13L49 13L53 51L10 51Z','#db6865','#8e454a',2)+ellipse(31,13,18,6,'#e0e7e8','#74848c',1.6)+ellipse(31,51,21,5,'#b3c0c4','#74848c',1.4)+ellipse(34,13,6,2,'#6f8088')+path('M14 42L46 23','none','#ffe3cb',7)+path('M16 20V36','none','#ffa4a0',2),
 'tin':path('M10 15H54V49H10Z','#9eb9be','#5d777f',2)+ellipse(32,15,22,7,'#e2edee','#718a8d',1.5)+ellipse(32,49,22,6,'#94adb2','#617b80',1.5)+path('M13 25H51M13 32H51M13 39H51','none','#d9edef',2),
 'glassBottle':path('M7 24Q8 17 19 17H38L47 25H58V39H47L38 47H19Q8 47 7 40Z','#65af83','#356d60',2)+path('M57 23H62V41H57Z','#b3d7a1','#467b68')+path('M13 25L36 22M14 40L35 42','none','#cff4b7',2)+path('M24 19V45H38V19Z','#f0e1a9','#769c77',1),
 'jam':path('M13 12H51L56 21V50Q32 57 8 50V21Z','#ba8cc5','#725c93',2)+path('M8 10H56V21H8Z','#d4be74','#997e53',1.5)+path('M15 29Q32 24 49 29V44Q32 49 15 44Z','#f8e5cb','#b998af',1.2)+ellipse(32,36,7,5,'#a95a86')+path('M12 24V45','none','#f4dcf8',2),
 'banana':path('M33 8L39 12L33 22Q44 23 58 15Q57 34 37 37Q45 51 58 52Q39 63 26 45Q17 56 6 48Q18 35 21 25L28 16Z','#f6ce55','#a37838',2)+path('M32 24Q31 39 26 45M33 24Q45 30 55 20','none','#fff4a0',2),
 'orange':path('M8 33Q10 8 34 9Q57 11 56 36Q48 53 28 53L13 44L32 33L47 30Q47 19 35 20Q22 18 19 32Z','#f5a747','#b36b36',2)+path('M13 27Q23 12 36 15','none','#ffe0a1',3),
 'lunch':path('M6 26L15 15L53 13L59 23L56 47L46 54L13 50Z','#fff0cf','#ae997c',2)+path('M6 26L44 31L59 23M44 31L46 54','none','#b4a28c',1.8)+path('M15 18L48 16L52 21L19 24Z','#fff9e9','#dbccb0',1),
 'paperCup':path('M13 16H51L46 54H19Z','#f5e7cd','#9f8a75',2)+ellipse(32,16,20,7,'#fdf6e7','#9f8a75',1.5)+ellipse(32,16,15,4,'#ac9683')+path('M17 30H48L46 42H19Z','#8ac8aa','#6e9f8e',1)
}
(ROOT/'weapons').mkdir(exist_ok=True)
for k,v in W.items(): raster(svg(v,64,64,defs='')).save(ROOT/'weapons'/f'{k}.png')
# VFX: 7 material families, 12 frames each, plus impact row. Shaded animated silhouettes and debris.
colors=[('#75d7ff','#2087c9','#e9ffff'),('#e5d8a5','#aa8e54','#fff8dc'),('#ffb76a','#c76a3e','#fff1b8'),('#8feac2','#419a8e','#e7fff0'),('#ffcf60','#e29435','#fff3b4'),('#c6a7ed','#8260b0','#fbebff'),('#e8e2d8','#a69f9b','#fffaf1'),('#fff3ac','#ed9d57','#ffffff')]
F=192; effects=Image.new('RGBA',(F*12,F*8));
for row,(light,dark,white) in enumerate(colors):
 for i in range(12):
    t=i/11; fade=min(1,(1-t)*3.6); scale=.48+.65*math.sin(t*math.pi*.8); a=[]
    if row==7:
        for j in range(8):
            angle=j*45+i*8; r=10+50*t; x=96+math.cos(math.radians(angle))*r; y=96+math.sin(math.radians(angle))*r
            a.append(group(path('M-15 0L-3 -4L0 -16L4 -4L15 0L4 4L0 16L-3 4Z',white,dark,1),x,y,angle))
        a.append(ellipse(96,96,9+25*t,9+25*t,'none',light,5*(1-t)+1))
    elif row in (0,3):
        # Expanding compressed-air / glass resonance sprite; layered filled crescents.
        for j in range(3):
            x=38+j*28+t*15; y=96+(j-1)*9; r=22+j*6+12*t
            a.append(path(f'M{x-r} {y-r}Q{x+r*1.6} {y-r*.7} {x+r*1.1} {y}Q{x+r*1.6} {y+r*.7} {x-r} {y+r}Q{x+r*.4} {y} {x-r} {y-r}Z',light,dark,1.6))
            a.append(path(f'M{x-r*.5} {y-r*.65}Q{x+r*.9} {y-r*.35} {x+r*.5} {y}Q{x+r*.9} {y+r*.35} {x-r*.5} {y+r*.65}Q{x+r*.2} {y} {x-r*.5} {y-r*.65}Z',white,'none'))
    elif row in (1,4,5,6):
        # recognizable flying material fragments, layered afterimages.
        for j in range(4):
            x=40+j*30; y=96+math.sin(j*2+i*.7)*22; angle=i*29+j*36
            if row==1: shape=path('M-21 -13L18 -15L23 12L-15 16Z',white,dark,1.8)+path('M-13 -7L12 -8M-11 0L14 -1M-9 7L8 6','none',dark,1.2)
            elif row==4: shape=path('M-21 -12Q-8 14 20 -16Q19 18 -6 17Q-20 9 -21 -12Z',light,dark,2)+path('M-15 -5Q0 11 15 -6','none',white,2)
            elif row==5: shape=path('M-21 -13L18 -13L22 14L-16 17Z',light,dark,2)+path('M-17 -8L14 -9L17 5L-14 7Z',white,'none')
            else: shape=path('M-20 -8L-10 -18L1 -11L13 -17L21 -1L13 15L-6 12L-19 16Z',white,dark,1.4)+path('M-12 -4L1 5L12 -4','none',dark,1.2)
            a.append(group(shape,x,y,angle))
    else:
        # Metal punch: thick curved impact arc, filled star and metallic shards.
        angle=-55+t*100
        a.append(group(path('M-66 18Q-26 -79 64 -44Q14 -38 1 9Q-22 56 -66 18Z',dark,'none')+path('M-59 13Q-21 -65 64 -44Q-3 -29 -8 8Q-26 40 -59 13Z',light,'none')+path('M-41 3Q-10 -51 43 -43Q4 -26 -13 10Z',white,'none'),96,96,angle))
        for j in range(4):a.append(group(path('M-12 0L-2 -5L0 -15L4 -4L12 0L4 4L0 15L-3 4Z',white,dark,1),115+math.cos(j*2+t)*32,96+math.sin(j*2+t)*40,j*25))
    for j in range(6):
        x=96+math.cos(j*2.4+t*2)*(30+42*t);y=96+math.sin(j*2.4+t*2)*(20+35*t)
        a.append(group(path('M-5 0L0 -3L5 0L0 3Z',white,dark,.6),x,y,j*31+i*12))
    body=f'<g opacity="{fade}" transform="translate(96 96) scale({scale}) translate(-96 -96)">'+''.join(a)+'</g>'
    effects.alpha_composite(raster(svg(body,F,F,defs='')),(i*F,row*F))
(ROOT/'effects').mkdir(exist_ok=True);effects.save(ROOT/'effects'/'attack-atlas.png',optimize=True)
import json
(ROOT/'player'/'anchors.json').write_text(json.dumps(anchors,ensure_ascii=False),encoding='utf8')
# Static montage useful for inspecting atlas cells.
print('hero',atlas.size,'fx',effects.size)
