// Single local edge with independent room-worker processes. Room prefixes
// select a stable worker; TCP/WebSocket payloads tunnel unchanged after the
// upgrade (no double JSON decode/encode). No remote bind, TLS or account auth.
import {createServer} from 'node:http';
import {connect} from 'node:net';
import {fork} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {monitorEventLoopDelay,performance} from 'node:perf_hooks';
import {createReviewHandler} from './server.mjs';
const HOST='127.0.0.1';
export async function startCluster({port=0,shardCount=4,maxRooms=2000,maxPlayers=8000,maxSockets=9000,handshakesPerMinute=5000,direct=false}={}){
 if(!Number.isInteger(shardCount)||shardCount<1||shardCount>16)throw Error('invalid shard count');
 const shards=[],endpoints={},workers=new Map(),tunnels=new Set(),ipBudget=new Map();let request=0,closing=false,peakSockets=0,edgeRejected=0;const delay=monitorEventLoopDelay({resolution:20}),cpuStart=process.cpuUsage();delay.enable();
 function call(w,type,options,timeout=5000){
  return new Promise((ok,fail)=>{
   if(!w.child.connected){fail(Error('room worker offline'));return}
   const id=++request,timer=setTimeout(()=>finish(Error('room worker timeout')),timeout);
   function finish(err,m){clearTimeout(timer);w.child.off('message',onMessage);w.child.off('exit',onExit);err?fail(err):ok(m)}
   function onExit(){finish(Error('room worker exited'))}
   function onMessage(m){if(m.request!==id)return;if(m.type==='failure')finish(Error(m.message));else finish(null,m)}
   w.child.on('message',onMessage);w.child.once('exit',onExit);w.child.send({type,options,request:id})
  })
 }
 async function metrics(){
  const values=await Promise.all([...workers.values()].map(async w=>{try{return {shard:w.prefix,...(await call(w,'metrics')).value}}catch{return {shard:w.prefix,offline:true}}}));
  const active=values.filter(v=>!v.offline),sum=k=>active.reduce((a,v)=>a+(v[k]??0),0),max=k=>Math.max(0,...active.map(v=>v[k]??0)),usage=process.cpuUsage(cpuStart);
  return {shards:values,liveShards:active.length,sockets:direct?sum('sockets'):tunnels.size,peakSockets:direct?sum('peakSockets'):peakSockets,rooms:sum('rooms'),players:sum('players'),running:sum('running'),created:sum('created'),joined:sum('joined'),resumed:sum('resumed'),rejected:sum('rejected'),dropped:sum('dropped'),sent:sum('sent'),bytesSent:sum('bytesSent'),framesSent:sum('framesSent'),frameBytes:sum('frameBytes'),statesSent:sum('statesSent'),stateBytes:sum('stateBytes'),ticks:sum('ticks'),skippedTicks:sum('skippedTicks'),maxTickLagMs:max('maxTickLagMs'),rssMiB:sum('rssMiB'),cpuSeconds:sum('cpuSeconds'),eventLoopP95Ms:max('eventLoopP95Ms'),edge:{rejected:edgeRejected,rssMiB:process.memoryUsage().rss/1048576,cpuSeconds:(usage.user+usage.system)/1e6,eventLoopP95Ms:delay.percentile(95)/1e6}}
 }
 const server=createServer(createReviewHandler({shards,endpoints:direct?endpoints:null,metrics}));
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,HOST,ok)});
 const origin='http://'+HOST+':'+server.address().port,wsBase=origin.replace('http:','ws:');
 function denied(socket){edgeRejected++;socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n')}
 server.on('upgrade',(req,socket,head)=>{
  const match=/^\/ws\/([A-F0-9]{2})$/.exec(req.url),w=match&&workers.get(match[1]),ip=req.socket.remoteAddress,now=Date.now();
  const key=req.headers['sec-websocket-key'],ver=req.headers['sec-websocket-version'],originHeader=req.headers.origin;
  const budget=ipBudget.get(ip)||{start:now,count:0};if(now-budget.start>60000){budget.start=now;budget.count=0}budget.count++;ipBudget.set(ip,budget);
  if(direct||closing||!w?.port||!w.child.connected||ip!==HOST||req.headers.host!==HOST+':'+server.address().port||(originHeader&&originHeader!==origin)||tunnels.size>=maxSockets||budget.count>handshakesPerMinute||w.count>=w.maxSockets||ver!=='13'||typeof key!=='string'||!/^[A-Za-z0-9+/]{22}==$/.test(key)||String(req.headers.upgrade).toLowerCase()!=='websocket'){denied(socket);return}
  // Raw upgrade proxy; only the allowlisted HTTP headers are forwarded.
  // Internal credential is created by this edge and never returned to clients.
  socket.pause();socket.setNoDelay(true);
  const upstream=connect({host:HOST,port:w.port});upstream.setNoDelay(true);
  const tunnel={socket,upstream,w};tunnels.add(tunnel);w.count++;peakSockets=Math.max(peakSockets,tunnels.size);
  let closed=false;const close=()=>{if(closed)return;closed=true;tunnels.delete(tunnel);w.count--;socket.destroy();upstream.destroy()};
  const timer=setTimeout(close,5000);
  socket.on('error',close);socket.on('close',close);upstream.on('error',close);upstream.on('close',close);
  upstream.once('connect',()=>{
   clearTimeout(timer);if(closed)return;
   const headers=['GET /ws HTTP/1.1','Host: '+HOST+':'+w.port,'Connection: Upgrade','Upgrade: websocket','Sec-WebSocket-Key: '+key,'Sec-WebSocket-Version: 13','X-Biko-Internal: '+w.secret];
   if(originHeader)headers.push('Origin: '+originHeader);
   upstream.write(headers.join('\r\n')+'\r\n\r\n');if(head.length)upstream.write(head);
   socket.pipe(upstream);upstream.pipe(socket);socket.resume();
  });
  socket.once('close',()=>clearTimeout(timer));
 });
 const sweep=setInterval(()=>{const now=Date.now();for(const [ip,b] of ipBudget)if(now-b.start>60000)ipBudget.delete(ip)},30000);
 async function stop(){
  if(closing)return;closing=true;delay.disable();clearInterval(sweep);for(const t of tunnels){t.socket.destroy();t.upstream.destroy()}
  await Promise.all([...workers.values()].map(w=>new Promise(ok=>{if(w.child.exitCode!==null||w.child.signalCode!==null){ok();return}w.child.once('exit',ok);if(w.child.connected)w.child.send({type:'stop'});setTimeout(()=>w.child.kill(),3000).unref()})));
  await new Promise(ok=>server.close(ok))
 }
 try{
  await Promise.all(Array.from({length:shardCount},async(_,i)=>{
   const prefix=i.toString(16).padStart(2,'0').toUpperCase(),secret=randomBytes(32).toString('hex'),maxPerShard=Math.ceil(maxSockets/shardCount);
   const child=fork(fileURLToPath(new URL('./shard-worker.mjs',import.meta.url)),[],{stdio:['ignore','inherit','inherit','ipc']});
   const w={prefix,secret,child,count:0,port:null,maxSockets:maxPerShard};workers.set(prefix,w);
   child.on('exit',()=>{w.port=null;delete endpoints[prefix];const position=shards.indexOf(prefix);if(position>=0)shards.splice(position,1);for(const t of tunnels)if(t.w===w){t.socket.destroy();t.upstream.destroy()}});
   const r=await call(w,'init',{port:0,maxRooms:Math.ceil(maxRooms/shardCount),maxPlayers:Math.ceil(maxPlayers/shardCount),maxSockets:maxPerShard,handshakesPerMinute,shardPrefix:prefix,allowedOrigin:origin,internalKey:direct?null:secret,serveReview:false,requireOrigin:direct},10000);
   w.port=Number(new URL(r.url).port);if(direct)endpoints[prefix]=r.url.replace('http:','ws:')+'/ws';shards.push(prefix);
  }));shards.sort();
 }catch(e){await stop();throw e}
 return {url:origin,wsBase,shards,endpoints:direct?endpoints:null,metrics,stop,
  // Test-only handles; not exposed on HTTP and never expose the internal key.
  internalUrl(prefix){const w=workers.get(prefix);return w?.port?'ws://'+HOST+':'+w.port+'/ws':null},
  async stopShard(prefix){const w=workers.get(prefix);if(!w||w.child.exitCode!==null)return;await new Promise(ok=>{w.child.once('exit',ok);w.child.send({type:'stop'})})}
 };
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const gateway=await startCluster({port:Number(process.env.PORT||8787),shardCount:Number(process.env.ROOM_SHARDS||4),direct:process.env.DIRECT_SHARDS==='1'});
 console.log('Local BIKO sharded multiplayer review:',gateway.url,'shards:',gateway.shards.join(','));
 const shutdown=async()=>{await gateway.stop();process.exit(0)};process.on('SIGINT',shutdown);process.on('SIGTERM',shutdown);
}
