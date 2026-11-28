import {drawHero} from './sprite.js';
import {isDashInvincible} from './playerDamage.js';

export function createDashEffects(){return {trails:[],particles:[],sample:0,lastX:null,lastY:null,boosted:false};}
export function clearDashEffects(v){Object.assign(v,createDashEffects());}
export function updateDashEffects(v,p,dt,cfg){
  for(const t of v.trails)t.life-=dt;
  v.trails=v.trails.filter(t=>t.life>0);
  for(const s of v.particles){s.life-=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=90*dt;}
  v.particles=v.particles.filter(s=>s.life>0);
  const active=p.dashTime>0||p.dashBoost>0;
  if(!active){v.sample=0;v.lastX=null;v.lastY=null;v.boosted=false;return;}
  v.sample-=dt;
  const moving=Math.abs(p.vx)>40||Math.abs(p.vy)>40;
  if(v.sample>0)return;
  v.sample=cfg.sampleInterval;
  // Snapshot the actual animation frame, position and facing, not a generic silhouette.
  if(moving||!v.boosted){
    if(v.lastX===null||Math.hypot(p.x-v.lastX,p.y-v.lastY)>8||!v.boosted){
      v.trails.push({pose:{...p},life:cfg.trailLife,max:cfg.trailLife});
      if(v.trails.length>cfg.maxTrails)v.trails.shift();
      v.lastX=p.x;v.lastY=p.y;
    }
  }
  v.boosted=true;
  const count=p.dashTime>0?4:2;
  for(let i=0;i<count;i++){
    const life=cfg.particleLife*(.65+Math.random()*.35);
    v.particles.push({x:p.x+(Math.random()-.5)*44,y:p.y-18-Math.random()*80,vx:-p.dir*(moving?90+Math.random()*170:15+Math.random()*45),vy:-15-Math.random()*70,life,max:life,size:2+Math.random()*4});
  }
  if(v.particles.length>cfg.maxParticles)v.particles.splice(0,v.particles.length-cfg.maxParticles);
}
export function drawDashEffects(ctx,v,p,time,C){
  for(const t of v.trails){
    ctx.save();ctx.globalAlpha=.52*Math.pow(t.life/t.max,1.45);drawHero(ctx,t.pose,{red:true});ctx.restore();
  }
  if(p.dashBoost>0||p.dashTime>0){
    const pulse=.78+.22*Math.sin(time*17);
    ctx.save();ctx.translate(p.x,p.y-48);
    const glow=ctx.createRadialGradient(0,0,10,0,0,82);
    glow.addColorStop(0,'rgba(255,45,36,0)');glow.addColorStop(.42,'rgba(255,60,40,.17)');glow.addColorStop(.75,'rgba(255,32,35,.30)');glow.addColorStop(1,'rgba(255,35,25,0)');
    ctx.globalAlpha=pulse;ctx.fillStyle=glow;ctx.fillRect(-82,-82,164,164);
    ctx.strokeStyle='rgba(255,80,65,.65)';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.ellipse(0,4,43,55,-.32, time*3,time*3+1.65);ctx.stroke();
    ctx.restore();
  }
  if(isDashInvincible(p,C)){
    ctx.save();ctx.translate(p.x,p.y-48);ctx.scale(p.dir||1,1);
    ctx.strokeStyle='#ff7759';ctx.shadowColor='#ff4036';ctx.shadowBlur=12;ctx.lineWidth=5;
    ctx.beginPath();ctx.ellipse(4,0,49,58,0,-1.2,1.2);ctx.stroke();
    ctx.shadowBlur=0;ctx.strokeStyle='#fff0c5';ctx.lineWidth=2;
    ctx.beginPath();ctx.ellipse(4,0,49,58,0,-1.2,1.2);ctx.stroke();ctx.restore();
  }
  if(p.jumpBurst>0){
    const t=1-p.jumpBurst/C.jumpBurstDuration;
    ctx.save();ctx.globalAlpha=Math.min(1,p.jumpBurst/C.jumpBurstDuration)*.8;ctx.translate(p.x,p.y-12);ctx.strokeStyle='#ff4b39';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,18+50*t,6+15*t,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ffc0a0';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(0,0,12+37*t,4+11*t,0,0,Math.PI*2);ctx.stroke();ctx.restore();
  }
  for(const s of v.particles){
    ctx.save();ctx.globalAlpha=Math.pow(s.life/s.max,1.3);ctx.fillStyle='#ff473b';ctx.translate(s.x,s.y);ctx.rotate(-p.dir*.4);ctx.fillRect(-s.size*1.4,-s.size*.45,s.size*2.8,s.size*.9);ctx.fillStyle='#ffd2a2';ctx.fillRect(-s.size*.45,-s.size*.25,s.size,.5*s.size);ctx.restore();
  }
}
