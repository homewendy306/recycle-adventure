from pathlib import Path
from playwright.sync_api import sync_playwright
import re,json,base64
ROOT=Path(__file__).resolve().parents[1]
modules={}
for f in (ROOT/'assets').rglob('*.js'):
    key=f.relative_to(ROOT).as_posix()
    src=re.sub(r'(\bfrom\s*["\'])(\.[^"\']+)(["\'])',lambda m:m[1]+'recycle/'+(f.parent/m[2]).resolve().relative_to(ROOT).as_posix()+m[3],f.read_text())
    src=src.replace('import.meta.url',json.dumps('https://recycle-test.invalid/'+key))
    if key=='assets/script/main.js':
        src+='\nexport {result};'
    modules['recycle/'+key]='data:text/javascript;base64,'+base64.b64encode(src.encode()).decode()
html=(ROOT/'index.html').read_text();html=re.sub(r'<link[^>]*>','',html);html=re.sub(r'<script type="module"[^>]*></script>','',html)
css='\n'.join((ROOT/'assets/style'/f).read_text() for f in ['index.css','defeat.css','postgame.css','viewport.css','mobile.css'])
html=html.replace('</head>','<style>'+css+'</style><script type="importmap">'+json.dumps({'imports':modules})+'</script><script>window.fetch=async()=>new Response(JSON.stringify({success:false,error:{code:"NO_REFRESH_TOKEN"}}),{status:401});</script></head>').replace('</body>','<script type="module">import "recycle/assets/script/core/viewport.js";import "recycle/assets/script/main.js";</script></body>')

def center(loc):
    r=loc.bounding_box();return {'x':r['x']+r['width']/2,'y':r['y']+r['height']/2}

def touch(cdp,kind,points):
    cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})

