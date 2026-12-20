import WebSocket from 'ws';
import {applyFrame} from '../protocol.mjs';
export function connect(url,options){
 return new Promise((resolve,reject)=>{
  const ws=new WebSocket(url,options),messages=[],rawMessages=[],waiters=[];let state=null;
  ws.on('message',raw=>{
   const wire=JSON.parse(raw);rawMessages.push(wire);let m=wire;
   if(wire.type==='state'||wire.type==='frame'){const next=applyFrame(state,wire);if(!next)return;state=next;m=next}
   messages.push(m);for(const w of [...waiters])if(w.p(m)){waiters.splice(waiters.indexOf(w),1);clearTimeout(w.timer);w.ok(m)}
  });ws.once('error',reject);ws.on('error',()=>{});
  ws.once('open',()=>resolve({ws,messages,rawMessages,send:m=>ws.send(JSON.stringify(m)),wait:p=>{const found=messages.findLast(p);if(found)return Promise.resolve(found);return new Promise((ok,fail)=>{const w={p,ok,timer:setTimeout(()=>{waiters.splice(waiters.indexOf(w),1);fail(Error('message timeout'))},5000)};waiters.push(w)})},close:()=>new Promise(ok=>{if(ws.readyState===WebSocket.CLOSED){ok();return}ws.once('close',ok);ws.close()})}));
 });
}
