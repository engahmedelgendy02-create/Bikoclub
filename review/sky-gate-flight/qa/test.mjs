import assert from 'node:assert/strict';
import {create,tick,lane,jump,retry,STAGES,SPEEDS,rescueAction,setPlan} from '../castle-engine.mjs';
for(let i=0;i<STAGES.length;i++)for(const mode of Object.keys(SPEEDS))for(const route of ['short','long']){
 const s=create(i,mode),c=s.c;
 for(let n=0;n<4000&&s.status==='playing';n++){
  const z=s.z;
  if(z<75)lane(s,c.keys[0]);else if(z<c.trap-48)lane(s,route==='short'?0:1);else if(z<c.trap+30)lane(s,route==='short'?-1:1===s.lock?-1:1);else if(z<c.fork+1)lane(s,route==='short'?-1:1);else if(z<c.fork+50)lane(s,c.keys[1]);else if(z<s.merge)lane(s,1);else if(z<s.merge+48)lane(s,c.keys[2]);else lane(s,s.extraLock===0?1:0);
  // jump low obstacles when approaching, without state mutation
  for(const o of s.objects)if(o.kind==='log'&&!o.done&&Math.abs(s.x-o.l)<.65&&o.z-z<10&&o.z-z>4)jump(s);
  tick(s,.025);
 }
 assert.equal(s.route,route);assert.equal(s.broken,route==='short');if(i===2&&s.status==='rescue'){assert.equal(rescueAction(s,'biko'),false);assert.equal(rescueAction(s,'biki'),true);assert.equal(rescueAction(s,'biko'),true)}assert.equal(s.status,'won',JSON.stringify(s));assert(s.keys>=2);assert(s.checkpoint);console.log(i+1,mode,route,s.keys,s.hp,s.runTime.toFixed(2),s.events.join(','));
}
let s=create(0,'explore');while(s.z<190)tick(s,.05);assert.equal(s.hp,3);assert(s.broken);
console.log('Explore penalty check: PASS');
s=create(0,'normal');while(s.z< s.c.trap+1)tick(s,.05);assert.equal(s.hp,2);console.log('Impact penalty: PASS');
for(let i=0;i<3;i++)for(const route of ['short','long']){
 const s=create(i,'normal'),c=s.c;
 setPlan(s,[c.keys[0],route==='short'?0:1,-1,route==='short'?-1:1,c.keys[1],c.keys[2]]);
 for(let n=0;n<4000&&s.status==='playing';n++){
  for(const o of s.objects)if(o.kind==='log'&&!o.done&&Math.abs(s.x-o.l)<.65&&o.z-s.z<10&&o.z-s.z>4)jump(s);
  tick(s,.025)
 }
 assert.equal(s.route,route);assert.equal(s.keys,3);assert.equal(s.planned.size,6);
 if(s.status==='rescue'){assert.equal(rescueAction(s,'biko'),false);rescueAction(s,'biki');rescueAction(s,'biko')}
 assert.equal(s.status,'won');console.log('Drawn route',i+1,route,'PASS; actual lanes, keys and route');
}
const override=create();setPlan(override,[-1,null,null,null,null,null]);while(override.z<50)tick(override,.05);assert.equal(override.target,-1);lane(override,1);while(override.z<65)tick(override,.05);assert.equal(override.keys,0);console.log('Manual override changes key outcome PASS');
assert.throws(()=>setPlan(create(),[9,null,null,null,null,null]));

