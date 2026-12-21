import {makeTokens,pickupRules,tokenValue} from '../shared-game-store/policy.mjs';
import {pursuitTick,bait,dash,peek,awardCharge} from './castle-pursuit.mjs';
import {enableInteractions,ring,decoy,crossBridge,bridgeTick,weather,initRoom,roomUse} from './castle-interactions.mjs';
export const STAGES=[
 {name:'جسر الشلال',en:'Waterfall bridge',trap:145,fork:205,short:95,long:180,keys:[-1,0,1],theme:0},
 {name:'ممر بيسو',en:'Biso passage',trap:180,fork:240,short:115,long:215,keys:[1,-1,0],theme:1},
 {name:'ساحة القلعة',en:'Castle courtyard',trap:215,fork:275,short:125,long:245,keys:[0,1,-1],theme:2}
];
export const SPEEDS={explore:.8,normal:1,challenge:1.2};
export function create(stage=0,mode='normal',profile=null){
 const c=STAGES[stage];
 const s={stage,mode,c,z:0,x:0,target:0,t:0,runTime:0,jump:0,hp:3,keys:0,score:0,hit:0,lock:null,broken:false,route:null,merge:null,end:null,checkpoint:null,status:'playing',notice:'start',serial:0,events:[],motionCue:null,clubRule:null,clubCount:0,clubTokens:[],objects:[{z:65,l:c.keys[0],kind:'key'},{z:c.trap+25,l:0,kind:'barrier'}],extraLock:null};return profile?enableInteractions(s,profile):s;
}
const CUES={key:['reach',.55],bellRung:['point',.65],baitPlaced:['throw',.78],decoyPlaced:['throw',.78],bridgeCrossed:['cheer',.60],broken:['surprised',.65],guardSafe:['cheer',.6],chaseTricked:['cheer',.75],jumped:['land',.32]};
function say(s,n){s.notice=n;s.serial++;s.events.push(n);if(CUES[n]){const [name,duration]=CUES[n];s.motionCue={name,until:s.t+duration};}}
export function actionMotion(s){return s.motionCue&&s.t<s.motionCue.until?s.motionCue.name:null}
export function move(s,d){if(s.status==='playing')s.target=Math.max(-1,Math.min(1,s.target+d))}
export function lane(s,l){if(s.status==='playing')s.target=Math.max(-1,Math.min(1,Math.round(l)))}
export function jump(s){if(s.status==='playing'&&s.jump===0)s.jump=.9}
function hurt(s){s.hit=.6;if(s.mode!=='explore'){s.hp--;if(!s.hp)s.status='retry'}say(s,'hit')}
export function configureTokens(s,rule,symbol='B'){
 s.clubRule=pickupRules(rule);s.clubSymbol=symbol;s.clubCount=0;
 s.clubTokens=makeTokens({start:35,end:s.c.fork-15,rule:s.clubRule,lanes:[-1,0,1],seed:s.stage,avoid:[65,s.c.trap,s.c.trap+25]});
 return s;
}
function route(s){
 s.route=s.broken&&s.x<-.43?'short':'long';s.merge=s.c.fork+s.c[s.route];s.end=s.merge+115;
 if(s.rules)s.bridge={z:s.merge-17,waiting:false,crossed:false,phase:-Math.PI/2};
 s.objects.push({z:s.c.fork+45,l:s.c.keys[1],kind:'key'},{z:s.merge-32,l:s.route==='short'?1:-1,kind:'log'},{z:s.merge+44,l:s.c.keys[2],kind:'key'});
 if(s.stage>=1)s.objects.push({z:s.c.fork+76,l:0,kind:'log'});
 if(s.stage>=1&&(!s.rules||s.rules.guard)&&!s.chase?.tricked)s.objects.push({z:s.c.fork+64,l:s.c.keys[1]===1?-1:1,kind:'guard'});
 if(s.mode==='challenge')s.objects.push({z:s.merge+75,l:0,kind:'log'});
 if(s.clubRule?.enabled&&tokenValue(s.clubRule,s.clubCount)<s.clubRule.cap){const append=makeTokens({start:s.c.fork+24,end:s.end-20,rule:s.clubRule,lanes:[-1,0,1],seed:s.stage+1,avoid:[...s.objects.map(a=>a.z),s.bridge?.z??-100]});s.clubTokens.push(...append.map(t=>({...t,id:'route-'+t.id})))}
 say(s,s.route);
}
export function retry(s){
 if(!s.checkpoint||s.checkpoint.keys<1){const n=create(s.stage,s.mode,s.profile);if(s.plan)setPlan(n,s.plan);return n;}
 const p=s.checkpoint;s.z=p.z;s.x=s.target=0;s.keys=p.keys;s.score=p.score;s.hp=3;s.status='playing';s.hit=0;s.jump=0;s.motionCue=null;s.extraLock=null;
 for(const a of s.objects)if(a.z>p.z)a.done=false;
 say(s,'checkpoint');return s;
}
export function tick(s,dt){
 if(s.status!=='playing')return;
 dt=Math.max(0,Math.min(.05,dt));s.t+=dt;s.runTime+=dt;if(bridgeTick(s,dt))return;const old=s.z,c=s.c,w=weather(s,s.t);s.wind=w.wind;s.rain=w.rain;const v=23*SPEEDS[s.mode]*(s.rain ? .88 : 1)*(s.chase?.boost>0?1.24:1);s.z+=v*dt;followPlan(s,old);s.x+=(s.target+s.wind-s.x)*Math.min(1,dt*(s.rain?6:10));s.x=Math.max(-1.2,Math.min(1.2,s.x));s.jump=Math.max(0,s.jump-dt);s.hit=Math.max(0,s.hit-dt);
 const cross=z=>old<z&&s.z>=z;
 if(cross(c.trap-88))say(s,'lure');
 if(cross(c.trap-48)){s.lock=s.bellUsed?0:Math.round(s.x);say(s,'warning')}
 if(cross(c.trap)){if(s.lock===0){s.broken=true;s.score+=150;say(s,'broken')}else say(s,'missed');if(Math.abs(s.x-s.lock)<.48)hurt(s)}
 if(s.status!=='playing')return;
 if(cross(c.fork-38)){if(s.rules)s.flag=s.broken?'left':'right';say(s,s.rules?(s.broken?'flagLeft':'flagRight'):(s.broken?'choose':'detour'))}
 if(cross(c.fork))route(s);
 if(s.rules?.autoJump&&s.stage>=0&&s.objects.some(a=>!a.done&&a.kind==='log'&&a.z-s.z<12&&a.z>s.z&&Math.abs(s.x-a.l)<.6))jump(s);
 for(const a of s.objects){if(a.done||!cross(a.z))continue;a.done=true;if(a.kind==='barrier'&&s.broken)continue;if(Math.abs(s.x-a.l)>.48)continue;
 if(a.kind==='key'){s.keys++;s.score+=250;awardCharge(s);say(s,'key')}else if(a.kind==='barrier'){hurt(s)}else if(a.kind==='guard'){if(s.mode!=='explore'&&s.keys>0){s.keys--;say(s,'stolen')}else say(s,'guardSafe')}else if(s.jump<.12||s.jump>.8){hurt(s)}else {s.score+=40;say(s,'jumped')}
 if(s.status!=='playing')return;
 }
 for(const q of s.clubTokens){if(q.taken||!cross(q.z)||!s.clubRule?.enabled||tokenValue(s.clubRule,s.clubCount)>=s.clubRule.cap)continue;if(Math.abs(s.x-q.lane)<.5){q.taken=true;s.clubCount++;say(s,'clubCoin');if(tokenValue(s.clubRule,s.clubCount)>=s.clubRule.cap)for(const other of s.clubTokens)other.taken=true}}
 const pursuitEvent=pursuitTick(s,dt,old);if(pursuitEvent){if(pursuitEvent==='chaseTricked'){for(const a of s.objects)if(a.kind==='guard')a.done=true}say(s,pursuitEvent)}
 if(s.bridge&&!s.bridge.crossed&&cross(s.bridge.z-12)){s.bridge.waiting=true;say(s,'bridgeWait')}
 if(s.merge&&cross(s.merge)){s.checkpoint={z:s.merge,keys:s.keys,score:s.score};say(s,'checkpoint')}
 if(s.stage===2&&s.merge){if(cross(s.merge+13)){s.extraLock=Math.round(s.x);say(s,'warning2')}if(cross(s.merge+65)&&Math.abs(s.x-s.extraLock)<.48)hurt(s)}
 if(s.end&&s.z>=s.end&&s.status==='playing'){s.status=s.keys>=2?(s.stage===2?'rescue':'won'):'retry';if(s.status==='rescue')initRoom(s);say(s,s.status==='rescue'?'rescuePuzzle':s.status==='won'?'won':'needKeys')}
}
export const length=s=>s.end??s.c.fork+s.c.long+115;

