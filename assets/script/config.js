export const CONFIG = {
 width:1280,height:710,maxHP:100,speed:320,jump:790,doubleJump:700,gravity:1850,dash:680,
 acceleration:3600,deceleration:4200,airAcceleration:2600,coyoteTime:0.10,jumpBuffer:0.12,
 dashDuration:0.26,dashCooldown:0.45,dashInvulnerable:true,
 dashBoostDuration:3.0,boostJumpHold:0.18,secondJumpMinGap:0.14,jumpCutSpeed:320,jumpBurstDuration:0.32,
 dashVisual:{sampleInterval:0.045,trailLife:0.30,maxTrails:10,particleLife:0.38,maxParticles:64},crouchSpeed:95,dropSpeed:180,fallMax:950,cameraEase:12,
 correctMultiplier:2,wrongMultiplier:0.25,invincible:1.1,
 bossDefaults:{speed:42,attackRange:100,attackInterval:2.2,windup:0.65,recovery:0.55},
 score:{monster:50,chest:100,boss:500,sorting:100,clear:400},saveKey:"recycle-hero-v1"
};

export function stageFullScore(level) {
 const {monster,chest,boss,sorting,clear}=CONFIG.score;
 const itemCount=Math.min(level.sorting.count,level.sorting.pool.length);
 return level.monsters.length*monster+level.chests.length*chest+boss+itemCount*sorting+clear;
}

// Select manually after signing out; never infer from browser host or port.
export const API_ENV = 'production';
export const API_ENDPOINTS = Object.freeze({
 production:'https://recycle-adventure-api.onrender.com/api/v1',
 local:'http://localhost:3000/api/v1'
});
export const API_BASE_URL = API_ENDPOINTS[API_ENV] || '';
export const API_TIMEOUT_MS = 3000;

// Explicit account operations may wait for a free hosting service to wake.
export const API_AUTH_TIMEOUT_MS = 30000;
export const API_WAKE_TIMEOUT_MS = 90000;
export const API_WAKE_ATTEMPT_MS = 25000;
export const API_WAKE_MAX_ATTEMPTS = 3;
export const API_WAKE_IDLE_MS = 10 * 60 * 1000;
