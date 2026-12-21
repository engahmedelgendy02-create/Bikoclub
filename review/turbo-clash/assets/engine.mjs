import {makeTokens,pickupRules,tokenValue} from '../../shared-game-store/policy.mjs';
import {WORLD_RULES,RACER_TACTICS,RACE_TUNING as T,garagePaint} from './tuning.mjs';
export const RACERS=[
 {id:'biko',name:'Biko',color:'#ffd532',trim:'#1a6fff',portrait:'biko.webp',rear:'biko-back.webp'},
 {id:'bika',name:'Bika',color:'#ff66ae',trim:'#be2867',portrait:'bika.webp',rear:'bika-back.webp'},
 {id:'biki',name:'Biki',color:'#ffb9dc',trim:'#ffb831',portrait:'biki.webp',rear:'biki-back.webp'},
 {id:'biso',name:'Biso',color:'#b5bad0',trim:'#33354e',portrait:'biso.webp',rear:'biso-back.webp'},
 {id:'koko',name:'Koko',color:'#62d94e',trim:'#f0b52a',portrait:'koko.webp',rear:'koko-back.webp'}
];
export const WORLDS=[
 {id:'coast',name:'Coral Coast',sky:'#8be8f7',horizon:'#dafaef',grass:'#61cda3',land:'#eac188',road:'#3a4763',accent:'#43d1e8',length:2200},
 {id:'desert',name:'Sunstone Canyon',sky:'#fbc26a',horizon:'#ffecbb',grass:'#eab66f',land:'#d79255',road:'#614c52',accent:'#f8b747',length:2350},
 {id:'snow',name:'Frostpeak Circuit',sky:'#9dc7f3',horizon:'#f3faff',grass:'#daebf3',land:'#9fcddf',road:'#485b77',accent:'#91f1ff',length:2450},
 {id:'valley',name:'Moonlight Valley',sky:'#51488f',horizon:'#a99bdc',grass:'#487968',land:'#324e59',road:'#303650',accent:'#b690f8',length:2500}
];
export const ITEMS=[
 {id:'rocket',name:'Confetti rocket',icon:'🚀',detail:'A harmless confetti burst slows the nearest rival.'},
 {id:'bomb',name:'Bubble pop',icon:'🫧',detail:'A giant bubble makes nearby rivals bounce.'},
 {id:'tnt',name:'Spring surprise',icon:'🎁',detail:'Spring pads briefly lift rivals who cross them.'},
 {id:'oil',name:'Slip & slide',icon:'🌀',detail:'Leave a silly slippery patch behind you.'},
 {id:'ink',name:'Rainbow splash',icon:'🎨',detail:'Rivals wobble in a burst of paint; player view stays clear.'},
 {id:'dizzy',name:'Dizzy dance',icon:'💫',detail:'The closest rival does a comic spin.'},
 {id:'freeze',name:'Frosty feet',icon:'❄️',detail:'A short icy slowdown for nearby rivals.'},
 {id:'turbo',name:'Turbo boost',icon:'⚡',detail:'Extra speed for three seconds.'},
 {id:'shield',name:'Bubble shield',icon:'🛡️',detail:'Protection from the next trick.'},
 {id:'ghost',name:'Magic mist',icon:'👻',detail:'Pass through obstacles for a few seconds.'}
];
export const MODES=[{id:'race',name:'Grand Prix',desc:'Two laps. Find the smoothest racing line.'},{id:'cops',name:'Badge Chase',desc:'Collect five badges and finish the circuit.'},{id:'hot',name:'Hot Potato',desc:'Pass the silly spring parcel to a rival before it pops.'}];
export const PROFILES={junior:{name:'Junior',age:'2–4',max:32,assist:1,ai:.77},explorer:{name:'Explorer',age:'5–7',max:44,assist:.65,ai:.87},adventurer:{name:'Adventurer',age:'8–11',max:55,assist:.25,ai:.95},master:{name:'Master',age:'12–15',max:63,assist:0,ai:1.025}};
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
// Each course has periodic terrain: lap 2 repeats the route profile exactly.
export function center(z,world=WORLDS[0]){const w=WORLD_RULES[world.id],a=z/world.length*Math.PI*2;return w.curve[0]*Math.sin(a*4+w.phase[0])+w.curve[1]*Math.sin(a*2+w.phase[1])+w.curve[2]*Math.sin(a*9+w.phase[2])}
export function elevation(z,world=WORLDS[0]){const a=z/world.length*Math.PI*2;return WORLD_RULES[world.id].rise*(.7*Math.sin(a*3)+.3*Math.sin(a*7+.4))}
export function trackCurvature(z,world){return (center(z+10,world)-2*center(z,world)+center(z-10,world))/100}
export function emitFX(s,kind,r=s.player,extra={}){s.effects.push({kind,z:r.z,lane:r.lane,racer:r.id,start:s.time,end:s.time+(extra.duration||1.5),...extra});if(s.effects.length>T.maxEffects)s.effects.shift()}
export function turboLane(ch,z){const t=clamp((z-ch.z)/(ch.end-ch.z),0,1);return ch.lane+Math.sign(ch.lane)*5.7*Math.sin(t*Math.PI)}
export function nearestChallenge(s,max=100){return s.challenges.find(e=>!e.resolved&&e.z>=s.player.z-1&&e.z-s.player.z<max)}
export function progressMission(s){return[{name:'Pearl runner',label:'3 boost gates',value:s.gatesHit,target:3},{name:'Curve champion',label:'2 drift boosts',value:s.driftBoosts,target:2},{name:'Clean route',label:'3 clear hazards',value:s.hazardsCleared,target:3}]}
export function positionOrder(s){return s.racers.slice().sort((a,b)=>a.finishTime!=null&&b.finishTime!=null?a.finishTime-b.finishTime:a.finishTime!=null?-1:b.finishTime!=null?1:b.z-a.z||a.order-b.order)}
export function kartColor(s,r){return RACERS.find(x=>x.id===r.id).color}
const rng=(i)=>{const v=Math.sin(i*234.123+12.928)*43758.5453;return v-Math.floor(v)};
function msg(s,text,kind='info'){s.notice={text,kind,until:s.time+2.7};s.events.push({text,kind,time:s.time});if(s.events.length>50)s.events.shift()}
function makeRacer(i,id,z,lane){return{id,order:i,z,lane,v:0,steer:0,slow:0,boost:0,shield:0,ghost:0,spin:0,hop:0,hit:0,finished:false,finishTime:null,aiBeat:0,slip:0}}
export function createState(opts={}){
 const world=WORLDS.find(x=>x.id===opts.world)||WORLDS[0],mode=MODES.find(x=>x.id===opts.mode)?.id||'race',profile=PROFILES[opts.profile]||PROFILES.explorer,driver=RACERS.find(x=>x.id===opts.driver)||RACERS[0];
 const order=[driver,...RACERS.filter(x=>x.id!==driver.id)];
 const racers=order.map((x,i)=>makeRacer(i,x.id,[0,11,20,-8,-16][i],[0,-3,3,-3,3][i]));
 const target=world.length*(mode==='race'?2:1);
 const seed=Number.isInteger(opts.seed)?opts.seed%10000:0, pickups=[];let idx=0;
 for(let z=45;z<target;z+=48){let lane=[-3.2,0,3.2][Math.floor(rng(z+seed)*3)];let type=idx%7===0?'fuel':idx%4===0?'star':'item';if(mode==='cops'&&idx%3===0)type='badge';pickups.push({id:idx++,z,lane,type,item:ITEMS[Math.floor(rng(z+7+seed)*ITEMS.length)].id,taken:false});if(idx%8===0)pickups.push({id:idx++,z:z+21,lane:-lane,type:'pad',taken:false})}
 const challenges=[];for(let z=120,i=0;z<target-45;z+=T.gateSpacing,i++){challenges.push({id:'g'+i,z,lane:[-3,0,3][Math.floor(rng(z+seed+81)*3)],kind:i%3===2?'ramp':'gate',resolved:false})}
 for(let z=435,i=0;z<target-160;z+=680,i++){
 const lane=(i+seed)%2===0?-3:3; // clear a small optical corridor at the entry/exit
 for(let j=challenges.length-1;j>=0;j--)if(Math.abs(challenges[j].z-z)<36||Math.abs(challenges[j].z-(z+110))<30)challenges.splice(j,1);
 challenges.push({id:'s'+i,z,end:z+110,lane,kind:'sky',resolved:false})
 }
 for(let z=260,i=0;z<target-55;z+=T.hazardSpacing,i++){// Keep enough space from gates so the safe route is always readable.
 if(challenges.some(e=>Math.abs(e.z-z)<36))continue;challenges.push({id:'h'+i,z,lane:[-3,0,3][Math.floor(rng(z+seed+118)*3)],kind:'hazard',resolved:false})}
 challenges.sort((a,b)=>a.z-b.z);
 const clubRule=pickupRules(opts.clubRule);
 if(clubRule?.enabled){const tokens=makeTokens({start:76,end:target-25,rule:clubRule,lanes:[-3.2,0,3.2],seed,avoid:[...pickups,...challenges].map(x=>x.z)});pickups.push(...tokens);pickups.sort((a,b)=>a.z-b.z)}
 return {world,mode,profile,driver,racers,player:racers[0],target,pickups,clubRule,clubCount:0,patches:[],time:0,fuel:100,stars:0,badges:0,inventory:'turbo',started:false,done:false,paused:false,steps:0,parcel:mode==='hot'?0:-1,parcelTimer:12,passes:0,pops:0,notice:null,events:[],lastHint:0,rank:3,result:null,seed,paint:garagePaint(opts.paint).id,challenges,effects:[],gatesHit:0,hazardsCleared:0,hazardsHit:0,driftCharge:0,drifting:false,driftBoosts:0,draftCharge:0,draftBoosts:0,prevRank:3,lastLap:1,lapTimes:[],lapStart:0,challengeAnnounced:null,skyLane:null,skyLanes:0,transmission:opts.transmission==='manual'&&opts.profile!=='junior'?'manual':'auto',gear:1,rpm:950,shiftCut:0,lighting:['day','sunset','night'].includes(opts.lighting)?opts.lighting:'day',headlights:false,signal:0,signalSince:0,skids:[],lastSkid:-100};
}
// Transmission and lighting are simulation state, shared by both renderers.
export const GEAR_CAPS=[0,.38,.6,.8,1];
export function shiftGear(s,delta){
 if(!s||s.done||s.paused||s.transmission!=='manual'||![-1,1].includes(delta))return false;
 const next=clamp(s.gear+delta,1,4);if(next===s.gear)return false;
 s.gear=next;s.shiftCut=.18;emitFX(s,'shift',s.player,{duration:.24});return true;
}
export function setSignal(s,side){
 if(!s||s.done||![-1,0,1].includes(side))return false;
 s.signal=s.signal===side?0:side;s.signalSince=s.time;return true;
}
export function lampState(s,r=s.player){
 const player=r.order===0;
 return {headlights:s.lighting==='night'||s.lighting==='sunset'||(player&&s.headlights),brake:!!r.braking,signal:player&&Math.floor((s.time-s.signalSince)*2.5)%2===0?s.signal:0};
}
export function start(s){s.started=true;msg(s,'Go! The BIKO crew is off!','good')}
export function place(s){return positionOrder(s).findIndex(r=>r.order===0)+1}
function hit(r,duration=1.8,hop=false){if(r.ghost>0)return;if(r.shield>0){r.shield=0;return}r.slow=Math.max(r.slow,duration);r.spin=Math.max(r.spin,duration*.55);if(hop)r.hop=1;r.hit=.55}
function nearest(s,range=95){return s.racers.slice(1).map(r=>({r,d:Math.hypot((r.z-s.player.z)*.6,(r.lane-s.player.lane)*3)})).filter(x=>x.d<range).sort((a,b)=>a.d-b.d)[0]?.r}
export function useItem(s){
 if(!s.started||s.paused||s.done||!s.inventory)return false;
 const p=s.player,id=s.inventory;let applied=false;
 const rivals=s.racers.slice(1).filter(r=>Math.abs(r.z-p.z)<90);
 switch(id){
 case'turbo':p.boost=3;applied=true;break;case'shield':p.shield=10;applied=true;break;case'ghost':p.ghost=5;applied=true;break;
 case'oil':case'tnt':s.patches.push({z:p.z-9,lane:p.lane,until:s.time+7,kind:id,seen:new Set()});applied=true;break;
 case'rocket':case'dizzy':{const r=nearest(s);if(r){hit(r,id==='rocket'?2.4:3);applied=true}break}
 case'bomb':case'ink':case'freeze':if(rivals.length){rivals.forEach(r=>hit(r,id==='freeze'?3:1.8,id==='bomb'));applied=true}break;
 }
 if(!applied){msg(s,'Wait until a rival is closer!');return false}
 s.inventory=null;emitFX(s,id);if(['rocket','dizzy','bomb','ink','freeze'].includes(id)){for(const r of s.racers.slice(1))if(r.hit>.5)emitFX(s,id,r)}msg(s,ITEMS.find(x=>x.id===id).name+'!','good');return true;
}
export function passParcel(s){if(s.mode!=='hot'||s.parcel!==0||s.done)return false;const r=nearest(s,15);if(!r){msg(s,'Get beside a racer to pass the parcel.');return false}s.parcel=r.order;s.parcelTimer=10;s.passes++;emitFX(s,'parcel',r);msg(s,'Parcel passed! Boing!','good');return true}
export function hint(s){const ch=nearestChallenge(s,90);const t=ch?.kind==='hazard'?WORLD_RULES[s.world.id].hazardTip:ch?.kind==='sky'?'Enter the glowing Sky Lane for a faster alternate path.':ch?.kind==='gate'||ch?.kind==='ramp'?'Aim for the glowing gate or ramp for a free boost.':s.mode==='cops'&&s.badges<5?'Look for the blue badges. Steer into them before the finish.':s.mode==='hot'&&s.parcel===0?'Get close to a racer, then tap PASS!':s.fuel<32?'Collect a green fuel can. Your kart can still finish safely.':s.inventory?'Use your '+ITEMS.find(x=>x.id===s.inventory).name+' when it helps.':'Find a sparkling item box, then choose when to use it.';msg(s,'Biko: '+t);return t}
function pickup(s,q){q.taken=true;emitFX(s,q.type==='item'?'collect':q.type);if(q.type==='clubcoin'){if(tokenValue(s.clubRule,s.clubCount)<s.clubRule.cap){s.clubCount++;msg(s,'Club token collected!','good');if(tokenValue(s.clubRule,s.clubCount)>=s.clubRule.cap)for(const other of s.pickups)if(other.type==='clubcoin')other.taken=true}return}if(q.type==='fuel'){s.fuel=clamp(s.fuel+35,0,100);msg(s,'Fuel refilled!','good')}else if(q.type==='star'){s.stars++;msg(s,'Star collected!','good')}else if(q.type==='badge'){s.badges++;msg(s,'Badge '+s.badges+'/5','good')}else if(q.type==='pad'){s.player.boost=2.4;msg(s,'Turbo strip!','good')}else{if(s.inventory){s.stars++;msg(s,'Extra star for your full item slot!','good')}else{s.inventory=q.item;msg(s,ITEMS.find(x=>x.id===q.item).name+' ready!','good')}}}
export function step(s,dt,control={}){
 if(!s.started||s.paused||s.done)return;dt=clamp(dt,0,.065);s.time+=dt;s.steps++;const p=s.player,prev=p.z;
 for(const r of s.racers){for(const k of ['slow','boost','shield','ghost','spin','hop','hit'])r[k]=Math.max(0,r[k]-dt)}
 const steer=clamp(control.steer||0,-1,1),auto=s.profile.assist;
 s.effects=s.effects.filter(e=>e.end>s.time);const upcoming=s.pickups.find(q=>!q.taken&&q.z>p.z&&q.z-p.z<52);
 const guided=upcoming&&auto>.8?clamp((upcoming.lane-p.lane)*.7,-1,1):0;
 p.steer+=((steer||guided)-p.steer)*Math.min(1,dt*8);
 const canDrift=!!control.drift&&Math.abs(steer||guided)>.35&&p.v>12&&s.fuel>0;
 if(canDrift){s.drifting=true;s.driftCharge=clamp(s.driftCharge+dt*(.8+auto*.6),0,T.driftCharge*1.5)}
 else if(s.drifting){if(s.driftCharge>=T.driftCharge){p.boost=Math.max(p.boost,T.driftBoost);s.driftBoosts++;emitFX(s,'drift');msg(s,'Drift boost! Perfect slide!','good')}s.drifting=false;s.driftCharge=0}
 // Follow a racer closely to collect a slipstream without using an item.
 const lead=s.racers.slice(1).find(r=>r.z-p.z>4&&r.z-p.z<24&&Math.abs(r.lane-p.lane)<1.6);
 if(lead&&p.v>14){s.draftCharge+=dt;if(s.draftCharge>=T.slipstreamSeconds){p.boost=Math.max(p.boost,T.slipstreamBoost);s.draftBoosts++;s.draftCharge=0;emitFX(s,'draft');msg(s,'Slipstream boost!','good')}}else s.draftCharge=Math.max(0,s.draftCharge-dt*2);

 const cap=s.profile.max*(s.fuel<=0?.64:1)*(p.slow>0?.6:1)+(p.boost>0?20:0)+(s.skyLane?12:0);
 // Automatic keeps the original pace; manual gives a meaningful change in
 // acceleration and speed. Braking and drifting remain distinct actions.
 if(s.transmission==='auto'){const ratio=p.v/Math.max(1,s.profile.max);const up=[0,.39,.61,.82,Infinity],down=[0,0,.30,.51,.72];const next=ratio>up[s.gear]?s.gear+1:ratio<down[s.gear]?s.gear-1:s.gear;if(next!==s.gear){s.gear=next;s.shiftCut=.12}}
 s.shiftCut=Math.max(0,s.shiftCut-dt);p.braking=!!control.brake;
 const gearCap=s.transmission==='manual'?cap*GEAR_CAPS[s.gear]:cap;
 const desired=control.brake?0:s.drifting?gearCap*.89:gearCap;
 const rate=control.brake?2.5:s.shiftCut>0?.25:p.boost>0?1.9:.95;
 p.v+=(desired-p.v)*Math.min(1,dt*rate);
 s.rpm=clamp(950+6100*p.v/Math.max(1,s.profile.max*GEAR_CAPS[s.gear]),950,7800);
 if(s.signal&&s.time-s.signalSince>7)s.signal=0;
 p.lane=clamp(p.lane+p.steer*dt*(7+p.v*.075)*(s.drifting?1.3:1)-trackCurvature(p.z,s.world)*p.v*p.v*dt*.12*(1-auto),-5.6,5.6);
 if(!s.skyLane&&Math.abs(p.lane)>4.65&&auto<.85)p.v*=1-dt*.7;
 p.z+=p.v*dt;
 if((s.drifting||p.braking)&&p.v>10&&!s.skyLane&&p.z-s.lastSkid>1.8){s.skids.push({z:p.z,lane:p.lane,steer:p.steer,time:s.time});s.lastSkid=p.z;}
 s.skids=s.skids.filter(k=>s.time-k.time<12&&k.z>p.z-32).slice(-70);
 if(s.skyLane){let ch=s.skyLane,routeLane=turboLane(ch,p.z);p.lane=routeLane+clamp(p.steer*.58,-.58,.58);if(p.z>=ch.end){p.lane=ch.lane;s.skyLane=null;emitFX(s,'gate');msg(s,'Sky lane complete!','good')}}
 s.fuel=clamp(s.fuel-dt*(p.boost>0?1.35:.67)*(control.brake?.6:1),0,100);
 for(const q of s.pickups){if(q.taken||q.type==='clubcoin'&&tokenValue(s.clubRule,s.clubCount)>=s.clubRule.cap||q.z<prev-3||q.z>p.z+2)continue;if(Math.abs(p.lane-q.lane)<(auto>.8?3.15:1.65))pickup(s,q)}
 for(const ch of s.challenges){
  if(ch.resolved)continue;
  if(ch.z>p.z+2||ch.z<prev-3)continue;
  ch.resolved=true;let contact=Math.abs(p.lane-ch.lane)<(auto>.8?2.9:1.85);
  if(ch.kind==='sky'){if(contact){s.skyLane=ch;s.skyLanes++;p.boost=Math.max(p.boost,1.4);emitFX(s,'gate');msg(s,'Sky lane! Hold on for a fast alternate route.','good')}}else if(ch.kind==='hazard'){
   if(contact&&auto<.8&&!p.shield&&!p.ghost){s.hazardsHit++;hit(p,1.25,s.world.id==='valley');if(s.world.id==='snow'||s.world.id==='desert')p.lane=clamp(p.lane+(ch.lane>0?-1:1)*.8,-5.6,5.6);emitFX(s,WORLD_RULES[s.world.id].weather);msg(s,WORLD_RULES[s.world.id].hazard+'! Keep going.')}
   else{s.hazardsCleared++;emitFX(s,'clear');msg(s,'Nice steering! Clear route.','good')}
  }else if(contact){s.gatesHit++;p.boost=Math.max(p.boost,T.gateBoost);if(ch.kind==='ramp')p.hop=1.1;emitFX(s,ch.kind);msg(s,ch.kind==='ramp'?'Wheee! Jump boost!':'Perfect gate!','good')}
 }
 const alert=nearestChallenge(s,72);
 if(alert?.kind==='hazard'&&s.challengeAnnounced!==alert.id){s.challengeAnnounced=alert.id;msg(s,WORLD_RULES[s.world.id].hazardTip)}
 for(const r of s.racers.slice(1)){
  if(r.finished)continue;
  const tactic=RACER_TACTICS[r.id],next=s.challenges.find(e=>e.kind!=='sky'&&e.z-r.z>0&&e.z-r.z<48);
  let laneGoal=3.1*Math.sin(r.z/(60+r.order*17)+r.order*2.19);
  if(next){if(next.kind==='hazard')laneGoal=next.lane>=0?-2.65:2.65;else if(tactic.style==='collector'||tactic.style==='racing-line'||tactic.style==='bouncy')laneGoal=next.lane}
  if(tactic.style==='mischief'&&Math.abs(r.z-p.z)<16)laneGoal=clamp(p.lane+(r.lane>p.lane?1:-1)*1.65,-4.1,4.1);
  const beat=Math.floor(r.z/(160+r.order*19));if(beat>r.aiBeat){r.aiBeat=beat;if(s.profile.assist<.85&&(Math.abs(r.z-p.z)<105)){if(tactic.style==='bouncy')r.hop=.9;else r.boost=1.25;r.reaction={text:tactic.quip,until:s.time+2.2};emitFX(s,tactic.style==='bouncy'?'ramp':'rival',r)}}
  const delta=clamp(laneGoal-r.lane,-2,2);r.steer=clamp(delta/2,-1,1);r.braking=r.slow>0;r.lane=clamp(r.lane+delta*dt*1.15,-4.1,4.1);
  const skill=s.profile.ai*tactic.pace;const catchup=clamp((p.z-r.z)*.008,-5,5);
  const v=(s.profile.max*skill+catchup+(r.boost>0?12:0))*(r.slow>0?.55:1);
  r.v+=(v-r.v)*dt*.95;r.z+=r.v*dt;
  if(Math.abs(r.z-p.z)<2.8&&Math.abs(r.lane-p.lane)<1.28&&p.hit===0&&p.ghost===0){if(auto<.8){p.v*=.82;p.hit=.6}r.lane=clamp(r.lane+(r.lane>=p.lane?1:-1)*.9,-4.9,4.9)}
  if(r.z>=s.target){r.finished=true;r.finishTime=s.time;r.z=s.target}
 }
 for(const patch of s.patches){if(patch.until<s.time)continue;for(const r of s.racers.slice(1))if(!patch.seen.has(r.id)&&Math.abs(r.z-patch.z)<3&&Math.abs(r.lane-patch.lane)<1.7){patch.seen.add(r.id);hit(r,2.1,patch.kind==='tnt');msg(s,'A rival hit your silly surprise!','good')}}
 s.patches=s.patches.filter(p=>p.until>s.time);
 if(s.mode==='hot'){
  s.parcelTimer-=dt;
  if(s.parcel>0){let holder=s.racers[s.parcel];if(s.parcelTimer<6&&s.parcelTimer>3&&Math.abs(holder.z-p.z)<6&&Math.abs(holder.lane-p.lane)<2.4){s.parcel=0;s.parcelTimer=10;msg(s,'Incoming spring parcel!')}}
  if(s.parcelTimer<=0){let r=s.racers[s.parcel];if(r===p){s.pops++;if(auto<.8)hit(p,1.4,true)}else hit(r,1.6,true);s.parcel=(s.parcel+1)%s.racers.length;s.parcelTimer=12;msg(s,'BOING! The spring parcel popped!')}
 }
 let lap=Math.min(s.mode==='race'?2:1,Math.floor(p.z/s.world.length)+1);if(lap>s.lastLap){s.lapTimes.push(s.time-s.lapStart);s.lapStart=s.time;s.lastLap=lap;emitFX(s,'lap');msg(s,'Final lap!','good')}
 s.rank=place(s);if(s.rank<s.prevRank&&s.time>3){emitFX(s,'overtake');msg(s,'Nice overtake! Position '+s.rank,'good')}s.prevRank=s.rank;
 if(p.z>=s.target){p.z=s.target;s.done=true;p.finished=true;p.finishTime=s.time;s.rank=place(s);s.lapTimes.push(s.time-s.lapStart);const missions=progressMission(s).filter(m=>m.value>=m.target).length;const medal=s.mode==='race'?s.rank===1?'Gold':s.rank<=3?'Silver':'Bronze':(s.mode==='cops'?s.badges>=5:s.passes>=1)?'Gold':'Bronze';s.result={rank:s.rank,clubCount:s.clubCount,stars:s.stars,badges:s.badges,passes:s.passes,pops:s.pops,success:s.mode==='cops'?s.badges>=5:s.mode==='hot'?s.passes>=1:s.rank<=3,seconds:Math.round(s.time),medal,missions,gates:s.gatesHit,drifts:s.driftBoosts,clears:s.hazardsCleared,drafts:s.draftBoosts,skyLanes:s.skyLanes,earned:s.stars+missions*3+(medal==='Gold'?5:medal==='Silver'?3:1),lapTimes:s.lapTimes.map(x=>Math.round(x*10)/10)};msg(s,'Finish!','good')}
}

