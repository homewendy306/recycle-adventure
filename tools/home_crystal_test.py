from pathlib import Path
import base64,re,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
# Use actual scene sources, stub battle/audio, embed real visual assets for offline browser testing.
exec((root/'tools/progression_layout_test.py').read_text().split('with sync_playwright() as p:')[0])
def data(path):
    f=root/path
    return 'data:'+mimetypes.guess_type(f.name)[0]+';base64,'+base64.b64encode(f.read_bytes()).decode()
html=html.replace('../img/backgrounds/cyvs-gate-anime.jpg',data('assets/img/backgrounds/cyvs-gate-anime.jpg')).replace('../img/ui/main-logo.png',data('assets/img/ui/main-logo.png')).replace('../img/ui/hero-crystal-hover.png',data('assets/img/ui/hero-crystal-hover.png'))
for f in ['main-logo.png','hero-crystal-clean.png','hero-crystal-hover.png','hero-blink.svg']:
    path='assets/img/ui/'+f;script=script.replace(path,data(path))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(1920,1080),(1366,768),(1024,600),(844,390),(390,844),(320,568)]:
        page=browser.new_page(viewport={'width':w,'height':h});page.set_content(html);page.add_script_tag(content='(()=>{'+script+';window.home=home;})();')
        page.locator('.hero-crystal-fx').evaluate('(e)=>e.decode()');page.locator('.home-main-logo').evaluate('(e)=>e.decode()');page.locator('.hero-crystal-body').evaluate('(e)=>e.decode()')
        for sel in ['.home-main-logo','.hero-crystal-figure','.home-menu','#newGame','#homeFullscreen']:contained(page,sel)
        no_overflow(page)
        g=page.locator('.hero-crystal-float');g.evaluate('(e)=>{e.getAnimations()[0].pause();e.getAnimations()[0].currentTime=0}'); y0=g.bounding_box()['y'];g.evaluate('(e)=>e.getAnimations()[0].currentTime=1400');y1=g.bounding_box()['y'];assert y1<y0-1,(w,h,y0,y1)
        logo=page.locator('.home-main-logo-wrap');logo.evaluate('(e)=>{let a=e.getAnimations()[0];a.pause();a.currentTime=0}'); ly=logo.bounding_box()['y'];logo.evaluate('(e)=>e.getAnimations()[0].currentTime=1900');assert logo.bounding_box()['y']<ly-1;logo.evaluate('(e)=>e.getAnimations()[0].currentTime=0'); flash=page.locator('.home-main-logo-flash');flash.evaluate('(e)=>{let a=e.getAnimations()[0];a.pause();a.currentTime=0}'); f0=flash.evaluate('(e)=>getComputedStyle(e).backgroundPosition');flash.evaluate('(e)=>e.getAnimations()[0].currentTime=1850');assert float(flash.evaluate('(e)=>getComputedStyle(e).opacity'))>.5;assert flash.evaluate('(e)=>getComputedStyle(e).backgroundPosition')!=f0;flash.evaluate('(e)=>e.getAnimations()[0].currentTime=0');assert page.locator('.home-title-plane').count()==0
        blink=page.locator('.hero-blink');blink.evaluate('(e)=>{let a=e.getAnimations()[0];a.pause();a.currentTime=2000}');assert float(blink.evaluate('(e)=>getComputedStyle(e).opacity'))>.9;blink.evaluate('(e)=>e.getAnimations()[0].currentTime=0')
        if w>h:
            menu=page.locator('.home-menu').bounding_box();brand=page.locator('.home-brand').bounding_box();assert menu['y']>=brand['y']+brand['height'],(w,h,menu,brand)
        btn=page.locator('#newGame');btn.hover();page.wait_for_timeout(180); assert btn.evaluate('(e)=>new DOMMatrix(getComputedStyle(e).transform).a')>1.04
        page.mouse.down();page.wait_for_timeout(180);assert btn.evaluate('(e)=>new DOMMatrix(getComputedStyle(e).transform).f')>1;page.mouse.move(0,0);page.mouse.up();page.mouse.move(0,0);page.wait_for_timeout(180)
        if w in [1366,844,390]:page.screenshot(path=f'/mnt/data/v21_16_home_{w}.png')
        print('PASS',w,h,flush=True);page.close()
    browser.close()
