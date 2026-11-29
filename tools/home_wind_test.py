"""Browser regression for palm clearance and moving foliage (Playwright + Chromium)."""
from pathlib import Path
from urllib.parse import urlparse, unquote
import mimetypes
from PIL import Image
import numpy as np
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
BG=ROOT/'assets/img/backgrounds'
base=Image.open(BG/'cyvs-gate-anime.jpg').convert('RGBA')
wind=Image.open(BG/'cyvs-gate-wind.webp')
assert wind.n_frames==40 and wind.size==base.size
frames=[]
for i in (0,10,20,30):
    wind.seek(i);frames.append(np.array(Image.alpha_composite(base,wind.convert('RGBA'))))
for frame in frames:
    assert np.array_equal(np.array(base)[:810],frame[:810]), "Trees or architecture changed"
assert np.count_nonzero(frames[0]!=frames[2])>1000
print('PASS: 40 moving shrub frames, all tree and building pixels unchanged',flush=True)

# Inline actual scene sources and local assets; battle/audio/storage stubs are
# supplied by the existing progression layout harness.
import base64
exec((ROOT/'tools/progression_layout_test.py').read_text().split('with sync_playwright() as p:')[0])
def data(path):
    f=ROOT/path
    return 'data:'+mimetypes.guess_type(f.name)[0]+';base64,'+base64.b64encode(f.read_bytes()).decode()
for f in ['backgrounds/cyvs-gate-anime.jpg','backgrounds/cyvs-gate-wind.webp','ui/main-logo.png','ui/hero-crystal-hover.png']:
    html=html.replace('../img/'+f,data('assets/img/'+f))
for f in ['main-logo.png','hero-crystal-clean.png','hero-crystal-hover.png','hero-blink.svg']:
    path='assets/img/ui/'+f;script=script.replace(path,data(path))

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(1920,1080),(1366,768),(1024,600),(844,390),(390,844),(320,568)]:
        page=browser.new_page(viewport={'width':w,'height':h});page.set_content(html,wait_until='domcontentloaded',timeout=30000);page.add_script_tag(content='(()=>{'+script+';window.home=home;})();')
        page.locator('.hero-crystal-body').evaluate('(e)=>e.decode()');page.locator('.hero-crystal-fx').evaluate('(e)=>e.decode()')
        page.locator('.home-wind').evaluate('''async e=>{const u=getComputedStyle(e).backgroundImage.slice(5,-2);let i=new Image();i.src=u;await i.decode();if(!i.naturalWidth)throw Error('wind image unavailable')}''')
        for sel in ('#screen','html'):
            assert page.locator(sel).evaluate('(e)=>e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1'),(w,h,sel)
        g=page.locator('.hero-crystal-float');body=page.locator('.hero-crystal-body')
        assert page.locator('.hero-crystal-sweep').count()==0
        assert g.evaluate('(e)=>getComputedStyle(e,"::after").content')=='none'
        assert page.locator('.home-main-logo-flash').evaluate('(e)=>getComputedStyle(e).animationName')=='homeLogoFlash'
        g.evaluate('(e)=>{let a=e.getAnimations()[0];a.pause();a.currentTime=0}')
        low=g.bounding_box();b=body.bounding_box()
        # Sprite gem tip (y=408 of 461) stays above thumb tip (~380 of 1448).
        gap=(b['y']+b['height']*380/1448)-(low['y']+low['height']*408/461)
        assert gap>0,(w,h,gap)
        assert int(body.evaluate('(e)=>getComputedStyle(e).zIndex'))>int(g.evaluate('(e)=>getComputedStyle(e).zIndex'))
        g.evaluate('(e)=>e.getAnimations()[0].currentTime=1500');high=g.bounding_box();assert low['y']-high['y']>1
        assert page.locator('.home-wind').evaluate('(e)=>getComputedStyle(e).backgroundSize')==page.locator('.save-home').evaluate('(e)=>getComputedStyle(e).backgroundSize')
        if w==1366:
            g.evaluate('(e)=>e.getAnimations()[0].currentTime=0');page.screenshot(path='/mnt/data/v21_18_home_1366.png')
            g.evaluate('(e)=>e.getAnimations()[0].currentTime=1500');page.screenshot(path='/mnt/data/v21_18_home_high.png')
        page.emulate_media(reduced_motion='reduce');assert page.locator('.home-wind').evaluate('(e)=>getComputedStyle(e).display')=='none'
        print(f'PASS {w}x{h} palm clearance {gap:.1f}px; floating {low["y"]-high["y"]:.1f}px',flush=True);page.close()
    browser.close()
