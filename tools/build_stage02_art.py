from pathlib import Path
from PIL import Image, ImageOps, ImageEnhance
import cairosvg, math, io
P=Path(__file__).resolve().parents[1]/'assets/img'
def svg(body,w=320,h=320):return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{body}</svg>'
def render(body,w=320,h=320):return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg(body,w,h).encode()))).convert('RGBA')
def write_item(name,body): (P/'garbage'/f'{name}.svg').write_text(svg(body))
D='''<defs><linearGradient id="blue"><stop stop-color="#237c9b"/><stop offset=".24" stop-color="#a1f5f1"/><stop offset=".48" stop-color="#e4ffff"/><stop offset=".8" stop-color="#48b1c3"/><stop offset="1" stop-color="#266882"/></linearGradient><linearGradient id="green"><stop stop-color="#2a6654"/><stop offset=".35" stop-color="#a3e3a6"/><stop offset="1" stop-color="#397e6b"/></linearGradient><linearGradient id="pink"><stop stop-color="#98537e"/><stop offset=".35" stop-color="#ffd1d8"/><stop offset="1" stop-color="#c86998"/></linearGradient><linearGradient id="metal" x2="0" y2="1"><stop stop-color="#7e9aa9"/><stop offset=".5" stop-color="#e5edf2"/><stop offset="1" stop-color="#344e60"/></linearGradient></defs>'''
# Bottle silhouette is an original vector illustration, also used in the educational item card.
def bottle(fill='blue',label='#156e87'):
 return f'''<path d="M130 51 L190 51 L190 76 Q190 92 213 111 Q230 127 230 153 L230 265 Q230 289 210 292 L110 292 Q90 289 90 265 L90 153 Q90 127 107 111 Q130 92 130 76Z" fill="url(#{fill})" stroke="#224352" stroke-width="6" stroke-linejoin="round"/><rect x="124" y="29" width="72" height="29" rx="8" fill="{label}" stroke="#244556" stroke-width="5"/><path d="M138 35V50 M149 35V50 M160 35V50 M171 35V50 M182 35V50" stroke="#b6e6e5" stroke-width="3" opacity=".7"/><path d="M112 134Q106 167 109 211M119 105L133 82" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".7"/><path d="M96 224 Q160 234 224 224 M96 243Q160 254 224 243 M102 264Q160 272 218 264" fill="none" stroke="#367f9c" stroke-width="4" opacity=".8"/><rect x="94" y="151" width="132" height="65" rx="8" fill="{label}" stroke="#def7ef" stroke-width="3"/><path d="M98 190 Q132 166 165 184T223 181V210H98Z" fill="#9cdbba"/><path d="M142 183Q161 155 180 183Q161 201 142 183Z" fill="#e3fff3"/>'''
