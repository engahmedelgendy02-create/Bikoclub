// Bundle with Three.js/esbuild as test-runtime.mjs. This inspects actual skinned
// vertex bounds and transform/morph values; texture decoding is stubbed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Box3,Vector3} from 'three';
import {loadManifest,modelEntry,loadRig} from './rig.mjs';
import {MOTIONS,CATALOG} from './poses.mjs';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
globalThis.location={href:'http://localhost/'};
const [manifestPath,glbPath]=process.argv.slice(2);assert(manifestPath&&glbPath);
globalThis.fetch=async input=>{const u=new URL(typeof input==='string'?input:input.url??input.href);return new Response(fs.readFileSync(u.pathname.endsWith('manifest.json')?manifestPath:glbPath))};
const m=await loadManifest('http://localhost/review/shared-avatars/manifest.json'),r=await loadRig(modelEntry(m,'biko'));
r.root.updateMatrixWorld(true);const rest=new Box3().setFromObject(r.root,true).getSize(new Vector3()),sz=new Vector3(),bbox=new Box3();
assert(rest.toArray().every(x=>Number.isFinite(x)&&x>0));
let time=0,samples=0,max=0;
for(const id of MOTIONS){
 const meta=CATALOG[id];r.update(id,time,0,{restart:true,autoLand:false});
 for(let i=1;i<=Math.ceil(meta.duration*30);i++){
  time+=1/30;r.update(id,time,id.endsWith('Left')?-1:id.endsWith('Right')?1:0,{autoLand:false});
  if(i%Math.max(1,Math.floor(meta.duration*10))!==0)continue;
  r.root.updateMatrixWorld(true);bbox.setFromObject(r.root,true).getSize(sz);
  assert(sz.toArray().every(x=>Number.isFinite(x)&&x>.01&&x<2.5),id+' invalid skinned bounds: '+sz.toArray());
  max=Math.max(max,sz.x,sz.y,sz.z);
  r.model.traverse(o=>{if(o.isBone)assert(o.quaternion.toArray().every(Number.isFinite));if(o.isMesh&&o.morphTargetInfluences)assert(o.morphTargetInfluences.every(x=>Number.isFinite(x)&&x>=0&&x<=1))});
  samples++;
 }
}
console.log('PASS: '+MOTIONS.length+' profiles on actual original GLB; '+samples+' sampled skinned bounds and finite bone/morph states. Maximum normalized dimension '+max.toFixed(3)+'. Not a visual clipping test.');
r.dispose();
