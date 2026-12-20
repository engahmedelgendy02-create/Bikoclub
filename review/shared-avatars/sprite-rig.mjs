// One low-resolution WebGL context and bounded shared character assets.
// NPCs render to small cached 2D canvases, never a second WebGL context.
import {Scene,OrthographicCamera,WebGLRenderer,HemisphereLight,DirectionalLight} from 'three';
import {loadManifest,modelEntry,loadRig} from './rig.mjs';
import {castleMotion} from './poses.mjs';
export async function createCastleAvatar({manifestURL,signal,onLost}){
 const manifest=await loadManifest(manifestURL),entry=modelEntry(manifest,'biko');if(!entry)throw Error('Biko rig missing');
 if(signal?.aborted)throw Error('Cancelled');
 const rig=await loadRig(entry,signal),rigs=new Map([['biko',rig]]),cache=new Map();
 let renderer;try{renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true})}catch(e){rig.dispose();throw e}
 renderer.setSize(256,256,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);
 const scene=new Scene();scene.add(new HemisphereLight(0xffeee1,0x9caec9,2.0));const sun=new DirectionalLight(0xffe5bc,2.5);sun.position.set(-3,4,5);scene.add(sun);const rim=new DirectionalLight(0xc1dbff,1.15);rim.position.set(3,2,-4);scene.add(rim);
 const camera=new OrthographicCamera(-.77,.77,.77,-.77,.1,15);let view='auto',dead=false,angleState=Math.PI,priorTime=null;
 const lost=e=>{e.preventDefault();onLost?.()};renderer.domElement.addEventListener('webglcontextlost',lost);
 // Private package has candidate NPCs, public branch can still run with only Biko.
 (async()=>{let budget=entry.maxBytes;for(const id of ['biso','koko','biki']){
  if(dead||signal?.aborted)return;const e=modelEntry(manifest,id);if(!e||budget+e.maxBytes>9_000_000)continue;
  try{const r=await loadRig(e,signal);if(dead||signal?.aborted){r.dispose();return}rigs.set(id,r);budget+=e.maxBytes}catch{}
 }})();
 function drawOne(id,motion,t,dir,angle){
  const r=rigs.get(id);if(dead||!r)return null;
  let c=cache.get(id);if(!c){const canvas=document.createElement('canvas');canvas.width=canvas.height=256;c={canvas,ctx:canvas.getContext('2d'),last:-Infinity,angle:NaN,motion:''};cache.set(id,c)}
  if(t-c.last<1/24&&c.motion===motion&&Math.abs(angle-c.angle)<.12)return c.canvas;
  c.last=t;c.angle=angle;c.motion=motion;
  scene.add(r.root);camera.position.set(Math.sin(angle)*3,.9,Math.cos(angle)*3);camera.lookAt(0,.55,0);r.update(motion,t,dir);renderer.render(scene,camera);scene.remove(r.root);
  c.ctx.clearRect(0,0,256,256);c.ctx.drawImage(renderer.domElement,0,0);return c.canvas;
 }
 return {canvas:renderer.domElement,stats:rig.stats,get loaded(){return [...rigs.keys()]},setView(v){view=['auto','front','side','rear'].includes(v)?v:'auto';for(const c of cache.values())c.last=-Infinity},draw(s,pose,t){
  const motion=castleMotion(s,pose),dir=Math.max(-1,Math.min(1,(s.target-s.x)*2));
  const target=view==='front'?0:view==='side'?Math.PI/2:view==='rear'?Math.PI:motion==='lookBack'?Math.PI*.58:motion==='throw'||motion==='reach'?Math.PI-dir*.5-(dir>=0?.5:-.5):Math.PI-dir*.95;
  const dt=priorTime===null||t<priorTime?1/24:Math.min(.1,t-priorTime);priorTime=t;
  let delta=Math.atan2(Math.sin(target-angleState),Math.cos(target-angleState));angleState+=delta*Math.min(1,dt*12);
  return drawOne('biko',motion,t,dir,angleState);
 },drawOther(id,motion,t,angle=0,dir=0){return drawOne(id,motion,t,dir,angle)},dispose(){if(dead)return;dead=true;renderer.domElement.removeEventListener('webglcontextlost',lost);for(const r of rigs.values())r.dispose();rigs.clear();cache.clear();renderer.dispose();renderer.forceContextLoss()}};
}
