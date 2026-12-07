"""Browser test of real defeat markup, CSS and host observer, using a same-origin srcdoc iframe."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, re, json
ROOT=Path(__file__).resolve().parents[1]
css=(ROOT/'assets/style/defeat.css').read_text()
font=base64.b64encode((ROOT/'assets/font/campus-tc-bold.woff').read_bytes()).decode()
css=css.replace('../font/campus-tc-bold.woff','data:font/woff;base64,'+font)
viewport=(ROOT/'assets/style/viewport.css').read_text()
js=(ROOT/'assets/script/core/viewport.js').read_text().replace('export function','function')
markup=re.search(r'show\(`(<section class="defeat-view".*?)`\);',(ROOT/'assets/script/main.js').read_text()).group(1)
art={name:'data:image/webp;base64,'+base64.b64encode((ROOT/'assets/img/ui'/name).read_bytes()).decode() for name in ['defeat-hero-hongdao.webp','defeat-hero-scene.webp']}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h in [(1366,768),(1920,1080),(1024,768),(844,390),(390,844),(3440,1440)]:
  page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(5000)
  page.set_content('<style>'+viewport+css+'</style><div class="viewport-fit"><iframe id="gameFrame" width="1280" height="710" srcdoc="<body style=&quot;background:white&quot;><main id=&quot;screen&quot;></main></body>"></iframe></div><div id="defeatHost" hidden></div>')
  frame=page.frame_locator('#gameFrame');frame.locator('#screen').wait_for(state='attached');page.add_script_tag(content=js)
  page.evaluate('''({markup,art})=>{window.triggerDefeat=(id,score)=>{const doc=document.getElementById('gameFrame').contentDocument;const s=doc.getElementById('screen');const l={id};s.innerHTML=Function('l','score','return `'+markup+'`')(l,score);const img=s.querySelector('img');img.src=art[img.getAttribute('src').split('/').pop()];for(const name of ['retry','backHome'])s.querySelector('#'+name).onclick=()=>{window.clicked=name;s.innerHTML='<div class="game-wrap">battle</div>'}}}''',{'markup':markup,'art':art})
  for stage in [1,2]:
   page.evaluate('id=>triggerDefeat(id,id*375)',stage);host=page.locator('#defeatHost');host.wait_for(state='visible');img=host.locator('.defeat-art');img.evaluate('(el)=>el.decode()');assert img.evaluate('(el)=>el.naturalWidth===1672 && getComputedStyle(el).opacity==="1" && getComputedStyle(el).filter==="none"');assert img.get_attribute('src')==art['defeat-hero-hongdao.webp' if stage==2 else 'defeat-hero-scene.webp']
   assert page.locator('#gameFrame').evaluate('(el)=>getComputedStyle(el).visibility==="hidden" && el.inert');assert host.locator('.defeat-points strong').inner_text()==str(stage*375)
   for sel in ['.defeat-content','#retry','#backHome']:
    box=host.locator(sel).bounding_box();assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(w,h,sel,box)
   if (w,h)==(1366,768):page.screenshot(path=f'/mnt/data/v21_50_defeat_stage{stage}.png')
   for name in ['retry','backHome']:
    host.locator('#'+name).click();host.wait_for(state='hidden');assert page.evaluate('window.clicked')==name;assert page.locator('#gameFrame').evaluate('(el)=>getComputedStyle(el).visibility==="visible" && !el.inert')
    if name=='retry':page.evaluate('id=>triggerDefeat(id,id*375)',stage);host.wait_for(state='visible')
  print('PASS',w,h,flush=True);page.close()
 browser.close()
