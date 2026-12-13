// World-space collision geometry shared by the renderer and the attack update.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function bodyBox(e,boss=false){const w=boss?104:35,h=boss?205:76;return {l:e.x-w,r:e.x+w,t:e.y-h,b:e.y};}
export function intersects(a,b){return a.l<=b.r&&a.r>=b.l&&a.t<=b.b&&a.b>=b.t;}
export function playerContact(p,e,boss=false){return intersects({l:p.x-22,r:p.x+22,t:p.y-(p.crouch?37:83),b:p.y-2},bodyBox(e,boss));}
export function projectileTouches(f,e,boss=false){return intersects({l:Math.min(f.prevX,f.x)-f.radius,r:Math.max(f.prevX,f.x)+f.radius,t:f.y-f.radius,b:f.y+f.radius},bodyBox(e,boss));}
// Test the actual sword segment against expanded enemy bounds throughout the sweep.
function segmentBox(x,y,dx,dy,b){
 let lo=0,hi=1;
 for(const [start,d,min,max] of [[x,dx,b.l,b.r],[y,dy,b.t,b.b]]){
  if(Math.abs(d)<1e-7){if(start<min||start>max)return false;continue;}
  const t1=(min-start)/d,t2=(max-start)/d;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));if(lo>hi)return false;
 }
 return true;
}
export function meleeTouches(f,e,boss=false){
 const b=bodyBox(e,boss),pad=15,expanded={l:b.l-pad,r:b.r+pad,t:b.t-pad,b:b.b+pad};
 const a0=f.prevAngle??(-1.25+2.4*clamp((f.prevElapsed??f.elapsed)/f.duration,0,1)),a1=f.angle??(-1.25+2.4*clamp(f.elapsed/f.duration,0,1));
 for(let i=0;i<=3;i++){const angle=a0+(a1-a0)*i/3;if(segmentBox(f.x,f.y,f.dir*Math.cos(angle)*(f.reach??f.range),Math.sin(angle)*(f.reach??f.range),expanded))return true;}
 return false;
}
export function updateRoamer(e,p,enemies,map,dt){
 if(e.hp<=0)return;
 const old=e.x,platform=e.platform>=0?map.platforms[e.platform]:null;
 const min=platform?platform.x+28:35,max=platform?platform.x+platform.width-28:map.width-35;
 const lo=Math.max(min,e.home-(platform?250:420)),hi=Math.min(max,e.home+(platform?250:420));
 e.roamTime=(e.roamTime??0)-dt;
 if(e.goal==null||e.roamTime<=0||Math.abs(e.goal-e.x)<9){
  e.roamTime=2.2+Math.random()*3.0;e.goal=lo+Math.random()*(hi-lo);
  if(Math.abs(e.goal-e.x)<50)e.goal=e.x<(lo+hi)/2?hi:lo;
 }
 // Occasionally approach a nearby player, but resume roaming when they leave.
 const dx=p.x-e.x,dy=Math.abs(p.y-e.y);
 const chasing=dy<65&&Math.abs(dx)<235&&Math.abs(dx)>43;
 const target=chasing?clamp(p.x,lo,hi):e.goal;
 const step=Math.sign(target-e.x)*Math.min(Math.abs(target-e.x),e.speed*(chasing?1.17:1)*dt);
 let next=clamp(e.x+step,min,max);
 const blocked=enemies.some(o=>o!==e&&o.hp>0&&Math.abs(o.y-e.y)<30&&Math.abs(o.x-next)<(e.spacing??76)&&Math.abs(o.x-next)<Math.abs(o.x-e.x));
 if(blocked){e.roamTime=0;next=e.x;}
 e.x=next;e.visualSpeed=(e.x-old)/dt;if(Math.abs(e.visualSpeed)>1)e.visualDir=Math.sign(e.visualSpeed);
}

// Returning receipt follows its actual path; each target is hit once per cast.
export function advanceBoomerang(f,p,dt){
 f.prevX=f.x;f.prevY=f.y;
 if(!f.returning){const d=Math.min(f.speed*dt,f.range-f.travel);f.travel+=d;f.x+=f.dir*d;f.y=f.originY-20*Math.sin(Math.PI*f.travel/f.range);if(f.travel>=f.range)f.returning=true;return false;}
 const tx=p.x+f.dir*12,ty=p.y-(p.crouch?27:47),dx=tx-f.x,dy=ty-f.y,d=Math.hypot(dx,dy),step=f.speed*1.2*dt;
 if(d<=step+8){f.x=tx;f.y=ty;return true;}f.x+=dx/d*step;f.y+=dy/d*step;return false;
}
export function boomerangTouches(f,e,boss=false){const b=bodyBox(e,boss),r=f.radius;return segmentBox(f.prevX,f.prevY,f.x-f.prevX,f.y-f.prevY,{l:b.l-r,r:b.r+r,t:b.t-r,b:b.b+r});}
export function thrustReach(f){const t=clamp(f.elapsed/f.duration,0,1);return f.range*(.27+.73*Math.sin(Math.PI*t));}
export function thrustTouches(f,e,boss=false){const b=bodyBox(e,boss),pad=13;const reach=Math.max(thrustReach(f),thrustReach({...f,elapsed:f.prevElapsed??f.elapsed}));return segmentBox(f.x,f.y,f.dir*reach,0,{l:b.l-pad,r:b.r+pad,t:b.t-pad,b:b.b+pad});}

// Anchor matches the dedicated 128px forward-punch sprite: fist at (115,77).
export function thrustGrip(p,dir,elapsed,duration){const q=clamp(elapsed/duration,0,1),lunge=16*Math.sin(Math.PI*q);return {x:p.x+dir*(44+lunge),y:p.y-40,lunge};}

// Whole-body sword sprite and collision use the same baked hand positions.
const LAMP_ANCHORS=[[-13.59, -25.93, 0.644, 18.52], [-17.91, -27.79, 0.412, 21.57], [-17.29, -58.05, -2.644, 24.59], [-11.73, -69.16, -2.611, 20.76], [19.14, -41.99, 0.56, 37.18], [37.67, -45.7, 0.285, 26.38], [37.05, -40.14, 0.49, 20.99], [26.55, -21.61, 0.6, 28.43], [24.7, -24.7, 0.522, 23.51], [-13.59, -23.46, 0.477, 20.16], [-10.5, -22.23, 0.53, 20.76], [-11.12, -22.85, 0.579, 19.18]];
export function lampPose(p,dir,elapsed,duration){
 const q=clamp(elapsed/duration,0,1),frame=Math.min(11,Math.floor(q*12));
 const [hx,hy,angle,reach]=LAMP_ANCHORS[frame];
 return {frame,angle,reach,x:p.x+dir*hx,y:p.y+hy};
}
