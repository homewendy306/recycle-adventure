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
const ROW={idle:0,walk:1,normal:2,skill:3,ultimate:4,hurt:5};
export function drawBoss(ctx,b,t){
  const base=b.type==='boss03'?thirdAtlas:b.type==='boss02'?secondAtlas:atlas;
  const alt=b.type==='boss03'?general3:b.type==='boss02'?general2:general1;
  const second=b.garbageId===b.phases?.[1];
  const active=second?alt:base;
  const still=second?(b.type==='boss03'?general3Fallback:b.type==='boss02'?general2Fallback:general1Fallback):(b.type==='boss03'?thirdFallback:b.type==='boss02'?secondFallback:fallback);
  let clip='idle',progress=(t*.85)%1;
  if(b.activeAttack){clip=b.activeAttack.type;const a=b.activeAttack;progress=a.stage==='windup'?.5*(1-a.remaining/a.windup):.5+.5*(1-a.remaining/a.recovery)}
  else if(b.hurtTime>0){clip='hurt';progress=1-b.hurtTime/.24}
  else if(b.moving){clip='walk';progress=(t*1.5)%1}
  const frame=Math.max(0,Math.min(11,Math.floor(progress*12))),size=310;
  // Direct supplied boss artwork, with full-body animation and category-specific aura.
  ctx.save();ctx.translate(b.x,b.y);ctx.scale(b.dir===1?-1:1,1);
  if(active.complete&&active.naturalWidth)ctx.drawImage(active,frame*320,ROW[clip]*320,320,320,-size/2,-size*278/320,size,size);
  else if(still.complete&&still.naturalWidth)ctx.drawImage(still,-size/2,-size*278/320,size,size);
  if(b.transformTime>0){const pulse=Math.sin(Math.PI*Math.min(1,b.transformTime/.85));ctx.strokeStyle=`rgba(255,226,143,${pulse})`;ctx.lineWidth=5;ctx.beginPath();ctx.ellipse(0,-125,145,120,0,0,Math.PI*2);ctx.stroke();}
  ctx.restore();
}
export function bossAttackEffect(b,a){return {kind:'bossAttackSprite',bossType:b.type,type:a.type,x:a.type==='ultimate'?b.x:b.x+a.dir*a.range*.48,y:b.y-(a.type==='ultimate'?35:a.type==='skill'?75:55),dir:a.dir,range:a.range,ttl:a.effectDuration,duration:a.effectDuration,elapsed:0}}
export function drawBossEffect(ctx,f){const art=f.bossType==='boss02'||f.bossType==='boss03'?secondEffects:effects;if(!art.complete||!art.naturalWidth)return;const row={normal:0,skill:1,ultimate:2}[f.type],frame=Math.min(11,Math.floor(f.elapsed/f.duration*12));const w=f.type==='ultimate'?f.range*2.05:f.range*1.45,h=f.type==='ultimate'?150:f.type==='skill'?210:145;ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);ctx.drawImage(art,frame*256,row*256,256,256,-w/2,-h/2,w,h);ctx.restore()}