with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion='reduce');page.set_default_timeout(6000)
    page.route('https://**/*',lambda route:route.abort())
    errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_content(html,wait_until='domcontentloaded');page.locator('#start').wait_for();page.locator('#orientationGate').wait_for();assert page.locator('#stageViewport').evaluate('(e)=>e.inert')
    page.set_viewport_size({'width':844,'height':390});page.locator('#orientationGate').wait_for(state='hidden');page.locator('#accountBtn').tap();page.locator('#accountPassword').wait_for();assert page.locator('#stageViewport').evaluate('(e)=>e.classList.contains("mobile-modal")');page.locator('[data-eye=accountPassword]').tap();assert page.locator('#accountPassword').get_attribute('type')=='text';page.locator('[data-eye=accountPassword]').tap();assert page.locator('#accountPassword').get_attribute('type')=='password';page.locator('#accountSwitch').tap();page.locator('#accountConfirm').wait_for();page.locator('[data-eye=accountConfirm]').tap();assert page.locator('#accountConfirm').get_attribute('type')=='text';page.locator('#accountGuest').tap();page.locator('#start').tap();page.locator('#stage1').tap();page.locator('.touch-key').first.wait_for()
    page.evaluate('async()=>window.gameKeys=(await import("recycle/assets/script/core/input.js")).keys')
    for w,h in [(844,390),(740,360),(667,375)]:
        page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(150)
        for sel in ['.touch-move [data-key=ArrowUp]','.touch-move [data-key=ArrowLeft]','.touch-move [data-key=ArrowRight]','.touch-move [data-key=ArrowDown]','.touch-actions [data-key=KeyA]','.touch-actions [data-key=KeyS]','.touch-actions [data-key=ShiftLeft]']:
            rect=page.locator(sel).bounding_box();assert rect['width']>=44 and rect['height']>=44 and rect['x']>=0 and rect['y']>=0 and rect['x']+rect['width']<=w+1 and rect['y']+rect['height']<=h+1,(w,h,sel,rect)
        print('PASS mobile bounds',w,h,flush=True)
    page.set_viewport_size({'width':844,'height':390});page.wait_for_timeout(100)
    cdp=page.context.new_cdp_session(page)
    left={**center(page.locator('[data-key=ArrowLeft]')),'id':1};attack={**center(page.locator('[data-key=KeyA]')),'id':2}
    touch(cdp,'touchStart',[left]);touch(cdp,'touchStart',[left,attack]);assert page.evaluate('gameKeys.has("ArrowLeft")&&gameKeys.has("KeyA")');touch(cdp,'touchEnd',[]);assert page.evaluate('gameKeys.size')==0
    touch(cdp,'touchStart',[left]);page.set_viewport_size({'width':390,'height':844});page.locator('#orientationGate').wait_for();assert page.evaluate('gameKeys.size')==0;touch(cdp,'touchCancel',[]);page.set_viewport_size({'width':844,'height':390});page.locator('#orientationGate').wait_for(state='hidden')
    print('PASS real multi-touch, release and rotate reset',flush=True)
    # Enter the actual sorting scene, no production writes or synthetic scores sent.
    page.evaluate('async()=>{const {sorting}=await import("recycle/assets/script/scenes/sortingScene.js");const {LEVELS}=await import("recycle/assets/script/data.js");sorting(LEVELS[0],0,()=>{});}')
    item=page.locator('[data-id=newspaper]');item.wait_for();bin=page.locator('[data-cat=paper]');a={**center(item),'id':3};z={**center(bin),'id':3};touch(cdp,'touchStart',[a]);touch(cdp,'touchMove',[{**z,'y':z['y']-10}]);page.locator('.sorting-touch-ghost').wait_for();touch(cdp,'touchMove',[z]);touch(cdp,'touchEnd',[]);assert page.locator('#progress').inner_text()=='1 / 6';assert page.locator('.sorting-touch-ghost').count()==0
    item=page.locator('.sorting-trash:not(.sorted)').first;item.tap();assert item.evaluate('(e)=>e.classList.contains("selected")')
    print('PASS finger drag and tap selection',flush=True)
    for w,h in [(667,375),(1280,710)]:
        page.set_viewport_size({'width':w,'height':h})
        page.evaluate("""async()=>{
            const {sorting}=await import('recycle/assets/script/scenes/sortingScene.js');
            const {result}=await import('recycle/assets/script/main.js');
            const {LEVELS,GARBAGE}=await import('recycle/assets/script/data.js');
            const level=LEVELS[0];
            const attempt={mode:'guest',syncStatus:'unavailable'};
            sorting(level,1000,(total,earned,reward)=>result(level,total,earned,reward,attempt),
                total=>({first:true,highScore:total}));
            for(const card of document.querySelectorAll('.sorting-trash')){
                card.click();
                document.querySelector(`.sorting-bin[data-cat="${GARBAGE[card.dataset.id].category}"]`).click();
            }
        }""")
        clear=page.locator('.sorting-clear-total')
        clear.wait_for()
        assert clear.inner_text()=='本次得分 2000 ／ 關卡滿分 2000 分'
        assert clear.bounding_box()['y']+clear.bounding_box()['height']<=page.locator('#finishStageBtn').bounding_box()['y']
        page.locator('#finishStageBtn').tap()
        assert page.locator('.result-stat').inner_text()=='2000 分'
        full=page.get_by_text('關卡滿分 2000 分 · 達成滿分！',exact=True)
        assert full.is_visible()
        assert page.locator('.result-score-board').bounding_box()['y']+page.locator('.result-score-board').bounding_box()['height']<=page.locator('#resultPowers').bounding_box()['y']
    page.set_viewport_size({'width':844,'height':390})
    print('PASS full score on sorting and settlement at 667×375 and 1280×710',flush=True)
    page.evaluate("""async()=>{const {show,screen}=await import('recycle/assets/script/scene.js');const {mountChestSlots}=await import('recycle/assets/script/systems/chestSlots.js');show('<div class="overlay"><div class="dialog"></div></div>');const el=screen.querySelector('.overlay');const clean=mountChestSlots(el.firstChild,[{id:'paper',name:'paper',src:''},{id:'can',name:'can',src:''},{id:'bottle',name:'bottle',src:''}],r=>{window.testReward=r;clean();el.remove()},()=>{});}""")
    page.locator('.chest-slot-lever').tap();page.locator('.chest-slots-button').wait_for();page.locator('.chest-slots-button').tap();assert page.evaluate('!!window.testReward');print('PASS mobile account eye toggles and slot lever/claim',flush=True)
    assert not errors,errors
    b.close()