import {interact} from '../castle-engine.mjs';
import {bellReady,decoyReady,bridgeReady,selectActor,roomMove,hintFor,ending,weather} from '../castle-interactions.mjs';
for(const profile of ['junior','explorer','adventurer','master'])for(let i=0;i<3;i++)for(const route of ['short','long']){
 const s=create(i,profile==='junior'?'explore':'normal',profile),c=s.c;
 setPlan(s,[c.keys[0],1,-1,route==='short'?-1:1,c.keys[1],c.keys[2]]);
 let waited=false,decoyed=false;
 for(let n=0;n<8000&&s.status==='playing';n++){
  if(route==='short'&&bellReady(s)){assert.equal(hintFor(s),'helpBell');assert(interact(s,'bell'));assert(!interact(s,'bell'))}
  if(decoyReady(s)){assert(interact(s,'decoy'));decoyed=true}
  if(s.bridge?.waiting){waited=true;if(bridgeReady(s))assert(interact(s,'bridge'))}
  for(const o of s.objects)if(o.kind==='log'&&!o.done&&Math.abs(s.x-o.l)<.65&&o.z-s.z<10&&o.z-s.z>4)jump(s);
  tick(s,.025)
 }
 assert.equal(s.route,route);assert(s.bridge.crossed);assert(waited);assert(s.keys>=2);
 if(s.rules.guard&&i>=1)assert(decoyed);
 if(i===2){
  assert.equal(s.status,'rescue');if(s.room){
   selectActor(s,'biko');roomMove(s,1);roomMove(s,1);assert(!interact(s,'room'));assert.equal(s.notice,'leverFirst');
   selectActor(s,'biki');assert(!interact(s,'room'));roomMove(s,1);roomMove(s,1);assert(interact(s,'room'));assert(!roomMove(s,-1));
   selectActor(s,'biko');assert(interact(s,'room'));
  }else {rescueAction(s,'biki');rescueAction(s,'biko')}
 }
 assert.equal(s.status,'won');console.log('Interactive',profile,i+1,route,'PASS');
}
const env=create(2,'normal','master');env.route='long';env.merge=env.c.fork+env.c.long;env.z=env.c.fork+50;assert(weather(env,1).rain);assert.notEqual(weather(env,1).wind,0);
assert.equal(ending(['short','short','short']),'endingHidden');assert.equal(ending(['long','long','long']),'endingSafe');assert.equal(ending(['short','long','long']),'endingMixed');
console.log('Weather and three campaign outcomes PASS');

import {baitReady,dashReady,pursuitPose} from '../castle-pursuit.mjs';
for(const stage of [1,2]){
 const s=create(stage,'normal','adventurer'),c=s.c;
 setPlan(s,[c.keys[0],1,-1,-1,c.keys[1],c.keys[2]]);
 let baited=false,peeked=false;
 for(let n=0;n<8000&&s.status==='playing';n++){
  if(bellReady(s))interact(s,'bell');
  if(baitReady(s)){assert(interact(s,'bait'));assert(!interact(s,'bait'));baited=true;assert.equal(hintFor(s),'helpDodge')}
  if(s.chase.active&&!peeked){assert(interact(s,'peek'));assert.equal(pursuitPose(s).biko.animation,'lookBack');peeked=true}
  if(s.bridge?.waiting&&bridgeReady(s))interact(s,'bridge');
  for(const o of s.objects)if(o.kind==='log'&&!o.done&&Math.abs(s.x-o.l)<.65&&o.z-s.z<10&&o.z-s.z>4)jump(s);
  tick(s,.025)
 }
 assert(baited&&peeked&&s.chase.tricked);assert(s.events.includes('chaseTricked'));assert(!s.objects.some(o=>o.kind==='guard'&&!o.done));assert(s.keys>=2);
 if(s.status==='rescue'){selectActor(s,'biki');roomMove(s,1);roomMove(s,1);interact(s,'room');selectActor(s,'biko');roomMove(s,1);roomMove(s,1);interact(s,'room')}
 assert.equal(s.status,'won');console.log('Biso decoy + rock trap, stage',stage+1,'PASS');
}
const boost=create(1,'normal','master');lane(boost,1);while(boost.z<80)tick(boost,.05);assert(dashReady(boost));const before=boost.chase.gap;assert(interact(boost,'dash'));assert(!interact(boost,'dash'));let start=boost.z;for(let i=0;i<10;i++)tick(boost,.05);assert(boost.z-start>23*.5);assert(boost.chase.gap>before);assert.equal(pursuitPose(boost).biko.animation,'dash');console.log('Earned dash increases speed and gap, one use PASS');
