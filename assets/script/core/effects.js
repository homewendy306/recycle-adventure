const atlas=new Image();atlas.src=new URL('../../img/effects/attack-atlas.png',import.meta.url).href;
const bossWave=new Image();bossWave.src=new URL('../../img/effects/boss-paperwave.png',import.meta.url).href;
const rows={plastic:0,paper:1,metal:2,glass:3,food:4,paperContainer:5,general:6};
export function attackEffect({x,y,dir,category,range,skill,projectile,duration,target}){return {kind:'attackSprite',x,y,dir,row:rows[category]??6,range,skill,projectile,duration,ttl:duration,elapsed:0,target,originX:x,originY:y};}
export function impactEffect(x,y,skill){return {kind:'impactSprite',x,y,dir:1,row:7,skill,duration:.32,ttl:.32,elapsed:0};}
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
