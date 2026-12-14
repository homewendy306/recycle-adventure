// Independent, baked PNG clips; all positions use the same foot anchor.
const atlas=new Image();atlas.src=new URL('../../img/bosses/boss01-atlas.png',import.meta.url).href;
const fallback=new Image();fallback.src=new URL('../../img/bosses/boss01.png',import.meta.url).href;
const effects=new Image();effects.src=new URL('../../img/effects/boss-attack-atlas.png',import.meta.url).href;
const secondAtlas=new Image();secondAtlas.src=new URL('../../img/bosses/boss02-atlas.png',import.meta.url).href;
const secondFallback=new Image();secondFallback.src=new URL('../../img/bosses/boss02.png',import.meta.url).href;
const secondEffects=new Image();secondEffects.src=new URL('../../img/effects/boss02-attack-atlas.png',import.meta.url).href;
const general1=new Image();general1.src=new URL('../../img/bosses/boss01-general-atlas.png',import.meta.url).href;
const general2=new Image();general2.src=new URL('../../img/bosses/boss02-general-atlas.png',import.meta.url).href;
const thirdAtlas=new Image();thirdAtlas.src=new URL('../../img/bosses/boss03-atlas.png',import.meta.url).href;
const thirdFallback=new Image();thirdFallback.src=new URL('../../img/bosses/boss03.png',import.meta.url).href;
const general3=new Image();general3.src=new URL('../../img/bosses/boss03-general-atlas.png',import.meta.url).href;
const general3Fallback=new Image();general3Fallback.src=new URL('../../img/bosses/boss03-general.png',import.meta.url).href;
const general1Fallback=new Image();general1Fallback.src=new URL('../../img/bosses/boss01-general.png',import.meta.url).href;
const general2Fallback=new Image();general2Fallback.src=new URL('../../img/bosses/boss02-general.png',import.meta.url).href;
const reassemblyUrls=new Map([
  ['boss01',new URL('../../img/bosses/boss01-reassembly.webp',import.meta.url).href],
  ['boss02',new URL('../../img/bosses/boss02-reassembly.webp',import.meta.url).href],
  ['boss03',new URL('../../img/bosses/boss03-reassembly.webp',import.meta.url).href]
]);
const reassemblySheets=new Map();

export function preloadBossReassembly(type){
  const url=reassemblyUrls.get(type);
  if(!url||reassemblySheets.has(type))return;
  const image=new Image();
  image.src=url;
  reassemblySheets.set(type,image);
}

const reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
const REASSEMBLY={columns:7,frames:28,width:448,height:364,offsetX:64,offsetY:22};
export const BOSS_FORM_CHANGE_SECONDS=.85;

function drawReassembly(ctx,b,size){
  const sheet=reassemblySheets.get(b.type);
  if(!sheet?.complete||!sheet.naturalWidth||reducedMotion?.matches||!(b.transformTime>0))return false;
  if(!b.phases?.includes(b.previousGarbageId)||b.previousGarbageId===b.garbageId)return false;
  const {columns,frames,width,height,offsetX,offsetY}=REASSEMBLY;
  const progress=Math.max(0,Math.min(1,1-b.transformTime/BOSS_FORM_CHANGE_SECONDS));
  const forward=b.garbageId===b.phases[1];
  const frame=Math.round((forward?progress:1-progress)*(frames-1));
  const scale=size/320;
  ctx.drawImage(sheet,(frame%columns)*width,Math.floor(frame/columns)*height,width,height,
    -size/2-offsetX*scale,-(278+offsetY)*scale,width*scale,height*scale);
  return true;
}
const FORMS={
  recycle:{id:'recycle',label:'資源回收形態',color:'#8bffdb'},
  general:{id:'general',label:'一般垃圾形態',color:'#f3bcff'}
};
export function bossForm(b){
  return b.garbageId===b.phases?.[1]?FORMS.general:FORMS.recycle;
}
const ROW={idle:0,walk:1,normal:2,skill:3,ultimate:4,hurt:5};
export function drawBoss(ctx,b,t){
  const base=b.type==='boss03'?thirdAtlas:b.type==='boss02'?secondAtlas:atlas;
  const alt=b.type==='boss03'?general3:b.type==='boss02'?general2:general1;
  const form=bossForm(b);
  const second=form.id==='general';
  const active=second?alt:base;
  const still=second?(b.type==='boss03'?general3Fallback:b.type==='boss02'?general2Fallback:general1Fallback):(b.type==='boss03'?thirdFallback:b.type==='boss02'?secondFallback:fallback);
  let clip='idle',progress=(t*.85)%1;
  if(b.activeAttack){clip=b.activeAttack.type;const a=b.activeAttack;progress=a.stage==='windup'?.5*(1-a.remaining/a.windup):.5+.5*(1-a.remaining/a.recovery)}
  else if(b.hurtTime>0){clip='hurt';progress=1-b.hurtTime/.24}
  else if(b.moving){clip='walk';progress=(t*1.5)%1}
  const frame=Math.max(0,Math.min(11,Math.floor(progress*12))),size=310;
  // Both atlases use the same poses and foot anchor.
  ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.dir===1?-1:1,1);
  if(!drawReassembly(ctx,b,size)){
    if(active.complete&&active.naturalWidth)ctx.drawImage(active,frame*320,ROW[clip]*320,320,320,-size/2,-size*278/320,size,size);
    else if(still.complete&&still.naturalWidth)ctx.drawImage(still,-size/2,-size*278/320,size,size);
  }
  if(b.transformTime>0&&!reducedMotion?.matches){
    const progress=1-b.transformTime/BOSS_FORM_CHANGE_SECONDS;
    ctx.strokeStyle=form.color;
    ctx.lineWidth=4;
    if(second)ctx.setLineDash([11,8]);
    for(const delay of [0,.24]){
      const wave=(progress-delay)/(1-delay);
      if(wave<0||wave>=1)continue;
      ctx.globalAlpha=.85*(1-wave);
      ctx.beginPath();
      ctx.ellipse(0,-121,78+92*wave,66+84*wave,0,0,Math.PI*2);
      ctx.stroke();
    }
  }
  ctx.restore();
}
export function bossAttackEffect(b,a){return {kind:'bossAttackSprite',bossType:b.type,type:a.type,x:a.type==='ultimate'?b.x:b.x+a.dir*a.range*.48,y:b.y-(a.type==='ultimate'?35:a.type==='skill'?75:55),dir:a.dir,range:a.range,ttl:a.effectDuration,duration:a.effectDuration,elapsed:0}}
export function drawBossEffect(ctx,f){const art=f.bossType==='boss02'||f.bossType==='boss03'?secondEffects:effects;if(!art.complete||!art.naturalWidth)return;const row={normal:0,skill:1,ultimate:2}[f.type],frame=Math.min(11,Math.floor(f.elapsed/f.duration*12));const w=f.type==='ultimate'?f.range*2.05:f.range*1.45,h=f.type==='ultimate'?150:f.type==='skill'?210:145;ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);ctx.drawImage(art,frame*256,row*256,256,256,-w/2,-h/2,w,h);ctx.restore()}
