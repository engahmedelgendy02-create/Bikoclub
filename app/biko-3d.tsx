"use client";
import React,{useEffect,useRef,useState} from "react";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import type {Mood} from "./companion-data";
import BikoFallback from "./biko-fallback";
import {lidDepths} from "./lid-depths";
type Props={face?:string;mood?:Mood;talk?:boolean;large?:boolean;energy?:number|null;onTap?:()=>void;onRender?:(status:"loading"|"webgl"|"fallback")=>void};
let rigPromise:Promise<T.Group>|null=null;
const load=()=>rigPromise??=(new GLTFLoader().loadAsync("/biko/expressive-rig-v14.glb").then(g=>g.scene).catch(e=>{rigPromise=null;throw e}));
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n));
const ease=(v:number)=>v*v*(3-2*v);
const fade=(v:number,a:number,b:number)=>ease(clamp((v-a)/(b-a)));
export default function Biko3D({face="front",mood="happy",talk=false,large=false,energy=null,onTap,onRender}:Props){
 const host=useRef<HTMLDivElement>(null),state=useRef({mood,talk,energy,onTap}),[failed,setFailed]=useState(false),[loaded,setLoaded]=useState(false);state.current={mood,talk,energy,onTap};
 useEffect(()=>{onRender?.(failed?"fallback":loaded?"webgl":"loading")},[failed,loaded,onRender]);
 useEffect(()=>{
  if(!host.current)return;let render:T.WebGLRenderer;try{render=new T.WebGLRenderer({alpha:true,antialias:!window.matchMedia("(pointer: coarse)").matches,powerPreference:"default",premultipliedAlpha:false})}catch{setFailed(true);return}
  const el=host.current,scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,50),pivot=new T.Group();scene.add(pivot);
  const angle=face==="right"?Math.PI/2:face==="left"?-Math.PI/2:face==="back"?Math.PI:0;
  camera.position.set(Math.sin(angle)*4.7,1.18,Math.cos(angle)*4.7);camera.lookAt(0,1.03,0);
  scene.add(new T.HemisphereLight(0xfff8ef,0xaaa0a3,1.7));
  const key=new T.DirectionalLight(0xfff1d5,1.7);key.position.set(-3,5,4);scene.add(key);
  const fill=new T.DirectionalLight(0xe8e8ff,.8);fill.position.set(3,1,3);scene.add(fill);
  const edge=new T.DirectionalLight(0xffe8bf,.8);edge.position.set(0,3,-4);scene.add(edge);
  render.setClearColor(0,0);render.setPixelRatio(Math.min(devicePixelRatio,window.matchMedia("(pointer: coarse)").matches?1.0:large?1.35:1.0));render.outputColorSpace=T.SRGBColorSpace;render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.08;el.appendChild(render.domElement);
  const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);render.setSize(w,h);camera.aspect=w/h;camera.fov=camera.aspect<.78?39:32;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  let disposed=false,frame=0,lastFrame=0,contextLost=false,drag=false,lastX=0,startX=0,startY=0,captured=false,desired=0,gazeX=0,gazeY=0,previous:Mood="happy",from=performance.now(),yaw=0,turnBase=0,flight=0,sit=0,sleep=0,blinkAt=performance.now()+2500,blinkStart=0;
  const bones:Record<string,T.Bone>={},rests:Record<string,T.Vector3>={},binds:Record<string,T.Quaternion>={},morphs:T.Mesh[]=[],rigGeometries:T.BufferGeometry[]=[],lids:T.Mesh[]=[];
  let renderedRig=false;
  load().then(source=>{if(disposed)return;const model=clone(source);pivot.add(model);model.traverse(o=>{if((o as T.Bone).isBone){bones[o.name]=o as T.Bone;rests[o.name]=o.position.clone();binds[o.name]=o.quaternion.clone()}if((o as T.Mesh).isMesh){const m=o as T.Mesh;if(m.morphTargetInfluences)morphs.push(m);m.frustumCulled=false}});model.updateMatrixWorld(true);
   const surface=morphs[0];if(surface&&bones.Head){const n=20,rows=12;
    for(const [side,cx] of [.278,-.278].entries()){const cy=1.376,rx=.153,ry=.151;const verts=new Float32Array((n+1)*(rows+1)*3),indices:number[]=[],depth=lidDepths[side];
     for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const a=i*(rows+1)+j,b=a+rows+1;indices.push(a,b,a+1,a+1,b,b+1)}
     const g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(verts,3));g.setIndex(indices);const lid=new T.Mesh(g,new T.MeshStandardMaterial({color:0xe5ad2d,roughness:.82,side:T.DoubleSide}));const creaseVerts:number[]=[];for(let k=2;k<=n-2;k++){const u=-1+2*k/n,span=ry*Math.sqrt(Math.max(0,1-u*u));for(const offset of [-.003,.003])creaseVerts.push(cx+rx*u,cy-.10*span+offset,depth[k*(rows+1)+6]+.012)}const creaseGeom=new T.BufferGeometry();creaseGeom.setAttribute("position",new T.Float32BufferAttribute(creaseVerts,3));const creaseIndices=[];for(let k=0;k<(n-4);k++){let i=k*2;creaseIndices.push(i,i+1,i+2,i+1,i+3,i+2)}creaseGeom.setIndex(creaseIndices);const crease=new T.Mesh(creaseGeom,new T.MeshBasicMaterial({color:0x78431b,side:T.DoubleSide}));crease.visible=false;lid.add(crease);rigGeometries.push(creaseGeom);lid.userData={cx,cy,rx,ry,n,rows,depth,crease};lid.position.set(0,-.86,-.036);bones.Head.add(lid);lid.frustumCulled=false;lid.visible=false;lids.push(lid);rigGeometries.push(g);
    }
   }renderedRig=true}).catch(()=>{if(!disposed)setFailed(true)});
  const down=(e:PointerEvent)=>{if(!large)return;drag=true;captured=e.pointerType==="mouse";lastX=startX=e.clientX;startY=e.clientY;if(captured)render.domElement.setPointerCapture(e.pointerId)},move=(e:PointerEvent)=>{const rect=el.getBoundingClientRect();gazeX=clamp((e.clientX-rect.left)/rect.width*2-1,-1,1);gazeY=clamp((e.clientY-rect.top)/rect.height*2-1,-1,1);if(drag){if(!captured){const dx=Math.abs(e.clientX-startX),dy=Math.abs(e.clientY-startY);if(dy>8&&dy>dx){drag=false;return}if(dx<8||dx<dy)return;captured=true;render.domElement.setPointerCapture(e.pointerId)}desired+=(e.clientX-lastX)*.014;lastX=e.clientX}},up=(e:PointerEvent)=>{if(drag&&Math.hypot(e.clientX-startX,e.clientY-startY)<8)state.current.onTap?.();drag=false;captured=false};
  render.domElement.addEventListener("pointerdown",down);render.domElement.addEventListener("pointermove",move);render.domElement.addEventListener("pointerup",up);render.domElement.addEventListener("pointercancel",up);
  const rot=(n:string,x=0,y=0,z=0,s=.12)=>{const b=bones[n];if(!b)return;const q=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,"YXZ"));q.premultiply(binds[n]);b.quaternion.slerp(q,s)};
  const pos=(n:string,x:number,y:number,z:number)=>{const b=bones[n],r=rests[n];if(b&&r)b.position.lerp(new T.Vector3(r.x+x,r.y+y,r.z+z),.1)};
  const morph=(name:string,value:number)=>{for(const m of morphs){const idx=m.morphTargetDictionary?.[name];if(idx!==undefined&&m.morphTargetInfluences)m.morphTargetInfluences[idx]+=(value-m.morphTargetInfluences[idx])*.37}};
  const tick=(now:number)=>{if(disposed||contextLost)return;frame=requestAnimationFrame(tick);if(document.hidden||now-lastFrame<32)return;lastFrame=now;const {mood:m,talk,energy}=state.current,t=now/1000;
   if(m!==previous){if(previous==="turn")turnBase+=Math.PI*2;previous=m;from=now}const q=(now-from)/1000;
   let l=-.34,r=.34,ly=0,ry=0,lx=0,rx=0,lh=0,rh=0,tipL=0,tipR=0,hx=.022*Math.sin(t*1.5),hy=.04*Math.sin(t*.8),hz=.026*Math.sin(t*1.05),bodyX=0,bodyZ=.018*Math.sin(t*1.1),cape=.025*Math.sin(t*2.1),wingRate=0,flightTarget=0,sitTarget=0,sleepTarget=0,hop=0,step=0;
   if(talk){const phrase=.5+.5*Math.sin(t*1.2);l=-.27+.15*phrase;r=.28-.09*Math.sin(t*.95);ly=.10*Math.sin(t*.9);ry=-.06*Math.sin(t*1.05);hx+=.025*Math.sin(t*1.4);hz+=.015*Math.sin(t*.8)}
   switch(m){
    case "listen":hy=.10;hz=.11;hx=-.06;l=-.48;r=.48;break;
    case "think":r=.18;ry=.65;rx=-.28;hx=.12;hy=-.18;hz=-.12;break;
    case "story":l=.04+.27*Math.sin(q*2.5);r=-.04-.23*Math.cos(q*2.4);ly=.18;ry=-.22;hy=.10*Math.sin(q*2);break;
    case "wave":l=.62+.23*Math.sin(q*7);ly=.24;tipL=.2*Math.sin(q*8.5);hz=.07;break;
    case "laugh":l=.12+.14*Math.sin(q*8);r=-l;hx=-.14+.12*Math.sin(q*8);bodyX=.04*Math.sin(q*8);break;
    case "dance":l=.24+.30*Math.sin(q*5.5);r=-.24+.30*Math.sin(q*5.5);lh=.48*Math.max(0,Math.sin(q*5.5));rh=.48*Math.max(0,-Math.sin(q*5.5));bodyZ=.14*Math.sin(q*5.5);hz=.09*Math.sin(q*5.5+.5);break;
    case "celebrate":l=.6;r=-.6;ly=.16;ry=-.16;hx=-.12;bodyZ=.04*Math.sin(q*8);lh=.12;rh=.12;break;
    case "surprise":l=.32;r=-.32;hx=-.16;hy=0;break;
    case "sad":l=-.57;r=.57;hx=.18;hz=.08;bodyX=.08;break;
    case "fly":flightTarget=Math.min(1.2,.18+1.01*ease(clamp(q/1.5)));wingRate=Math.sin(q*10);l=.68*wingRate;r=-.68*wingRate;tipL=.24*Math.sin(q*10-.7);tipR=-tipL;lh=-.21;rh=-.21;bodyX=-.13;cape=-.32+.09*Math.sin(q*8);break;
    case "sit":sitTarget=1;l=-.47;r=.47;hx=.05;break;
    case "sleep":sitTarget=1;sleepTarget=1;l=-.72;r=.72;hx=.27;hz=.13;break;
    case "stretch":l=.52;r=-.52;hx=-.11;bodyX=-.07;break;
    case "nod":hx=.24*Math.sin(q*6);break;
    case "wink":hz=.15;hy=-.13;l=.25;break;
    case "jump":hop=.40*Math.abs(Math.sin(q*4.3));l=.48;r=-.48;lh=.30*Math.sin(q*4.3);rh=lh;break;
    case "walk":case "run":step=Math.sin(q*(m==="run"?10:5));lh=.48*step;rh=-lh;lx=.25*step;rx=-lx;hop=.07*Math.abs(step);bodyX=-.06;break;
    case "lookLeft":hy=.29;hz=.07;break;case "lookRight":hy=-.29;hz=-.07;break;
    case "lookUp":hx=-.25;break;case "lookDown":hx=.22;break;
    case "salute":l=.61;ly=.32;lx=-.18;tipL=.36;hx=.09;break;
    case "clap":l=.34+.23*Math.sin(q*9);r=-l;ly=.24;ry=-.24;tipL=.35;tipR=-.35;break;
    case "shake":hy=.24*Math.sin(q*7);hz=.05;break;
    case "kick":lh=.55*Math.sin(q*5);l=.22;r=-.22;bodyZ=.1;break;
    case "cheer":l=.57+.13*Math.sin(q*6);r=-l;hop=.18*Math.abs(Math.sin(q*6));hx=-.14;break;
    case "turn":l=-.25;r=.25;lh=.25*Math.max(0,Math.sin(q*10));rh=.25*Math.max(0,-Math.sin(q*10));break;
   }
   flight+=(flightTarget-flight)*.055;sit+=(sitTarget-sit)*.075;sleep+=(sleepTarget-sleep)*.09;
   const turn=m==="turn"?Math.PI*2*ease(clamp(q/2.4)):0;yaw+=Math.atan2(Math.sin(desired+turnBase+turn-yaw),Math.cos(desired+turnBase+turn-yaw))*.12;pivot.rotation.y=yaw;
   camera.position.set(Math.sin(angle)*4.7*(1+flight*.25),1.18+flight*.5,Math.cos(angle)*4.7*(1+flight*.25));camera.lookAt(0,1.03+flight*.53,0);
   pivot.position.y=flight*(1+.035*Math.sin(q*5));// Keep torso height and neck bind pose intact. Move the whole avatar, not a collapsed torso.
   pivot.position.y+=hop-.12*sit;rot("Body",clamp(bodyX*.45,-.07,.07),.035*Math.sin(t*1.2),.035*Math.sin(t*1.7));
   pivot.rotation.x=clamp(bodyX,-.13,.13);pivot.rotation.z=clamp(bodyZ,-.15,.15);
   // Reweighted neck supports a larger independent head turn.
   rot("Head",clamp(hx+gazeY*.045,-.27,.27),clamp(hy-gazeX*.065,-.32,.32),clamp(hz,-.18,.18));// Shoulders may swing outwards, but not into the cheeks. Whole-body
   // bobbing, yaw, cape, feet and speech still animate.
   rot("Wing_L",clamp(lx,-.28,.28),clamp(ly,-.38,.38),clamp(l,-.72,.65));
   rot("Wing_R",clamp(rx,-.28,.28),clamp(ry,-.38,.38),clamp(r,-.65,.72));rot("WingTip_L",.10*Math.sin(t*2.6),0,tipL+.11*l);rot("WingTip_R",-.10*Math.sin(t*2.6),0,tipR+.11*r);rot("Thigh_L",lh+.63*sit,0,.12*sit);rot("Thigh_R",rh+.63*sit,0,-.12*sit);
   rot("Foot_L",-.62*sit-.12*lh);rot("Foot_R",-.62*sit-.12*rh);rot("Cape",cape,0,.035*Math.sin(t*1.3));rot("CapeTip",cape*.4,0,.025*Math.sin(t*2.5));
   if(now>=blinkAt){blinkStart=now;blinkAt=now+3200+1400*Math.random()}const blink=blinkStart&&now-blinkStart<240?Math.sin(Math.PI*clamp((now-blinkStart)/240)):0;
   const eyes=m==="sleep"?1:m==="blink"?Math.max(blink,.95*Math.abs(Math.sin(q*5))):blink;
   for(const [i,lid] of lids.entries()){const amount=clamp(m==="wink"&&i===0?Math.max(.85,eyes):eyes);lid.visible=amount>.025;if(!lid.visible)continue;const {cx,cy,rx,ry,n,rows,depth,crease}=lid.userData;crease.visible=amount>.86;const attr=lid.geometry.getAttribute("position");for(let k=0;k<=n;k++){const u=-1+2*k/n,span=ry*Math.sqrt(Math.max(0,1-u*u));for(let j=0;j<=rows;j++){const f=j/rows*amount,idx=k*(rows+1)+j,z=f*rows,j0=Math.floor(z),j1=Math.min(rows,j0+1);const zz=T.MathUtils.lerp(depth[k*(rows+1)+j0],depth[k*(rows+1)+j1],z-j0);attr.setXYZ(idx,cx+rx*u,cy+span*(1-2*f),zz)}}attr.needsUpdate=true;lid.geometry.computeVertexNormals()}
   morph("BlinkL",0);morph("BlinkR",0);
   morph("LookLeft",Math.max(0,-gazeX)*.24);morph("LookRight",Math.max(0,gazeX)*.24);morph("LookUp",Math.max(0,-gazeY)*.22);morph("LookDown",Math.max(0,gazeY)*.22);
   const syllable=t*8.6,shape=(Math.floor(syllable)%7),pulse=Math.pow(Math.abs(Math.sin(syllable*Math.PI)),.75);
   const open=talk?(energy!==null?clamp(energy*3.2):.15+.85*pulse):m==="laugh"?.65+.32*Math.abs(Math.sin(q*10)):m==="surprise"?.95:m==="sleep"?0:.30;
   morph("BeakClose",clamp(.95-open*1.35));morph("BeakOpen",clamp((open-.35)*1.37));morph("BeakRound",talk&&shape===2?pulse*.65:m==="surprise"?.65:0);morph("BeakWide",talk&&shape===4?pulse*.48:m==="laugh"?.45:0);
   morph("CheekSmile",m==="laugh"||m==="celebrate"?.45:0);morph("TuftLeft",Math.max(0,Math.sin(t*3+q))*(.2+hop));morph("TuftRight",Math.max(0,-Math.sin(t*3+q))*(.2+hop));morph("BowBounce",.2+.6*hop+.2*Math.abs(l));morph("ToeCurlL",Math.max(0,lh));morph("ToeCurlR",Math.max(0,rh));
   try{render.render(scene,camera)}catch{contextLost=true;cancelAnimationFrame(frame);setFailed(true);return}
   if(renderedRig){renderedRig=false;setLoaded(true)}
  };
  const lose=(e:Event)=>{e.preventDefault();contextLost=true;cancelAnimationFrame(frame);setFailed(true)};render.domElement.addEventListener("webglcontextlost",lose);frame=requestAnimationFrame(tick);
  return()=>{disposed=true;cancelAnimationFrame(frame);ro.disconnect();render.domElement.removeEventListener("webglcontextlost",lose);render.domElement.removeEventListener("pointerdown",down);render.domElement.removeEventListener("pointermove",move);render.domElement.removeEventListener("pointerup",up);render.domElement.removeEventListener("pointercancel",up);for(const lid of lids){(lid.material as T.Material).dispose();(lid.userData.crease.material as T.Material).dispose()}for(const g of rigGeometries)g.dispose();render.dispose();render.forceContextLoss();render.domElement.remove()};
 },[face,large]);
 return <div ref={host} className={"biko-webgl "+(large?"large-model":"")} data-render={loaded&&!failed?"webgl":failed?"fallback":"loading"} role="img" aria-label="BIKO original sculpted 3D character with articulated body">{(!loaded||failed)&&<div className="rig-preview"><BikoFallback face={face} mood={mood} talk={talk} energy={energy}/>{failed&&<small>3D WebGL غير متاح على هذا المتصفح</small>}</div>}</div>
}