// Map waypoints are actual controls, not a cosmetic preview. All points are
// optional; untouched rows leave the player in manual control.
export function setPlan(s,choices){
 if(!Array.isArray(choices)||choices.length!==6||choices.some(x=>x!==null&&(!Number.isInteger(x)||x< -1||x>1)))throw new Error('Invalid plan');
 s.plan=choices.slice();s.planned=new Set();return s;
}
function followPlan(s,old){
 if(!s.plan)return;
 const c=s.c,points=[45,c.trap-69,c.trap-34,c.fork-28,c.fork+15,s.merge===null?Infinity:s.merge+21];
 for(let i=0;i<points.length;i++)if(!s.planned.has(i)&&old<points[i]&&s.z>=points[i]){
  s.planned.add(i);if(s.plan[i]!==null)lane(s,s.plan[i]);
 }
}
export function rescueAction(s,actor){
 if(s.status!=='rescue'||s.room)return false;
 if(actor==='biki'){s.leverHeld=true;say(s,'leverHeld');return true}
 if(actor==='biko'&&s.leverHeld&&s.keys>=2){s.status='won';say(s,'rescued');return true}
 say(s,'leverFirst');return false;
}

export function interact(s,action){
 if(action==='bait'&&bait(s)){say(s,'baitPlaced');return true}
 if(action==='dash'&&dash(s)){say(s,'dashUsed');return true}
 if(action==='peek'&&peek(s)){say(s,'peekBack');return true}
 if(action==='bell'&&ring(s)){say(s,'bellRung');return true}
 if(action==='decoy'&&decoy(s)){say(s,'decoyPlaced');return true}
 if(action==='bridge'&&crossBridge(s)){say(s,'bridgeCrossed');return true}
 if(action==='room'&&s.status==='rescue'&&s.room){const r=roomUse(s);if(r==='rescued')s.status='won';say(s,r);return ['rescued','leverHeld'].includes(r)}
 return false;
}

