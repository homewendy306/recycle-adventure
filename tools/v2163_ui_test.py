from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json
P=Path(__file__).resolve().parents[1]
css=(P/'assets/style/index.css').read_text()
source=(P/'assets/script/systems/chestSlots.js').read_text().replace('export ','')
def uri(rel):
 f=P/rel;return 'data:image/'+('svg+xml' if f.suffix=='.svg' else 'webp' if f.suffix=='.webp' else 'png')+';base64,'+base64.b64encode(f.read_bytes()).decode()
source=source.replace('assets/img/ui/chest-machine-reference.webp',uri('assets/img/ui/chest-machine-reference.webp'))
# Actual shared gacha module, with stage-specific asset URLs embedded for offline browser testing.
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for w,h in [(1280,710),(800,450)]:
  page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce')
  page.set_content('<style>'+css+'</style><div id="app" style="width:100vw;height:100vh;container-type:inline-size"><main id="screen" style="width:100%;height:100%;position:relative"><div class="overlay"><div class="dialog" id="test"></div></div></main></div>')
  page.add_script_tag(content=source+'\nwindow.mount=mountChestSlots;')
  for stage,ids in [(1,['newspaper','tissue']),(2,['stage02-bottle','stage02-straw']),(3,['stage03-can','stage03-mirror'])]:
   symbols=[{'id':i,'name':i,'src':uri('assets/img/monsters/'+i+'.png')} for i in ids]
   page.evaluate('(symbols)=>{window.cleanup?.();window.reward=null;window.cleanup=window.mount(document.querySelector("#test"),symbols,r=>window.reward=r,()=>{});}',symbols)
   for selector in ['.chest-machine','.chest-slot-lever','.chest-slot-dispenser']:
    box=page.locator(selector).bounding_box();assert box and box['width']>0 and box['height']>0,(w,h,selector,box)
   assert page.locator('.chest-machine-art').evaluate('(e)=>e.complete && e.naturalWidth===1099')
   assert page.locator('.chest-slot-cell img').first.get_attribute('src')==symbols[0]['src']
   machine=page.locator('.chest-machine').bounding_box()
   assert machine['y']>=-1 and machine['y']+machine['height']<=h+1,(w,h,machine)
   for reel in page.locator('.chest-slot-reel').all():
    r=reel.bounding_box();assert abs(r['height']/machine['height']-.418)<.02,(r,machine)
   if stage==3 and w==1280:
    page.locator('.chest-slot-lever').evaluate('(e)=>e.blur()');page.screenshot(path='/mnt/data/v2167_slots_preview.png')
   (page.locator('.chest-slot-lever').click() if stage==2 else page.keyboard.press('Enter'));page.wait_for_function('document.querySelector("#test").dataset.state==="done"');page.keyboard.press('Enter');page.wait_for_function('window.reward!==null')
  page.close()
 browser.close()
print('PASS: three stage-specific reel symbol sets and keyboard reward flow in Chromium at two viewport sizes')
