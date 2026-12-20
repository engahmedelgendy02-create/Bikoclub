// Real local WebSocket benchmark; separate server and multiple independent
// client generator processes. No external service, credentials or actual users.
import {fork} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const rooms=Number(process.env.ROOMS||500),duration=Number(process.env.DURATION_MS||15000),workers=Math.min(rooms,Number(process.env.CLIENT_WORKERS||4)),shardCount=Number(process.env.ROOM_SHARDS||1),direct=process.env.DIRECT_SHARDS==='1';
if(!Number.isInteger(rooms)||rooms<1||rooms>1000||!Number.isInteger(workers)||workers<1||workers>10||!Number.isInteger(shardCount)||shardCount<1||shardCount>16||duration<3000||duration>120000)throw Error('invalid load settings');
const children=[];
function spawn(file,opts){const p=fork(fileURLToPath(new URL(file,import.meta.url)),[JSON.stringify(opts)],{stdio:['ignore','inherit','inherit','ipc']});children.push(p);return p}
function receive(p,type,timeout=30000){return new Promise((ok,fail)=>{const timer=setTimeout(()=>finish(Error(type+' timeout')),timeout);const exit=code=>finish(Error('worker exited '+code));function message(m){if(m.type==='failure')finish(Error(m.message));else if(m.type===type)finish(null,m)}function finish(err,m){clearTimeout(timer);p.off('message',message);p.off('exit',exit);err?fail(err):ok(m)}p.on('message',message);p.once('exit',exit)})}
function sum(items,key){return items.reduce((a,x)=>a+x[key],0)}
function distribution(items,key){const all=new Uint32Array(2001);for(const item of items)item[key].forEach((v,i)=>all[i]+=v);const count=[...all].reduce((a,x)=>a+x,0);const percentile=p=>{let n=0;for(let i=0;i<all.length;i++){n+=all[i];if(n>=Math.ceil(count*p))return count?i:null}return null};return {count,p50Ms:percentile(.5),p95Ms:percentile(.95),p99Ms:percentile(.99),lastBucketCappedMs:2000}}
const gateway=spawn('./gateway-worker.mjs',{shardCount,direct,maxRooms:Math.max(1000,rooms+20),maxPlayers:Math.max(4000,rooms*2+20),maxSockets:rooms*2+10,handshakesPerMinute:rooms*2+20});
let runId=0;async function metrics(){const waiting=receive(gateway,'metrics');gateway.send({type:'metrics',request:++runId});return (await waiting).value}
try{
 const start=Date.now(),g=await receive(gateway,'ready'),clientWorkers=[];let offset=0;
 for(let i=0;i<workers;i++){const count=Math.floor(rooms/workers)+(i<rooms%workers?1:0);clientWorkers.push(spawn('./load-client-worker.mjs',{url:g.wsUrl,wsBase:g.wsBase,shards:g.shards,endpoints:g.endpoints,origin:g.endpoints?g.url:undefined,roomCount:count,worker:i,offset}));offset+=count}
 const prepared=await Promise.all(clientWorkers.map(p=>receive(p,'ready')));console.log('Connected',sum(prepared,'peers'),'WebSocket clients in',rooms,'rooms across',workers,'generator processes /',shardCount,'room worker(s)');
 const setupMs=Date.now()-start,before=await metrics(),startAt=Date.now()+300;
 const results=clientWorkers.map(p=>receive(p,'result',duration+20000));for(const p of clientWorkers)p.send({type:'run',startAt,duration});
 const values=(await Promise.all(results)).map(m=>m.value),end=await metrics(),elapsed=Date.now()-startAt,maxElapsed=Math.max(...values.map(v=>v.elapsedMs));
 const result={rooms,connectedPeers:sum(values,'peers'),activeRooms:end.running,workers,shardCount,direct,setupMs,elapsedMs:elapsed,inputs:sum(values,'inputs'),expectedInputs:rooms*2*Math.floor(duration/50),inputsPerPeerPerSecond:+(sum(values,'inputs')/(rooms*2*duration/1000)).toFixed(2),states:sum(values,'states'),compactFrames:sum(values,'frames'),receivedBytes:sum(values,'receivedBytes'),sampledInputAckRtt:distribution(values,'ackBins'),snapshotInterval:distribution(values,'intervalBins'),serverTicks:end.ticks-before.ticks,expectedTicks:Math.floor((elapsed+300)/50)*shardCount,perShard:end.shards?.map(s=>({shard:s.shard,rooms:s.running,ticks:s.ticks-(before.shards.find(b=>b.shard===s.shard)?.ticks||0),rssMiB:+(s.rssMiB||0).toFixed(1),eventLoopP95Ms:+(s.eventLoopP95Ms||0).toFixed(2),offline:!!s.offline})),edge:end.edge?{...end.edge,cpuSeconds:+(end.edge.cpuSeconds-before.edge.cpuSeconds).toFixed(2)}:undefined,server:{frames:end.framesSent-before.framesSent,frameBytes:end.frameBytes-before.frameBytes,states:end.statesSent-before.statesSent,stateBytes:end.stateBytes-before.stateBytes,cpuSeconds:+(end.cpuSeconds-before.cpuSeconds).toFixed(2),rssMiB:+end.rssMiB.toFixed(1),eventLoopP95Ms:+end.eventLoopP95Ms.toFixed(2),skippedTicks:end.skippedTicks-before.skippedTicks,maxTickIntervalMs:+end.maxTickLagMs.toFixed(2),rejected:end.rejected-before.rejected,dropped:end.dropped-before.dropped},generators:{cpuSeconds:+sum(values,'cpuSeconds').toFixed(2),rssMiB:+sum(values,'rssMiB').toFixed(1),maxEventLoopP95Ms:+Math.max(...values.map(v=>v.eventLoopP95Ms)).toFixed(2),maxElapsedMs:+maxElapsed.toFixed(2)},errorsCount:sum(values,'errorsCount'),errors:values.flatMap(v=>v.errors),peakPending:Math.max(...values.map(v=>v.peakPending))};
 console.log(JSON.stringify(result,null,2));
 if(result.connectedPeers!==rooms*2||result.activeRooms!==rooms||!result.sampledInputAckRtt.count||result.errorsCount||result.server.dropped||result.server.rejected||result.edge?.rejected)process.exitCode=1;
}catch(e){console.error(e);process.exitCode=1}
finally{
 await Promise.all(children.map(p=>new Promise(ok=>{if(p.exitCode!==null||!p.connected){ok();return}p.once('exit',ok);p.send({type:'stop'});setTimeout(()=>p.kill(),5000).unref()})))
}
