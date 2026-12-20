import test from 'node:test';
import assert from 'node:assert/strict';
import {Rooms} from '../rooms.mjs';
import {compactFrame,applyFrame,interpolatedRace,shardForCode} from '../protocol.mjs';
function sample(){
 const r=new Rooms(),messages=[],a=r.newPeer(m=>messages.push(m)),b=r.newPeer(()=>{}),set={type:'ready',ready:true};
 r.handle(a,{type:'create',course:'coast',profile:'master',capacity:2,character:'biko'});r.handle(b,{type:'join',code:a.room.code,character:'bika'});r.handle(a,set);r.handle(b,set);
 return {r,a,b,messages,room:a.room}
}
test('compact frame: exact normalized race and private ack values, byte savings',()=>{
 const {r,a,b,room}=sample();const initial=r.state(room);
 r.handle(a,{type:'input',seq:0,steer:.3,brake:false,drift:true});r.handle(b,{type:'input',seq:0,steer:-.2,brake:false,drift:false});for(let i=0;i<10;i++)r.tick(.05,false);
 const full=r.state(room),frame=compactFrame(room.race,room.seats),decoded=applyFrame(initial,frame);
 assert.deepEqual(decoded,full);const fb=Buffer.byteLength(JSON.stringify(frame)),sb=Buffer.byteLength(JSON.stringify(full));assert(fb<sb*.5);
 console.log('Representative 2-player frame bytes:',fb,'vs full state',sb);
});
test('decoder handles dropped frames, rejects stale/malformed rows',()=>{
 const {r,room}=sample();let state=r.state(room);for(let i=0;i<5;i++)r.tick(.05,false);
 const f1=compactFrame(room.race,room.seats);for(let i=0;i<5;i++)r.tick(.05,false);
 const f2=compactFrame(room.race,room.seats);const next=applyFrame(state,f2);assert.deepEqual(next,r.state(room));assert.equal(applyFrame(next,f1),null);assert.equal(applyFrame(state,{...f2,r:[f2.r[0],f2.r[0]]}),null);assert.equal(applyFrame(null,f2),null);
});
test('render interpolation is clamped, never changes rank or authoritative state',()=>{
 const {r,room}=sample(),before=r.state(room).race;for(let i=0;i<10;i++)r.tick(.05,false);const after=r.state(room).race;
 const p=interpolatedRace(before,after,.5);for(const x of p.racers){const a=before.racers.find(v=>v.slot===x.slot),b=after.racers.find(v=>v.slot===x.slot);assert(Math.abs(x.z-(a.z+b.z)/2)<1e-9);assert.equal(x.rank,b.rank)}
 assert.deepEqual(interpolatedRace(before,after,2),after);assert.equal(interpolatedRace(after,before,.2),before);
});
test('single and sharded invite codes route to the exact worker',()=>{
 assert.equal(shardForCode('0123456789',[]),null);assert.equal(shardForCode('010123456789',['00','01']), '01');assert.equal(shardForCode('FF0123456789',['00','01']),undefined);assert.equal(shardForCode('bad',['00']),undefined);
});
