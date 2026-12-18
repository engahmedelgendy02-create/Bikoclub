export type CpuMessage={role:"system"|"user"|"assistant";content:string};
export type CpuRequest={kind:"load";id:number;cacheOnly:boolean}|{kind:"generate";id:number;messages:CpuMessage[]};
export type CpuResponse={id:number;kind:"result";text:string}|{id:number;kind:"error";message:string}|{id:number;kind:"progress";progress:number};
type Pending={resolve:(s:string)=>void;reject:(e:Error)=>void;progress?:(v:number)=>void;timeout:ReturnType<typeof setTimeout>};
export type CpuBrain={
 backend:"cpu";
 alive:()=>boolean;
 complete:(messages:CpuMessage[])=>Promise<string>;
 unload:()=>Promise<void>;
 interruptGenerate:()=>void;
};
export async function makeCpuBrain(progress:(n:number)=>void, signal?:AbortSignal,cacheOnly=false):Promise<CpuBrain>{
 if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
 if(typeof Worker==="undefined"||typeof WebAssembly==="undefined")throw Error("This browser cannot run the local CPU engine.");
 const w=new Worker("/biko/cpu-worker-v11.mjs",{type:"module",name:"biko-cpu"});
 const items=new Map<number,Pending>();let seq=0,closed=false;
 const close=(message:string)=>{
  if(closed)return;closed=true;signal?.removeEventListener("abort",abort);w.terminate();
  for(const p of items.values()){clearTimeout(p.timeout);p.reject(Error(message))}
  items.clear();
 };
 const abort=()=>close("Local setup cancelled.");
 signal?.addEventListener("abort",abort,{once:true});
 w.onerror=()=>close("The browser stopped the local CPU engine.");
 w.onmessageerror=()=>close("The browser could not read the local CPU result.");
 w.onmessage=({data}:MessageEvent<CpuResponse>)=>{
  const p=items.get(data.id);if(!p)return;
  if(data.kind==="progress"){p.progress?.(data.progress);return}
  items.delete(data.id);clearTimeout(p.timeout);
  if(data.kind==="result")p.resolve(data.text);
  else p.reject(Error(data.message));
 };
 function request(kind:"load"|"generate",messages:CpuMessage[]=[],onProgress?:(n:number)=>void){
  return new Promise<string>((resolve,reject)=>{
   if(closed){reject(Error("The local engine is off. Activate Biko again."));return}
   const id=++seq, message:CpuRequest=kind==="load"?{id,kind,cacheOnly}:{id,kind,messages};
   const timeout=setTimeout(()=>close(kind==="load"?"Local model setup timed out.":"Local reply timed out."),kind==="load"?600000:90000);
   items.set(id,{resolve,reject,progress:onProgress,timeout});
   try{w.postMessage(message)}catch{close("The browser could not start the local CPU engine.")}
  });
 }
 try{await request("load",[],progress);signal?.removeEventListener("abort",abort);progress(1)}
 catch(e){close("Local setup failed.");throw e}
 return {backend:"cpu",alive:()=>!closed,complete:messages=>request("generate",messages),unload:async()=>close("The local engine was stopped."),interruptGenerate:()=>{/* Ignore a late reply via the session token; keep the loaded model alive. */}};
}
