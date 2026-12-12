// V21.20: category-colored readable motion trails, crisp material artwork, and hit-synchronized sword arc.
const images=new Map();
function art(id){if(!images.has(id)){const i=new Image();i.src=new URL(`../../img/garbage/${id}.svg`,import.meta.url).href;images.set(id,i)}return images.get(id)}
function drawRibbon(ctx,direction,length,width,color,elapsed){
 ctx.save();
 ctx.scale(direction,1);
 // Coordinates follow the same flight direction as the hitbox.
 const localWake=ctx.createLinearGradient(-length,0,0,0);
 localWake.addColorStop(0,'#ffffff00');
 localWake.addColorStop(.64,color);
 localWake.addColorStop(1,'#fff9dc');
 ctx.fillStyle=localWake;
 ctx.beginPath();
 ctx.moveTo(-length,Math.sin(elapsed*12)*width*.5);
 ctx.quadraticCurveTo(-length*.37,-width,-4,-width*.38);
 ctx.quadraticCurveTo(10,0,-4,width*.38);
 ctx.quadraticCurveTo(-length*.35,width*.72,-length,Math.sin(elapsed*12)*width*.5);
 ctx.fill();
 ctx.fillStyle='#fffce1';
 for(let n=0;n<5;n++){
   const travel=(elapsed*3+n*.23)%1;
   const x=-9-travel*(length-8);
   const y=Math.sin(n*2.1+elapsed*17)*width*.7;
   ctx.globalAlpha=(1-travel)*.68;
   ctx.beginPath();
   ctx.ellipse(x,y,2.7,1.25,n*.4,0,Math.PI*2);
   ctx.fill();
 }
 ctx.restore();
}
export function drawThrown(ctx,f){
 const i=art(f.id),r=f.radius,plastic=f.id==='bottle',color=plastic?'#6ce7d7':'#c9e9ff';
 ctx.save();ctx.translate(f.x,f.y);
 drawRibbon(ctx,f.dir,Math.min(92,22+(f.travel||0)*.63),r*.72,color,f.elapsed);
 ctx.rotate(f.elapsed*15*f.dir);ctx.shadowColor=color;ctx.shadowBlur=11;
 if(i.complete&&i.naturalWidth)ctx.drawImage(i,-r,-r,r*2,r*2);
 else{ctx.fillStyle=color;ctx.fillRect(-12,-17,24,34)}
 ctx.restore();
}
export function drawSwing(ctx,f){
 const t=Math.min(1,f.elapsed/f.duration),r=f.range,a=f.angle??(-1.25+2.4*t),straw=f.id==='straw',lamp=f.id==='lamp';
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
 const start=Math.min(a,Math.max(lamp?-2.4:-1.25,a-.92)),end=a+.07;
 // Broad curved blade trail, tapering into a bright leading edge.
 ctx.beginPath();ctx.arc(0,0,r*.96,start,end);ctx.arc(0,0,r*.68,end,start,true);ctx.closePath();ctx.fillStyle=lamp?'#6be7ff76':straw?'#ff8fc365':'#fff0bc80';ctx.fill();
 ctx.beginPath();ctx.arc(0,0,r*.94,start,end);ctx.lineWidth=5;ctx.strokeStyle=lamp?'#84eaff':straw?'#ffb0d7':'#ffe7a9';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=9;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,r*.93,Math.max(start,end-.44),end);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();ctx.shadowBlur=0;
 for(let k=0;k<4;k++){const q=a-.16-k*.19;if(q<start)continue;const d=r*(.85+.035*k);ctx.beginPath();ctx.arc(Math.cos(q)*d,Math.sin(q)*d,2.2,0,Math.PI*2);ctx.fillStyle='#fff5de';ctx.fill()}
 if(lamp){ctx.restore();return;} // Tube is baked into the full-body sprite; draw only the energy trail here.
 ctx.rotate(a);
 if(straw){ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(r*.78,0);ctx.lineTo(r*.92,-15);ctx.strokeStyle='#842650';ctx.lineWidth=19;ctx.stroke();ctx.strokeStyle='#f58cb8';ctx.lineWidth=13;ctx.stroke();ctx.beginPath();ctx.moveTo(10,-3);ctx.lineTo(r*.78,-3);ctx.lineTo(r*.92,-17);ctx.strokeStyle='#ffecf5';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#92375d';ctx.fillRect(0,-12,13,24);ctx.fillStyle='#ffc1d8';ctx.fillRect(3,-9,6,18);}
 else{const i=art(f.id);if(i.complete&&i.naturalWidth)ctx.drawImage(i,r*.55,-32,64,64)}
 ctx.restore();
}

