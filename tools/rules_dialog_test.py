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
script+='const artwork='+json.dumps(art)+';const originalShow=show;show=(markup)=>originalShow(markup.replace(/src="(assets\\/[^"]+\\.svg)"/g,(all,path)=>artwork[path]?`src="${artwork[path]}"`:all));\n'
script+="const originalModal=openModal;openModal=(markup,onClose)=>originalModal(markup.replace(/src=\"(assets\\/[^\"]+\\.svg)\"/g,(all,path)=>artwork[path]?'src=\"'+artwork[path]+'\"':all),onClose);\n"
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
        page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(4500)
        page.set_content(html);page.add_script_tag(content='(()=>{'+script+';})();')
        page.locator('#rules').click();assert page.locator('.rules-dialog').is_visible();assert page.locator('.rules-skill').count()==2;assert page.locator('#back').inner_text()=='關閉';assert page.locator('.rules-intro').count()==0
        images=page.locator('.rules-skill img')
        assert images.count()==2 and images.evaluate_all('(imgs)=>imgs.every(i=>i.complete && i.naturalWidth>0)')
        skills=page.locator('.rules-skills').inner_text()
        assert '第一關' not in skills and '第二關' not in skills
        b=page.locator('#back').bounding_box();m=page.locator('.modal-card').bounding_box();print(w,h,'modal',m,'close',b,flush=True)
        assert b['x']>=0 and b['y']>=0 and b['x']+b['width']<=w and b['y']+b['height']<=h, (w,h,b)
        if w==1366:page.screenshot(path='/mnt/data/v21_21_rules_preview.png')
        page.locator('#back').click();assert page.locator('#overlay').is_hidden();assert page.locator('#start').is_visible();page.close()
    browser.close()
