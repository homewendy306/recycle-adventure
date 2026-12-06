"""Exercise actual scene sources inline in Chromium; stub battle, audio and storage."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import mimetypes, json, base64
ROOT=Path(__file__).resolve().parents[1]

import re
css=(ROOT/'assets/style/index.css').read_text()
for f in (ROOT/'assets/img/ui').glob('crystal-stage-*.svg'):
    css=css.replace('../img/ui/'+f.name,'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode())
f=ROOT/'assets/img/ui/defeat-hero-scene.webp'
css=css.replace('../img/ui/'+f.name,'data:image/webp;base64,'+base64.b64encode(f.read_bytes()).decode())
html=(ROOT/'index.html').read_text().replace('<link rel="stylesheet" href="assets/style/index.css">','<style>'+css+'</style>').replace('<script type="module" src="assets/script/main.js"></script>','')
def source(path):
    t=(ROOT/path).read_text()
    return re.sub(r'^import .*?;\n','',t,flags=re.M).replace('export const ','const ').replace('export function ','function ')
script="""const store=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)}});const sfx=()=>{},setMusic=()=>{},initFullscreen=()=>{},toggleFullscreen=()=>{},fullscreenLabel=()=> '全螢幕',getAudioSettings=()=>({musicEnabled:true,musicVolume:65,sfxEnabled:true,sfxVolume:90}),setAudioSettings=()=>{};function battle(l,callbacks){window.lastStage=l.id;window.completeBattle=()=>callbacks.win(550);window.failBattle=()=>callbacks.lose(375)};"""
for f in ['assets/data/powers.js','assets/data/garbage.js','assets/data/categories.js','assets/script/config.js','assets/script/systems/save.js','assets/script/scene.js']:
    script+=source(f)+'\n'
for i in [1,2]:
    script+=(ROOT/f'assets/levels/level{i:02}.js').read_text().replace('export default',f'const level{i}=')+'\n'
# Embed the new illustrations for about:blank test runs, which cannot resolve relative URLs.
art={str(f.relative_to(ROOT)):'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (ROOT/'assets/img').rglob('*.svg')}
art.update({str(f.relative_to(ROOT)):'data:image/png;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (ROOT/'assets/img/ui').glob('power-*.png')})
script+='const artwork='+json.dumps(art)+';const originalShow=show;show=(markup)=>originalShow(markup.replace(/src="(assets\\/[^"]+\\.(?:svg|png))"/g,(all,path)=>artwork[path]?`src="${artwork[path]}"`:all));\n'
script+='const LEVELS=[level1,level2];\n'+source('assets/script/scenes/sortingScene.js')+'\n'+source('assets/script/main.js')

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu'])
    for w,h in [(1920,1080),(1366,768),(1024,600),(844,390),(390,844),(320,568)]:
        page=browser.new_page(viewport={'width':w,'height':h},reduced_motion='reduce');page.set_default_timeout(2500)
        page.set_content(html);page.add_script_tag(content='(()=>{'+script+';window.result=result;window.levels=LEVELS;})();')
        page.evaluate('result(levels[0],1900,600)')
        for selector in ['.result-full','.result-score-board','.result-crystal','#resultPowers','#retry','#homeBtn2']:
            b=page.locator(selector).bounding_box();assert b and b['x']>=-1 and b['y']>=-1 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1,(selector,w,h,b)
        assert page.locator('.result-full').bounding_box()['height']==h
        assert page.locator('.result-stat').inner_text().startswith('1900')
        if (w,h)==(1366,768):page.screenshot(path='/mnt/data/v21_27_result_preview.png')
        page.locator('#retry').click();page.evaluate('window.failBattle()')
        for selector in ['.defeat-full','.defeat-copy','#retry','#backHome']:
            b=page.locator(selector).bounding_box();assert b and b['x']>=-1 and b['y']>=-1 and b['x']+b['width']<=w+1 and b['y']+b['height']<=h+1,(selector,w,h,b)
        assert page.locator('.defeat-live-score strong').inner_text()=='375'
        assert '再試一次' not in page.locator('.defeat-full').inner_text()
        if (w,h)==(1366,768):page.screenshot(path='/mnt/data/v21_27_defeat_preview.png')
        print('PASS',w,h,flush=True);page.close()
    browser.close()