import {thrustReach} from './skillPhysics.js';
function effectArt(id){if(!images.has(id)){const i=new Image();i.src=new URL(`../../img/effects/${id}.png`,import.meta.url).href;images.set(id,i)}return images.get(id)}
export function drawBoomerang(ctx,f){
 const i=art('receipt'),glow=effectArt('receipt-boomerang');ctx.save();ctx.translate(f.x,f.y);drawRibbon(ctx,f.dir,58,17,'#ecb671',f.elapsed);ctx.rotate(f.elapsed*21*f.dir);
 if(glow.complete&&glow.naturalWidth){ctx.globalAlpha=.42;ctx.drawImage(glow,-53,-53,106,106);ctx.globalAlpha=1;}
 ctx.strokeStyle='#ffe9c4';ctx.lineWidth=3;ctx.shadowColor='#ffdd93';ctx.shadowBlur=10;ctx.beginPath();ctx.arc(0,0,32,-1.5,1.8);ctx.stroke();
 if(i.complete&&i.naturalWidth)ctx.drawImage(i,-31,-31,62,62);ctx.restore();
}
export function drawThrust(ctx,f){
 const reach=thrustReach(f),t=Math.min(1,f.elapsed/f.duration);
 const pulse=Math.sin(Math.PI*t),base=15;
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);

 const wake=ctx.createLinearGradient(2,0,reach,0);
 wake.addColorStop(0,'#ffdf9e00');
 wake.addColorStop(.57,'#f77980a6');
 wake.addColorStop(1,'#fff6d1');
 ctx.globalAlpha=pulse*.78;ctx.fillStyle=wake;
 ctx.beginPath();
 ctx.moveTo(-24,5);
 ctx.quadraticCurveTo(reach*.53,-25*pulse,reach+4,-3);
 ctx.quadraticCurveTo(reach*.74,12*pulse,-24,5);
 ctx.fill();
 ctx.globalAlpha=1;

 // The pink plastic blade keeps the hollow straw tip at the reach used in collision.
 const tube=ctx.createLinearGradient(0,-9,0,9);
 tube.addColorStop(0,'#fff1ee');
 tube.addColorStop(.25,'#f797a7');
 tube.addColorStop(.56,'#db5478');
 tube.addColorStop(1,'#823f60');
 ctx.strokeStyle='#462f4c';ctx.lineWidth=2;ctx.lineJoin='round';
 ctx.fillStyle=tube;ctx.beginPath();
 ctx.moveTo(base,-8);
 ctx.quadraticCurveTo(reach*.7,-8,reach-4,-5);
 ctx.lineTo(reach,0);
 ctx.lineTo(reach-4,5);
 ctx.quadraticCurveTo(reach*.7,8,base,8);
 ctx.closePath();ctx.fill();ctx.stroke();

 ctx.beginPath();ctx.moveTo(base+3,-4);
 ctx.quadraticCurveTo(reach*.63,-5,reach-7,-3);
 ctx.strokeStyle='#fff5eb';ctx.lineWidth=1.8;ctx.stroke();
 ctx.strokeStyle='#ab506e';ctx.lineWidth=1;
 for(let i=0;i<4;i++){
   const x=base+3+i*2.3;
   ctx.beginPath();ctx.moveTo(x,-6);ctx.lineTo(x+1,6);ctx.stroke();
 }
 ctx.fillStyle='#512841';ctx.strokeStyle='#ffd8d0';
 ctx.beginPath();ctx.ellipse(reach-2,0,2.6,4.4,0,0,Math.PI*2);ctx.fill();ctx.stroke();

 ctx.lineCap='round';
 ctx.strokeStyle='#3d3349';ctx.lineWidth=10;
 ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(base,0);ctx.stroke();
 ctx.strokeStyle='#b67775';ctx.lineWidth=5;ctx.stroke();
 ctx.fillStyle='#dfab64';ctx.strokeStyle='#634455';ctx.lineWidth=2;
 ctx.beginPath();ctx.roundRect(base-4,-12,7,24,4);ctx.fill();ctx.stroke();
 ctx.fillStyle='#fff0b5';ctx.beginPath();ctx.arc(base-1,-8,1.6,0,Math.PI*2);ctx.fill();
 if(pulse>.52){
   ctx.globalAlpha=.86*pulse;ctx.strokeStyle='#fff4cb';ctx.lineWidth=1.8;
   ctx.beginPath();ctx.moveTo(reach-6,0);ctx.lineTo(reach+10,0);
   ctx.moveTo(reach+2,-5);ctx.lineTo(reach+2,5);ctx.stroke();
 }
 ctx.restore();
}