def shampoo():return '''<rect x="132" y="31" width="56" height="27" rx="5" fill="#704c79" stroke="#40374f" stroke-width="5"/><path d="M129 54Q129 77 109 92Q84 112 83 156L80 254Q80 288 111 292H209Q240 288 240 254L237 156Q236 112 211 92Q191 77 191 54Z" fill="url(#pink)" stroke="#503c58" stroke-width="6"/><path d="M109 116L103 165" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".65"/><rect x="99" y="156" width="122" height="83" rx="16" fill="#faf0d8" stroke="#bb829a" stroke-width="4"/><path d="M160 169Q188 203 160 222Q132 203 160 169Z" fill="#b976ad"/>'''
def detergent():return '''<path d="M118 67L178 67Q219 69 233 105L250 245Q251 286 216 292H108Q72 291 71 254L85 121Q89 89 118 67Z" fill="url(#green)" stroke="#294e46" stroke-width="6"/><rect x="119" y="34" width="66" height="38" rx="8" fill="#e4bb62" stroke="#6b653f" stroke-width="5"/><path d="M191 99Q223 101 228 135L232 162Q209 163 201 145Z" fill="#f4f5e8" stroke="#376f5e" stroke-width="5"/><rect x="90" y="176" width="142" height="74" rx="12" fill="#e8f6ce" stroke="#7eae70" stroke-width="4"/><path d="M136 227Q124 188 185 188Q183 237 136 227Z" fill="#419b68"/>'''
def cup():return '''<path d="M75 83L245 83L221 265Q217 288 197 290H123Q103 288 99 265Z" fill="url(#blue)" stroke="#285467" stroke-width="6"/><ellipse cx="160" cy="83" rx="88" ry="22" fill="#d1f6f6" stroke="#315b72" stroke-width="5"/><ellipse cx="160" cy="83" rx="69" ry="12" fill="#386f82"/><path d="M103 111L117 241" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".7"/><path d="M99 151L231 151L221 215L109 215Z" fill="#69ac91" stroke="#d7f5df" stroke-width="3"/><path d="M139 183Q161 151 181 183Q161 205 139 183Z" fill="#e1ffe6"/>'''
def straw():return '''<path d="M110 272L180 94L222 49" fill="none" stroke="#7d4553" stroke-width="35" stroke-linecap="round" stroke-linejoin="round"/><path d="M110 272L180 94L222 49" fill="none" stroke="#eeb5ab" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/><path d="M108 269L176 91L220 46" fill="none" stroke="#fff0d8" stroke-width="7" stroke-linecap="round"/><path d="M167 103L190 112M174 89L196 99M183 79L203 90" stroke="#ad6874" stroke-width="3"/>'''
items={'bottle':bottle(),'shampoo':shampoo(),'detergent':detergent(),'plasticCup':cup(),'straw':straw()}
for k,v in items.items():write_item(k,D+v)
face='''<rect x="105" y="136" width="110" height="62" rx="27" fill="#182d3d" stroke="#42758b" stroke-width="5"/><ellipse cx="132" cy="164" rx="13" ry="17" fill="#e4ff9b"/><ellipse cx="187" cy="164" rx="13" ry="17" fill="#e4ff9b"/><ellipse cx="136" cy="164" rx="5" ry="10" fill="#284b4c"/><ellipse cx="191" cy="164" rx="5" ry="10" fill="#284b4c"/><path d="M151 183Q160 190 169 183" fill="none" stroke="#a9e4c4" stroke-width="4" stroke-linecap="round"/>'''
for k in ['bottle','shampoo','plasticCup','straw']:
 body=items[k] if k!='straw' else '<path d="M111 104L174 38L200 60L152 117" stroke="#8e4e60" stroke-width="30" fill="none" stroke-linejoin="round"/><rect x="83" y="108" width="155" height="165" rx="48" fill="url(#pink)" stroke="#563d57" stroke-width="6"/>'
 limb='''<path d="M100 202L57 222L41 194M220 202L264 222L279 194" fill="none" stroke="#234352" stroke-width="27" stroke-linecap="round"/><path d="M100 202L57 222L41 194M220 202L264 222L279 194" fill="none" stroke="#83c5c0" stroke-width="17" stroke-linecap="round"/><path d="M120 268L105 300H139L151 268M200 268L215 300H181L169 268" fill="#3b6071" stroke="#243c4a" stroke-width="6" stroke-linejoin="round"/>'''
 im=render(D+limb+f'<g transform="translate(32 5) scale(.8)">{body}</g>'+face);im.save(P/'monsters'/f'{k}.png')
# Boss: independent articulated forearms, bottle torso and cap helmet.
def boss_pose(row,i):
 t=i/11;pulse=math.sin(math.pi*t);wave=math.sin(2*math.pi*t);a=b=0;dy=0;lean=0
 if row==0:dy=-2*wave
 elif row==1:dy=-8*abs(wave);lean=4*wave;a=12*wave;b=-a
 elif row==2:a=-44*pulse;lean=-8*pulse
 elif row==3:a=-42*pulse;b=42*pulse;dy=-5*pulse
 elif row==4:a=-65*pulse;b=65*pulse;dy=-13*pulse
 elif row==5:lean=9*pulse;dy=3*pulse
 arm='''<path d="M52 151Q26 151 20 182L14 222Q14 244 35 253L62 253Q77 244 77 224L83 166Z" fill="url(#blue)" stroke="#203f50" stroke-width="6"/><rect x="16" y="205" width="60" height="51" rx="15" fill="#26849a" stroke="#224352" stroke-width="5"/><path d="M26 217H65M26 229H65" stroke="#8bdddb" stroke-width="4"/>'''
 feet='''<path d="M107 251L91 289Q87 305 105 308H140L150 270M213 251L229 289Q233 305 215 308H180L170 270" fill="url(#metal)" stroke="#203b4d" stroke-width="7"/><path d="M99 294H136M184 294H221" stroke="#9cf2de" stroke-width="5"/>'''
 core=f'''<g transform="translate(18 -6) scale(.89)">{bottle('blue','#1d728a')}</g><path d="M88 113L117 98L133 119L121 144L87 144ZM232 113L203 98L187 119L199 144L233 144Z" fill="url(#metal)" stroke="#244457" stroke-width="5"/><path d="M93 217L160 235L227 217L218 259L160 277L102 259Z" fill="#2b7488" stroke="#244457" stroke-width="5"/><circle cx="160" cy="248" r="15" fill="#8bffce" stroke="#255e68" stroke-width="5"/>{face}<path d="M123 143L145 151M197 143L175 151" stroke="#c3eae0" stroke-width="5" stroke-linecap="round"/>'''
 return D+feet+f'<g transform="translate(0 {dy}) rotate({lean} 160 270)"><g transform="rotate({a} 70 155)">{arm}</g><g transform="translate(320 0) scale(-1 1) rotate({b} 70 155)">{arm}</g>{core}</g>'
