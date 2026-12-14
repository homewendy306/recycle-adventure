"""Browser UI using isolated route interception: no real backend writes or external calls."""
from pathlib import Path
from urllib.parse import urlparse
import mimetypes,json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
origin='http://recycle-test.invalid'
api='https://recycle-adventure-api.onrender.com/api/v1'
user={'id':'fixture-user','username':'fixture_user','displayName':'測試玩家 <安全>'}
stages=[{'id':i,'name':('中正堂','弘道樓','游泳池')[i-1] if i<=3 else f'測試關卡 {i}','isActive':i<=2,'maxScore':100000,'minPlaySeconds':3} for i in range(1,11)]
calls=[]
login_state={'ok':False}

def intercept(route):
    req=route.request;url=req.url
    if url.startswith(api+'/'):
        path=url[len(api):]; calls.append((req.method,path)); headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Credentials':'true','Access-Control-Allow-Headers':'authorization,content-type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'}
        if req.method=='OPTIONS':route.fulfill(status=204,headers=headers);return
        def response(data=None,status=200,error=None):
            route.fulfill(status=status,headers=headers,content_type='application/json',body=json.dumps({'success':not error,**({'data':data} if not error else {'error':{'code':error}})}))
        if path=='/auth/refresh':
            if login_state['ok']:response({'user':user,'accessToken':'mock-access','expiresIn':900})
            else:response(status=401,error='NO_REFRESH_TOKEN')
        elif path=='/auth/register':response({'user':user},201)
        elif path=='/auth/login':login_state['ok']=True;response({'user':user,'accessToken':'mock-access','expiresIn':900})
        elif path=='/auth/logout':login_state['ok']=False;response({})
        elif path=='/auth/me':response({'user':user})
        elif path=='/stages':response(stages)
        elif path=='/collections':response({'total':10,'collected':1,'progress':10,'isAllCollected':False,'items':[{'stageId':s['id'],'powerName':s['name']+'之力','isCollected':s['id']==1,'isActive':s['isActive']} for s in stages]})
        elif path=='/records':response({'totalStages':10,'clearedStages':1,'totalHighScore':0,'records':[{'stageId':s['id'],'stageName':s['name'],'highScore':0 if s['id']==1 else None,'isCleared':s['id']==1} for s in stages]})
        elif path.startswith('/records/'):response({'stageId':int(path.split('/')[-1]),'stageName':'中正堂','highScore':0})
        elif path.startswith('/leaderboards/'):response({'stageId':int(path.split('/')[-1]),'totalPlayers':128,'limit':100,'rankings':[{'rank':1,'displayName':'<script>not executable</script>','score':3000,'isMe':False}],'myRanking':{'rank':128,'displayName':user['displayName'],'score':0,'isInTop100':False}})
        elif path.endswith('/start'):response(status=409,error='STAGE_INACTIVE')
        elif path.startswith('/stages/'):response(stages[int(path.split('/')[-1])-1])
        else:response(status=404,error='NOT_FOUND')
        return
    if url.startswith(origin+'/'):
        path=urlparse(url).path.lstrip('/') or 'index.html';f=root/path
        if f.is_file():route.fulfill(path=str(f),content_type=mimetypes.guess_type(f)[0] or 'application/octet-stream')
        else:route.fulfill(status=404,body='Not found')
        return
    route.abort()

with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    page=b.new_page(viewport={'width':1366,'height':768},reduced_motion='reduce');page.set_default_timeout(8000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.route('**/*',intercept)
    page.goto(origin+'/index.html',wait_until='domcontentloaded');frame=page;frame.locator('#start').wait_for();frame.locator('#accountBtn').click();frame.locator('#accountSwitch').click();frame.locator('#accountName').fill('fixture_user');frame.locator('#accountPassword').fill('fixture-pass');frame.locator('#accountConfirm').fill('fixture-pass');frame.locator('[data-eye="accountPassword"]').click();assert frame.locator('#accountPassword').get_attribute('type')=='text';frame.locator('[data-eye="accountPassword"]').click();assert frame.locator('#accountPassword').get_attribute('type')=='password';frame.locator('#accountSubmit').click();frame.get_by_text('註冊成功，請登入。').wait_for();assert frame.locator('#accountPassword').input_value()=='';frame.locator('#accountPassword').fill('fixture-pass');frame.locator('#accountSubmit').click();frame.get_by_text('會員 · 測試玩家 <安全>').wait_for();frame.locator('#powersHome').click();frame.locator('.member-collection').wait_for();assert frame.locator('.power-tile').count()==10;assert frame.locator('#finalEntry').is_disabled();frame.locator('#powerStages').click();frame.locator('#stage3').wait_for();assert frame.locator('#stage3').is_disabled();frame.locator('#mapRanking').click();frame.get_by_text('我的排名：第 128 名 · 0 分').wait_for();assert frame.locator('#rankTable script').count()==0;frame.locator('#rankClose').click();frame.locator('#btnRecord').click();frame.locator('#recordBody table').wait_for();assert frame.locator('#recordBody td').all_text_contents().count('0')==1;frame.locator('#closeModalBtn').click();frame.locator('#mapMode').click();assert frame.locator('#stage3').is_enabled();before=len([c for c in calls if c[1].endswith('/start')]);frame.locator('#stage3').click();frame.locator('canvas').wait_for();assert len([c for c in calls if c[1].endswith('/start')])==before;frame.locator('#btnHome').click();frame.locator('#start').wait_for();frame.locator('#accountBtn').click();frame.get_by_text('訪客模式 · 可直接遊玩').wait_for();assert not errors,errors
    print('PASS: Chromium home, register/login, eye toggle, member collections (10), inactive stage, rank 128, zero record, guest stage 3, logout. All network calls mocked.',flush=True)
    page.close();b.close()
