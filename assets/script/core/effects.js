const atlas=new Image();atlas.src=new URL('../../img/effects/attack-atlas.png',import.meta.url).href;
const bossWave=new Image();bossWave.src=new URL('../../img/effects/boss-paperwave.png',import.meta.url).href;
const rows={plastic:0,paper:1,metal:2,glass:3,food:4,paperContainer:5,general:6};
export function attackEffect({x,y,dir,category,range,skill,projectile,duration,target}){return {kind:'attackSprite',x,y,dir,row:rows[category]??6,range,skill,projectile,duration,ttl:duration,elapsed:0,target,originX:x,originY:y};}
export function impactEffect(x,y,skill,matched){return {kind:'impactSprite',x,y,dir:1,row:7,skill,matched,duration:.32,ttl:.32,elapsed:0};}
export function bossWaveEffect(x,y,dir=1){return {kind:'bossPaperWave',x,y,dir,duration:.72,ttl:.72,elapsed:0};}
export function drawEffect(ctx,f){
  if(f.kind==='bossPaperWave'){
    if(!bossWave.complete||!bossWave.naturalWidth)return;
    const frame=Math.max(0,Math.min(11,Math.floor((f.elapsed/f.duration)*12)));
    const sw=bossWave.naturalWidth/12, sh=bossWave.naturalHeight;
    const width=340, height=114;
    ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
    ctx.drawImage(bossWave,frame*sw,0,sw,sh,-width/2,-height/2,width,height);ctx.restore();
    return;
  }
  if(!atlas.complete||!atlas.naturalWidth)return;
  const t=Math.max(0,Math.min(.999,f.elapsed/f.duration));
  const frame=Math.floor(t*12);
  if(f.kind==='impactSprite')drawImpactLight(ctx,f,t);
  let x=f.x,y=f.y,size=f.skill?150:112;
  if(f.kind==='attackSprite'){
    if(f.projectile){
      const endX=f.target?.x??(f.originX+f.dir*f.range),endY=f.target?f.target.y-34:f.originY;
      const travel=Math.min(1,t*1.24);x=f.originX+(endX-f.originX)*travel;y=f.originY+(endY-f.originY)*travel;
      if(f.row===1||f.row===4)y-=Math.sin(travel*Math.PI)*25;
    }else{x=f.originX+f.dir*Math.min(f.range*.50,65);size=f.skill?175:135;}
  }
  ctx.save();ctx.translate(x,y);ctx.scale(f.dir,1);ctx.drawImage(atlas,frame*192,f.row*192,192,192,-size/2,-size/2,size,size);ctx.restore();
}

function drawImpactLight(ctx,f,t){
  const distance=11+37*t;
  const opacity=(1-t)*(1-t);
  ctx.save();
  ctx.translate(f.x,f.y);
  ctx.globalAlpha=opacity*.85;
  ctx.strokeStyle=f.matched?'#fff0a8':'#dceefd';
  ctx.lineWidth=1.5;
  ctx.beginPath();
  ctx.ellipse(0,0,distance,distance*.58,-.22,0,Math.PI*2);
  ctx.stroke();
  for(let i=0;i<6;i++){
    const angle=i*Math.PI/3+.32;
    const x=Math.cos(angle),y=Math.sin(angle);
    ctx.beginPath();
    ctx.moveTo(x*distance*.66,y*distance*.66);
    ctx.lineTo(x*distance*1.25,y*distance*1.25);
    ctx.stroke();
  }
  ctx.restore();
}

export function groundMotion(x,y,strength,direction=0){
  const duration=strength>.6?.38:.26;
  return {kind:'groundMotion',x,y,strength,direction,duration,ttl:duration,elapsed:0};
}

export function drawGroundMotion(ctx,f){
  const t=Math.min(1,f.elapsed/f.duration);
  const spread=(8+26*t)*f.strength;
  ctx.save();
  ctx.translate(f.x,f.y-2);
  ctx.globalAlpha=(1-t)*f.strength*.72;
  ctx.strokeStyle='#fff4d0';
  ctx.lineWidth=1.8;
  ctx.beginPath();
  ctx.ellipse(-f.direction*spread*.32,0,spread+3,2+3*t,0,0,Math.PI*2);
  ctx.stroke();
  for(let i=0;i<5;i++){
    const offset=i-2;
    const size=1+(i%3)*.65+(1-t);
    const x=(offset-f.direction)*spread*.52;
    const y=-Math.sin(t*Math.PI*.76)*(4+(i%3)*5);
    ctx.fillStyle=i%2?'#e6eca0':'#faf2db';
    ctx.beginPath();
    ctx.ellipse(x,y,size*1.5,size,offset*.23,0,Math.PI*2);
    ctx.fill();
  }
  ctx.restore();
}
