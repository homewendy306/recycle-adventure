"""Run real sorting scene DOM and CSS in Chromium, with audio/scene host stubbed."""
from pathlib import Path
import base64, re, json, os
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
css=(ROOT/'assets/style/index.css').read_text()
css=re.sub(r"url\(['\"]?\.\./img/([^)'\"]+)['\"]?\)",lambda m: 'url(data:image/jpeg;base64,'+base64.b64encode((ROOT/'assets/img'/m[1]).read_bytes()).decode()+')' if m[1].endswith('.jpg') else m[0],css)
html=(ROOT/'index.html').read_text().replace('<link rel="stylesheet" href="assets/style/index.css?v=21.76">','<style>'+css+'</style>').replace('<script type="module" src="assets/script/main.js?v=21.76"></script>','')
garbage=(ROOT/'assets/data/garbage.js').read_text().replace('export const','const',1)
garbage=re.sub(r'"assets/img/garbage/([^"\n]+)"',lambda m:json.dumps('data:image/svg+xml;base64,'+base64.b64encode((ROOT/'assets/img/garbage'/m[1]).read_bytes()).decode()),garbage)
categories=(ROOT/'assets/data/categories.js').read_text().replace('export const','const',1)
stage_id=int(os.getenv('STAGE_ID','1'))
level=(ROOT/f'assets/levels/level{stage_id:02}.js').read_text().replace('export default','const level=',1)
scene=re.sub(r'^import .*?;\n','',(ROOT/'assets/script/scenes/sortingScene.js').read_text(),flags=re.M).replace('export function','function',1)
bin_art={c:'data:image/webp;base64,'+base64.b64encode((ROOT/f'assets/img/ui/bin-{c}-campus.webp').read_bytes()).decode() for c in ['paper','plastic','general']}
item_art={f.stem:'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (ROOT/'assets/img/sorting').glob('*.webp')}
scene='const binArtData='+json.dumps(bin_art)+';const itemArtData='+json.dumps(item_art)+';\n'+scene.replace('${binImage(c)}','${binArtData[c]}').replace('${sortingItemImage(id)}','${itemArtData[id]}')
result_source=(ROOT/'assets/script/main.js').read_text().split('function result(l,total,earned,reward){',1)[1].rsplit('home();',1)[0]
result_source='function result(l,total,earned,reward){'+result_source
powers=(ROOT/'assets/data/powers.js').read_text().replace('export const','const')
script=powers+garbage+categories+level+'''\nconst LEVELS=[level];const screen=document.querySelector('#screen'),CONFIG={score:{sorting:100,clear:300}};let cleanup=()=>{};const sfx=()=>{},speakEffect=()=>{},stopSpokenEffect=()=>{},show=html=>{cleanup();screen.innerHTML=html},onLeave=fn=>cleanup=fn;window.results=[];\n'''+scene+result_source+'''\nconst setChrome=()=>{},showRecords=()=>{},adventureChrome=()=>{},powerRoom=()=>{},stageInfo=()=>{},collection=()=>({count:1,total:10}),gem=p=>`<span class="power-gem">${p.symbol}</span>`,record=(id,total)=>({highScore:total,first:true}),button=(id,fn)=>document.getElementById(id).onclick=fn,home=()=>show('<div>home</div>'),start=()=>sorting(level,550,finish);function finish(total,earned){window.results.push([total,earned]);result(level,total,earned)};sorting(level,550,finish,(total)=>record(level.id,total));window.leaveSorting=home;'''
def box(page,sel):return page.locator(sel).bounding_box()
def inside(a,b):return a['x']>=b['x']-1 and a['y']>=b['y']-1 and a['x']+a['width']<=b['x']+b['width']+1 and a['y']+a['height']<=b['y']+b['height']+1
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for w,h,touch in [(2560,1440,False),(1920,1080,False),(1366,768,False),(1024,600,False),(1280,500,False),(844,390,True),(390,844,True),(320,568,True)]:
  page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch,reduced_motion='no-preference')
  page.set_default_timeout(5000)
  page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content=script)
  root=box(page,'#screen'); chrome=box(page,'.topbar'); header=box(page,'.sorting-topbar-minimal'); feedback=box(page,'#feedback'); items=[x.bounding_box() for x in page.locator('.sorting-trash').all()];bins=[x.bounding_box() for x in page.locator('.sorting-bin').all()]
  assert len(items)==6 and len(bins)==2
  rows=[box(page,'.sorting-items-panel'),box(page,'.sorting-bins-panel')]
  assert abs(rows[0]['height']-rows[1]['height'])<=1,(w,h,'sorting halves differ',rows)
  page.wait_for_function("Array.from(document.querySelectorAll('.sorting-trash-art img')).every(img => img.complete && img.naturalWidth > 0 && img.src.startsWith('data:image/webp'))")
  assert chrome['y']+chrome['height']<=header['y']+1,(w,h,'chrome collision',chrome,header)
  assert max(x['y'] for x in items)-min(x['y'] for x in items)<1,(w,h,'items not a row')
  assert abs(bins[0]['y']-bins[1]['y'])<1 and max(x['y']+x['height'] for x in items)<min(x['y'] for x in bins),(w,h,'bin row')
  for x in [header,feedback,*items,*bins]:assert inside(x,root),(w,h,'clipped',x,root)
  assert page.evaluate('document.documentElement.scrollWidth')<=w+1
  for bin in page.locator('.sorting-bin').all():
   icon=bin.locator('.sorting-bin-icon').bounding_box();label=bin.locator('strong').bounding_box();body=bin.locator('.sorting-bin-body').bounding_box()
   assert label['y']-icon['y']-icon['height']>=7,(w,h,'bin label spacing',icon,label)
   assert inside(icon,body) and inside(label,body),(w,h,'bin content clipped')
   image=box(page,'.sorting-bin[data-cat="'+bin.get_attribute('data-cat')+'"] .sorting-bin-icon img')
   assert inside(image,icon),(w,h,'bin image clipped',image,icon)
  # Try wrong answer, then correct; drag the second item and click the rest.
  primary='paper' if stage_id==1 else 'plastic'; first_id='newspaper' if stage_id==1 else 'bottle'; general_ids=('tissue','wrapper','straw','receipt'); first=page.locator(f'[data-id="{first_id}"]');first.click();page.locator('[data-cat="general"]').click();assert page.locator('#feedback').inner_text()=='分類錯誤';page.locator(f'[data-cat="{primary}"]').click();assert page.locator('#progress').inner_text()=='1 / 6';assert page.locator('#sortingEarned').inner_text()=='0'
  remaining=page.locator('.sorting-trash:not(.sorted)'); second=remaining.first; ident=second.get_attribute('data-id');cat='general' if ident in general_ids else primary
  if not touch: second.drag_to(page.locator(f'[data-cat="{cat}"]'))
  else: second.tap();page.locator(f'[data-cat="{cat}"]').tap()
  assert page.locator('#progress').inner_text()=='2 / 6',(w,h,'drag or tap failed')
  for ident in (['cardboard','exam','receipt','tissue','wrapper'] if stage_id==1 else ['shampoo','detergent','plasticCup','straw','wrapper']):
   item=page.locator(f'[data-id="{ident}"]:not(.sorted)')
   if item.count():item.click();page.locator('[data-cat="'+('general' if ident in general_ids else primary)+'"]').click()
  page.locator('#sortingClear').wait_for(state='visible'); assert page.locator('#sortingEarned').inner_text()=='500'
  page.wait_for_timeout(750)
  root=box(page,'#screen'); clear=box(page,'#sortingClear'); chrome=box(page,'.topbar')
  assert abs(clear['x'])<=1 and abs(clear['y'])<=1 and abs(clear['height']-h)<=1 and abs(clear['width']-w)<=1,(w,h,'clear is not full viewport',clear)
  assert inside(box(page,'.sorting-clear-card'),root),(w,h,'clear clipped')
  for sel in ['.sorting-clear-title','.sorting-gem-feature figcaption','.sorting-clear-score']:
   assert inside(box(page,sel),box(page,'#sortingClear .score-scroll')),(w,h,sel,'clear text clipped')
  for sel in ['.sorting-clear-overlay','#sortingClear .score-scroll','#screen','html']:
   assert page.locator(sel).evaluate('(e)=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1'),(w,h,sel,'clear overflow')
  finish=box(page,'#finishStageBtn')
  assert inside(finish,root) and finish['y']+finish['height']<=chrome['y']+1
  assert finish['y']>=box(page,'.sorting-clear-score')['y']+box(page,'.sorting-clear-score')['height']-1
  gem=box(page,'.sorting-gem-art')
  assert gem['height']>=100 and gem['height']>box(page,'.sorting-clear-score')['height'],(w,h,'crystal too small',gem)
  page.locator('#finishStageBtn').click();assert page.evaluate('window.results')==[[1350,500]]
  result_root=box(page,'#screen'); chrome=box(page,'.topbar');card=box(page,'.stage-result-card')
  assert inside(card,result_root) and abs(result_root['height']-h)<=1 and abs(result_root['width']-w)<=1,(w,h,'result clipped or not full viewport',card,result_root)
  content=box(page,'.result-full-grid')
  for sel in ['.result-banner','.result-crystal .reward-ribbon','.result-score-board']:
   assert inside(box(page,sel),box(page,'.result-full .score-scroll')),(w,h,sel,'result text clipped')
  for sel in ['#resultPowers','#retry','#homeBtn2']:
   action=box(page,sel)
   assert action['y']>=content['y']+content['height']-1 and action['y']+action['height']<=chrome['y']+1,(w,h,sel,'result button misplaced',action,content)
  for sel in ['#screen','.stage-result','.result-full .score-scroll','html']:
   assert page.locator(sel).evaluate('(e)=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1'),(w,h,sel,'result overflow')
  for sel in ['#retry','#homeBtn2']:assert inside(box(page,sel),card),(w,h,sel,'result button clipped')
  print('PASS',w,h,'bin gap, two rows, scoring, clear and result no overflow',flush=True);page.close()
 browser.close()
