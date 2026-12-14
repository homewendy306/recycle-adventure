from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes, base64, json,re
ROOT=Path(__file__).resolve().parents[1]
def data(f):return 'data:'+(mimetypes.guess_type(str(f))[0] or 'application/octet-stream')+';base64,'+base64.b64encode(f.read_bytes()).decode()
css='\n'.join((ROOT/'assets/style'/f).read_text() for f in ['index.css','defeat.css','postgame.css'])
# Preserve artwork in the isolated document; no HTTP navigation is needed.
css=re.sub(r'url\([\'"]?(\.\./[^\)\'"]+)[\'"]?\)',lambda m:'url("'+data((ROOT/'assets/style'/m[1]).resolve())+'")' if ('crystal-stage-' in m[1] or '/font/' in m[1] or 'cyvs-' in m[1]) and (ROOT/'assets/style'/m[1]).is_file() else m[0],css)
# Avoid enormous irrelevant home wind animation in test only.
html=re.sub(r'<link[^>]+>|<script[^>]*>.*?</script>','',(ROOT/'index.html').read_text(),flags=re.S)
html=html.replace('</head>','<style>'+css+'</style></head>')
def src(f):return re.sub(r'^import .*?;\n','',(ROOT/f).read_text(),flags=re.M).replace('export const ','const ').replace('export function ','function ')
script='''const sfx=()=>{},speakEffect=()=>{},stopSpokenEffect=()=>{},setMusic=()=>{},initFullscreen=()=>{},toggleFullscreen=()=>{},fullscreenLabel=()=> '全螢幕',isFullscreen=()=>false,getAudioSettings=()=>({musicEnabled:true,musicVolume:65,sfxEnabled:true,sfxVolume:90}),setAudioSettings=()=>{};function battle(l,callbacks){window.lastStage=l.id;window.completeBattle=()=>callbacks.win(550);window.failBattle=()=>callbacks.lose(375)};'''
for f in ['assets/data/powers.js','assets/data/campusMap.js','assets/data/garbage.js','assets/data/categories.js','assets/script/config.js','assets/script/systems/save.js','assets/script/scene.js']:script+=src(f)+'\n'
for i in [1,2,3]:script+=(ROOT/f'assets/levels/level{i:02}.js').read_text().replace('export default',f'const level{i}=')+'\n'
files=[* (ROOT/'assets/img/sorting').glob('*.webp'),*(ROOT/'assets/img/ui').glob('bin-*'),*(ROOT/'assets/img/ui').glob('power-*.png'),*(ROOT/'assets/img/garbage').glob('*.svg'),*(ROOT/'assets/img/backgrounds').glob('cyvs-*-anime.jpg')]
art={str(f.relative_to(ROOT)):data(f) for f in files}
script+='const artwork='+json.dumps(art)+';const originalShow=show;show=(markup)=>originalShow(markup.replace(/(assets\\/img\\/[^"\'\\s]+\\.(?:svg|png|webp|jpg))/g,(all,path)=>artwork[path]||all));\n'
script+='const LEVELS=[level1,level2,level3];\n'+src('assets/script/scenes/sortingScene.js')+'\n'+src('assets/script/main.js')+'\nwindow.qa={sort:id=>sorting(levelFor(id),550,(total,earned,reward)=>result(levelFor(id),total,earned,reward),total=>record(id,total)),powerRoom,finale,cats:Object.fromEntries(Object.entries(GARBAGE).map(([k,v])=>[k,v.category]))};'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(1366,768),(844,390),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(5000)
  page.set_content(html,wait_until='domcontentloaded');page.add_script_tag(content='(()=>{'+script+'})();')
  def verify(scene,images,buttons):
   page.locator(scene).wait_for();page.wait_for_timeout(100)
   for sel in images:
    loc=page.locator(sel);assert loc.count()>0,(w,h,sel)
    for img in loc.all():
     img.evaluate('(el)=>el.decode()');r=img.bounding_box();assert r and r['width']>12 and r['height']>12 and r['x']>=-1 and r['y']>=-1 and r['x']+r['width']<=w+1 and r['y']+r['height']<=h+1,(w,h,sel,r)
     assert img.evaluate('el=>getComputedStyle(el).visibility!=="hidden" && el.naturalWidth>0')
   for sel in buttons:
    r=page.locator(sel).bounding_box();assert r and r['x']>=-1 and r['y']>=-1 and r['x']+r['width']<=w+1 and r['y']+r['height']<=h+1,(w,h,sel,r)
  for stage in [1,2,3]:
   page.evaluate('id=>qa.sort(id)',stage);verify('.sorting-stage',['.sorting-trash-art img','.sorting-bin-icon img'],[])
   if (w,h)==(1366,768):page.screenshot(path=f'/mnt/data/v21_57_sorting{stage}.png')
   cats=page.evaluate('qa.cats')
   for item in page.locator('.sorting-trash').evaluate_all('(els)=>els.map(el=>el.dataset.id)'):
    page.locator(f'.sorting-trash[data-id="{item}"]').click();page.locator(f'.sorting-bin[data-cat="{cats[item]}"]').click()
   verify('#sortingClear',['.sorting-gem-art img'],['#finishStageBtn'])
   if (w,h)==(1366,768):page.screenshot(path=f'/mnt/data/v21_57_score{stage}.png')
   page.locator('#finishStageBtn').click();verify('.result-full',['.result-crystal-art img'],['#resultPowers','#retry','#homeBtn2'])
   if (w,h)==(1366,768):page.screenshot(path=f'/mnt/data/v21_57_result{stage}.png')
  page.evaluate('qa.powerRoom()');verify('.power-room',['.collection-jewel img','.final-gate img'],['#powerBack','#finalEntry','#powerStages'])
  if (w,h)==(1366,768):page.screenshot(path='/mnt/data/v21_57_collection.png')
  page.locator('#finalEntry').click();verify('.finale',['.fusion-visual > .final-gem img'],['#finalHome','#finalCollection'])
  print('PASS',w,h,flush=True);page.close()
 b.close()
