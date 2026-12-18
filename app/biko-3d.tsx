"use client";
import React,{useEffect,useRef,useState} from "react";
import * as T from "three";
import BikoFallback from "./biko-fallback";
import type {Mood} from "./companion-data";
type Props={face?:string,mood?:Mood,talk?:boolean,large?:boolean,energy?:number|null};
import {makeModel} from "./biko-model";
export default function Biko3D({face="front",mood="happy",talk=false,large=false,energy=null}:Props){
 const host=useRef<HTMLDivElement>(null),state=useRef({mood,talk,energy}),[failed,setFailed]=useState(false);state.current={mood,talk,energy};
 useEffect(()=>{
   if(!host.current)return;
   let render:T.WebGLRenderer;try{render=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power",premultipliedAlpha:false})}catch{setFailed(true);return}
   const el=host.current; const scene=new T.Scene();const camera=new T.PerspectiveCamera(35,1,.1,100);
   const r=makeModel();scene.add(r.model);
   scene.add(new T.HemisphereLight(0xfff8df,0x6463a7,2.1));
   const key=new T.DirectionalLight(0xfff2d0,3.15);key.position.set(-3,5,5);scene.add(key);
   const fill=new T.DirectionalLight(0xa8c6ff,1.5);fill.position.set(4,3,2);scene.add(fill);
   const rim=new T.DirectionalLight(0xffe9ac,2.4);rim.position.set(2,4,-4);scene.add(rim);
   const target=face==="right"?Math.PI/2:face==="left"?-Math.PI/2:face==="back"?Math.PI:0;
   camera.position.set(Math.sin(target)*5.9,1.79,Math.cos(target)*5.9);camera.lookAt(0,1.58,0);
   render.setClearColor(0,0);render.setPixelRatio(Math.min(devicePixelRatio,large?1.75:1.2));render.outputColorSpace=T.SRGBColorSpace;render.toneMapping=T.ACESFilmicToneMapping;render.toneMappingExposure=1.12;
   el.appendChild(render.domElement);render.domElement.setAttribute("aria-hidden","true");
   const resize=()=>{const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);render.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix()};const ro=new ResizeObserver(resize);ro.observe(el);resize();
   let frame=0,prevMood: Mood="happy",started=performance.now(),rotation=0,dragging=false,lastX=0,desired=0;
   const down=(e:PointerEvent)=>{if(!large)return;dragging=true;lastX=e.clientX;render.domElement.setPointerCapture(e.pointerId)};
   const move=(e:PointerEvent)=>{if(dragging){desired+=(e.clientX-lastX)*.014;lastX=e.clientX}};
   const up=()=>{dragging=false};
   render.domElement.addEventListener("pointerdown",down);render.domElement.addEventListener("pointermove",move);render.domElement.addEventListener("pointerup",up);render.domElement.addEventListener("pointercancel",up);
   const animate=(now:number)=>{
     frame=requestAnimationFrame(animate);const {mood:m,talk:s,energy:e}=state.current;
     if(m!==prevMood){started=now;prevMood=m}const t=now/1000,q=(now-started)/1000;
     const smooth=(v:number)=>v*v*(3-2*v), wave=Math.sin(q*7), b=Math.sin(t*1.8);
     // Stable feet and breathing: no whole-picture bounce. Each joint is posed separately.
     r.torso.scale.set(1+.013*b,1+.016*b,1+.010*b);
     let zl=-.11,zr=.11,yl=0,yr=0,xl=0,xr=0,headZ=.025*Math.sin(t*1.5),headX=0,headY=.04*Math.sin(t*.7),legL=0,legR=0,yaw=0;
     if(s){const g=Math.sin(t*3.2),h=Math.sin(t*2.35+.8);zl=-.15-.25*(.5+.5*g);zr=.15+.25*(.5+.5*h);yl=-.14*Math.sin(t*2.4);yr=.18*Math.sin(t*2.25);headX=.045*Math.sin(t*3.4);headZ+=.035*Math.sin(t*2.3);}
     if(m==="wave"){zl=-.72-.32*wave;yl=-.25+.18*Math.sin(q*5);zr=.21;headZ=-.085;headY=.05;}
     if(m==="think"){zr=.55;yr=.48;headZ=.12;headY=-.15;headX=.12}
     if(m==="story"){zl=-.40-.18*Math.sin(q*2.8);zr=.4+.20*Math.cos(q*2.7);yl=.17;yr=-.16;headX=.055*Math.sin(q*2.1)}
     if(m==="laugh"){zl=-.48-.25*Math.sin(q*9);zr=.48+.24*Math.sin(q*9);headZ=.065*Math.sin(q*8);headX=-.17+.075*Math.sin(q*9);r.torso.scale.y=1+.04*Math.sin(q*9)}
     if(m==="dance"){const d=Math.sin(q*6.6);zl=-.65-.35*d;zr=.65-.35*d;legL=.39*Math.max(0,d);legR=.39*Math.max(0,-d);r.model.position.y=.04*Math.abs(d);headZ=.12*d;yaw=.28*Math.sin(q*3.2)}
     else{r.model.position.y=0}
     if(m==="turn"){const p=Math.min(1,q/2.3);yaw=Math.PI*2*smooth(p);zl=-.2;zr=.2;legL=.25*Math.max(0,Math.sin(q*11));legR=.25*Math.max(0,-Math.sin(q*11));}
     rotation+=Math.atan2(Math.sin(desired+yaw-rotation),Math.cos(desired+yaw-rotation))*.13;r.model.rotation.y=rotation;
     r.head.rotation.set(headX,headY,headZ);r.lWing.rotation.set(xl,yl,zl);r.rWing.rotation.set(xr,yr,zr);r.lLeg.rotation.x=legL;r.rLeg.rotation.x=legR;r.capePivot.rotation.x=.045*Math.sin(t*2)+.06*Math.sin(rotation);r.capePivot.rotation.z=.028*Math.sin(t*1.7)+.08*Math.sin(rotation);
     const blinkPhase=(t%4.7);const blink=blinkPhase>4.49?Math.max(.06,Math.abs(blinkPhase-4.595)/.105):1;r.eyeGroups.forEach(g=>g.scale.y=blink);
     r.eyeIris.forEach(g=>{g.position.x=.022*Math.sin(t*.76);g.position.y=m==="think"?.035:.008*Math.sin(t*1.3)});
     // Analyser energy when audio is available, phoneme-like mouth motion on device TTS.
     const open=m==="laugh"?.55+.40*Math.abs(Math.sin(t*11)):s?(e!==null?Math.min(.98,.12+e*2.7):.15+.69*Math.abs(Math.sin(t*10.5)*Math.sin(t*5.8+.4))):.30;
     r.jaw.rotation.x=.10+open*.37;r.jaw.position.y=-.035-open*.080;r.mouth.scale.y=.038+open*.115;r.mouth.position.y=-.02-open*.04;
     render.render(scene,camera);
   };frame=requestAnimationFrame(animate);
   return()=>{cancelAnimationFrame(frame);ro.disconnect();render.domElement.removeEventListener("pointerdown",down);render.domElement.removeEventListener("pointermove",move);render.domElement.removeEventListener("pointerup",up);render.domElement.removeEventListener("pointercancel",up);scene.traverse(o=>{const mesh=o as T.Mesh;if(mesh.isMesh){mesh.geometry?.dispose();const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];mats.forEach(m=>m.dispose())}});render.dispose();render.forceContextLoss();render.domElement.remove()};
 },[face,large]);
 return <div ref={host} className={"biko-webgl "+(large?"large-model":"")} role="img" aria-label="Interactive three-dimensional Biko character">{failed&&<BikoFallback face={face} mood={mood} talk={talk} energy={energy}/>}</div>
}
