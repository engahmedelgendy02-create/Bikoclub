import test from 'node:test';
import assert from 'node:assert/strict';
import {Rooms} from '../rooms.mjs';
function fixture(opts={}){let time=10000;const service=new Rooms({now:()=>time,...opts});const peer=()=>{const messages=[];const p=service.newPeer(m=>messages.push(m));return {p,messages,send:m=>service.handle(p,m),last:t=>messages.findLast(m=>m.type===t)}};return {service,peer,advance(ms){time+=ms;service.tick(.05)}}}
const create={type:'create',course:'coast',profile:'master',capacity:2,character:'biko'};
function readyPair(f){const a=f.peer(),b=f.peer();a.send(create);b.send({type:'join',code:a.last('welcome').code,character:'bika'});a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});return {a,b}}
test('private code, capacity, strict join; room starts only when all ready',()=>{
 const f=fixture(),a=f.peer(),b=f.peer(),c=f.peer();a.send(create);const w=a.last('welcome');assert.match(w.code,/^[A-F0-9]{10}$/);assert.equal(w.token.length,43);
 c.send({type:'join',code:'0000000000',character:'bika'});assert.equal(c.last('error').code,'room_unavailable');
 b.send({type:'join',code:w.code,character:'bika'});assert.equal(b.last('state').phase,'lobby');assert.notEqual(b.last('welcome').token,w.token);
 c.send({type:'join',code:w.code,character:'biko'});assert.equal(c.last('error').code,'room_unavailable');
 a.send({type:'ready',ready:true});assert.equal(a.last('state').phase,'lobby');b.send({type:'ready',ready:true});assert.equal(a.last('state').phase,'running');
 assert(!JSON.stringify(a.last('state')).includes(w.token));assert(!JSON.stringify(a.last('state')).includes(b.last('welcome').token));
});
test('server-authoritative per-racer movement, boundary and cheat rejection',()=>{
 const f=fixture(),{a,b}=readyPair(f);let room=a.p.room,seq=0;
 a.send({type:'input',seq,steer:0,brake:false,drift:false,z:999999});assert.equal(a.last('error').code,'bad_input');
 a.send({type:'input',seq,steer:Infinity,brake:false,drift:false});assert.equal(a.last('error').code,'bad_input');
 for(let i=0;i<80;i++){a.send({type:'input',seq,steer:.6,brake:false,drift:false});b.send({type:'input',seq,steer:0,brake:true,drift:false});seq++;f.advance(50)}
 const [x,y]=room.race.racers;assert(x.z>50);assert.equal(y.z,0);assert(x.lane<=5.6);assert(x.lane>=-5.6);
 a.send({type:'input',seq:seq-1,steer:0,brake:false,drift:false});assert.equal(a.last('error').code,'bad_input');
 assert.equal(a.last('state').seats[0].ack,seq-1);
});
test('same-room interaction, isolation, finishing',()=>{
 const f=fixture(),{a,b}=readyPair(f),other=readyPair(f);let r=a.p.room.race;
 r.racers[0].lane=0;r.racers[1].lane=.2;f.advance(50);assert(r.racers.every(p=>p.collision>0));
 assert(other.a.p.room.race.racers.every(p=>p.collision===0));
 // Simulate full real course using sent inputs; no client position injection.
 let seq=0;for(let tick=0;tick<6000&&!r.finished;tick++){for(const p of [a,b])p.send({type:'input',seq,steer:p===a?.1:-.08,brake:false,drift:false});seq++;f.advance(50)}
 assert(r.finished);assert(r.racers.every(p=>p.finishTime!==null&&p.z===r.target));assert.equal(a.last('state').phase,'finished');
});
test('reconnect exact seat and sequence; invalid token and token hijack denied',()=>{
 const f=fixture(),{a,b}=readyPair(f),w=a.last('welcome');a.send({type:'input',seq:2,steer:0,brake:false,drift:false});const c=f.peer();
 c.send({type:'resume',code:w.code,token:w.token});assert.equal(c.last('error').code,'resume_unavailable');
 f.service.disconnect(a.p);f.advance(100);c.send({type:'resume',code:w.code,token:'x'.repeat(43)});assert.equal(c.last('error').code,'resume_unavailable');
 c.send({type:'resume',code:w.code,token:w.token});assert.equal(c.last('welcome').slot,w.slot);assert.equal(c.last('welcome').nextSeq,3);assert.equal(c.last('welcome').resumed,true);
 assert.equal(b.last('state').seats.find(x=>x.slot===w.slot).connected,true)
});
test('expired room and token cleanup, no free-form child communication',()=>{
 const f=fixture({lobbyMs:1000,resumeMs:500});const a=f.peer();a.send(create);const w=a.last('welcome');a.send({type:'preset',value:'contact me'});assert.equal(a.last('error').code,'bad_preset');a.send({type:'preset',value:'hello'});assert.equal(a.last('preset').value,'hello');
 f.service.disconnect(a.p);f.advance(1100);assert.equal(f.service.counts().rooms,0);assert.equal(f.service.tokens.size,0);
 const b=f.peer();b.send({type:'resume',code:w.code,token:w.token});assert.equal(b.last('error').code,'resume_unavailable')
});
test('room resource quota and configurable capacity 2–4',()=>{
 const f=fixture({maxRooms:1}),a=f.peer(),b=f.peer();a.send({...create,capacity:4});b.send(create);assert.equal(b.last('error').code,'capacity');for(let i=0;i<3;i++){const p=f.peer();p.send({type:'join',code:a.last('welcome').code,character:'biki'});p.send({type:'ready',ready:true})}a.send({type:'ready',ready:true});assert.equal(a.last('state').phase,'running');assert.equal(a.p.room.race.racers.length,4)
});
test('stale/disconnect input brakes and explicit leave revokes token',()=>{
 const f=fixture(),{a,b}=readyPair(f),w=a.last('welcome'),r=a.p.room.race;for(let i=0;i<40;i++){a.send({type:'input',seq:i,steer:0,brake:false,drift:false});f.advance(50)}const speed=r.racers[0].v;
 for(let i=0;i<40;i++)f.advance(50);assert(r.racers[0].v<speed*.4);a.send({type:'leave'});const c=f.peer();c.send({type:'resume',code:w.code,token:w.token});assert.equal(c.last('error').code,'resume_unavailable');assert(b.last('state').seats[0].forfeited)
});
test('unsupported/adapters: shared room lifecycle never pretends Castle is implemented',()=>{
 const f=fixture(),a=f.peer();a.send({...create,game:'castle-keys'});assert.equal(a.last('error').code,'bad_create');assert.equal(f.service.counts().rooms,0);
 a.send({...create,game:'turbo-clash'});assert.equal(a.last('state').game,'turbo-clash')
});
