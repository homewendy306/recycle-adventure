import {dropThrough} from './collision.js';

// A grounded dash opens a timed two-jump window. It never refills in midair.
export function resetJump(p){
  p.extraJump=false;p.jumpStarted=false;p.jumpBuffer=0;p.coyote=0;
  p.dashBoost=0;p.jumpHold=0;p.jumpBurst=0;p.secondJumpDelay=0;p.secondJumpQueued=false;
}
export function updateJump(p,map,dt,{jumpPressed,downHeld,dashPressed},C,sfx=()=>{}){
  p.coyote=p.grounded?C.coyoteTime:Math.max(0,p.coyote-dt);
  p.jumpBuffer=Math.max(0,p.jumpBuffer-dt);
  p.jumpHold=Math.max(0,(p.jumpHold||0)-dt);
  p.jumpBurst=Math.max(0,(p.jumpBurst||0)-dt);
  p.dashBoost=Math.max(0,(p.dashBoost||0)-dt);
  p.secondJumpDelay=Math.max(0,(p.secondJumpDelay||0)-dt);
  if(!p.dashBoost){p.extraJump=false;p.secondJumpQueued=false;}
  if(dashPressed&&p.dashCooldown<=0){
    p.dashTime=C.dashDuration;p.dashCooldown=C.dashCooldown;p.crouch=false;
    if(p.grounded&&!p.jumpStarted){p.extraJump=true;p.dashBoost=C.dashBoostDuration;}
    sfx('dash');
  }
  function secondJump(){
    p.extraJump=false;p.secondJumpQueued=false;p.vy=-C.doubleJump;p.coyote=0;p.jumpBuffer=0;
    p.dashTime=0;p.crouch=false;p.jumpHold=C.boostJumpHold;
    p.jumpBurst=C.jumpBurstDuration;p.animTime=0;sfx('jump');
  }
  if(p.secondJumpQueued&&!downHeld&&!p.grounded&&p.jumpStarted&&p.extraJump&&p.dashBoost>0&&p.secondJumpDelay<=0){secondJump();return;}
  if(jumpPressed){
    if(downHeld){
      p.jumpBuffer=0;
      if(dropThrough(p,map,C.dropSpeed)){resetJump(p);p.dashTime=0;sfx('jump');}
      return;
    }
    // A new press can trigger the second jump even immediately after takeoff.
    if(!p.grounded&&p.jumpStarted&&p.extraJump&&p.dashBoost>0){
      if(p.secondJumpDelay>0)p.secondJumpQueued=true;else secondJump();
      return;
    }
    p.jumpBuffer=C.jumpBuffer;
  }
  if(!downHeld&&p.jumpBuffer>0&&p.coyote>0){
    p.vy=-C.jump;p.grounded=false;p.coyote=0;p.jumpBuffer=0;p.crouch=false;p.jumpStarted=true;
    // Quick taps still get a useful jump height during the red boost window.
    if(p.extraJump&&p.dashBoost>0){p.jumpHold=C.boostJumpHold;p.jumpBurst=C.jumpBurstDuration*.65;p.secondJumpDelay=C.secondJumpMinGap;p.secondJumpQueued=false;}
    sfx('jump');
  }
}
export function applyJumpCut(p,jumpHeld,C){
  if(p.vy<0&&!jumpHeld&&!(p.jumpHold>0))p.vy=Math.max(p.vy,-(C.jumpCutSpeed??320));
}
export function afterLanding(p,wasGrounded){
  if(p.grounded&&!wasGrounded){
    // A landing ends this airborne combo; a new grounded dash starts another.
    p.extraJump=false;p.jumpStarted=false;p.dashBoost=0;p.jumpHold=0;p.jumpBurst=0;p.secondJumpDelay=0;p.secondJumpQueued=false;
  }
}
