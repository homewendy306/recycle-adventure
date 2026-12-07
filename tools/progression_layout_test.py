"""Exercise actual scene sources inline in Chromium; stub battle, audio and storage."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes, json, base64
ROOT=Path(__file__).resolve().parents[1]

import re
css=(ROOT/'assets/style/index.css').read_text()
html=(ROOT/'index.html').read_text().replace('<link rel="stylesheet" href="assets/style/index.css">','<style>'+css+'</style>').replace('<script type="module" src="assets/script/main.js"></script>','')
def source(path):
    t=(ROOT/path).read_text()
    return re.sub(r'^import .*?;\n','',t,flags=re.M).replace('export const ','const ').replace('export function ','function ')
script="""const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});const sfx=()=>{},setMusic=()=>{},initFullscreen=()=>{},toggleFullscreen=()=>{},fullscreenLabel=()=> '全螢幕',getAudioSettings=()=>({musicEnabled:true,musicVolume:65,sfxEnabled:true,sfxVolume:90}),setAudioSettings=()=>{};function battle(l,callbacks){window.lastStage=l.id;window.completeBattle=()=>callbacks.win(550)};"""
for f in ['assets/data/powers.js','assets/data/garbage.js','assets/data/categories.js','assets/script/config.js','assets/script/systems/save.js','assets/script/scene.js']:
    script+=source(f)+'\n'
for i in [1,2]:
    script+=(ROOT/f'assets/levels/level{i:02}.js').read_text().replace('export default',f'const level{i}=')+'\n'
# Embed the new illustrations for about:blank test runs, which cannot resolve relative URLs.
art={str(f.relative_to(ROOT)):'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (ROOT/'assets/img').rglob('*.svg')}
art.update({str(f.relative_to(ROOT)):'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (ROOT/'assets/img/ui').glob('power-*.png')})
script+='const artwork='+json.dumps(art)+';const originalShow=show;show=(markup)=>originalShow(markup.replace(/src="(assets\\/[^"]+\\.(?:svg|png))"/g,(all,path)=>artwork[path]?`src="${artwork[path]}"`:all));\n'
script+='const LEVELS=[level1,level2];\n'+source('assets/script/scenes/sortingScene.js')+'\n'+source('assets/script/main.js')
def contained(page,sel,root='#screen'):
    a=page.locator(sel).bounding_box(); b=page.locator(root).bounding_box()
    assert a and b and a['x']>=b['x']-1 and a['y']>=b['y']-1 and a['x']+a['width']<=b['x']+b['width']+1 and a['y']+a['height']<=b['y']+b['height']+1,(sel,a,b)

def no_overflow(page):
    for sel in ('#screen','html'):
        assert page.locator(sel).evaluate('(e)=>e.scrollHeight<=e.clientHeight+1 && e.scrollWidth<=e.clientWidth+1'),(sel,'overflow')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(1920,1080),(1366,768),(1024,600),(844,390),(390,844),(320,568)]:
        page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(4500);page.on('pageerror',lambda e: print('JS ERROR',e,flush=True));page.set_content(html);page.add_script_tag(content='(()=>{'+script+';window.home=home;})();')
        assert page.locator('#start').is_enabled();assert page.locator('#newGame').count()==0;contained(page,'.save-slot');contained(page,'#start');contained(page,'#homeFullscreen');no_overflow(page);page.locator('#rules').click();assert page.locator('.rules-skill').count()==2;assert page.locator('.rules-dialog #back').inner_text()=='關閉';assert page.locator('.rules-dialog .rules-intro').count()==0;assert '資源回收類怪物' in page.locator('.rules-skills').inner_text();page.locator('#back').click();page.locator('#start').click();assert page.locator('.stage-tile').count()==2;assert page.locator('.stage-tile:disabled').count()==0
        for sel in ('.adventure-heading','.adventure-grid','.adventure-actions'):contained(page,sel)
        no_overflow(page);page.locator('#stage2').click();assert page.evaluate('window.lastStage')==2;page.evaluate('window.completeBattle()')
        for item in page.locator('.sorting-trash').all():
            ident=item.get_attribute('data-id');item.click();page.locator('[data-cat="'+('general' if ident in ('straw','wrapper') else 'plastic')+'"]').click()
        page.locator('#sortingClear').wait_for(state='visible');assert '塑膠回收之力' in page.locator('#clearPower').inner_text();contained(page,'#finishStageBtn');no_overflow(page)
        page.locator('#finishStageBtn').click();contained(page,'#resultPowers');no_overflow(page);page.locator('#resultPowers').click();assert page.locator('.power-tile.owned').count()==1;assert page.locator('#finalEntry').is_disabled();no_overflow(page)
        for sel in ('.adventure-heading','.adventure-grid','.final-gate','.adventure-actions'):contained(page,sel)
        page.locator('#powerStages').click();page.locator('#stage1').click();assert page.evaluate('window.lastStage')==1;page.evaluate('window.completeBattle()')
        for item in page.locator('.sorting-trash').all():
            ident=item.get_attribute('data-id');item.click();page.locator('[data-cat="'+('general' if ident in ('tissue','wrapper','receipt') else 'paper')+'"]').click()
        page.locator('#sortingClear').wait_for(state='visible');page.locator('#finishStageBtn').click();page.locator('#resultPowers').click();assert '遊戲破關' in page.locator('.finale').inner_text();contained(page,'.finale-card');no_overflow(page);page.locator('#finalCollection').click();assert page.locator('.power-tile.owned').count()==2;assert page.locator('#finalEntry').is_enabled();assert page.locator('#finalEntry').inner_text()=='重看結局';
        page.evaluate("home()");assert '2 / 2' in page.locator('.save-slot').inner_text();assert not page.locator('#start').is_disabled();contained(page,'.save-slot');contained(page,'#homeFullscreen');no_overflow(page)
        page.locator('#newGame').click();page.locator('#cancelNew').click();assert '2 / 2' in page.locator('.save-slot').inner_text();page.locator('#start').click();assert page.locator('.stage-tile.owned').count()==2
        page.locator('#homeBack').click();page.locator('#powersHome').click();assert page.locator('.power-tile.owned').count()==2
        # Replay ending from real two-stage progress, no seeded completion.
        page.locator('#finalEntry').click();assert '遊戲破關' in page.locator('.finale').inner_text();contained(page,'.finale-card');no_overflow(page)
        page.locator('#finalCollection').click();assert page.locator('#finalEntry').inner_text()=='重看結局';page.locator('#powerBack').click();page.locator('#newGame').click();page.locator('#confirmNew').click();assert page.locator('.stage-tile.owned').count()==0;page.locator('#homeBack').click();assert '0 / 2' in page.locator('.save-slot').inner_text();assert not page.locator('#start').is_disabled();print('PASS',w,h,flush=True);page.close()
    browser.close()
