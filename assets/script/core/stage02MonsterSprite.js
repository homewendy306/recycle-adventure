// Stage 02 only. Keep the original shared wrapper art in stage 01.
const CELL=128,FRAMES=6;
const TYPES=['bottle','straw','shampoo','wrapper','plasticCup'];
function makeArt(stage,types){return new Map(types.map(type=>{
  const atlas=new Image(),still=new Image();
  atlas.src=new URL(`../../img/monsters/${stage}-${type}-atlas.png`,import.meta.url).href;
  still.src=new URL(`../../img/monsters/${stage}-${type}.png`,import.meta.url).href;
  return [type,{atlas,still}];
}));}
const art=makeArt("stage02",TYPES);
const poolArt=makeArt("stage03",["can","tin","foodCan","mirror","teaFoil","plasticFilm"]);
export function drawStage02Monster(ctx,e,t,bob=0){return drawMonster(art,ctx,e,t,bob)}
export function drawStage03Monster(ctx,e,t,bob=0){return drawMonster(poolArt,ctx,e,t,bob)}
function drawMonster(registry,ctx,e,t,bob=0){
  const a=registry.get(e.type);if(!a)return false;
  const size=100, hurt=e.hurtTime>0, moving=Math.abs(e.visualSpeed||0)>3;
  const row=hurt?2:moving?1:0;
  const frame=hurt?Math.min(5,Math.floor(Math.max(0,1-e.hurtTime/.24)*6)):Math.floor((t+e.seed*.13)*(moving?12:6))%FRAMES;
  const y=e.y-bob-size*120/CELL;
  ctx.save();ctx.translate(e.x,y);ctx.scale(e.visualDir===1?-1:1,1);
  if(a.atlas.complete&&a.atlas.naturalWidth)ctx.drawImage(a.atlas,frame*CELL,row*CELL,CELL,CELL,-size/2,0,size,size);
  else if(a.still.complete&&a.still.naturalWidth)ctx.drawImage(a.still,-size/2,0,size,size);
  else {ctx.restore();return false;}
  ctx.restore();return true;
}
