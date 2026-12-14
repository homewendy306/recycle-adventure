import {sfx,speakEffect,stopSpokenEffect} from '../core/audio.js';
import {show,screen,onLeave} from '../scene.js';
import {GARBAGE,CATEGORIES} from '../data.js';
import {POWERS} from '../../data/powers.js';
import {CONFIG,stageFullScore} from '../config.js';

const campusBins=new Set(['paper','plastic','general','metal']);
function binImage(category){
  return campusBins.has(category)?`assets/img/ui/bin-${category}-campus.webp`:`assets/img/ui/bin-${category}.svg`;
}

const photoSortingItems=new Set([
  'newspaper','cardboard','exam','receipt','tissue','wrapper',
  'bottle','shampoo','detergent','plasticCup','straw','can','tin','foodCan','mirror','teaFoil','plasticFilm'
]);

function sortingItemImage(id){
  return photoSortingItems.has(id)?`assets/img/sorting/${id}.webp`:GARBAGE[id].image;
}

export function sorting(level,score,done,onComplete){
  const pool=[...level.sorting.pool];
  for(let i=pool.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]]}
  const ids=pool.slice(0,level.sorting.count),remaining=new Set(ids),wrong=new Set();
  let selected=null,earned=0,finished=false,reward=null;
  const power=POWERS.find(p=>p.id===level.id);

  show(`
  <section class="sorting-stage sorting-stage-minimal" data-power="${power.asset}">
    <div class="sorting-bg" style="background-image:url('${level.background}')"></div>
    <div class="sorting-overlay"></div>

    <div class="sorting-shell sorting-shell-minimal">
      <header class="sorting-topbar-minimal">
        <h2><span class="sorting-emblem" aria-hidden="true">♻</span> 最終分類</h2>
        <div class="sorting-mini-stats">
          <span class="sorting-mini-pill">進度 <b id="progress">0 / ${ids.length}</b></span>
          <span class="sorting-mini-pill">加分 <b id="sortingEarned">0</b></span>
        </div>
      </header>

      <div class="sorting-focus-board">
        <section class="sorting-items-panel sorting-items-panel-minimal">
          <div class="items sorting-items-grid sorting-items-grid-minimal" style="--item-count:${ids.length}">
            ${ids.map(id=>`<div tabindex="0" role="button" class="trash sorting-trash sorting-trash-minimal" draggable="true" data-id="${id}"><div class="sorting-trash-art"><img draggable="false" src="${sortingItemImage(id)}" alt=""></div><div class="sorting-trash-name">${GARBAGE[id].name}</div></div>`).join('')}
          </div>
        </section>

        <section class="sorting-bins-panel sorting-bins-panel-minimal">
          <div class="bins sorting-bins-grid sorting-bins-grid-minimal" style="--bin-count:${level.categories.length}">
            ${level.categories.map(c=>`<button class="bin sorting-bin sorting-bin-trashcan" data-cat="${c}" style="--bin-color:${CATEGORIES[c].color}"><span class="sorting-bin-lid" aria-hidden="true"></span><span class="sorting-bin-mouth" aria-hidden="true"></span><span class="sorting-bin-body"><span class="sorting-bin-icon"><img src="${binImage(c)}" alt=""></span><strong>${CATEGORIES[c].name}</strong></span></button>`).join('')}
          </div>
          <p class="feedback sorting-feedback sorting-feedback-minimal" id="feedback" role="status" aria-live="polite">拖曳垃圾，或點選垃圾後點分類桶。</p>
        </section>
      </div>
    </div>

    <div class="sorting-clear-overlay" id="sortingClear" hidden>
      <div class="sorting-score-scrim" aria-hidden="true"></div>
      <div class="sorting-clear-burst" aria-hidden="true"></div>
      <div class="score-scroll">
        <div class="sorting-clear-card">
          <h2 class="sorting-clear-title">第${['','一','二','三'][level.id]||level.id}關完成！</h2>
          <figure class="sorting-gem-feature" id="clearPower" style="--power-color:${power?.color||'#ffd77d'}">
            <div class="sorting-gem-art" aria-hidden="true">
              <span class="reward-orbit"></span>
              <span class="power-gem"><img src="assets/img/ui/power-${power.asset}.png" alt=""></span>
            </div>
            <figcaption>
              <strong>${power?.name||'資源回收之力'}</strong>
              <small id="clearPowerLabel"></small>
            </figcaption>
          </figure>
          <div class="sorting-clear-points">
            <div class="sorting-clear-score"><span>分類加分</span><strong id="clearEarned">0</strong></div>
            <div class="sorting-clear-total">本次得分 <strong id="clearTotal">0</strong> ／ 關卡滿分 <strong>${stageFullScore(level)}</strong> 分</div>
          </div>
        </div>
      </div>
      <footer class="toolbar score-actions">
        <button id="finishStageBtn" class="primary-btn">查看成績</button>
      </footer>
    </div>
  </section>`);

  const stage=screen.querySelector('.sorting-stage');
  let active=true;
  const timers=new Set();
  const later=(fn,ms)=>{const t=setTimeout(()=>{timers.delete(t);if(active&&stage.isConnected)fn()},ms);timers.add(t);};
  const touchController=new AbortController();
  let drag=null,suppressClickCard=null,suppressClickUntil=0;
  function stopDrag(){
    if(!drag)return;
    const old=drag;drag=null;old.ghost?.remove();old.card.classList.remove('touch-dragging');
    stage.querySelectorAll('.sorting-bin.drop-ready').forEach(b=>b.classList.remove('drop-ready'));
    try{if(old.card.hasPointerCapture(old.pointer))old.card.releasePointerCapture(old.pointer)}catch{}
  }
  onLeave(()=>{stopDrag();touchController.abort();active=false;for(const t of timers)clearTimeout(t);timers.clear();stopSpokenEffect()});
  const progressEl=document.getElementById('progress');
  const earnedEl=document.getElementById('sortingEarned');
  const clearEl=document.getElementById('sortingClear');
  const clearEarned=document.getElementById('clearEarned');
  const feedbackEl=document.getElementById('feedback');

  const update=()=>{
    progressEl.textContent=`${ids.length-remaining.size} / ${ids.length}`;
    earnedEl.textContent=earned;
  };
  update();

  function celebrateFinish(){
    if(finished||!active||!stage.isConnected) return;
    finished=true;
    sfx('clear');
    const total=score+earned+CONFIG.score.clear;
    clearEarned.textContent = `+${earned}`;
    stage.querySelector('#clearTotal').textContent=total;
    if(reward){
      stage.querySelector('#clearPowerLabel').textContent=reward.online?'本機通關 · 線上保存狀態見結算畫面':reward.first?'獲得資源回收之力！':'已收藏 · 本次不重複獲得';
    }
    stage.classList.add('sorting-finished');
    stage.querySelector('.sorting-shell').inert=true;
    clearEl.hidden=false;
    requestAnimationFrame(()=>{if(active)clearEl.classList.add('show')});
    const finishBtn=document.getElementById('finishStageBtn');
    finishBtn.onclick=e=>{if(!active||e.currentTarget.disabled)return;e.currentTarget.disabled=true;done(total,earned,reward)};
    finishBtn.focus({preventScroll:true});
  }

  function flashBin(cat,success){
    const bin=screen.querySelector(`.sorting-bin[data-cat="${cat}"]`);
    if(!bin) return;
    bin.classList.remove('ok','wrong');
    void bin.offsetWidth;
    bin.classList.add(success?'ok':'wrong');
  }

  function place(id,cat,dropPoint){
    if(!active||!id||!remaining.has(id)||finished)return;
    const item=GARBAGE[id];
    const card=screen.querySelector(`[data-id="${id}"]`);
    if(item.category!==cat){
      sfx('wrong');
      wrong.add(id);
      flashBin(cat,false);
      feedbackEl.textContent='分類錯誤';
      card?.classList.remove('correct-pop');
      card?.classList.add('wrong-shake');
      later(()=>card?.classList.remove('wrong-shake'),420);
      return;
    }
    sfx('correct');
    if(!wrong.has(id)) earned+=CONFIG.score.sorting;
    remaining.delete(id);
    selected=null;
    flashBin(cat,true);
    feedbackEl.textContent='分類正確';
    update();
    if(card){
      // Preserve the original slot so the remaining items never jump sideways.
      const img=card.querySelector('img');
      const mouth=stage.querySelector(`.sorting-bin[data-cat="${cat}"] .sorting-bin-mouth`);
      const binArt=stage.querySelector(`.sorting-bin[data-cat="${cat}"] .sorting-bin-icon img`);
      if(img&&mouth&&img.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const a=img.getBoundingClientRect(),sceneBounds=stage.getBoundingClientRect();
        const artBox=binArt?.getBoundingClientRect();
        const opening=mouth.getBoundingClientRect();
        let targetX=opening.left+opening.width/2,targetY=opening.top+opening.height/2;
        if(artBox?.width>0&&artBox?.height>0&&binArt.naturalWidth){
          const scale=Math.min(artBox.width/binArt.naturalWidth,artBox.height/binArt.naturalHeight);
          const renderedHeight=binArt.naturalHeight*scale;
          targetX=artBox.left+artBox.width/2;
          targetY=artBox.top+(artBox.height-renderedHeight)/2+renderedHeight*(campusBins.has(cat)?.168:.203);
        }
        const startX=dropPoint?.x??a.left+a.width/2,startY=dropPoint?.y??a.top+a.height/2;
        const dx=targetX-startX,dy=targetY-startY;
        const flying=img.cloneNode();
        flying.className='sorting-flying-item';
        flying.setAttribute('aria-hidden','true');
        Object.assign(flying.style,{
          left:`${startX-a.width/2-sceneBounds.left}px`,top:`${startY-a.height/2-sceneBounds.top}px`,
          width:`${a.width}px`,height:`${a.height}px`
        });
        stage.append(flying);
        flying.animate([
          {transform:'translate(0,0) rotate(0) scale(1)',opacity:1,offset:0},
          {transform:`translate(${dx*.86}px,${dy*.78-14}px) rotate(${dx<0?-21:21}deg) scale(.56)`,opacity:1,offset:.68},
          {transform:`translate(${dx}px,${dy+6}px) rotate(${dx<0?-36:36}deg) scale(.11)`,opacity:0,offset:1}
        ],{duration:345,easing:'cubic-bezier(.22,.45,.47,1)',fill:'forwards'});
        later(()=>flying.remove(),355);
      }
      card.classList.remove('selected','wrong-shake');
      card.classList.add('sorted');
      card.draggable=false;
      card.tabIndex=-1;
      card.setAttribute('aria-hidden','true');
      later(()=>{
        if(card.isConnected) card.remove();
      },360);
    }
    if(!remaining.size){
      // Commit as soon as the final item is sorted, even if the player leaves before the animation.
      reward=onComplete?.(score+earned+CONFIG.score.clear,earned)??null;
      later(celebrateFinish,420);
    }
  }

  for(const el of screen.querySelectorAll('.sorting-trash')){
    el.onclick=()=>{
      if(suppressClickCard===el&&performance.now()<suppressClickUntil)return;
      if(!remaining.has(el.dataset.id)||finished)return;
      selected=el.dataset.id;
      screen.querySelectorAll('.sorting-trash').forEach(x=>x.classList.toggle('selected',x===el));
      feedbackEl.textContent='已選擇：'+GARBAGE[selected].name;
    };
    el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();el.click()}};
    el.ondragstart=e=>{if(drag){e.preventDefault();return}if(!remaining.has(el.dataset.id)||finished){e.preventDefault();return}selected=el.dataset.id;e.dataTransfer.setData('text/plain',el.dataset.id);e.dataTransfer.effectAllowed='move';screen.querySelectorAll('.sorting-trash').forEach(x=>x.classList.toggle('selected',x===el))};
  }
  // Native HTML drag/drop is retained for mouse; fingers and pens use pointer capture.
  const opts={signal:touchController.signal};
  const binAt=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('.sorting-bin');
  const clearReady=()=>stage.querySelectorAll('.sorting-bin.drop-ready').forEach(b=>b.classList.remove('drop-ready'));
  for(const card of stage.querySelectorAll('.sorting-trash')){
    card.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse'||e.button!==0||drag||finished||!remaining.has(card.dataset.id))return;
      drag={pointer:e.pointerId,card,id:card.dataset.id,x:e.clientX,y:e.clientY,ghost:null};
      try{card.setPointerCapture(e.pointerId)}catch{}
    },opts);
    card.addEventListener('pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return;
      if(!drag.ghost&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>7){
        const rect=card.getBoundingClientRect();
        const ghost=card.cloneNode(true);ghost.className='sorting-touch-ghost';ghost.removeAttribute('data-id');ghost.removeAttribute('tabindex');ghost.removeAttribute('role');ghost.removeAttribute('draggable');ghost.setAttribute('aria-hidden','true');
        Object.assign(ghost.style,{width:`${rect.width}px`,height:`${rect.height}px`});
        document.body.append(ghost);drag.ghost=ghost;card.classList.add('touch-dragging');
        selected=drag.id;stage.querySelectorAll('.sorting-trash').forEach(x=>x.classList.toggle('selected',x===card));
      }
      if(!drag.ghost)return;
      e.preventDefault();drag.ghost.style.left=`${e.clientX}px`;drag.ghost.style.top=`${e.clientY}px`;clearReady();binAt(e)?.classList.add('drop-ready');
    },opts);
    card.addEventListener('pointerup',e=>{
      if(drag?.pointer!==e.pointerId)return;
      const {ghost,id}=drag,bin=ghost?binAt(e):null;stopDrag();
      if(!ghost)return; // A normal tap is handled by click; do not fire both paths.
      suppressClickCard=card;suppressClickUntil=performance.now()+350;
      e.preventDefault();
      if(bin&&stage.contains(bin)&&active&&!finished&&remaining.has(id)){speakEffect(CATEGORIES[bin.dataset.cat].name);place(id,bin.dataset.cat,{x:e.clientX,y:e.clientY})}
    },opts);
    for(const type of ['pointercancel','lostpointercapture'])card.addEventListener(type,e=>{if(drag?.pointer===e.pointerId)stopDrag()},opts);
    card.addEventListener('contextmenu',e=>e.preventDefault(),opts);
  }
  document.addEventListener('gameinputreset',stopDrag,opts);
  for(const b of screen.querySelectorAll('.sorting-bin')){
    b.ondragover=e=>{e.preventDefault();b.classList.add('drop-ready');e.dataTransfer.dropEffect='move'};
    b.ondragleave=e=>{if(!b.contains(e.relatedTarget))b.classList.remove('drop-ready')};
    b.ondrop=e=>{
      e.preventDefault();
      b.classList.remove('drop-ready');
      const id=e.dataTransfer.getData('text/plain');
      if(active&&!finished&&remaining.has(id))speakEffect(CATEGORIES[b.dataset.cat].name);
      place(id,b.dataset.cat,{x:e.clientX,y:e.clientY});
    };
    b.onclick=()=>{
      if(!active||finished)return;
      speakEffect(CATEGORIES[b.dataset.cat].name);
      place(selected,b.dataset.cat);
    };
  }
}
