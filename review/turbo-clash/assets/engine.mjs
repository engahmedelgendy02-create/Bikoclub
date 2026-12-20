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
export function center(z){return 13*Math.sin(z/94)+23*Math.sin(z/242)+6*Math.sin(z/41)}
export function elevation(z){return 2.6*Math.sin(z/109)+1.4*Math.sin(z/47)}
export function trackCurvature(z){return (center(z+10)-2*center(z)+center(z-10))/100}
const rng=(i)=>{const v=Math.sin(i*234.123+12.928)*43758.5453;return v-Math.floor(v)};
function msg(s,text,kind='info'){s.notice={text,kind,until:s.time+2.7};s.events.push({text,kind,time:s.time});if(s.events.length>50)s.events.shift()}
function makeRacer(i,id,z,lane){return{id,order:i,z,lane,v:0,steer:0,slow:0,boost:0,shield:0,ghost:0,spin:0,hop:0,hit:0,finished:false}}
export function createState(opts={}){
 const world=WORLDS.find(x=>x.id===opts.world)||WORLDS[0],mode=MODES.find(x=>x.id===opts.mode)?.id||'race',profile=PROFILES[opts.profile]||PROFILES.explorer,driver=RACERS.find(x=>x.id===opts.driver)||RACERS[0];
 const order=[driver,...RACERS.filter(x=>x.id!==driver.id)];
 const racers=order.map((x,i)=>makeRacer(i,x.id,[0,11,20,-8,-16][i],[0,-3,3,-3,3][i]));
 const target=world.length*(mode==='race'?2:1);
 const pickups=[];let idx=0;
 for(let z=45;z<target;z+=48){let lane=[-3.2,0,3.2][Math.floor(rng(z)*3)];let type=idx%7===0?'fuel':idx%4===0?'star':'item';if(mode==='cops'&&idx%3===0)type='badge';pickups.push({id:idx++,z,lane,type,item:ITEMS[Math.floor(rng(z+7)*ITEMS.length)].id,taken:false});if(idx%8===0)pickups.push({id:idx++,z:z+21,lane:-lane,type:'pad',taken:false})}
 return {world,mode,profile,driver,racers,player:racers[0],target,pickups,patches:[],time:0,fuel:100,stars:0,badges:0,inventory:'turbo',started:false,done:false,paused:false,steps:0,parcel:mode==='hot'?0:-1,parcelTimer:12,passes:0,pops:0,notice:null,events:[],lastHint:0,rank:3,result:null};
}
export function start(s){s.started=true;msg(s,'Go! The BIKO crew is off!','good')}
export function place(s){return 1+s.racers.slice(1).filter(x=>x.z>s.player.z).length}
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
 s.inventory=null;msg(s,ITEMS.find(x=>x.id===id).name+'!','good');return true;
}
export function passParcel(s){if(s.mode!=='hot'||s.parcel!==0||s.done)return false;const r=nearest(s,15);if(!r){msg(s,'Get beside a racer to pass the parcel.');return false}s.parcel=r.order;s.parcelTimer=10;s.passes++;msg(s,'Parcel passed! Boing!','good');return true}
export function hint(s){const t=s.mode==='cops'&&s.badges<5?'Look for the blue badges. Steer into them before the finish.':s.mode==='hot'&&s.parcel===0?'Get close to a racer, then tap PASS!':s.fuel<32?'Collect a green fuel can. Your kart can still finish safely.':s.inventory?'Use your '+ITEMS.find(x=>x.id===s.inventory).name+' when it helps.':'Find a sparkling item box, then choose when to use it.';msg(s,'Biko: '+t);return t}
function pickup(s,q){q.taken=true;if(q.type==='fuel'){s.fuel=clamp(s.fuel+35,0,100);msg(s,'Fuel refilled!','good')}else if(q.type==='star'){s.stars++;msg(s,'Star collected!','good')}else if(q.type==='badge'){s.badges++;msg(s,'Badge '+s.badges+'/5','good')}else if(q.type==='pad'){s.player.boost=2.4;msg(s,'Turbo strip!','good')}else{if(s.inventory){s.stars++;msg(s,'Extra star for your full item slot!','good')}else{s.inventory=q.item;msg(s,ITEMS.find(x=>x.id===q.item).name+' ready!','good')}}}
export function step(s,dt,control={}){
 if(!s.started||s.paused||s.done)return;dt=clamp(dt,0,.065);s.time+=dt;s.steps++;const p=s.player,prev=p.z;
 for(const r of s.racers){for(const k of ['slow','boost','shield','ghost','spin','hop','hit'])r[k]=Math.max(0,r[k]-dt)}
 const steer=clamp(control.steer||0,-1,1),auto=s.profile.assist;
 const upcoming=s.pickups.find(q=>!q.taken&&q.z>p.z&&q.z-p.z<52);
 const guided=upcoming&&auto>.8?clamp((upcoming.lane-p.lane)*.7,-1,1):0;
 p.steer+=((steer||guided)-p.steer)*Math.min(1,dt*8);
 const cap=s.profile.max*(s.fuel<=0?.64:1)*(p.slow>0?.6:1)+(p.boost>0?20:0);
 const desired=control.brake?cap*.38:cap;
 p.v+=(desired-p.v)*Math.min(1,dt*(p.boost>0?1.9:.95));
 p.lane=clamp(p.lane+p.steer*dt*(7+p.v*.075)-trackCurvature(p.z)*p.v*p.v*dt*.12*(1-auto),-5.6,5.6);
 if(Math.abs(p.lane)>4.65&&auto<.85)p.v*=1-dt*.7;
 p.z+=p.v*dt;s.fuel=clamp(s.fuel-dt*(p.boost>0?1.35:.67)*(control.brake?.6:1),0,100);
 for(const q of s.pickups){if(q.taken||q.z<prev-3||q.z>p.z+2)continue;if(Math.abs(p.lane-q.lane)<(auto>.8?3.15:1.65))pickup(s,q)}
 for(const r of s.racers.slice(1)){
  const laneGoal=3.1*Math.sin(r.z/(60+r.order*17)+r.order*2.19);
  const delta=clamp(laneGoal-r.lane,-2,2);r.lane=clamp(r.lane+delta*dt*1.15,-4.1,4.1);
  const skill=s.profile.ai*(.94+r.order*.029);const catchup=clamp((p.z-r.z)*.008,-5,5);
  const v=(s.profile.max*skill+catchup+(r.boost>0?12:0))*(r.slow>0?.55:1);
  r.v+=(v-r.v)*dt*.95;r.z+=r.v*dt;
  if(Math.abs(r.z-p.z)<2.8&&Math.abs(r.lane-p.lane)<1.28&&p.hit===0&&p.ghost===0){if(auto<.8){p.v*=.82;p.hit=.6}r.lane=clamp(r.lane+(r.lane>=p.lane?1:-1)*.9,-4.9,4.9)}
  if(r.z>=s.target)r.finished=true;
 }
 for(const patch of s.patches){if(patch.until<s.time)continue;for(const r of s.racers.slice(1))if(!patch.seen.has(r.id)&&Math.abs(r.z-patch.z)<3&&Math.abs(r.lane-patch.lane)<1.7){patch.seen.add(r.id);hit(r,2.1,patch.kind==='tnt');msg(s,'A rival hit your silly surprise!','good')}}
 s.patches=s.patches.filter(p=>p.until>s.time);
 if(s.mode==='hot'){
  s.parcelTimer-=dt;
  if(s.parcel>0){let holder=s.racers[s.parcel];if(s.parcelTimer<6&&s.parcelTimer>3&&Math.abs(holder.z-p.z)<6&&Math.abs(holder.lane-p.lane)<2.4){s.parcel=0;s.parcelTimer=10;msg(s,'Incoming spring parcel!')}}
  if(s.parcelTimer<=0){let r=s.racers[s.parcel];if(r===p){s.pops++;if(auto<.8)hit(p,1.4,true)}else hit(r,1.6,true);s.parcel=(s.parcel+1)%s.racers.length;s.parcelTimer=12;msg(s,'BOING! The spring parcel popped!')}
 }
 s.rank=place(s);
 if(p.z>=s.target){s.done=true;p.finished=true;s.result={rank:s.rank,stars:s.stars,badges:s.badges,passes:s.passes,pops:s.pops,success:s.mode==='cops'?s.badges>=5:s.mode==='hot'?s.passes>=1:s.rank<=3,seconds:Math.round(s.time)};msg(s,'Finish!','good')}
}
