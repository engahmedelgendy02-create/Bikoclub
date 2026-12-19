import assert from 'node:assert/strict';
import {create,tick,lane,jump,retry,STAGES,SPEEDS} from '../castle-engine.mjs';
for(let i=0;i<STAGES.length;i++)for(const mode of Object.keys(SPEEDS))for(const route of ['short','long']){
 const s=create(i,mode),c=s.c;
 for(let n=0;n<4000&&s.status==='playing';n++){
  const z=s.z;
  if(z<75)lane(s,c.keys[0]);else if(z<c.trap-48)lane(s,route==='short'?0:1);else if(z<c.trap+30)lane(s,route==='short'?-1:1===s.lock?-1:1);else if(z<c.fork+1)lane(s,route==='short'?-1:1);else if(z<c.fork+50)lane(s,c.keys[1]);else if(z<s.merge)lane(s,1);else if(z<s.merge+48)lane(s,c.keys[2]);else lane(s,s.extraLock===0?1:0);
  // jump low obstacles when approaching, without state mutation
  for(const o of s.objects)if(o.kind==='log'&&!o.done&&Math.abs(s.x-o.l)<.65&&o.z-z<10&&o.z-z>4)jump(s);
  tick(s,.025);
 }
 assert.equal(s.route,route);assert.equal(s.broken,route==='short');assert.equal(s.status,'won',JSON.stringify(s));assert(s.keys>=2);assert(s.checkpoint);console.log(i+1,mode,route,s.keys,s.hp,s.runTime.toFixed(2),s.events.join(','));
}
let s=create(0,'explore');while(s.z<190)tick(s,.05);assert.equal(s.hp,3);assert(s.broken);
console.log('Explore penalty check: PASS');
s=create(0,'normal');while(s.z< s.c.trap+1)tick(s,.05);assert.equal(s.hp,2);console.log('Impact penalty: PASS');
