// Pure battle controller. Individual stage values override these defaults.
export const ATTACK_DEFAULTS={
 normal:{name:'紙甲重拳',damage:8,range:115,height:65,windup:.65,recovery:.75,effectDuration:.45},
 skill:{name:'紙片旋風',damage:12,range:220,height:95,windup:1.0,recovery:1.0,effectDuration:.7},
 ultimate:{name:'廢紙風暴',damage:18,range:290,height:85,windup:1.65,recovery:1.25,effectDuration:1.0}
};
export function attackSpec(b,type){const a={...ATTACK_DEFAULTS[type],...b.attacks?.[type]};return {...a,type,windup:Math.max(.1,a.windup),recovery:Math.max(.1,a.recovery)}}
export function nextAttack(b){if(!b.ultimateUsed&&b.hp>0&&b.hp/b.maxHP<=(b.ultimateThreshold??.2))return 'ultimate';return b.nextRegular==='skill'?'skill':'normal'}
export function attackHits(b,a,p){const dx=(p.x-b.x)*a.dir;return Math.abs(p.y-b.y)<=a.height&&(a.type==='ultimate'?Math.abs(p.x-b.x)<=a.range:dx>=-22&&dx<=a.range)}
export function updateBoss(b,p,dt,{warn,fire}){
 if(b.hp<=0){b.activeAttack=null;b.moving=false;return}
 b.moving=false;b.hurtTime=Math.max(0,(b.hurtTime||0)-dt);
 const type=nextAttack(b);let a=b.activeAttack;
 // Ultimate interrupts a regular windup, but not a strike already released.
 if(type==='ultimate'&&a?.stage==='windup'&&a.type!=='ultimate'){b.activeAttack=null;a=null}
 if(a){a.remaining-=dt;if(a.remaining<=0){if(a.stage==='windup'){a.stage='recovery';a.remaining=a.recovery;fire(a,attackHits(b,a,p))}else{b.activeAttack=null;b.cd=b.attackInterval??2.0}}return}
 b.cd=Math.max(0,(b.cd||0)-dt);
 const spec=attackSpec(b,type),dx=p.x-b.x;
 if(type==='ultimate'||(b.cd<=0&&Math.abs(dx)<=spec.range+12&&Math.abs(p.y-b.y)<=130)){
   b.dir=Math.sign(dx)||b.dir||-1;b.activeAttack={...spec,dir:b.dir,stage:'windup',remaining:spec.windup};
   if(type==='ultimate')b.ultimateUsed=true;else b.nextRegular=type==='normal'?'skill':'normal';warn(b.activeAttack);return;
 }
 if(Math.abs(dx)>75){b.dir=Math.sign(dx);b.x=Math.max(120,Math.min(1180,b.x+b.dir*b.speed*dt));b.moving=true}
}
