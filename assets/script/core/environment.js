// V5 scene renderer. All positions use the same world coordinates as collision.
const W=1280,H=710;
const rr=(c,x,y,w,h,r,fill,stroke)=>{c.beginPath();c.roundRect(x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=2;c.stroke()}};
const rect=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
function gradient(c,x,y,x2,y2,stops){const g=c.createLinearGradient(x,y,x2,y2);for(const [p,s] of stops)g.addColorStop(p,s);return g}
function label(c,t,x,y,size=14,color='#fff7df'){c.save();c.font=`800 ${size}px "Campus TC", "Microsoft JhengHei", system-ui`;c.textAlign='center';c.lineJoin='round';c.lineWidth=3;c.strokeStyle='#263335';c.strokeText(t,x,y);c.fillStyle=color;c.fillText(t,x,y);c.restore()}
export function paintBackground(c,image,map,cam,t,boss=false){
  rect(c,0,0,W,H,boss?'#344b62':'#d9ecf5');
  if(image.complete&&image.naturalWidth){const campus=String(image.src||'').includes('cyvs-');const parallax=campus?.08:.20;const extra=Math.max(0,map.width-W)*parallax;const sw=image.naturalWidth,sh=image.naturalHeight;const floorSource=sh*(campus?.95:.866);
    if(map.panorama&&!boss){
      // Uniform scale preserves architecture; camera progress maps onto available panorama travel.
      const sourceH=sh;
      const scale=Math.max(map.groundY/sourceH,W/sw);
      const sourceW=W/scale;
      const progress=Math.max(0,Math.min(1,cam/Math.max(1,map.width-W)));
      const start=(sw-sourceW)*progress;
      c.drawImage(image,start,0,sourceW,map.groundY/scale,0,0,W,map.groundY);
    }else if(campus&&boss){const scale=Math.max(W/sw,map.groundY/sh),sourceW=W/scale,sourceH=map.groundY/scale;c.drawImage(image,(sw-sourceW)/2,(sh-sourceH)/2,sourceW,sourceH,0,0,W,map.groundY);}else c.drawImage(image,0,0,sw,floorSource,-cam*parallax,0,W+extra,map.groundY);
  }
  if(boss){const g=c.createRadialGradient(640,340,110,640,340,700);g.addColorStop(0,'#f8d69514');g.addColorStop(1,'#23364a74');rect(c,0,0,W,H,g)}
  // Slow floating dust catches the classroom sunlight, but never obstructs gameplay.
  c.save();for(let i=0;i<24;i++){const x=((i*149+Math.sin(t*.22+i)*25-cam*.1)%W+W)%W,y=100+(i*67)%420+Math.sin(t*.5+i)*11;c.globalAlpha=.19+.13*Math.sin(t+i);c.fillStyle=boss?'#e1bcff':'#fff1ad';c.beginPath();c.arc(x,y,1.3+i%3*.65,0,Math.PI*2);c.fill()}c.restore();
}
export function paintFloor(c,map,cam,boss){
  const y=map.groundY;const fill=gradient(c,0,y,0,H,[[0,boss?'#95a4ac':'#e3c7a3'],[.25,boss?'#556677':'#ad8277'],[1,boss?'#303f54':'#626c80']]);rect(c,cam-5,y,W+10,H-y,fill);
  for(let row=0;row<7;row++){const yy=y+15+row*20;for(let x=Math.floor((cam-90)/80)*80-row*40;x<cam+W+100;x+=80){rr(c,x+2,yy,76,18,4,boss?'#677581':'#a77d72',boss?'#455465':'#795f61');rect(c,x+7,yy+3,64,2,'#ffffff12')}}
  rect(c,cam-5,y,W+10,10,gradient(c,0,y,0,y+10,[[0,'#fff0bf'],[.4,boss?'#acb8b4':'#eac18e'],[1,boss?'#708296':'#b47e62']]));rect(c,cam-5,y+10,W+10,4,'#302a3b88');
}
export function paintPlatform(c,s,index){
 const {x,y,width:w}=s;const h=28;c.save();
 // Short brackets and a shaped, illustrated desktop edge. Top edge is the hitbox.
 c.fillStyle='#302d3d35';c.beginPath();c.ellipse(x+w/2,y+32,w*.48,8,0,0,Math.PI*2);c.fill();
 for(const xx of [x+20,x+w-39]){rr(c,xx,y+19,19,26,4,gradient(c,xx,y+19,xx+19,y+19,[[0,'#655b65'],[.4,'#d4c8ba'],[1,'#514d61']]),'#594a51');rr(c,xx-4,y+42,27,5,2,'#493e4e')}
 rr(c,x,y,w,h,6,gradient(c,x,y,x,y+h,[[0,'#fff1c1'],[.16,'#dfac69'],[.53,'#b97b43'],[1,'#80503f']]),'#624436');
 rr(c,x+3,y+2,w-6,8,4,'#f6d092');rect(c,x+7,y+12,w-14,2,'#995d3d88');
 for(let i=0;i<Math.floor(w/22);i++){const xx=x+11+i*22;c.strokeStyle='#6f3e3028';c.lineWidth=1;c.beginPath();c.moveTo(xx,y+13);c.quadraticCurveTo(xx+8,y+17,xx+17,y+15);c.stroke()}
 for(const xx of [x+13,x+w-13]){c.beginPath();c.arc(xx,y+20,2.7,0,Math.PI*2);c.fillStyle='#eed1a8';c.fill();c.strokeStyle='#664b40';c.stroke()}
 c.restore();
}
export function shadow(c,x,y,width,opacity=.22){c.save();c.fillStyle=`rgba(38,31,43,${opacity})`;c.beginPath();c.ellipse(x,y-1,width/2,5,0,0,Math.PI*2);c.fill();c.restore()}
export function paintHeal(c,x,y,t){const b=Math.sin(t*3+x)*4,yy=y-28+b;shadow(c,x,y,32);c.save();c.translate(x,yy);const g=c.createRadialGradient(0,0,1,0,0,30);g.addColorStop(0,'#ffefcbb0');g.addColorStop(1,'#ffedcc00');rect(c,-30,-30,60,60,g);c.beginPath();c.moveTo(0,16);c.bezierCurveTo(-40,-9,-12,-27,0,-13);c.bezierCurveTo(12,-27,40,-9,0,16);c.fillStyle=gradient(c,0,-15,0,16,[[0,'#ffb6b1'],[.5,'#ed626c'],[1,'#b52e56']]);c.fill();c.lineWidth=2;c.strokeStyle='#963c53';c.stroke();c.fillStyle='#fff8e6';c.fillRect(-3,-9,6,15);c.fillRect(-7,-5,14,6);c.restore()}
export function paintChest(c,x,y,t){shadow(c,x,y,48);c.save();c.translate(x,y);rr(c,-25,-39,50,38,6,gradient(c,0,-39,0,0,[[0,'#a66d43'],[1,'#653b2f']]),'#463344');rr(c,-28,-42,56,18,7,gradient(c,0,-42,0,-24,[[0,'#fff0a0'],[.5,'#efb451'],[1,'#ad6c2f']]),'#67402e');for(const dx of [-18,13])rr(c,dx,-39,6,35,2,'#e6bd6a','#8f6237');rr(c,-7,-24,14,15,3,'#ffe187','#8c5e39');rect(c,-1,-20,3,7,'#5b4035');label(c,'?',0,-50+Math.sin(t*3)*3,21,'#ffec87');c.restore()}
export function paintPortal(c,x,y,open,t){shadow(c,x,y,92);c.save();c.translate(x,y);const color=open?'#b7ffe7':'#9b98ad';rr(c,-40,-122,80,122, [38,38,5,5],gradient(c,-40,0,40,0,[[0,'#4f4658'],[.5,'#a58e8e'],[1,'#514659']]),'#403742');rr(c,-31,-113,62,113,[29,29,4,4],'#252b40','#f4d5a7');const g=c.createRadialGradient(0,-62,4,0,-62,53);g.addColorStop(0,open?'#edfff7':'#87859b');g.addColorStop(.55,open?'#57c6c5':'#3b3e54');g.addColorStop(1,'#29334b');rr(c,-27,-109,54,107,[27,27,3,3],g);if(open){c.strokeStyle=color;c.lineWidth=2;for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,-56,14+i*5,35+i*5,Math.sin(t+i)*.22,0,Math.PI*2);c.globalAlpha=.4+.15*Math.sin(t*3+i);c.stroke()}c.globalAlpha=1;}else{rr(c,-11,-65,22,18,4,'#d9c19b','#7e655b');c.beginPath();c.arc(0,-65,7,Math.PI,0);c.strokeStyle='#d9c19b';c.lineWidth=4;c.stroke()}label(c,open?'魔王入口 →':'尚有小怪',0,-133,15,open?'#fff0a7':'#e9e1d2');c.restore()}
export function paintDanger(c,x,y,r,t){c.save();c.globalAlpha=.62+.18*Math.sin(t*13);rect(c,x-r,y-9,2*r,9,'#f9a04b');c.strokeStyle='#fff2ad';c.lineWidth=2;c.setLineDash([10,7]);c.strokeRect(x-r,y-48,2*r,48);c.restore()}
export function paintStageHUD(c,level,phase,boss,G,cam,map){c.save();rr(c,13,13,355,61,10,'#203239e8','#d9b67a');label(c,`STAGE ${String(level.id).padStart(2,'0')}  ·  ${level.name}`,190,38,22);label(c,phase==='small'?'清除小怪 · 前往右側魔王入口':'觀察弱點 · 閃避預警攻擊',190,57,13,'#d4e8d7');
 if(phase==='boss'&&boss){rr(c,418,13,847,68,10,'#252838eb','#d9b67a');label(c,`${boss.name}　｜　目前部位：${G[boss.garbageId]?.name??''}`,840,35,19);rr(c,445,45,792,16,6,'#151c2d');rr(c,448,48,Math.max(1,786*boss.hp/boss.maxHP),10,5,gradient(c,0,48,0,58,[[0,'#ffb579'],[1,'#c65463']]));label(c,`${boss.hp} / ${boss.maxHP}`,840,73,11)}else{rr(c,1020,13,246,53,10,'#203239e8','#d9b67a');label(c,'探索進度',1143,32,12);rr(c,1036,40,213,8,4,'#111f25');rr(c,1036,40,Math.max(4,213*cam/Math.max(1,map.width-W)),8,4,'#e5c675')}
 c.restore();}
