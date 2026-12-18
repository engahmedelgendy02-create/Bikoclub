// Browser-private, durable model file cache. Completed files are committed atomically
// by OPFS; interrupted streams are never treated as complete.
const CACHE_DIR="biko-model-v10";
const READY_FILE="model-ready";
const CACHE_BUCKET="transformers-cache";
async function directory(create:boolean){
 if(!navigator.storage?.getDirectory)return null;
 try{return await (await navigator.storage.getDirectory()).getDirectoryHandle(CACHE_DIR,{create})}catch{return null}
}
async function diskName(key:string){
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(key));
 return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,"0")).join("");
}
export async function hasSavedModel(){
 try{const dir=await directory(false);if(dir){const f=await (await dir.getFileHandle(READY_FILE)).getFile();if(f.size>0)return true}}catch{}
 try{const cache=await caches.open(CACHE_BUCKET);return (await cache.keys()).some(k=>k.url.includes("LFM2-350M-ONNX")&&k.url.includes(".onnx_data"))}catch{return false}
}
export async function writeReadyMarker(){
 const dir=await directory(true);if(!dir)return;
 try{const f=await (await dir.getFileHandle(READY_FILE,{create:true})).createWritable();await f.write("ready");await f.close()}catch{}
}
export async function makeModelCache(){
 const dir=await directory(true);
 const native=await caches.open(CACHE_BUCKET).catch(()=>null);
 let savedLarge=false;
 return {
  hasLarge:()=>savedLarge,
  async match(key:string){
   if(dir){try{const file=await (await dir.getFileHandle(await diskName(key))).getFile();if(file.size>0){if(key.includes(".onnx_data"))savedLarge=true;return new Response(file,{headers:{"content-length":String(file.size)}})}}catch{}}
   try{const hit=await native?.match(key);if(hit&&key.includes(".onnx_data"))savedLarge=true;return hit}catch{return undefined}
  },
  async put(key:string,response:Response){
   if(dir&&response.body){
    try{
     const handle=await dir.getFileHandle(await diskName(key),{create:true});
     const output=await handle.createWritable();
     await response.body.pipeTo(output);
     if(key.includes(".onnx_data"))savedLarge=true;
     return;
    }catch(e){console.warn("BIKO cache write unavailable",e);return}
   }
   try{await native?.put(key,response);if(native&&key.includes(".onnx_data"))savedLarge=true}catch(e){console.warn("BIKO browser cache write unavailable",e)}
  }
 };
}
