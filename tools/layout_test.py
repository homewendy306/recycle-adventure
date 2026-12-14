"""Optional static Chromium layout test (pip install playwright; Chromium installed).
Tests the actual CSS and battle/home markup, not a live game or native fullscreen.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
css=(ROOT/'assets/style/index.css').read_text()
html=(ROOT/'index.html').read_text().replace('<link rel="stylesheet" href="assets/style/index.css?v=21.76">','<style>'+css+'</style>').replace('<script type="module" src="assets/script/main.js?v=21.76"></script>','')
markup=(ROOT/'assets/script/scenes/battleScene.js').read_text().split('show(`',1)[1].split('`);',1)[0].replace("${String(level.id).padStart(2,'0')}",'01').replace('${level.name}','教室危機').replace('${touchMarkup()}','<div class="touch-controls"><div class="touch-group touch-move"><button class="touch-key">◀</button><button class="touch-key">▶</button><button class="touch-key">▼</button></div><div class="touch-group touch-actions"><button class="touch-key">衝刺</button><button class="touch-key">跳</button><button class="touch-key">攻擊</button></div></div>')
markup=markup.replace('id="bossHUD" class="boss-hud" hidden','id="bossHUD" class="boss-hud"').replace('id="stageCenter"','id="stageCenter" hidden').replace('id="bossName"></b>','id="bossName">廢紙巨人</b>').replace('id="bossCategory" class="boss-category"></span>','id="bossCategory" class="boss-category">當前：一般垃圾</span>').replace('id="bossKey"></kbd>','id="bossKey">2</kbd>').replace('id="bossWeaponName"></strong>','id="bossWeaponName">使用過的衛生紙</strong>').replace('id="weapons"></div>','id="weapons"><button class="weapon-btn">1 報紙</button><button class="weapon-btn">2 衛生紙</button></div>').replace('id="score"></div>','id="score">分數 850</div>')
home=(ROOT/'assets/script/main.js').read_text().split('show(`<section class="home-screen">',1)[1].split('`);',1)[0];home='<section class="home-screen">'+home.replace('${fullscreenLabel()}','全螢幕')
# Images are not loaded in the inline fixture. Layout still uses their specified dimensions.
def rect(page,sel):return page.locator(sel).bounding_box()
def intersects(a,b):return min(a['x']+a['width'],b['x']+b['width'])-max(a['x'],b['x'])>1 and min(a['y']+a['height'],b['y']+b['height'])-max(a['y'],b['y'])>1
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
 for w,h,touch in [(2560,1440,False),(1920,1080,False),(1366,768,False),(1024,600,False),(1280,500,False),(844,390,True),(390,844,True),(320,568,True)]:
  page=browser.new_page(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch)
  def render(content):page.set_content(html.replace('<main id="screen"></main>','<main id="screen">'+content+'</main>'),wait_until='domcontentloaded')
  render(markup);c=rect(page,'#game');a=rect(page,'#app');boss=rect(page,'#bossHUD');right=rect(page,'.topbar-right');left=rect(page,'.topbar-left');assert abs(c['width']/c['height']-1280/710)<.01;assert c['width']<=w+.5 and c['height']<=h+.5;assert a['width']<=w+.5;assert not intersects(boss,right) and not intersects(boss,left),(w,h,boss,right,left)
  assert page.evaluate('document.documentElement.scrollWidth')<=w+1,(w,h,'horizontal overflow')
  if touch:
   for key in page.locator('.touch-key').all():
    k=key.bounding_box();assert k and k['x']>=-1 and k['x']+k['width']<=w+1
  render(home);start=rect(page,'#start');tip=rect(page,'.fullscreen-tip');screen=rect(page,'#screen');assert start and tip and start['y']>=screen['y'] and tip['y']+tip['height']<=screen['y']+screen['height']+1,(w,h,'home clipped',tip,screen)
  print('PASS',w,h,'touch' if touch else 'keyboard',round(c['width']),round(c['height']));page.close()
 browser.close()
