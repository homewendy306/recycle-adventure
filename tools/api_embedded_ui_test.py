"""Real Chromium DOM, embedded project modules, mocked fetch; no live HTTP or Cookie testing."""
from pathlib import Path
import re,json,base64
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
modules={}
for f in (root/'assets').rglob('*.js'):
    key=f.relative_to(root).as_posix()
    s=f.read_text();s=re.sub(r'(\bfrom\s*[\"\'])(\.[^\"\']+)([\"\'])',lambda m:m[1]+'recycle/'+(f.parent/m[2]).resolve().relative_to(root).as_posix()+m[3],s)
    s=s.replace('import.meta.url',json.dumps('https://recycle-test.invalid/'+key))
    modules['recycle/'+key]='data:text/javascript;base64,'+base64.b64encode(s.encode()).decode()
html=(root/'index.html').read_text();html=re.sub(r'<link[^>]*>', '', html);html=re.sub(r'<script type="module"[^>]*></script>', '',html)
css='\n'.join((root/'assets/style'/f).read_text() for f in ['index.css','defeat.css','postgame.css','viewport.css','mobile.css'])
mock=r'''
window.mockCalls=[];window.signed=false;
const rememberedStore=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>rememberedStore.get(k)??null,setItem:(k,v)=>rememberedStore.set(k,String(v)),removeItem:k=>rememberedStore.delete(k)}});
const tabStore=new Map();Object.defineProperty(window,'sessionStorage',{value:{getItem:k=>tabStore.get(k)??null,setItem:(k,v)=>tabStore.set(k,String(v)),removeItem:k=>tabStore.delete(k)}});
const user={id:'fixture-user',username:'fixture_user',displayName:'測試玩家 <安全>'};const stages=Array.from({length:10},(_,i)=>({id:i+1,name:['中正堂','弘道樓','游泳池'][i]||`測試關卡 ${i+1}`,isActive:true,maxScore:100000,minPlaySeconds:3}));
window.fetch=async (url,opts)=>{if(url.endsWith('/health')){mockCalls.push('/health');return new Response(JSON.stringify({status:'ok'}),{status:200})}const path=url.split('/api/v1')[1];mockCalls.push(path);const ok=(data,status=200)=>new Response(JSON.stringify({success:true,data}),{status});const err=(code,status)=>new Response(JSON.stringify({success:false,message:code==='INVALID_CREDENTIALS'?'API 原文：帳號密碼不符':code==='RATE_LIMITED'?'API 原文：<b>請稍後重試</b>':undefined,error:{code}}),{status});const identity=()=>({user,accessToken:'fixture-token',expiresIn:900});
if(path==='/auth/refresh')return signed?ok(identity()):err('NO_REFRESH_TOKEN',401);if(path==='/auth/register')return ok({user},201);if(path==='/auth/login'){if(window.badLogin)return err('INVALID_CREDENTIALS',401);signed=true;return ok(identity())}if(path==='/auth/logout'){signed=false;return ok({})}if(path==='/auth/me')return ok({user});if(path==='/stages')return ok(stages.map(stage=>({...stage,isActive:stage.id===3&&window.closedPool?false:stage.isActive})));if(path==='/collections')return ok({total:10,collected:1,progress:10,isAllCollected:false,items:stages.map(s=>({stageId:s.id,powerName:s.name+'之力',isCollected:s.id===1,isActive:s.isActive}))});if(path==='/records')return ok({totalStages:10,clearedStages:1,totalHighScore:0,records:stages.map(s=>({stageId:s.id,stageName:s.name,highScore:s.id===1?0:null,isCleared:s.id===1}))});if(path.startsWith('/records/'))return ok({stageId:1,stageName:'中正堂',highScore:0});if(path.startsWith('/leaderboards/')&&window.badRanking)return err('RATE_LIMITED',429);if(path.startsWith('/leaderboards/'))return ok({stageId:Number(path.split('/').at(-1)),rankings:[{rank:1,displayName:'<script>not executable<\/script>',score:3000,isMe:false},{rank:2,displayName:'第二名測試',score:2500,isMe:false},{rank:3,displayName:'第三名測試',score:2000,isMe:false}],myRanking:{rank:128,displayName:user.displayName,score:0,isInTop100:false},totalPlayers:128,limit:100});if(path.endsWith('/start'))return err('STAGE_INACTIVE',409);if(path.startsWith('/stages/'))return ok(stages[Number(path.split('/').at(-1))-1]);return err('NOT_FOUND',404)};
'''
html=html.replace('</head>','<style>'+css+'</style><script type="importmap">'+json.dumps({'imports':modules})+'</script><script>'+mock+'</script></head>').replace('</body>','<script type="module">import "recycle/assets/script/core/viewport.js";import "recycle/assets/script/main.js";</script></body>')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':1280,'height':710},reduced_motion='reduce');page.set_default_timeout(5000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('https://**/*',lambda route:route.abort());page.set_content(html,wait_until='domcontentloaded')
    page.locator('#start').wait_for();assert not page.evaluate("mockCalls.includes('/auth/refresh')");page.locator('#accountBtn').click();assert not page.locator('#rememberAccount').is_checked()
    assert page.locator('#accountPassword').get_attribute('type')=='password'
    assert page.locator('[data-eye="accountPassword"] .fa-eye-slash').count()==1
    assert page.locator('[data-eye="accountPassword"] svg').is_visible() # CDN blocked, offline fallback
    # Verify client-side format errors do not send account API requests.
    before=page.evaluate('mockCalls.length');page.locator('#accountName').fill('!');page.locator('#accountSubmit').click();assert page.locator('#accountName').get_attribute('aria-invalid')=='true';assert page.evaluate('mockCalls.length')==before
    page.locator('#accountName').fill('fixture_user');page.locator('#accountPassword').fill('fixture-pass');page.locator('[data-eye="accountPassword"]').click();assert page.locator('[data-eye="accountPassword"] .fa-eye').count()==1
    page.evaluate('window.badLogin=true');page.locator('#accountSubmit').click();page.locator('#accountMessage').get_by_text('HTTP 401 · API 原文：帳號密碼不符').wait_for();assert page.locator('#apiMessageLayer').count()==0;assert page.locator('#accountPassword').get_attribute('type')=='password';assert page.locator('#accountPassword').input_value()==''
    page.evaluate('window.badLogin=false');page.locator('#accountSwitch').click()
    assert page.locator('[data-eye="accountConfirm"] .fa-eye-slash').count()==1
    page.locator('[data-eye="accountConfirm"]').click();assert page.locator('#accountConfirm').get_attribute('type')=='text';assert page.locator('#accountPassword').get_attribute('type')=='password';assert page.locator('[data-eye="accountConfirm"] .fa-eye').count()==1
    page.locator('[data-eye="accountConfirm"]').click();assert page.locator('#accountConfirm').get_attribute('type')=='password'
    # Check real dialog bounds with desktop and narrow single-document viewport.
    for width,height in [(1280,710),(1024,600),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        card=page.locator('.modal-card');rect=card.bounding_box();assert rect['x']>=-1 and rect['x']+rect['width']<=width+1,(width,rect)
        assert card.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),width
        page.locator('#accountGuest').scroll_into_view_if_needed();assert page.locator('#accountGuest').is_visible()
    page.set_viewport_size({'width':1280,'height':710});page.locator('#accountName').fill('fixture_user');page.locator('#accountPassword').fill('fixture-pass');page.locator('#accountConfirm').fill('fixture-pass');page.locator('[data-eye="accountPassword"]').click();assert page.locator('#accountPassword').get_attribute('type')=='text';page.locator('[data-eye="accountPassword"]').click();assert page.locator('#accountPassword').get_attribute('type')=='password';page.locator('#accountSubmit').click();page.get_by_text('註冊成功，請登入。').wait_for();assert page.locator('#accountPassword').input_value()=='';page.locator('#accountPassword').fill('fixture-pass');page.locator('#rememberAccount').check();page.locator('#accountSubmit').click();page.get_by_text('會員 · 測試玩家 <安全>').wait_for();assert page.evaluate("localStorage.getItem('recycle-remembered-username-production')")=='fixture_user';assert not page.evaluate("JSON.stringify([...rememberedStore.values()]).includes('fixture-pass')||JSON.stringify([...rememberedStore.values()]).includes('fixture-token')");saved_local=page.evaluate('Array.from(rememberedStore.entries())');saved_tab=page.evaluate('Array.from(tabStore.entries())');assert any('fixture-token' in v for k,v in saved_tab);page.locator('#powersHome').click();page.locator('.member-collection').wait_for();assert page.locator('.power-tile').count()==10
    for width,height in [(1280,710),(844,390),(390,844)]:
        page.set_viewport_size({'width':width,'height':height})
        center_offset=page.locator('.power-tile.owned .power-gem').evaluate('''(el)=>{
          const a=el.getBoundingClientRect(), b=el.parentElement.getBoundingClientRect();
          return Math.abs((a.left+a.right-b.left-b.right)/2);
        }''')
        assert center_offset<1,(width,center_offset)
    page.set_viewport_size({'width':1280,'height':710})
    assert page.locator('.power-tile.owned .collection-energy').count()==1
    assert page.locator('.power-tile.pending .collection-energy').count()==0
    assert page.locator('#finalEntry').is_disabled();page.locator('#powerStages').click();page.locator('#stage4 small').get_by_text('開發中 · 線上已開放',exact=True).wait_for()
    assert page.locator('button.campus-pin').count()==3
    assert page.locator('.campus-future').count()==7
    assert page.locator('#stage3').is_enabled()
    before=page.evaluate('mockCalls.length')
    page.locator('#stage4').click()
    assert page.evaluate('mockCalls.length')==before
    page.evaluate('window.closedPool=true')
    page.locator('#mapMode').click()
    assert page.locator('#stage3').is_enabled()
    page.locator('#mapMode').click()
    page.locator('#stage3 small').get_by_text('線上未開放',exact=True).wait_for()
    assert page.locator('#stage3').is_disabled()
    page.locator('#mapRanking').click();page.get_by_text('我的排名：第 128 名 · 0 分').wait_for();assert page.locator('#rankTable script').count()==0
    assert page.locator('.leaderboard-table tbody tr[data-medal]').count()==3
    assert page.locator('.leaderboard-table tbody tr').first.locator('td').last.inner_text()=='3,000'
    assert page.locator('.leaderboard-table').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
    page.evaluate('window.badRanking=true');page.locator('#rankStage').select_option('2');toast=page.locator('#apiMessageLayer .api-message');toast.get_by_text('HTTP 429 · API 原文：<b>請稍後重試</b>').wait_for();assert toast.locator('b').count()==0;assert toast.evaluate('(e)=>getComputedStyle(e).pointerEvents')=='none';assert toast.bounding_box()['y']<250;page.locator('#rankClose').click();page.locator('#btnRecord').click();page.locator('#recordBody table').wait_for();assert page.locator('#recordBody td').all_text_contents().count('0')==1;assert page.locator('#recordBody tbody tr').count()==10;assert page.locator('#recordStage,#recordDetail').count()==0;assert '單關紀錄' not in page.locator('#recordBody').inner_text();assert not page.evaluate("mockCalls.some(path=>path.startsWith('/records/'))");page.locator('#closeModalBtn').click();page.locator('#mapMode').click();assert page.locator('#stage3').is_enabled();page.locator('#homeBack').click();page.locator('#accountBtn').click();page.get_by_text('訪客模式 · 可直接遊玩').wait_for();page.locator('#accountBtn').click();assert page.locator('#accountName').input_value()=='fixture_user';assert page.locator('#rememberAccount').is_checked();assert page.locator('#accountPassword').input_value()=='';page.locator('#rememberAccount').uncheck();assert page.evaluate("localStorage.getItem('recycle-remembered-username-production')") is None;assert not errors,errors
    print('PASS: form HTTP 401 server text, global HTTP 429 server text, safe text and non-blocking message; embedded Chromium invalid credentials/validation, Font Awesome class and offline SVG, both eyes, three viewport widths, register/login, 10 collection slots, inactive stage, rank 128 and safe text, zero score, guest map and logout.')
    restored=b.new_page(viewport={'width':1280,'height':710});restored.set_default_timeout(5000);restored.route('https://**/*',lambda route:route.abort());restored_errors=[];restored.on('pageerror',lambda e:restored_errors.append(str(e)))
    seeded='for(const [k,v] of '+json.dumps(saved_local)+')rememberedStore.set(k,v);for(const [k,v] of '+json.dumps(saved_tab)+')tabStore.set(k,v);'
    restored.set_content(html.replace('const user={id:',seeded+'const user={id:',1),wait_until='domcontentloaded')
    restored.get_by_text('會員 · 測試玩家 <安全>',exact=True).wait_for();restored.wait_for_function("mockCalls.includes('/auth/me')&&mockCalls.includes('/collections')");assert not restored.evaluate("mockCalls.includes('/auth/login')||mockCalls.includes('/auth/refresh')");assert not restored_errors,restored_errors
    restored.locator('#accountBtn').click();restored.get_by_text('訪客模式 · 可直接遊玩',exact=True).wait_for();assert restored.evaluate("sessionStorage.getItem('recycle-access-session-production')") is None
    print('PASS: fresh Chromium DOM seeded from saved login restores same member without login/refresh; logout removes stored access token.')
    b.close()
