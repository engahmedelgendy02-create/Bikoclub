import {build} from "esbuild";
await build({
 entryPoints:["app/biko-cpu.worker.ts"],
 bundle:true,
 platform:"browser",
 format:"esm",
 minify:true,
 legalComments:"inline",
 define:{"process.env.NODE_ENV":JSON.stringify("production")},
 outfile:"public/biko/cpu-worker-v11.mjs",
});

import {copyFile,mkdir} from "node:fs/promises";
const dir="public/biko/cpu-runtime-v10";
await mkdir(dir,{recursive:true});
for(const file of ["ort-wasm-simd-threaded.mjs","ort-wasm-simd-threaded.wasm"]){
 await copyFile("node_modules/onnxruntime-web/dist/"+file,dir+"/"+file);
}

await build({entryPoints:["app/mobile-safe.ts"],bundle:true,platform:"browser",format:"iife",minify:true,legalComments:"none",outfile:"public/biko/mobile-safe-v12.js"});
