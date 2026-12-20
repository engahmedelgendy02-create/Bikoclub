import WebSocket from 'ws';
import {monitorEventLoopDelay,performance} from 'node:perf_hooks';
const {url,wsBase,shards=[],endpoints,origin,roomCount,worker,offset=0}=JSON.parse(process.argv[2]);
const peers=[],errors=[],ackBins=new Uint32Array(2001),intervalBins=new Uint32Array(2001);
let inputs=0,states=0,frames=0,receivedBytes=0,peakPending=0,sending=false,timer=null;
const delay=monitorEventLoopDelay({resolution:20});
const sleep=ms=>new Promise(ok=>setTimeout(ok,ms));
const bin=(b,x)=>b[Math.min(b.length-1,Math.max(0,Math.round(x)))]++;
function open(target=url){
 return new Promise((ok,fail)=>{
  const ws=new WebSocket(target,origin?{origin}:{});let welcome,state,waiters=[],lastReceived=0;
  const p={ws,slot:null,seq:0,pending:new Map(),send:m=>ws.send(JSON.stringify(m)),wait(fn){if(welcome&&fn(welcome))return Promise.resolve(welcome);if(state&&fn(state))return Promise.resolve(state);return new Promise((resolve,reject)=>{const w={fn,resolve,t:setTimeout(()=>reject(Error('handshake timeout')),15000)};waiters.push(w)})}};
  ws.once('open',()=>{peers.push(p);ok(p)});ws.once('error',fail);ws.on('error',e=>errors.push(e.message));ws.on('close',()=>{if(sending)errors.push('unexpected disconnect')});
  ws.on('message',raw=>{
   const m=JSON.parse(raw);if(m.type==='error')errors.push(m.code);
   if(m.type==='welcome'){welcome=m;p.slot=m.slot}
   if(m.type==='state')state=m;
   if(sending&&(m.type==='frame'||(m.type==='state'&&m.phase==='running'))){states++;if(m.type==='frame')frames++;receivedBytes+=raw.length;const now=performance.now();if(lastReceived)bin(intervalBins,now-lastReceived);lastReceived=now;const ack=(m.type==='frame'?m.r.find(s=>s[0]===p.slot)?.[7]:m.seats.find(s=>s.slot===p.slot)?.ack)??-1;let last=null;for(const [seq,at] of p.pending){if(seq<=ack){last=at;p.pending.delete(seq)}else break}if(last!==null)bin(ackBins,now-last)}
   for(const w of waiters.filter(w=>w.fn(m))){clearTimeout(w.t);w.resolve(m);waiters.splice(waiters.indexOf(w),1)}
  })
 })
}
async function room(i){
 const route=prefix=>endpoints?.[prefix]??wsBase+'/ws/'+prefix;
 const target=shards.length?route(shards[(offset+i)%shards.length]):url;
 const a=await open(target);a.send({type:'create',course:['coast','desert','snow','valley'][(i+worker)%4],profile:'master',capacity:2,character:'biko'});const aw=await a.wait(m=>m.type==='welcome');
 const b=await open(shards.length?route(aw.code.slice(0,2)):url);b.send({type:'join',code:aw.code,character:'bika'});await b.wait(m=>m.type==='welcome');a.send({type:'ready',ready:true});b.send({type:'ready',ready:true});
 await Promise.all([a.wait(m=>m.type==='state'&&m.phase==='running'),b.wait(m=>m.type==='state'&&m.phase==='running')])
}
try{
 for(let i=0;i<roomCount;i+=15)await Promise.all(Array.from({length:Math.min(15,roomCount-i)},(_,j)=>room(i+j)));
 process.send({type:'ready',peers:peers.length});
}catch(e){process.send({type:'failure',message:String(e)});process.exit(1)}
process.on('message',async m=>{
 if(m.type==='run'){
  await sleep(Math.max(0,m.startAt-Date.now()));delay.enable();sending=true;const t0=performance.now(),cpu=process.cpuUsage();
  timer=setInterval(()=>{const now=performance.now();for(let i=0;i<peers.length;i++){const p=peers[i];if(p.ws.readyState!==WebSocket.OPEN)continue;const seq=p.seq++;if(seq%4===0)p.pending.set(seq,now);while(p.pending.size>60)p.pending.delete(p.pending.keys().next().value);peakPending=Math.max(peakPending,p.pending.size);p.send({type:'input',seq,steer:Math.sin(seq*.08+i)*.45,brake:false,drift:seq%60>45});inputs++}},50);
  await sleep(m.duration);clearInterval(timer);await sleep(200);sending=false;delay.disable();
  const u=process.cpuUsage(cpu);process.send({type:'result',value:{peers:peers.filter(p=>p.ws.readyState===WebSocket.OPEN).length,inputs,states,frames,receivedBytes,ackBins:[...ackBins],intervalBins:[...intervalBins],errorsCount:errors.length,errors:errors.slice(0,5),peakPending,elapsedMs:performance.now()-t0,cpuSeconds:(u.user+u.system)/1e6,rssMiB:process.memoryUsage().rss/1048576,eventLoopP95Ms:delay.percentile(95)/1e6}})
 }
 if(m.type==='stop'){sending=false;if(timer)clearInterval(timer);for(const p of peers)p.ws.terminate();process.exit(0)}
});
process.on('disconnect',()=>process.exit(0));
