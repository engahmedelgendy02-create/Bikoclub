import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {lidDepths} from '../app/lid-depths.ts';

const modelURL='/biko/expressive-rig-v14.glb';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
const quarter=Math.PI/2;

export async function createBikoRenderer({onLost}={}) {
 let renderer;
 try {
  renderer=new T.WebGLRenderer({alpha:true,premultipliedAlpha:false,antialias:false,
    powerPreference:'low-power', preserveDrawingBuffer:false,stencil:false,depth:true});
 } catch {throw Error('webgl');}
 const canvas=renderer.domElement;
 canvas.className='stage-gl';
 renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.autoClear=false;
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.09;
 const ctxLost=e=>{e.preventDefault();onLost?.();};
 canvas.addEventListener('webglcontextlost',ctxLost);
 const scene=new T.Scene(),root=new T.Group();scene.add(root);
 const camera=new T.PerspectiveCamera(31,1,.1,30);
 scene.add(new T.HemisphereLight(0xffede2,0x9b8bab,1.76));
 for (const [color,p,x,y,z] of [[0xffebcc,1.65,-3,5,4],[0xb9ceff,.9,2,2,-4],[0xffffff,.6,2,1,3]]) {
  const l=new T.DirectionalLight(color,p);l.position.set(x,y,z);scene.add(l);
 }
 const [gltf,energy]=await Promise.all([
  new GLTFLoader().loadAsync(modelURL).catch(err=>{canvas.removeEventListener('webglcontextlost',ctxLost);renderer.dispose();throw err;}),
  fetch('/club-media/club-levels.json').then(x=>x.ok?x.json():{}).catch(()=>({}))
 ]);
 root.add(gltf.scene);root.updateMatrixWorld();
 const bones=new Map(),meshes=[],lids=[];
 gltf.scene.traverse(o=>{
   if(o.isBone)bones.set(o.name,{o,q:o.quaternion.clone(),p:o.position.clone()});
   if(o.isMesh){o.frustumCulled=false;if(o.morphTargetInfluences)meshes.push(o);}
 });
 const e=new T.Euler(0,0,0,'YXZ'),q=new T.Quaternion(),look=new T.Vector3();
 function rot(n,x=0,y=0,z=0){const b=bones.get(n);if(!b)return;b.o.quaternion.copy(b.q).multiply(q.setFromEuler(e.set(x,y,z,'YXZ')));}
 function morph(n,w){for(const m of meshes){const i=m.morphTargetDictionary[n];if(i!==undefined)m.morphTargetInfluences[i]=w;}}
 if(bones.has('Head'))for(const [side,cx] of [.278,-.278].entries()) {
  const n=20,rows=12,cy=1.376,rx=.153,ry=.151,depth=lidDepths[side],indices=[];
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array((n+1)*(rows+1)*3),3));
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const a=i*(rows+1)+j,b=a+rows+1;indices.push(a,b,a+1,a+1,b,b+1)}
  geo.setIndex(indices);
  const lid=new T.Mesh(geo,new T.MeshStandardMaterial({color:0xe6b139,roughness:.86,side:T.DoubleSide}));
  lid.position.set(0,-.86,-.036);lid.frustumCulled=false;bones.get('Head').o.add(lid);
  lids.push({lid,n,rows,cx,cy,rx,ry,depth});
 }
 let lastLid=-1,sw=0,sh=0,mode=null,yaw=0,open=0;
 function setLids(v){
  if(Math.abs(lastLid-v)<.015)return;lastLid=v;
  for(const {lid,n,rows,cx,cy,rx,ry,depth} of lids){
   lid.visible=v>.018;if(!lid.visible)continue;
   const attr=lid.geometry.getAttribute('position');
   for(let k=0;k<=n;k++){const u=-1+2*k/n,span=ry*Math.sqrt(Math.max(0,1-u*u));
    for(let j=0;j<=rows;j++){const f=j/rows*v,idx=k*(rows+1)+j,z=f*rows,z0=Math.floor(z),z1=Math.min(rows,z0+1);
     const zz=T.MathUtils.lerp(depth[k*(rows+1)+z0],depth[k*(rows+1)+z1],z-z0);attr.setXYZ(idx,cx+rx*u,cy+span*(1-2*f),zz);
    }
   }
   attr.needsUpdate=true;lid.geometry.computeVertexNormals();
  }
 }
 function pose(t,a,reduced){
  const active=a&&!a.paused&&!a.ended&&a.currentTime>=0;
  const k=active ? (a.currentSrc||a.src).split('/').pop()?.split('.')[0] : null;
  const env=k&&energy[k];
  let amp=0;
  if(env){const i=a.currentTime*40,j=Math.floor(i);amp=T.MathUtils.lerp((parseInt(env[j]||'0',16)||0)/15,(parseInt(env[j+1]||'0',16)||0)/15,i-j);}
  open += ((amp*.9)-open)*(amp>open?.72:.58);
  const range=reduced?.34:1;
  const p=active&&a.duration>0?clamp(a.currentTime/a.duration):0;
  const emphasis=active?Math.sin(p*Math.PI)*range:0,say=active?(a.currentTime%2.9):0;
  const nod=active?.047*Math.sin(say*3.8)*emphasis:0;
  const gaze=Math.sin(t*.88)*.025*range;
  rot('Body',-.014*Math.sin(t*1.82)*range,0,.016*Math.sin(t*1.23)*range);
  rot('Head',nod+.018*Math.sin(t*1.8)*range,gaze+.042*Math.sin(p*9)*emphasis,.021*Math.sin(t*1.4)*range);
  const wave=Math.sin(p*Math.PI)*.24*emphasis*(k?.includes('intro')?1:.63);
  rot('Wing_L',-.06,.09*emphasis,-.33+wave);
  rot('Wing_R',-.06,-.08*emphasis,.33-.09*emphasis);
  rot('WingTip_L',.018*Math.sin(t*2.24),0,.18*wave);
  rot('WingTip_R',-.013*Math.sin(t*2.1),0,-.05*emphasis);
  rot('Cape',.035*Math.sin(t*2.11)*range+.04*emphasis,0,.025*Math.sin(t*1.7)*range);
  rot('CapeTip',.034*Math.sin(t*2.31)*range);
  morph('BeakClose',clamp(1.12-open*1.88));morph('BeakOpen',clamp((open-.05)*1.45));
  morph('BeakRound',clamp(open*.20+.05*amp));morph('BeakWide',clamp(open*.24));
  morph('CheekSmile',.11+.19*emphasis);
  morph('LookLeft',Math.max(0,-gaze)*1.5);morph('LookRight',Math.max(0,gaze)*1.5);
  const u=(t+1.20)%4.4;setLids(u<.20?Math.sin(Math.PI*u/.20)*.96:0);
  scene.updateMatrixWorld();
 }
 function view(x,y,w,h,theta,spin,dist,center){
  renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);camera.aspect=w/h;
  camera.position.set(Math.sin(theta)*dist,1.18,Math.cos(theta)*dist);
  camera.up.set(0,1,0);camera.lookAt(look.set(0,center,0));
  if(spin)camera.rotateZ(spin);
  camera.updateProjectionMatrix();renderer.render(scene,camera);
 }
 function render({mode:next,host,time,audio,orbit=0,reduced=false,size=.91}){
  if(mode!==next||canvas.parentElement!==host){if(canvas.parentElement!==host)host.replaceChildren(canvas);mode=next;}
  yaw=next==='room'?yaw+Math.atan2(Math.sin(orbit-yaw),Math.cos(orbit-yaw))*.30:0;
  const box=host.getBoundingClientRect(), dpr=next==='portal'?Math.min(devicePixelRatio,1):Math.min(devicePixelRatio,1.12);
  const w=Math.max(2,Math.round(Math.min(840,box.width*dpr))),h=Math.max(2,Math.round(Math.min(760,box.height*dpr)));
  if(sw!==w||sh!==h){sw=w;sh=h;renderer.setSize(w,h,false);}
  renderer.setScissorTest(false);renderer.setViewport(0,0,w,h);renderer.setClearColor(0,next==='portal'?1:0);renderer.clear(true,true,true);
  pose(time,audio,reduced);
  if(next==='room'){view(0,0,w,h,yaw,0,4.55,.93);return;}
  renderer.setScissorTest(true);
  const edge=Math.min(w,h),tile=Math.max(5,Math.round(edge*.274*size)),rad=Math.round(edge*.265),midX=w/2,midY=h/2;
  const slots=[
   [midX,midY-rad,0,0],
   [midX+rad,midY,quarter,-quarter],
   [midX,midY+rad,Math.PI,Math.PI],
   [midX-rad,midY,-quarter,quarter]
  ];
  for(const [x,y,theta,spin] of slots)view(Math.round(x-tile/2),Math.round(y-tile/2),tile,tile,theta,spin,3.85,.87);
  renderer.setScissorTest(false); 
 }
 function dispose(){
  canvas.removeEventListener('webglcontextlost',ctxLost);scene.traverse(o=>{
   if(o.geometry)o.geometry.dispose();
   if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){
    for(const x of Object.values(m))if(x?.isTexture)x.dispose();m.dispose();
   }
  });renderer.dispose();renderer.forceContextLoss();canvas.remove();
 }
 return {render,dispose};
}
