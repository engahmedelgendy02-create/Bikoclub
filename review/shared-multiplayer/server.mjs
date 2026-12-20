// Local-only review gateway. Dedicated production TLS, identity authorization,
// edge throttling and persistence are NOT production features.
import {createServer} from 'node:http';
import {performance} from 'node:perf_hooks';
import {readFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {resolve,dirname,basename} from 'node:path';
import {WebSocketServer,WebSocket} from 'ws';
import {Rooms,VERSION} from './rooms.mjs';
import {COURSES,CHARACTERS} from './race-adapter.mjs';
const here=dirname(fileURLToPath(import.meta.url));
const SAFE_HOST='127.0.0.1';
export function createReviewHandler({shards=[],endpoints=null,metrics=async()=>({}),serve=true}={}){
 const route=new Map([['/','index.html'],['/client.mjs','client.mjs'],['/protocol.mjs','protocol.mjs']]);
 return async(req,res)=>{
  if(!serve||req.method!=='GET'){res.writeHead(serve?405:404).end();return}
  let path;try{path=new URL(req.url,'http://127.0.0.1').pathname}catch{res.writeHead(400).end();return}
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  if(path==='/config'){res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify({version:VERSION,courses:COURSES,characters:CHARACTERS,shards,...(endpoints?{endpoints}: {})}));return}
  if(path==='/health'){try{res.writeHead(200,{'Content-Type':'application/json'}).end(JSON.stringify(await metrics()))}catch{res.end('{}')}return}
  let file=route.get(path);
  if(/^\/art\/(biko|bika|biki|biso|koko)\.webp$/.test(path))file='../turbo-clash/assets/'+basename(path);
  if(!file){res.writeHead(404).end();return}
  try{const body=await readFile(resolve(here,file));res.writeHead(200,{'Content-Type':file.endsWith('.mjs')?'text/javascript; charset=utf-8':file.endsWith('.webp')?'image/webp':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://127.0.0.1:*; img-src 'self'; frame-ancestors 'none'; base-uri 'none'"}).end(body)}catch{res.writeHead(404).end()}
 };
}
export async function startGateway({port=0,maxRooms=2000,maxPlayers=8000,maxSockets=9000,handshakesPerMinute=1500,shardPrefix='',allowedOrigin=null,internalKey=null,serveReview=true,requireOrigin=false}={}){
 const rooms=new Rooms({maxRooms,maxPlayers,shardPrefix});const clients=new Set();let sent=0,dropped=0,peakSockets=0,closing=false,skippedTicks=0,maxTickLagMs=0,bytesSent=0,frameBytes=0,framesSent=0,stateBytes=0,statesSent=0;const ipBudget=new Map(),encoded=new WeakMap();
 const metrics=()=>({...rooms.counts(),sockets:clients.size,peakSockets,sent,dropped,skippedTicks,maxTickLagMs,bytesSent,frameBytes,framesSent,stateBytes,statesSent});
 const server=createServer(createReviewHandler({metrics,serve:serveReview&&!internalKey}));
 const wss=new WebSocketServer({noServer:true,maxPayload:1024,perMessageDeflate:false});
 server.on('upgrade',(req,socket,head)=>{
  const now=Date.now(),ip=req.socket.remoteAddress,origin=req.headers.origin;
  const expected=allowedOrigin??'http://'+SAFE_HOST+':'+server.address().port;
  const budget=ipBudget.get(ip)||{start:now,count:0};if(now-budget.start>60000){budget.start=now;budget.count=0}budget.count++;ipBudget.set(ip,budget);
  if(closing||req.url!=='/ws'||ip!==SAFE_HOST||(internalKey&&req.headers['x-biko-internal']!==internalKey)||((requireOrigin||origin)&&origin!==expected)||clients.size>=maxSockets||budget.count>handshakesPerMinute){socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');return}
  wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws));
 });
 wss.on('connection',ws=>{
  const record={ws,alive:true,unjoined:Date.now(),invalid:0,peer:null};clients.add(record);peakSockets=Math.max(peakSockets,clients.size);
  const peer=rooms.newPeer(message=>{
   if(ws.readyState!==WebSocket.OPEN)return;
   if(ws.bufferedAmount>65536){dropped++;if(ws.bufferedAmount>262144)ws.close(1013,'slow connection');return}
   let entry=encoded.get(message);if(entry===undefined){const payload=JSON.stringify(message);entry={payload,bytes:Buffer.byteLength(payload)};encoded.set(message,entry)}ws.send(entry.payload);sent++;bytesSent+=entry.bytes;if(message.type==='frame'){frameBytes+=entry.bytes;framesSent++}else if(message.type==='state'){stateBytes+=entry.bytes;statesSent++}
  },(code,reason)=>ws.close(code,reason));record.peer=peer;
  ws.on('message',(raw,binary)=>{
   if(binary){ws.close(1003,'text only');return}
   let data;try{data=JSON.parse(raw.toString('utf8'))}catch{if(++record.invalid>2)ws.close(1007,'invalid json');return}
   rooms.handle(peer,data);
  });
  ws.on('pong',()=>{record.alive=true});
  ws.on('error',()=>{});
  ws.on('close',()=>{rooms.disconnect(peer);clients.delete(record)});
 });
 // Fixed time step with bounded catch-up: never silently run a slower world
 // or flood clients with stale intermediate snapshots after an event-loop stall.
 let previous=performance.now(),accumulator=0,lastPublish=previous;
 const clock=setInterval(()=>{
  const now=performance.now(),gap=now-previous;previous=now;maxTickLagMs=Math.max(maxTickLagMs,gap);accumulator+=gap;
  if(accumulator>200){skippedTicks+=Math.floor((accumulator-150)/50);accumulator=150+(accumulator%50)}
  let steps=0;while(accumulator>=50&&steps<4){rooms.tick(.05,false);accumulator-=50;steps++}
  if(now-lastPublish>=100){rooms.publish();lastPublish=now-(now-lastPublish)%100}
 },25);
 const heartbeat=setInterval(()=>{
  const now=Date.now();for(const r of clients){if(!r.alive||(!r.peer.room&&now-r.unjoined>15000)){r.ws.terminate();continue}r.alive=false;r.ws.ping()}
  for(const [ip,b] of ipBudget)if(now-b.start>60000)ipBudget.delete(ip);
 },5000);
 await new Promise((ok,fail)=>{server.once('error',fail);server.listen(port,SAFE_HOST,ok)});
 const address=server.address(),url='http://'+SAFE_HOST+':'+address.port;
 return {url,wsUrl:url.replace('http:','ws:')+'/ws',rooms,metrics,async stop(){
  closing=true;clearInterval(clock);clearInterval(heartbeat);for(const r of clients)r.ws.terminate();
  await new Promise(ok=>wss.close(ok));await new Promise(ok=>server.close(ok));
 }};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const gateway=await startGateway({port:Number(process.env.PORT||8787)});
 console.log('Local BIKO multiplayer review:',gateway.url);
 process.on('SIGINT',async()=>{await gateway.stop();process.exit(0)});
}
