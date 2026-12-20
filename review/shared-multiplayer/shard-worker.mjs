import {monitorEventLoopDelay} from 'node:perf_hooks';
import {startGateway} from './server.mjs';
let gateway=null;const delay=monitorEventLoopDelay({resolution:20}),started=process.cpuUsage();
process.on('message',async m=>{
 try{
  if(m.type==='init'&&!gateway){gateway=await startGateway(m.options);delay.enable();process.send({type:'ready',request:m.request,url:gateway.url})}
  else if(m.type==='metrics'&&gateway){const usage=process.cpuUsage(started);process.send({type:'metrics',request:m.request,value:{...gateway.metrics(),eventLoopP95Ms:delay.percentile(95)/1e6,rssMiB:process.memoryUsage().rss/1048576,cpuSeconds:(usage.user+usage.system)/1e6}})}
  else if(m.type==='stop'){delay.disable();await gateway?.stop();process.exit(0)}
 }catch(e){if(process.connected)process.send({type:'failure',request:m.request,message:String(e.message)})}
});
process.on('disconnect',async()=>{await gateway?.stop();process.exit(0)});