atlas=Image.new('RGBA',(3840,1920));
for row in range(6):
 for i in range(12):atlas.alpha_composite(render(boss_pose(row,i)),(i*320,row*320))
atlas.save(P/'bosses/boss02-atlas.png',optimize=True);render(boss_pose(0,0)).save(P/'bosses/boss02.png')
# Recolor existing attack silhouettes to a cyan plastic-energy palette (retains 36-frame timing).
old=Image.open(P/'effects/boss-attack-atlas.png').convert('RGBA'); rgb=ImageOps.colorize(ImageOps.grayscale(old), '#145c8c','#dcfff3');rgb.putalpha(old.getchannel('A'));rgb.save(P/'effects/boss02-attack-atlas.png',optimize=True)
# Illustrated campus corridor, layered windows, trees, railings, doors and warm floor.
W,H=1800,872
bg='''<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#91c8eb"/><stop offset="1" stop-color="#e4f7df"/></linearGradient><linearGradient id="wall" x2="0" y2="1"><stop stop-color="#f4ecd4"/><stop offset="1" stop-color="#bdcdbb"/></linearGradient><linearGradient id="floor" x2="0" y2="1"><stop stop-color="#b2b2a0"/><stop offset="1" stop-color="#ead6b1"/></linearGradient><linearGradient id="tree" x2=".8" y2="1"><stop stop-color="#9acb89"/><stop offset="1" stop-color="#417d61"/></linearGradient></defs><rect width="1800" height="872" fill="url(#wall)"/><rect x="0" y="95" width="1800" height="475" fill="url(#sky)"/>'''
for j in range(14):
 x=j*145-40; y=330+(j*37)%80
 bg+=f'<path d="M{x+50} 610L{x+60} {y+20}" stroke="#7f8d6c" stroke-width="16"/>'
 for dx,dy,r in [(0,0,83),(65,-35,90),(110,30,71)]:bg+=f'<circle cx="{x+dx}" cy="{y+dy}" r="{r}" fill="url(#tree)" opacity=".92"/>'
bg+='''<rect y="0" width="1800" height="113" fill="#c7c8b4"/><path d="M0 113H1800L1800 151H0Z" fill="#e7e1ca"/><rect y="525" width="1800" height="70" fill="#c8d4bb"/><rect y="595" width="1800" height="277" fill="url(#floor)"/>'''
for x in range(0,1800,300):
 bg+=f'<rect x="{x}" y="104" width="46" height="500" fill="#d3d7bd" stroke="#a1b4a5" stroke-width="4"/><rect x="{x+4}" y="107" width="13" height="493" fill="#f9f0d7"/><rect x="{x-6}" y="513" width="59" height="19" rx="3" fill="#e4dfbc"/><path d="M{x+45} 475H{x+300}" stroke="#577b76" stroke-width="12"/><path d="M{x+70} 479V525M{x+135} 479V525M{x+200} 479V525M{x+265} 479V525" stroke="#72928a" stroke-width="7"/>'
for x in range(-400,2200,180):bg+=f'<path d="M{x} 872L{900+(x-900)*.73} 595" stroke="#8f9c8d" stroke-width="2" opacity=".55"/>'
for y in [615,646,685,735,798,868]:bg+=f'<path d="M0 {y}H1800" stroke="#9ea99b" stroke-width="3" opacity=".5"/>'
for x in [190,810,1430]:
 bg+=f'<path d="M{x} 568L{x+12} 628H{x+65}L{x+80} 568Z" fill="#9d7659" stroke="#735c49" stroke-width="4"/><path d="M{x+40} 576Q{x-15} 500 {x+7} 493Q{x+48} 513 {x+40} 576M{x+40} 576Q{x+100} 501 {x+91} 489Q{x+50} 509 {x+40} 576M{x+40} 576Q{x+19} 485 {x+44} 472Q{x+66} 498 {x+40} 576" fill="#4f8b6a" stroke="#326e59" stroke-width="3"/>'
bg+='<path d="M170 148L450 148L730 595L500 595Z M780 148L1010 148L1290 595L1110 595Z" fill="#fff8ca" opacity=".18"/>'
im=render(bg,W,H).convert('RGB');im.save(P/'backgrounds/campus-corridor.jpg',quality=94);ImageEnhance.Brightness(Image.blend(im,Image.new('RGB',im.size,'#31445d'),.34)).enhance(.86).save(P/'backgrounds/boss-corridor.jpg',quality=94)
