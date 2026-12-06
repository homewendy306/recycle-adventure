// V21.20: category-colored readable motion trails, crisp material artwork, and hit-synchronized sword arc.
const images=new Map();
function art(id){if(!images.has(id)){const i=new Image();i.src=new URL(`../../img/garbage/${id}.svg`,import.meta.url).href;images.set(id,i)}return images.get(id)}
export function drawThrown(ctx,f){
 const i=art(f.id),r=f.radius,plastic=f.id==='bottle',color=plastic?'#65e7ff':'#d0e7ff';
 ctx.save();ctx.translate(f.x,f.y);
 // Elongated trail points back along the real projectile path; no separate damage area.
 for(let k=5;k>=1;k--){ctx.globalAlpha=(6-k)*.06;ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(-f.dir*k*11,Math.sin(f.elapsed*20+k)*3,r*(1-k*.09),r*(.38-k*.035),0,0,Math.PI*2);ctx.fill()}
 ctx.globalAlpha=.9;ctx.strokeStyle=color;ctx.lineWidth=2;for(let k=0;k<3;k++){const y=(k-1)*13;ctx.beginPath();ctx.moveTo(-f.dir*(32+k*7),y);ctx.lineTo(-f.dir*(58+k*10),y+2);ctx.stroke()}
 ctx.globalAlpha=1;ctx.rotate(f.elapsed*15*f.dir);ctx.shadowColor=color;ctx.shadowBlur=13;
 if(i.complete&&i.naturalWidth)ctx.drawImage(i,-r,-r,r*2,r*2);else{ctx.fillStyle=color;ctx.fillRect(-12,-17,24,34)}ctx.restore();
}
export function drawSwing(ctx,f){
 const t=Math.min(1,f.elapsed/f.duration),r=f.range,a=-1.25+2.4*t,straw=f.id==='straw';
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
 const start=Math.max(-1.25,a-.92),end=a+.07;
 // Broad curved blade trail, tapering into a bright leading edge.
 ctx.beginPath();ctx.arc(0,0,r*.96,start,end);ctx.arc(0,0,r*.68,end,start,true);ctx.closePath();ctx.fillStyle=straw?'#ff8fc365':'#fff0bc80';ctx.fill();
 ctx.beginPath();ctx.arc(0,0,r*.94,start,end);ctx.lineWidth=5;ctx.strokeStyle=straw?'#ffb0d7':'#ffe7a9';ctx.shadowColor=ctx.strokeStyle;ctx.shadowBlur=9;ctx.stroke();
 ctx.beginPath();ctx.arc(0,0,r*.93,Math.max(start,end-.44),end);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();ctx.shadowBlur=0;
 for(let k=0;k<4;k++){const q=a-.16-k*.19;if(q<start)continue;const d=r*(.85+.035*k);ctx.beginPath();ctx.arc(Math.cos(q)*d,Math.sin(q)*d,2.2,0,Math.PI*2);ctx.fillStyle='#fff5de';ctx.fill()}
 ctx.rotate(a);
 if(straw){ctx.lineCap='round';ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(r*.78,0);ctx.lineTo(r*.92,-15);ctx.strokeStyle='#842650';ctx.lineWidth=19;ctx.stroke();ctx.strokeStyle='#f58cb8';ctx.lineWidth=13;ctx.stroke();ctx.beginPath();ctx.moveTo(10,-3);ctx.lineTo(r*.78,-3);ctx.lineTo(r*.92,-17);ctx.strokeStyle='#ffecf5';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#92375d';ctx.fillRect(0,-12,13,24);ctx.fillStyle='#ffc1d8';ctx.fillRect(3,-9,6,18);}
 else{const i=art(f.id);if(i.complete&&i.naturalWidth)ctx.drawImage(i,r*.55,-32,64,64)}
 ctx.restore();
}

import {thrustReach} from './skillPhysics.js';
function effectArt(id){if(!images.has(id)){const i=new Image();i.src=new URL(`../../img/effects/${id}.png`,import.meta.url).href;images.set(id,i)}return images.get(id)}
export function drawBoomerang(ctx,f){
 const i=art('receipt'),glow=effectArt('receipt-boomerang');ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.elapsed*21*f.dir);
 if(glow.complete&&glow.naturalWidth){ctx.globalAlpha=.42;ctx.drawImage(glow,-53,-53,106,106);ctx.globalAlpha=1;}
 ctx.strokeStyle='#ffe9c4';ctx.lineWidth=3;ctx.shadowColor='#ffdd93';ctx.shadowBlur=10;ctx.beginPath();ctx.arc(0,0,32,-1.5,1.8);ctx.stroke();
 if(i.complete&&i.naturalWidth)ctx.drawImage(i,-31,-31,62,62);ctx.restore();
}
export function drawThrust(ctx,f){
 const r=thrustReach(f),t=Math.min(1,f.elapsed/f.duration),pulse=Math.sin(Math.PI*t),rear=r-112;
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);
 // A rigid straw slides forward through the grip, drawn behind the visible fist.
 ctx.globalAlpha=.75*pulse;ctx.fillStyle='#ff668833';ctx.beginPath();ctx.moveTo(-14,0);ctx.lineTo(r+12,-16);ctx.lineTo(r+22,0);ctx.lineTo(r+12,16);ctx.closePath();ctx.fill();
 ctx.strokeStyle='#ffb1cb';ctx.lineWidth=3;for(let k=0;k<3;k++){const y=(k-1)*12;ctx.beginPath();ctx.moveTo(10-k*10,y);ctx.lineTo(r+9,y*.25);ctx.stroke()}
 ctx.globalAlpha=1;ctx.lineCap='round';ctx.lineJoin='round';
 for(const [color,width] of [['#64273e',13],['#fff0f3',10],['#eb4567',5]]){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(rear-8,12);ctx.lineTo(rear+6,0);ctx.lineTo(r,0);ctx.stroke()}
 ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(rear+10,-3);ctx.lineTo(r-3,-3);ctx.stroke();
 // Corrugated bend and hollow tip.
 ctx.strokeStyle='#a64d64';ctx.lineWidth=1.5;for(let k=0;k<4;k++){ctx.beginPath();ctx.moveTo(rear+5+k*3,-4);ctx.lineTo(rear+5+k*3,4);ctx.stroke()}
 ctx.fillStyle='#a93d58';ctx.beginPath();ctx.ellipse(r,0,3,5,0,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff5f6';ctx.stroke();
 if(pulse>.55){ctx.globalAlpha=pulse;ctx.strokeStyle='#fff4c0';ctx.lineWidth=2.5;ctx.shadowColor='#ffda78';ctx.shadowBlur=10;for(let k=0;k<6;k++){let a=k*Math.PI/3;ctx.beginPath();ctx.moveTo(r+Math.cos(a)*5,Math.sin(a)*5);ctx.lineTo(r+Math.cos(a)*18,Math.sin(a)*18);ctx.stroke()}}
 ctx.restore();
}
