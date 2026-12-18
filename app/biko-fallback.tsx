"use client";
import {useState,useEffect} from "react";
import type {Mood} from "./companion-data";
const views=["front","three","right","back","left","three","front"];
export default function BikoFallback({face="front",mood="happy",talk=false,energy=null}:{face?:string,mood?:Mood,talk?:boolean,energy?:number|null}){
 const [view,setView]=useState(face);
 useEffect(()=>{setView(face);if(mood!=="turn")return;let n=0;const interval=setInterval(()=>{n++;if(n>=views.length){clearInterval(interval);setView(face)}else setView(views[n])},330);return()=>clearInterval(interval)},[mood,face]);
 if(view!=="front")return <div className={`rig-side ${mood}`}><img src={`/biko/${view}.webp`} alt="Biko side view" className="biko-image" draggable={false}/></div>
 return <div className={`rig2d ${mood} ${talk?"speaking":""}`} style={{"--mouth-open":energy===null?.6:Math.min(1,.1+energy*2.7)} as React.CSSProperties}>
   <img className="piece cape" src="/biko/rig/cape.webp" alt=""/>
   <img className="piece leg-l" src="/biko/rig/leg-l.webp" alt=""/>
   <img className="piece leg-r" src="/biko/rig/leg-r.webp" alt=""/>
   <img className="piece body" src="/biko/rig/body.webp" alt=""/>
   <img className="piece wing-l" src="/biko/rig/wing-l.webp" alt=""/>
   <img className="piece wing-r" src="/biko/rig/wing-r.webp" alt=""/>
   <div className="piece head"><img className="piece" src="/biko/rig/head.webp" alt=""/><img className="piece closed" src="/biko/rig/head-closed.webp" alt=""/><img className="piece beak" src="/biko/rig/mouth.webp" alt=""/></div>
 </div>
}
