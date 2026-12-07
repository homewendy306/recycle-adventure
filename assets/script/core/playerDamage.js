// Dash protection follows the actual movement timer, not the three-second jump boost.
export function isDashInvincible(p,C){return C.dashInvulnerable!==false && p.dashTime>0;}
export function applyPlayerDamage(p,amount,C){
  if(isDashInvincible(p,C)||p.chestShieldTime>0||p.inv>0||!(amount>0)||p.hp<=0)return 0;
  const before=p.hp;
  p.hp=Math.max(0,p.hp-amount);
  p.inv=C.invincible;p.hurtAnim=.35;
  return before-p.hp;
}
