import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {runInNewContext} from 'node:vm';

const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');

async function play(dir){
  const {LEVELS,GARBAGE,CATEGORIES}=await import(pathToFileURL(resolve(dir,'assets/script/data.js')));
  const {POWERS}=await import(pathToFileURL(resolve(dir,'assets/data/powers.js')));
  const {CONFIG}=await import(pathToFileURL(resolve(dir,'assets/script/config.js')));
  const source=path=>readFileSync(resolve(dir,'assets',path),'utf8')
    .replace(/^import .*;$/gm,'').replace(/^export /gm,'');
  const mapPath=resolve(dir,'assets/data/campusMap.js');
  let mapSource='';
  try{mapSource=readFileSync(mapPath,'utf8').replace(/^export /gm,'')}
  catch(error){if(error.code!=='ENOENT')throw error}

  const globals=new Map();
  const frames=new Map();
  const shots={};
  const spoken=[];
  let callbacks,level,timer=0;
  const makeNode=tag=>({
    tag,dataset:{},textContent:'',hidden:/\shidden(?:\s|>)/.test(tag),disabled:/\sdisabled(?:\s|>)/.test(tag),
    classList:{add(){},remove(){},toggle(){}},isConnected:true,remove(){this.isConnected=false},style:{},setAttribute(){},focus(){},addEventListener(){},
    click(){assert(!this.disabled&&this.onclick,'button must be enabled and bound');this.onclick({currentTarget:this})},
    querySelector(){return null}
  });
  function makeSurface(){
    const surface=makeNode('');
    let html='',ids=new Map(),items=new Map(),bins=new Map();
    const stage=makeNode('section');
    stage.querySelector=s=>surface.querySelector(s);
    Object.defineProperty(surface,'innerHTML',{
      get:()=>html,
      set(value){
        html=value;
        ids=new Map();items=new Map();bins=new Map();
        for(const tag of html.match(/<[^>]+>/g)??[]){
          const id=tag.match(/\bid="([^"]+)"/)?.[1];
          const itemId=tag.match(/\bdata-id="([^"]+)"/)?.[1];
          const cat=tag.match(/\bdata-cat="([^"]+)"/)?.[1];
          if(id)ids.set(id,makeNode(tag));
          if(itemId)items.set(itemId,Object.assign(makeNode(tag),{dataset:{id:itemId}}));
          if(cat)bins.set(cat,Object.assign(makeNode(tag),{dataset:{cat}}));
        }
      }
    });
    surface.querySelector=s=>{
      if(s.startsWith('#'))return ids.get(s.slice(1))??null;
      if(s==='.sorting-stage'||s==='.sorting-shell')return stage;
      const item=s.match(/^\[data-id="([^"]+)"\]$/);
      const bin=s.match(/^\.sorting-bin\[data-cat="([^"]+)"\]$/);
      return item?items.get(item[1]):bin?bins.get(bin[1]):null;
    };
    surface.querySelectorAll=s=>Array.from((s==='.sorting-trash'?items:bins).values());
    return surface;
  }
  const screen=makeSurface(),overlay=makeSurface();
  globals.set('screen',screen);globals.set('overlay',overlay);
  for(const id of ['btnHome','btnRecord','btnSound','btnPause','btnFullscreen'])globals.set(id,makeNode('button'));
  const get=id=>globals.get(id)??screen.querySelector('#'+id)??overlay.querySelector('#'+id);
  const document={querySelector:s=>get(s.slice(1)),getElementById:get};
  const math=Object.create(Math);math.random=()=>.43;
  runInNewContext([
    mapSource,source('script/systems/save.js'),source('script/scene.js'),source('script/scenes/sortingScene.js'),source('script/main.js')
  ].join('\n'),{
    LEVELS,GARBAGE,CATEGORIES,POWERS,CONFIG,document,Math:math,
    sfx(){},speakEffect(text){spoken.push(text)},stopSpokenEffect(){},setMusic(){},initFullscreen(){},toggleFullscreen(){},isFullscreen(){return false},fullscreenLabel(){return '全螢幕'},
    getAudioSettings(){return {musicEnabled:true,musicVolume:55,sfxEnabled:true,sfxVolume:75}},setAudioSettings(){},
    battle(l,cb){level=l;callbacks=cb;screen.innerHTML='<canvas id="game"></canvas>'},
    addEventListener(){},window:{addEventListener(){}},requestAnimationFrame:fn=>fn(),
    setTimeout(fn){frames.set(++timer,fn);return timer},clearTimeout(id){frames.delete(id)}
  });

  const click=id=>{assert(get(id),'missing '+id);get(id).click()};
  const shot=(label,surface=screen)=>{shots[label]=surface.innerHTML};
  function bossWin(expectedStage,includeWrong){
    assert.equal(level.id,expectedStage);
    callbacks.win(550);
    shot(`sorting-${expectedStage}-${includeWrong}`);
    assert(get('sortingClear').hidden&&get('btnPause').disabled);
    const spokenBefore=spoken.length;
    const items=screen.querySelectorAll('.sorting-trash');
    assert.equal(items.length,6);
    for(const [index,item] of items.entries()){
      const id=item.dataset.id,cat=GARBAGE[id].category;
      const pick=wanted=>screen.querySelector(`.sorting-bin[data-cat="${wanted}"]`);
      if(index===0&&includeWrong){
        item.onkeydown({key:'Enter',preventDefault(){}});
        pick(level.categories.find(c=>c!==cat)).click();
        assert.equal(get('feedback').textContent,'分類錯誤');
      }
      if(index===1){
        const transfer={setData(type,value){this.value=value},getData(){return this.value}};
        item.ondragstart({dataTransfer:transfer});
        pick(cat).ondrop({dataTransfer:transfer,preventDefault(){},clientX:20,clientY:30});
      }else{item.click();pick(cat).click()}
    }
    if(dir===project){
      assert.equal(spoken.length-spokenBefore,includeWrong?7:6);
      assert.equal(spoken.at(-1),CATEGORIES[GARBAGE[items.at(-1).dataset.id].category].name);
    }
    for(const [id,fn] of frames){frames.delete(id);fn()}
    const expected=includeWrong?500:600;
    assert.equal(get('progress').textContent,'6 / 6');
    assert.equal(get('clearEarned').textContent,`+${expected}`);
    assert(!get('sortingClear').hidden);
    if(dir===project){
      assert.match(screen.innerHTML,/id="sortingClear"[^>]*>\s*<div class="sorting-score-scrim"/);
      assert.match(screen.innerHTML,/class="sorting-gem-art"[\s\S]*<footer class="toolbar score-actions">\s*<button id="finishStageBtn"/);
    }
    click('finishStageBtn');
    assert.match(screen.innerHTML,new RegExp(`result-stat">${850+expected}<`));
    if(dir===project)assert.match(screen.innerHTML,/class="result-crystal-art"[\s\S]*<footer class="toolbar score-actions">\s*<button id="resultPowers"/);
    shot(`result-${expectedStage}-${includeWrong}`);
  }
  click('start');click('stage1');bossWin(1,true);
  click('btnRecord');assert.match(overlay.innerHTML,/中正堂/);shot('records',overlay);click('closeModalBtn');
  click('btnSound');assert.match(overlay.innerHTML,/音效設定/);shot('audio',overlay);click('audioDone');
  click('retry');bossWin(1,false);
  click('homeBtn2');assert(get('stage1')&&get('stage2'));
  click('stage1');bossWin(1,false);
  click('resultPowers');assert(get('finalEntry').disabled);shot('collection-1');
  if(dir===project)assert.match(screen.innerHTML,/<footer class="adventure-actions">[\s\S]*id="finalEntry"[\s\S]*<\/footer>/);
  click('powerBack');assert(get('start'));
  click('powersHome');click('powerStages');assert(get('stage2'));
  click('stage2');bossWin(2,false);
  click('resultPowers');assert(get('finalEntry').disabled);click('powerStages');click('stage3');bossWin(3,false);
  click('resultPowers');assert.match(screen.innerHTML,/class="adventure-page finale"/);shot('ending');
  if(dir===project)assert.match(screen.innerHTML,/<\/header>\s*<div class="fusion-visual">[\s\S]*power-final\.png[\s\S]*<footer class="adventure-actions">[\s\S]*id="finalCollection"/);
  click('finalHome');assert(get('start'));
  click('powersHome');assert.match(screen.innerHTML,/重看結局/);shot('collection-2');
  click('finalEntry');assert.equal(screen.innerHTML,shots.ending);
  click('finalCollection');assert.equal(screen.innerHTML,shots['collection-2']);
  return shots;
}

const actual=await play(project);
if(process.argv[2]){
  const baseline=await play(resolve(process.argv[2]));
  const normalize=html=>html
    .replace(/<div class="sorting-score-scrim" aria-hidden="true"><\/div>\s*/g,'')
    .replace(/<footer class="toolbar score-actions">([\s\S]*?)<\/footer>/g,'<div class="toolbar score-actions">$1</div>');
  for(const label of Object.keys(actual)){
    if(label==='ending'||label.startsWith('collection-'))continue;
    assert.equal(normalize(actual[label]),normalize(baseline[label]),label);
  }
}
console.log('PASS: three Boss wins, sort by key/click/drag, results, retry, stage selection, collection, ending, records and sound');
