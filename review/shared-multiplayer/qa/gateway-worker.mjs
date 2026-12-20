import {monitorEventLoopDelay} from 'node:perf_hooks';
import {startGateway} from '../server.mjs';
import {startCluster} from '../cluster.mjs';
const options=JSON.parse(process.argv[2]||'{}');
const clustered=options.shardCount>1;const g=await (clustered?startCluster(options):startGateway(options));const delay=monitorEventLoopDelay({resolution:20});delay.enable();
const started=process.cpuUsage();
process.send({type:'ready',url:g.url,wsUrl:g.wsUrl,wsBase:g.wsBase,shards:g.shards||[],endpoints:g.endpoints});
process.on('message',async m=>{
 if(m.type==='metrics'){const usage=process.cpuUsage(started);process.send({type:'metrics',request:m.request,value:clustered?await g.metrics():{...await g.metrics(),eventLoopP95Ms:delay.percentile(95)/1e6,rssMiB:process.memoryUsage().rss/1048576,cpuSeconds:(usage.user+usage.system)/1e6}})}
 if(m.type==='stop'){delay.disable();await g.stop();process.exit(0)}
});
process.on('disconnect',async()=>{await g.stop();process.exit(0)});
