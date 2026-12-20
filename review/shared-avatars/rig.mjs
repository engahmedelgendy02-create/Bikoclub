import {Box3,Group,Vector3,Euler,Quaternion,AnimationMixer,PropertyBinding} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {motionPose,createMotionClock} from './poses.mjs';
export const MAX_MODEL_BYTES=8_000_000;
export async function loadManifest(url){
 const embedded=globalThis.__BIKO_REVIEW_EMBEDDED__;
 let m;if(embedded?.manifest)m=embedded.manifest;else{const r=await fetch(url,{cache:'no-cache'});if(!r.ok)throw Error('Avatar manifest unavailable');m=await r.json();}if(m.version!==1||!m.characters||typeof m.characters!=='object')throw Error('Bad manifest');
 return {url:embedded?.manifest?new URL('https://biko-private.invalid/review/shared-avatars/manifest.json'):new URL(url,location.href),characters:m.characters};
}
export function modelEntry(m,id){
 const p=m?.characters?.[id];if(!p||!['review','approved'].includes(p.status)||typeof p.model!=='string'||!p.boneMap)return null;
 const url=new URL(p.model,m.url);if(url.origin!==m.url.origin||!url.pathname.endsWith('.glb')||!url.pathname.includes('/public/biko/'))return null;
 return {...p,url,maxBytes:Math.min(MAX_MODEL_BYTES,p.maxBytes||MAX_MODEL_BYTES)};
}
export function disposeModel(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}});for(const g of geometries)g.dispose();for(const m of materials)m.dispose();for(const t of textures)t.dispose();
}
export async function loadRig(entry,signal){
 let response;const local=globalThis.__BIKO_REVIEW_EMBEDDED__?.models?.[entry.url.pathname];
 if(local){const bytes=Uint8Array.from(atob(local),c=>c.charCodeAt(0));response=new Response(bytes)}else{response=await fetch(entry.url,{signal});if(!response.ok)throw Error('Missing model')}
 const len=Number(response.headers.get('content-length'));if(len>entry.maxBytes)throw Error('Model exceeds device budget');
 const reader=response.body?.getReader();let buffer;
 if(reader){let total=0,pieces=[];try{for(;;){const {done,value}=await reader.read();if(done)break;total+=value.byteLength;if(total>entry.maxBytes)throw Error('Model exceeds device budget');pieces.push(value)}}finally{await reader.cancel().catch(()=>{});reader.releaseLock()}const bytes=new Uint8Array(total);let offset=0;for(const p of pieces){bytes.set(p,offset);offset+=p.length}buffer=bytes.buffer}
 else{buffer=await response.arrayBuffer();if(buffer.byteLength>entry.maxBytes)throw Error('Model exceeds device budget')}
 if(signal?.aborted)throw Error('Cancelled');
 const gltf=await new GLTFLoader().parseAsync(buffer,new URL('.',entry.url).href);
 if(signal?.aborted){disposeModel(gltf.scene);throw Error('Cancelled')}
 const root=new Group(),pivot=new Group();root.add(pivot);pivot.add(gltf.scene);gltf.scene.updateMatrixWorld(true);
 const bounds=new Box3().setFromObject(gltf.scene),size=bounds.getSize(new Vector3()),center=bounds.getCenter(new Vector3());
 if(!Number.isFinite(size.y)||size.y<.01){disposeModel(root);throw Error('Invalid model bounds')}
 gltf.scene.position.sub(new Vector3(center.x,bounds.min.y,center.z));pivot.scale.setScalar(1/size.y);pivot.rotation.y=entry.forward||0;
 const bones={},meshes=[],byName=new Map();gltf.scene.traverse(o=>{if(o.isBone)byName.set(o.name,o);if(o.isMesh){o.frustumCulled=false;if(o.morphTargetDictionary)meshes.push(o)}});
 for(const [name,real] of Object.entries(entry.boneMap)){const o=byName.get(real)||byName.get(PropertyBinding.sanitizeNodeName(real));if(o)bones[name]={o,base:o.quaternion.clone(),current:new Quaternion(0,0,0,1)}}
 if((!entry.nativeOnly&&(!bones.Head||!bones.Body))||(entry.nativeOnly&&!gltf.animations.some(a=>a.name===entry.nativeFallback))){disposeModel(root);throw Error('Missing required skeleton or native animation')}
 if(Object.keys(entry.boneMap).length!==Object.keys(bones).length){disposeModel(root);throw Error('Manifest bone mapping does not exist in GLB')}
 const e=new Euler(0,0,0,'YXZ'),q=new Quaternion(),mixer=gltf.animations.length?new AnimationMixer(gltf.scene):null;let yaw=0,lastClip=null;const morphValues={},clock=createMotionClock(),rootOffset=new Vector3(),goalOffset=new Vector3();
 function update(name,t,steer=0,opts={}){
  const state=clock.update(name,t,opts),dt=state.dt;
  const blend=1-Math.exp(-dt*15),pose=motionPose(state.name,state.elapsed,steer,{...opts,blinkTime:t}),clipName=entry.clips?.[state.name]||(entry.nativeOnly?entry.nativeFallback:null),clip=clipName&&gltf.animations.find(x=>x.name===clipName);
  if(clip&&mixer){
   if(lastClip!==clip||opts.restart){
    const next=mixer.clipAction(clip).reset().play();
    if(lastClip&&lastClip!==clip)next.crossFadeFrom(mixer.clipAction(lastClip),.18,true);
    lastClip=clip;
   }
   mixer.update(dt);
  }else{
   if(lastClip&&mixer){
    // Capture the final animated transforms before stopping the native action;
    // resume procedural deltas from that pose instead of snapping to rest.
    for(const b of Object.values(bones))b.current.copy(b.base).invert().multiply(b.o.quaternion);
    for(const m of meshes)for(const [key,index] of Object.entries(m.morphTargetDictionary))morphValues[key]=m.morphTargetInfluences[index];
    mixer.stopAllAction();lastClip=null;
   }
   for(const [k,b] of Object.entries(bones)){const scale=Number.isFinite(entry.motionScale)?Math.max(0,Math.min(1,entry.motionScale)):1;const d=(pose.bones[k]||[0,0,0]).map(v=>v*scale);q.setFromEuler(e.set(...d,'YXZ'));b.current.slerp(q,blend);b.o.quaternion.copy(b.base).multiply(b.current)}
   for(const [key,v] of Object.entries(pose.face)){morphValues[key]=(morphValues[key]??0)+(v-(morphValues[key]??0))*blend;for(const m of meshes){const index=m.morphTargetDictionary[key];if(index!==undefined)m.morphTargetInfluences[index]=morphValues[key]}}
  }
  rootOffset.lerp(goalOffset.fromArray(pose.offset),blend);root.position.copy(rootOffset);
  yaw+=(pose.yaw-yaw)*blend;pivot.rotation.y=(entry.forward||0)+yaw;
  return state;
 }
 return {root,update,model:gltf.scene,stats:{bones:Object.keys(bones),morphs:[...new Set(meshes.flatMap(m=>Object.keys(m.morphTargetDictionary)))],clips:gltf.animations.map(x=>x.name),nativeOnly:!!entry.nativeOnly,privateReview:!!entry.privateReview},dispose(){mixer?.stopAllAction();disposeModel(root);root.removeFromParent()}};
}

