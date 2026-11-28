export const near=(a,b,x=40,y=50)=>Math.abs(a.x-b.x)<x&&Math.abs(a.y-b.y)<y;
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// A one-way platform can be dropped through; the ground is always solid.
export function dropThrough(p,map,speed=180){
  if(!p.grounded)return false;
  const surface=map.platforms.find(s=>s.oneWay!==false&&Math.abs(p.y-s.y)<1&&p.x>s.x&&p.x<s.x+s.width);
  if(!surface)return false;
  p.dropPlatform=surface;
  p.grounded=false;p.coyote=0;p.jumpBuffer=0;p.crouch=false;
  p.y=surface.y+2;p.vy=Math.max(1,speed);
  return true;
}
export function land(p,oldY,map){
  if(p.vy<0)return;
  if(p.dropPlatform&&oldY>p.dropPlatform.y+2)p.dropPlatform=null;
  const surfaces=[{x:0,width:map.width,y:map.groundY},...map.platforms];
  for(const s of surfaces.sort((a,b)=>a.y-b.y)){
    if(s===p.dropPlatform)continue;
    if(p.x>s.x&&p.x<s.x+s.width&&oldY<=s.y&&p.y>=s.y){p.y=s.y;p.vy=0;p.grounded=true;p.dropPlatform=null;return;}
  }
}
