// Original arcade-style damage skin; only digits are rendered.
// Correct sorting uses a warm critical palette, not a new random damage bonus.
export const DAMAGE_STYLE={duration:.85,rise:44,normalSize:37,criticalSize:49};
export function damageNumber(x,y,damage,correct,received=false){
  return {kind:'damageNumber',x,y,value:Math.max(0,Math.round(damage)),correct:Boolean(correct),received,duration:DAMAGE_STYLE.duration,ttl:DAMAGE_STYLE.duration,elapsed:0};
}
export function drawDamageNumber(ctx,f){
  const t=Math.max(0,Math.min(1,f.elapsed/f.duration));
  const pop=t<.14?.78+.42*(t/.14):1+.20*Math.max(0,1-(t-.14)/.20);
  const size=(f.correct?DAMAGE_STYLE.criticalSize:DAMAGE_STYLE.normalSize)*pop;
  const digits=String(f.value);
  ctx.save();ctx.translate(f.x,f.y-DAMAGE_STYLE.rise*(1-Math.pow(1-t,1.45)));
  ctx.globalAlpha=t>.65?Math.max(0,(1-t)/.35):1;
  ctx.font=`italic 900 ${size}px Impact, "Arial Black", sans-serif`;
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  const g=ctx.createLinearGradient(0,-size*.48,0,size*.48);
  if(f.received){g.addColorStop(0,'#fff0fc');g.addColorStop(.45,'#f88de7');g.addColorStop(1,'#b33dba');}
  else if(f.correct){g.addColorStop(0,'#fffbd2');g.addColorStop(.24,'#ffed73');g.addColorStop(.55,'#ffac21');g.addColorStop(1,'#f05222');}
  else{g.addColorStop(0,'#f7f8fa');g.addColorStop(.5,'#b9c0c9');g.addColorStop(1,'#77818e');}
  ctx.strokeStyle=f.received?'#512052':f.correct?'#6d240e':'#343d49';ctx.lineWidth=f.correct?8:6;ctx.strokeText(digits,0,0);
  ctx.strokeStyle=f.received?'#ffd0f2':f.correct?'#ffde7a':'#d5dbe1';ctx.lineWidth=2.5;ctx.strokeText(digits,0,0);
  ctx.fillStyle=g;ctx.fillText(digits,0,0);ctx.restore();
}
