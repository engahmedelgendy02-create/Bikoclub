"use client";
import React,{useEffect,useRef,useState} from "react";
import * as T from "three";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import type {Mood} from "./companion-data";
import BikoFallback from "./biko-fallback";
type Props={face?:string;mood?:Mood;talk?:boolean;large?:boolean;energy?:number|null;onRender?:(status:"loading"|"webgl"|"fallback")=>void};
let rigPromise:Promise<T.Group>|null=null;
const load=()=>rigPromise??=(new GLTFLoader().loadAsync("/biko/protected-face-mobile-v13.glb").then(g=>g.scene).catch(e=>{rigPromise=null;throw e}));
const clamp=(n:number,min=0,max=1)=>Math.max(min,Math.min(max,n));
const ease=(v:number)=>v*v*(3-2*v);
const fade=(v:number,a:number,b:number)=>ease(clamp((v-a)/(b-a)));
/** The original asset is a fused mesh. Fade shoulder skin weights out of
 * the jaw/cheek area before upload, without touching UVs or vertex positions. */
function protectFace(mesh:T.SkinnedMesh){
 const names=mesh.skeleton.bones.map(b=>b.name);
 const head=names.indexOf("Head"),body=names.indexOf("Body");
 const g=mesh.geometry.clone(), p=g.getAttribute("position"), idx=g.getAttribute("skinIndex"), w=g.getAttribute("skinWeight");
 if(head<0||body<0||!p||!idx||!w){g.dispose();return}
 for(let i=0;i<p.count;i++){
  const y=p.getY(i),z=p.getZ(i);
  const cheek=1-fade(Math.abs(p.getX(i)),.64,.80);
  const keep=1-cheek*Math.max(fade(y,.92,1.035),fade(z,.12,.255)*fade(y,.82,.98));
  if(keep>.99999)continue;
  const js=[idx.getX(i),idx.getY(i),idx.getZ(i),idx.getW(i)];
  const ws=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];
  const sums=new Map<number,number>();let residual=0;
  for(let k=0;k<4;k++){
   const joint=js[k],weight=ws[k];
   const delta=/^Wing/.test(names[joint]??"")?weight*(1-keep):0;
   residual+=delta;sums.set(joint,(sums.get(joint)??0)+weight-delta);
  }
  if(residual<1e-7)continue;
  // Keep neighboring protected points bound to a rigid, unchanged transform.
  const stable=y>=1 ? head : body;
  sums.set(stable,(sums.get(stable)??0)+residual);
  const row=[...sums].sort((a,b)=>b[1]-a[1]).slice(0,4);
  const total=row.reduce((a,v)=>a+v[1],0)||1;
  while(row.length<4)row.push([0,0]);
  idx.setXYZW(i,row[0][0],row[1][0],row[2][0],row[3][0]);
  w.setXYZW(i,row[0][1]/total,row[1][1]/total,row[2][1]/total,row[3][1]/total);
 }
 idx.needsUpdate=true;w.needsUpdate=true;mesh.geometry=g;
}
export default function Biko3D({face="front",mood="happy",talk=false,large=false,energy=null,onRender}:Props){
 const host=useRef<HTMLDivElement>(null),state=useRef({mood,talk,energy}),[failed,setFailed]=useState(false),[loaded,setLoaded]=useState(false);state.current={mood,talk,energy};
 useEffect(()=>{onRender?.(failed?"fallback":loaded?"webgl":"loading")},[failed,loaded,onRender]);
 useEffect(()=>{
  if(!host.current)return;let render:T.WebGLRenderer;try{render=new T.WebGLRenderer({alpha:true,antialias:!window.matchMedia("(pointer: coarse)").matches,powerPreference:"default",premultipliedAlpha:false})}catch{setFailed(true);return}
  const el=host.current,scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,50),pivot=new T.Group();scene.add(pivot);
  const angle=face==="right"?Math.PI/2:face==="left"?-Math.PI/2:face==="back"?Math.PI:0;
  camera.position.set(Math.sin(angle)*4.7,1.18,Math.cos(angle)*4.7);camera.lookAt(0,1.03,0);
  scene.add(new T.HemisphereLight(0xfff8ef,0xaaa0a3,2.35));
  const key=new T.DirectionalLight(0xfff1d5,2.1);key.position.set(-3,5,4);scene.add(key);
  const fill=new T.DirectionalLight(0xe8e8ff,1.25);fill.position.set(3,1,3);scene.add(fill);
  const edge=new T.DirectionalLight(0xffe8bf,1.1);edge.position.set(0,3,-4);scene.add(edge);
  render.setClearColor(0,0);render.setPixelRatio(Math.min(devicePixelRatio,window.matchMedia("(pointer: coarse)").matches?1.0:large?1.35:1.0));render.outputColorSpace=T.SRGBColorSpace;render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.33;el.appendChild(render.domElement);
  const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);render.setSize(w,h);camera.aspect=w/h;camera.fov=camera.aspect<.78?39:32;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
  let disposed=false,frame=0,lastFrame=0,contextLost=false,drag=false,lastX=0,startX=0,startY=0,captured=false,desired=0,previous:Mood="happy",from=performance.now(),yaw=0,turnBase=0,flight=0,sit=0,sleep=0,blinkAt=performance.now()+2500,blinkStart=0;
  const bones:Record<string,T.Bone>={},rests:Record<string,T.Vector3>={},binds:Record<string,T.Quaternion>={},morphs:T.Mesh[]=[],rigGeometries:T.BufferGeometry[]=[];
  let renderedRig=false;
  load().then(source=>{if(disposed)return;const model=clone(source);pivot.add(model);model.traverse(o=>{if((o as T.Bone).isBone){bones[o.name]=o as T.Bone;rests[o.name]=o.position.clone();binds[o.name]=o.quaternion.clone()}if((o as T.Mesh).isMesh){const m=o as T.Mesh;if((m as T.SkinnedMesh).isSkinnedMesh){const original=m.geometry;protectFace(m as T.SkinnedMesh);if(m.geometry!==original)rigGeometries.push(m.geometry)}if(m.morphTargetInfluences)morphs.push(m);m.frustumCulled=false}});renderedRig=true}).catch(()=>{if(!disposed)setFailed(true)});
  const down=(e:PointerEvent)=>{if(!large)return;drag=true;captured=e.pointerType==="mouse";lastX=startX=e.clientX;startY=e.clientY;if(captured)render.domElement.setPointerCapture(e.pointerId)},move=(e:PointerEvent)=>{if(drag){if(!captured){const dx=Math.abs(e.clientX-startX),dy=Math.abs(e.clientY-startY);if(dy>8&&dy>dx){drag=false;return}if(dx<8||dx<dy)return;captured=true;render.domElement.setPointerCapture(e.pointerId)}desired+=(e.clientX-lastX)*.014;lastX=e.clientX}},up=()=>{drag=false;captured=false};
  render.domElement.addEventListener("pointerdown",down);render.domElement.addEventListener("pointermove",move);render.domElement.addEventListener("pointerup",up);render.domElement.addEventListener("pointercancel",up);
  const rot=(n:string,x=0,y=0,z=0,s=.12)=>{const b=bones[n];if(!b)return;const q=new T.Quaternion().setFromEuler(new T.Euler(x,y,z,"YXZ"));q.premultiply(binds[n]);b.quaternion.slerp(q,s)};
  const pos=(n:string,x:number,y:number,z:number)=>{const b=bones[n],r=rests[n];if(b&&r)b.position.lerp(new T.Vector3(r.x+x,r.y+y,r.z+z),.1)};
  const morph=(name:string,value:number)=>{for(const m of morphs){const idx=m.morphTargetDictionary?.[name];if(idx!==undefined&&m.morphTargetInfluences)m.morphTargetInfluences[idx]+=(value-m.morphTargetInfluences[idx])*.37}};
  const tick=(now:number)=>{if(disposed||contextLost)return;frame=requestAnimationFrame(tick);if(document.hidden||now-lastFrame<32)return;lastFrame=now;const {mood:m,talk,energy}=state.current,t=now/1000;
   if(m!==previous){if(previous==="turn")turnBase+=Math.PI*2;previous=m;from=now}const q=(now-from)/1000;
   let l=-.34,r=.34,ly=0,ry=0,lx=0,rx=0,lh=0,rh=0,tipL=0,tipR=0,hx=.022*Math.sin(t*1.5),hy=.04*Math.sin(t*.8),hz=.026*Math.sin(t*1.05),bodyX=0,bodyZ=.018*Math.sin(t*1.1),cape=.025*Math.sin(t*2.1),wingRate=0,flightTarget=0,sitTarget=0,sleepTarget=0;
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
    case "nod":hx=.17*Math.sin(q*6);break;
    case "turn":l=-.25;r=.25;lh=.25*Math.max(0,Math.sin(q*10));rh=.25*Math.max(0,-Math.sin(q*10));break;
   }
   flight+=(flightTarget-flight)*.055;sit+=(sitTarget-sit)*.075;sleep+=(sleepTarget-sleep)*.09;
   const turn=m==="turn"?Math.PI*2*ease(clamp(q/2.4)):0;yaw+=Math.atan2(Math.sin(desired+turnBase+turn-yaw),Math.cos(desired+turnBase+turn-yaw))*.12;pivot.rotation.y=yaw;
   camera.position.set(Math.sin(angle)*4.7*(1+flight*.25),1.18+flight*.5,Math.cos(angle)*4.7*(1+flight*.25));camera.lookAt(0,1.03+flight*.53,0);
   pivot.position.y=flight*(1+.035*Math.sin(q*5));// Keep torso height and neck bind pose intact. Move the whole avatar, not a collapsed torso.
   pivot.position.y-=.045*sit;pos("Body",0,0,0);rot("Body",0,0,0);
   pivot.rotation.x=clamp(bodyX,-.05,.05);pivot.rotation.z=clamp(bodyZ,-.065,.065);
   // Rigid head until independent facial surfaces are available; prevent sinking into neck.
   rot("Head",0,0,0);// Shoulders may swing outwards, but not into the cheeks. Whole-body
   // bobbing, yaw, cape, feet and speech still animate.
   rot("Wing_L",clamp(lx,-.20,.20),clamp(ly,-.27,.27),clamp(l,-.62,.42));
   rot("Wing_R",clamp(rx,-.20,.20),clamp(ry,-.27,.27),clamp(r,-.42,.62));rot("WingTip_L",0,0,tipL);rot("WingTip_R",0,0,tipR);rot("Thigh_L",lh+.63*sit,0,.12*sit);rot("Thigh_R",rh+.63*sit,0,-.12*sit);
   rot("Foot_L",-.62*sit-.12*lh);rot("Foot_R",-.62*sit-.12*rh);rot("Cape",cape,0,.035*Math.sin(t*1.3));rot("CapeTip",cape*.4,0,.025*Math.sin(t*2.5));
   if(now>=blinkAt){blinkStart=now;blinkAt=now+3200+1400*Math.random()}const blink=blinkStart&&now-blinkStart<230?Math.sin(Math.PI*clamp((now-blinkStart)/230)):0;
   // Fused eye/mask topology: disable collapse morph rather than distorting the original face.
   morph("Blink",0);
   const open=talk?(energy!==null?clamp(.12+energy*2.9):.19+.55*Math.abs(Math.sin(t*11)*Math.sin(t*6.7))):m==="laugh"?.77+.20*Math.sin(q*12):m==="surprise"?.89:m==="sleep"?.07:.20;
   // Only small jaw movement until independent eyelids and mandible are sculpted.
   morph("BeakClose",0);morph("BeakOpen",talk?clamp((open-.47)*.65)*.12:0);
   render.render(scene,camera);
   if(renderedRig){renderedRig=false;setLoaded(true)}
  };
  const lose=(e:Event)=>{e.preventDefault();contextLost=true;cancelAnimationFrame(frame);setFailed(true)};render.domElement.addEventListener("webglcontextlost",lose);frame=requestAnimationFrame(tick);
  return()=>{disposed=true;cancelAnimationFrame(frame);ro.disconnect();render.domElement.removeEventListener("webglcontextlost",lose);render.domElement.removeEventListener("pointerdown",down);render.domElement.removeEventListener("pointermove",move);render.domElement.removeEventListener("pointerup",up);render.domElement.removeEventListener("pointercancel",up);for(const g of rigGeometries)g.dispose();render.dispose();render.forceContextLoss();render.domElement.remove()};
 },[face,large]);
 return <div ref={host} className={"biko-webgl "+(large?"large-model":"")} data-render={loaded&&!failed?"webgl":failed?"fallback":"loading"} role="img" aria-label="BIKO original sculpted 3D character with articulated body">{(!loaded||failed)&&<div className="rig-preview"><BikoFallback face={face} mood={mood} talk={talk} energy={energy}/>{failed&&<small>3D WebGL غير متاح على هذا المتصفح</small>}</div>}</div>
}
