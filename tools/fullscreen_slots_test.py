from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,html
root=Path(__file__).resolve().parents[1]
css=(root/'assets/style/index.css').read_text()
js=(root/'assets/script/systems/chestSlots.js').read_text().replace('export ','')
for name in ['chest-machine-full','chest-machine-portrait','chest-capsule-gold']:
 path='assets/img/ui/'+name+'.webp';js=js.replace(path,'data:image/webp;base64,'+base64.b64encode((root/path).read_bytes()).decode())
symbols=[]
for id in ['can','mirror','tin']:
 f=root/f'assets/img/monsters/stage03-{id}.png';symbols.append(dict(id=id,name=id,src='data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode()))
import json
child='<style>'+css+'</style><body class="fixed-game"><div id="app"><main id="screen"><div class="overlay"><div class="dialog"></div></div></main></div><script>'+js+';const el=document.querySelector(".overlay");const cleanup=mountChestSlots(el.firstChild,'+json.dumps(symbols)+',r=>{window.reward=r;cleanup();el.remove()},()=>{});</script></body>'
# Actual outer viewport code, with same-origin srcdoc.
parentcss=(root/'assets/style/viewport.css').read_text();parentjs=(root/'assets/script/core/viewport.js').read_text().replace('export ','')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(1366,768),(1920,1080),(844,390),(390,844)]:
  page=b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(5000)
  page.set_content('<style>'+parentcss+'</style><div class="viewport-fit"><iframe id="gameFrame" width="1280" height="710" srcdoc="'+html.escape(child,quote=True)+'"></iframe><div id="defeatHost" hidden></div></div>')
  frame=page.frame_locator('#gameFrame');frame.locator('.chest-slots').wait_for();page.add_script_tag(content=parentjs)
  page.wait_for_function("document.querySelector('#gameFrame').classList.contains('native-scene')")
  rect=frame.locator('.dialog.chest-slots').bounding_box();assert abs(rect['width']-w)<2 and abs(rect['height']-h)<2,(w,h,rect)
  frame.locator('.chest-slot-lever').focus();page.keyboard.press('Enter');frame.locator('.chest-slots[data-state=done]').wait_for();assert frame.locator('.chest-capsule-art').evaluate('(el)=>el.complete&&el.naturalWidth>0')
  for sel in ['.chest-machine','.chest-slots-button','.chest-slots-result','.chest-slot-capsule']:
   a=frame.locator(sel).bounding_box();assert a and a['x']>=-1 and a['y']>=-1 and a['x']+a['width']<=w+1 and a['y']+a['height']<=h+1,(sel,w,h,a)
  if w==1366:page.screenshot(path=str(root/'tools'/'slots_test_preview.png'))
  page.keyboard.press('Enter');page.wait_for_function("!document.querySelector('#gameFrame').classList.contains('native-scene')");assert page.frames[1].evaluate('window.reward') in ('potion','attack','shield');print('PASS',w,h,rect,flush=True);page.close()
 b.close()
