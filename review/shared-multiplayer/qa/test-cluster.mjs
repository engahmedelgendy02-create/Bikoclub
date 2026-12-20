import test from 'node:test';
import assert from 'node:assert/strict';
import {startCluster} from '../cluster.mjs';
import {connect} from './ws-client.mjs';
const create={type:'create',course:'coast',profile:'master',character:'biko',capacity:2};
const url=(g,p)=>g.endpoints?.[p]??g.wsBase+'/ws/'+p;
async function pair(g,p){
 const a=await connect(url(g,p),{origin:g.url});a.send(create);const aw=await a.wait(m=>m.type==='welcome');assert(aw.code.startsWith(p));assert.equal(aw.code.length,12);
 const b=await connect(url(g,aw.code.slice(0,2)),{origin:g.url});b.send({type:'join',code:aw.code,character:'bika'});await b.wait(m=>m.type==='welcome');
 a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});await b.wait(m=>m.type==='state'&&m.phase==='running');return {a,b,aw}
}
test('two shards via one actual edge; invite routing, resume, private worker, failure isolation',async()=>{
 const g=await startCluster({shardCount:2,maxRooms:20,maxPlayers:40,maxSockets:40});try{
  const config=await fetch(g.url+'/config').then(r=>r.json());assert.deepEqual(config.shards,['00','01']);assert.equal((await fetch(g.url+'/protocol.mjs')).status,200);
  const [x,y]=await Promise.all([pair(g,'00'),pair(g,'01')]);assert.notEqual(x.aw.code,y.aw.code);
  const outsider=await connect(url(g,'01'));outsider.send({type:'join',code:x.aw.code,character:'biki'});assert.equal((await outsider.wait(m=>m.type==='error')).code,'room_unavailable');await outsider.close();
  await assert.rejects(connect(g.internalUrl('00')));await assert.rejects(connect(url(g,'FF')));await assert.rejects(connect(url(g,'01'),{origin:'https://untrusted.example'}));
  y.a.send({type:'input',seq:0,steer:0,brake:false,drift:false});await y.a.wait(m=>m.type==='state'&&m.seats[0].ack===0);
  await y.a.close();await y.b.wait(m=>m.type==='state'&&!m.seats.find(s=>s.slot===y.aw.slot).connected);const resumed=await connect(url(g,y.aw.code.slice(0,2)));resumed.send({type:'resume',code:y.aw.code,token:y.aw.token});assert.equal((await resumed.wait(m=>m.type==='welcome')).nextSeq,1);
  const metrics=await g.metrics();assert.equal(metrics.running,2);assert.equal(metrics.liveShards,2);
  // Stop only one worker. Its in-memory room expires; the other worker keeps
  // serving its existing seats and accepts increasing input sequence normally.
  await g.stopShard('00');resumed.send({type:'input',seq:1,steer:.5,brake:false,drift:false});const after=await resumed.wait(m=>m.type==='state'&&m.seats[0].ack===1);assert(after.race.tick>0);assert.equal((await g.metrics()).liveShards,1);assert.equal((await g.metrics()).running,1);
  await resumed.close();await y.b.close();
 }finally{await g.stop()}
});

test('optional local direct-worker routing removes relay, with origin guard and HTTP disabled',async()=>{
 const g=await startCluster({shardCount:2,maxRooms:20,maxPlayers:40,maxSockets:40,direct:true});try{
  const config=await fetch(g.url+'/config').then(r=>r.json());assert.deepEqual(config.endpoints,g.endpoints);assert.deepEqual(config.shards,['00','01']);
  await assert.rejects(connect(url(g,'00')));await assert.rejects(connect(url(g,'00'),{origin:'https://untrusted.example'}));await assert.rejects(connect(g.wsBase+'/ws/00',{origin:g.url}));assert.equal((await fetch(url(g,'00').replace('ws:','http:').replace('/ws','/config'))).status,404);
  const [a,b]=await Promise.all([pair(g,'00'),pair(g,'01')]);assert.equal((await g.metrics()).sockets,4);assert.equal((await g.metrics()).running,2);await a.a.close();await a.b.close();await b.a.close();await b.b.close();
 }finally{await g.stop()}
});
