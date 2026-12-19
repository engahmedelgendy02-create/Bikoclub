// Renderer-independent chase state. Original meshes can bind pose hints;
// this module never generates or substitutes character art.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function initPursuit(s){
 s.chase={active:false,started:false,x:0,gap:27,dazed:0,tricked:false,trapUsed:false,baitLane:null,charge:0,boost:0,peek:0,trace:[],caught:0};
 return s;
}
export function chaseReady(s){return !!s.chase?.active&&s.status==='playing'&&!s.chase.dazed}
export function baitReady(s){return chaseReady(s)&&!s.chase.trapUsed&&s.lock!==null&&s.z>=s.c.trap-40&&s.z<s.c.trap-9}
export function bait(s){if(!baitReady(s))return false;s.chase.trapUsed=true;s.chase.baitLane=s.lock;return true}
export function dashReady(s){return chaseReady(s)&&s.chase.charge>0&&s.chase.boost===0}
export function dash(s){if(!dashReady(s))return false;s.chase.charge--;s.chase.boost=1.2;return true}
export function peek(s){if(!s.chase?.active||s.status!=='playing')return false;s.chase.peek=1.7;return true}
export function awardCharge(s){if(s.chase)s.chase.charge=Math.min(1,s.chase.charge+1)}
export function pursuitTick(s,dt,oldZ){
 const p=s.chase;if(!p)return null;
 if(!p.started&&s.z>=s.c.trap-110&&s.z<s.c.fork+23){p.started=true;p.active=true;p.x=s.x;p.trace=[{t:s.t,x:s.x}];return 'chaseStart'}
 if(!p.active)return null;
 p.peek=Math.max(0,p.peek-dt);
 if(s.z>=s.c.fork+23){p.active=false;return p.tricked?'chaseEscaped':'chaseGuard'}
 if(p.dazed>0){p.dazed=Math.max(0,p.dazed-dt);p.gap=clamp(p.gap+22*dt,7,62);return null}
 p.trace.push({t:s.t,x:s.x});while(p.trace.length>1&&p.trace[1].t<s.t-.70)p.trace.shift();
 const target=p.baitLane??p.trace[0].x;
 p.x+=(target-p.x)*Math.min(1,dt*(p.baitLane!==null?7:3.1));
 const oldGap=p.gap,close=Math.abs(s.x-p.x)<.47;
 p.boost=Math.max(0,p.boost-dt);
 // Biko's juke, dash and slowing on slippery surfaces alter pursuit distance.
 p.gap=clamp(p.gap+dt*(p.boost>0?26:p.baitLane!==null?-5:close?-3.8:5.5),4,52);
 const previousZ=oldZ-oldGap,newZ=s.z-p.gap;
 const rockZ=s.c.trap;
 if(!p.tricked&&s.lock!==null&&previousZ<rockZ&&newZ>=rockZ&&Math.abs(p.x-s.lock)<.46){
  p.tricked=true;p.dazed=2.5;p.baitLane=null;s.score+=175;return 'chaseTricked';
 }
 if(p.gap<=4.1&&close&&p.baitLane===null){p.caught++;p.gap=27;if(s.mode!=='explore'&&s.keys>0){s.keys--;return 'chaseCaught'}return 'chaseSafe'}
 return null;
}
export function pursuitPose(s){
 const p=s.chase;
 return {biko:{x:s.x,z:s.z,animation:p?.boost>0?'dash':p?.peek>0?'lookBack':s.jump>0?'jump':'run'},
 biso:{visible:!!p?.active,x:p?.x??0,z:s.z-(p?.gap??30),animation:p?.dazed>0?'stumble':p?.baitLane!==null&&p?.baitLane!==undefined?'chaseDecoy':'run',gap:p?.gap??30},
 koko:{visible:s.z>=s.c.trap-150&&s.z<s.c.trap+24,x:s.lock??s.x,animation:s.z>=s.c.trap-48&&s.z<s.c.trap?'throw': 'fly'}};
}
