from PIL import Image, ImageDraw, ImageChops, ImageFilter
import numpy as np
from pathlib import Path
p=Path(__file__).resolve().parents[1]/'assets/img/ui'
# Extract existing artwork without changing the character design. All layers retain the original alignment.
def mask_poly(size,pts):
    m=Image.new('L',(size[0]*2,size[1]*2));ImageDraw.Draw(m).polygon([(round(x*2),round(y*2)) for x,y in pts],fill=255);return m.resize(size,Image.Resampling.LANCZOS)
hero=Image.open(p/'hero-portrait.png').convert('RGBA')
# Trace the gap between hair and hand, leaving fingers, arm, and facial silhouette intact.
pts=[(819,178),(1085,178),(1085,575),(953,575),(951,560),(958,540),(956,526),(950,519),(939,519),(926,527),(916,537),(906,534),(896,537),(885,550),(875,555),(863,550),(852,557),(840,573),(828,571),(817,572),(808,585),(794,596),(775,602),(756,609),(734,604),(711,592),(694,571),(687,547),(690,524),(707,506),(717,491),(730,475),(744,465),(752,458),(739,446),(750,432),(756,412),(757,389),(749,362),(737,347),(754,337),(776,320),(789,300),(799,277),(807,251),(818,238)]
m=mask_poly(hero.size,pts)
# Keep warm-colored hair/skin and dark contour pixels on the character, even if they touch the light mask.
a=np.asarray(hero).astype('float32'); r,g,b=a[:,:,:3].transpose(2,0,1); yy,xx=np.indices(r.shape)
warm=(r>g*1.045)&(g>b*1.035)
dark=(np.maximum(np.maximum(r,g),b)<100)
keep=(warm|dark)&(((xx<825)&(yy<500))|((yy>510)&(xx<970)))
m=Image.fromarray(np.where(keep,0,np.asarray(m)).astype('uint8'))
fx=hero.copy();fx.putalpha(ImageChops.multiply(hero.getchannel('A'),m)); fx.save(p/'hero-crystal-fx.png',optimize=True)
body=hero.copy();body.putalpha(ImageChops.multiply(hero.getchannel('A'),ImageChops.invert(m)));body.save(p/'hero-crystal-clean.png',optimize=True)
# Cut the original stationary plane; retain the gold title and lower sweep.
title=Image.open(p/'title-badge.png').convert('RGBA')
plane_mask=mask_poly(title.size,[(1285,157),(1487,125),(1506,148),(1452,225),(1400,294),(1381,292),(1347,248),(1323,266),(1307,265),(1300,253),(1311,208),(1291,190)])
plane=title.copy();plane.putalpha(ImageChops.multiply(title.getchannel('A'),plane_mask));plane=plane.crop(plane.getbbox());plane.save(p/'title-plane.png',optimize=True)
# Remove the oversized blank area and the original top flight trail, but preserve the letter outlines.
cut=mask_poly(title.size,[(680,0),(1671,0),(1671,303),(1580,300),(1520,309),(1480,310),(1450,326),(1425,348),(1403,320),(1384,315),(1355,317),(1325,322),(1288,318),(1250,326),(1228,337),(1200,330),(1150,333),(1105,337),(1070,340),(1040,350),(1020,374),(1010,352),(985,342),(952,345),(925,355),(909,378),(891,367),(876,357),(850,355),(820,359),(790,361),(760,365),(732,369),(700,372),(680,379)])
base=title.copy();base.putalpha(ImageChops.multiply(title.getchannel('A'),ImageChops.invert(cut)))
# Reuse the original round end of the banner, translated to follow the final E.
capmask=mask_poly(title.size,[(975,228),(995,228),(1017,238),(1033,253),(1040,275),(1040,300),(1029,322),(1010,339),(986,347),(975,348)])
cap=title.copy();cap.putalpha(ImageChops.multiply(title.getchannel('A'),capmask));cap=cap.crop((975,225,1041,349))
base.alpha_composite(cap,(680,241));base.save(p/'title-badge-short.png',optimize=True)
