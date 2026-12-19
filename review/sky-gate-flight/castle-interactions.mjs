import {initPursuit,baitReady,dashReady} from './castle-pursuit.mjs';
// Four selectable play styles. These are labels for difficulty, not collection of age data.
export const PROFILES={
  junior:{autoBridge:true,autoJump:true,weather:false,room:false,guard:false},
  explorer:{autoBridge:false,autoJump:false,weather:false,room:true,guard:false},
  adventurer:{autoBridge:false,autoJump:false,weather:true,room:true,guard:true},
  master:{autoBridge:false,autoJump:false,weather:true,room:true,guard:true}
};
export function enableInteractions(s,profile='adventurer'){
 if(!PROFILES[profile])throw new Error('Invalid profile');
 s.profile=profile;s.rules=PROFILES[profile];s.bellUsed=false;s.decoyUsed=false;s.bridge=null;s.wind=0;s.rain=false;s.flag=null;s.room=null;if(s.rules.guard&&s.stage>=1)initPursuit(s);return s;
}
export function bellReady(s){return !!s.rules&&s.status==='playing'&&!s.bellUsed&&s.z>=s.c.trap-88&&s.z<s.c.trap-48}
export function ring(s){if(!bellReady(s))return false;s.bellUsed=true;return true}
export function decoyReady(s){return !!s.rules?.guard&&s.status==='playing'&&s.stage>=1&&!!s.route&&!s.decoyUsed&&s.z>=s.c.fork+32&&s.z<s.c.fork+55&&s.objects.some(o=>o.kind==='guard'&&!o.done)}
export function decoy(s){if(!decoyReady(s))return false;const guard=s.objects.find(o=>o.kind==='guard'&&!o.done);if(!guard)return false;s.decoyUsed=true;guard.l=s.target===1?-1:1;guard.decoy=true;return true}
export function bridgeOpen(s){return !!s.bridge&&Math.sin(s.bridge.phase)>.22}
export function bridgeReady(s){return !!s.bridge?.waiting&&bridgeOpen(s)}
export function crossBridge(s){if(!bridgeReady(s))return false;s.bridge.waiting=false;s.bridge.crossed=true;return true}
export function bridgeTick(s,dt){if(!s.bridge?.waiting)return false;s.bridge.phase+=dt*(s.profile==='master'?2.7:1.7);if(s.rules.autoBridge&&bridgeOpen(s))crossBridge(s);return s.bridge.waiting}
export function weather(s,t){
 if(!s.rules?.weather||!s.route||s.z>s.merge)return {wind:0,rain:false};
 const f=(s.z-s.c.fork)/s.c[s.route];return {wind:(s.stage===1||s.stage===2)?Math.sin(t*1.8)*.25:0,rain:s.stage===2&&f>.16&&f<.84};
}
export function hintFor(s){
 if(s.status==='rescue')return !s.room?'leverClue':s.room.actor==='biki'?'helpBiki':'helpBiko';
 if(s.bridge?.waiting)return 'helpBridge';
 if(bellReady(s))return 'helpBell';
 if(baitReady(s))return 'helpBait';
 if(s.lock!==null&&s.z<s.c.trap)return 'helpDodge';
 if(dashReady(s)&&s.chase.gap<14)return 'helpDash';
 if(!s.route&&s.z>=s.c.fork-38)return s.broken?'helpFork':'helpDetour';
 if(decoyReady(s))return 'helpDecoy';
 const upcoming=s.objects.filter(a=>!a.done&&a.z>s.z).sort((a,b)=>a.z-b.z)[0];
 if(upcoming?.kind==='key')return upcoming.l===-1?'helpLeft':upcoming.l===1?'helpRight':'helpCenter';
 if(upcoming?.kind==='log')return 'helpJump';
 return 'helpWatch';
}
export function initRoom(s){
 if(!s.rules?.room)return;
 // The interior corridor is a little movement puzzle: Biki travels to the
 // latch (cell 2); Biko to the lock (cell 2), with actor switching.
 s.room={actor:'biki',biki:0,biko:0,latched:false,unlocked:false};
}
export function selectActor(s,a){if(s.status!=='rescue'||!s.room||!['biko','biki'].includes(a))return false;s.room.actor=a;return true}
export function roomMove(s,dir){if(s.status!=='rescue'||!s.room||![-1,1].includes(dir))return false;const r=s.room;if(r.actor==='biki'&&r.latched)return false;r[r.actor]=Math.max(0,Math.min(2,r[r.actor]+dir));return true}
export function roomUse(s){
 if(s.status!=='rescue'||!s.room)return 'invalid';
 const r=s.room;
 if(r[r.actor]!==2)return 'walkToLock';
 if(r.actor==='biki'){r.latched=true;return 'leverHeld'}
 if(!r.latched)return 'leverFirst';
 if(s.keys<2)return 'needKeys';
 r.unlocked=true;return 'rescued';
}
export function ending(routes=[]){const n=routes.filter(r=>r==='short').length;return n===3?'endingHidden':n===0?'endingSafe':'endingMixed'}
