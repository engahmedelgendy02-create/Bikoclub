import {monitorEventLoopDelay} from 'node:perf_hooks';
import {startGateway} from '../server.mjs';
const options=JSON.parse(process.argv[2]||'{}');
const g=await startGateway(options);const delay=monitorEventLoopDelay({resolution:20});delay.enable();
const started=process.cpuUsage();
process.send({type:'ready',url:g.url,wsUrl:g.wsUrl});
process.on('message',async m=>{
 if(m.type==='metrics'){const usage=process.cpuUsage(started);process.send({type:'metrics',request:m.request,value:{...g.metrics(),eventLoopP95Ms:delay.percentile(95)/1e6,rssMiB:process.memoryUsage().rss/1048576,cpuSeconds:(usage.user+usage.system)/1e6}})}
 if(m.type==='stop'){delay.disable();await g.stop();process.exit(0)}
});
process.on('disconnect',async()=>{await g.stop();process.exit(0)});
