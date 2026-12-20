import test from 'node:test';
import assert from 'node:assert/strict';
import WebSocket from 'ws';
import {startGateway} from '../server.mjs';
import {connect} from './ws-client.mjs';
test('real WebSocket traffic: private two-player race, acknowledgement, reconnect',async()=>{
 const g=await startGateway();try{
  const a=await connect(g.wsUrl),b=await connect(g.wsUrl);
  a.send({type:'create',course:'desert',profile:'explorer',capacity:2,character:'biko'});const aw=await a.wait(m=>m.type==='welcome');
  b.send({type:'join',code:aw.code,character:'bika'});const bw=await b.wait(m=>m.type==='welcome');assert.notEqual(aw.token,bw.token);
  a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});await b.wait(m=>m.type==='state'&&m.phase==='running');
  a.send({type:'input',seq:0,steer:.3,brake:false,drift:false});b.send({type:'input',seq:0,steer:0,brake:true,drift:false});
  const snap=await a.wait(m=>m.type==='state'&&m.race?.tick>1&&m.seats[0].ack===0);assert(snap.race.racers.find(p=>p.slot===aw.slot).z>0);assert(a.rawMessages.some(m=>m.type==='frame'));
  await a.close();await b.wait(m=>m.type==='state'&&m.seats.some(s=>s.slot===aw.slot&&!s.connected));
  const c=await connect(g.wsUrl);c.send({type:'resume',code:aw.code,token:aw.token});const cw=await c.wait(m=>m.type==='welcome');assert.equal(cw.nextSeq,1);assert.equal(cw.slot,aw.slot);
  await c.close();await b.close();
  // Cross-origin browser site must not open local review gateway.
  await assert.rejects(connect(g.wsUrl,{origin:'https://other.example'}));
 }finally{await g.stop()}
});
test('review page, config and assets are served locally; no room enumeration',async()=>{
 const g=await startGateway();try{
  const page=await fetch(g.url);assert.equal(page.status,200);assert.match(await page.text(),/BIKO/);
  const config=await fetch(g.url+'/config').then(r=>r.json());assert.equal(config.courses.length,4);assert.equal(config.characters.length,5);
  assert.equal((await fetch(g.url+'/client.mjs')).status,200);assert.equal((await fetch(g.url+'/protocol.mjs')).status,200);
  const art=await fetch(g.url+'/art/biko.webp');assert.equal(art.status,200);assert.equal(art.headers.get('content-type'),'image/webp');
  assert.equal((await fetch(g.url+'/rooms')).status,404);
 }finally{await g.stop()}
});
