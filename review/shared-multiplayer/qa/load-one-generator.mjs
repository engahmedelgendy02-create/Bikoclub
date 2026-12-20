// Loopback benchmark. Real TCP/WebSocket clients, no simulated connection
// counts. Server and load-generator use separate Node processes on the same host.
import WebSocket from 'ws';
import {monitorEventLoopDelay,performance} from 'node:perf_hooks';
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const roomCount=Number(process.env.ROOMS||500),duration=Number(process.env.DURATION_MS||15000);
if(!Number.isInteger(roomCount)||roomCount<1||roomCount>1000||!Number.isFinite(duration)||duration<3000||duration>120000)throw Error('invalid load settings');
const peers=[],samples=[],intervals=[],errors=[];let attemptedInputs=0,recvStates=0,peakPending=0;
const delay=monitorEventLoopDelay({resolution:20});
const child=fork(fileURLToPath(new URL('./gateway-worker.mjs',import.meta.url)),[JSON.stringify({maxRooms:Math.max(1000,roomCount+20),maxPlayers:Math.max(4000,roomCount*2+20),maxSockets:roomCount*2+10,handshakesPerMinute:roomCount*2+20})],{stdio:['ignore','inherit','inherit','ipc']});
const g=await new Promise((ok,fail)=>{child.once('error',fail);child.once('exit',code=>fail(Error('worker exited '+code)));child.on('message',m=>{if(m.type==='ready')ok(m)})});
let request=0;function metrics(){return new Promise((ok,fail)=>{const id=++request;const timer=setTimeout(()=>{child.off('message',handler);fail(Error('worker metrics timeout'))},5000);function handler(m){if(m.type==='metrics'&&m.request===id){clearTimeout(timer);child.off('message',handler);ok(m.value)}}child.on('message',handler);child.send({type:'metrics',request:id})})}
let sending=false,timer=null;
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
function open(){
 return new Promise((ok,fail)=>{
  const ws=new WebSocket(g.wsUrl);let welcome,state,waiters=[],lastReceived=0;
  const p={ws,slot:null,seq:0,pending:new Map(),send:m=>ws.send(JSON.stringify(m)),wait(fn){
   if(welcome&&fn(welcome))return Promise.resolve(welcome);if(state&&fn(state))return Promise.resolve(state);
   return new Promise((resolve,reject)=>{const w={fn,resolve,t:setTimeout(()=>reject(Error('load handshake timeout')),12000)};waiters.push(w)})
  }};
  ws.once('open',()=>{peers.push(p);ok(p)});ws.once('error',fail);ws.on('error',e=>errors.push(e.message));ws.on('close',()=>{if(sending)errors.push('unexpected disconnect')});
  ws.on('message',raw=>{
   const m=JSON.parse(raw);if(m.type==='error')errors.push(m.code);
   if(m.type==='welcome'){welcome=m;p.slot=m.slot}
   if(m.type==='state')state=m;
   if(sending&&(m.type==='frame'||(m.type==='state'&&m.phase==='running'))){
    recvStates++;const now=performance.now();if(lastReceived)intervals.push(now-lastReceived);lastReceived=now;
    const ack=(m.type==='frame'?m.r.find(s=>s[0]===p.slot)?.[7]:m.seats.find(s=>s.slot===p.slot)?.ack)??-1;let last=null;
    for(const [seq,at] of p.pending){if(seq<=ack){last=at;p.pending.delete(seq)}else break}
    if(last!==null)samples.push(now-last);
   }
   for(const w of waiters.filter(w=>w.fn(m))){clearTimeout(w.t);w.resolve(m);waiters.splice(waiters.indexOf(w),1)}
  });
 });
}
async function room(i){
 const a=await open();a.send({type:'create',course:['coast','desert','snow','valley'][i%4],profile:'master',capacity:2,character:'biko'});
 const aw=await a.wait(m=>m.type==='welcome');const b=await open();
 b.send({type:'join',code:aw.code,character:'bika'});await b.wait(m=>m.type==='welcome');
 a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});
 await Promise.all([a.wait(m=>m.type==='state'&&m.phase==='running'),b.wait(m=>m.type==='state'&&m.phase==='running')]);
}
const pct=(xs,p)=>{if(!xs.length)return null;const sorted=xs.slice().sort((a,b)=>a-b);return +sorted[Math.min(sorted.length-1,Math.floor(sorted.length*p))].toFixed(2)};
try{
 const setup=performance.now();
 for(let i=0;i<roomCount;i+=25){await Promise.all(Array.from({length:Math.min(25,roomCount-i)},(_,j)=>room(i+j)));if(i%100===0)console.log('Connected',Math.min(i+25,roomCount)*2,'WebSockets')}
 const setupMs=performance.now()-setup,baseline=await metrics(),cpu=process.cpuUsage(),rssBefore=process.memoryUsage().rss,t0=performance.now();
 delay.enable();sending=true;
 timer=setInterval(()=>{
  const now=performance.now();
  for(let i=0;i<peers.length;i++){const p=peers[i];if(p.ws.readyState!==WebSocket.OPEN)continue;
   const seq=p.seq++;if(seq%4===0)p.pending.set(seq,now);
   while(p.pending.size>60)p.pending.delete(p.pending.keys().next().value);
   peakPending=Math.max(peakPending,p.pending.size);
   p.send({type:'input',seq,steer:Math.sin(seq*.08+i)*.45,brake:false,drift:seq%60>45});attemptedInputs++;
  }
 },50);
 await sleep(duration);clearInterval(timer);timer=null;await sleep(200);sending=false;delay.disable();
 const elapsed=performance.now()-t0,usage=process.cpuUsage(cpu),end=await metrics();
 const result={rooms:roomCount,connectedPeers:peers.filter(p=>p.ws.readyState===WebSocket.OPEN).length,activeRooms:end.running,setupMs:+setupMs.toFixed(1),elapsedMs:+elapsed.toFixed(1),inputs:attemptedInputs,states:recvStates,sampledInputAckRtt:{count:samples.length,p50Ms:pct(samples,.5),p95Ms:pct(samples,.95),p99Ms:pct(samples,.99)},snapshotInterval:{p50Ms:pct(intervals,.5),p95Ms:pct(intervals,.95)},serverTicks:end.ticks-baseline.ticks,expectedTicks:Math.floor(elapsed/50),loadGeneratorEventLoopP95Ms:+(delay.percentile(95)/1e6).toFixed(2),loadGeneratorRssMiB:{before:+(rssBefore/1048576).toFixed(1),after:+(process.memoryUsage().rss/1048576).toFixed(1)},loadGeneratorCpuSeconds:+((usage.user+usage.system)/1e6).toFixed(2),serverProcess:{cpuSeconds:+(end.cpuSeconds-baseline.cpuSeconds).toFixed(2),rssMiB:+end.rssMiB.toFixed(1),eventLoopP95Ms:+end.eventLoopP95Ms.toFixed(2),skippedTicks:end.skippedTicks-baseline.skippedTicks,maxTickIntervalMs:+end.maxTickLagMs.toFixed(2)},serverRejected:end.rejected-baseline.rejected,dropped:end.dropped-baseline.dropped,errors:errors.slice(0,10),errorsCount:errors.length,peakPending};
 console.log(JSON.stringify(result,null,2));
 if(result.connectedPeers!==roomCount*2||result.activeRooms!==roomCount||!samples.length||result.errorsCount||result.dropped||result.serverRejected)process.exitCode=1;
}catch(e){console.error(e);process.exitCode=1}
finally{if(timer)clearInterval(timer);sending=false;for(const p of peers)p.ws.terminate();await new Promise(ok=>{child.once('exit',ok);child.send({type:'stop'});setTimeout(()=>child.kill(),3000).unref()})}
