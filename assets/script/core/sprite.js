export const CLIPS={idle:[0,7,8],walk:[1,12,18],jump:[2,8,16],crouch:[3,6,14],attack:[4,10,24],skill:[5,12,20],dash:[6,7,26],hurt:[7,6,18]};
const atlas=new Image();
atlas.src=new URL('../../img/player/hero-atlas.png',import.meta.url).href;
const thrustPose=new Image();thrustPose.src=new URL('../../img/player/hero-thrust.png',import.meta.url).href;
const poolAtlas=new Image();poolAtlas.src=new URL('../../img/player/hero-pool-atlas.png',import.meta.url).href;
const lampAtlas=new Image();lampAtlas.src=new URL('../../img/player/hero-lamp-swing-atlas.png',import.meta.url).href;
const CELL=128;
const SCALE=.95;
export function loadWeapon(){return null}
export function animate(p,dt){
  const state=p.hurtAnim>0?'hurt':p.attackAnim>0?p.attackKind:p.dashTime>0?'dash':!p.grounded?'jump':p.crouch?'crouch':Math.abs(p.vx)>18?'walk':'idle';
  if(p.anim!==state){p.anim=state;p.animTime=0}else {
    const stride=state==='walk'?Math.max(.58,Math.min(1.28,Math.abs(p.vx)/275)):1;
    p.animTime=(p.animTime||0)+dt*stride;
  }
}
let redAtlas=null;
function getRedAtlas(){
  if(redAtlas||!atlas.complete||!atlas.naturalWidth||!globalThis.document?.createElement)return redAtlas;
  const canvas=document.createElement('canvas');canvas.width=atlas.naturalWidth;canvas.height=atlas.naturalHeight;
  const c=canvas.getContext('2d');if(!c)return null;
  c.drawImage(atlas,0,0);c.globalCompositeOperation='source-atop';c.fillStyle='rgba(255,40,44,0.76)';c.fillRect(0,0,canvas.width,canvas.height);
  redAtlas=canvas;return redAtlas;
}
export function drawHero(ctx,p,{red=false,thrust=null,lamp=null}={}){
  if(lamp&&!red&&lampAtlas.complete&&lampAtlas.naturalWidth){ctx.save();ctx.translate(p.x,p.y);ctx.scale(lamp.dir,1);ctx.drawImage(lampAtlas,lamp.frame*400,0,400,400,-144*SCALE,-282*SCALE,400*SCALE,400*SCALE);ctx.restore();return;}
  if(thrust&&!red&&thrustPose.complete&&thrustPose.naturalWidth){ctx.save();ctx.translate(p.x+thrust.dir*((thrust.lunge||0)+10),p.y);ctx.scale(thrust.dir,1);ctx.drawImage(thrustPose,-CELL*.5*SCALE,-CELL*.92*SCALE,CELL*SCALE,CELL*SCALE);ctx.restore();return;}

  const state=p.anim||'idle';
  const [row,n,fps]=CLIPS[state];
  let frame=Math.floor((p.animTime||0)*fps);
  frame=['attack','skill','crouch','jump','hurt'].includes(state)?Math.min(n-1,frame):frame%n;
  if(state==='jump')frame=p.vy<-80?Math.min(3,frame):p.vy>80?Math.max(4,Math.min(7,frame)):3;
  ctx.save();
  ctx.translate(p.x,p.y);
  const direction=p.attackAnim>0?p.attackDir:p.dir;
  const landing=red||!p.grounded?0:(p.landingPose||0)/.16;
  const squash=.12*landing*landing;
  const lean=red||state!=='walk'?0:Math.min(.08,Math.abs(p.vx)*.0002);
  ctx.rotate(lean*direction);
  ctx.scale(direction*(1+squash*.6),1-squash);
  const active=p.stageId===3&&poolAtlas.complete&&poolAtlas.naturalWidth?poolAtlas:atlas;
  if(active.complete&&active.naturalWidth){
    const source=red&&active===atlas?getRedAtlas()||atlas:active;
    if(red&&source===active)ctx.filter='sepia(1) saturate(7) hue-rotate(315deg)';
    ctx.drawImage(source,frame*CELL,row*CELL,CELL,CELL,-CELL*.5*SCALE,-CELL*.92*SCALE,CELL*SCALE,CELL*SCALE);
  }else{
    ctx.fillStyle=red?'#ff534c':'#4d9b79';ctx.fillRect(-22,-58,44,58);
  }
  ctx.restore();
}
