import {env, pipeline, type TextGenerationPipeline} from "@huggingface/transformers";
import {makeModelCache,writeReadyMarker} from "./cpu-cache";
import type {CpuRequest, CpuResponse} from "./cpu-brain";
const model="onnx-community/LFM2-350M-ONNX";
const revision="ecc51d35a7edbc8f9ef6d23b59a5f036dcfc7ee8";
const worker=self as unknown as {postMessage:(m:CpuResponse)=>void;onmessage:((e:MessageEvent<CpuRequest>)=>void)|null};
env.allowLocalModels=false;
env.useBrowserCache=true;
if(env.backends.onnx.wasm){
 env.backends.onnx.wasm.numThreads=1;
 env.backends.onnx.wasm.proxy=false;
 // The plain CPU runtime includes the Q4 embedding operator.
 env.backends.onnx.wasm.wasmPaths={
   mjs:new URL("/biko/cpu-runtime-v10/ort-wasm-simd-threaded.mjs",self.location.href).href,
   wasm:new URL("/biko/cpu-runtime-v10/ort-wasm-simd-threaded.wasm",self.location.href).href,
 };
}
let engine:TextGenerationPipeline|undefined;
let busy=false;
worker.onmessage=async ({data})=>{
 const {id}=data;
 if(busy){worker.postMessage({id,kind:"error",message:"The local engine is busy."});return}
 busy=true;
 try{
  if(data.kind==="load"){
   if(!engine){
    const cache=await makeModelCache();env.useCustomCache=true;env.customCache=cache;
    engine=await pipeline("text-generation",model,{device:"wasm",dtype:"q4",revision,local_files_only:data.cacheOnly,progress_callback:p=>{
    if(p.status==="progress"&&p.file.endsWith(".onnx_data"))worker.postMessage({id,kind:"progress",progress:Math.min(.92,p.progress*.0092)});
    if(p.status==="done"&&p.file.endsWith(".onnx_data"))worker.postMessage({id,kind:"progress",progress:.94});
   }});
    if(cache.hasLarge())await writeReadyMarker();
   }
   worker.postMessage({id,kind:"result",text:""});return;
  }
  if(!engine)throw Error("The local engine has not loaded.");
  const result=await engine(data.messages,{max_new_tokens:28,do_sample:false,return_full_text:false,repetition_penalty:1.12});
  const item=(result as unknown as {generated_text?:string|{role:string;content:string}[]}[])[0]?.generated_text;
  const text=typeof item==="string"?item:item?.filter(t=>t.role==="assistant").at(-1)?.content;
  if(!text?.trim())throw Error("The local model returned no reply.");
  worker.postMessage({id,kind:"result",text});
 }catch(e){worker.postMessage({id,kind:"error",message:e instanceof Error?e.message:"The local engine stopped."})}
 finally{busy=false}
};
