// Optional low-resolution 3D render surface for games with a 2D world.
// Only one renderer, one rig and one texture per frame. No second model download.
import {Scene,OrthographicCamera,WebGLRenderer,HemisphereLight,DirectionalLight} from 'three';
import {loadManifest,modelEntry,loadRig} from './rig.mjs';
import {castleMotion} from './poses.mjs';
export async function createCastleAvatar({manifestURL,signal,onLost}){
 const manifest=await loadManifest(manifestURL),entry=modelEntry(manifest,'biko');if(!entry)throw Error('Biko rig missing');
 if(signal?.aborted)throw Error('Cancelled');
 const rig=await loadRig(entry,signal);
 let renderer;try{renderer=new WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true})}catch(e){rig.dispose();throw e}
 renderer.setSize(256,256,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);
 const scene=new Scene();scene.add(new HemisphereLight(0xffeee1,0x9caec9,2.0));const sun=new DirectionalLight(0xffe5bc,2.5);sun.position.set(-3,4,5);scene.add(sun);const rim=new DirectionalLight(0xc1dbff,1.15);rim.position.set(3,2,-4);scene.add(rim);scene.add(rig.root);
 const camera=new OrthographicCamera(-.77,.77,.77,-.77,.1,15);let last=-Infinity,view='auto',dead=false;
 const lost=e=>{e.preventDefault();onLost?.()};renderer.domElement.addEventListener('webglcontextlost',lost);
 return {canvas:renderer.domElement,stats:rig.stats,setView(v){view=['auto','front','side','rear'].includes(v)?v:'auto';last=-Infinity},draw(s,pose,t){
  if(dead)return null;
  if(t-last<1/30)return renderer.domElement;last=t;
  const motion=castleMotion(s,pose),dir=Math.max(-1,Math.min(1,(s.target-s.x)*2));
  const angle=view==='front'?0:view==='side'?Math.PI/2:view==='rear'?Math.PI:motion==='lookBack'?Math.PI*.58:Math.PI-dir*.65;
  camera.position.set(Math.sin(angle)*3,.9,Math.cos(angle)*3);camera.lookAt(0,.55,0);rig.update(motion,t,dir);renderer.render(scene,camera);return renderer.domElement;
 },dispose(){if(dead)return;dead=true;renderer.domElement.removeEventListener('webglcontextlost',lost);rig.dispose();renderer.dispose();renderer.forceContextLoss()}};
}
