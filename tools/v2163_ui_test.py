from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json
P=Path(__file__).resolve().parents[1]
css=(P/'assets/style/index.css').read_text()
source=(P/'assets/script/systems/chestSlots.js').read_text().replace('export ','')
def uri(rel):
 f=P/rel;return 'data:image/'+('svg+xml' if f.suffix=='.svg' else 'png')+';base64,'+base64.b64encode(f.read_bytes()).decode()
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
   for selector in ['.chest-machine','.chest-slot-lever','.chest-slot-mascot-left','.chest-slot-mascot-right']:
    box=page.locator(selector).bounding_box();assert box and box['width']>0 and box['height']>0,(w,h,selector,box)
   assert page.locator('.chest-slot-mascot-left').get_attribute('src')==symbols[0]['src']
   assert page.locator('.chest-slot-mascot-right').get_attribute('src')==symbols[-1]['src']
   page.keyboard.press('Enter');page.wait_for_function('document.querySelector("#test").dataset.state==="done"');page.keyboard.press('Enter');page.wait_for_function('window.reward!==null')
  page.close()
 browser.close()
print('PASS: three stage-specific mascot pairs and keyboard reward flow in Chromium at two viewport sizes')
